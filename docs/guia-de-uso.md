# Guia de Uso & Fluxo Mensal — Finance Tracker

Este guia descreve como o **Finance Tracker** funciona hoje na prática, separando o papel de cada tela, como informar valores finais pagos vs. valores previstos e como os saldos são calculados.

---

## 1. Mapa das 5 Telas do Aplicativo

| Tela | Rota | Para que serve |
| :--- | :--- | :--- |
| **Visão Geral** | `/` | Painel do mês (**PF**): mostra o Saldo Disponível, o consumo dos tetos por categoria, o card **Contas Fixas do Mês** (para quitar contas informando o valor final pago) e o extrato de lançamentos. |
| **Planejamento** | `/planejamento` | Orçamento mensal (**PF**): define a Renda Prevista, os tetos por categoria, o cadastro/edição das contas fixas recorrentes e exceções do mês (*"Pular conta neste mês"*). |
| **Dívidas** | `/dividas` | Controle de dívidas parceladas e livres (**PF**): projeção de 12 meses, botão **Quitar Parcela / Amortizar** (também com valor final real) e histórico de pagamentos. |
| **Empresa (PJ)** | `/empresa` | Fluxo de entradas e saídas da PJ e botão **Retirar para PF** (cria automaticamente uma saída na PJ e uma entrada vinculada na PF). |
| **Configurações** | `/configuracoes` | Gestão de membros da família, centros de custo, categorias (`PF` e `PJ`), importação/exportação `.xlsx` e backup/restauração JSON. |

> **Dica:** o botão global **+ Lançar** no topo fica disponível em todas as telas para registrar receitas ou despesas avulsas rapidamente.

---

## 2. Fluxo Recomendado do Mês (PF)

1. **No início do mês (`/planejamento`):**
   - Ajuste a **Renda Prevista** (salários/receitas fixas esperadas).
   - Revise os **Tetos (R$)** por categoria.
   - Confira as **Contas Fixas** cadastradas: desmarque o checkbox apenas das contas que **não existirão neste mês** (isso marca a conta como *pulada* no mês).
2. **Ao longo do mês (`/` — Visão Geral):**
   - Use **+ Lançar** para gastos e receitas variáveis do dia a dia (mercado, transporte, lazer, entradas extras).
   - No card **Contas Fixas do Mês**, clique em **Pagar** na conta correspondente assim que efetuar o pagamento.
3. **Parcelas de empréstimos e parcelamentos (`/dividas`):**
   - Clique em **Quitar Parcela** (ou **Amortizar**, para dívidas livres) ao realizar o pagamento da parcela do mês.

---

## 3. Valor Previsto vs. Valor Final Pago (Como funciona hoje)

Uma dúvida comum é onde ajustar o valor quando a conta chega com um valor diferente do planejado (ex.: energia elétrica prevista em R$ 300,00, mas a fatura fechou em R$ 342,50):

- **Botão `Pagar` em `/` (Visão Geral → Contas Fixas do Mês):**
  - Abre o modal **Quitar Conta Fixa** já preenchido com o valor previsto (`expectedAmount`).
  - Você altera o campo **`Valor Pago (R$)`** para o valor final daquele mês, escolhe a data, quem pagou e o meio de pagamento (`Pix`, `Cartão de Débito`, `Cartão de Crédito` ou `Dinheiro`).
  - Isso cria o lançamento real no extrato (`paidAmount`), marca a conta como **Pago** no mês e **preserva o valor previsto original** para os próximos meses.
- **Lápis (`✏️`) em `/planejamento`:**
  - Edita o cadastro base da conta fixa (`expectedAmount`, título, dia de vencimento).
  - Essa alteração é **recorrente**: muda a previsão padrão para todos os meses em aberto e futuros. Use apenas quando o valor padrão da conta mudar de vez (ex.: reajuste de aluguel ou internet).
