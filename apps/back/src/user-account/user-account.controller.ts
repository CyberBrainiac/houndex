import { Controller, Delete, Get, HttpCode } from '@nestjs/common';
import type { Account } from '@repo/shared';
import { CurrentUser } from '../common/auth/current-user.decorator.js';
import type { SessionUser } from '../common/auth/session-user.js';
import { UserAccountService } from './user-account.service.js';

/** The account of the session user (openspec change 261223-0911, UA7, UA8). */
@Controller('me')
export class UserAccountController {
  constructor(private readonly accounts: UserAccountService) {}

  @Get()
  read(@CurrentUser() user: SessionUser): Promise<Account> {
    return this.accounts.getAccount(user.id);
  }

  @Delete()
  @HttpCode(204)
  remove(@CurrentUser() user: SessionUser): Promise<void> {
    return this.accounts.deleteAccount(user.id);
  }
}
