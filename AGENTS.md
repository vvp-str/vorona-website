# Repository Guidelines

## Project Structure

This repository contains the Vorona business website, built with React, TypeScript, and Vite. Application code lives in `src/`: `App.tsx` contains the current landing screen, `main.tsx` mounts the app, and `styles.css` holds global and responsive styles. `index.html` provides page metadata and the mount point. Static files can go in `public/`; reusable images and component-specific assets can live under `src/assets/`.

## Development Commands

- `npm run dev` starts the local Vite server with hot reload.
- `npm run build` type-checks the app and creates a production build in `dist/`.
- `npm run preview` serves the production build locally for a final visual check.

Run these commands from the repository root. The lockfile records exact dependency versions; keep it committed when dependencies change.

## Coding Style

Use TypeScript and React function components. Keep components in PascalCase (`ContactForm.tsx`), hooks in `useX` camelCase, and CSS classes in kebab-case. Use two spaces for indentation, single quotes in TypeScript, and semicolons only where required by syntax. Prefer semantic HTML, accessible labels, and responsive CSS. Keep content and presentation in their current files unless a component becomes substantial enough to extract.

## Testing and Visual Checks

No automated test framework is configured yet. For each UI change, run `npm run build`, then inspect the page with `npm run dev` at desktop and mobile widths. When tests are added, name files `*.test.ts` or `*.test.tsx` beside the feature or in `src/__tests__/`.

## Commits and Pull Requests

There is no Git history yet, so no established commit convention can be inferred. Use concise imperative messages, such as `Add responsive contact section`. Pull requests should describe the visible change, include before/after screenshots for UI work, note validation commands, and link any related issue.

## Configuration and Assets

Do not commit secrets. Store local values in `.env` and provide safe placeholders in `.env.example`. Keep optimized, licensed images in the project and document any external asset source.

## Project Documentation

The `docs/` directory is the shared source of project context across Codex chats. Read the relevant documents before making architectural, data, design, or planning changes. Keep them current when the implementation changes:

- `docs/PROJECT.md` — purpose, scope, and product boundaries.
- `docs/ARCHITECTURE.md` — application structure and data flow.
- `docs/DATABASE.md` — data model and backend integration notes.
- `docs/DESIGN_SYSTEM.md` — visual tokens and reusable UI patterns.
- `docs/DECISIONS.md` — dated technical decisions and rationale.
- `docs/ROADMAP.md` — planned work and priorities.
- `docs/CURRENT_STATUS.md` — what is complete, in progress, blocked, and next.

When completing a substantial task, update `CURRENT_STATUS.md` and the relevant document. Do not invent completed work; use `git status`, the source tree, and build results as evidence.
