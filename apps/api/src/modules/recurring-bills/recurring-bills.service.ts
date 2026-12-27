import crypto from 'node:crypto';
import { and, asc, eq } from 'drizzle-orm';
import type {
  CreateRecurringBillInput,
  FinanceScope,
  PayRecurringBillInput,
  UpdateRecurringBillInput,
} from '@finance-tracker/shared';
import { db } from '../../db/client.js';
import { recurringBills, recurringBillSkips } from '../../db/schema.js';
import { createTransaction, listTransactions } from '../transactions/transactions.service.js';

export async function listRecurringBills(
  monthYear?: string,
  scope: FinanceScope = 'personal',
) {
  const bills = await db.query.recurringBills.findMany({
    where: and(eq(recurringBills.scope, scope), eq(recurringBills.isActive, true)),
    orderBy: [asc(recurringBills.dueDay), asc(recurringBills.createdAt)],
  });

  if (!monthYear || !/^\d{4}-\d{2}$/.test(monthYear)) {
    return bills.map((b) => ({
      ...b,
      status: 'pending' as const,
      skippedThisMonth: false,
    }));
  }

  const skips = await db.query.recurringBillSkips.findMany({
    where: eq(recurringBillSkips.monthYear, monthYear),
  });
  const skippedSet = new Set(skips.map((s) => s.recurringBillId));

  const paidTransactions = await listTransactions({
    monthYear,
    type: 'expense',
    scope,
  });

  const paidMap = new Map<string, (typeof paidTransactions)[0]>();
  for (const tx of paidTransactions) {
    if (tx.recurringBillId) {
      paidMap.set(tx.recurringBillId, tx);
    }
  }

  return bills.map((b) => {
    const paidTx = paidMap.get(b.id);
    return {
      ...b,
      status: paidTx ? ('paid' as const) : ('pending' as const),
      paidAmount: paidTx ? paidTx.amount : undefined,
      paidAt: paidTx ? paidTx.transactionDate : undefined,
      paidTransactionId: paidTx ? paidTx.id : undefined,
      skippedThisMonth: skippedSet.has(b.id),
    };
  });
}

export async function createRecurringBill(data: CreateRecurringBillInput) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const [created] = await db
    .insert(recurringBills)
    .values({
      id,
      title: data.title.trim(),
      categoryId: data.categoryId,
      scope: data.scope ?? 'personal',
      expectedAmount: data.expectedAmount,
      dueDay: data.dueDay,
      isActive: true,
      createdAt: now,
    })
    .returning();

  return {
    ...created,
    status: 'pending' as const,
    skippedThisMonth: false,
  };
}

export async function updateRecurringBill(id: string, data: UpdateRecurringBillInput) {
  const existing = await db.query.recurringBills.findFirst({ where: eq(recurringBills.id, id) });
  if (!existing) return null;

  const [updated] = await db
    .update(recurringBills)
    .set({
      title: data.title !== undefined ? data.title.trim() : existing.title,
      categoryId: data.categoryId ?? existing.categoryId,
      scope: data.scope ?? existing.scope,
      expectedAmount: data.expectedAmount ?? existing.expectedAmount,
      dueDay: data.dueDay ?? existing.dueDay,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : existing.isActive,
    })
    .where(eq(recurringBills.id, id))
    .returning();

  return updated;
}

export async function deleteRecurringBill(id: string) {
  const existing = await db.query.recurringBills.findFirst({ where: eq(recurringBills.id, id) });
  if (!existing) return false;
  await db.delete(recurringBills).where(eq(recurringBills.id, id));
  return true;
}

export async function payRecurringBill(billId: string, data: PayRecurringBillInput) {
  const bill = await db.query.recurringBills.findFirst({ where: eq(recurringBills.id, billId) });
  if (!bill) return null;

  const now = new Date().toISOString();
  const targetMonth = data.monthYear || now.slice(0, 7);
  const transactionDate = data.paidAt
    ? `${data.paidAt}T12:00:00.000Z`
    : now.startsWith(targetMonth)
      ? now
      : `${targetMonth}-${String(Math.min(28, bill.dueDay || 10)).padStart(2, '0')}T12:00:00.000Z`;

  if (!bill.categoryId) {
    throw new Error('Conta fixa sem categoria vinculada');
  }

  const transaction = await createTransaction({
    type: 'expense',
    scope: bill.scope,
    amount: data.actualAmount,
    description: `${bill.title} (Conta Fixa)`,
    categoryId: bill.categoryId,
    paymentMethod: data.paymentMethod ?? 'pix',
    memberId: data.memberId || null,
    recurringBillId: bill.id,
    transactionDate,
  });

  return {
    billId,
    paidAmount: data.actualAmount,
    transaction,
  };
}

export async function toggleSkipRecurringBill(
  recurringBillId: string,
  monthYear: string,
  skipped?: boolean,
) {
  const bill = await db.query.recurringBills.findFirst({
    where: eq(recurringBills.id, recurringBillId),
  });
  if (!bill) return null;

  const existingSkip = await db.query.recurringBillSkips.findFirst({
    where: and(
      eq(recurringBillSkips.recurringBillId, recurringBillId),
      eq(recurringBillSkips.monthYear, monthYear),
    ),
  });

  const shouldSkip = skipped !== undefined ? skipped : !existingSkip;

  if (shouldSkip && !existingSkip) {
    await db.insert(recurringBillSkips).values({
      id: crypto.randomUUID(),
      recurringBillId,
      monthYear,
      createdAt: new Date().toISOString(),
    });
  } else if (!shouldSkip && existingSkip) {
    await db.delete(recurringBillSkips).where(eq(recurringBillSkips.id, existingSkip.id));
  }

  return {
    recurringBillId,
    monthYear,
    skippedThisMonth: shouldSkip,
  };
}
