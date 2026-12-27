import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

export const members = pgTable('members', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  avatarColor: text('avatar_color').notNull().default('indigo'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: text('created_at').notNull(),
});

export const costCenters = pgTable('cost_centers', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  kind: text('kind', {
    enum: ['household', 'member', 'dependent', 'pet', 'project'],
  })
    .notNull()
    .default('household'),
  icon: text('icon').notNull().default('Home'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: text('created_at').notNull(),
});

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey(),
    name: text('name').notNull(),
    color: text('color').notNull().default('indigo'),
    icon: text('icon').notNull().default('Tag'),
    type: text('type', { enum: ['expense', 'income'] }).notNull().default('expense'),
    scope: text('scope', { enum: ['personal', 'business'] }).notNull().default('personal'),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    scopeTypeIdx: index('categories_scope_type_idx').on(table.scope, table.type),
  }),
);

export const recurringBills = pgTable(
  'recurring_bills',
  {
    id: uuid('id').primaryKey(),
    title: text('title').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    scope: text('scope', { enum: ['personal', 'business'] }).notNull().default('personal'),
    expectedAmount: integer('expected_amount').notNull(), // em centavos
    dueDay: integer('due_day').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    dueDayRange: check('recurring_bills_due_day_range', sql`${table.dueDay} BETWEEN 1 AND 31`),
    amountPositive: check('recurring_bills_amount_positive', sql`${table.expectedAmount} > 0`),
    scopeActiveIdx: index('recurring_bills_scope_active_idx').on(table.scope, table.isActive),
  }),
);

export const recurringBillSkips = pgTable(
  'recurring_bill_skips',
  {
    id: uuid('id').primaryKey(),
    recurringBillId: uuid('recurring_bill_id')
      .notNull()
      .references(() => recurringBills.id, { onDelete: 'cascade' }),
    monthYear: text('month_year').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    billMonthUniqueIdx: uniqueIndex('recurring_bill_skips_bill_month_uidx').on(
      table.recurringBillId,
      table.monthYear,
    ),
  }),
);

export const debts = pgTable(
  'debts',
  {
    id: uuid('id').primaryKey(),
    title: text('title').notNull(),
    creditor: text('creditor').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    scope: text('scope', { enum: ['personal', 'business'] }).notNull().default('personal'),
    type: text('type', { enum: ['installments', 'free'] }).notNull().default('installments'),
    installmentAmount: integer('installment_amount').notNull().default(0), // em centavos
    totalInstallments: integer('total_installments').notNull().default(1),
    paidInstallments: integer('paid_installments').notNull().default(0),
    totalAmount: integer('total_amount'), // em centavos
    paidAmount: integer('paid_amount').notNull().default(0), // em centavos
    interestRateMonthlyBps: integer('interest_rate_monthly_bps'), // basis points a.m. (ex: 199 = 1.99%)
    amortizationSystem: text('amortization_system', {
      enum: ['none', 'price', 'sac', 'compound'],
    })
      .notNull()
      .default('none'),
    startMonthYear: text('start_month_year').notNull(),
    dueDay: integer('due_day').notNull().default(10),
    notes: text('notes'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    dueDayRange: check('debts_due_day_range', sql`${table.dueDay} BETWEEN 1 AND 31`),
    scopeActiveIdx: index('debts_scope_active_idx').on(table.scope, table.isActive),
  }),
);

export const budgets = pgTable(
  'budgets',
  {
    id: uuid('id').primaryKey(),
    monthYear: text('month_year').notNull(),
    scope: text('scope', { enum: ['personal', 'business'] }).notNull().default('personal'),
    totalIncomeTarget: integer('total_income_target').notNull().default(0), // em centavos
    categoryCaps: jsonb('category_caps').$type<Record<string, number>>().notNull().default({}),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    monthScopeUniqueIdx: uniqueIndex('budgets_month_scope_uidx').on(table.monthYear, table.scope),
  }),
);

export const transactions = pgTable(
  'transactions',
  {
    id: uuid('id').primaryKey(),
    type: text('type', { enum: ['expense', 'income'] }).notNull().default('expense'),
    scope: text('scope', { enum: ['personal', 'business'] }).notNull().default('personal'),
    amount: integer('amount').notNull(), // em centavos
    description: text('description').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    paymentMethod: text('payment_method', {
      enum: ['pix', 'credit_card', 'debit_card', 'meal_voucher', 'cash'],
    })
      .notNull()
      .default('pix'),
    memberId: uuid('member_id').references(() => members.id, { onDelete: 'set null' }),
    costCenterId: uuid('cost_center_id').references(() => costCenters.id, { onDelete: 'set null' }),
    linkedTransactionId: uuid('linked_transaction_id'),
    recurringBillId: uuid('recurring_bill_id').references(() => recurringBills.id, {
      onDelete: 'set null',
    }),
    debtId: uuid('debt_id').references(() => debts.id, { onDelete: 'set null' }),
    transactionDate: text('transaction_date').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    amountPositive: check('transactions_amount_positive', sql`${table.amount} > 0`),
    scopeDateIdx: index('transactions_scope_date_idx').on(table.scope, table.transactionDate),
    memberIdx: index('transactions_member_idx').on(table.memberId),
    categoryIdx: index('transactions_category_idx').on(table.categoryId),
    debtIdx: index('transactions_debt_idx').on(table.debtId),
    recurringBillIdx: index('transactions_recurring_bill_idx').on(table.recurringBillId),
  }),
);

// ==========================================
// RELATIONS
// ==========================================

export const categoriesRelations = relations(categories, ({ many }) => ({
  transactions: many(transactions),
  recurringBills: many(recurringBills),
  debts: many(debts),
}));

export const membersRelations = relations(members, ({ many }) => ({
  transactions: many(transactions),
}));

export const costCentersRelations = relations(costCenters, ({ many }) => ({
  transactions: many(transactions),
}));

export const recurringBillsRelations = relations(recurringBills, ({ one, many }) => ({
  category: one(categories, {
    fields: [recurringBills.categoryId],
    references: [categories.id],
  }),
  skips: many(recurringBillSkips),
  transactions: many(transactions),
}));

export const recurringBillSkipsRelations = relations(recurringBillSkips, ({ one }) => ({
  recurringBill: one(recurringBills, {
    fields: [recurringBillSkips.recurringBillId],
    references: [recurringBills.id],
  }),
}));

export const debtsRelations = relations(debts, ({ one, many }) => ({
  category: one(categories, {
    fields: [debts.categoryId],
    references: [categories.id],
  }),
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
  member: one(members, {
    fields: [transactions.memberId],
    references: [members.id],
  }),
  costCenter: one(costCenters, {
    fields: [transactions.costCenterId],
    references: [costCenters.id],
  }),
  recurringBill: one(recurringBills, {
    fields: [transactions.recurringBillId],
    references: [recurringBills.id],
  }),
  debt: one(debts, {
    fields: [transactions.debtId],
    references: [debts.id],
  }),
}));
