import crypto from 'node:crypto';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import {
  shiftMonthYear,
  type CreateBusinessWithdrawalInput,
  type CreateTransactionInput,
  type FinanceScope,
  type TransactionType,
  type UpdateTransactionInput,
} from '@finance-tracker/shared';
import { db } from '../../db/client.js';
import { transactions } from '../../db/schema.js';
import { listCategories } from '../categories/categories.service.js';

export type TransactionFilters = {
  monthYear?: string;
  type?: TransactionType;
  scope?: FinanceScope;
  memberId?: string;
  costCenterId?: string;
  categoryId?: string;
};

export async function listTransactions(filters?: TransactionFilters) {
  const targetScope: FinanceScope = filters?.scope || 'personal';
  const conditions = [eq(transactions.scope, targetScope)];

  if (filters?.type) conditions.push(eq(transactions.type, filters.type));
  if (filters?.memberId) conditions.push(eq(transactions.memberId, filters.memberId));
  if (filters?.costCenterId) conditions.push(eq(transactions.costCenterId, filters.costCenterId));
  if (filters?.categoryId) conditions.push(eq(transactions.categoryId, filters.categoryId));

  if (filters?.monthYear && /^\d{4}-\d{2}$/.test(filters.monthYear)) {
    const startOfMonth = `${filters.monthYear}-01T00:00:00.000Z`;
    const nextMonth = shiftMonthYear(filters.monthYear, 1);
    const endOfMonth = `${nextMonth}-01T00:00:00.000Z`;
    conditions.push(gte(transactions.transactionDate, startOfMonth));
    conditions.push(sql`${transactions.transactionDate} < ${endOfMonth}`);
  }

  return db.query.transactions.findMany({
    where: and(...conditions),
    orderBy: [desc(transactions.transactionDate), desc(transactions.createdAt)],
  });
}

export async function createTransaction(data: CreateTransactionInput) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const [created] = await db
    .insert(transactions)
    .values({
      id,
      type: data.type ?? 'expense',
      scope: data.scope ?? 'personal',
      amount: data.amount,
      description: data.description.trim(),
      categoryId: data.categoryId,
      paymentMethod: data.paymentMethod ?? 'pix',
      memberId: data.memberId || null,
      costCenterId: data.costCenterId || null,
      linkedTransactionId: null,
      recurringBillId: data.recurringBillId || null,
      debtId: data.debtId || null,
      transactionDate: data.transactionDate || now,
      createdAt: now,
    })
    .returning();
  return created;
}

export async function updateTransaction(id: string, data: UpdateTransactionInput) {
  const existing = await db.query.transactions.findFirst({ where: eq(transactions.id, id) });
  if (!existing) return null;

  const nextAmount = data.amount ?? existing.amount;
  const nextDescription =
    data.description !== undefined ? data.description.trim() : existing.description;
  const nextPaymentMethod = data.paymentMethod ?? existing.paymentMethod;
  const nextTransactionDate = data.transactionDate ?? existing.transactionDate;
  const nextMemberId = data.memberId !== undefined ? data.memberId : existing.memberId;

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(transactions)
      .set({
        type: data.type ?? existing.type,
        amount: nextAmount,
        description: nextDescription,
        categoryId: data.categoryId ?? existing.categoryId,
        paymentMethod: nextPaymentMethod,
        memberId: nextMemberId,
        costCenterId:
          data.costCenterId !== undefined ? data.costCenterId : existing.costCenterId,
        transactionDate: nextTransactionDate,
      })
      .where(eq(transactions.id, id))
      .returning();

    if (existing.linkedTransactionId) {
      await tx
        .update(transactions)
        .set({
          amount: nextAmount,
          description: nextDescription,
          paymentMethod: nextPaymentMethod,
          memberId: nextMemberId,
          transactionDate: nextTransactionDate,
        })
        .where(eq(transactions.id, existing.linkedTransactionId));
    }

    return updated;
  });
}

export async function deleteTransaction(id: string) {
  const existing = await db.query.transactions.findFirst({ where: eq(transactions.id, id) });
  if (!existing) return false;

  await db.transaction(async (tx) => {
    await tx.delete(transactions).where(eq(transactions.id, id));
    if (existing.linkedTransactionId) {
      await tx.delete(transactions).where(eq(transactions.id, existing.linkedTransactionId));
    }
  });

  return true;
}

export async function createBusinessWithdrawal(data: CreateBusinessWithdrawalInput) {
  const now = new Date().toISOString();
  const txDate = data.transactionDate || now;
  const description = (data.description || 'Retirada / Pró-labore').trim();
  const paymentMethod = data.paymentMethod ?? 'pix';

  let resolvedBusinessCategoryId = data.businessCategoryId;
  if (!resolvedBusinessCategoryId) {
    const bizCats = await listCategories('expense', 'business');
    const withdrawalCat =
      bizCats.find((c) => c.name.toLowerCase().includes('retirada')) || bizCats[0];
    resolvedBusinessCategoryId = withdrawalCat?.id;
  }

  let resolvedPersonalCategoryId = data.personalCategoryId;
  if (!resolvedPersonalCategoryId) {
    const pfCats = await listCategories('income', 'personal');
    const salaryCat =
      pfCats.find((c) => c.name.toLowerCase().includes('salário')) || pfCats[0];
    resolvedPersonalCategoryId = salaryCat?.id;
  }

  const businessTxId = crypto.randomUUID();
  const personalTxId = crypto.randomUUID();

  return db.transaction(async (tx) => {
    const [businessTransaction] = await tx
      .insert(transactions)
      .values({
        id: businessTxId,
        type: 'expense',
        scope: 'business',
        amount: data.amount,
        description,
        categoryId: resolvedBusinessCategoryId || null,
        paymentMethod,
        memberId: data.memberId || null,
        costCenterId: null,
        linkedTransactionId: personalTxId,
        recurringBillId: null,
        debtId: null,
        transactionDate: txDate,
        createdAt: now,
      })
      .returning();

    const [personalTransaction] = await tx
      .insert(transactions)
      .values({
        id: personalTxId,
        type: 'income',
        scope: 'personal',
        amount: data.amount,
        description,
        categoryId: resolvedPersonalCategoryId || null,
        paymentMethod,
        memberId: data.memberId || null,
        costCenterId: null,
        linkedTransactionId: businessTxId,
        recurringBillId: null,
        debtId: null,
        transactionDate: txDate,
        createdAt: now,
      })
      .returning();

    return { businessTransaction, personalTransaction };
  });
}
