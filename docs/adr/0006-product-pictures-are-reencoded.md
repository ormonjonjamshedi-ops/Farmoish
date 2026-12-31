# ADR-0006: Product photos and logos are re-encoded on upload, the original is not kept

- **Status:** accepted
- **Date:** 2026-12-30

## Context
A photo may be 10 MB. A list of 50 products would then load 500 MB on a phone with mobile internet. Phone photos also
carry the place where they were taken, and later shops will see these pictures.

## Decision
The API re-encodes each product photo and logo with `sharp` into two WebP pictures: large (longest side up to 1600 px) and
small (up to 400 px). It turns them upright and drops all metadata. Only these two are stored; lists use the small one.
A file that cannot be decoded is refused like a wrong type (П-12). Documents and shop photos of 001 stay as they are.

## Alternatives considered
- **Keep the original too** — costs up to 10 MB of disk per product, and nothing in the TZ needs it.
- **Shrink in the browser** — the server would still have to check it, and the later mobile app would need its own copy.
- **Next.js image optimisation** — works on public addresses; ours are behind an access check, and the mobile app could not use it.

## Consequences
Lists stay light and the place of the photo is not revealed. The original cannot be recovered from Farmoish.
`sharp` becomes a direct dependency of the API (it is already installed through Next.js).
