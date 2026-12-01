import express, { type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { ZodError } from 'zod';
import type { Config } from './config.ts';
import { ApiError } from './errors.ts';
import { fileURLToPath } from 'node:url';
import { productionPolicy } from '../../scripts/production-policy';

export function createApp(config: Config, accounts?: express.Router) {
  const app = express();
  app.disable('x-powered-by');
  if (config.production) app.set('trust proxy', config.render ? 1 : 'loopback');
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  }), (_req, res, next) => {
    const policy = productionPolicy(undefined, config.enabled);
    for (const [name, value] of Object.entries(policy.headers)) res.set(name, value);
    res.set('Cache-Control', 'no-store');
    res.set('X-Request-Id', randomUUID());
    res.on('finish', () =>
      console.info(JSON.stringify({ requestId: res.get('X-Request-Id'), status: res.statusCode })),
    );
    next();
  });
  const api = express.Router();
  api.use(
    rateLimit({
      windowMs: 60_000,
      limit: 200,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: { code: 'RATE_LIMIT', message: 'Please try again shortly.' } },
    }),
  );
  api.get('/health', (_req, res) => res.json({ data: { status: 'ok' } }));
  const available = config.enabled && Boolean(accounts);
  api.get('/config', (_req, res) =>
    res.json({ data: { accountsEnabled: available, googleClientId: available ? config.clientId : null } }),
  );
  api.use((req, _res, next) => {
    if (!available) throw new ApiError(503, 'ACCOUNTS_DISABLED', 'Online accounts are unavailable.');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('origin') !== config.origin) {
      throw new ApiError(403, 'ORIGIN', 'Request origin could not be verified.');
    }
    next();
  });
  api.use(express.json({ limit: '10mb' }));
  if (accounts) api.use(accounts);
  app.use('/api/v1', api);
  if (config.render) app.use(express.static(fileURLToPath(new URL('../../out/', import.meta.url)), { dotfiles: 'deny' }));
  app.use((_req, _res, next) => next(new ApiError(404, 'NOT_FOUND', 'Resource unavailable.')));
  const errors: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const e =
      err instanceof ApiError
        ? err
        : err instanceof ZodError
          ? new ApiError(422, 'INVALID_DATA', 'The supplied record is invalid.')
          : err.type === 'entity.too.large'
            ? new ApiError(413, 'TOO_LARGE', 'Request exceeds the allowed size.')
            : err.type === 'entity.parse.failed'
              ? new ApiError(400, 'INVALID_JSON', 'The request must contain valid JSON.')
              : new ApiError(500, 'INTERNAL_ERROR', 'The request could not be completed.');
    res.status(e.status).json({ error: { code: e.code, message: e.message } });
  };
  app.use(errors);
  return app;
}
