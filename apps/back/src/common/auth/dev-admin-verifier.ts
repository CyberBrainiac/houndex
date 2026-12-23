import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { SessionUser } from './session-user.js';
import type { SessionVerifier } from './session-verifier.js';

/** The session user of the token. No customer has this ID (openspec change 261223-1259, DA3). */
const DEV_ADMIN_ID = '00000000-0000-0000-0000-000000000000';
const BEARER = 'Bearer ';

/** Two hashes always have the same length, which `timingSafeEqual()` needs. */
function sha256(text: string): Buffer {
  return createHash('sha256').update(text).digest();
}

/**
 * Gives an admin session to a request with `Authorization: Bearer <DEV_ADMIN_TOKEN>`, so a
 * developer can call the admin endpoints with no sign-in. app.module.ts uses it only in
 * development. The sign-in change deletes it (openspec change 261223-1259, DA2, DA4, DA5).
 */
export class DevAdminVerifier implements SessionVerifier {
  private readonly tokenHash: Buffer;

  constructor(token: string) {
    this.tokenHash = sha256(token);
  }

  verify(request: Request): Promise<SessionUser | null> {
    const header = request.get('authorization') ?? '';
    // Compare in constant time (SEC-07.5).
    const isAdmin =
      header.startsWith(BEARER) &&
      timingSafeEqual(sha256(header.slice(BEARER.length)), this.tokenHash);
    return Promise.resolve(
      isAdmin ? { id: DEV_ADMIN_ID, roles: ['admin'] } : null,
    );
  }
}
