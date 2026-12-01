import { z } from 'zod';
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { rm } from 'node:fs/promises';
import { projectSchema, type Project } from '../../../src/lib/model';
import { ApiError, missing, unavailable } from '../errors.ts';
import { KeyedQueue, readPrivate, writeAtomic } from './private-files.ts';

const record = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  data: projectSchema,
});
export const contents = z.strictObject({ schemaVersion: z.literal(1), projects: z.array(record).max(100) });
const envelope = z.strictObject({ checksum: z.string(), payload: z.string() });
export type Collection = z.infer<typeof contents>;
export type CloudProject = z.infer<typeof record>;
export interface ResearchStore {
  list(owner: string): Promise<CloudProject[]>;
  createCopies(owner: string, projects: Project[]): Promise<CloudProject[]>;
  update(owner: string, id: string, revision: number, project: Project): Promise<CloudProject>;
  remove(owner: string, id: string, revision: number): Promise<void>;
  erase(owner: string): Promise<void>;
}
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
function decode(raw: string): Collection {
  try {
    const { payload, checksum } = envelope.parse(JSON.parse(raw));
    if (digest(payload) !== checksum) throw unavailable();
    return contents.parse(JSON.parse(payload));
  } catch {
    throw unavailable();
  }
}
export class JsonResearchStore implements ResearchStore {
  private readonly queue = new KeyedQueue();
  constructor(private readonly root: string) {}
  private path(owner: string) {
    return join(this.root, 'projects-' + z.uuid().parse(owner) + '.json');
  }
  private async read(owner: string) {
    const path = this.path(owner);
    const raw = await readPrivate(path);
    if (!raw && (raw !== undefined || (await readPrivate(path + '.previous')) !== undefined))
      throw unavailable();
    return { raw, collection: raw ? decode(raw) : { schemaVersion: 1 as const, projects: [] } };
  }
  async list(owner: string) {
    return (await this.read(owner)).collection.projects;
  }
  protected change<T>(owner: string, edit: (collection: Collection) => T): Promise<T> {
    return this.queue.run(owner, async () => {
      const { raw, collection } = await this.read(owner);
      const result = edit(collection);
      const payload = JSON.stringify(contents.parse(collection));
      if (Buffer.byteLength(payload) > 12 * 1024 * 1024)
        throw new ApiError(413, 'ACCOUNT_LIMIT', 'Account storage limit reached.');
      const path = this.path(owner);
      if (raw) await writeAtomic(path + '.previous', raw);
      await writeAtomic(path, JSON.stringify({ checksum: digest(payload), payload }));
      return result;
    });
  }
  createCopies(owner: string, projects: Project[]) {
    return this.change(owner, (collection) => {
      if (!projects.length || collection.projects.length + projects.length > 100)
        throw new ApiError(422, 'PROJECT_LIMIT', 'Select projects within the 100-project account limit.');
      const now = new Date().toISOString();
      const copies = projects.map((project) => ({
        id: randomUUID(),
        revision: 1,
        createdAt: now,
        updatedAt: now,
        data: projectSchema.parse(project),
      }));
      collection.projects.push(...copies);
      return copies;
    });
  }
  private current(collection: Collection, id: string, expected: number) {
    const project = collection.projects.find((item) => item.id === id);
    if (!project) throw missing();
    if (project.revision !== expected)
      throw new ApiError(409, 'REVISION_CONFLICT', 'This project has a newer saved version.');
    return project;
  }
  update(owner: string, id: string, revision: number, project: Project) {
    return this.change(owner, (collection) => {
      const item = this.current(collection, id, revision);
      item.data = projectSchema.parse(project);
      item.revision++;
      item.updatedAt = new Date().toISOString();
      return item;
    });
  }
  remove(owner: string, id: string, revision: number) {
    return this.change(owner, (collection) => {
      const item = this.current(collection, id, revision);
      collection.projects.splice(collection.projects.indexOf(item), 1);
    });
  }
  restorePrevious(owner: string) {
    return this.queue.run(owner, async () => {
      const path = this.path(owner);
      const backup = await readPrivate(path + '.previous');
      if (!backup) throw missing();
      const collection = decode(backup);
      // New identities keep stale clients from applying pre-recovery revisions.
      for (const project of collection.projects) {
        project.id = randomUUID();
        project.revision = 1;
        project.updatedAt = new Date().toISOString();
      }
      const payload = JSON.stringify(collection);
      await writeAtomic(path, JSON.stringify({ checksum: digest(payload), payload }));
    });
  }
  erase(owner: string) {
    return this.queue.run(owner, async () => {
      const path = this.path(owner);
      await rm(path + '.previous', { force: true });
      await rm(path, { force: true });
    });
  }
}
