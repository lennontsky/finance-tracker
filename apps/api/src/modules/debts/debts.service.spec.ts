import { describe, expect, it } from 'vitest';
import { buildAmortizationSchedule, enrichDebtRecord } from './debts.service.js';

describe('debts.service enrichment & schedule', () => {
  it('enriquece dívida parcelada com projeção e progresso corretos', () => {
    const raw = {
      id: 'd1111111-1111-4111-8111-111111111111',
      title: 'Financiamento Carro',
      creditor: 'Banco A',
      categoryId: 'c1111111-1111-4111-8111-111111111111',
      scope: 'personal' as const,
      type: 'installments' as const,
      installmentAmount: 100000, // R$ 1.000,00
      totalInstallments: 10,
      paidInstallments: 2,
      totalAmount: 1000000,
      paidAmount: 200000,
      interestRateMonthlyBps: 150,
      amortizationSystem: 'price' as const,
      startMonthYear: '2026-10',
      dueDay: 10,
      notes: null,
      isActive: true,
      createdAt: '2026-10-01T00:00:00.000Z',
    };

    const enriched = enrichDebtRecord(raw, '2026-12');
    expect(enriched.currentInstallmentInMonth).toBe(3);
    expect(enriched.isProjectedInMonth).toBe(true);
    expect(enriched.statusInMonth).toBe('pending');
    expect(enriched.remainingInstallments).toBe(8);
    expect(enriched.remainingBalance).toBe(800000);
    expect(enriched.progressPercentage).toBe(20);
  });

  it('enriquece dívida livre com saldo e amortização', () => {
    const raw = {
      id: 'd2222222-2222-4222-8222-222222222222',
      title: 'Empréstimo Familiar',
      creditor: 'Tio',
      categoryId: 'c1111111-1111-4111-8111-111111111111',
      scope: 'personal' as const,
      type: 'free' as const,
      installmentAmount: 0,
      totalInstallments: 1,
      paidInstallments: 0,
      totalAmount: 500000,
      paidAmount: 150000,
      interestRateMonthlyBps: null,
      amortizationSystem: 'none' as const,
      startMonthYear: '2026-10',
      dueDay: 15,
      notes: null,
      isActive: true,
      createdAt: '2026-10-01T00:00:00.000Z',
    };

    const enriched = enrichDebtRecord(raw, '2026-12');
    expect(enriched.amortizedAmount).toBe(150000);
    expect(enriched.remainingBalance).toBe(350000);
    expect(enriched.progressPercentage).toBe(30);
    expect(enriched.statusInMonth).toBe('pending');
  });

  it('gera curva de amortização de 12 meses com queda progressiva', () => {
    const debt = enrichDebtRecord(
      {
        id: 'd3333333-3333-4333-8333-333333333333',
        title: 'Notebook',
        creditor: 'Loja',
        categoryId: null,
        scope: 'personal',
        type: 'installments',
        installmentAmount: 50000,
        totalInstallments: 4,
        paidInstallments: 0,
        totalAmount: 200000,
        paidAmount: 0,
        interestRateMonthlyBps: null,
        amortizationSystem: 'none',
        startMonthYear: '2026-12',
        dueDay: 5,
        notes: null,
        isActive: true,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      '2026-12',
    );

    const schedule = buildAmortizationSchedule([debt], '2026-12', 6);
    expect(schedule).toHaveLength(6);
    expect(schedule[0]).toMatchObject({
      monthYear: '2026-12',
      installmentsTotal: 50000,
      remainingBalance: 150000,
      activeDebtsCount: 1,
    });
    expect(schedule[3]).toMatchObject({
      monthYear: '2027-03',
      installmentsTotal: 50000,
      remainingBalance: 0,
      activeDebtsCount: 1,
    });
    expect(schedule[4]).toMatchObject({
      monthYear: '2027-04',
      installmentsTotal: 0,
      remainingBalance: 0,
      activeDebtsCount: 0,
    });
  });
});
