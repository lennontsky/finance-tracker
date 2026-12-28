# Finance Tracker

[🇧🇷 Português (BR)](./README.md) | 🇺🇸 English

Finance Tracker started as a module inside [`health-tracker`](https://github.com/lennontsky/health-tracker), outgrew it, and became its own standalone service. It runs 24/7 on my homelab, 100% local-first over Tailscale, handling both personal (PF) and business (PJ) finances with every amount stored in integer cents (`integer`, zero floating-point drift).

https://github.com/user-attachments/assets/795cb8db-777a-4dd7-8a82-25b77cac3426

*Bill paid. No survivors.*

### What's in the app

**Overview & day-to-day (Personal / PF)**
- Available balance, monthly summary, and full transaction history.
- Recurring bills with one-off amount overrides at payment time and the option to skip a bill for a given month.
- Custom categories plus multiple household members and cost centers.

**Business (PJ)**
- Dedicated business dashboard at `/empresa` with its own categories, transactions, and recurring bills.
- Atomic **PJ → PF** owner's draw workflow, recording the linked business outflow and personal inflow in one transaction.

**Planning & debts**
- Monthly budget planner at `/planejamento` with expected income, planned savings, and per-category caps.
- Installment and open-balance debt tracking at `/dividas` with a 12-month projection.
- **Payment Simulator** with batch settlement (*"Fits the budget"*) to test combinations before paying bills.

**Spreadsheets, backup & integrations**
- Multi-sheet `.xlsx` import and export.
- Full JSON backup/restore through the API and UI, plus `pg_dump` backups via CLI.
- `/api/integrations/*` endpoints connected to [`homelab-bot`](https://github.com/lennontsky/homelab-bot) over the internal `homelab_net` network.

## Visual tour

**PJ → PF withdrawal** — atomic owner's draw from the business view straight into personal balance.

https://github.com/user-attachments/assets/cbf61bc0-2a4c-415b-a317-adaf0b89195a

**Payment simulator & batch pay** — override this month's actual amount without mutating the recurring bill and settle everything at once when it fits the balance.

https://github.com/user-attachments/assets/b50c4ea7-3d62-49bc-bdc8-c51e17091516

**Personal overview** — available balance, monthly summary, pending recurring bills, and statement in one screen.

![Personal overview in Finance Tracker](https://github.com/user-attachments/assets/7c7bbc75-837c-421e-9ce9-628357b44e43)

**Budget planning** — expected income, savings target, and category caps with monthly bill-skip controls.

![Budget planning in Finance Tracker](https://github.com/user-attachments/assets/720656a6-cda3-4c51-be3e-99e538faa8c6)

**Settings** — members, categories, backup/restore, and app preferences.

![Settings in Finance Tracker](https://github.com/user-attachments/assets/d58d96d0-d695-4336-9296-398aa3c89e8a)

> **Easter egg:** head to `/configuracoes` to toggle **Efeitos Cinematográficos** (off by default). It packs 6 random pixel-art explosions, banknote and coin rain, fireworks, and locally synthesized 8-bit Web Audio SFX, automatically respecting `prefers-reduced-motion`.

## How it works

- **`pnpm` monorepo:** `@finance-tracker/shared` (Zod schemas & types), `@finance-tracker/api` (Fastify 5 + Drizzle ORM + Swagger at `/docs`), and `@finance-tracker/web` (React 18 + Vite PWA + Tailwind + TanStack Query + Recharts + SheetJS).
- **PostgreSQL 17 & financial precision:** monetary values stored as integer cents (`integer`) and Drizzle migrations guarded by an advisory lock.
- **Container & security:** multi-stage Alpine image running as non-root (`USER node`) serving API + PWA on `:4343`; `POSTGRES_PASSWORD` required in production (fail-fast), explicit CORS (`CORS_ORIGIN`), and optional `INTERNAL_API_KEY` (`crypto.timingSafeEqual`) for `/api/integrations/*`.
- **Deploy, backup & tests:** production deploys take a pre-deploy `pg_dump` backup with automatic rollback (`scripts/deploy-prod.mjs` and `scripts/prod-backup-restore.mjs`), backed by a Vitest + Testing Library suite covering `shared`, `api`, and `web`.

## Running locally

Prerequisites: Node.js >= 22, `pnpm`, and Docker + Docker Compose.

```bash
git clone https://github.com/lennontsky/finance-tracker.git
cd finance-tracker
pnpm install
cp .env.example .env
pnpm db:up          # local PostgreSQL 17
pnpm db:migrate     # Drizzle migrations
pnpm db:seed        # optional: neutral sample data
pnpm dev            # web on :5174, Swagger on :3334/docs, health on :3334/api/health
```

Useful shortcuts: `pnpm build`, `pnpm test`, `pnpm prod:up`, `pnpm prod:deploy`, `pnpm prod:backup`, `pnpm prod:restore`. All environment variables are documented in [`.env.example`](.env.example).

## Roadmap

Upcoming work and release history live in [`docs/roadmap.md`](docs/roadmap.md) and in [Issues](https://github.com/lennontsky/finance-tracker/issues).

## Documentation & sister projects

*(Detailed guides under `docs/` are written in Portuguese.)*

- [Overview, schema & API reference](docs/README.md)
- [Usage guide & monthly workflow](docs/guia-de-uso.md)
- [Shared infrastructure, Tailscale & deploy](docs/infra.md)
- [Evolution roadmap](docs/roadmap.md)

Sister projects running alongside it on the same server:
- [`health-tracker`](https://github.com/lennontsky/health-tracker) — self-hosted family app for health, habits, appointments, and plants where this project started.
- [`homelab-bot`](https://github.com/lennontsky/homelab-bot) — Discord bot to monitor the home server and log receipts straight into Finance Tracker over `homelab_net`.
- [`tab-finder`](https://github.com/lennontsky/tab-finder) — local tool to search, download, and organize Guitar Pro (`.gp*`) tablatures integrated with TuxGuitar.

<details>
<summary>Open-source asset credits (CC-BY / CC0)</summary>

All sprites are stored locally under `apps/web/public/effects/` (full details in [`apps/web/public/effects/LICENSE.txt`](apps/web/public/effects/LICENSE.txt)). Retro 8-bit sound effects are synthesized in real time via the Web Audio API.

| Asset | Author | Source | License |
| :--- | :--- | :--- | :--- |
| Pixel Explosion (12 Frames) | Joshua "JRob774" Robertson (`JROB774`) | [OpenGameArt](https://opengameart.org/content/pixel-explosion-12-frames) | CC-BY 3.0 |
| 2d Pixel Explosion (9 & 15 frames) | Justin Dalessandro (`ColdOneK`) | [9 frames](https://opengameart.org/content/2d-pixel-explosion-9-frames) / [15 frames](https://opengameart.org/content/2d-pixel-explosion) | CC-BY 4.0 |
| Pixel Explosion (15 frames) | `CptDrunkBear` | [OpenGameArt](https://opengameart.org/content/pixel-explosion) | CC0 1.0 |
| Explosion effects and more (03 & 21) | `Soluna Software` | [OpenGameArt](https://opengameart.org/content/explosion-effects-and-more) | CC0 1.0 |
| 16x16 Coin Animated | `blaze_xcvi` | [OpenGameArt](https://opengameart.org/content/16x16-coin-animated) | CC0 1.0 |
| Confetti & Fireworks Spritesheets | `jellyfizh` | [Confetti](https://opengameart.org/content/confetti-effect-spritesheet) / [Fireworks](https://opengameart.org/content/fireworks-effect-spritesheet) | CC0 1.0 |
| Pixel Art Banknote (`pixel-bill.svg`) | Finance Tracker contributors | [`pixel-bill.svg`](apps/web/public/effects/pixel-bill.svg) | CC0 1.0 / MIT |

</details>
