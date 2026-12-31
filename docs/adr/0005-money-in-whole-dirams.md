# ADR-0005: Money is stored and sent as whole dirams

- **Status:** accepted
- **Date:** 2026-12-30

## Context
Feature 002 brings the first prices. Orders, debts and refunds will add and subtract them. A price has at most two
decimals and is at most 999 999,99 somoni.

## Decision
A price is an integer number of dirams (1 somoni = 100 dirams): `integer` in PostgreSQL, `number` in JSON (`boxPrice: 12550`).
What a person types ("125,50") is turned into dirams by one function in `src/contracts`, and shown by one function there.
Sums in later features use `bigint` columns.

## Alternatives considered
- **`numeric(8,2)`** — exact in the database, but arrives in JavaScript as text and is easily turned into a float.
- **Floating point** — 0.1 + 0.2 is not 0.3; unacceptable for debts.

## Consequences
No rounding errors anywhere. Whoever reads the API or the database must know the unit, so it is written in the contract types.
