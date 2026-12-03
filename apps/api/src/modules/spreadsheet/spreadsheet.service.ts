import crypto from 'node:crypto';
import { and, asc, eq, gte, sql } from 'drizzle-orm';
import {
  getCurrentMonthYear,
  getInstallmentIndexForMonth,
  shiftMonthYear,
  type ExportSpreadsheetResponse,
  type FinanceScope,
  type ImportSpreadsheetInput,
  type ImportSpreadsheetResult,
  type SpreadsheetDebtRow,
  type SpreadsheetRow,
  type SpreadsheetSheet,
} from '@finance-tracker/shared';
import { db } from '../../db/client.js';
import { categories, debts, members, transactions } from '../../db/schema.js';
import { getBudget, saveBudget } from '../budgets/budgets.service.js';
import { listCategories } from '../categories/categories.service.js';
import { listMembers } from '../members/members.service.js';
import { listTransactions } from '../transactions/transactions.service.js';

export async function exportSpreadsheet(
  defaultMonthYear: string = getCurrentMonthYear(),
  scope: FinanceScope = 'personal',
): Promise<ExportSpreadsheetResponse> {
  const [cats, txs, allDebts, allMembers] = await Promise.all([
    listCategories(undefined, scope),
    listTransactions({ scope }),
    db.query.debts.findMany({
      where: and(eq(debts.scope, scope), eq(debts.isActive, true)),
      orderBy: [asc(debts.dueDay), asc(debts.createdAt)],
    }),
    listMembers(true),
  ]);

  const categoryMap = new Map(cats.map((c) => [c.id, c]));
  const memberMap = new Map(allMembers.map((m) => [m.id, m.name]));
  const expenseCategories = cats.filter((c) => c.type === 'expense');

  const sheetsMap = new Map<string, SpreadsheetRow[]>();
  const paidDebtTxByMonth = new Map<string, Set<string>>();

  if (/^\d{4}-\d{2}$/.test(defaultMonthYear)) {
    sheetsMap.set(defaultMonthYear, []);
  }

  for (const tx of txs) {
    const monthYear = tx.transactionDate.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthYear)) continue;

    if (!sheetsMap.has(monthYear)) {
      sheetsMap.set(monthYear, []);
    }

    if (tx.debtId && tx.type === 'expense') {
      if (!paidDebtTxByMonth.has(monthYear)) {
        paidDebtTxByMonth.set(monthYear, new Set());
      }
      paidDebtTxByMonth.get(monthYear)!.add(tx.debtId);
    }

    const catName = (tx.categoryId && categoryMap.get(tx.categoryId)?.name) || 'Outros';
    const memberName = tx.memberId ? memberMap.get(tx.memberId) : undefined;

    sheetsMap.get(monthYear)!.push({
      date: tx.transactionDate.slice(0, 10),
      type: tx.type === 'income' ? 'income' : 'expense',
      categoryName: catName,
      description: tx.description,
      amount: tx.amount,
      paymentMethod: tx.paymentMethod,
      memberName,
    });
  }

  const sortedEntries = Array.from(sheetsMap.entries()).sort(([a], [b]) => a.localeCompare(b));
  const sheets: SpreadsheetSheet[] = [];

  for (const [monthYear, rows] of sortedEntries) {
    const budget = await getBudget(monthYear, scope);
    const actualByCatName = new Map<string, number>();

    for (const r of rows) {
      if (r.type === 'expense') {
        const key = r.categoryName.trim().toLowerCase();
        actualByCatName.set(key, (actualByCatName.get(key) || 0) + r.amount);
      }
    }

    const categoryBudgets = expenseCategories.map((cat) => ({
      categoryName: cat.name,
      plannedAmount: budget.categoryCaps[cat.id] || 0,
      actualAmount: actualByCatName.get(cat.name.trim().toLowerCase()) || 0,
    }));

    const paidDebtsInSheet = paidDebtTxByMonth.get(monthYear) || new Set<string>();
    const sheetDebts: SpreadsheetDebtRow[] = [];

    for (const debt of allDebts) {
      if (debt.type === 'free') continue;
      const idx = getInstallmentIndexForMonth(debt.startMonthYear, monthYear);
      if (idx >= 1 && idx <= debt.totalInstallments) {
        const catName = (debt.categoryId && categoryMap.get(debt.categoryId)?.name) || 'Outros';
        const isPaid = paidDebtsInSheet.has(debt.id) || idx <= (debt.paidInstallments || 0);
        sheetDebts.push({
          title: debt.title,
          creditor: debt.creditor,
          categoryName: catName,
          installmentAmount: debt.installmentAmount,
          currentInstallment: idx,
          totalInstallments: debt.totalInstallments,
          dueDay: debt.dueDay || 10,
          status: isPaid ? 'paid' : 'pending',
        });
      }
    }

    sheets.push({
      monthYear,
      budget: {
        totalIncomeTarget: budget.totalIncomeTarget || 0,
        categoryBudgets,
      },
      ...(sheetDebts.length > 0 ? { debts: sheetDebts } : {}),
      rows: rows.sort((a, b) => a.date.localeCompare(b.date)),
    });
  }

  return { sheets };
}

