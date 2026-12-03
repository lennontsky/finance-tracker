import type { FinanceSummary, RecurringBill } from '@finance-tracker/shared';

export type SimulationBalanceMode = 'projected' | 'cash' | 'custom';

export type SimulationMetrics = {
  pendingBills: RecurringBill[];
  selectedBills: RecurringBill[];
  unselectedBills: RecurringBill[];
  pendingSumCents: number;
  selectedSumCents: number;
  remainingSumCents: number;
  projectedBaseCents: number;
  cashBaseCents: number;
  activeBaseCents: number;
  leftoverCents: number;
  simulatedExpensesCents: number;
  commitmentPct: number;
};

type ComputeSimulationMetricsInput = {
  bills: RecurringBill[];
  summary?: FinanceSummary;
  selectedIds: string[];
  adjustedAmounts: Record<string, number>;
  balanceMode: SimulationBalanceMode;
  customBaseCents: number;
};

/**
 * Retorna true quando a conta fixa está elegível para pagamento no mês.
 */
export function isBillPending(bill: RecurringBill): boolean {
  return bill.status !== 'paid' && !bill.skippedThisMonth;
}

/**
 * Retorna o valor efetivo da conta na simulação (ajuste temporário ou previsto padrão).
 */
export function getEffectiveBillAmount(
  bill: RecurringBill,
  adjustedAmounts: Record<string, number>,
): number {
  return adjustedAmounts[bill.id] ?? bill.expectedAmount;
}

/**
 * Calcula métricas consolidadas da simulação de pagamentos em centavos inteiros.
 */
export function computeSimulationMetrics({
  bills,
  summary,
  selectedIds,
  adjustedAmounts,
  balanceMode,
  customBaseCents,
}: ComputeSimulationMetricsInput): SimulationMetrics {
  const totalIncome = summary?.totalIncome ?? 0;
  const plannedIncome = summary?.plannedIncome ?? 0;
  const totalExpenses = summary?.totalExpenses ?? 0;
  const cashBaseCents = summary?.cashFlowBalance ?? totalIncome - totalExpenses;

  const projectedBaseCents = summary?.memberId
    ? cashBaseCents
    : Math.max(plannedIncome, totalIncome) - totalExpenses;

  const activeBaseCents =
    balanceMode === 'projected'
      ? projectedBaseCents
      : balanceMode === 'cash'
        ? cashBaseCents
        : customBaseCents;

  const pendingBills = bills.filter(isBillPending);
  const selectedSet = new Set(selectedIds);
  const selectedBills = pendingBills.filter((bill) => selectedSet.has(bill.id));
  const unselectedBills = pendingBills.filter((bill) => !selectedSet.has(bill.id));

  const sumBills = (list: RecurringBill[]) =>
    list.reduce((sum, bill) => sum + getEffectiveBillAmount(bill, adjustedAmounts), 0);

  const pendingSumCents = sumBills(pendingBills);
  const selectedSumCents = sumBills(selectedBills);
  const remainingSumCents = sumBills(unselectedBills);
  const leftoverCents = activeBaseCents - selectedSumCents;
  const simulatedExpensesCents = totalExpenses + selectedSumCents;

  const commitmentPct =
    activeBaseCents > 0
      ? Math.round((selectedSumCents / activeBaseCents) * 100)
      : selectedSumCents > 0
        ? 100
        : 0;

  return {
    pendingBills,
    selectedBills,
    unselectedBills,
    pendingSumCents,
    selectedSumCents,
    remainingSumCents,
    projectedBaseCents,
    cashBaseCents,
    activeBaseCents,
    leftoverCents,
    simulatedExpensesCents,
    commitmentPct,
  };
}

/**
 * Seleciona contas pendentes em ordem de vencimento (e menor valor em empate)
 * enquanto couberem dentro da base informada.
 */
export function pickBillIdsThatFit(
  pendingBills: RecurringBill[],
  adjustedAmounts: Record<string, number>,
  baseCents: number,
): string[] {
  if (baseCents <= 0) return [];

  const ordered = [...pendingBills].sort((a, b) => {
    if (a.dueDay !== b.dueDay) return a.dueDay - b.dueDay;
    return (
      getEffectiveBillAmount(a, adjustedAmounts) - getEffectiveBillAmount(b, adjustedAmounts)
    );
  });

  const chosen: string[] = [];
  let accumulated = 0;

  for (const bill of ordered) {
    const amount = getEffectiveBillAmount(bill, adjustedAmounts);
    if (accumulated + amount <= baseCents) {
      accumulated += amount;
      chosen.push(bill.id);
    }
  }

  return chosen;
}
