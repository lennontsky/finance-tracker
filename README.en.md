# 💰 Finance Tracker

[Português (BR)](README.md) | **English**

![Node.js 22](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![Fastify 5](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![React 18 PWA](https://img.shields.io/badge/React_18-PWA-61DAFB?logo=react&logoColor=black)
![Docker Non-Root](https://img.shields.io/badge/Docker-non--root-2496ED?logo=docker&logoColor=white)

> **Self-hosted, privacy-first personal (PF) and small-business (PJ) financial management PWA & REST API** — because paying bills is dramatic enough without a full-screen pixel-art explosion. 💥

https://github.com/user-attachments/assets/795cb8db-777a-4dd7-8a82-25b77cac3426

*Bill paid. Zero survivors. 💥*

---

## Why Does This Exist?

**Finance Tracker** started as an embedded module inside [`health-tracker`](https://github.com/lennontsky/health-tracker). As financial workflows grew—recurring bills with monthly skips, installment and free-form debt amortization schedules, payment simulation mode, linked business-to-personal withdrawals, and multi-sheet `.xlsx` roundtrips—keeping it coupled to a health tracking database introduced unnecessary schema sprawl and deployment friction.

Extracting it into a **dedicated bounded-context service** running in a homelab over Tailscale delivered **zero paid cloud lock-in, zero external telemetry, and exact integer-cent math** (`integer`, avoiding IEEE-754 floating-point drift).

- **Under the hood:** serious engineering — `pnpm` monorepo, Fastify 5, Drizzle ORM, PostgreSQL 17, Swagger `/docs`, non-root Docker (`USER node`), and Vitest test coverage.
- **On the surface:** optional **Machete / Michael Bay** personality — an off-by-default Easter Egg (`🎬 Efeitos Cinematográficos`) featuring **6 randomized pixel-art explosions**, banknote & spinning coin rain, fireworks, cursor sparkles, and 8-bit Web Audio SFX synthesized locally.

---

## Visual Tour

### 💸 Owner's draw approved. Cash rain on personal balance.

https://github.com/user-attachments/assets/cbf61bc0-2a4c-415b-a317-adaf0b89195a

*Atomic PJ → PF withdrawal in **Themed** (or **Scrooge McDuck Total 💸**) mode: 52 pixel-art bills and spinning coins falling in 4 overlapping waves with a synthesized `ka-ching` jackpot chime.*

### 🎆 Fits the budget? Batch-pay with fireworks.

https://github.com/user-attachments/assets/b50c4ea7-3d62-49bc-bdc8-c51e17091516

*Payment Simulation Mode: toggle bills, override the actual month's final amount without mutating the recurring expected value, click **Fits the budget**, and batch-pay everything at once.*

### Overview (Personal)
*Your entire month at a glance — available balance, category caps, pending recurring bills, and transaction history without chasing lost spreadsheets.*

![Overview — Finance Tracker](https://github.com/user-attachments/assets/7c7bbc75-837c-421e-9ce9-628357b44e43)

### Budget Planning
*Target income, planned savings, category caps, and one-click monthly bill skips.*

![Budget Planning — Finance Tracker](https://github.com/user-attachments/assets/720656a6-cda3-4c51-be3e-99e538faa8c6)

### Settings & Optional "🎬 Cinematic Effects" Easter Egg
*Serious engineering underneath, optional chaos on top (off by default, stored only in `localStorage`). Pick between **Themed**, **Michael Bay Total 💥**, **Scrooge McDuck Total 💸**, and **Party / New Year Total 🎆** — with full open-source credits right inside the UI.*

![Settings & Cinematic Effects — Finance Tracker](https://github.com/user-attachments/assets/d58d96d0-d695-4336-9296-398aa3c89e8a)

---

## Under the Hood

### Architecture (Monorepo & `homelab_net` Runtime)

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

### Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Monorepo** | `pnpm` workspaces (`@finance-tracker/shared`, `@finance-tracker/api`, `@finance-tracker/web`) |
| **Backend API** | Fastify 5, TypeScript 5.6, Zod validation, `@fastify/swagger` / `@fastify/swagger-ui`, `@fastify/cors`, `@fastify/static` |
| **Database & ORM** | PostgreSQL 17 (`postgres:17-alpine`), Drizzle ORM, `drizzle-kit`, advisory-locked migrations |
| **Frontend PWA** | React 18, Vite 5, `vite-plugin-pwa`, Tailwind CSS, TanStack Query, React Router 6, Recharts, Lucide React, SheetJS (`xlsx`) |
| **Testing** | Vitest (workspace across `shared`, `api`, `web`), Testing Library, `jsdom` |
| **Container & CI** | Multi-stage Docker Alpine (`USER node`), Docker Compose, GitHub Actions (`postgres:17-alpine` service) |

### Key Features

- **Dual Scope (PF & PJ):** Separate categories, budgets, recurring bills, and reporting for personal and business finances, with atomic linked withdrawals (`POST /api/business/withdrawals`).
- **Recurring Bills & Monthly Skips:** Override the actual paid amount for a single month without altering the recurring expected value, or skip a bill for a specific month (`recurring_bill_skips`).
- **Payment Simulation Mode:** Test payment batches against Projected, Current Cash, or Custom Balance before committing transactions.
- **Debt Tracking & 12-Month Schedule:** Manage installment (`installments`) and open-balance (`free`) debts with optional interest-rate fields (`interest_rate_monthly_bps`, `amortization_system`) and live 12-month projections.
- **Multi-Sheet Excel (`.xlsx`) Roundtrip:** Export and re-import monthly sheets including budgets, debts, and transactions.
- **Interactive OpenAPI Documentation:** Built-in Swagger UI available at `/docs`.
- **Optional Cinematic Effects Easter Egg:** Disabled by default and persisted only in `localStorage`. Supports 4 visual modes, 6 randomized pixel-art explosions, spinning coins, cash rain, confetti, fireworks, cursor sparkles (`pointer: fine`), synthesized 8-bit Web Audio SFX, and `prefers-reduced-motion: reduce`.

### Security & Network Boundary

- **Non-Root Container:** Production `Dockerfile` transfers ownership to `node:node`, runs as `USER node`, and launches `node apps/api/dist/server.js` directly for clean `SIGTERM`/`SIGINT` handling.
- **Fail-Fast Production Secrets:** `docker-compose.yml` requires `POSTGRES_PASSWORD` (`${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}`) with no insecure fallback. Keep real `.env` files out of Git—store them in a password manager (such as **Bitwarden**) and provision them only on the host server.
- **Explicit CORS Allowlist:** `@fastify/cors` reads `CORS_ORIGIN` (comma-separated origins). Defaults to `http://localhost:5174` in development and `false` (same-origin only) in production when unset.
- **Optional Internal API Key (`/api/integrations/*`):** Service-to-service endpoints (e.g., `GET /api/integrations/calendar/bills` for `homelab-bot` and `health-tracker`) enforce `INTERNAL_API_KEY` (`x-api-key` or `Authorization: Bearer <key>`, verified with `crypto.timingSafeEqual`) whenever set. When left empty, calls remain permitted inside the isolated `homelab_net` network.
- **Backup Route Boundary (`/api/backup`, `/api/backup/restore`):** Intentionally scoped to the private `homelab_net` / Tailscale perimeter and **not** gated by `INTERNAL_API_KEY` so the first-party Web PWA Settings page can call them directly. Do not expose this container directly to the public internet without adding external authentication.

---

### Quick Start (Local Development)

**Prerequisites:** Node.js 22+, `pnpm` 11+, Docker & Docker Compose.

```bash
pnpm install
cp .env.example .env
pnpm db:up        # Starts postgres:17-alpine on localhost:5434
pnpm db:migrate   # Applies Drizzle migrations
pnpm db:seed      # Seeds neutral members (Member A, Member B), cost centers & categories
pnpm dev          # Runs API (:3334) and Web PWA (:5174) in parallel
```

- **Web PWA:** `http://localhost:5174`
- **Swagger UI:** `http://localhost:3334/docs`
- **Health Check:** `http://localhost:3334/api/health`

### Production Deployment (Docker & `home-infra`)

1. Ensure the shared infrastructure (`../home-infra`) is running and provides `homelab_postgres` on the external Docker network `homelab_net`.
2. Provision `.env` on the server from your password manager (e.g., Bitwarden) using `.env.example` as a template, setting a strong `POSTGRES_PASSWORD`.
3. Build and start the container:

```bash
pnpm prod:up      # docker compose up -d --build + access banner
pnpm prod:deploy  # Pulls main, backs up DB, rebuilds container, verifies /api/health
pnpm prod:down    # Stops the application container (leaves homelab_postgres running)
```

Production URL over Tailscale: `http://homelab-server:4343`

### Backup, Restore & Testing

```bash
# PostgreSQL binary dump (retains last 10 + optional FT_BACKUP_MIRROR_DIR copy)
pnpm prod:backup
pnpm prod:restore
node scripts/prod-backup-restore.mjs restore . /path/to/backup.dump

# Build & Tests (Vitest across shared, api, and web)
pnpm build
pnpm test
pnpm test:coverage
pnpm test:watch
```

Full versioned JSON snapshots (all 8 tables in an atomic PostgreSQL transaction, `merge` or `replace` mode) are also available via `GET /api/backup` and `POST /api/backup/restore`.

### Environment Variables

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

### Additional Documentation

Note: Detailed operational guides under `docs/` are currently written in Portuguese.

- [Overview, Schema & API Reference (`docs/README.md`)](docs/README.md)
- [Usage Guide & Monthly Workflow (`docs/guia-de-uso.md`)](docs/guia-de-uso.md)
- [Shared Infrastructure, Tailscale & Deploy (`docs/infra.md`)](docs/infra.md)
- [Evolution Roadmap — Waves 1 to 4 (`docs/roadmap.md`)](docs/roadmap.md)

---

## 🎨 Open Source Assets & Credits

All optional visual effect assets are stored **locally** under `apps/web/public/effects/` (zero external CDNs or hotlinks, excluded from initial PWA precache) and documented in [`apps/web/public/effects/LICENSE.txt`](apps/web/public/effects/LICENSE.txt):

- **Pixel Explosion (12 Frames)** by **Joshua "JRob774" Robertson (`JROB774`)** — [OpenGameArt](https://opengameart.org/content/pixel-explosion-12-frames) (**CC-BY 3.0**)
- **2d Pixel Explosion (15 & 9 Frames)** by **Justin Dalessandro (`ColdOneK`)** — [15 frames](https://opengameart.org/content/2d-pixel-explosion) · [9 frames](https://opengameart.org/content/2d-pixel-explosion-9-frames) (**CC-BY 4.0**)
- **Pixel Explosion (15 Frames)** by **`CptDrunkBear`** — [OpenGameArt](https://opengameart.org/content/pixel-explosion) (**CC0 1.0 Public Domain**)
- **Explosion Effects (`Explosion03` & `Explosion21`)** by **Soluna Software** — [OpenGameArt](https://opengameart.org/content/explosion-effects-and-more) (**CC0 1.0 Public Domain**)
- **16x16 Coin Animated** by **`blaze_xcvi`** — [OpenGameArt](https://opengameart.org/content/16x16-coin-animated) (**CC0 1.0 Public Domain**)
- **Confetti Effect Spritesheet** & **Fireworks Effect Spritesheet** by **`jellyfizh`** — [Confetti](https://opengameart.org/content/confetti-effect-spritesheet) · [Fireworks](https://opengameart.org/content/fireworks-effect-spritesheet) (**CC0 1.0 Public Domain**)
- **Pixel Banknote SVG** — original project vector asset (**MIT / CC0 1.0**)

---

## 🌌 Self-Hosted Universe (Ecosystem)

Part of my **Self-Hosted Universe** open-source portfolio — serious engineering underneath, unapologetic fun on top:

| Project | Purpose |
| :--- | :--- |
| [**`health-tracker`**](https://github.com/lennontsky/health-tracker) | Local-first family health, mood, meds, sleep, habits, plants & calendar PWA |
| **`finance-tracker`** *(you are here)* | Personal (PF) & small-business (PJ) finances, payment simulator, debt schedule & pixel cash rain |
| [**`homelab-bot`**](https://github.com/lennontsky/homelab-bot) | Homelab automation bot integrated with internal services over `homelab_net` |
| [**`tab-finder`**](https://github.com/lennontsky/tab-finder) | Browser extension to locate and tame lost tabs |
