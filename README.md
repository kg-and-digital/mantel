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

## Checks
```sh
npm --prefix web run typecheck
npm --prefix web run lint
npm test                       # unit tests + access-rule integration tests (throwaway PocketBase on :8091)
```

## Layout
- `pocketbase/pb_migrations/`: collections and access rules (every record is scoped through `house.user`)
- `pocketbase/pb_hooks/`: signup hook that creates the house and its default spaces
- `web/src/`: the app; brand tokens are in `web/src/index.css`
