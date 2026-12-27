import type { FinanceSummary, RecurringBill } from '@finance-tracker/shared';
import { describe, expect, it } from 'vitest';
import { computeSimulationMetrics, pickBillIdsThatFit } from './payment-simulator';

function makeBill(overrides: Partial<RecurringBill>): RecurringBill {
  return {
    id: 'bill-default',
    title: 'Conta Padrão',
    categoryId: '11111111-1111-4111-8111-111111111111',
    scope: 'personal',
    expectedAmount: 10000,
    dueDay: 10,
    isActive: true,
    status: 'pending',
    skippedThisMonth: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeSummary(overrides: Partial<FinanceSummary> = {}): FinanceSummary {
  return {
    monthYear: '2026-12',
    scope: 'personal',
    memberId: null,
    totalIncome: 500000,
    totalExpenses: 100000,
    totalWithdrawals: 0,
    cashFlowBalance: 400000,
    balance: 100000,
    plannedIncome: 900000,
    totalBudgetCaps: 700000,
    plannedSavings: 200000,
    budgetCaps: {},
    categoryExpenses: {},
    pendingBillsCount: 3,
    pendingBillsAmount: 300000,
    pendingDebtsAmount: 0,
    ...overrides,
  };
}

describe('payment-simulator', () => {
  const bills = [
    makeBill({ id: 'b1', title: 'Aluguel', expectedAmount: 350000, dueDay: 7 }),
    makeBill({ id: 'b2', title: 'Luz', expectedAmount: 20000, dueDay: 14 }),
    makeBill({ id: 'b3', title: 'Internet', expectedAmount: 30000, dueDay: 21 }),
    makeBill({ id: 'b-paid', title: 'Água', expectedAmount: 9000, dueDay: 3, status: 'paid' }),
    makeBill({
      id: 'b-skip',
      title: 'Academia',
      expectedAmount: 15000,
      dueDay: 15,
      skippedThisMonth: true,
    }),
  ];

  it('calcula métricas no modo projected ignorando contas pagas e puladas', () => {
    const metrics = computeSimulationMetrics({
      bills,
      summary: makeSummary(),
      selectedIds: ['b1', 'b2', 'b-paid', 'b-skip'],
      adjustedAmounts: { b2: 24500 },
      balanceMode: 'projected',
      customBaseCents: 0,
    });

    // projectedBase = max(900000, 500000) - 100000 = 800000
    expect(metrics.projectedBaseCents).toBe(800000);
    expect(metrics.cashBaseCents).toBe(400000);
    expect(metrics.activeBaseCents).toBe(800000);
    expect(metrics.pendingBills.map((b) => b.id)).toEqual(['b1', 'b2', 'b3']);
    expect(metrics.selectedBills.map((b) => b.id)).toEqual(['b1', 'b2']);
    expect(metrics.selectedSumCents).toBe(374500);
    expect(metrics.remainingSumCents).toBe(30000);
    expect(metrics.leftoverCents).toBe(425500);
    expect(metrics.simulatedExpensesCents).toBe(474500);
    expect(metrics.commitmentPct).toBe(47);
  });

  it('calcula déficit no modo cash e respeita filtro por membro', () => {
    const metrics = computeSimulationMetrics({
      bills,
      summary: makeSummary({ memberId: 'm1', cashFlowBalance: 250000 }),
      selectedIds: ['b1'],
      adjustedAmounts: {},
      balanceMode: 'projected',
      customBaseCents: 0,
    });

    // Com memberId ativo, projectedBase usa cashFlowBalance
    expect(metrics.projectedBaseCents).toBe(250000);
    expect(metrics.leftoverCents).toBe(-100000);
    expect(metrics.commitmentPct).toBe(140);
  });

  it('usa customBaseCents quando balanceMode é custom', () => {
    const metrics = computeSimulationMetrics({
      bills,
      summary: makeSummary(),
      selectedIds: ['b2', 'b3'],
      adjustedAmounts: {},
      balanceMode: 'custom',
      customBaseCents: 100000,
    });

    expect(metrics.activeBaseCents).toBe(100000);
    expect(metrics.selectedSumCents).toBe(50000);
    expect(metrics.leftoverCents).toBe(50000);
    expect(metrics.commitmentPct).toBe(50);
  });

  it('pickBillIdsThatFit seleciona contas por vencimento que cabem na base', () => {
    const pending = [
      makeBill({ id: 'late-small', dueDay: 25, expectedAmount: 10000 }),
      makeBill({ id: 'early-big', dueDay: 5, expectedAmount: 30000 }),
      makeBill({ id: 'mid-medium', dueDay: 10, expectedAmount: 20000 }),
    ];

    // Base = 45000 -> pega dueDay 5 (30000) + sobra 15000 -> pula 10 (20000) -> pega 25 (10000)
    expect(pickBillIdsThatFit(pending, {}, 45000)).toEqual(['early-big', 'late-small']);
    expect(pickBillIdsThatFit(pending, {}, 0)).toEqual([]);
  });
});
