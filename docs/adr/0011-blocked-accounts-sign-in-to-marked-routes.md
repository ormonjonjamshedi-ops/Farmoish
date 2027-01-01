# ADR-0011: A blocked account signs in, but only to routes marked for it

- **Status:** accepted
- **Date:** 2027-01-01

## Context
Until now only an approved account could sign in. R-045 wants a blocked firm or shop to sign in, see why it is blocked and finish its
accepted orders, while a blocked shop must not get any catalogue, price or basket.

## Decision
`blocked` is a fourth status of an account. The access guard lets a blocked account in only to routes that carry the mark
`@AllowBlocked()`; every other route answers 403 П-26 with the reason `blocked`. The places that look for an approved firm (firm list,
catalogue, basket) stay as they are, so a blocked firm disappears from them without new code.

## Alternatives considered
- **A separate yes/no column beside the status** — every check of «approved» would have to remember the second column.
- **Open everything and close the catalogue routes one by one** — a forgotten route shows prices to a blocked shop.
- **Refuse the sign-in** — simplest, but accepted orders and later debts could not be finished.

## Consequences
A new route is closed to blocked accounts until someone decides otherwise; 005–007 must mark their routes. A test walks all routes and
compares the open ones with a written list. Places that treat «not approved» as «may register again» must name `blocked` too.

## Correction, 2027-01-01 (found in the review of 004)
The basket did need code: it looks for a known firm, approved or blocked, so the lines of a blocked firm stay and say «Дигар нест»
(004-AC53). Only the firm list and the catalogue stay as they were.
