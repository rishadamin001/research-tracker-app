import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { Database, PostgresAccounts, PostgresResearchStore, PostgresSessionStore } from '../src/storage/postgres.ts';
import { subjectKey } from '../src/auth/accounts.ts';
import { createProject } from '../../src/lib/model';
import type session from 'express-session';

test('PostgreSQL preserves isolation, revision locks, rollback, recovery and sessions across connections', {
  skip: !process.env.ATLAS_TEST_DATABASE_URL,
}, async () => {
  const pool = new Pool({ connectionString: process.env.ATLAS_TEST_DATABASE_URL, max: 4 });
  const db = new Database(pool);
  const accounts = new PostgresAccounts(db);
  const keys = [subjectKey('test-' + randomUUID()), subjectKey('test-' + randomUUID())];
  let reopened: Pool | undefined;
  const sid = randomUUID();
  const sessions = new PostgresSessionStore(db, 60000, 120000);
  try {
    const a = await accounts.queue.run(keys[0], () => accounts.signIn(keys[0], 'a@example.test', 'Synthetic A'));
    const b = await accounts.queue.run(keys[1], () => accounts.signIn(keys[1], 'b@example.test', 'Synthetic B'));
    const store = new PostgresResearchStore(db);
    const project = createProject('PostgreSQL staging fixture');
    const [saved] = await store.createCopies(a.id, [project]);
    assert.deepEqual(await store.list(b.id), []);
    await assert.rejects(store.update(b.id, saved.id, 1, project), /unavailable/i);
    const races = await Promise.allSettled([store.update(a.id, saved.id, 1, project), store.update(a.id, saved.id, 1, project)]);
    assert.equal(races.filter(r => r.status === 'fulfilled').length, 1);
    await assert.rejects(db.transaction('rollback-fixture', async () => {
      await store.erase(a.id);
      throw Error('rollback');
    }), /rollback/);
    assert.equal((await store.list(a.id)).length, 1);
    await store.restorePrevious(a.id);
    assert.notEqual((await store.list(a.id))[0].id, saved.id);
    const value = { cookie: { maxAge: 120000 }, identity: { id: a.id, key: keys[0], epoch: a.epoch, signedIn: Date.now() } } as session.SessionData;
    await new Promise<void>((resolve, reject) => sessions.set(sid, value, e => e ? reject(e) : resolve()));
    reopened = new Pool({ connectionString: process.env.ATLAS_TEST_DATABASE_URL, max: 2 });
    const other = new Database(reopened);
    assert.equal((await new PostgresResearchStore(other).list(a.id)).length, 1);
    assert.deepEqual((await new PostgresResearchStore(other).list(a.id))[0].data, project);
    assert.equal((await new PostgresSessionStore(other, 60000, 120000).currentIdentity(sid))?.id, a.id);
    await new Promise<void>((resolve, reject) => sessions.destroy(sid, e => e ? reject(e) : resolve()));
    await new Promise<void>((resolve, reject) => sessions.touch(sid, value, e => e ? reject(e) : resolve()));
    assert.equal(await sessions.currentIdentity(sid), undefined);
  } finally {
    await new Promise<void>((resolve, reject) => sessions.destroy(sid, e => e ? reject(e) : resolve()));
    for (const key of keys) await accounts.remove(key);
    await reopened?.end();
    await pool.end();
  }
});
