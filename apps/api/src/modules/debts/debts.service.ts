import crypto from 'node:crypto';
import { and, asc, desc, eq } from 'drizzle-orm';
import {
  getInstallmentIndexForMonth,
  shiftMonthYear,
  type AmortizationScheduleItem,
  type CreateDebtInput,
  type DebtPaymentItem,
  type FinanceScope,
  type PayDebtInstallmentInput,
  type UpdateDebtInput,
  type UpdateDebtPaymentDateInput,
} from '@finance-tracker/shared';
import { db } from '../../db/client.js';
import { debts, transactions } from '../../db/schema.js';
import { createTransaction, listTransactions } from '../transactions/transactions.service.js';

const MONTH_SHORT_NAMES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

export function enrichDebtRecord(
  debt: typeof debts.$inferSelect,
  monthYear?: string,
  paidTxInfo?: {
    latestTx?: typeof transactions.$inferSelect;
    totalPaidInMonth?: number;
    allDebtTxs?: Array<typeof transactions.$inferSelect>;
  },
) {
  const isFree = debt.type === 'free';
  let paidTx = paidTxInfo?.latestTx;
  const totalPaidInMonth = paidTxInfo?.totalPaidInMonth;
  const allDebtTxs = paidTxInfo?.allDebtTxs ?? (paidTx ? [paidTx] : []);

  let totalAmount: number;
  let amortizedAmount: number;
  let remainingBalance: number;
  let remainingInstallments: number | undefined;
  let progressPercentage: number;
  let currentInstallmentInMonth: number | null = null;
  let isProjectedInMonth = false;
  let statusInMonth: 'paid' | 'pending' | 'not_applicable' = 'not_applicable';

  const paidInstallments = Math.min(debt.totalInstallments, Math.max(0, debt.paidInstallments || 0));

  if (isFree) {
    totalAmount = debt.totalAmount ?? 0;
    amortizedAmount = Math.min(totalAmount, Math.max(0, debt.paidAmount || 0));
    remainingBalance = Math.max(0, totalAmount - amortizedAmount);
    progressPercentage =
      totalAmount > 0 ? Math.min(100, Math.round((amortizedAmount / totalAmount) * 100)) : 100;
    remainingInstallments = undefined;

    if (monthYear && /^\d{4}-\d{2}$/.test(monthYear)) {
      if (totalPaidInMonth && totalPaidInMonth > 0) {
        statusInMonth = 'paid';
      } else if (remainingBalance > 0) {
        statusInMonth = 'pending';
      }
      isProjectedInMonth = false;
    }
  } else {
    totalAmount = debt.installmentAmount * debt.totalInstallments;
    amortizedAmount = debt.installmentAmount * paidInstallments;
    remainingInstallments = Math.max(0, debt.totalInstallments - paidInstallments);
    remainingBalance = debt.installmentAmount * remainingInstallments;
    progressPercentage =
      debt.totalInstallments > 0
        ? Math.min(100, Math.round((paidInstallments / debt.totalInstallments) * 100))
        : 0;

    if (monthYear && /^\d{4}-\d{2}$/.test(monthYear)) {
      const idx = getInstallmentIndexForMonth(debt.startMonthYear, monthYear);
      if (idx >= 1 && idx <= debt.totalInstallments) {
        currentInstallmentInMonth = idx;
        isProjectedInMonth = true;
        if (!paidTx && allDebtTxs.length > 0) {
          const token = `Parcela ${idx}/${debt.totalInstallments}`;
          paidTx = allDebtTxs.find((tx) => tx.description.includes(token));
        }
        const isPaidByOffsetOrTx = Boolean(paidTx) || idx <= paidInstallments;
        statusInMonth = isPaidByOffsetOrTx ? 'paid' : 'pending';
      }
    }
  }

  const payments: DebtPaymentItem[] = [...allDebtTxs]
    .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
    .map((tx) => ({
      transactionId: tx.id,
      amount: tx.amount,
      paidAt: tx.transactionDate,
      description: tx.description,
      paymentMethod: tx.paymentMethod,
      memberId: tx.memberId,
    }));

  return {
    ...debt,
    type: (debt.type as 'installments' | 'free') || 'installments',
    paidInstallments,
    currentInstallmentInMonth,
    isProjectedInMonth,
    statusInMonth,
    paidAmountInMonth: totalPaidInMonth ?? (paidTx ? paidTx.amount : undefined),
    paidAtInMonth: paidTx ? paidTx.transactionDate : undefined,
    paidTransactionIdInMonth: paidTx ? paidTx.id : undefined,
    payments,
    totalAmount,
    amortizedAmount,
    remainingBalance,
    remainingInstallments,
    progressPercentage,
  };
}

