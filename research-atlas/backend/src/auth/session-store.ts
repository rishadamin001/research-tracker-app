import session from 'express-session';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { readdir, rm } from 'node:fs/promises';
import { readPrivate, writeAtomic, KeyedQueue } from '../storage/private-files.ts';
import { unavailable } from '../errors.ts';

declare module 'express-session' {
  interface SessionData {
    csrf?: string;
    identity?: { key: string; id: string; epoch: string; signedIn: number };
  }
}
const idle = 30 * 60_000;
export const lifetime = 8 * 60 * 60_000;
export class JsonSessionStore extends session.Store {
  private readonly queue = new KeyedQueue();
  constructor(
    private readonly root: string,
    private readonly idleMs = idle,
    private readonly maxMs = lifetime,
  ) {
    super();
  }
  private path(sid: string) {
    return join(this.root, 'session-' + createHash('sha256').update(sid).digest('hex') + '.json');
  }
  private async readSession(path: string) {
    const raw = await readPrivate(path);
    if (raw === undefined) return null;
    const row = JSON.parse(raw);
    if (!Number.isFinite(row.expires) || !row.value?.cookie) throw unavailable();
    if (row.expires <= Date.now()) {
      await rm(path, { force: true });
      return null;
    }
    return row.value as session.SessionData;
  }
  private write(path: string, value: session.SessionData) {
    const expires = Math.min(Date.now() + this.idleMs, (value.identity?.signedIn ?? Date.now()) + this.maxMs);
    return writeAtomic(path, JSON.stringify({ expires, value }));
  }
  get(sid: string, cb: (err: unknown, value?: session.SessionData | null) => void) {
    const path = this.path(sid);
    this.queue.run('sessions', () => this.readSession(path)).then((v) => cb(null, v), cb);
  }
  async currentIdentity(sid: string) {
    return (await this.queue.run('sessions', () => this.readSession(this.path(sid))))?.identity;
  }
  set(sid: string, value: session.SessionData, cb: (err?: unknown) => void = () => {}) {
    const path = this.path(sid);
    this.queue
      .run('sessions', async () => {
        const names = (await readdir(this.root)).filter((n) => /^session-[0-9a-f]{64}\.json$/.test(n));
        if (names.length >= 2000 && !(await this.readSession(path))) throw unavailable();
        await this.write(path, value);
      })
      .then(() => cb(), cb);
  }
  touch(sid: string, _value: session.SessionData, cb: (err?: unknown) => void = () => {}) {
    const path = this.path(sid);
    this.queue
      .run('sessions', async () => {
        const v = await this.readSession(path);
        if (v) await this.write(path, v);
      })
      .then(() => cb(), cb);
  }
  destroy(sid: string, cb: (err?: unknown) => void = () => {}) {
    this.queue.run('sessions', () => rm(this.path(sid), { force: true })).then(() => cb(), cb);
  }
  clean() {
    return this.queue.run('sessions', async () => {
      for (const name of await readdir(this.root))
        if (/^session-[0-9a-f]{64}\.json$/.test(name)) await this.readSession(join(this.root, name));
    });
  }
}
