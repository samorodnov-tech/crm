import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ClientsModule } from './clients/clients.module.js';
import { PrismaExceptionFilter } from './common/prisma-exception.filter.js';
import { LeadsModule } from './leads/leads.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StatsModule } from './stats/stats.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    // Читает backend/.env и делает переменные доступными через ConfigService
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ClientsModule,
    OrdersModule,
    StatsModule,
    LeadsModule,
  ],
  controllers: [AppController],
  // Фильтр через APP_FILTER работает для всего приложения, в том числе в e2e-тестах
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