export async function listDebts(monthYear?: string, scope: FinanceScope = 'personal') {
  const rows = await db.query.debts.findMany({
    where: and(eq(debts.scope, scope), eq(debts.isActive, true)),
    orderBy: [asc(debts.dueDay), asc(debts.createdAt)],
  });

  if (rows.length === 0) return [];

  const allExpenseTxs = await listTransactions({ type: 'expense', scope });
  const paidDebtMap = new Map<
    string,
    {
      latestTx?: (typeof allExpenseTxs)[0];
      totalPaidInMonth: number;
      allDebtTxs: typeof allExpenseTxs;
    }
  >();

  for (const tx of allExpenseTxs) {
    if (!tx.debtId) continue;
    let entry = paidDebtMap.get(tx.debtId);
    if (!entry) {
      entry = { latestTx: undefined, totalPaidInMonth: 0, allDebtTxs: [] };
      paidDebtMap.set(tx.debtId, entry);
    }
    entry.allDebtTxs.push(tx);

    if (monthYear && tx.transactionDate.startsWith(`${monthYear}-`)) {
      entry.totalPaidInMonth += tx.amount;
      if (!entry.latestTx || tx.transactionDate >= entry.latestTx.transactionDate) {
        entry.latestTx = tx;
      }
    }
  }

  return rows.map((d) => enrichDebtRecord(d, monthYear, paidDebtMap.get(d.id)));
}

export function buildAmortizationSchedule(
  debtsList: Array<ReturnType<typeof enrichDebtRecord>>,
  startMonthYear: string,
  monthsCount = 12,
): AmortizationScheduleItem[] {
  const schedule: AmortizationScheduleItem[] = [];

  for (let offset = 0; offset < monthsCount; offset++) {
    const targetMy = shiftMonthYear(startMonthYear, offset);
    const [yStr, mStr] = targetMy.split('-');
    const label = `${MONTH_SHORT_NAMES[Number(mStr) - 1]}/${yStr.slice(2)}`;

    let installmentsTotal = 0;
    let remainingBalance = 0;
    let activeDebtsCount = 0;

    for (const debt of debtsList) {
      if (!debt.isActive) continue;
      if (debt.type === 'free') {
        remainingBalance += debt.remainingBalance ?? 0;
        continue;
      }

      const instNum = getInstallmentIndexForMonth(debt.startMonthYear, targetMy);
      if (instNum >= 1 && instNum <= debt.totalInstallments) {
        installmentsTotal += debt.installmentAmount;
        activeDebtsCount++;
      }

      const effectivePaidAfterMonth = Math.min(
        debt.totalInstallments,
        Math.max(debt.paidInstallments, instNum >= 1 ? instNum : 0),
      );
      const debtRemainingAfterMonth = Math.max(
        0,
        (debt.totalInstallments - effectivePaidAfterMonth) * debt.installmentAmount,
      );
      remainingBalance += debtRemainingAfterMonth;
    }

    schedule.push({
      monthYear: targetMy,
      label,
      installmentsTotal,
      remainingBalance,
      activeDebtsCount,
    });
  }

  return schedule;
}

export async function getDebtAmortizationSchedule(
  monthYear: string,
  months = 12,
  scope: FinanceScope = 'personal',
) {
  const enriched = await listDebts(monthYear, scope);
  return buildAmortizationSchedule(enriched, monthYear, months);
}

export async function createDebt(data: CreateDebtInput) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const type = data.type ?? 'installments';

  const paidInstallments =
    type === 'free'
      ? 0
      : Math.min(data.totalInstallments ?? 1, Math.max(0, data.paidInstallments ?? 0));

  const totalAmount =
    type === 'free'
      ? (data.totalAmount ?? 0)
      : (data.installmentAmount ?? 0) * (data.totalInstallments ?? 1);

  const paidAmount =
    type === 'free'
      ? Math.max(0, data.paidAmount ?? 0)
      : (data.installmentAmount ?? 0) * paidInstallments;

  const [created] = await db
    .insert(debts)
    .values({
      id,
      title: data.title.trim(),
      creditor: data.creditor.trim(),
      categoryId: data.categoryId,
      scope: data.scope ?? 'personal',
      type,
      installmentAmount: data.installmentAmount ?? 0,
      totalInstallments: data.totalInstallments ?? 1,
      paidInstallments,
      totalAmount,
      paidAmount,
      interestRateMonthlyBps: data.interestRateMonthlyBps ?? null,
      amortizationSystem: data.amortizationSystem ?? 'none',
      startMonthYear: data.startMonthYear,
      dueDay: data.dueDay ?? 10,
      notes: data.notes ?? null,
      isActive: true,
      createdAt: now,
    })
    .returning();

  return enrichDebtRecord(created, data.startMonthYear);
}

