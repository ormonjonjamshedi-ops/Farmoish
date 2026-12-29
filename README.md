# Farmoish

## Development
Node 24 and PostgreSQL 18 binaries are needed.

    npm install
    npm run db:start   # private database in .local/, port 54329
    npm test
    npm run typecheck
    npm run lint

`PG_BIN` points to the PostgreSQL `bin` folder when it is not in the default Windows place.
