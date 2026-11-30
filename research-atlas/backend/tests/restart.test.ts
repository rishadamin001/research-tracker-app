import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { fork } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import session from 'express-session';
import { createProject } from '../../src/lib/model';
import { Accounts, subjectKey } from '../src/auth/accounts.ts';
import { JsonSessionStore } from '../src/auth/session-store.ts';

test(
  'real server restarts with the same session and complete project intact',
  { timeout: 45000 },
  async (t) => {
    const root = await mkdtemp(join(tmpdir(), 'atlas-restart-'));
    const portProbe = createServer().listen(0, '127.0.0.1');
    await once(portProbe, 'listening');
    const port = (portProbe.address() as AddressInfo).port;
    await new Promise<void>((ok) => portProbe.close(() => ok()));
    const origin = 'http://localhost:5174';
    const secret = randomBytes(48).toString('hex');
    const key = subjectKey('synthetic-restart');
    const accounts = new Accounts(root);
    const user = await accounts.signIn(key, 'restart@example.test', 'Restart fixture');
    await accounts.save(key, { ...user, online: true });
    const sid = randomBytes(32).toString('hex'),
      csrf = randomBytes(32).toString('hex');
    const sessions = new JsonSessionStore(root);
    const value = {
      cookie: new session.Cookie(),
      csrf,
      identity: { key, id: user.id, epoch: user.epoch, signedIn: Date.now() },
    };
    await new Promise<void>((ok, fail) => sessions.set(sid, value, (e) => (e ? fail(e) : ok())));
    const signature = createHmac('sha256', secret).update(sid).digest('base64').replace(/=+$/, '');
    const cookie = 'atlas.sid=' + encodeURIComponent('s:' + sid + '.' + signature);
    const env = {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(port),
      HOST: '127.0.0.1',
      DATA_DIR: root,
      APP_ORIGIN: origin,
      SESSION_SECRET: secret,
      CLOUD_STORAGE_ENABLED: 'true',
      GOOGLE_CLIENT_ID: 'restart.apps.googleusercontent.com',
    };
    function spawnServer() {
      return fork(new URL('../src/server.ts', import.meta.url), [], {
        env,
        execArgv: ['--import', 'tsx'],
        silent: true,
      });
    }
    let child = spawnServer();
    async function ready() {
      await new Promise<void>((ok, fail) => {
        const exited = () => fail(new Error('API exited before listening'));
        child.once('exit', exited);
        child.stdout!.on('data', (chunk) => {
          if (chunk.toString().includes('listening on loopback')) {
            child.off('exit', exited);
            ok();
          }
        });
      });
    }
    async function stop() {
      if (child.exitCode !== null || child.signalCode !== null) return;
      const exited = once(child, 'exit');
      if (child.connected) child.send('shutdown');
      else child.kill();
      await exited;
    }
    t.after(async () => {
      await stop();
      await rm(root, { recursive: true, force: true });
    });
    await ready();
    const base = 'http://127.0.0.1:' + port + '/api/v1';
    const headers = { cookie, origin, 'x-atlas-csrf': csrf, 'content-type': 'application/json' };
    const project = createProject('Persistent synthetic research');
    project.question = 'How does commute duration vary across the sample?';
    assert.equal((await fetch(base + '/projects')).status, 401);
    assert.equal(
      (
        await fetch(base + '/projects', {
          method: 'POST',
          headers: { ...headers, origin: 'https://other.example' },
          body: '{}',
        })
      ).status,
      403,
    );
    assert.equal((await fetch(base + '/projects', { method: 'POST', headers, body: '{}' })).status, 422);
    assert.equal(
      (
        await fetch(base + '/projects', {
          method: 'POST',
          headers,
          body: JSON.stringify({ text: 'x'.repeat(10 * 1024 * 1024) }),
        })
      ).status,
      413,
    );
    const created = await fetch(base + '/projects', {
      method: 'POST',
      headers,
      body: JSON.stringify({ project }),
    });
    assert.equal(created.status, 201);
    const row = (await created.json()).data;
    await stop();
    child = spawnServer();
    await ready();
    const retrieved = await fetch(base + '/projects/' + row.id, { headers });
    assert.equal(retrieved.status, 200);
    assert.deepEqual((await retrieved.json()).data.data, project);
  },
);
