import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

// Заявки из бота на настоящей базе. Ключ берём из окружения (.env или CI)
describe('Заявки из Telegram-бота (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let clientId: number | undefined;
  const key = process.env.LEADS_API_KEY ?? '';
  const telegramUserId = String(Date.now());
  const lead = {
    telegramUserId,
    username: 'e2e_lead',
    name: 'Тест Заявкин',
    service: 'BOT',
    description: 'Бот для записи на стрижку',
    contact: '+7 900 000-00-00',
    budget: '30–80 тыс. ₽',
  };

  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    expect(key, 'LEADS_API_KEY должен быть в окружении').not.toBe('');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = setupApp(moduleRef.createNestApplication());
    await app.init();
    admin = (await api().post('/auth/demo').send({ role: 'ADMIN' })).body
      .accessToken;
  });

  afterAll(async () => {
    if (clientId) {
      await api()
        .delete(`/clients/${clientId}`)
        .set({ Authorization: `Bearer ${admin}` });
    }
    await app.close();
  });

  it('без ключа или с чужим ключом → 401', async () => {
    await api().post('/leads').send(lead).expect(401);
    await api().post('/leads').set('X-Api-Key', 'wrong').send(lead).expect(401);
  });

  it('кривая заявка → 400', async () => {
    await api()
      .post('/leads')
      .set('X-Api-Key', key)
      .send({ ...lead, service: 'PIZZA', telegramUserId: 'abc' })
      .expect(400);
  });

  it('первая заявка создаёт клиента из Telegram и новый заказ', async () => {
    const res = await api()
      .post('/leads')
      .set('X-Api-Key', key)
      .send(lead)
      .expect(201);
    expect(res.body).toMatchObject({ newClient: true });
    clientId = res.body.clientId;

    const card = await api()
      .get(`/clients/${clientId}`)
      .set({ Authorization: `Bearer ${admin}` })
      .expect(200);
    expect(card.body).toMatchObject({
      name: 'Тест Заявкин',
      source: 'TELEGRAM',
      telegram: '@e2e_lead',
      phone: '+7 900 000-00-00',
      telegramUserId,
    });
    expect(card.body.orders).toHaveLength(1);
    expect(card.body.orders[0]).toMatchObject({
      status: 'NEW',
      service: 'BOT',
      title: 'Заявка из бота: Telegram-бот',
    });
    expect(card.body.orders[0].description).toContain('Бюджет: 30–80 тыс. ₽');
  });

  it('повторная заявка того же человека — тот же клиент, второй заказ', async () => {
    const res = await api()
      .post('/leads')
      .set('X-Api-Key', key)
      .send({ ...lead, name: 'Другое Имя', contact: 'test@example.com' })
      .expect(201);
    expect(res.body).toMatchObject({ clientId, newClient: false });

    const card = await api()
      .get(`/clients/${clientId}`)
      .set({ Authorization: `Bearer ${admin}` });
    expect(card.body.name).toBe('Тест Заявкин'); // имя не перезаписали
    expect(card.body.email).toBe('test@example.com');
    expect(card.body.orders).toHaveLength(2);
  });
});
