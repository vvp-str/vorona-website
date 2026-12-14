# Белая Ворона

Многостраничный сайт-каталог и единая админ-панель. Стек: React, TypeScript, React Router SSR, Vite, PostgreSQL. Первый реализуемый вид товаров — обои; остальные получают отдельные модули.

## Локальный запуск

1. Установить зависимости: `npm ci`.
2. Скопировать `.env.example` в `.env`, указать локальное подключение PostgreSQL и адрес админки.
3. Применить схему: `npm run db:migrate`.
4. Настроить вход: `npm run admin:set -- ваш-логин` (пароль запрашивается в терминале).
5. Запустить: `npm run dev`. Адрес показан в терминале; `ADMIN_ORIGIN` должен ему соответствовать.

## Основные каталоги

| Каталог | Назначение |
|---|---|
| `app/routing/`, `app/routes/` | Декларации URL и обработчики запросов |
| `app/pages/` | Экраны; админка разделена по видам товаров |
| `app/modules/` | Серверные операции и правила предметных областей |
| `app/features/`, `app/shared/` | Повторяемые действия, стили и токены |
| `database/` | SQL-история и исполнитель миграций |
| `scripts/` | Настройка входа и обслуживание медиа |
| `tests/integration/` | Проверки доступа, обоев и админских маршрутов |
| `docs/` | Требования, архитектура, дизайн, текущий статус |

Полная карта и правила расширения: [docs/STRUCTURE.md](docs/STRUCTURE.md). Контекст для начала работы: [PROJECT.md](docs/PROJECT.md), [CURRENT_STATUS.md](docs/CURRENT_STATUS.md), [AGENTS.md](AGENTS.md).

## Проверки

`npm run build` проверяет типы и собирает приложение. После сборки доступны `npm run test:wallpapers`, `npm run test:access`, `npm run test:admin-routes`, `npm run test:admin-flow`, `npm run test:catalog` и `npm run test:search`. Интеграционным проверкам нужен локальный PostgreSQL; они используют временные таблицы или отдельную временную схему. Контракты публичных данных — в [docs/CATALOG.md](docs/CATALOG.md) и [docs/SEARCH.md](docs/SEARCH.md).

Не сохранять `.env` и загруженные файлы в Git. Общие команды запускаются из корня репозитория.
