# CRM для веб-студии

[![Backend CI](https://github.com/samorodnovan-tech/crm/actions/workflows/backend.yml/badge.svg)](https://github.com/samorodnovan-tech/crm/actions/workflows/backend.yml)

CRM для небольшой студии веб-разработки: клиенты, заявки, проекты и дашборд со статистикой. Заявки из Telegram-бота студии будут попадать в CRM автоматически.

> 🚧 В разработке. Проект собирается по этапам, каждый этап оформлен отдельным PR.

## Стек

- **Бэкенд:** Node.js, NestJS, TypeScript, PostgreSQL, Prisma 7, JWT, class-validator, Swagger
- **Инфраструктура:** Docker Compose, GitHub Actions
- **Фронтенд:** React + TanStack Query (позже)

## Структура

```
crm/
├── backend/            # NestJS API
│   └── prisma/         # схема БД, миграции, демо-данные
├── docker-compose.yml  # PostgreSQL для локальной разработки
└── .env.example        # пример переменных окружения
```

## Локальный запуск

Нужны Node.js 22+ и Docker Desktop.

```bash
cp .env.example .env              # переменные для Docker
docker compose up -d              # поднять PostgreSQL
cd backend
cp .env.example .env              # строка подключения к базе
npm install                       # зависимости + генерация Prisma Client
npm run db:migrate                # создать таблицы
npm run db:seed                   # заполнить демо-данными
npm run start:dev                 # API на http://localhost:3000
```

Проверка: `curl localhost:3000/health` → `{"status":"ok","database":"up"}`.

Документация API (Swagger): http://localhost:3000/docs. Выполни `POST /auth/demo`, скопируй `accessToken`, нажми **Authorize** и вставь токен: после этого все запросы будут идти от твоего имени.

Демо-аккаунты после seed: `admin@demo.crm` (админ), `anna@demo.crm` и `oleg@demo.crm` (менеджеры), пароль `demo12345`.
```

## Скрипты бэкенда

| Команда | Что делает |
|---|---|
| `npm run start:dev` | запуск с перезагрузкой при изменениях |
| `npm run build` | сборка в `dist/` |
| `npm test` | unit-тесты (Vitest) |
| `npm run test:e2e` | e2e-тесты (нужна запущенная база) |
| `npm run db:migrate` | применить миграции / создать новую после правки схемы |
| `npm run db:seed` | пересоздать демо-данные |
| `npm run db:studio` | Prisma Studio: просмотр базы в браузере |
| `npm run lint` | линтер (oxlint) |
| `npm run format:check` | проверка стиля кода (Prettier) |

## API

| Метод | Адрес | Что делает |
|---|---|---|
| `GET` | `/health` | жив ли сервер и база (без входа) |
| `POST` | `/auth/login` | вход по email и паролю → JWT |
| `POST` | `/auth/demo` | демо-вход без пароля, `{"role":"ADMIN"}` или `"MANAGER"` |
| `GET` | `/auth/me` | кто я |
| `GET` | `/users` | список сотрудников |
| `GET` / `POST` | `/clients` | список клиентов (поиск, фильтры, пагинация) / создать клиента |
| `GET` / `PATCH` / `DELETE` | `/clients/:id` | клиент с его заказами / изменить / удалить вместе с заказами |
| `GET` / `POST` | `/orders` | список заказов (поиск, фильтры, сортировка, пагинация) / создать заказ |
| `GET` / `PATCH` / `DELETE` | `/orders/:id` | заказ / изменить (например, статус) / удалить |
| `GET` | `/stats/dashboard` | цифры для дашборда: выручка, воронка, конверсия, графики по месяцам |

### Списки

```
GET /orders?status=NEW,IN_PROGRESS&service=BOT&search=кофе&dateFrom=2026-10-01&dateTo=2026-12-31&sortBy=budget&sortOrder=desc&page=2&limit=20
```

Ответ: `{ data: [...], meta: { total, page, limit, totalPages } }`. Фильтры заказов: `status`, `service` (можно несколько через запятую), `clientId`, `managerId`, `dateFrom`, `dateTo`, `search` (название, клиент, компания). Сортировка: `createdAt`, `budget`, `deadline`, `status`, `title`. `limit` не больше 100.

Все адреса, кроме `/health`, `/auth/login` и `/auth/demo`, требуют заголовок `Authorization: Bearer <токен>`.

### Роли

| | Админ | Менеджер |
|---|---|---|
| Клиенты и заказы | все | только свои (чужие → `404`) |
| Создание | любому менеджеру | закрепляются за ним самим |
| Удаление | ✅ | ❌ `403` |

Входные данные проверяются по DTO: неверные или лишние поля → `400` со списком ошибок. Ошибки базы переводятся в понятные коды: нет записи → `404`, ссылка на несуществующего клиента → `400`, дубль `telegramUserId` → `409`.

## CI

На каждый PR и пуш в `main` GitHub Actions поднимает PostgreSQL в контейнере и прогоняет: Prettier → oxlint → сборку → миграции и seed на чистой базе → unit- и e2e-тесты. PR с красной проверкой не сливается.

## Схема данных

```mermaid
erDiagram
    User ||--o{ Client : "ведёт"
    User ||--o{ Order : "отвечает за"
    Client ||--o{ Order : "заказывает"

    User {
        int id
        string email
        string name
        Role role "ADMIN / MANAGER"
    }
    Client {
        int id
        string name
        string company
        string phone
        bigint telegramUserId "для заявок из бота"
        ClientSource source
    }
    Order {
        int id
        string title
        ServiceType service
        OrderStatus status "NEW → NEGOTIATION → IN_PROGRESS → DONE / CANCELLED"
        int budget
        datetime deadline
        datetime completedAt "для выручки по месяцам"
    }
```

Заявка и проект — один и тот же заказ на разных стадиях воронки, поэтому отдельной таблицы «проекты» нет.

## Этапы

- [x] **0. Каркас:** NestJS, PostgreSQL в Docker Compose
- [x] **1. База данных:** Prisma, схема, миграции, демо-данные
- [x] **2. API:** CRUD клиентов и заказов, валидация, Swagger
- [x] **3. Авторизация:** JWT, роли, демо-вход
- [x] **4. Списки и статистика:** фильтры, поиск, пагинация, дашборд
- [x] **5. CI:** GitHub Actions с PostgreSQL, линтер, тесты
- [ ] 6–7. Фронтенд: таблица заявок, карточка клиента, дашборд
- [ ] 8. Деплой
- [ ] 9. Заявки из Telegram-бота
