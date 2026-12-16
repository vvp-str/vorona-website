# Repository Guidelines

## Project Structure

This repository contains the Vorona business website, built with React, TypeScript, React Router SSR, Vite, and PostgreSQL. Route declarations live in `app/routing/`; handlers in `app/routes/public/` and `app/routes/admin/`. UI lives in `app/pages/`; admin screens are grouped by product type, e.g. `app/pages/admin/wallpapers/`. Server modules live in `app/modules/`, HTTP helpers in `app/infrastructure/http/`, migrations in `database/migrations/`, maintenance commands in `scripts/access/` and `scripts/media/`, integration checks in `tests/integration/`, and project context in `docs/`. See `docs/STRUCTURE.md` before adding a new area.

## Development Commands

- `npm run dev` starts the local SSR development server.
- `npm run build` type-checks and builds client and server output in `build/`.
- `npm run preview` serves the production build locally.
- `npm run db:migrate` applies pending PostgreSQL migrations from `.env`.
- `npm run test:wallpapers`, `npm run test:access`, `npm run test:admin-routes`, and `npm run test:admin-flow` check server behavior. Build before route and flow tests, which import `build/server/index.js`.
- `npm run test:catalog` checks public wallpaper queries and built HTTP routes in an isolated database schema; build first.
- `npm run test:search` checks exact articles, text matching, provider extension, and built search routes; build first.
- `npm run media:cleanup` removes expired uploads and queued files.

Run these commands from the repository root. The lockfile records exact dependency versions; keep it committed when dependencies change.

## Coding Style

Preserve the folder boundaries in `docs/STRUCTURE.md` for every change. Put each new product type in its own admin pages, routes, and server module; never accumulate unrelated product editors in one file or directory. Give each screen its own folder and keep its model, styles, and private UI beside it. Keep route handlers thin and route declarations grouped in `app/routing/`. Put integration tests in `tests/integration/<area>/` and maintenance commands in `scripts/<purpose>/`. Do not recreate the old pathname-based admin dispatcher or standalone SPA entrypoints. Update the structure documentation when introducing a new area.

Use TypeScript and React function components. Keep components in PascalCase (`ContactForm.tsx`), hooks in `useX` camelCase, and CSS classes in kebab-case. Use two spaces for indentation and single quotes in TypeScript. Keep database and filesystem access in `.server.ts` modules. Check staff access before reading administrative data; verify the request origin and session before reading a write request body. Keep wallpaper validation in its module and do not impose its data model on future product types.

For every future catalog, use the shared image preparation and responsive delivery approach, and provide appropriate loading placeholders and error states. Follow `docs/FRONTEND.md` and `docs/DESIGN_SYSTEM.md`; adapt presentation to each product type and preserve originals.

## Testing and Visual Checks

Server tests are Node scripts in `tests/integration/`, grouped into `access/`, `admin/`, and `wallpapers/`; module checks use temporary PostgreSQL tables. Run relevant tests and `npm run build` after server changes. For UI changes, inspect applicable desktop and mobile widths against `docs/design-references/`. Keep migration filenames and chronological order stable; applied migrations must not be renamed or rewritten.

## Commits and Pull Requests

Existing commits use concise imperative messages, such as `Clarify project architecture context`. Pull requests should describe the change, list checks, link related issues, and include screenshots for visible UI changes.

## Configuration and Assets

Do not commit secrets or `.local-media/`. Store local values in `.env` and provide safe placeholders in `.env.example`. Backups must include both PostgreSQL and uploaded files when deployment is configured.

## Project Documentation

The `docs/` directory is the shared source of project context across Codex chats. Read the relevant documents before making architectural, data, design, or planning changes. Keep them current when the implementation changes:

- `docs/PROJECT.md` — purpose, scope, and product boundaries.
- `docs/ARCHITECTURE_INPUT.md` — confirmed owner requirements and open questions.
- `docs/ARCHITECTURE.md` — application structure and data flow.
- `docs/BACKEND.md` — implemented routes, payloads, access, files, and checks.
- `docs/FRONTEND.md` — UI architecture, FSD boundaries, and screen workflow.
- `docs/STRUCTURE.md` — current folder map and placement rules for new product types.
- `docs/ADMIN.md` — completed wallpaper administration workflow and handoff notes.
- `docs/CATALOG.md` — public wallpaper query contract, pagination, filters, and checks.
- `docs/SEARCH.md` — shared search, per-type providers, matching policy, and HTTP contracts.
- `docs/DATABASE.md` — data model and backend integration notes.
- `docs/DESIGN_SYSTEM.md` — visual tokens and reusable UI patterns.
- `docs/DECISIONS.md` — dated technical decisions and rationale.
- `docs/ROADMAP.md` — planned work and priorities.
- `docs/CURRENT_STATUS.md` — what is complete, in progress, blocked, and next.
- `docs/SPEC_STAGE_1.md` — acceptance criteria for the first stage.

When completing a substantial task, update `CURRENT_STATUS.md` and the relevant document. Do not invent completed work; use `git status`, the source tree, and build results as evidence.
