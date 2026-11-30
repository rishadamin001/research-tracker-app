import { createApp } from './app.ts';
import { configuration } from './config.ts';
import { privateRoot } from './storage/private-files.ts';
import { Accounts } from './auth/accounts.ts';
import { googleVerifier } from './auth/google.ts';
import { JsonSessionStore } from './auth/session-store.ts';
import { JsonResearchStore } from './storage/research-store.ts';
import { accountRoutes } from './routes.ts';

const config = configuration();
const files = await privateRoot(config.dataDir);
const sessions = new JsonSessionStore(files.root, config.idleMs, config.maxMs);
const router = config.enabled
  ? accountRoutes(
      config,
      sessions,
      new Accounts(files.root),
      new JsonResearchStore(files.root),
      googleVerifier(config.clientId),
    )
  : undefined;
const cleanup = setInterval(() => {
  sessions.clean().catch(() => console.error('Session cleanup failed.'));
}, 60_000);
cleanup.unref();
const server = createApp(config, router).listen(config.port, config.host, () => {
  console.info('Research Atlas API listening on loopback port ' + config.port);
});
server.on('error', async () => {
  console.error('Research Atlas could not start its listener.');
  stopping = true;
  clearInterval(cleanup);
  await files.release();
  process.exitCode = 1;
  if (process.connected) process.disconnect();
});
let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  clearInterval(cleanup);
  server.close(async () => {
    await files.release();
  });
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
process.on('message', (message) => {
  if (message === 'shutdown') {
    process.disconnect?.();
    shutdown();
  }
});
process.once('disconnect', shutdown);
