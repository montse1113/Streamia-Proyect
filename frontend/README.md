# Streamia frontend

React app of Streamia. See the [main README](../README.md) to run the whole project.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts Vite on http://localhost:5173 |
| `npm run build` | Checks the types and builds the app in `dist/` |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs the unit tests once |
| `npm run test:coverage` | Runs the unit tests and shows the coverage |
| `npm run test:e2e` | Runs the Playwright tests (the backend must be running) |

## Configuration

`VITE_API_URL` is the backend url with `/api/v1` at the end (see `.env.example`). In local leave it empty: Vite sends every `/api` request to http://localhost:3000.

## Folders

| Folder | What is inside |
| --- | --- |
| `src/api` | Functions that call the backend with Axios |
| `src/conf` | The Axios client and its interceptors (token and 401) |
| `src/store` | Zustand store with the session (only in memory) |
| `src/pages` | Containers: load data, handle loading and errors |
| `src/components` | Presentational components: only show what they receive |
| `src/types` | TypeScript types of the API answers |
| `src/utils` | Shared helpers to format dates and money |
| `e2e` | Playwright tests |

## Tests

Unit tests are next to the file they test (`*.test.ts` / `*.test.tsx`). They use Vitest, jsdom and Testing Library, and mock the API with `vi.mock`, so they do not need the backend. Playwright tests are in `e2e/` (`*.spec.ts`) and use the real app.
