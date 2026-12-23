import { Injectable } from '@nestjs/common';
import { ErrorCodes } from '@repo/shared';
import type { ChosenStatus } from '@repo/shared';
import { PrismaService } from '../common/database/prisma.service.js';
import { CustomException } from '../common/errors/custom.exception.js';
import { vacancyAccessSql } from './vacancy-access.js';

/** The statuses of the vacancies for the customers (openspec change 261223-0916, VS4, VS5). */
@Injectable()
export class UserVacancyService {
  constructor(private readonly prisma: PrismaService) {}

  /** Saves the status, and one event when it is not the status of now. */
  async setStatus(
    userId: string,
    vacancyId: number,
    status: ChosenStatus,
  ): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const found = await tx.$queryRaw<unknown[]>`
        SELECT v.id FROM vacancy v
        WHERE v.id = ${vacancyId} AND ${vacancyAccessSql(userId)}`;
      if (found.length === 0) {
        throw new CustomException(
          ErrorCodes.RESOURCE_NOT_FOUND,
          `Vacancy ${vacancyId} not found`,
        );
      }
      // One statement, so parallel requests write one row after another. No row changes for the
      // same status.
      const changed = await tx.$executeRaw`
        INSERT INTO user_vacancy (user_id, vacancy_id, status, created_at, updated_at)
        VALUES (${userId}::uuid, ${vacancyId}, ${status}::"UserVacancyStatus", ${now}, ${now})
        ON CONFLICT (user_id, vacancy_id) DO UPDATE
          SET status = excluded.status, updated_at = excluded.updated_at
          WHERE user_vacancy.status <> excluded.status`;
      if (changed === 0) return;
      await tx.userVacancyEvent.create({
        data: { userId, vacancyId, status, createdAt: now },
      });
    });
  }
}
