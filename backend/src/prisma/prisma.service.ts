import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * Подключение к базе для всего приложения.
 * Наследуемся от PrismaClient, поэтому в сервисах пишем this.prisma.client.findMany() и т.д.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(config: ConfigService) {
    // Prisma 7 ходит в Postgres через «адаптер» на базе драйвера pg
    const adapter = new PrismaPg({
      connectionString: config.getOrThrow<string>('DATABASE_URL'),
    });
    super({ adapter });
  }

  // Подключаемся при старте приложения, а не при первом запросе: ошибку доступа к базе увидим сразу
  async onModuleInit() {
    await this.$connect();
  }

  // Аккуратно закрываем соединения при остановке приложения
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
