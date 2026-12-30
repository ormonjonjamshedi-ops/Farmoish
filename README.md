# Farmoish

## Development
Node 24 and PostgreSQL 18 binaries are needed.

    npm install
    npm run dev                  # database, API (3001) and site: http://localhost:3000
    npm run admin -- 900000001   # creates the admin or changes the password, which is typed twice

SMS are not sent in development: they are written to `.local/sms-outbox.log`.

    npm run db:start   # only the private database in .local/, port 54329
    npm test           # server tests
    npm run e2e        # browser tests in the installed Chrome, against the built site
    npm run typecheck
    npm run lint

`PG_BIN` points to the PostgreSQL `bin` folder when it is not in the default Windows place.

## Settings (environment)
| Name | Used by | Development | Production |
|---|---|---|---|
| `DATABASE_URL` | API | the private database | required |
| `APP_SECRET` | API | built in | required, long and random |
| `PUBLIC_URL` | API | `http://localhost:3000` | required, the address people open; it is in the SMS |
| `SMS_PROVIDER` | API | `outbox` (a local file) | required; no real provider is connected yet, so the API refuses to start |
| `FILES_DIR` | API | `.local/files` | a folder outside the site, with a backup |
| `PORT` | API | `3001` | optional |
| `SMS_OUTBOX`, `SMS_OUTBOX_REFUSE` | API | file of the SMS; numbers to refuse, for tests | not used |
| `API_URL` | site | `http://127.0.0.1:3001` | set it both for `npm run build` and at start |
| `MAP_TILES_URL` | site | OpenStreetMap | optional |

In production the site needs HTTPS: without it browsers do not give the location and cookies are not safe.
