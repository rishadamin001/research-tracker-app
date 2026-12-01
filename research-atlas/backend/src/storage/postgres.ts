import { Pool, type PoolClient } from 'pg';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash, randomUUID } from 'node:crypto';
import session from 'express-session';
import { z } from 'zod';
import { Accounts, profile, type Profile } from '../auth/accounts.ts';
import { JsonResearchStore, contents, type Collection } from './research-store.ts';
import { ApiError, unavailable } from '../errors.ts';
import { KeyedQueue } from './private-files.ts';

// Transactions reuse their connection through nested account/storage operations.
export class Database {
  private readonly context = new AsyncLocalStorage<PoolClient>();
  constructor(readonly pool: Pool) {}
  query(text: string, values: unknown[] = []) {
    return (this.context.getStore() ?? this.pool).query(text, values);
  }
  async transaction<T>(key: string, action: () => Promise<T>): Promise<T> {
    if (this.context.getStore()) return action();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SET LOCAL statement_timeout = '15s'");
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
      const value = await this.context.run(client, action);
      await client.query('COMMIT');
      return value;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

class DatabaseQueue extends KeyedQueue {
  constructor(private readonly db: Database) { super(); }
  override run<T>(key: string, action: () => Promise<T>): Promise<T> {
    return this.db.transaction('account:' + key, action);
  }
}
export class PostgresAccounts extends Accounts {
  override readonly queue: DatabaseQueue;
  constructor(private readonly db: Database) {
    super('');
    this.queue = new DatabaseQueue(db);
  }
  override async get(key: string) {
    if (!/^[a-f0-9]{64}$/.test(key)) throw unavailable();
    const result = await this.db.query('SELECT profile FROM atlas_private.accounts WHERE subject_key=$1', [key]);
    return result.rows.length ? profile.parse(result.rows[0].profile) : null;
  }
  override async save(key: string, value: Profile) {
    const p = profile.parse(value);
    await this.db.query(
      'INSERT INTO atlas_private.accounts(subject_key,id,profile) VALUES($1,$2,$3) ON CONFLICT(subject_key) DO UPDATE SET profile=excluded.profile',
      [key, p.id, p],
    );
  }
  override async remove(key: string) {
    await this.db.query('DELETE FROM atlas_private.accounts WHERE subject_key=$1', [key]);
  }
}

export class PostgresResearchStore extends JsonResearchStore {
  constructor(private readonly db: Database) { super(''); }
  override async list(owner: string) {
    z.uuid().parse(owner);
    const result = await this.db.query('SELECT current FROM atlas_private.projects WHERE owner=$1', [owner]);
    return result.rows.length ? contents.parse(result.rows[0].current).projects : [];
  }
  protected override change<T>(owner: string, edit: (collection: Collection) => T): Promise<T> {
    z.uuid().parse(owner);
    return this.db.transaction('projects:' + owner, async () => {
      const result = await this.db.query('SELECT current FROM atlas_private.projects WHERE owner=$1', [owner]);
      const old = result.rows[0]?.current;
      const collection = contents.parse(old ?? { schemaVersion: 1, projects: [] });
      const value = edit(collection);
      const next = contents.parse(collection);
      if (Buffer.byteLength(JSON.stringify(next)) > 12 * 1024 * 1024)
        throw new ApiError(413, 'ACCOUNT_LIMIT', 'Account storage limit reached.');
      await this.db.query(
        'INSERT INTO atlas_private.projects(owner,current,previous) VALUES($1,$2,$3) ON CONFLICT(owner) DO UPDATE SET previous=atlas_private.projects.current,current=excluded.current',
        [owner, next, old ?? null],
      );
      return value;
    });
  }
  override async erase(owner: string) {
    await this.db.transaction('projects:' + owner, async () => {
      await this.db.query('DELETE FROM atlas_private.projects WHERE owner=$1', [z.uuid().parse(owner)]);
    });
  }
  override async restorePrevious(owner: string) {
    await this.db.transaction('projects:' + owner, async () => {
      const result = await this.db.query('SELECT previous FROM atlas_private.projects WHERE owner=$1', [z.uuid().parse(owner)]);
      const collection = contents.parse(result.rows[0]?.previous);
      for (const p of collection.projects) {
        p.id = randomUUID(); p.revision = 1; p.updatedAt = new Date().toISOString();
      }
      await this.db.query('UPDATE atlas_private.projects SET current=$2 WHERE owner=$1', [owner, collection]);
    });
  }
}

export class PostgresSessionStore extends session.Store {
  constructor(private readonly db: Database, private readonly idleMs: number, private readonly maxMs: number) { super(); }
  private key(sid: string) { return createHash('sha256').update(sid).digest('hex'); }
  private async read(sid: string): Promise<session.SessionData | null> {
    const result = await this.db.query('SELECT value FROM atlas_private.sessions WHERE id=$1 AND expires_at>now()', [this.key(sid)]);
    return result.rows[0]?.value ?? null;
  }
  get(sid: string, cb: (error: unknown, value?: session.SessionData | null) => void) {
    this.read(sid).then(value => cb(null, value), cb);
  }
  async currentIdentity(sid: string) { return (await this.read(sid))?.identity; }
  set(sid: string, value: session.SessionData, cb: (error?: unknown) => void) {
    const expires = new Date(Math.min(Date.now() + this.idleMs, (value.identity?.signedIn ?? Date.now()) + this.maxMs));
    this.db.query('INSERT INTO atlas_private.sessions(id,value,expires_at) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET value=excluded.value,expires_at=excluded.expires_at',
      [this.key(sid), value, expires]).then(() => cb(), cb);
  }
  touch(sid: string, _value: session.SessionData, cb: (error?: unknown) => void = () => {}) {
    // An UPDATE cannot recreate a logged-out session from a stale request.
    this.db.query(
      "UPDATE atlas_private.sessions SET expires_at=LEAST(now()+($2 * interval '1 millisecond'), COALESCE(to_timestamp((value->'identity'->>'signedIn')::double precision / 1000),now())+($3 * interval '1 millisecond')) WHERE id=$1 AND expires_at>now()",
      [this.key(sid), this.idleMs, this.maxMs],
    ).then(() => cb(), cb);
  }
  destroy(sid: string, cb: (error?: unknown) => void = () => {}) {
    this.db.query('DELETE FROM atlas_private.sessions WHERE id=$1', [this.key(sid)]).then(() => cb(), cb);
  }
  async clean() { await this.db.query('DELETE FROM atlas_private.sessions WHERE expires_at<=now()'); }
}
