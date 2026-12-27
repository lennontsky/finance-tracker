# Documentação — Finance Tracker

## 1. Visão Geral e Premissas

- **100% Local e Privado:** executa em rede privada doméstica / Tailscale sem autenticação por senha (controle doméstico colaborativo entre os membros da família), isolado na rede Docker `homelab_net`, com allowlist `CORS_ORIGIN` e suporte opcional a `INTERNAL_API_KEY` nas rotas de integração interna (`/api/integrations/*`).
- **Valores em Centavos:** todos os valores monetários são armazenados e trafegados como inteiros em centavos (`integer`), evitando erros de ponto flutuante.
- **Fonte Única de Verdade:** PostgreSQL 17 + API REST (sem fallbacks em `localStorage` para dados financeiros; `localStorage` guarda apenas tema Claro/Escuro e filtro visual de membro ativo).
- **Mês Dinâmico:** todas as telas iniciam automaticamente no mês corrente (`YYYY-MM`).

---

## 2. Schema PostgreSQL 17 (8 Tabelas)

| Tabela | Finalidade |
| :--- | :--- |
| `members` | Membros da família (ex.: Member A, Member B) para atribuição e filtro de visão |
| `cost_centers` | Centros de custo opcionais (`household`, `member`, `dependent`, `pet`, `project`) |
| `categories` | Categorias de receita/despesa separadas por `scope` (`personal` \| `business`) |
| `transactions` | Lançamentos de entradas e saídas com `linked_transaction_id` para transferências PJ ↔ PF |
| `recurring_bills` | Contas fixas mensais (PF e PJ) com dia de vencimento |
| `recurring_bill_skips` | Exceções mensais ("Nada para esse mês") com `UNIQUE(recurring_bill_id, month_year)` |
| `debts` | Dívidas parceladas (`installments`) ou livres (`free`) com campos preparatórios de juros (`interest_rate_monthly_bps`, `amortization_system`) |
| `budgets` | Planejamento mensal (`total_income_target`, `category_caps` em `jsonb`) com `UNIQUE(month_year, scope)` |

---

## 3. Rotas da API (`/docs` Swagger UI)

| Domínio | Rotas |
| :--- | :--- |
| Saúde | `GET /api/health` |
| Membros & Centros | `GET/POST/PATCH/DELETE /api/members`, `GET/POST/PATCH/DELETE /api/cost-centers` |
| Categorias | `GET/POST/PATCH/DELETE /api/categories` (`?scope=&type=`) |
| Transações | `GET/POST/PATCH/DELETE /api/transactions` (`?monthYear=&scope=&memberId=&costCenterId=&categoryId=`) |
| Retirada PJ → PF | `POST /api/business/withdrawals` |
| Contas Fixas | `GET/POST/PATCH/DELETE /api/recurring-bills`, `POST /:id/pay`, `POST /:id/toggle-skip` |
| Dívidas | `GET/POST/PATCH/DELETE /api/debts`, `GET /api/debts/schedule`, `POST /:id/pay`, `PATCH /:id/payments/:transactionId` |
| Orçamento & Resumo | `GET/PUT /api/budgets/:monthYear`, `GET /api/summary/:monthYear` |
| Planilha `.xlsx` | `GET /api/spreadsheet/export`, `POST /api/spreadsheet/import` |
| Backup JSON | `GET /api/backup`, `POST /api/backup/restore` (perímetro privado `homelab_net` / Tailscale) |
| Integrações | `GET /api/integrations/calendar/bills` (rede interna `homelab_net`, suporta `INTERNAL_API_KEY` opcional) |
