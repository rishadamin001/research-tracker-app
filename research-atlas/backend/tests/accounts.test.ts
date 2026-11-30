import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app.ts';
import { accountRoutes } from '../src/routes.ts';
import { Accounts } from '../src/auth/accounts.ts';
import { JsonSessionStore } from '../src/auth/session-store.ts';
import { JsonResearchStore } from '../src/storage/research-store.ts';
import { configuration } from '../src/config.ts';
import { createProject } from '../../src/lib/model';

test('separate sessions enforce ownership, CSRF, revision checks and logout', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'atlas-api-'));
  const config = configuration({
    NODE_ENV: 'test',
    CLOUD_STORAGE_ENABLED: 'true',
    GOOGLE_CLIENT_ID: 'fixture.apps.googleusercontent.com',
    SESSION_SECRET: 'a'.repeat(48),
  });
  const verified = new Map<string, unknown>();
  const app = createApp(
    config,
    accountRoutes(
      config,
      new JsonSessionStore(root),
      new Accounts(root),
      new JsonResearchStore(root),
      async (token) => verified.get(token),
    ),
  );
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise<void>((ok) => server.close(() => ok()));
    await rm(root, { recursive: true, force: true });
  });
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v1';
  async function login(name: string) {
    let cookie = '',
      csrf = '';
    async function call(path: string, method = 'GET', body?: unknown, header = csrf) {
      const r = await fetch(base + path, {
        method,
        headers: {
          origin: config.origin,
          cookie,
          'x-atlas-csrf': header,
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      const next = r.headers.getSetCookie()[0];
      if (next) cookie = next.split(';')[0];
      return { status: r.status, body: await r.json() };
    }
    const challenge = (await call('/auth/csrf')).body.data;
    csrf = challenge.csrf;
    const prior = cookie;
    verified.set(name, {
      sub: name,
      email: name + '@example.org',
      email_verified: true,
      nonce: challenge.nonce,
      aud: config.clientId,
      iss: 'https://accounts.google.com',
      exp: Date.now() / 1000 + 300,
    });
    const signed = await call('/auth/google', 'POST', { credential: name });
    assert.equal(signed.status, 200);
    assert.notEqual(cookie, prior);
    csrf = signed.body.data.csrf;
    assert.equal((await call('/auth/google', 'POST', { credential: name })).status, 401);
    assert.equal((await call('/account/storage', 'PUT', { enabled: true }, 'wrong')).status, 403);
    assert.equal((await call('/account/storage', 'PUT', { enabled: true })).status, 200);
    return { call, cookie: () => cookie };
  }
  const a = await login('first'),
    b = await login('second');
  const project = createProject('Synthetic project');
  const made = await a.call('/projects', 'POST', { project });
  assert.equal(made.status, 201);
  const id = made.body.data.id,
    path = '/projects/' + id;
  assert.equal((await b.call('/projects', 'POST', { project: createProject('Separate study') })).status, 201);
  assert.equal((await b.call('/projects')).body.data.length, 1);
  assert.notEqual((await b.call('/projects')).body.data[0].id, id);
  assert.equal((await b.call(path)).status, 404);
  assert.equal((await b.call(path, 'PUT', { project, expectedRevision: 1 })).status, 404);
  assert.equal((await b.call(path, 'DELETE', { expectedRevision: 1 })).status, 404);
  assert.equal((await b.call('/projects', 'POST', { project, userId: made.body.data.id })).status, 422);
  assert.equal((await a.call(path, 'PUT', { project, expectedRevision: 1 })).status, 200);
  assert.equal((await a.call(path, 'PUT', { project, expectedRevision: 1 })).status, 409);
  assert.deepEqual((await a.call('/backup')).body.data.projects, [project]);
  const same = await login('first');
  assert.equal((await a.call('/auth/logout-all', 'POST')).status, 200);
  assert.equal((await same.call('/auth/me')).status, 401);
  assert.equal((await b.call('/auth/me')).status, 200);
  assert.equal((await b.call('/account', 'DELETE', { confirmation: 'DELETE' })).status, 200);
  assert.equal((await b.call('/projects')).status, 401);
});
