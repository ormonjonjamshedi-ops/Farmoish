# ADR-0004: Sign-in uses random session tokens stored in the database

- **Status:** accepted
- **Date:** 2026-12-29

## Context
A changed password must end the account's sessions on other devices, a resent password must cancel the previous one,
and an admin session ends exactly 12 hours after sign-in (spec 001: AC40, AC51–AC54). A mobile app comes later.

## Decision
Signing in creates a random token. The database keeps only its hash, with the account and a fixed end time.
The site holds the token in an `HttpOnly`, `SameSite=Lax` cookie and calls the API on its own origin under `/api`.
The mobile app will send the same kind of token in the `Authorization` header.

## Alternatives considered
- **JWT** — cannot be ended early without a server-side list, which is the same database lookup again.
- **External sign-in service** — cost and a foreign dependency, while phone + password + our SMS rules stay ours anyway.

## Consequences
Every request reads the session from the database. State-changing requests also check `Origin`, because of the cookie.
