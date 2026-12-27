# Finance Tracker

A self-hosted, privacy-first financial management **PWA and REST API** for household personal finances (**PF**) and small-business cash flow (**PJ**), built with integer-cent monetary precision and engineered to run reliably in a homelab over Tailscale.

[![CI](https://github.com/lennontsky/finance-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/lennontsky/finance-tracker/actions/workflows/ci.yml)

---

## Architectural Story: Domain Extraction

Finance Tracker originally lived as an embedded module inside `health-tracker`. As financial workflows grew—recurring bills with monthly skips, installment and free-form debt amortization schedules, payment simulation mode, linked business-to-personal withdrawals, and multi-sheet `.xlsx` roundtrips—keeping it coupled to a health tracking database introduced unnecessary schema sprawl and deployment friction.

Extracting Finance Tracker into a **dedicated bounded-context service** unlocked:

- **Independent Lifecycle & Releases:** Its own `pnpm` monorepo, Drizzle schema (8 PostgreSQL tables), migration advisory lock, and standalone mobile-installable PWA on port `4343`.
- **Shared Infrastructure, Isolated Database:** Connects to the shared `homelab_postgres` (PostgreSQL 17) instance maintained by `home-infra` over the external Docker network `homelab_net`, keeping its own logical database (`finance_tracker`).
- **Clean Service-to-Service Integration:** Exposes focused integration endpoints (`/api/integrations/calendar/bills`) consumed over `homelab_net` by sibling homelab services such as `homelab-bot` and `health-tracker`, with optional `INTERNAL_API_KEY` protection.
- **Exact Money Math:** All monetary values are stored and transmitted as integer cents (`integer`), avoiding IEEE-754 floating-point drift across budgets, debt schedules, and transfers.

---

## Architecture

```mermaid
flowchart TB
    subgraph Mono["Monorepo (pnpm workspaces)"]
        Shared["@finance-tracker/shared\nZod schemas, types & date utils"]
        ApiPkg["@finance-tracker/api\nFastify 5 + Drizzle ORM + Swagger"]
        WebPkg["@finance-tracker/web\nReact 18 + Vite PWA + Tailwind"]
        Shared --> ApiPkg
        Shared --> WebPkg
    end

    subgraph Runtime["Homelab Production Topology (homelab_net)"]
        Client["Phone / Desktop\n(Tailscale PWA)"] -->|"http://homelab-server:4343"| App["finance_tracker_app\nnon-root Node 22 (:4343)"]
        Bot["homelab-bot"] -->|"homelab_net\n/api/integrations/*"| App
        HT["health-tracker"] -->|"homelab_net\n/api/integrations/*"| App
        App -->|"homelab_net\nTCP 5432"| PG[("homelab_postgres\nPostgreSQL 17\ndb: finance_tracker")]
    end

    ApiPkg -.-> App
    WebPkg -.-> App
```

In production, the Fastify server serves both the REST API (`/api/*`, Swagger UI at `/docs`) and the compiled static React PWA (`apps/web/dist`) from a single hardened multi-stage container running as the non-root `node` user.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Monorepo** | `pnpm` workspaces (`@finance-tracker/shared`, `@finance-tracker/api`, `@finance-tracker/web`) |
| **Backend API** | Fastify 5, TypeScript 5.6, Zod validation, `@fastify/swagger` / `@fastify/swagger-ui`, `@fastify/cors`, `@fastify/static` |
| **Database & ORM** | PostgreSQL 17 (`postgres:17-alpine`), Drizzle ORM, `drizzle-kit`, advisory-locked migrations |
| **Frontend PWA** | React 18, Vite 5, `vite-plugin-pwa`, Tailwind CSS, TanStack Query, React Router 6, Recharts, Lucide React, SheetJS (`xlsx`) |
| **Testing** | Vitest (workspace across `shared`, `api`, `web`), Testing Library, `jsdom` |
| **Container & CI** | Multi-stage Docker Alpine (`USER node`), Docker Compose, GitHub Actions (`postgres:17-alpine` service) |

---

## Key Features

- **Dual Scope (PF & PJ):** Separate categories, budgets, recurring bills, and reporting for personal and business finances, with atomic linked withdrawals (`POST /api/business/withdrawals`).
- **Recurring Bills & Monthly Skips:** Track fixed monthly bills, override the actual paid amount for a single month without altering the recurring expected value, or skip a bill for a specific month (`recurring_bill_skips`).
- **Payment Simulation Mode:** Toggle simulation mode directly from the Overview or any personal screen to test payment batches against Projected, Current Cash, or Custom Balance before committing transactions.
- **Debt Tracking & 12-Month Schedule:** Manage installment (`installments`) and open-balance (`free`) debts with optional interest-rate fields (`interest_rate_monthly_bps`, `amortization_system`) and live 12-month projections.
- **Multi-Sheet Excel (`.xlsx`) Roundtrip:** Export and re-import monthly sheets including budgets, debts, and transactions.
- **Interactive OpenAPI Documentation:** Built-in Swagger UI available at `/docs`.

---

## Security & Network Boundary

This service is designed as a **private, self-hosted homelab application** running behind Tailscale and an isolated Docker network (`homelab_net`), with defense-in-depth defaults:

- **Non-Root Container:** Production `Dockerfile` transfers ownership to `node:node`, runs as `USER node`, and launches `node apps/api/dist/server.js` directly for clean `SIGTERM`/`SIGINT` handling.
- **Fail-Fast Production Secrets:** `docker-compose.yml` requires `POSTGRES_PASSWORD` (`${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}`) with no insecure fallback. Keep real `.env` files out of Git—store them in a password manager (such as **Bitwarden**) and provision them only on the host server.
- **Explicit CORS Allowlist:** `@fastify/cors` reads `CORS_ORIGIN` (comma-separated origins). Defaults to `http://localhost:5174` in development and `false` (same-origin only) in production when unset.
- **Optional Internal API Key (`/api/integrations/*`):** Service-to-service endpoints (e.g., `GET /api/integrations/calendar/bills` for `homelab-bot` and `health-tracker`) enforce `INTERNAL_API_KEY` (`x-api-key` or `Authorization: Bearer <key>`, verified with `crypto.timingSafeEqual`) whenever the variable is set. When left empty, calls remain permitted within the isolated `homelab_net` network.
- **Backup Route Boundary (`/api/backup`, `/api/backup/restore`):** These routes intentionally operate strictly inside the private `homelab_net` / Tailscale perimeter and are **not** gated by `INTERNAL_API_KEY` so the first-party Web PWA Settings page can call them directly. Do not expose this container directly to the public internet without adding external authentication (e.g., reverse proxy / SSO).

---

## Quick Start (Local Development)

**Prerequisites:** Node.js 22+, `pnpm` 11+, Docker & Docker Compose.

```bash
pnpm install
cp .env.example .env
pnpm db:up        # Starts postgres:17-alpine on localhost:5434
pnpm db:migrate   # Applies Drizzle migrations
pnpm db:seed      # Seeds neutral members (Member A, Member B), cost centers & categories
pnpm dev          # Runs API (:3334) and Web PWA (:5174) in parallel
```

Local endpoints:
- **Web PWA:** `http://localhost:5174`
- **Swagger UI:** `http://localhost:3334/docs`
- **Health Check:** `http://localhost:3334/api/health`

---

## Production Deployment (Docker & `home-infra`)

1. Ensure the shared infrastructure (`../home-infra`) is running and provides `homelab_postgres` on the external Docker network `homelab_net`.
2. Provision `.env` on the server from your password manager (e.g., Bitwarden) using `.env.example` as a template, setting a strong `POSTGRES_PASSWORD`.
3. Build and start the container:

```bash
pnpm prod:up      # docker compose up -d --build + access banner
```

Automated deployment with pre-deploy backup, health check, and rollback:

```bash
pnpm prod:deploy  # Pulls main, backs up DB, rebuilds container, verifies /api/health
pnpm prod:down    # Stops the application container (leaves homelab_postgres running)
```

Production URL over Tailscale: `http://homelab-server:4343`

---

## Backup & Restore

### PostgreSQL Binary Dump (Recommended for Production)

```bash
pnpm prod:backup                       # Runs pg_dump -Fc inside homelab_postgres (retains last 10)
pnpm prod:restore                      # Restores the most recent dump in data/backups/
node scripts/prod-backup-restore.mjs restore . /path/to/backup.dump
```

Set `FT_BACKUP_MIRROR_DIR` in `.env` to mirror every dump to a secondary path (e.g., NAS or synced folder).

### Full JSON Snapshot (Internal API / Web PWA)

- `GET /api/backup` — Exports all 8 tables as a versioned JSON snapshot.
- `POST /api/backup/restore` — Atomically restores a JSON snapshot in either `merge` or `replace` mode within a single PostgreSQL transaction.

---

## Build & Testing

```bash
pnpm build          # Type-checks shared, bundles API (tsup), builds Web PWA (tsc + vite)
pnpm test           # Runs Vitest suite across shared, api, and web
pnpm test:coverage  # Runs tests with V8 coverage report
pnpm test:watch     # Runs Vitest in watch mode
```

---

## Environment Variables

| Variable | Required | Default (Dev) | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `3334` (prod: `4343`) | HTTP listen port for Fastify |
| `NODE_ENV` | No | `development` | Set to `production` to serve static PWA & lock CORS |
| `DATABASE_URL` | Yes (prod) | `postgresql://...@127.0.0.1:5434/finance_tracker` | PostgreSQL 17 connection URI |
| `POSTGRES_USER` | No | `finance` | PostgreSQL user used by Compose and backup scripts |
| `POSTGRES_PASSWORD` | **Yes (prod)** | — | Required by `docker-compose.yml` (fail-fast) |
| `POSTGRES_DB` | No | `finance_tracker` | PostgreSQL database name |
| `CORS_ORIGIN` | No | `http://localhost:5174` (prod: `false`) | Comma-separated list of allowed browser origins |
| `INTERNAL_API_KEY` | No | *(empty)* | Optional shared secret enforced on `/api/integrations/*` |
| `PROD_PORT` | No | `4343` | Host port mapped to container port `4343` |
| `FT_PROD_DIR` | No | `/opt/finance-tracker` | Deployment directory used by `scripts/deploy-prod.mjs` |
| `FT_BACKUP_MIRROR_DIR` | No | *(empty)* | Optional secondary copy destination for `.dump` backups |

---

## Additional Documentation

Note: Detailed operational guides under `docs/` are currently written in Portuguese.

- [Overview, Schema & API Reference (`docs/README.md`)](docs/README.md)
- [Usage Guide & Monthly Workflow (`docs/guia-de-uso.md`)](docs/guia-de-uso.md)
- [Shared Infrastructure, Tailscale & Deploy (`docs/infra.md`)](docs/infra.md)
- [Evolution Roadmap — Waves 1 to 4 (`docs/roadmap.md`)](docs/roadmap.md)
