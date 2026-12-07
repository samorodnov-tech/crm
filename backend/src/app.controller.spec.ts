import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma/prisma.service.js';

describe('AppController', () => {
  let appController: AppController;
  // Подменяем настоящую базу «заглушкой»: unit-тест не должен зависеть от Postgres
  const prismaMock = { $queryRaw: vi.fn() };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('GET /health: база отвечает → ok', async () => {
    prismaMock.$queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
    await expect(appController.getHealth()).resolves.toEqual({
      status: 'ok',
      database: 'up',
    });
  });

  it('GET /health: база недоступна → error', async () => {
    prismaMock.$queryRaw.mockRejectedValueOnce(new Error('connection refused'));
    await expect(appController.getHealth()).resolves.toEqual({
      status: 'error',
      database: 'down',
    });
  });
});
