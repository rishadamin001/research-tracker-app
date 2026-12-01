import { createApp } from './app.ts';
import { configuration } from './config.ts';
import { privateRoot } from './storage/private-files.ts';
import { Accounts } from './auth/accounts.ts';
import { googleVerifier } from './auth/google.ts';
import { JsonSessionStore } from './auth/session-store.ts';
import { JsonResearchStore } from './storage/research-store.ts';
import { accountRoutes } from './routes.ts';
import { Pool } from 'pg';
import { Database, PostgresAccounts, PostgresResearchStore, PostgresSessionStore } from './storage/postgres.ts';

const config = configuration();
const pool = config.databaseUrl ? new Pool({ connectionString: config.databaseUrl, max: 4, connectionTimeoutMillis: 10000 }) : undefined;
const db = pool ? new Database(pool) : undefined;
if (db) await db.query('SELECT 1 FROM atlas_private.accounts LIMIT 0');
const files = db ? undefined : await privateRoot(config.dataDir);
const sessions = db ? new PostgresSessionStore(db, config.idleMs, config.maxMs) : new JsonSessionStore(files!.root, config.idleMs, config.maxMs);
const release = async () => { await files?.release(); await pool?.end(); };
const router = config.enabled
  ? accountRoutes(
      config,
      sessions,
      db ? new PostgresAccounts(db) : new Accounts(files!.root),
      db ? new PostgresResearchStore(db) : new JsonResearchStore(files!.root),
      googleVerifier(config.clientId),
    )
  : undefined;
const cleanup = setInterval(() => {
  sessions.clean().catch(() => console.error('Session cleanup failed.'));
}, 60_000);
cleanup.unref();
const server = createApp(config, router).listen(config.port, config.host, () => {
  console.info('Research Atlas API listening on ' + (config.render ? 'configured' : 'loopback') + ' port ' + config.port);
});
server.on('error', async () => {
  console.error('Research Atlas could not start its listener.');
  stopping = true;
  clearInterval(cleanup);
  await release();
  process.exitCode = 1;
  if (process.connected) process.disconnect();
});
let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  clearInterval(cleanup);
  server.close(async () => {
    await release();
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
