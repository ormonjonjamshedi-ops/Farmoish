# ADR-0008: A basket is lines in the database that follow the live product

- **Status:** accepted
- **Date:** 2026-12-31

## Context
A basket must survive signing out, another device and any failure (R-039). Prices in it are always today's, with a notice when
they changed; a hidden or deleted product stays as «Дигар нест». In 004 an order will be made from the same basket.

## Decision
One table, `basket_lines`: shop, firm, product, unit, quantity. There is no basket row: the basket of a firm is the shop's lines
of that firm. A line keeps no price to count with. It keeps only what the shop last saw (price, pieces per box, product name),
to write the notice and to name a product that is gone. The price is read from the product each time. When a product is
deleted, the line stays with an empty product link.

## Alternatives considered
- **In the browser (localStorage)** — lost with the phone or a cleared browser, and not seen on another device.
- **Copy the price into the line** — sums would go stale, and every price change would have to find and update baskets.
- **Mark products as deleted instead of deleting them** — 002 promises that a deleted product is gone for good.

## Consequences
A price change or the end of a discount needs no job: the next reading of the basket shows it. Nothing keeps old prices, so
004 must copy name, code and price into the order when it is sent. A basket has no expiry date.
