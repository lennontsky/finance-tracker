# 💰 Finance Tracker

**Português (BR)** | [English](README.en.md)

![Node.js 22](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![Fastify 5](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![React 18 PWA](https://img.shields.io/badge/React_18-PWA-61DAFB?logo=react&logoColor=black)
![Docker Non-Root](https://img.shields.io/badge/Docker-non--root-2496ED?logo=docker&logoColor=white)

> **Gestão financeira familiar (PF) e empresarial (PJ) 100% local-first** — porque pagar boleto já é dramático demais sem uma explosão pixel art em tela cheia. 💥

https://github.com/user-attachments/assets/795cb8db-777a-4dd7-8a82-25b77cac3426

*Boleto pago. Sem sobreviventes. 💥*

---

## Por que isso existe?

O **Finance Tracker** nasceu como um módulo dentro do [`health-tracker`](https://github.com/lennontsky/health-tracker). Tudo funcionava bem… até a parte financeira ganhar vida própria: contas fixas com exceção mensal, dívidas parceladas e livres com projeção de 12 meses, simulador de pagamentos, retiradas atômicas **PJ → PF** e importação/exportação de planilhas `.xlsx`.

Em vez de entulhar o banco de saúde com regra contábil, fiz a **extração de domínio** para um serviço dedicado rodando no homelab via Tailscale — **zero nuvem paga, zero telemetria externa e precisão absoluta em centavos inteiros** (`integer`, sem erro de ponto flutuante).

- **Por baixo do capô:** engenharia séria — monorepo `pnpm`, Fastify 5, Drizzle ORM, PostgreSQL 17, Swagger `/docs`, container Docker `non-root` (`USER node`) e testes automatizados com Vitest.
- **Na superfície:** personalidade opcional estilo **Machete / Michael Bay** — um Easter Egg (`🎬 Efeitos Cinematográficos`, **desativado por padrão**) com **6 explosões pixel art aleatórias**, chuva de notas e moedas, fogos de artifício, brilho no cursor e áudio 8-bit sintetizado localmente via Web Audio API.

---

## Tour Visual

### 💸 Pró-labore liberado. Choveu na PF.

https://github.com/user-attachments/assets/cbf61bc0-2a4c-415b-a317-adaf0b89195a

*Retirada PJ → PF em modo **Temático** (ou **Tio Patinhas Total 💸**): 52 notas pixel art e moedas giratórias em 4 ondas com som `ka-ching` sintetizado na hora.*

### 🎆 Cabe no saldo? Então vai de lote e fogos.

https://github.com/user-attachments/assets/b50c4ea7-3d62-49bc-bdc8-c51e17091516

*Modo Simulação: marque contas, ajuste o valor final fechado do mês (sem alterar o previsto recorrente), clique em **Cabe no saldo** e quite tudo de uma vez.*

### Visão Geral (PF)
*Tudo do mês num lugar só — saldo disponível, tetos por categoria, contas fixas pendentes e extrato sem planilha perdida.*

![Visão Geral — Finance Tracker](https://github.com/user-attachments/assets/7c7bbc75-837c-421e-9ce9-628357b44e43)

### Planejamento Orçamentário
*Renda prevista, reserva planejada, tetos por categoria e exceções mensais ("Pular conta neste mês").*

![Planejamento Orçamentário — Finance Tracker](https://github.com/user-attachments/assets/720656a6-cda3-4c51-be3e-99e538faa8c6)

### Configurações & Easter Egg "🎬 Efeitos Cinematográficos"
*Engenharia séria por baixo, caos opcional por cima (off por padrão, salvo só no `localStorage`). Escolha entre **Temático**, **Michael Bay Total 💥**, **Tio Patinhas Total 💸** e **Festa / Ano Novo Total 🎆** — tudo com créditos open source visíveis na tela.*

![Configurações e Efeitos Cinematográficos — Finance Tracker](https://github.com/user-attachments/assets/d58d96d0-d695-4336-9296-398aa3c89e8a)

---

## Por baixo do capô

### Arquitetura (Monorepo & Runtime `homelab_net`)

```mermaid
flowchart TB
    subgraph Mono["Monorepo (pnpm workspaces)"]
        Shared["@finance-tracker/shared\nZod schemas, types & date utils"]
        ApiPkg["@finance-tracker/api\nFastify 5 + Drizzle ORM + Swagger"]
        WebPkg["@finance-tracker/web\nReact 18 + Vite PWA + Tailwind"]
        Shared --> ApiPkg
        Shared --> WebPkg
    end

    subgraph Runtime["Topologia de Produção (homelab_net)"]
        Client["Celular / Desktop\n(Tailscale PWA)"] -->|"http://homelab-server:4343"| App["finance_tracker_app\nnon-root Node 22 (:4343)"]
        Bot["homelab-bot"] -->|"homelab_net\n/api/integrations/*"| App
        HT["health-tracker"] -->|"homelab_net\n/api/integrations/*"| App
        App -->|"homelab_net\nTCP 5432"| PG[("homelab_postgres\nPostgreSQL 17\ndb: finance_tracker")]
    end

    ApiPkg -.-> App
    WebPkg -.-> App
```

Em produção, o servidor Fastify entrega tanto a API REST (`/api/*` e Swagger UI em `/docs`) quanto o bundle estático do PWA (`apps/web/dist`) em um único container multi-stage rodando como usuário não-privilegiado (`USER node`).

### Stack Técnica

| Camada | Tecnologia |
| :--- | :--- |
| **Monorepo** | `pnpm` workspaces (`@finance-tracker/shared`, `@finance-tracker/api`, `@finance-tracker/web`) |
| **Backend API** | Fastify 5, TypeScript 5.6, Zod, `@fastify/swagger` / `@fastify/swagger-ui`, `@fastify/cors`, `@fastify/static` |
| **Banco & ORM** | PostgreSQL 17 (`postgres:17-alpine`), Drizzle ORM, `drizzle-kit`, migrations com *advisory lock* |
| **Frontend PWA** | React 18, Vite 5, `vite-plugin-pwa`, Tailwind CSS, TanStack Query, React Router 6, Recharts, Lucide React, SheetJS (`xlsx`) |
| **Testes** | Vitest (workspace em `shared`, `api`, `web`), Testing Library, `jsdom` |
| **Container & CI** | Docker Alpine multi-stage (`USER node`), Docker Compose, GitHub Actions (`postgres:17-alpine`) |

### Segurança & Fronteira de Rede

- **Container Non-Root:** `Dockerfile` transfere ownership para `node:node`, roda como `USER node` e inicia `node apps/api/dist/server.js` diretamente para shutdown limpo (`SIGTERM`/`SIGINT`).
- **Segredos Fail-Fast:** `docker-compose.yml` exige `${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}` (sem fallback inseguro). Mantenha o `.env` real fora do Git — ex.: em um gerenciador de senhas como **Bitwarden**.
- **CORS Explícito:** `@fastify/cors` lê `CORS_ORIGIN` (lista separada por vírgula), com fallback `http://localhost:5174` em dev e `false` (apenas same-origin) em produção.
- **`INTERNAL_API_KEY` Opcional (`/api/integrations/*`):** quando definida, exige `x-api-key` ou `Authorization: Bearer <key>` (comparação em tempo constante via `crypto.timingSafeEqual`) para chamadas do `homelab-bot` e `health-tracker`. Quando vazia, permite acesso apenas dentro da rede isolada `homelab_net`.
- **Fronteira de Backup (`/api/backup*`):** opera estritamente no perímetro privado (`homelab_net` / Tailscale) para consumo direto pelo Web PWA sem exposição pública.

---

### Como Rodar Localmente (Desenvolvimento)

**Pré-requisitos:** Node.js 22+, `pnpm` 11+, Docker & Docker Compose.

```bash
pnpm install
cp .env.example .env
pnpm db:up        # Sobe postgres:17-alpine em localhost:5434
pnpm db:migrate   # Aplica as migrations Drizzle
pnpm db:seed      # Cria membros neutros (Member A, Member B), centros de custo e categorias
pnpm dev          # Sobe API (:3334) e Web PWA (:5174) em paralelo
```

- **Web PWA:** `http://localhost:5174`
- **Swagger UI:** `http://localhost:3334/docs`
- **Health Check:** `http://localhost:3334/api/health`

### Deploy em Produção (Docker & `home-infra`)

1. Garanta que a infra compartilhada (`../home-infra`) esteja no ar expondo `homelab_postgres` na rede Docker `homelab_net`.
2. Provisione o `.env` real no servidor (fora do Git, ex.: a partir do Bitwarden) baseado no `.env.example`, com uma `POSTGRES_PASSWORD` forte.
3. Suba o serviço:

```bash
pnpm prod:up      # docker compose up -d --build + banner de acesso
pnpm prod:deploy  # Atualiza main, gera backup prévio, rebuild, healthcheck e rollback automático
pnpm prod:down    # Derruba apenas o app (mantém homelab_postgres ativo)
```

URL via Tailscale: `http://homelab-server:4343`

### Backup, Restauração & Testes

```bash
# Backup/Restore PostgreSQL (mantém os últimos 10 .dump + espelho opcional FT_BACKUP_MIRROR_DIR)
pnpm prod:backup
pnpm prod:restore
node scripts/prod-backup-restore.mjs restore . /caminho/do/backup.dump

# Build & Testes (Vitest em shared, api e web)
pnpm build
pnpm test
pnpm test:coverage
pnpm test:watch
```

Também há snapshot JSON completo (todas as 8 tabelas em transação atômica, modos `merge` e `replace`) via `GET /api/backup` e `POST /api/backup/restore`.

### Variáveis de Ambiente

| Variável | Obrigatória | Padrão (Dev) | Descrição |
| :--- | :---: | :--- | :--- |
| `PORT` | Não | `3334` (prod: `4343`) | Porta HTTP do Fastify |
| `NODE_ENV` | Não | `development` | Em `production`, serve o PWA estático e trava CORS |
| `DATABASE_URL` | Sim (prod) | `postgresql://...@127.0.0.1:5434/finance_tracker` | URI de conexão PostgreSQL 17 |
| `POSTGRES_USER` | Não | `finance` | Usuário do banco no Compose e scripts |
| `POSTGRES_PASSWORD` | **Sim (prod)** | — | Obrigatória no `docker-compose.yml` (fail-fast) |
| `POSTGRES_DB` | Não | `finance_tracker` | Nome do database |
| `CORS_ORIGIN` | Não | `http://localhost:5174` (prod: `false`) | Lista separada por vírgula de origens permitidas |
| `INTERNAL_API_KEY` | Não | *(vazia)* | Chave opcional para `/api/integrations/*` |
| `PROD_PORT` | Não | `4343` | Porta exposta no host para produção |
| `FT_PROD_DIR` | Não | `/opt/finance-tracker` | Diretório de deploy usado por `scripts/deploy-prod.mjs` |
| `FT_BACKUP_MIRROR_DIR` | Não | *(vazia)* | Pasta opcional de espelho para backups `.dump` |

### Documentação Adicional

- [Visão Geral, Schema & Referência da API (`docs/README.md`)](docs/README.md)
- [Guia de Uso & Fluxo Mensal (`docs/guia-de-uso.md`)](docs/guia-de-uso.md)
- [Infraestrutura Compartilhada, Tailscale & Deploy (`docs/infra.md`)](docs/infra.md)
- [Roadmap de Evolução — Ondas 1 a 4 (`docs/roadmap.md`)](docs/roadmap.md)

---

## 🎨 Créditos & Assets Open Source

Todos os sprites e efeitos visuais opcionais ficam salvos **localmente** em `apps/web/public/effects/` (zero CDN/hotlink externa, e fora do precache inicial do PWA), documentados em [`apps/web/public/effects/LICENSE.txt`](apps/web/public/effects/LICENSE.txt):

- **Pixel Explosion (12 Frames)** por **Joshua "JRob774" Robertson (`JROB774`)** — [OpenGameArt](https://opengameart.org/content/pixel-explosion-12-frames) (**CC-BY 3.0**)
- **2d Pixel Explosion (15 & 9 Frames)** por **Justin Dalessandro (`ColdOneK`)** — [15 frames](https://opengameart.org/content/2d-pixel-explosion) · [9 frames](https://opengameart.org/content/2d-pixel-explosion-9-frames) (**CC-BY 4.0**)
- **Pixel Explosion (15 Frames)** por **`CptDrunkBear`** — [OpenGameArt](https://opengameart.org/content/pixel-explosion) (**CC0 1.0 Public Domain**)
- **Explosion Effects (`Explosion03` & `Explosion21`)** por **Soluna Software** — [OpenGameArt](https://opengameart.org/content/explosion-effects-and-more) (**CC0 1.0 Public Domain**)
- **16x16 Coin Animated** por **`blaze_xcvi`** — [OpenGameArt](https://opengameart.org/content/16x16-coin-animated) (**CC0 1.0 Public Domain**)
- **Confetti Effect Spritesheet** & **Fireworks Effect Spritesheet** por **`jellyfizh`** — [Confetti](https://opengameart.org/content/confetti-effect-spritesheet) · [Fireworks](https://opengameart.org/content/fireworks-effect-spritesheet) (**CC0 1.0 Public Domain**)
- **Pixel Banknote SVG** — asset vetorial autoral do projeto (**MIT / CC0 1.0**)

---

## 🌌 Outros projetos do ecossistema

Este repositório faz parte do meu portfólio **Universo Self-Hosted** — apps locais com engenharia séria por baixo do capô e bom humor na superfície:

| Projeto | O que faz |
| :--- | :--- |
| [**`health-tracker`**](https://github.com/lennontsky/health-tracker) | PWA local-first de saúde, humor, medicamentos, sono, hábitos, plantas e calendário familiar |
| **`finance-tracker`** *(você está aqui)* | Finanças familiares (PF) e empresariais (PJ), simulador de pagamentos, dívidas e chuva de dinheirinho |
| [**`homelab-bot`**](https://github.com/lennontsky/homelab-bot) | Automação e bot do homelab integrado aos serviços internos via `homelab_net` |
| [**`tab-finder`**](https://github.com/lennontsky/tab-finder) | Extensão para localizar e domar abas perdidas no navegador |
