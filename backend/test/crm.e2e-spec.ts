import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

// Сквозной сценарий на настоящей базе (нужен docker compose up -d).
// Тест создаёт свои записи и удаляет их в конце, демо-данные не трогает.
describe('Клиенты и заказы (e2e)', () => {
  let app: INestApplication<App>;
  let clientId: number;
  let orderId: number;
  const telegramUserId = String(Date.now()); // уникальный при каждом запуске

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = setupApp(moduleRef.createNestApplication());
    await app.init();
  });

  afterAll(async () => {
    if (clientId)
      await request(app.getHttpServer()).delete(`/clients/${clientId}`);
    await app.close();
  });

  it('POST /clients создаёт клиента, telegramUserId приходит строкой', async () => {
    const res = await request(app.getHttpServer())
      .post('/clients')
      .send({ name: 'E2E Клиент', source: 'TELEGRAM', telegramUserId })
      .expect(201);
    expect(res.body).toMatchObject({
      name: 'E2E Клиент',
      source: 'TELEGRAM',
      telegramUserId,
    });
    clientId = res.body.id;
  });

  it('POST /clients с ошибками → 400 со списком проблем', async () => {
    const res = await request(app.getHttpServer())
      .post('/clients')
      .send({ name: '', email: 'not-an-email', unknownField: 1 })
      .expect(400);
    expect(res.body.message).toEqual(
      expect.arrayContaining([
        'name should not be empty',
        'email must be an email',
        'property unknownField should not exist',
      ]),
    );
  });

  it('повторный telegramUserId → 409', async () => {
    await request(app.getHttpServer())
      .post('/clients')
      .send({ name: 'Дубль', telegramUserId })
      .expect(409);
  });

  it('POST /orders создаёт заказ со статусом NEW по умолчанию', async () => {
    const res = await request(app.getHttpServer())
      .post('/orders')
      .send({
        title: 'Бот приёма заявок',
        service: 'BOT',
        budget: 30000,
        clientId,
      })
      .expect(201);
    expect(res.body).toMatchObject({
      status: 'NEW',
      budget: 30000,
      client: { id: clientId, name: 'E2E Клиент' },
    });
    orderId = res.body.id;
  });

  it('POST /orders с несуществующим клиентом → 400', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .send({ title: 'x', service: 'BOT', clientId: 2_000_000_000 })
      .expect(400);
  });

  it('PATCH /orders/:id двигает заказ по воронке', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/orders/${orderId}`)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);
    expect(res.body.status).toBe('IN_PROGRESS');
  });

  it('GET /clients/:id отдаёт клиента вместе с заказами', async () => {
    const res = await request(app.getHttpServer())
      .get(`/clients/${clientId}`)
      .expect(200);
    expect(res.body.orders).toHaveLength(1);
    expect(res.body.orders[0].id).toBe(orderId);
  });

  it('несуществующий id → 404, не число → 400', async () => {
    await request(app.getHttpServer()).get('/orders/2000000000').expect(404);
    await request(app.getHttpServer()).get('/orders/abc').expect(400);
  });

  it('DELETE /clients/:id удаляет клиента вместе с заказами', async () => {
    await request(app.getHttpServer())
      .delete(`/clients/${clientId}`)
      .expect(204);
    await request(app.getHttpServer()).get(`/orders/${orderId}`).expect(404);
    clientId = 0;
  });
});
