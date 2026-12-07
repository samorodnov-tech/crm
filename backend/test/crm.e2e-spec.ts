import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

// Сквозной сценарий на настоящей базе (нужны docker compose up -d и npm run db:seed).
// Тест создаёт свои записи и удаляет их в конце, демо-данные не трогает.
describe('Клиенты и заказы (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string; // токены
  let manager: string;
  let managerId: number;
  let clientId: number;
  let orderId: number;
  const telegramUserId = String(Date.now()); // уникальный при каждом запуске

  const api = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = setupApp(moduleRef.createNestApplication());
    await app.init();

    admin = (await api().post('/auth/demo').send({ role: 'ADMIN' })).body
      .accessToken;
    const managerLogin = await api()
      .post('/auth/demo')
      .send({ role: 'MANAGER' });
    manager = managerLogin.body.accessToken;
    managerId = managerLogin.body.user.id;
  });

  afterAll(async () => {
    if (clientId) await api().delete(`/clients/${clientId}`).set(as(admin));
    await app.close();
  });

  describe('вход', () => {
    it('без токена → 401, /health открыт', async () => {
      await api().get('/clients').expect(401);
      await api().get('/health').expect(200);
    });

    it('битый токен → 401', async () => {
      await api().get('/clients').set(as('not.a.token')).expect(401);
    });

    it('логин по паролю выдаёт токен, неверный пароль → 401', async () => {
      const ok = await api()
        .post('/auth/login')
        .send({ email: 'admin@demo.crm', password: 'demo12345' })
        .expect(200);
      expect(ok.body).toMatchObject({
        accessToken: expect.any(String),
        user: { role: 'ADMIN' },
      });
      expect(ok.body.user).not.toHaveProperty('passwordHash');

      await api()
        .post('/auth/login')
        .send({ email: 'admin@demo.crm', password: 'wrong-password' })
        .expect(401);
    });

    it('GET /auth/me возвращает текущего пользователя', async () => {
      const res = await api().get('/auth/me').set(as(manager)).expect(200);
      expect(res.body).toMatchObject({ id: managerId, role: 'MANAGER' });
    });
  });

  describe('CRUD от имени админа', () => {
    it('POST /clients создаёт клиента, telegramUserId приходит строкой', async () => {
      const res = await api()
        .post('/clients')
        .set(as(admin))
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
      const res = await api()
        .post('/clients')
        .set(as(admin))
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
      await api()
        .post('/clients')
        .set(as(admin))
        .send({ name: 'Дубль', telegramUserId })
        .expect(409);
    });

    it('POST /orders создаёт заказ со статусом NEW по умолчанию', async () => {
      const res = await api()
        .post('/orders')
        .set(as(admin))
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
        client: { id: clientId },
      });
      orderId = res.body.id;
    });

    it('POST /orders с несуществующим клиентом → 400', async () => {
      await api()
        .post('/orders')
        .set(as(admin))
        .send({ title: 'x', service: 'BOT', clientId: 2_000_000_000 })
        .expect(400);
    });

    it('PATCH /orders/:id двигает заказ по воронке', async () => {
      const res = await api()
        .patch(`/orders/${orderId}`)
        .set(as(admin))
        .send({ status: 'IN_PROGRESS' })
        .expect(200);
      expect(res.body.status).toBe('IN_PROGRESS');
    });

    it('GET /clients/:id отдаёт клиента вместе с заказами', async () => {
      const res = await api()
        .get(`/clients/${clientId}`)
        .set(as(admin))
        .expect(200);
      expect(res.body.orders.map((o: { id: number }) => o.id)).toEqual([
        orderId,
      ]);
    });

    it('несуществующий id → 404, не число → 400', async () => {
      await api().get('/orders/2000000000').set(as(admin)).expect(404);
      await api().get('/orders/abc').set(as(admin)).expect(400);
    });
  });

  describe('права менеджера', () => {
    it('видит только своих клиентов и свои заказы', async () => {
      const clients = await api().get('/clients').set(as(manager)).expect(200);
      expect(clients.body.length).toBeGreaterThan(0);
      expect(
        clients.body.every(
          (c: { managerId: number }) => c.managerId === managerId,
        ),
      ).toBe(true);

      const orders = await api().get('/orders').set(as(manager)).expect(200);
      expect(
        orders.body.every(
          (o: { managerId: number }) => o.managerId === managerId,
        ),
      ).toBe(true);
    });

    it('чужой клиент (без менеджера) для него не существует → 404', async () => {
      await api().get(`/clients/${clientId}`).set(as(manager)).expect(404);
      await api()
        .patch(`/clients/${clientId}`)
        .set(as(manager))
        .send({ notes: 'взлом' })
        .expect(404);
    });

    it('новый клиент менеджера сразу закреплён за ним', async () => {
      const res = await api()
        .post('/clients')
        .set(as(manager))
        .send({ name: 'Клиент менеджера' })
        .expect(201);
      expect(res.body.managerId).toBe(managerId);
      await api().delete(`/clients/${res.body.id}`).set(as(admin)).expect(204);
    });

    it('не может завести заказ на чужого клиента и назначить другого менеджера', async () => {
      await api()
        .post('/orders')
        .set(as(manager))
        .send({ title: 'x', service: 'BOT', clientId })
        .expect(400);
      await api()
        .post('/clients')
        .set(as(manager))
        .send({ name: 'x', managerId: managerId + 1000 })
        .expect(400);
    });

    it('удалять не может → 403', async () => {
      await api().delete(`/clients/${clientId}`).set(as(manager)).expect(403);
    });
  });

  it('админ удаляет клиента вместе с заказами', async () => {
    await api().delete(`/clients/${clientId}`).set(as(admin)).expect(204);
    await api().get(`/orders/${orderId}`).set(as(admin)).expect(404);
    clientId = 0;
  });
});