export async function updateDebt(id: string, data: UpdateDebtInput) {
  const existing = await db.query.debts.findFirst({ where: eq(debts.id, id) });
  if (!existing) return null;

  const nextType = data.type ?? (existing.type as 'installments' | 'free');
  const nextTotalInstallments = data.totalInstallments ?? existing.totalInstallments;
  const nextPaidInstallments =
    data.paidInstallments !== undefined
      ? Math.min(nextTotalInstallments, Math.max(0, data.paidInstallments))
      : Math.min(nextTotalInstallments, existing.paidInstallments);

  const [updated] = await db
    .update(debts)
    .set({
      title: data.title !== undefined ? data.title.trim() : existing.title,
      creditor: data.creditor !== undefined ? data.creditor.trim() : existing.creditor,
      categoryId: data.categoryId ?? existing.categoryId,
      scope: data.scope ?? existing.scope,
      type: nextType,
      installmentAmount: data.installmentAmount ?? existing.installmentAmount,
      totalInstallments: nextTotalInstallments,
      paidInstallments: nextPaidInstallments,
      totalAmount: data.totalAmount !== undefined ? data.totalAmount : existing.totalAmount,
      paidAmount: data.paidAmount !== undefined ? data.paidAmount : existing.paidAmount,
      interestRateMonthlyBps:
        data.interestRateMonthlyBps !== undefined
          ? data.interestRateMonthlyBps
          : existing.interestRateMonthlyBps,
      amortizationSystem: data.amortizationSystem ?? existing.amortizationSystem,
      startMonthYear: data.startMonthYear ?? existing.startMonthYear,
      dueDay: data.dueDay ?? existing.dueDay,
      notes: data.notes !== undefined ? data.notes : existing.notes,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : existing.isActive,
    })
    .where(eq(debts.id, id))
    .returning();

  return enrichDebtRecord(updated);
}

export async function deleteDebt(id: string) {
  const existing = await db.query.debts.findFirst({ where: eq(debts.id, id) });
  if (!existing) return false;
  await db.delete(debts).where(eq(debts.id, id));
  return true;
}

export async function payDebtInstallment(debtId: string, data: PayDebtInstallmentInput) {
  const debt = await db.query.debts.findFirst({ where: eq(debts.id, debtId) });
  if (!debt) return null;

  const now = new Date().toISOString();
  const targetMonthYear = data.monthYear || now.slice(0, 7);
  const isFree = debt.type === 'free';

  let installmentNumber: number | null = null;
  let actualAmount: number;

  if (isFree) {
    actualAmount = data.actualAmount ?? 0;
    if (actualAmount <= 0) {
      throw new Error('Valor da amortização deve ser positivo');
    }
    const nextPaidAmount = (debt.paidAmount || 0) + actualAmount;
    await db.update(debts).set({ paidAmount: nextPaidAmount }).where(eq(debts.id, debtId));
  } else {
    const idxInMonth = getInstallmentIndexForMonth(debt.startMonthYear, targetMonthYear);
    installmentNumber =
      idxInMonth >= 1 && idxInMonth <= debt.totalInstallments
        ? idxInMonth
        : Math.min(debt.totalInstallments, (debt.paidInstallments || 0) + 1);

    actualAmount = data.actualAmount ?? debt.installmentAmount;
    const nextPaidInstallments = Math.min(
      debt.totalInstallments,
      Math.max((debt.paidInstallments || 0) + 1, installmentNumber),
    );
    await db
      .update(debts)
      .set({ paidInstallments: nextPaidInstallments })
      .where(eq(debts.id, debtId));
  }

  const transactionDate = data.paidAt
    ? `${data.paidAt}T12:00:00.000Z`
    : now.startsWith(targetMonthYear)
      ? now
      : `${targetMonthYear}-${String(Math.min(28, debt.dueDay || 10)).padStart(2, '0')}T12:00:00.000Z`;

  const description = isFree
    ? `${debt.title} - Amortização avulsa (${debt.creditor})`
    : `${debt.title} - Parcela ${installmentNumber}/${debt.totalInstallments} (${debt.creditor})`;

  if (!debt.categoryId) {
    throw new Error('Dívida sem categoria vinculada');
  }

  const transaction = await createTransaction({
    type: 'expense',
    scope: debt.scope,
    amount: actualAmount,
    description,
    categoryId: debt.categoryId,
    paymentMethod: data.paymentMethod ?? 'pix',
    memberId: data.memberId || null,
    debtId: debt.id,
    transactionDate,
  });

  const updatedDebt = await db.query.debts.findFirst({ where: eq(debts.id, debtId) });
  const allDebtTxs = await db.query.transactions.findMany({
    where: eq(transactions.debtId, debtId),
    orderBy: [desc(transactions.transactionDate)],
  });

  return {
    debtId,
    paidAmount: actualAmount,
    installmentNumber,
    debt: enrichDebtRecord(updatedDebt!, targetMonthYear, {
      latestTx: transaction,
      totalPaidInMonth: actualAmount,
      allDebtTxs,
    }),
    transaction,
  };
}

export async function updateDebtPaymentDate(
  debtId: string,
  transactionId: string,
  data: UpdateDebtPaymentDateInput,
) {
  const debt = await db.query.debts.findFirst({ where: eq(debts.id, debtId) });
  if (!debt) return null;

  const existingTx = await db.query.transactions.findFirst({
    where: and(eq(transactions.id, transactionId), eq(transactions.debtId, debtId)),
  });
  if (!existingTx) return null;

  const [updatedTx] = await db
    .update(transactions)
    .set({ transactionDate: `${data.paidAt}T12:00:00.000Z` })
    .where(eq(transactions.id, transactionId))
    .returning();

  return {
    debtId,
    transaction: updatedTx,
  };
}