- **Checkbox ao lado da conta em `/planejamento`:**
  - **Não** serve para selecionar contas para pagar nem para marcar como paga.
  - Ele alterna a exceção mensal *"Nada para este mês"* (`recurring_bill_skips`), removendo a conta das obrigações apenas do mês selecionado.
- **Dívidas em `/dividas`:**
  - Segue a mesma lógica: clicar em **Quitar Parcela** permite informar o valor efetivamente pago naquele mês sem alterar o valor padrão configurado no contrato.

---

## 4. Como os Saldos e Indicadores são Calculados

Os cálculos abaixo refletem exatamente a regra aplicada pelo backend (`apps/api/src/modules/budgets/budgets.service.ts`):

- **Caixa Real do Mês (`cashFlowBalance`):**
  $$\text{Receitas Lançadas} - \text{Despesas Lançadas}$$
- **Saldo Disponível (`balance` na Visão Geral PF, sem filtro de membro):**
  $$\max(\text{Renda Prevista},\ \text{Receitas Lançadas}) - \text{Despesas Lançadas} - \text{Contas Fixas Pendentes} - \text{Parcelas de Dívidas Pendentes}$$
  *(Quando um membro específico é selecionado no topo, o saldo exibido passa a ser apenas `Entradas - Saídas` daquele membro.)*
- **Fixas + Parcelas (`/planejamento`):** soma do valor previsto (`expectedAmount`) das contas fixas não puladas no mês + parcelas de dívidas projetadas no mês.
- **Reserva Planejada (`/planejamento`):** $\text{Renda Prevista} - \text{Soma dos Tetos por Categoria}$.
- **Margem para Gastos Variáveis (por categoria em `/planejamento`):**
  $$\text{Teto da Categoria} - (\text{Contas Fixas Ativas da Categoria} + \text{Parcelas Projetadas da Categoria})$$

---

## 5. Modo Simulação de Pagamentos (PF)

Para decidir quais contas pagar primeiro e simular quanto vai sobrar antes de efetuar os pagamentos:

1. **Ativar a simulação:**
   - Na **Visão Geral (`/`)**, clique no botão **`Simular`** (ao lado esquerdo de **`+ Lançar`** no topo) ou marque diretamente os checkboxes ao lado do botão **`Pagar`** no card **Contas Fixas do Mês**.
   - Em outras telas PF (como `/planejamento` ou `/dividas`), clicar em **`Simular`** abre um **Modal Amplo** com o painel de simulação no topo e a lista completa de contas do mês logo abaixo.
2. **Escolher a base de saldo e ajustar valores finais:**
   - Alterne a base entre **Projetado**, **Caixa Atual** ou **Tenho hoje** (campo livre para simular com o saldo exato disponível na conta).
   - Use **`Ajustar valor`** em qualquer conta pendente para simular o valor final fechado daquele mês **sem alterar o valor previsto recorrente** dos meses seguintes.
   - Os botões **`Cabe no saldo`** (seleciona automaticamente por ordem de vencimento) e **`Limpar`** ajudam a montar a leva de pagamentos rapidamente.
3. **Acompanhamento durante o scroll e quitação:**
   - Na Visão Geral, o painel completo sobrescreve os 4 KPIs do topo e, ao rolar pela lista, transforma-se automaticamente em uma **faixa ancorada** abaixo do cabeçalho mantendo a sobra visível.
   - Ao clicar em **`Pagar`** (individual), o valor final ajustado já vai preenchido no modal; ao clicar em **`Pagar selecionadas (X)`**, todas as contas marcadas são quitadas em lote com um único lançamento por conta no extrato.

---

## 6. Limitações Conhecidas Hoje

1. **Ajuste pré-pagamento em sessão:** o valor ajustado via **`Ajustar valor`** antes de pagar fica apenas na sessão atual do navegador (não é persistido no PostgreSQL antes da quitação) e é reiniciado ao trocar de mês.
2. **Escopo do simulador:** nesta primeira versão (MVP), a lista simulável contempla as **Contas Fixas do mês (`PF`)**; parcelas de dívidas continuam sendo quitadas individualmente em `/dividas`.
