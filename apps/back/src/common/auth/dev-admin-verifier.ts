import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { PrismaService } from '../database/prisma.service.js';
import type { SessionUser } from './session-user.js';
import type { SessionVerifier } from './session-verifier.js';

/** The account of the token. No customer has this ID (openspec change 261223-1259, DA3). */
const DEV_ADMIN = {
  id: '00000000-0000-0000-0000-000000000000',
  email: 'developer@houndex.example',
  name: 'Developer',
  roles: ['admin' as const],
};
const BEARER = 'Bearer ';
/** The session cookie of the front app (openspec change 261223-1514, DS1). */
const COOKIE = '__Host-session=';

/** Two hashes always have the same length, which `timingSafeEqual()` needs. */
function sha256(text: string): Buffer {
  return createHash('sha256').update(text).digest();
}

/** The token of `Authorization: Bearer`, else of the session cookie (DS2). */
function tokenOf(request: Request): string | undefined {
  const header = request.get('authorization');
  if (header?.startsWith(BEARER)) return header.slice(BEARER.length);
  return request
    .get('cookie')
    ?.split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(COOKIE))
    ?.slice(COOKIE.length);
}

/**
 * Gives an admin session to a request with DEV_ADMIN_TOKEN, so a developer can use the app and
 * the admin endpoints with no sign-in. app.module.ts uses it only in development. The sign-in
 * change deletes it (openspec changes 261223-1259, DA2, DA4, DA5; 261223-1514, DS2, DS3, DS10).
 */
export class DevAdminVerifier implements SessionVerifier {
  private readonly tokenHash: Buffer;

  constructor(
    token: string,
    private readonly prisma: PrismaService,
  ) {
    this.tokenHash = sha256(token);
  }

  async verify(request: Request): Promise<SessionUser | null> {
    const token = tokenOf(request);
    // Compare in constant time (SEC-07.5).
    if (!token || !timingSafeEqual(sha256(token), this.tokenHash)) return null;

    // The endpoints of a customer need the row. A new database or DELETE /me has no row (DS3).
    await this.prisma.user.createMany({
      data: [DEV_ADMIN],
      skipDuplicates: true,
    });
    return { id: DEV_ADMIN.id, roles: [...DEV_ADMIN.roles] };
  }
}
