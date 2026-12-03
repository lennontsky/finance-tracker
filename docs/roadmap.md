# Roadmap de Evolução — Finance Tracker

Este roadmap organiza a evolução do `finance-tracker` em ondas priorizadas pelo impacto direto na vida financeira da família.

---

## Onda 1 — Fundação Limpa & Paridade Completa (Entregue ✅)

- Monorepo independente (`shared`, `api`, `web`) conectado ao `home-infra` (PostgreSQL 17) e acessível como PWA próprio na porta `4343`.
- Eliminação dos débitos técnicos legados: zero fallback em `localStorage`, mês atual dinâmico, CRUD completo na UI (transações, categorias, contas fixas e dívidas), índices e `jsonb` nativos no PostgreSQL, backup JSON das 8 tabelas.
- Membros e Centros de Custo próprios com filtro rápido no topo da aplicação.
- Exportação e importação `.xlsx` multi-abas e endpoint `/api/integrations/calendar/bills` preparado para a Onda 4.

---

## Onda 2 — Contas, Cartões de Crédito & Realidade de Caixa (Prioridade 1 🚀)

**Objetivo:** sair da visão de fluxo mensal isolado e refletir o dinheiro real disponível em cada conta e fatura.

1. **Contas & Carteiras (`accounts`):**
   - Cadastro de contas (Corrente PF, Conta PJ, Carteira, VR/VA, Caixinha/Reserva) com saldo inicial e **saldo acumulado contínuo** entre meses.
   - Transferências entre contas sem distorcer relatórios de despesa/receita.
2. **Cartões de Crédito & Faturas (`credit_cards`, `card_statements`):**
   - Cadastro de cartões com titular, limite, dia de fechamento e dia de vencimento.
   - Compras no crédito (à vista ou parceladas em `Nx`) alocadas automaticamente na **fatura do mês correto** conforme o fechamento.
   - Pagamento da fatura debitando da conta bancária escolhida sem dupla contagem nos gastos por categoria.

---

## Onda 3 — Inteligência de Dívidas & Motor de "Quanto Poupar" (Prioridade 2 📊)

**Objetivo:** responder com matemática financeira onde cada real extra gera maior retorno ou tranquilidade.

1. **Motor de "Quanto Poupar":**
   - **Reserva de Emergência Dinâmica:** calcula o custo mensal essencial (contas fixas + categorias marcadas como essenciais) e acompanha quantos meses de cobertura a família possui vs. a meta (ex.: 6 meses).
   - **Metas com Prazo (`savings_goals`):** dado valor-alvo, prazo e rendimento estimado (% do CDI), calcula automaticamente o **aporte mensal sugerido** e quanto sobra livre no orçamento.
   - **Taxa de Poupança (*Savings Rate*):** evolução mensal e média móvel de quanto da renda líquida foi efetivamente poupado.
2. **Estratégias de Quitação de Dívidas (Avalanche vs. Bola de Neve):**
   - Uso dos juros mensais (`interest_rate_monthly_bps`) e sistema (`PRICE` / `SAC` / `compound`) para decompor parcelas em **principal vs. juros**.
   - Comparador interativo **Avalanche** (maior taxa de juros primeiro — menor custo total) vs. **Bola de Neve** (menor saldo devedor primeiro — alívio rápido de fluxo), mostrando economia total de juros e data projetada de quitação.
3. **Comparador "Amortizar Dívida vs. Investir no CDI / Caixinha":**
   - Compara o CET efetivo da dívida com o rendimento líquido estimado da aplicação (Selic/CDI descontando alíquota regressiva de IR), recomendando matematicamente onde alocar um aporte extraordinário.

---

## Onda 4 — Finanças PJ Avançadas & Integração com Health Tracker (Prioridade 3 🏢)

**Objetivo:** dar maturidade contábil/previsível ao caixa PJ e conectar os vencimentos de volta ao calendário da família.

1. **PJ Especializado:**
   - Saldo acumulado contínuo da empresa (não apenas fluxo mensal).
   - Provisão automática de impostos sobre faturamento (% configurável / DAS Simples Nacional) e reserva de pró-labore.
   - Contas fixas e metas orçamentárias dedicadas ao escopo `business`.
2. **Integração HTTP com o Calendário do Health Tracker:**
   - Health Tracker passa a consumir `GET /api/integrations/calendar/bills` do `finance-tracker` (e opcionalmente acionar `POST /api/recurring-bills/:id/pay` pela agenda).
3. **Limpeza Segura do Módulo Legado no Health Tracker:**
   - Após validação em uso real, remoção da página `/financeiro`, rotas `/api/finance/*` e drop das 6 tabelas `finance_*` no `health-tracker`.
