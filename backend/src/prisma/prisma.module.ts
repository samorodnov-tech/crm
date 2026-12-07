import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/** Глобальный модуль: PrismaService доступен в любом модуле без повторного импорта */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
