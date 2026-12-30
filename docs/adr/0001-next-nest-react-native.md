# ADR-0001: Next.js for the site, NestJS for the API, React Native for the later mobile app

- **Status:** accepted
- **Date:** 2026-12-28

## Context
The user wants Farmoish in the browser and later in Google Play and App Store, with one server for both.

## Decision
The site is Next.js and the API is NestJS. The mobile app is React Native and uses the same API.
Business logic lives in the API, not in Next.js.
The site and the API are built first; the mobile app comes later.
The interface has two languages, Tajik and Russian.

Proposed, not yet confirmed by the user: one repository with `apps/web`, `apps/api` and later `apps/mobile`; TypeScript; PostgreSQL; Expo.

## Alternatives considered
- **Next.js alone, with its own API routes:** simpler for an MVP, but the user chose a separate API because of the mobile app and expected server logic (WebSocket, queues, long jobs).

## Consequences
Two applications to run and deploy from the start. The API contract must be agreed before the screens that use it.
