# ADR-0010: An order is a copy of what was sent, with a version number

- **Status:** accepted
- **Date:** 2027-01-01

## Context
A basket follows the live product (ADR-0008), but a sent order must not change when the firm changes, hides or deletes the
product (R-014). Shop and firm act on the same order at the same time: a firm must not accept a list of products it has not seen.

## Decision
`orders` and `order_lines` hold a full copy: name, code, photo, unit, pieces per box, quantity and price of each line, and the sum.
The photo is not copied: the line points to the same file, and a file is removed only when neither a product nor an order line
points to it. Each order has a `version`; every change raises it. Every action sends the version the screen shows and runs in one
transaction that locks the order; another version or a status that does not allow the action gets П-52 and changes nothing.

## Alternatives considered
- **Read the order from the live product** — breaks R-014 the first time a price changes.
- **Copy the photo file for every order** — the same picture stored hundreds of times.
- **Compare only the status, no version** — a firm could accept an order the shop changed a second ago.
- **Lock the order while a screen is open** — a closed phone would leave it locked.

## Consequences
005 and 006 count returns and debts from the copy. "Deleted for good" (002-AC27) now means gone from the catalogue: the photo of an
ordered product stays for the two sides of that order. After a lost answer a repeated action gets П-52 and the page shows that it worked.

## Correction, 2027-01-02 (found in the review of 005)
For confirmations, the shop's return and the answer to it two sentences above no longer hold (ADR-0014): a confirmation of the other
side since the page was opened does not make the version an old one, and the same move sent again is recognised and gets no П-52.
Accepting, naming a day, changing, cancelling and the firm's return of the whole order work as written here.
