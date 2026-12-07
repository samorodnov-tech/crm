# CRM для веб-студии

[![Backend CI](https://github.com/samorodnovan-tech/crm/actions/workflows/backend.yml/badge.svg)](https://github.com/samorodnovan-tech/crm/actions/workflows/backend.yml)
[![Frontend CI](https://github.com/samorodnovan-tech/crm/actions/workflows/frontend.yml/badge.svg)](https://github.com/samorodnovan-tech/crm/actions/workflows/frontend.yml)

CRM для студии веб-разработки WEB IN ACTION: клиенты, воронка заказов от заявки до сдачи, сводка с выручкой и графиками. Заявки из [Telegram-бота студии](https://github.com/samorodnovan-tech/webinaction-bot) попадают в CRM сами.

**Демо:** https://crm-webinaction.vercel.app — кнопка «Войти как администратор» или «Войти как менеджер», без регистрации
**API и Swagger:** https://crm-api-dbde.onrender.com/docs

> Сервер на бесплатном тарифе засыпает без запросов, поэтому первый вход может занять до минуты. Демо-данные пересоздаются при каждом запуске сервера: меняйте и удаляйте что угодно.

![Сводка: выручка, конверсия, графики по месяцам](docs/screenshots/dashboard.png)

| Заказы: воронка-фильтр и таблица | Карточка клиента |
|---|---|
| ![Заказы](docs/screenshots/orders.png) | ![Карточка клиента](docs/screenshots/client.png) |

## Что интересного внутри

- **Роли на уровне данных.** Менеджер видит только своих клиентов и заказы: фильтр добавляется в каждый запрос к базе, а чужая запись отвечает 404, чтобы не выдать сам факт её существования. Удалять может только админ.
- **Статистика одним SQL.** Сводка считается в PostgreSQL: `generate_series` достраивает пустые месяцы, выручка идёт по дате сдачи заказа, которую сервер ставит сам при переходе в «Сдан».
- **Заявки из бота без дублей.** Бот входит по отдельному ключу, клиент ищется по Telegram ID, повторная заявка добавляет заказ к старому клиенту. Бот шлёт заявку в фоне и повторяет, если сервер CRM спит.
- **Фильтры живут в адресе.** `/orders?status=IN_PROGRESS&search=кофе&page=2` можно отправить ссылкой, «Назад» в браузере отменяет фильтр.
- **Графики, которые можно прочитать.** Цвета статусов проверены на различимость при дальтонизме, у цвета всегда есть подпись, у каждого графика есть таблица.
- **Тесты на трёх уровнях.** Unit (Vitest), e2e API на настоящей PostgreSQL в CI, смоук в браузере на Playwright против живого демо.
- **Проект собран по этапам:** 13 PR, у каждого описание и зелёный CI. История в [закрытых PR](https://github.com/samorodnovan-tech/crm/pulls?q=is%3Apr+is%3Aclosed).

## Стек

- **Бэкенд:** Node.js, NestJS, TypeScript, PostgreSQL, Prisma 7, JWT, class-validator, Swagger
- **Инфраструктура:** Docker Compose, GitHub Actions, Render (API), Neon (PostgreSQL), Vercel (фронтенд)
- **Фронтенд:** React 19, TypeScript, TanStack Query, React Router, Tailwind CSS 4, Recharts, Vite, Vitest + Testing Library, Playwright

## Структура

```
crm/
├── backend/            # NestJS API
│   └── prisma/         # схема БД, миграции, демо-данные
├── frontend/           # React-приложение
├── docker-compose.yml  # PostgreSQL для локальной разработки
└── .env.example        # пример переменных окружения
```

## Локальный запуск

Нужны Node.js 26+ и Docker Desktop.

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

Фронтенд (во втором терминале):

```bash
cd frontend
cp .env.example .env              # адрес API
npm install
npm run dev                       # http://localhost:5173
```

На странице входа есть кнопки «Войти как администратор» и «Войти как менеджер», пароль не нужен.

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
| `POST` | `/leads` | заявка из Telegram-бота, вход по ключу `X-Api-Key` вместо JWT |

### Заявки из Telegram-бота

[Бот студии](https://github.com/samorodnovan-tech/webinaction-bot) отправляет каждую заявку в `POST /leads`:
- клиент ищется по `telegramUserId`, поэтому повторная заявка того же человека добавляет заказ к старому клиенту, а не создаёт дубль;
- контакт из заявки разбирается на телефон, email или @username;
- заказ появляется в статусе «Новая» и сразу виден в воронке;
- бот входит не как сотрудник, а по отдельному ключу `LEADS_API_KEY`, ключи сравниваются за одинаковое время (`timingSafeEqual`);
- бот шлёт заявку в фоне и повторяет попытку, если сервер CRM спит, а сама заявка уже сохранена в базе бота.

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

## Фронтенд

- **Воронка вверху страницы заказов** показывает, сколько заказов и денег на каждой стадии, и работает как фильтр: клик по стадии оставляет в таблице только её заказы
- **Фильтры в адресе страницы** (`/orders?status=IN_PROGRESS&search=кофе&page=2`): ссылкой можно поделиться, кнопка «Назад» отменяет фильтр
- **TanStack Query** кэширует ответы. При смене страницы старая таблица остаётся на экране, пока грузится новая; после смены статуса список и воронка перезапрашиваются сами
- Поиск с задержкой 300 мс: запрос уходит, когда пользователь перестал печатать
- Статус заказа меняется прямо в строке таблицы
- **Сводка** (`/dashboard`): выручка, деньги в работе, средний чек и конверсия; графики выручки и новых заказов за полгода, что заказывают и откуда приходят клиенты. Админ видит всю студию и рейтинг менеджеров, менеджер только свои цифры. У каждого графика есть подсказка при наведении и кнопка «Показать таблицей»
- **Карточка клиента** (`/clients/:id`): контакты, редактирование, все заказы клиента со сменой статуса, добавление заказа. Админ может переназначить менеджера и удалить клиента
- Цвета статусов проверены на различимость при дальтонизме, и рядом с цветом всегда есть подпись
- Вёрстка работает на телефоне: меню переезжает наверх, таблицы прокручиваются вбок
- Палитра взята из бренда студии (тёмно-синий и барвинковый из Mini App бота), шрифты Unbounded и Onest

Смоук-тест в браузере (Playwright): вход админом → сводка → заказы → карточка клиента, и вход менеджером.

```bash
cd frontend
npm run e2e                                                   # против локальных API и dev-сервера
E2E_BASE_URL=https://crm-webinaction.vercel.app npm run e2e   # против живого демо
SCREENSHOTS=1 E2E_BASE_URL=https://crm-webinaction.vercel.app npm run e2e  # заодно обновить скриншоты README
```

## CI

На каждый PR и пуш в `main` GitHub Actions проверяет обе части проекта.

- **Бэкенд:** PostgreSQL в контейнере → Prettier → oxlint → сборка → миграции и seed на чистой базе → unit- и e2e-тесты
- **Фронтенд:** Prettier → oxlint → проверка типов → unit-тесты → сборка

Каждый workflow запускается только когда меняется его часть. PR с красной проверкой не сливается.

## Деплой

- **API:** Render, описан в [`render.yaml`](render.yaml) (Blueprint). **База:** PostgreSQL на Neon (бесплатная база Render удаляется через 30 дней). При каждом запуске сервер применяет миграции и пересоздаёт демо-данные, поэтому витрина всегда в порядке
- **Фронтенд:** Vercel, корень проекта `frontend`, переменная `VITE_API_URL` = адрес API. [`frontend/vercel.json`](frontend/vercel.json) отдаёт `index.html` на любой адрес, чтобы работали прямые ссылки вроде `/clients/5`
- Бесплатный сервер на Render засыпает без запросов. Страница входа будит его заранее и предупреждает, если вход занимает дольше 3 секунд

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
- [x] **6. Фронтенд, часть 1:** вход и демо-вход, таблица заказов с воронкой, фильтрами, поиском и пагинацией
- [x] **7. Фронтенд, часть 2:** список и карточка клиента, сводка с графиками
- [x] **8. Деплой:** API на Render, база на Neon, сайт на Vercel
- [x] **9. Заявки из Telegram-бота:** `POST /leads` с ключом, клиент без дублей, заказ в статусе «Новая»
- [x] **10. Витрина:** README со скриншотами, смоук-тест на Playwright против живого демо
