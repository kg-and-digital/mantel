# Mantel

A calm digital logbook for a home: repairs, alterations, receipts and manuals in one chronological record.
Specs live in [`foundations/`](foundations/).

## Stack
- **Backend:** [PocketBase](https://pocketbase.io) 0.40 (SQLite, auth, file storage, access rules) in `pocketbase/`
- **Frontend:** Vite + React + TypeScript + Tailwind v4 in `web/`, built into `pocketbase/pb_public`

## Getting started
```sh
npm install && npm run setup   # downloads the pinned PocketBase binary, installs web deps
npm run dev                    # PocketBase on :8090, Vite on http://localhost:5173 (proxies /api)
```
Admin dashboard: http://127.0.0.1:8090/_/ (create a superuser with `cd pocketbase && ./pocketbase superuser upsert EMAIL PASS`).

### Demo data
```sh
npm run seed                   # with `npm run dev` running; safe to re-run (resets the demo accounts)
```
Creates `participant_001@example.test` ("Willow Cottage": 53 records over 3 years, 15 photos and PDFs) and
`participant_002@example.test` (a second household for isolation checks). Password for both: `mantel-demo-123`.
Fixtures live in `web/e2e/fixtures.ts` so end-to-end tests can import the same data. Local PocketBase only.

### Stress data
```sh
npm run seed:stress            # one synthetic household: 10,000 records over 20 years, 500 things, 2,000 files
npm run measure                # times the main data requests for that household
```
Both default to `http://127.0.0.1:8090`; set `PB_URL` to use another local PocketBase. Sizes can be changed with
`STRESS_ENTRIES`, `STRESS_THINGS`, `STRESS_MEASUREMENTS` and `STRESS_FILES`. Local PocketBase only.

## Checks
First time only, for end-to-end tests: `cd web && npx playwright install chromium-headless-shell`.

```sh
npm --prefix web run typecheck
npm --prefix web run lint
npm test                       # unit tests + access-rule integration tests (throwaway PocketBase on :8091)
npm run test:e2e               # Playwright: desktop + mobile, against a throwaway seeded PocketBase on :8099
```

## Layout
- `pocketbase/pb_migrations/`: collections and access rules (every record is scoped through `house.user`)
- `pocketbase/pb_hooks/`: signup hook that creates the house and its default spaces
- `web/src/`: the app; brand tokens are in `web/src/index.css`
