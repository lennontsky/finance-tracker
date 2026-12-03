# Finance Tracker

Aplicação local e privada para gestão financeira familiar (**PF**) e empresarial (**PJ**), extraída do Health Tracker para evoluir com lógica especializada em contas, cartões, quitação de dívidas, juros e planejamento de poupança.

- **Privacidade Absoluta:** roda 100% no servidor doméstico via Tailscale, sem nuvem de terceiros.
- **Stack:** Monorepo `pnpm` (`@finance-tracker/shared`, `@finance-tracker/api`, `@finance-tracker/web`), Fastify 5, Drizzle ORM, PostgreSQL 17, React 18, Vite PWA, Tailwind CSS, TanStack Query e Recharts.
- **Portas:**
  - Produção: `4343` (`http://sistema-zinho:4343`)
  - Desenvolvimento: Web `5174` / API `3334` / Postgres Dev `5434`

## Início Rápido (Desenvolvimento)

```bash
pnpm install
cp .env.example .env
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Acesse:
- Web PWA: `http://localhost:5174`
- Swagger API: `http://localhost:3334/docs`
- Health Check: `http://localhost:3334/api/health`

## Documentação Completa

- [Guia de Uso & Fluxo Mensal](docs/guia-de-uso.md)
- [Visão Geral, Schema e API](docs/README.md)
- [Infraestrutura Compartilhada (`home-infra`), Tailscale & Deploy](docs/infra.md)
- [Roadmap de Evolução (Ondas 1 a 4)](docs/roadmap.md)
