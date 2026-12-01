import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash, randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import session from 'express-session';
import { configuration } from '../src/config.ts';
import { createApp } from '../src/app.ts';
import { verifiedClaims } from '../src/auth/google.ts';
import { JsonSessionStore } from '../src/auth/session-store.ts';
import { JsonResearchStore } from '../src/storage/research-store.ts';
import { writeAtomic } from '../src/storage/private-files.ts';

test('Google claim guards reject invalid identity, expiry and challenge', () => {
  const good = {
    sub: 'stable',
    name: 'Synthetic',
    email: 'a@example.org',
    email_verified: true,
    nonce: 'challenge',
    aud: 'test',
    iss: 'https://accounts.google.com',
    exp: Date.now() / 1000 + 30,
  };
  assert.equal(verifiedClaims(good, 'test', 'challenge').sub, 'stable');
  for (const patch of [
    { sub: '' },
    { email_verified: false },
    { aud: 'wrong' },
    { iss: 'unknown' },
    { exp: 1 },
    { nonce: 'replayed' },
  ]) {
    assert.throws(() => verifiedClaims({ ...good, ...patch }, 'test', 'challenge'), { status: 401 });
  }
  assert.throws(() => verifiedClaims(undefined, 'test', 'challenge'), { status: 401 });
});

test('disabled configuration, invalid origins and missing credentials fail closed', () => {
  assert.equal(configuration({}).enabled, false);
  assert.throws(() => configuration({ CLOUD_STORAGE_ENABLED: 'true' }));
  assert.throws(() => configuration({ NODE_ENV: 'production', APP_ORIGIN: 'http://localhost:5174' }));
  assert.throws(() => configuration({ APP_ORIGIN: 'https://example.org/#home' }));
  assert.throws(() => configuration({ SESSION_IDLE_MINUTES: '481' }));
});

test('API health, disabled accounts and rate limits', async (t) => {
  const server = createApp(configuration({})).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise<void>((ok) => server.close(() => ok())));
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v1';
  const health = await fetch(base + '/health');
  assert.deepEqual(await health.json(), { data: { status: 'ok' } });
  assert.equal(health.headers.get('cache-control'), 'no-store');
  assert.equal((await fetch(base + '/account')).status, 503);
  let status = 0;
  for (let n = 0; n < 201 && status !== 429; n++) {
    const r = await fetch(base + '/config');
    status = r.status;
    await r.arrayBuffer();
  }
  assert.equal(status, 429);
});

test('private sessions expire and cannot be revived by a stale touch', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'atlas-sessions-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = new JsonSessionStore(root, 60000, 60000);
  const sid = randomBytes(32).toString('hex');
  const value = {
    cookie: new session.Cookie(),
    identity: { id: 'id', key: 'key', epoch: 'epoch', signedIn: Date.now() - 60001 },
  };
  await new Promise<void>((ok, fail) => store.set(sid, value, (e) => (e ? fail(e) : ok())));
  const path = join(root, 'session-' + createHash('sha256').update(sid).digest('hex') + '.json');
  assert(!(await readFile(path, 'utf8')).includes(sid));
  assert.equal(await store.currentIdentity(sid), undefined);
  await new Promise<void>((ok, fail) => store.touch(sid, value, (e) => (e ? fail(e) : ok())));
  assert.deepEqual(await readdir(root), []);
});

test('invalid storage keys and failed atomic replacement leave no partial records', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'atlas-failure-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await assert.rejects(new JsonResearchStore(root).list('../outside'));
  const target = join(root, 'occupied');
  await mkdir(target);
  await assert.rejects(writeAtomic(target, 'new content'));
  assert.deepEqual(await readdir(root), ['occupied']);
});
