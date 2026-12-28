import { Injectable } from '@nestjs/common';
import { ErrorCodes } from '@repo/shared';
import { PrismaService } from '../../common/database/prisma.service.js';
import { CustomException } from '../../common/errors/custom.exception.js';

@Injectable()
export class UnsubscribeService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Turns the digest off for the customer who got the digest with this ID. A second call changes
   * nothing and is no error (openspec change 261226-1416, UN1, UN2).
   */
  async unsubscribe(token: string): Promise<void> {
    const digest = await this.prisma.emailDigest.findUnique({
      where: { id: token },
      select: { userId: true },
    });
    if (!digest) {
      throw new CustomException(
        ErrorCodes.RESOURCE_NOT_FOUND,
        'Email digest not found',
      );
    }
    await this.prisma.notificationSetting.updateMany({
      where: { userId: digest.userId },
      data: { emailDigestSince: null },
    });
  }
}
