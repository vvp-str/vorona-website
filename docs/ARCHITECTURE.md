# Architecture

## Context, Not Specification

This is a high-level direction document. It records the intended shape of the product while the formal technical specification is still being prepared.

## First Milestone

The first milestone consists of three areas: the public home page, the wallpaper catalogue, and an admin panel for creating and editing product cards. They should be treated as separate features with clear boundaries.

## Catalogue Model

Future catalogues are expected to be independent domains. A catalogue may define its own product fields, filters, visual treatment, and product detail page. Shared infrastructure can be reused, but catalogue-specific rules should not be forced into one rigid universal layout.

## Technical Direction

The current client uses React, TypeScript, Vite, and CSS. Routing, API boundaries, authentication, persistence, and the final database architecture remain undecided. Do not infer those decisions from this context document.

## Responsive Design

Every page is expected to have an adapted layout. Exact breakpoints will be documented later by the owner.
