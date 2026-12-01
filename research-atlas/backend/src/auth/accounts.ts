import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { rm } from 'node:fs/promises';
import { z } from 'zod';
import { KeyedQueue, readPrivate, writeAtomic } from '../storage/private-files.ts';
import { unavailable } from '../errors.ts';

export const profile = z.strictObject({
  id: z.uuid(),
  epoch: z.uuid(),
  name: z.string(),
  email: z.email(),
  online: z.boolean(),
});
export type Profile = z.infer<typeof profile>;
export const subjectKey = (sub: string) => createHash('sha256').update(sub).digest('hex');
export class Accounts {
  readonly queue = new KeyedQueue();
  constructor(private readonly root: string) {}
  private path(key: string) {
    if (!/^[a-f0-9]{64}$/.test(key)) throw unavailable();
    return join(this.root, 'account-' + key + '.json');
  }
  async get(key: string) {
    const raw = await readPrivate(this.path(key));
    if (raw === undefined) return null;
    try {
      return profile.parse(JSON.parse(raw));
    } catch {
      throw unavailable();
    }
  }
  async signIn(key: string, email: string, name: string) {
    const old = await this.get(key);
    const p = {
      id: old?.id ?? randomUUID(),
      epoch: old?.epoch ?? randomUUID(),
      online: old?.online ?? false,
      email,
      name,
    };
    await this.save(key, p);
    return p;
  }
  save(key: string, p: Profile) {
    return writeAtomic(this.path(key), JSON.stringify(profile.parse(p)));
  }
  remove(key: string) {
    return rm(this.path(key), { force: true });
  }
}
