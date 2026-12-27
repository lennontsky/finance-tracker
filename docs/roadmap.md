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

---

## Backlog / TODOs — Identidade "Universo Self-Hosted" & Vitrine Open Source 🎬💥

Aplicar a identidade visual e editorial compartilhada com os demais projetos do ecossistema (`health-tracker`, `finance-tracker`, `homolab_bot` e `tabs-finder`): **engenharia séria por baixo do capô** (local-first, zero telemetria, testes, CI/CD e container hardening) + **humor estilo Machete / Michael Bay e detalhes em pixel art na superfície**.

### 1. Ética & Assets Open Source (Obrigatório)
- [ ] Garantir uso **exclusivo** de assets com licenças livres verificáveis (**CC0 / Public Domain**, **CC-BY 3.0/4.0** ou **MIT**), salvos localmente no repositório (sem hotlink/CDN externa).
- [ ] Baixar e armazenar localmente `Pixel Explosion (12 Frames)` por **Joshua "JRob774" Robertson (`JROB774`)** — https://opengameart.org/content/pixel-explosion-12-frames (Licença **CC-BY 3.0**).
- [ ] Selecionar partículas/sparkles pixel art complementares do **[Kenney.nl](https://kenney.nl/assets)** (**CC0 1.0 Public Domain**) ou **OpenGameArt** (**CC0 / CC-BY**).
- [ ] Incluir seção de **Créditos & Assets Open Source** (autor, link da fonte e licença) tanto no `README` quanto na tela de Configurações (`/configuracoes`).

### 2. Easter Egg "🎬 Efeitos Cinematográficos" (`apps/web`)
- [ ] Adicionar configuração **desativada por padrão (`enabled: false`)** em `/configuracoes`, persistida apenas em `localStorage` (sem poluir o PostgreSQL).
- [ ] Implementar toggle principal + sub-toggles opcionais:
  - [ ] Brilho pixel art no cursor ✨ (ativo apenas em desktop com `pointer: fine`).
  - [ ] *Screen shake* curto.
  - [ ] Som de explosão retrô (sintetizado via Web Audio API nativa ou áudio CC0 local).
- [ ] Incluir botão **"Testar Explosão 💥"** nas Configurações.
- [ ] Respeitar `prefers-reduced-motion: reduce`.
- [ ] Renderizar o spritesheet de 12 frames com CSS puro (`image-rendering: pixelated`, `pointer-events: none`, `steps(12)`).
- [ ] Fazer discovery e conectar os gatilhos naturais do `finance-tracker`:
  - [ ] Quitar conta fixa individual ou pagamento em lote no simulador.
  - [ ] Quitar parcela / amortizar dívida.
  - [ ] Bater meta de orçamento / economia.
  - [ ] Importar planilha `.xlsx`.

### 3. Padrão de README & Roteiro de GIFs (Coerente entre os 4 Repos)
- [ ] Estruturar versão em **PT-BR** bem-humorada e autêntica com link para a versão **EN** (`README.en.md` ou similar) no topo.
- [ ] Criar **Hero divertido** + gravar GIF/MP4 curto (5–8s, **sempre com dados fictícios/seed** e hospedado via GitHub `user-attachments` para não inflar o `.git`).
- [ ] Adicionar seção **"Por que isso existe?"** (storytelling curto sobre o problema resolvido).
- [ ] Montar **Tour visual com legendas bem-humoradas** (ex.: *"Boleto pago. Sem sobreviventes. 💥"*).
- [ ] Manter seção **"Por baixo do capô"** com diagrama Mermaid da arquitetura, stack, scripts, testes e setup local.
- [ ] Incluir seção **🎨 Créditos & Assets Open Source** (autor, fonte e licença).
- [ ] Incluir seção **🌌 Outros projetos do ecossistema** com links cruzados para `health-tracker`, `finance-tracker`, `homolab_bot` e `tabs-finder`.
