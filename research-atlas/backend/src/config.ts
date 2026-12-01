import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { z } from 'zod';

const options = z.object({
  HOST: z.enum(['127.0.0.1', '::1', '0.0.0.0']).default('127.0.0.1'),
  DATABASE_URL: z.string().optional(),
  RENDER: z.enum(['true']).optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_ORIGIN: z.url().default('http://localhost:5174'),
  DATA_DIR: z.string().min(1).optional(),
  CLOUD_STORAGE_ENABLED: z.enum(['false', 'true']).default('false'),
  GOOGLE_CLIENT_ID: z.string().default(''),
  SESSION_SECRET: z.string().default(''),
  SESSION_IDLE_MINUTES: z.coerce.number().int().min(1).max(1440).default(30),
  SESSION_MAX_MINUTES: z.coerce.number().int().min(1).max(10080).default(480),
});
export function configuration(env: NodeJS.ProcessEnv = process.env) {
  const c = options.parse(env);
  const origin = new URL(c.APP_ORIGIN);
  const production = c.NODE_ENV === 'production';
  if (c.RENDER && (!production || !c.DATABASE_URL))
    throw new Error('Render requires production mode and persistent PostgreSQL storage.');
  if (c.DATABASE_URL) {
    const database = new URL(c.DATABASE_URL);
    if (!['postgres:', 'postgresql:'].includes(database.protocol) || database.searchParams.get('sslmode') !== 'verify-full')
      throw new Error('DATABASE_URL must use PostgreSQL with sslmode=verify-full.');
  }
  if (c.HOST === '0.0.0.0' && (!c.RENDER || !production || !c.DATABASE_URL))
    throw new Error('Public binding requires the Render production PostgreSQL configuration.');
  if (
    origin.origin !== c.APP_ORIGIN ||
    (origin.protocol !== 'https:' &&
      (production ||
        origin.protocol !== 'http:' ||
        !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)))
  ) {
    throw new Error('APP_ORIGIN must be the exact HTTPS origin or a local development origin.');
  }
  const enabled = c.CLOUD_STORAGE_ENABLED === 'true';
  if (c.DATA_DIR && !isAbsolute(c.DATA_DIR)) throw new Error('DATA_DIR must be an absolute private path.');
  if (c.SESSION_IDLE_MINUTES > c.SESSION_MAX_MINUTES)
    throw new Error('Session idle timeout exceeds the maximum lifetime.');
  if (
    enabled &&
    (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(c.GOOGLE_CLIENT_ID) || c.SESSION_SECRET.length < 43)
  ) {
    throw new Error('Account mode requires a Google web client ID and a securely generated session secret.');
  }
  return {
    host: c.HOST,
    databaseUrl: c.DATABASE_URL,
    render: c.RENDER === 'true',
    port: c.PORT,
    production,
    origin: origin.origin,
    enabled,
    clientId: c.GOOGLE_CLIENT_ID,
    secret: c.SESSION_SECRET,
    idleMs: c.SESSION_IDLE_MINUTES * 60000,
    maxMs: c.SESSION_MAX_MINUTES * 60000,
    dataDir: resolve(c.DATA_DIR ?? join(homedir(), '.research-atlas', 'private-data')),
  };
}
export type Config = ReturnType<typeof configuration>;
