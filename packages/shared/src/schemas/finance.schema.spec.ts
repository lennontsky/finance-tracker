import { describe, expect, it } from 'vitest';
import {
  createDebtSchema,
  createTransactionSchema,
  payDebtInstallmentSchema,
  restoreBackupSchema,
} from './finance.schema.js';
import { getInstallmentIndexForMonth, isNotFutureDateString, shiftMonthYear } from '../utils/date.js';

describe('@finance-tracker/shared schemas & date utils', () => {
  it('valida transação com valor em centavos positivo', () => {
    const ok = createTransactionSchema.safeParse({
      type: 'expense',
      amount: 4590,
      description: 'Padaria',
      categoryId: '11111111-1111-4111-8111-111111111111',
      paymentMethod: 'pix',
    });
    expect(ok.success).toBe(true);

    const invalid = createTransactionSchema.safeParse({
      type: 'expense',
      amount: 0,
      description: 'Zero',
      categoryId: '11111111-1111-4111-8111-111111111111',
    });
    expect(invalid.success).toBe(false);
  });

  it('rejeita data futura no pagamento de parcela', () => {
    const futureDate = '2099-12-31';
    const parsed = payDebtInstallmentSchema.safeParse({
      paidAt: futureDate,
      paymentMethod: 'pix',
    });
    expect(parsed.success).toBe(false);
    expect(isNotFutureDateString('2025-01-10', new Date('2026-12-02T12:00:00Z'))).toBe(true);
    expect(isNotFutureDateString('2027-01-01', new Date('2026-12-02T12:00:00Z'))).toBe(false);
  });

  it('aceita campos preparatórios de juros na criação de dívida', () => {
    const parsed = createDebtSchema.safeParse({
      title: 'Financiamento',
      creditor: 'Banco X',
      categoryId: '11111111-1111-4111-8111-111111111111',
      installmentAmount: 150000,
      totalInstallments: 24,
      interestRateMonthlyBps: 149,
      amortizationSystem: 'price',
      startMonthYear: '2026-12',
      dueDay: 10,
    });
    expect(parsed.success).toBe(true);
  });

  it('calcula shiftMonthYear e índice de parcela corretamente', () => {
    expect(shiftMonthYear('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthYear('2026-01', -1)).toBe('2025-12');
    expect(getInstallmentIndexForMonth('2026-10', '2026-12')).toBe(3);
  });

  it('valida estrutura completa de backup JSON incluindo recurringBillSkips', () => {
    const parsed = restoreBackupSchema.safeParse({
      mode: 'replace',
      backup: {
        version: 1,
        exportedAt: '2026-12-02T12:00:00.000Z',
        data: {
          members: [],
          costCenters: [],
          categories: [],
          budgets: [],
          recurringBills: [],
          recurringBillSkips: [],
          debts: [],
          transactions: [],
        },
      },
    });
    expect(parsed.success).toBe(true);
  });
});
