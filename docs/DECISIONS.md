# Architecture Decisions

## ADR-001: React, TypeScript, and Vite

**Status:** Accepted
**Date:** 2026-12-10

The project uses React, TypeScript, and Vite because the site needs component-based UI, type safety, and a fast local development loop.

## ADR-002: Keep the First Screen Lightweight

**Status:** Accepted
**Date:** 2026-12-10

The initial implementation uses local CSS and no UI framework. This keeps the foundation small while the Figma visual language is being transferred.

## ADR-003: One SSR application and PostgreSQL

**Status:** Accepted
**Date:** 2026-12-12

The site now uses React Router in framework mode with Node.js SSR and PostgreSQL through `pg`. The public site and admin routes share one deployment and database. Product-specific modules keep wallpaper rules separate from future product types. New types require code and migrations; a generic catalog builder is outside the agreed scope.

## ADR-004: Atomic wallpaper collections and managed images

**Status:** Accepted
**Date:** 2026-12-12

Collection changes run in a database transaction. A global product table enforces article uniqueness; wallpaper tables hold collection, group, attribute, and variant data. The main article is constrained to its group. Files are staged in local storage and claimed by one collection on save. Database transactions cannot include filesystem deletion, so expired and detached files enter a retryable cleanup queue. Deployment storage and automatic cleanup scheduling remain open.

## ADR-005: One shared admin account with separate sessions

**Status:** Accepted
**Date:** 2026-12-12

The owner chose one login and password for all administrators. A database index enforces one account. Passwords use salted scrypt; browsers receive separate eight-hour sessions whose tokens are stored only as hashes. Changing shared credentials revokes all sessions. Write requests require an exact configured `Origin`, and login attempts are limited. This choice cannot identify individual editors or revoke only one person's access; reconsider it if individual accountability becomes necessary.

## ADR-006: Server routes before the admin interface

**Status:** Accepted
**Date:** 2026-12-12

Routes for login, sessions, wallpaper collection management, reference values, image upload, and image delivery connect the existing modules without a UI. Administrative reads require a session; writes check session and origin before parsing the body. Raw image requests and JSON have size limits. The admin interface and public catalog remain separate follow-up work.


## 2026-12-14 — Группировка по области и экрану

Декларации маршрутов вынесены в `app/routing/`, route-модули разделены на `public/` и `admin/`, внутри админки — по общим возможностям и видам товаров. UI обоев находится в `pages/admin/wallpapers/` с отдельными экранами действий, списка и редактора. Общий диспетчер по адресу страницы удалён, чтобы каждый новый вид получал собственную область вместо роста единого файла. Проверка сессии остаётся в каждом защищённом маршруте.

Тесты отделены от эксплуатационных команд: `tests/integration/` и `scripts/` соответственно. Мигратор находится рядом с SQL в `database/tools/`, но SQL-история сохраняет общую последовательность: между предметными областями есть внешние ключи, а имена уже применённых миграций записаны в базе. Это реорганизация исходников, без изменения модели данных и публичных URL. Полная карта — в [STRUCTURE.md](./STRUCTURE.md).