export async function importSpreadsheet(
  input: ImportSpreadsheetInput,
): Promise<ImportSpreadsheetResult> {
  const scope: FinanceScope = input.scope ?? 'personal';
  const [existingCategories, existingMembers] = await Promise.all([
    listCategories(undefined, scope),
    listMembers(true),
  ]);
  const now = new Date().toISOString();

  const categoriesPool = [...existingCategories];
  const memberByName = new Map(
    existingMembers.map((m) => [m.name.trim().toLowerCase(), m.id]),
  );

  let createdCategories = 0;
  let totalTransactions = 0;
  let updatedBudgets = 0;
  let updatedDebts = 0;

  async function resolveOrCreateCategory(rawName: string, type: 'expense' | 'income') {
    const normalized = rawName.trim().toLowerCase();
    let matched =
      categoriesPool.find(
        (c) => c.name.trim().toLowerCase() === normalized && c.type === type,
      ) || categoriesPool.find((c) => c.name.trim().toLowerCase() === normalized);

    if (!matched) {
      const newCat = {
        id: crypto.randomUUID(),
        name: rawName.trim(),
        color: type === 'income' ? 'emerald' : 'indigo',
        icon: type === 'income' ? 'TrendingUp' : 'Tag',
        type,
        scope,
        isDefault: false,
        createdAt: now,
      };
      await db.insert(categories).values(newCat);
      categoriesPool.push(newCat);
      matched = newCat;
      createdCategories++;
    }

    return matched;
  }

  async function resolveOrCreateMember(rawName?: string): Promise<string | null> {
    if (!rawName || !rawName.trim()) return null;
    const normalized = rawName.trim().toLowerCase();
    const existingId = memberByName.get(normalized);
    if (existingId) return existingId;

    const id = crypto.randomUUID();
    await db.insert(members).values({
      id,
      name: rawName.trim(),
      avatarColor: 'sky',
      isActive: true,
      createdAt: now,
    });
    memberByName.set(normalized, id);
    return id;
  }

  const hasAnyDebtsSection = input.sheets.some((s) => s.debts !== undefined);
  if (hasAnyDebtsSection) {
    await db.delete(debts).where(eq(debts.scope, scope));

    const consolidatedDebts = new Map<
      string,
      {
        title: string;
        creditor: string;
        categoryName: string;
        installmentAmount: number;
        totalInstallments: number;
        paidInstallments: number;
        startMonthYear: string;
        dueDay: number;
      }
    >();

    for (const sheet of input.sheets) {
      if (!sheet.debts) continue;
      for (const debtRow of sheet.debts) {
        const title = debtRow.title.trim();
        const creditor = debtRow.creditor.trim();
        if (!title || !creditor) continue;

        const key = `${title.toLowerCase()}::${creditor.toLowerCase()}`;
        const currentInstallment = Math.max(1, debtRow.currentInstallment || 1);
        const totalInstallments = Math.max(
          currentInstallment,
          debtRow.totalInstallments || 1,
        );
        const inferredStart = shiftMonthYear(sheet.monthYear, -(currentInstallment - 1));
        const inferredPaid =
          debtRow.status === 'paid'
            ? currentInstallment
            : Math.max(0, currentInstallment - 1);

        const prev = consolidatedDebts.get(key);
        if (!prev) {
          consolidatedDebts.set(key, {
            title,
            creditor,
            categoryName: debtRow.categoryName || 'Outros',
            installmentAmount: debtRow.installmentAmount,
            totalInstallments,
            paidInstallments: inferredPaid,
            startMonthYear: inferredStart,
            dueDay: debtRow.dueDay || 10,
          });
        } else {
          prev.installmentAmount = debtRow.installmentAmount;
          prev.totalInstallments = Math.max(prev.totalInstallments, totalInstallments);
          prev.paidInstallments = Math.min(
            prev.totalInstallments,
            Math.max(prev.paidInstallments, inferredPaid),
          );
          if (inferredStart < prev.startMonthYear) {
            prev.startMonthYear = inferredStart;
          }
          prev.dueDay = debtRow.dueDay || prev.dueDay;
          prev.categoryName = debtRow.categoryName || prev.categoryName;
        }
      }
    }

    for (const item of consolidatedDebts.values()) {
      const cat = await resolveOrCreateCategory(item.categoryName, 'expense');
      await db.insert(debts).values({
        id: crypto.randomUUID(),
        title: item.title,
        creditor: item.creditor,
        categoryId: cat.id,
        scope,
        type: 'installments',
        installmentAmount: item.installmentAmount,
        totalInstallments: item.totalInstallments,
        paidInstallments: item.paidInstallments,
        totalAmount: item.installmentAmount * item.totalInstallments,
        paidAmount: item.installmentAmount * item.paidInstallments,
        interestRateMonthlyBps: null,
        amortizationSystem: 'none',
        startMonthYear: item.startMonthYear,
        dueDay: item.dueDay,
        isActive: true,
        createdAt: now,
      });
      updatedDebts++;
    }
  }

  for (const sheet of input.sheets) {
    const startOfMonth = `${sheet.monthYear}-01T00:00:00.000Z`;
    const nextMonth = shiftMonthYear(sheet.monthYear, 1);
    const endOfMonth = `${nextMonth}-01T00:00:00.000Z`;

    if (sheet.budget) {
      const categoryCaps: Record<string, number> = {};
      for (const item of sheet.budget.categoryBudgets ?? []) {
        if (!item.categoryName.trim()) continue;
        const cat = await resolveOrCreateCategory(item.categoryName, 'expense');
        categoryCaps[cat.id] = Math.max(0, Math.round(item.plannedAmount));
      }

      await saveBudget(
        sheet.monthYear,
        {
          totalIncomeTarget: Math.max(0, Math.round(sheet.budget.totalIncomeTarget || 0)),
          categoryCaps,
        },
        scope,
      );
      updatedBudgets++;
    }

    await db
      .delete(transactions)
      .where(
        and(
          eq(transactions.scope, scope),
          gte(transactions.transactionDate, startOfMonth),
          sql`${transactions.transactionDate} < ${endOfMonth}`,
        ),
      );

    for (const row of sheet.rows) {
      const rowType = row.type ?? 'expense';
      const matchedCategory = await resolveOrCreateCategory(row.categoryName, rowType);
      const memberId = await resolveOrCreateMember(row.memberName);
      const safeDate = row.date.startsWith(sheet.monthYear)
        ? row.date
        : `${sheet.monthYear}-${row.date.slice(8, 10) || '01'}`;

      await db.insert(transactions).values({
        id: crypto.randomUUID(),
        type: rowType,
        scope,
        amount: row.amount,
        description: row.description.trim(),
        categoryId: matchedCategory.id,
        paymentMethod: row.paymentMethod || 'pix',
        memberId,
        costCenterId: null,
        linkedTransactionId: null,
        recurringBillId: null,
        debtId: null,
        transactionDate: `${safeDate}T12:00:00.000Z`,
        createdAt: now,
      });
      totalTransactions++;
    }
  }

  return {
    importedMonths: input.sheets.map((s) => s.monthYear),
    totalTransactions,
    createdCategories,
    updatedBudgets,
    ...(hasAnyDebtsSection ? { updatedDebts } : {}),
  };
}
