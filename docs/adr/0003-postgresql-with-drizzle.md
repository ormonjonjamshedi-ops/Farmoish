# ADR-0003: PostgreSQL 18 with Drizzle ORM and SQL migrations

- **Status:** accepted
- **Date:** 2026-12-29

## Context
Accounts, and later orders, debts and returns, are related records with money in them. Two people can act at once
(two decisions on one request, two code requests), so the database must enforce the rules, not only the code.
ADR-0001 suggested PostgreSQL, unconfirmed. PostgreSQL 18 is installed on the development machine.

## Decision
PostgreSQL 18. The API reaches it through Drizzle ORM; the schema is TypeScript and migrations are SQL files in git.
Uniqueness and state changes are enforced in SQL (unique phone, `UPDATE … WHERE status = 'pending'`, row locks).
Development and tests use a private PostgreSQL started by our script on `127.0.0.1`, never the installed service.

## Alternatives considered
- **MongoDB** — debts and partial returns need transactions across related records.
- **Prisma** — works, but adds a generated client and hides the conditional updates and locks we rely on.
- **Kysely** — equally close to SQL, but the schema types and migrations would be kept in step by hand.

## Consequences
Tests run against a real database. Drizzle is still 0.x: its version is pinned and upgrades are deliberate.
