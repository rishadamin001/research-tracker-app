import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { ApiError } from '../errors.ts';

export const denied = () => new ApiError(401, 'AUTH_REQUIRED', 'Please sign in again.');
export type VerifyGoogle = (credential: string) => Promise<unknown>;
export function googleVerifier(clientId: string): VerifyGoogle {
  const client = new OAuth2Client(clientId);
  return async (credential) => {
    try {
      return (await client.verifyIdToken({ idToken: credential, audience: clientId })).getPayload();
    } catch {
      throw denied();
    }
  };
}
const claims = z.object({
  sub: z.string().min(1).max(255),
  email: z.email(),
  email_verified: z.literal(true),
  name: z.string().max(250).optional(),
  nonce: z.string(),
  aud: z.string(),
  iss: z.enum(['accounts.google.com', 'https://accounts.google.com']),
  exp: z.number(),
});
export function verifiedClaims(raw: unknown, clientId: string, nonce: string) {
  const parsed = claims.safeParse(raw);
  if (
    !parsed.success ||
    parsed.data.aud !== clientId ||
    parsed.data.nonce !== nonce ||
    parsed.data.exp <= Date.now() / 1000
  )
    throw denied();
  return parsed.data;
}
