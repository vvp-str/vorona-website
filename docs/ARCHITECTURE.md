# Architecture

## Current Structure

`src/main.tsx` mounts the React application. `src/App.tsx` currently contains the initial page composition. `src/styles.css` contains global styles, responsive rules, and the current visual treatment. `public/` is reserved for files that must be served unchanged; reusable application assets belong in `src/assets/`.

## Direction

As the page grows, extract sections into focused components under `src/components/` and keep page composition in `App.tsx` or route-level files. Keep data separate from presentation when a section becomes data-driven.

## Data Flow

The current page is static. Future flows should pass data down through typed props and keep side effects at clear boundaries such as a page container, service module, or form hook.
