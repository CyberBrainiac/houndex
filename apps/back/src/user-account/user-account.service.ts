import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { Account } from '@repo/shared';
import type { SessionUser } from '../common/auth/session-user.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { IdentityProvider } from '../generated/prisma/client.js';

// The accounts of the customers (openspec change 261223-0911, UA5–UA8).

/** The most characters of `app_user.name`. */
const NAME_MAX = 100;

/** The profile of a person at a sign-in provider. The caller verified it (UA6). */
export interface ProviderProfile {
  readonly provider: IdentityProvider;
  /** The ID of the person at the provider, for example the `sub` of Google. */
  readonly providerUserId: string;
  readonly email: string;
  readonly name: string;
}

/** True for the error of a unique index. */
function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

@Injectable()
export class UserAccountService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Finds or creates the customer of a provider profile, and gives the session user. The
   * sign-in calls it with a verified profile (UA6).
   */
  async signIn(profile: ProviderProfile): Promise<SessionUser> {
    const known = await this.updateKnown(profile);
    if (known) return known;
    try {
      return await this.create(profile);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      // Another request made the customer at the same time.
      const other = await this.updateKnown(profile);
      if (!other) throw error;
      return other;
    }
  }

  /** The account of the session user. A session with no customer row gives 401 (UA7). */
  async getAccount(userId: string): Promise<Account> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        roles: true,
        createdAt: true,
      },
    });
    if (!user) throw new UnauthorizedException();
    return { ...user, createdAt: user.createdAt.toISOString() };
  }

  /** Deletes the customer. The foreign keys delete all data of the customer (UA8). */
  async deleteAccount(userId: string): Promise<void> {
    await this.prisma.user.deleteMany({ where: { id: userId } });
  }

  /** Updates the customer of a known identity. Gives `null` for a new identity. */
  private async updateKnown(
    profile: ProviderProfile,
  ): Promise<SessionUser | null> {
    const { provider, providerUserId } = profile;
    const identity = await this.prisma.userIdentity.findUnique({
      where: { provider_providerUserId: { provider, providerUserId } },
      select: { userId: true },
    });
    if (!identity) return null;
    return this.prisma.user.update({
      where: { id: identity.userId },
      data: this.profileFields(profile),
      select: { id: true, roles: true },
    });
  }

  /** The customer and the identity: Prisma writes a nested create in one transaction. */
  private create(profile: ProviderProfile): Promise<SessionUser> {
    const { provider, providerUserId } = profile;
    return this.prisma.user.create({
      data: {
        ...this.profileFields(profile),
        identities: { create: { provider, providerUserId } },
      },
      select: { id: true, roles: true },
    });
  }

  /** The fields that each sign-in writes. */
  private profileFields({ email, name }: ProviderProfile) {
    return {
      email,
      // PostgreSQL counts code points, so an emoji is one character.
      name: Array.from(name).slice(0, NAME_MAX).join(''),
      lastSignInAt: new Date(),
    };
  }
}
