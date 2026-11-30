import { z } from 'zod';
import { projectSchema } from '../model';

export const userSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
  cloudEnabled: z.boolean(),
});
export type Account = z.infer<typeof userSchema>;
export const configSchema = z.object({ accountsEnabled: z.boolean(), googleClientId: z.string().nullable() });
export const challengeSchema = z.object({ csrf: z.string().min(1), nonce: z.string().min(1) });
export const loginSchema = z.object({ user: userSchema, csrf: z.string().min(1) });
const metadata = z.object({
  id: z.uuid(),
  revision: z.int().positive(),
  updatedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
});
export const cloudRecord = metadata.extend({ data: projectSchema });
export const projectList = z.array(metadata.extend({ title: z.string(), paperCount: z.int().nonnegative() }));
export type OnlineProject = z.infer<typeof projectList>[number];
export const accountExport = z.object({ profile: userSchema, projects: z.array(cloudRecord) });

export class AccountError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  csrf?: string;
  owner?: string;
  signal?: AbortSignal;
};

export async function api<T>(path: string, schema: z.ZodType<T>, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  if (!navigator.onLine)
    throw new AccountError('OFFLINE', 'You are offline. You can still edit and back up your local projects.');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timer = window.setTimeout(cancel, 15000);
  if (options.signal?.aborted) cancel();
  options.signal?.addEventListener('abort', cancel, { once: true });
  try {
    for (let attempt = 0; ; attempt++) {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (options.body !== undefined) headers['Content-Type'] = 'application/json';
      if (options.csrf) headers['X-Atlas-CSRF'] = options.csrf;
      if (options.owner) headers['X-Atlas-Account'] = options.owner;
      const response = await fetch('/api/v1' + path, {
        method,
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
        signal: controller.signal,
        body: JSON.stringify(options.body),
      });
      if (
        method === 'GET' &&
        attempt === 0 &&
        [502, 503, 504].includes(response.status) &&
        path !== '/auth/csrf'
      )
        continue;
      const payload = await response.json();
      if (!response.ok)
        throw new AccountError(
          payload?.error?.code ?? 'UNAVAILABLE',
          payload?.error?.message ?? 'The account service is unavailable.',
        );
      return schema.parse(payload.data);
    }
  } catch (error) {
    if (error instanceof AccountError || options.signal?.aborted) throw error;
    throw new AccountError(
      'UNAVAILABLE',
      method === 'GET'
        ? 'Could not reach the account service. Try again when connected.'
        : 'The server could not confirm the change. Check your online projects before trying again.',
    );
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', cancel);
  }
}
