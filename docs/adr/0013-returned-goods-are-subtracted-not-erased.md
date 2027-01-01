# ADR-0013: Returned goods are subtracted from an order, not erased from it

- **Status:** accepted
- **Date:** 2027-01-01

## Context
After an accepted return the накладной shows the remaining goods and their sum, and below them the returned goods (R-061).
ADR-0010 makes an order a copy of what was sent. A shop may return goods once per order (005-AC21).

## Decision
The lines of an order are never changed after acceptance. The return of the shop (in code `claim`, because `return` already means the
firm's own) is kept beside them: its state, comment, last day and answer on the order itself, so one order can hold only one;
its goods in `order_claim_lines`, each pointing to a line of the order with a quantity and a reason.
What remains is the line minus the returned quantity, worked out when the order is read. The sum of the order is stored and is
counted anew once, when a partial return is accepted. When everything came back, lines and sum stay and the status is «Возврат».

## Alternatives considered
- **Lower the quantities and delete fully returned lines** — what was ordered is lost, a dispute cannot be checked, and name, unit,
  price and photo would have to be copied into the return.
- **A new order for what remains** — a second number for the same delivery confuses both sides and the numbers of the month.

## Consequences
Whoever reads `order_lines` directly sees what was ordered, not what was kept; the one reading function gives what was kept.
A second return per order would need its own table.
