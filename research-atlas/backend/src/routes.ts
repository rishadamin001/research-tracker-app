import express, { type Request, type Response } from 'express';
import session from 'express-session';
import { randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { projectSchema } from '../../src/lib/model';
import { ApiError, missing } from './errors.ts';
import { Accounts, subjectKey, type Profile } from './auth/accounts.ts';
import { denied, verifiedClaims, type VerifyGoogle } from './auth/google.ts';
import { JsonSessionStore } from './auth/session-store.ts';
import type { ResearchStore } from './storage/research-store.ts';
import type { Config } from './config.ts';

const token = () => randomBytes(32).toString('base64url');
const revision = z.int().positive();
const batch = z.strictObject({ projects: z.array(projectSchema).min(1).max(100) });
const expose = (p: Profile) => ({ id: p.id, name: p.name, email: p.email, cloudEnabled: p.online });
const summary = ({ data, ...row }: Awaited<ReturnType<ResearchStore['list']>>[number]) => ({
  ...row,
  title: data.title,
  paperCount: data.papers.length,
});
export function accountRoutes(
  config: Config,
  files: session.Store & Pick<JsonSessionStore, 'currentIdentity'>,
  accounts: Pick<Accounts, 'queue' | 'signIn' | 'get' | 'save' | 'remove'>,
  store: ResearchStore,
  verify: VerifyGoogle,
) {
  const router = express.Router();
  const cookieName = config.production ? '__Host-atlas' : 'atlas.sid';
  router.use(
    session({
      name: cookieName,
      secret: config.secret,
      store: files,
      saveUninitialized: false,
      resave: false,
      cookie: { httpOnly: true, sameSite: 'lax', secure: config.production, path: '/', maxAge: config.maxMs },
    }),
  );
  const challenges = new Map<string, { nonce: string; until: number }>();
  const limited = rateLimit({
    windowMs: 60000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMIT', message: 'Try signing in again shortly.' } },
  });
  router.get('/auth/csrf', limited, (req, res) => {
    if (req.get('x-atlas-account') && req.get('x-atlas-account') !== req.session.identity?.id) throw denied();
    for (const [key, c] of challenges) if (c.until <= Date.now()) challenges.delete(key);
    if (challenges.size >= 2000) throw new ApiError(429, 'RATE_LIMIT', 'Try again shortly.');
    const nonce = token();
    req.session.csrf ??= token();
    challenges.set(req.sessionID, { nonce, until: Date.now() + 5 * 60000 });
    res.json({ data: { csrf: req.session.csrf, nonce } });
  });
  router.use((req, _res, next) => {
    if (
      !['HEAD', 'GET'].includes(req.method) &&
      (!req.session.csrf || req.get('x-atlas-csrf') !== req.session.csrf)
    )
      throw new ApiError(403, 'CSRF', 'Refresh the account panel and try again.');
    next();
  });
  router.post('/auth/google', limited, async (req, res) => {
    const challenge = challenges.get(req.sessionID);
    challenges.delete(req.sessionID);
    if (!challenge || challenge.until <= Date.now()) throw denied();
    const { credential } = z.strictObject({ credential: z.string().min(1).max(16000) }).parse(req.body);
    const claims = verifiedClaims(await verify(credential), config.clientId, challenge.nonce);
    const key = subjectKey(claims.sub);
    const data = await accounts.queue.run(key, async () => {
      const p = await accounts.signIn(key, claims.email, claims.name ?? claims.email);
      await new Promise<void>((ok, fail) => req.session.regenerate((err) => (err ? fail(err) : ok())));
      req.session.identity = { key, id: p.id, epoch: p.epoch, signedIn: Date.now() };
      req.session.csrf = token();
      await new Promise<void>((ok, fail) => req.session.save((err) => (err ? fail(err) : ok())));
      return { user: expose(p), csrf: req.session.csrf };
    });
    res.json({ data });
  });
  type Action = (req: Request, res: Response, p: Profile, key: string) => Promise<unknown> | unknown;
  const authorized = (action: Action) => async (req: Request, res: Response) => {
    const ident = req.session.identity;
    if (!ident || Date.now() - ident.signedIn >= config.maxMs) throw denied();
    // Send success only after the account transaction has durably committed.
    const send = res.json.bind(res);
    let response: unknown;
    let ready = false;
    res.json = (body: unknown) => { response = body; ready = true; return res; };
    try {
    await accounts.queue.run(ident.key, async () => {
      const current = await files.currentIdentity(req.sessionID);
      if (!current || current.id !== ident.id || current.epoch !== ident.epoch) throw denied();
      const profile = await accounts.get(ident.key);
      if (!profile || profile.id !== ident.id || profile.epoch !== ident.epoch) throw denied();
      if (req.get('x-atlas-account') && req.get('x-atlas-account') !== profile.id)
        throw new ApiError(401, 'ACCOUNT_CHANGED', 'The signed-in account changed. Open your account again.');
      await action(req, res, profile, ident.key);
    });
    } finally {
      res.json = send;
    }
    if (ready) res.json(response);
  };
  router.get(
    ['/auth/me', '/account'],
    authorized((_req, res, p) => res.json({ data: expose(p) })),
  );
  router.put(
    '/account/storage',
    authorized(async (req, res, p, key) => {
      const { enabled } = z.strictObject({ enabled: z.boolean() }).parse(req.body);
      p.online = enabled;
      await accounts.save(key, p);
      res.json({ data: expose(p) });
    }),
  );
  async function logout(req: Request, res: Response) {
    await new Promise<void>((ok, fail) => req.session.destroy((err) => (err ? fail(err) : ok())));
    res
      .clearCookie(cookieName, { path: '/', secure: config.production, httpOnly: true, sameSite: 'lax' })
      .json({ data: null });
  }
  router.post(
    '/auth/logout',
    authorized((req, res) => logout(req, res)),
  );
  router.post(
    '/auth/logout-all',
    authorized(async (req, res, p, key) => {
      await accounts.save(key, { ...p, epoch: randomUUID() });
      await logout(req, res);
    }),
  );
  router.get(
    '/account/export',
    authorized(async (_req, res, p) =>
      res.json({ data: { profile: expose(p), projects: await store.list(p.id) } }),
    ),
  );
  router.delete(
    '/account',
    authorized(async (req, res, p, key) => {
      z.strictObject({ confirmation: z.literal('DELETE') }).parse(req.body);
      if (Date.now() - req.session.identity!.signedIn > 5 * 60000)
        throw new ApiError(403, 'REAUTH_REQUIRED', 'Sign in again before deleting your account.');
      await store.erase(p.id);
      await accounts.remove(key);
      await logout(req, res);
    }),
  );
  function online(p: Profile) {
    if (!p.online) throw new ApiError(403, 'CLOUD_DISABLED', 'Enable online storage first.');
  }
  router.get(
    '/projects',
    authorized(async (_req, res, p) => res.json({ data: (await store.list(p.id)).map(summary) })),
  );
  router.post(
    '/projects',
    authorized(async (req, res, p) => {
      online(p);
      const { project } = z.strictObject({ project: projectSchema }).parse(req.body);
      res.status(201).json({ data: (await store.createCopies(p.id, [project]))[0] });
    }),
  );
  router.get(
    '/projects/:id',
    authorized(async (req, res, p) => {
      const item = (await store.list(p.id)).find((r) => r.id === req.params.id);
      if (!item) throw missing();
      res.json({ data: item });
    }),
  );
  router.put(
    '/projects/:id',
    authorized(async (req, res, p) => {
      online(p);
      const body = z.strictObject({ project: projectSchema, expectedRevision: revision }).parse(req.body);
      res.json({
        data: await store.update(p.id, String(req.params.id), body.expectedRevision, body.project),
      });
    }),
  );
  router.delete(
    '/projects/:id',
    authorized(async (req, res, p) => {
      const body = z.strictObject({ expectedRevision: revision }).parse(req.body);
      await store.remove(p.id, String(req.params.id), body.expectedRevision);
      res.json({ data: null });
    }),
  );
  router.get(
    '/backup',
    authorized(async (_req, res, p) =>
      res.json({ data: { projects: (await store.list(p.id)).map((r) => r.data) } }),
    ),
  );
  router.post(
    '/backup/validate',
    authorized((req, res) => {
      const { projects } = batch.parse(req.body);
      res.json({ data: projects.map((p) => ({ title: p.title, papers: p.papers.length })) });
    }),
  );
  router.post(
    '/backup/import',
    authorized(async (req, res, p) => {
      online(p);
      const body = batch.extend({ confirm: z.literal(true) }).parse(req.body);
      res.status(201).json({ data: (await store.createCopies(p.id, body.projects)).map(summary) });
    }),
  );
  return router;
}
