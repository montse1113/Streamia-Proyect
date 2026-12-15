# Streamia

Streamia is a streaming web app, like a small Netflix. Users sign up, pick a subscription plan, pay with Stripe (test mode) and then they can watch movies and series.

Final project for Web Systems Programming at UAA.

## Live app

- App: https://streamia-proyect-production.up.railway.app
- API: https://backend-production-4acb801b.up.railway.app/api/v1/health

## Team

| Member | Works on |
| --- | --- |
| Cristofer Guadalupe Herrera Ramírez | Backend, database, subscriptions and payments |
| Andrea Montserrat Ramírez Martínez | Frontend, catalog, plans, video player, my account and frontend tests |

## Technologies

- **Backend:** Node.js, Express, TypeScript, Sequelize, JWT, bcrypt
- **Database:** MySQL 8
- **Frontend:** React, TypeScript, Vite, React Router, Axios, Zustand, Tailwind CSS
- **Payments:** Stripe (test mode)
- **Tests:** Vitest, Supertest, Testing Library, Playwright
- **CI/CD:** GitHub Actions and Railway

## Documentation

- [Sprint 1 planning](docs/planning_streamia_sprint1.md)
- [Deployment](docs/deployment.md)
- [Frontend](frontend/README.md)
- [Project board](https://github.com/users/montse1113/projects/2)

## ER Diagram

![ER Diagram](docs/e-r_diagram.png)

## How we work

We use Gitflow: `main` has the stable version, `develop` joins our finished work, and each task has its own `feature/...` branch. Every change goes through a pull request reviewed by the other teammate.

## Run it on your computer

### Requirements

- Node.js 22 or newer
- MySQL 8
- A Stripe account in test mode and the [Stripe CLI](https://docs.stripe.com/stripe-cli) (only to try the payments)

### 1. Database

```bash
mysql -u root -p < database/schema.sql
```

It creates the `streamia` database with the plans, genres, titles and episodes.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill `.env`:

| Variable | Example in local |
| --- | --- |
| `PORT` | `3000` |
| `ENVIRONMENT` | `DEVELOPMENT` |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | `localhost`, `3306`, `streamia` |
| `DB_USER`, `DB_PASSWORD` | Your MySQL user |
| `JWT_SECRET` | Any long random text |
| `JWT_EXPIRES_IN` | `1h` |
| `STRIPE_SECRET_KEY` | Your Stripe test key (`sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | The `whsec_...` that `stripe listen` shows |
| `FRONTEND_URL` | `http://localhost:5173` |

```bash
npm run dev
```

The API runs on http://localhost:3000/api/v1 (check http://localhost:3000/api/v1/health).

To receive the Stripe payments in local, in another terminal:

```bash
stripe listen --forward-to localhost:3000/api/v1/webhooks/stripe
```

Stripe can't reach `localhost`, so this command receives its events (webhooks) and sends them to the backend. It is not needed on Railway.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs on http://localhost:5173. In local `VITE_API_URL` stays empty, so Vite sends `/api` to the backend on port 3000.

## How to use it

1. **Sign up** or **log in**.
2. Browse the **catalog**, filter by type or genre, and open a title to see its details and episodes.
3. Go to **Plans** and click **Subscribe**. Stripe test card: `4242 4242 4242 4242`, any future date and any CVC.
4. After paying, log in again and press **▶ Play** on a movie or an episode. The player remembers the second where you stopped.
5. In **My account** you see your plan and your payments, and you can cancel the subscription. You keep access until the end of the period you paid.

## Tests

### Backend: integration tests (Vitest + Supertest)

They use their own database, `streamia_test`, so they never touch your data.

1. Create it: run `database/schema.sql` changing `streamia` to `streamia_test` in its first lines.
2. Create `backend/.env.test` with the same keys as `.env` and `DB_NAME=streamia_test`.

```bash
cd backend
npm test
npm run test:coverage
```

### Frontend: unit tests (Vitest + Testing Library)

They do not need the backend: the API calls are mocked.

```bash
cd frontend
npm test
npm run test:coverage
```

### End to end (Playwright)

They use the real app, so the backend must be running (`npm run dev` in `backend`).

```bash
cd frontend
npx playwright install chromium   # only the first time
npm run test:e2e
npx playwright show-report        # opens the html report
```

### Results

| Suite | Tests | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| Backend (integration) | 61 passing | 94.34% | 71.31% | 92.38% | 94.88% |
| Frontend (unit) | 117 passing | 99.46% | 96.93% | 100% | 100% |
| E2E (Playwright) | 7 passing | — | — | — | — |

E2E tests are not counted in the coverage. The backend branches that are not covered are rare Stripe errors and config checks.

## CI/CD

Every pull request runs `.github/workflows/ci.yml`: backend tests against a MySQL service and build, and frontend lint, unit tests with coverage and build. After the merge, Railway deploys the new version only if the CI passed. See [Deployment](docs/deployment.md).

## Releases

| Version | Date | What it has |
| --- | --- | --- |
| v1.0.0 | Dec 15, 2026 | Final delivery: account page with cancel and payment history, name validation, new test videos, README and tests |
| v0.4.0 | Dec 3, 2026 | Sprints 3 and 4: plans, Stripe checkout and webhook, catalog, title details and player |

## Not included in this version

| Feature | Issue | Status |
| --- | --- | --- |
| Monthly renewal with `invoice.paid` | #74 | The webhook only handles `checkout.session.completed`, so access ends at the end of the first period |
| Search titles by name | #8 | Backlog |
| Favorites (My list) | #20 | The `favorites` table exists, there are no routes or screens yet |
| Admin content CRUD | #21 | Content is loaded with `schema.sql` |
| Edit profile | — | Only `GET /users/me` exists |
| 18 titles per page | #34 | The catalog shows 15 per page |
