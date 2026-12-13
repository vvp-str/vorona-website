# Repository Guidelines

## Project Structure

This repository contains the Vorona business website, built with React, TypeScript, React Router SSR, Vite, and PostgreSQL. Routes live in `app/routes/`, server modules in `app/modules/`, database migrations in `database/migrations/`, checks in `scripts/`, and project context in `docs/`. The initial landing screen and its styles remain in `src/`.

## Development Commands

- `npm run dev` starts the local SSR development server.
- `npm run build` type-checks and builds client and server output in `build/`.
- `npm run preview` serves the production build locally.
- `npm run db:migrate` applies pending PostgreSQL migrations from `.env`.
- `npm run test:wallpapers`, `npm run test:access`, and `npm run test:admin-routes` check server behavior. Build before the route test, which imports `build/server/index.js`.
- `npm run media:cleanup` removes expired uploads and queued files.

Run these commands from the repository root. The lockfile records exact dependency versions; keep it committed when dependencies change.

## Coding Style

Use TypeScript and React function components. Keep components in PascalCase (`ContactForm.tsx`), hooks in `useX` camelCase, and CSS classes in kebab-case. Use two spaces for indentation and single quotes in TypeScript. Keep database and filesystem access in `.server.ts` modules. Check staff access before reading administrative data; verify the request origin and session before reading a write request body. Keep wallpaper validation in its module and do not impose its data model on future product types.

## Testing and Visual Checks

Server tests are Node scripts in `scripts/`; module integration checks use temporary PostgreSQL tables. Run relevant tests and `npm run build` after server changes. For UI changes, inspect desktop and mobile widths against `docs/design-references/`.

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
- `docs/DATABASE.md` — data model and backend integration notes.
- `docs/DESIGN_SYSTEM.md` — visual tokens and reusable UI patterns.
- `docs/DECISIONS.md` — dated technical decisions and rationale.
- `docs/ROADMAP.md` — planned work and priorities.
- `docs/CURRENT_STATUS.md` — what is complete, in progress, blocked, and next.
- `docs/SPEC_STAGE_1.md` — acceptance criteria for the first stage.

When completing a substantial task, update `CURRENT_STATUS.md` and the relevant document. Do not invent completed work; use `git status`, the source tree, and build results as evidence.
