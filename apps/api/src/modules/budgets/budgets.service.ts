import crypto from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type {
  FinanceScope,
  FinanceSummary,
  UpdateBudgetInput,
} from '@finance-tracker/shared';
import { db } from '../../db/client.js';
import { budgets } from '../../db/schema.js';
import { listCategories } from '../categories/categories.service.js';
import { listDebts } from '../debts/debts.service.js';
import { listRecurringBills } from '../recurring-bills/recurring-bills.service.js';
import { listTransactions } from '../transactions/transactions.service.js';

export async function getBudget(monthYear: string, scope: FinanceScope = 'personal') {
  const budget = await db.query.budgets.findFirst({
    where: and(eq(budgets.monthYear, monthYear), eq(budgets.scope, scope)),
  });

  if (!budget) {
    return {
      monthYear,
      scope,
      totalIncomeTarget: 0,
      categoryCaps: {} as Record<string, number>,
    };
  }

  return budget;
}

export async function saveBudget(
  monthYear: string,
  data: UpdateBudgetInput,
  scope: FinanceScope = 'personal',
) {
  const existing = await db.query.budgets.findFirst({
    where: and(eq(budgets.monthYear, monthYear), eq(budgets.scope, scope)),
  });

  if (existing) {
    const [updated] = await db
      .update(budgets)
      .set({
        totalIncomeTarget: data.totalIncomeTarget,
        categoryCaps: data.categoryCaps,
      })
      .where(eq(budgets.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(budgets)
    .values({
      id: crypto.randomUUID(),
      monthYear,
      scope,
      totalIncomeTarget: data.totalIncomeTarget,
      categoryCaps: data.categoryCaps,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return created;
}

export async function getFinanceSummary(
  monthYear: string,
  scope: FinanceScope = 'personal',
  memberId?: string,
): Promise<FinanceSummary> {
  const [txs, budget, bills, debtsList, expenseCats] = await Promise.all([
    listTransactions({ monthYear, scope, memberId }),
    getBudget(monthYear, scope),
    listRecurringBills(monthYear, scope),
    listDebts(monthYear, scope),
    listCategories('expense', scope),
  ]);

  let totalIncome = 0;
  let totalExpenses = 0;
  let totalWithdrawals = 0;
  const categoryExpenses: Record<string, number> = {};

  for (const tx of txs) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
    } else {
      totalExpenses += tx.amount;
      if (tx.categoryId) {
        categoryExpenses[tx.categoryId] = (categoryExpenses[tx.categoryId] || 0) + tx.amount;
      }
      if (scope === 'business' && tx.linkedTransactionId) {
        totalWithdrawals += tx.amount;
      }
    }
  }

  const pendingBills = bills.filter((b) => b.status === 'pending' && !b.skippedThisMonth);
  const pendingBillsCount = pendingBills.length;
  const pendingBillsAmount = pendingBills.reduce((sum, b) => sum + b.expectedAmount, 0);

  const pendingDebtsAmount = debtsList
    .filter((d) => d.isProjectedInMonth && d.statusInMonth === 'pending')
    .reduce((sum, d) => sum + d.installmentAmount, 0);

  const totalBudgetCaps = expenseCats.reduce(
    (sum, cat) => sum + (budget.categoryCaps[cat.id] || 0),
    0,
  );
  const plannedSavings = budget.totalIncomeTarget - totalBudgetCaps;
  const cashFlowBalance = totalIncome - totalExpenses;

  const balance =
    scope === 'business' || memberId
      ? cashFlowBalance
      : Math.max(budget.totalIncomeTarget, totalIncome) -
        totalExpenses -
        pendingBillsAmount -
        pendingDebtsAmount;

  return {
    monthYear,
    scope,
    memberId: memberId ?? null,
    totalIncome,
    totalExpenses,
    totalWithdrawals,
    cashFlowBalance,
    balance,
    plannedIncome: budget.totalIncomeTarget,
    totalBudgetCaps,
    plannedSavings,
    budgetCaps: budget.categoryCaps,
    categoryExpenses,
    pendingBillsCount,
    pendingBillsAmount,
    pendingDebtsAmount,
  };
}
