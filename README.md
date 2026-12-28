# Finance Tracker

🇧🇷 Português (BR) | [🇺🇸 English](./README.en.md)

O Finance Tracker nasceu como um módulo dentro do [`health-tracker`](https://github.com/lennontsky/health-tracker), mas cresceu tanto que virou um serviço separado. Ele roda 24/7 no meu homelab, 100% local-first via Tailscale, cuidando das finanças pessoais (PF) e empresariais (PJ) com tudo armazenado em centavos inteiros (`integer`, sem erro de ponto flutuante).

https://github.com/user-attachments/assets/795cb8db-777a-4dd7-8a82-25b77cac3426

*Boleto pago. Sem sobreviventes.*

### O que tem no app

**Visão geral & dia a dia (PF)**
- Saldo disponível, resumo mensal e histórico de transações.
- Contas fixas recorrentes com ajuste pontual de valor no pagamento e opção de pular conta no mês.
- Categorias personalizáveis e suporte a múltiplos membros e centros de custo.

**Empresarial (PJ)**
- Painel separado para pessoa jurídica em `/empresa` com categorias, lançamentos e contas próprias.
- Fluxo de retirada atômica **PJ → PF** (pró-labore), registrando saída e entrada vinculadas numa mesma transação.

**Planejamento & dívidas**
- Orçamento mensal em `/planejamento` com renda prevista, reserva planejada e tetos por categoria.
- Gestão de dívidas parceladas e livres em `/dividas` com projeção de 12 meses.
- **Simulador de Pagamentos** com baixa em lote (*"Cabe no saldo"*) para testar combinações antes de quitar.

**Planilhas, backup & integrações**
- Importação e exportação de planilhas `.xlsx` em múltiplas abas.
- Backup e restore completo em JSON pela API/interface e via `pg_dump` por CLI.
- Rotas `/api/integrations/*` integradas ao [`homelab-bot`](https://github.com/lennontsky/homelab-bot) pela rede interna `homelab_net`.

## Tour visual

**Retirada PJ → PF** — pró-labore atômico entre o painel empresarial e o saldo pessoal.

https://github.com/user-attachments/assets/cbf61bc0-2a4c-415b-a317-adaf0b89195a

**Simulador de pagamentos & baixa em lote** — ajusta o valor real do mês sem mexer no recorrente e quita tudo de uma vez quando cabe no saldo.

https://github.com/user-attachments/assets/b50c4ea7-3d62-49bc-bdc8-c51e17091516

**Visão geral (PF)** — saldo disponível, resumo mensal, contas fixas pendentes e extrato num lugar só.

![Visão geral PF no Finance Tracker](https://github.com/user-attachments/assets/7c7bbc75-837c-421e-9ce9-628357b44e43)

**Planejamento orçamentário** — renda prevista, reserva e tetos por categoria com controle de exceções mensais.

![Planejamento orçamentário no Finance Tracker](https://github.com/user-attachments/assets/720656a6-cda3-4c51-be3e-99e538faa8c6)

**Configurações** — gestão de membros, categorias, backup/restore e preferências do app.

![Configurações no Finance Tracker](https://github.com/user-attachments/assets/d58d96d0-d695-4336-9296-398aa3c89e8a)

> **Easter egg:** em `/configuracoes` dá para ligar os **Efeitos Cinematográficos** (vem desligado por padrão). São 6 explosões pixel art aleatórias, chuva de notas e moedas, fogos e áudio 8-bit sintetizado localmente via Web Audio API, respeitando `prefers-reduced-motion` automaticamente.

## Como funciona

- **Monorepo `pnpm`:** `@finance-tracker/shared` (schemas Zod e tipos), `@finance-tracker/api` (Fastify 5 + Drizzle ORM + Swagger em `/docs`) e `@finance-tracker/web` (React 18 + Vite PWA + Tailwind + TanStack Query + Recharts + SheetJS).
- **PostgreSQL 17 & precisão financeira:** valores armazenados em centavos inteiros (`integer`) e migrations Drizzle executadas com advisory lock.
- **Container & segurança:** imagem Alpine multi-stage rodando como usuário non-root (`USER node`) servindo API + PWA na `:4343`; `POSTGRES_PASSWORD` obrigatório em produção (fail-fast), CORS explícito (`CORS_ORIGIN`) e `INTERNAL_API_KEY` opcional (`crypto.timingSafeEqual`) para `/api/integrations/*`.
- **Deploy, backup e testes:** deploy de produção com backup prévio (`pg_dump`) e rollback automático (`scripts/deploy-prod.mjs` e `scripts/prod-backup-restore.mjs`), e suíte de testes em Vitest + Testing Library cobrindo `shared`, `api` e `web`.

## Como rodar

Pré-requisitos: Node.js >= 22, `pnpm` e Docker + Docker Compose.

```bash
git clone https://github.com/lennontsky/finance-tracker.git
cd finance-tracker
pnpm install
cp .env.example .env
pnpm db:up          # PostgreSQL 17 local
pnpm db:migrate     # migrations Drizzle
pnpm db:seed        # opcional: dados iniciais neutros
pnpm dev            # web em :5174, Swagger em :3334/docs, health em :3334/api/health
```

Atalhos úteis: `pnpm build`, `pnpm test`, `pnpm prod:up`, `pnpm prod:deploy`, `pnpm prod:backup`, `pnpm prod:restore`. Todas as variáveis de ambiente estão documentadas em [`.env.example`](.env.example).

## Roadmap

As próximas entregas e o histórico de evolução ficam em [`docs/roadmap.md`](docs/roadmap.md) e nas [Issues](https://github.com/lennontsky/finance-tracker/issues).

## Documentação e projetos irmãos

- [Visão geral, schema e referência da API](docs/README.md)
- [Guia de uso e fluxo mensal](docs/guia-de-uso.md)
- [Infraestrutura compartilhada, Tailscale e deploy](docs/infra.md)
- [Roadmap de evolução](docs/roadmap.md)

Projetos irmãos que rodam junto no mesmo servidor:
- [`health-tracker`](https://github.com/lennontsky/health-tracker) — app familiar self-hosted de saúde, hábitos, consultas e plantas de onde este projeto saiu.
- [`homelab-bot`](https://github.com/lennontsky/homelab-bot) — bot do Discord para monitorar o servidor doméstico e lançar comprovantes direto aqui via `homelab_net`.
- [`tab-finder`](https://github.com/lennontsky/tab-finder) — ferramenta local para buscar, baixar e organizar tablaturas Guitar Pro (`.gp*`) integrada ao TuxGuitar.

<details>
<summary>Créditos de assets open-source (CC-BY / CC0)</summary>

Todos os sprites ficam versionados localmente em `apps/web/public/effects/` (detalhes completos em [`apps/web/public/effects/LICENSE.txt`](apps/web/public/effects/LICENSE.txt)). Os sons 8-bit são sintetizados em tempo real via Web Audio API.

| Asset | Autor | Fonte | Licença |
| :--- | :--- | :--- | :--- |
| Pixel Explosion (12 Frames) | Joshua "JRob774" Robertson (`JROB774`) | [OpenGameArt](https://opengameart.org/content/pixel-explosion-12-frames) | CC-BY 3.0 |
| 2d Pixel Explosion (9 & 15 frames) | Justin Dalessandro (`ColdOneK`) | [9 frames](https://opengameart.org/content/2d-pixel-explosion-9-frames) / [15 frames](https://opengameart.org/content/2d-pixel-explosion) | CC-BY 4.0 |
| Pixel Explosion (15 frames) | `CptDrunkBear` | [OpenGameArt](https://opengameart.org/content/pixel-explosion) | CC0 1.0 |
| Explosion effects and more (03 & 21) | `Soluna Software` | [OpenGameArt](https://opengameart.org/content/explosion-effects-and-more) | CC0 1.0 |
| 16x16 Coin Animated | `blaze_xcvi` | [OpenGameArt](https://opengameart.org/content/16x16-coin-animated) | CC0 1.0 |
| Confetti & Fireworks Spritesheets | `jellyfizh` | [Confetti](https://opengameart.org/content/confetti-effect-spritesheet) / [Fireworks](https://opengameart.org/content/fireworks-effect-spritesheet) | CC0 1.0 |
| Pixel Art Banknote (`pixel-bill.svg`) | Finance Tracker contributors | [`pixel-bill.svg`](apps/web/public/effects/pixel-bill.svg) | CC0 1.0 / MIT |

</details>
