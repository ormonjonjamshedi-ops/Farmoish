# ADR-0012: A return nobody answered is settled at the next look, not by a timer

- **Status:** accepted
- **Date:** 2027-01-01

## Context
A firm has until the end of the third day to answer a shop's return; after that the return counts as accepted (R-063, 005-AC25).
Nobody presses anything at that moment, so the system itself has to change the order: its status, sum and confirmations.

## Decision
The last day for the answer is stored with the order. Every read of orders (list and single order) and every action on an order first
settles what is overdue: in a transaction it locks the orders concerned that still wait and whose last day is over (Dushanbe date),
and applies the same change as an acceptance by the firm, marked as `late`. One function does it, for reads and actions alike.

## Alternatives considered
- **A job every night** — needs a process that always runs; if it is down or late, the firm could still answer on the fourth day, and
  the actions would have to check the day anyway. Worth it only when something must be sent at that moment; here no notification is.
- **Work it out on every read and store nothing** — every place that reads a status or a sum, now and in 006, would have to repeat the rule.

## Consequences
Until someone opens the order the database still says «Возврат дархост шуд», so nothing may read a status or sum of an order
without settling first; 006 (debts) must call the same function. A read may write. If a reminder before the last day is ever wanted,
a timer is needed after all.
