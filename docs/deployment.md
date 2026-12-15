# Deployment

The app runs on Railway, in one project with three services:

| Service | What it runs | URL |
| --- | --- | --- |
| backend | Express API (`/backend`) | https://backend-production-4acb801b.up.railway.app |
| frontend | React build (`/frontend`) | https://streamia-proyect-production.up.railway.app |
| MySQL | MySQL 8, database `streamia` | Private network only (`mysql.railway.internal`) |

## How a change gets to production

1. Every pull request to `develop` or `main` runs the CI workflow (`.github/workflows/ci.yml`): backend tests against a MySQL service, backend build, and frontend lint, unit tests and build.
2. Finished work is merged into `develop`. When a version is ready, a `release/vX.Y.Z` branch goes to `main` through a pull request, and `main` gets a tag (`v0.4.0`, `v1.0.0`).
3. Railway watches `main`. "Wait for CI" is on, so it only deploys when the CI run on `main` passed.
4. Railway installs the packages, runs `npm run build` and starts the backend with `npm start` (`node ./dist/app.js`).

If Railway is not connected to the repo, the backend can be deployed by hand from the repo root with `railway up --service backend`.

## Backend variables

They are set in the Railway backend service, never in the repo. `backend/.env.example` lists the same keys without values.

| Variable | Value |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` | References to the MySQL service (`${{MySQL.MYSQLHOST}}`, ...), so no password is copied by hand |
| `DB_NAME` | `streamia` |
| `JWT_SECRET` | Random 48 byte hex, different from the local one |
| `JWT_EXPIRES_IN` | `1h` |
| `STRIPE_SECRET_KEY` | Stripe test key |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the Railway webhook endpoint in Stripe |
| `FRONTEND_URL` | Frontend url, used by CORS and the Stripe return pages |
| `ENVIRONMENT` | `PRODUCTION`, turns off the SQL logs |

Railway sets `PORT`. The frontend service only needs `VITE_API_URL` with the backend url plus `/api/v1`.

## Database

On Dec 15, 2026 the test video urls were replaced, because the Google sample bucket stopped being public. `schema.sql` only runs on a new database, so the production rows were changed with an `UPDATE` script through a Railway tunnel (`railway connect MySQL --tunnel-only`), without opening public access.
`database/schema.sql` was loaded once with DBeaver through a temporary public TCP proxy, which was removed right after. The backend connects through the private network. The password of the seed admin account was changed in production because its hash is public in the repo.

## Stripe

There is a webhook endpoint in test mode that points to `/api/v1/webhooks/stripe` and only sends `checkout.session.completed`. The backend checks the signature with `STRIPE_WEBHOOK_SECRET`.

## Behind the proxy

Railway sends every request through a proxy. `app.set("trust proxy", 1)` in `server.ts` makes `req.ip` the real client ip, so the login rate limit works per user. It trusts only one proxy, so a client can't fake its ip with `X-Forwarded-For`.

## Checks after a deploy

| Request | Expected |
| --- | --- |
| `GET /api/v1/health` | 200 `{"status":"ok"}` |
| `GET /api/v1/plans` | 200 with the 3 plans |
| `GET /api/v1/titles` | 200, no `videoUrl` |
| `GET /api/v1/users/me` without a token | 401 |
| `GET /api/v1/playback/1` without a token | 401 |
| `POST /api/v1/webhooks/stripe` with a fake signature | 400 |
| `GET /api/v1/titles/1' OR '1'='1` | 400 |
| 6 failed logins in a row | 429 |
| A request from another origin | No CORS header |