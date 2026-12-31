# ADR-0009: Shops read the catalogue through their own routes and views

- **Status:** accepted
- **Date:** 2026-12-31

## Context
The routes of 002 (`/api/products…`) serve a firm its own products, hidden ones too. Shops now need the same products, but only
the visible ones of approved firms, and of a firm only its name, logo and phone.

## Decision
Everything for shops is under `/api/shop/…`, with a new access mark `@Shop()`. These routes use one shared condition
«visible» (firm approved, product not hidden) and answer with types made for shops, which have no field for «hidden», the size of
a firm or its SMS state. The firm's routes stay closed to shops. Only `/api/files/:id` is shared; it uses the same condition.

## Alternatives considered
- **Open the firm's routes to shops with a check inside** — one forgotten check shows hidden products or lets a shop write.
- **Send the full product and hide fields on the site** — the data would still be in the answer, which the spec forbids.

## Consequences
The test that walks all routes proves by itself that a visitor, a firm and the admin are refused on every shop route. Two
places read products, so a new product field must be added to the shop's view on purpose. 004–008 add their shop routes here.
