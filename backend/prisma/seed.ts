// Демо-данные для CRM: сотрудники, клиенты и заказы за последние полгода.
// Запуск: npx prisma db seed (очищает таблицы и заполняет заново)
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  ClientSource,
  OrderStatus,
  PrismaClient,
  Role,
  ServiceType,
} from '../src/generated/prisma/client.js';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// Пароль демо-аккаунтов: он публичный, на нём строится «демо-вход без регистрации»
const DEMO_PASSWORD = 'demo12345';

// Предсказуемый генератор случайных чисел: при каждом запуске seed данные одинаковые
let state = 42;
function random(): number {
  state = (state * 1103515245 + 12345) % 2 ** 31;
  return state / 2 ** 31;
}
const pick = <T>(items: readonly T[]): T =>
  items[Math.floor(random() * items.length)];
const between = (min: number, max: number) =>
  Math.floor(min + random() * (max - min + 1));

const FIRST_NAMES = [
  'Анна',
  'Иван',
  'Мария',
  'Дмитрий',
  'Елена',
  'Алексей',
  'Ольга',
  'Сергей',
  'Наталья',
  'Павел',
  'Ксения',
  'Артём',
];
const LAST_NAMES = [
  'Смирнов',
  'Кузнецов',
  'Попов',
  'Волков',
  'Соколов',
  'Лебедев',
  'Козлов',
  'Новиков',
  'Морозов',
  'Орлов',
];
const COMPANIES = [
  'Кофейня «Зерно»',
  'Барбершоп «Борода»',
  'Студия йоги «Прана»',
  'ООО «СтройДом»',
  'Пекарня «Хлебница»',
  'Автосервис «Гараж»',
  'Школа английского «Speak»',
  'Цветочный «Флора»',
  'Фитнес-клуб «Пульс»',
  'Ветклиника «Лапа»',
  null,
  null,
];

const ORDER_TITLES: Record<ServiceType, string[]> = {
  SITE: [
    'Лендинг для акции',
    'Корпоративный сайт',
    'Сайт-визитка',
    'Редизайн сайта',
  ],
  APP: [
    'MVP мобильного приложения',
    'Личный кабинет клиента',
    'Веб-приложение для записи',
  ],
  BOT: [
    'Бот для записи клиентов',
    'Бот с Mini App каталога',
    'Бот приёма заявок',
  ],
  AUTOMATION: [
    'Связка CRM и Google Таблиц',
    'Автоматические уведомления',
    'Интеграция с 1С',
  ],
  SUPPORT: ['Поддержка сайта', 'Доработки по сайту', 'Хостинг и обновления'],
  OTHER: ['Консультация по проекту', 'Аудит сайта'],
};
const BUDGET_RANGE: Record<ServiceType, [number, number]> = {
  SITE: [25_000, 100_000],
  APP: [120_000, 400_000],
  BOT: [15_000, 70_000],
  AUTOMATION: [20_000, 80_000],
  SUPPORT: [10_000, 25_000],
  OTHER: [5_000, 15_000],
};

const DAY = 24 * 60 * 60 * 1000;

async function main() {
  // Очищаем в обратном порядке связей: сначала заказы, потом клиенты, потом сотрудники
  await prisma.order.deleteMany();
  await prisma.client.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@demo.crm',
      name: 'Админ Демо',
      role: Role.ADMIN,
      passwordHash,
    },
  });
  const managers = await Promise.all(
    [
      { email: 'anna@demo.crm', name: 'Анна Менеджер' },
      { email: 'oleg@demo.crm', name: 'Олег Менеджер' },
    ].map((m) =>
      prisma.user.create({ data: { ...m, role: Role.MANAGER, passwordHash } }),
    ),
  );
  const staff = [admin, ...managers];

  const sources = Object.values(ClientSource);
  const services = Object.values(ServiceType);
  const now = Date.now();
  let orderCount = 0;

  for (let i = 0; i < 30; i++) {
    const firstName = pick(FIRST_NAMES);
    const lastName = pick(LAST_NAMES);
    const female = /[ая]$/.test(firstName);
    const source = pick(sources);
    const clientCreated = new Date(now - between(1, 180) * DAY);
    const manager = random() < 0.85 ? pick(managers) : null;

    const client = await prisma.client.create({
      data: {
        name: `${firstName} ${female ? `${lastName}а` : lastName}`,
        company: pick(COMPANIES),
        email: `client${i + 1}@example.com`,
        phone: `+7 9${between(10, 99)} ${between(100, 999)}-${between(10, 99)}-${between(10, 99)}`,
        telegram: source === ClientSource.TELEGRAM ? `@client_${i + 1}` : null,
        telegramUserId:
          source === ClientSource.TELEGRAM ? BigInt(100_000_000 + i) : null,
        source,
        createdAt: clientCreated,
        managerId: manager?.id ?? null,
      },
    });

    // У клиента 1–3 заказа, созданные не раньше самого клиента
    const ordersForClient = between(1, 3);
    for (let j = 0; j < ordersForClient; j++) {
      const service = pick(services);
      const daysSinceClient = Math.max(
        0,
        Math.floor((now - clientCreated.getTime()) / DAY),
      );
      const createdAt = new Date(
        clientCreated.getTime() + between(0, daysSinceClient) * DAY,
      );
      const ageDays = (now - createdAt.getTime()) / DAY;
      // Чем старее заказ, тем дальше он продвинулся по воронке
      const status: OrderStatus =
        ageDays < 7
          ? pick([OrderStatus.NEW, OrderStatus.NEW, OrderStatus.NEGOTIATION])
          : ageDays < 40
            ? pick([
                OrderStatus.NEGOTIATION,
                OrderStatus.IN_PROGRESS,
                OrderStatus.IN_PROGRESS,
                OrderStatus.CANCELLED,
              ])
            : pick([
                OrderStatus.DONE,
                OrderStatus.DONE,
                OrderStatus.DONE,
                OrderStatus.IN_PROGRESS,
                OrderStatus.CANCELLED,
              ]);
      const [min, max] = BUDGET_RANGE[service];

      await prisma.order.create({
        data: {
          title: pick(ORDER_TITLES[service]),
          service,
          status,
          budget:
            random() < 0.9 ? Math.round(between(min, max) / 1000) * 1000 : null,
          deadline:
            status === OrderStatus.IN_PROGRESS
              ? new Date(now + between(3, 45) * DAY)
              : null,
          // Сданный заказ закрывается через 1–6 недель после создания, но не в будущем
          completedAt:
            status === OrderStatus.DONE
              ? new Date(
                  Math.min(now, createdAt.getTime() + between(7, 40) * DAY),
                )
              : null,
          createdAt,
          clientId: client.id,
          managerId: client.managerId ?? pick(staff).id,
        },
      });
      orderCount++;
    }
  }

  console.log(
    `✅ Seed: сотрудников — ${staff.length}, клиентов — 30, заказов — ${orderCount}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
