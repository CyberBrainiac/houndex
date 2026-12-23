import { Module } from '@nestjs/common';
import { UserAccountController } from './user-account.controller.js';
import { UserAccountService } from './user-account.service.js';

/** The accounts of the customers (openspec change 261223-0911). The sign-in uses the service. */
@Module({
  controllers: [UserAccountController],
  providers: [UserAccountService],
  exports: [UserAccountService],
})
export class UserAccountModule {}
