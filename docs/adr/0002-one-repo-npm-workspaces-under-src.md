# ADR-0002: One repository, npm workspaces under `src/` (`contracts`, `api`, `web`)

- **Status:** accepted
- **Date:** 2026-12-29

## Context
ADR-0001 needs two applications that share request/response types and message texts. It suggested `apps/web` and
`apps/api`, unconfirmed. `workflow.config.json` guards only `src/` (no code without an approved plan) and looks for
AC-named tests only in `src/` and `e2e/`. pnpm and yarn are not installed; npm is.

## Decision
One repository with npm workspaces: `src/contracts` (types, validation schemas, message texts), `src/api` (NestJS),
`src/web` (Next.js), and helper scripts in `src/tools`. Browser tests live in `e2e/`. TypeScript 6.0 everywhere.
`src/api` and `src/web` may import `src/contracts`; they never import each other. React Native later becomes `src/mobile`.

## Alternatives considered
- **`apps/*`** — the workflow's source gate and evidence check would not see the code until the config is changed.
- **Two repositories** — every contract change becomes two coordinated changes.
- **TypeScript 7** — `typescript-eslint` 8.79 and `eslint-config-next` 16.5 accept only `<6.1.0`.

## Consequences
The API contract changes in one commit with both of its users. `contracts` is compiled before the applications start.
