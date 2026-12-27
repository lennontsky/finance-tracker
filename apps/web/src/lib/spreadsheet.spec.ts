import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import {
  buildSpreadsheetWorkbook,
  parseSpreadsheetWorkbookBuffer,
} from './spreadsheet';

describe('spreadsheet roundtrip (.xlsx)', () => {
  it('exporta e reimporta abas mensais com orçamento, dívidas e transações', () => {
    const wb = buildSpreadsheetWorkbook({
      sheets: [
        {
          monthYear: '2026-12',
          budget: {
            totalIncomeTarget: 1000000,
            categoryBudgets: [
              { categoryName: 'Moradia', plannedAmount: 300000, actualAmount: 280000 },
            ],
          },
          debts: [
            {
              title: 'Financiamento',
              creditor: 'Banco X',
              categoryName: 'Moradia',
              installmentAmount: 150000,
              currentInstallment: 2,
              totalInstallments: 12,
              dueDay: 10,
              status: 'paid',
            },
          ],
          rows: [
            {
              date: '2026-12-02',
              type: 'expense',
              categoryName: 'Alimentação',
              description: 'Mercado',
              amount: 25050,
              paymentMethod: 'pix',
              memberName: 'Member A',
            },
          ],
        },
      ],
    });

    const ab = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const parsed = parseSpreadsheetWorkbookBuffer(ab, '2026-12', 'personal');

    expect(parsed.sheets).toHaveLength(1);
    const sheet = parsed.sheets[0];
    expect(sheet.monthYear).toBe('2026-12');
    expect(sheet.budget?.totalIncomeTarget).toBe(1000000);
    expect(sheet.budget?.categoryBudgets?.[0]).toMatchObject({
      categoryName: 'Moradia',
      plannedAmount: 300000,
    });
    expect(sheet.debts?.[0]).toMatchObject({
      title: 'Financiamento',
      currentInstallment: 2,
      totalInstallments: 12,
      status: 'paid',
    });
    expect(sheet.rows[0]).toMatchObject({
      date: '2026-12-02',
      type: 'expense',
      categoryName: 'Alimentação',
      description: 'Mercado',
      amount: 25050,
      paymentMethod: 'pix',
      memberName: 'Member A',
    });
  });
});
