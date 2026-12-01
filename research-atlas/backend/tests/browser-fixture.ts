// Isolated Playwright process. The production server never imports this module.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { createServer } from 'vite';
import { configuration } from '../src/config.ts';
import { createApp } from '../src/app.ts';
import { accountRoutes } from '../src/routes.ts';
import { Accounts } from '../src/auth/accounts.ts';
import { JsonResearchStore } from '../src/storage/research-store.ts';
import { JsonSessionStore } from '../src/auth/session-store.ts';
import { fileURLToPath } from 'node:url';

const root = await mkdtemp(join(tmpdir(), 'atlas-browser-test-'));
const origin = 'http://127.0.0.1:5814';
const config = configuration({
  NODE_ENV: 'test',
  APP_ORIGIN: origin,
  CLOUD_STORAGE_ENABLED: 'true',
  GOOGLE_CLIENT_ID: 'synthetic.apps.googleusercontent.com',
  SESSION_SECRET: randomBytes(48).toString('hex'),
});
const router = accountRoutes(
  config,
  new JsonSessionStore(root),
  new Accounts(root),
  new JsonResearchStore(root),
  async (token) => {
    const [name, nonce] = token.split('.');
    if (!['Ada', 'Lin'].includes(name)) return null;
    return {
      name,
      sub: name,
      email: name + '@example.test',
      email_verified: true,
      iss: 'accounts.google.com',
      aud: config.clientId,
      exp: Date.now() / 1000 + 60,
      nonce,
    };
  },
);
const app = createApp(config, router);
const api = app.listen(0, '127.0.0.1');
await new Promise<void>((ok, fail) => {
  api.once('listening', ok);
  api.once('error', fail);
});
const address = api.address();
if (!address || typeof address === 'string') throw new Error('Missing test API port');
const vite = await createServer({
  root: fileURLToPath(new URL('../../', import.meta.url)),
  define: { 'import.meta.env.VITE_ACCOUNT_FEATURES_ENABLED': '"true"' },
  server: {
    host: '127.0.0.1',
    port: 5814,
    strictPort: true,
    proxy: { '/api/v1': 'http://127.0.0.1:' + address.port },
  },
});
await vite.listen();
async function stop() {
  await vite.close();
  api.closeAllConnections();
  await new Promise<void>((ok) => api.close(() => ok()));
  await rm(root, { recursive: true, force: true });
}
process.once('SIGTERM', () => void stop());
process.once('SIGINT', () => void stop());
