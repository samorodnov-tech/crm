# CRM для веб-студии

CRM для небольшой студии веб-разработки: клиенты, заявки, проекты и дашборд со статистикой. Заявки из Telegram-бота студии будут попадать в CRM автоматически.

> 🚧 В разработке. Проект собирается по этапам, каждый этап оформлен отдельным PR.

## Стек

- **Бэкенд:** Node.js, NestJS, TypeScript, PostgreSQL (Prisma, JWT и Swagger появятся на следующих этапах)
- **Инфраструктура:** Docker Compose
- **Фронтенд:** React + TanStack Query (позже)

## Структура

```
crm/
├── backend/            # NestJS API
├── docker-compose.yml  # PostgreSQL для локальной разработки
└── .env.example        # пример переменных окружения
```

## Локальный запуск

Нужны Node.js 22+ и Docker Desktop.

```bash
cp .env.example .env        # переменные окружения
docker compose up -d        # поднять PostgreSQL
cd backend && npm install   # поставить зависимости
npm run start:dev           # API на http://localhost:3000
```

## Скрипты бэкенда

| Команда | Что делает |
|---|---|
| `npm run start:dev` | запуск с перезагрузкой при изменениях |
| `npm run build` | сборка в `dist/` |
| `npm test` | unit-тесты (Vitest) |
| `npm run lint` | линтер (oxlint) |

## Этапы

- [x] **0. Каркас:** NestJS, PostgreSQL в Docker Compose
- [ ] 1. База данных: Prisma, схема, миграции, демо-данные
- [ ] 2. API клиентов и заявок, валидация, Swagger
- [ ] 3. Авторизация: JWT, роли, демо-вход
- [ ] 4. Фильтры, поиск, пагинация, статистика
- [ ] 5. Тесты и CI
- [ ] 6–7. Фронтенд: таблица заявок, карточка клиента, дашборд
- [ ] 8. Деплой
- [ ] 9. Заявки из Telegram-бота
