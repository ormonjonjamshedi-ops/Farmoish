# ADR-0014: Confirmations and returns are recorded as moves, so a repeat is recognised

- **Status:** accepted
- **Date:** 2027-01-01

## Context
ADR-0010 refuses every action that names an old version. For 005 that is too strict twice: when the answer was lost and the person
presses again, the repeat must not be refused (005-AC31); and when only the other side confirmed meanwhile, the action must still
count (005-AC29). Everything else that is out of date must still be refused (005-AC6, AC30).

## Decision
Each confirmation, return and answer to a return writes a row to `order_moves` in its own transaction: order, the version it made,
side, action, the version it had seen, a hash of its content, and the time. Under the lock of the order an action is then judged so:
1. The same side, action, seen version and content are already there → it is a repeat: nothing changes and it succeeds.
2. The seen version is the current one, or every version since then was made by a confirmation of the other side → it goes on.
3. Otherwise П-52.
The rules of who may do what in which status apply after that, as before. The actions of 004 keep their behaviour and write no moves.

## Alternatives considered
- **A random key from the page, as when sending an order** — still needs the content compared (the form can be edited after a lost
  answer), and does not help with the other side's confirmation.
- **Do not raise the version for a confirmation** — solves the second case, but then a repeat cannot be told from a new request.
- **Treat «already confirmed» as success** — hides from a person that the order has moved on.

## Consequences
There is also a history of who confirmed, returned and answered when, which the site does not show yet. It may serve in a dispute.
