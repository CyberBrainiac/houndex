import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/** Gives PrismaService to each module of the process (openspec change 261217-1318). */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
