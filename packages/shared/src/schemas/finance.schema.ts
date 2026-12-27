import { z } from 'zod';
import { isNotFutureDateString } from '../utils/date.js';
import { costCenterSchema, memberSchema } from './member.schema.js';

export const monthYearRegex = /^\d{4}-\d{2}$/;
export const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const paymentMethodSchema = z.enum([
  'pix',
  'credit_card',
  'debit_card',
  'meal_voucher',
  'cash',
]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const transactionTypeSchema = z.enum(['expense', 'income']);
export type TransactionType = z.infer<typeof transactionTypeSchema>;

export const financeScopeSchema = z.enum(['personal', 'business']);
export type FinanceScope = z.infer<typeof financeScopeSchema>;

export const amortizationSystemSchema = z.enum(['none', 'price', 'sac', 'compound']);
export type AmortizationSystem = z.infer<typeof amortizationSystemSchema>;

export const financeDebtTypeSchema = z.enum(['installments', 'free']);
export type FinanceDebtType = z.infer<typeof financeDebtTypeSchema>;

// ==========================================
// CATEGORIAS
// ==========================================

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Nome da categoria é obrigatório').max(80),
  color: z.string().trim().min(1).default('indigo'),
  icon: z.string().trim().min(1).default('Tag'),
  type: transactionTypeSchema.default('expense'),
  scope: financeScopeSchema.default('personal'),
  isDefault: z.boolean().default(false),
});
export type CreateCategoryInput = z.input<typeof createCategorySchema>;

export const updateCategorySchema = createCategorySchema.partial();
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const categorySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  color: z.string(),
  icon: z.string(),
  type: transactionTypeSchema,
  scope: financeScopeSchema,
  isDefault: z.boolean(),
  createdAt: z.string(),
});
export type Category = z.infer<typeof categorySchema>;

// ==========================================
// TRANSAÇÕES
// ==========================================

export const createTransactionSchema = z.object({
  type: transactionTypeSchema.default('expense'),
  scope: financeScopeSchema.default('personal'),
  amount: z.number().int().min(1, 'O valor deve ser positivo e em centavos'),
  description: z.string().trim().min(1, 'Descrição é obrigatória').max(200),
  categoryId: z.string().uuid('ID da categoria inválido'),
  paymentMethod: paymentMethodSchema.default('pix'),
  memberId: z.string().uuid().nullable().optional(),
  costCenterId: z.string().uuid().nullable().optional(),
  transactionDate: z.string().optional(),
  recurringBillId: z.string().uuid().nullable().optional(),
  debtId: z.string().uuid().nullable().optional(),
});
export type CreateTransactionInput = z.input<typeof createTransactionSchema>;

export const updateTransactionSchema = createTransactionSchema.partial();
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;

export const transactionSchema = z.object({
  id: z.string().uuid(),
  type: transactionTypeSchema,
  scope: financeScopeSchema,
  amount: z.number().int(),
  description: z.string(),
  categoryId: z.string().uuid().nullable(),
  paymentMethod: paymentMethodSchema,
  memberId: z.string().uuid().nullable(),
  costCenterId: z.string().uuid().nullable(),
  linkedTransactionId: z.string().uuid().nullable(),
  recurringBillId: z.string().uuid().nullable(),
  debtId: z.string().uuid().nullable(),
  transactionDate: z.string(),
  createdAt: z.string(),
});
export type Transaction = z.infer<typeof transactionSchema>;

// ==========================================
// RETIRADA PJ -> PF
// ==========================================

export const createBusinessWithdrawalSchema = z.object({
  amount: z.number().int().min(1, 'O valor deve ser positivo e em centavos'),
  description: z.string().trim().min(1, 'Descrição é obrigatória').default('Retirada / Pró-labore'),
  paymentMethod: paymentMethodSchema.default('pix'),
  transactionDate: z.string().optional(),
  memberId: z.string().uuid().nullable().optional(),
  businessCategoryId: z.string().uuid('ID da categoria PJ inválido').optional(),
  personalCategoryId: z.string().uuid('ID da categoria PF inválido').optional(),
});
export type CreateBusinessWithdrawalInput = z.input<typeof createBusinessWithdrawalSchema>;

// ==========================================
// CONTAS FIXAS RECORRENTES
// ==========================================

export const createRecurringBillSchema = z.object({
  title: z.string().trim().min(1, 'Título é obrigatório').max(120),
  categoryId: z.string().uuid('ID da categoria inválido'),
  scope: financeScopeSchema.default('personal'),
  expectedAmount: z.number().int().min(1, 'O valor previsto deve ser positivo e em centavos'),
  dueDay: z.number().int().min(1).max(31, 'Dia de vencimento deve ser entre 1 e 31'),
});
export type CreateRecurringBillInput = z.input<typeof createRecurringBillSchema>;

export const updateRecurringBillSchema = createRecurringBillSchema.partial().extend({
  isActive: z.boolean().optional(),
});
export type UpdateRecurringBillInput = z.infer<typeof updateRecurringBillSchema>;

export const payRecurringBillSchema = z.object({
  actualAmount: z.number().int().min(1, 'Valor efetivo deve ser positivo e em centavos'),
  paymentMethod: paymentMethodSchema.default('pix'),
  memberId: z.string().uuid().nullable().optional(),
  monthYear: z.string().regex(monthYearRegex, 'Formato deve ser YYYY-MM').optional(),
  paidAt: z
    .string()
    .regex(dateOnlyRegex, 'Data deve estar no formato YYYY-MM-DD')
    .refine((v) => isNotFutureDateString(v), 'A data do pagamento não pode ser futura')
    .optional(),
});
export type PayRecurringBillInput = z.input<typeof payRecurringBillSchema>;

export const toggleSkipRecurringBillSchema = z.object({
  monthYear: z.string().regex(monthYearRegex, 'Formato deve ser YYYY-MM'),
  skipped: z.boolean().optional(),
});
export type ToggleSkipRecurringBillInput = z.infer<typeof toggleSkipRecurringBillSchema>;

export const recurringBillSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  categoryId: z.string().uuid().nullable(),
  scope: financeScopeSchema,
  expectedAmount: z.number().int(),
  dueDay: z.number().int(),
  isActive: z.boolean(),
  status: z.enum(['pending', 'paid']).optional(),
  paidAmount: z.number().int().optional(),
  paidAt: z.string().optional(),
  paidTransactionId: z.string().uuid().optional(),
  skippedThisMonth: z.boolean().optional(),
  createdAt: z.string(),
});
export type RecurringBill = z.infer<typeof recurringBillSchema>;

// ==========================================
// DÍVIDAS, EMPRÉSTIMOS E PARCELAMENTOS
// ==========================================

export const createDebtSchema = z.object({
  title: z.string().trim().min(1, 'Descrição da dívida é obrigatória').max(120),
  creditor: z.string().trim().min(1, 'Instituição/credor é obrigatório').max(120),
  categoryId: z.string().uuid('ID da categoria inválido'),
  scope: financeScopeSchema.default('personal'),
  type: financeDebtTypeSchema.default('installments'),
  installmentAmount: z.number().int().min(0, 'O valor da parcela deve ser não-negativo').default(0),
  totalInstallments: z.number().int().min(1, 'O total de parcelas deve ser pelo menos 1').default(1),
  paidInstallments: z.number().int().min(0).default(0),
  totalAmount: z.number().int().min(0).nullable().optional(),
  paidAmount: z.number().int().min(0).default(0),
  interestRateMonthlyBps: z.number().int().min(0).max(100000).nullable().optional(),
  amortizationSystem: amortizationSystemSchema.default('none'),
  startMonthYear: z.string().regex(monthYearRegex, 'Mês de início deve ser YYYY-MM'),
  dueDay: z.number().int().min(1).max(31, 'Dia de vencimento deve ser entre 1 e 31').default(10),
  notes: z.string().max(1000).nullable().optional(),
});
export type CreateDebtInput = z.input<typeof createDebtSchema>;

export const updateDebtSchema = createDebtSchema.partial().extend({
  isActive: z.boolean().optional(),
});
export type UpdateDebtInput = z.infer<typeof updateDebtSchema>;

export const payDebtInstallmentSchema = z.object({
  monthYear: z.string().regex(monthYearRegex, 'Formato deve ser YYYY-MM').optional(),
  actualAmount: z.number().int().min(1, 'Valor efetivo deve ser positivo e em centavos').optional(),
  paymentMethod: paymentMethodSchema.default('pix'),
  memberId: z.string().uuid().nullable().optional(),
  paidAt: z
    .string()
    .regex(dateOnlyRegex, 'Data deve estar no formato YYYY-MM-DD')
    .refine((v) => isNotFutureDateString(v), 'A data do pagamento não pode ser futura')
    .optional(),
});
export type PayDebtInstallmentInput = z.input<typeof payDebtInstallmentSchema>;

export const updateDebtPaymentDateSchema = z.object({
  paidAt: z
    .string()
    .regex(dateOnlyRegex, 'Data deve estar no formato YYYY-MM-DD')
    .refine((v) => isNotFutureDateString(v), 'A data do pagamento não pode ser futura'),
});
export type UpdateDebtPaymentDateInput = z.infer<typeof updateDebtPaymentDateSchema>;

export const debtPaymentItemSchema = z.object({
  transactionId: z.string().uuid(),
  amount: z.number().int(),
  paidAt: z.string(),
  description: z.string(),
  paymentMethod: paymentMethodSchema,
  memberId: z.string().uuid().nullable().optional(),
});
export type DebtPaymentItem = z.infer<typeof debtPaymentItemSchema>;

export const debtSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  creditor: z.string(),
  categoryId: z.string().uuid().nullable(),
  scope: financeScopeSchema,
  type: financeDebtTypeSchema,
  installmentAmount: z.number().int(),
  totalInstallments: z.number().int(),
  paidInstallments: z.number().int(),
  totalAmount: z.number().int().nullable().optional(),
  paidAmount: z.number().int().optional(),
  interestRateMonthlyBps: z.number().int().nullable().optional(),
  amortizationSystem: amortizationSystemSchema,
  startMonthYear: z.string(),
  dueDay: z.number().int(),
  notes: z.string().nullable().optional(),
  isActive: z.boolean(),
  createdAt: z.string(),
  currentInstallmentInMonth: z.number().int().nullable().optional(),
  isProjectedInMonth: z.boolean().optional(),
  statusInMonth: z.enum(['paid', 'pending', 'not_applicable']).optional(),
  paidAmountInMonth: z.number().int().optional(),
  paidAtInMonth: z.string().optional(),
  paidTransactionIdInMonth: z.string().uuid().optional(),
  payments: z.array(debtPaymentItemSchema).optional(),
  amortizedAmount: z.number().int().optional(),
  remainingBalance: z.number().int().optional(),
  remainingInstallments: z.number().int().optional(),
  progressPercentage: z.number().optional(),
});
export type Debt = z.infer<typeof debtSchema>;

export type AmortizationScheduleItem = {
  monthYear: string;
  label: string;
  installmentsTotal: number;
  remainingBalance: number;
  activeDebtsCount: number;
};

// ==========================================
// ORÇAMENTO E RESUMO CONSOLIDADO
// ==========================================

export const updateBudgetSchema = z.object({
  totalIncomeTarget: z.number().int().min(0, 'Renda prevista deve ser não negativa e em centavos'),
  categoryCaps: z.record(z.string(), z.number().int().min(0)),
});
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;

export const budgetSchema = z.object({
  id: z.string().uuid().optional(),
  monthYear: z.string().regex(monthYearRegex),
  scope: financeScopeSchema.default('personal'),
  totalIncomeTarget: z.number().int().nonnegative(),
  categoryCaps: z.record(z.string(), z.number().int().nonnegative()),
  createdAt: z.string().optional(),
});
export type Budget = z.infer<typeof budgetSchema>;

export type FinanceSummary = {
  monthYear: string;
  scope: FinanceScope;
  memberId?: string | null;
  totalIncome: number;
  totalExpenses: number;
  totalWithdrawals: number;
  cashFlowBalance: number;
  balance: number;
  plannedIncome: number;
  totalBudgetCaps: number;
  plannedSavings: number;
  budgetCaps: Record<string, number>;
  categoryExpenses: Record<string, number>;
  pendingBillsCount: number;
  pendingBillsAmount: number;
  pendingDebtsAmount: number;
};

// ==========================================
// PLANILHA MENSAL (.XLSX)
// ==========================================

export const spreadsheetCategoryBudgetSchema = z.object({
  categoryName: z.string().min(1, 'Nome da categoria é obrigatório'),
  plannedAmount: z.number().int().min(0, 'O valor planejado deve ser não negativo e em centavos'),
  actualAmount: z.number().int().min(0).optional(),
});
export type SpreadsheetCategoryBudget = z.infer<typeof spreadsheetCategoryBudgetSchema>;

export const spreadsheetBudgetSchema = z.object({
  totalIncomeTarget: z.number().int().min(0).default(0),
  categoryBudgets: z.array(spreadsheetCategoryBudgetSchema).default([]),
});
export type SpreadsheetBudget = z.infer<typeof spreadsheetBudgetSchema>;

export const spreadsheetDebtRowSchema = z.object({
  title: z.string().min(1, 'Descrição da dívida é obrigatória'),
  creditor: z.string().min(1, 'Credor é obrigatório'),
  categoryName: z.string().min(1, 'Nome da categoria é obrigatório'),
  installmentAmount: z.number().int().min(1, 'O valor da parcela deve ser positivo e em centavos'),
  currentInstallment: z.number().int().min(1),
  totalInstallments: z.number().int().min(1),
  dueDay: z.number().int().min(1).max(31).default(10),
  status: z.enum(['paid', 'pending']).default('pending'),
});
export type SpreadsheetDebtRow = z.infer<typeof spreadsheetDebtRowSchema>;

export const spreadsheetRowSchema = z.object({
  date: z.string().regex(dateOnlyRegex, 'Data deve estar no formato YYYY-MM-DD'),
  type: transactionTypeSchema.default('expense'),
  categoryName: z.string().min(1, 'Nome da categoria é obrigatório'),
  description: z.string().min(1, 'Descrição é obrigatória'),
  amount: z.number().int().min(1, 'O valor deve ser positivo e em centavos'),
  paymentMethod: paymentMethodSchema.default('pix'),
  memberName: z.string().optional(),
});
export type SpreadsheetRow = z.infer<typeof spreadsheetRowSchema>;

export const spreadsheetSheetSchema = z.object({
  monthYear: z.string().regex(monthYearRegex, 'Aba deve seguir o formato YYYY-MM'),
  budget: spreadsheetBudgetSchema.optional(),
  debts: z.array(spreadsheetDebtRowSchema).optional(),
  rows: z.array(spreadsheetRowSchema),
});
export type SpreadsheetSheet = z.infer<typeof spreadsheetSheetSchema>;

export const importSpreadsheetSchema = z.object({
  scope: financeScopeSchema.default('personal'),
  sheets: z.array(spreadsheetSheetSchema).min(1, 'Pelo menos uma aba mensal deve ser informada'),
});
export type ImportSpreadsheetInput = z.input<typeof importSpreadsheetSchema>;

export type ExportSpreadsheetResponse = {
  sheets: SpreadsheetSheet[];
};

export type ImportSpreadsheetResult = {
  importedMonths: string[];
  totalTransactions: number;
  createdCategories: number;
  updatedBudgets: number;
  updatedDebts?: number;
};

// ==========================================
// BACKUP & RESTAURAÇÃO JSON COMPLETO (8 TABELAS)
// ==========================================

export const recurringBillSkipBackupSchema = z.object({
  id: z.string().uuid(),
  recurringBillId: z.string().uuid(),
  monthYear: z.string().regex(monthYearRegex),
  createdAt: z.string(),
});

export const backupTablesDataSchema = z.object({
  members: z.array(memberSchema).default([]),
  costCenters: z.array(costCenterSchema).default([]),
  categories: z.array(categorySchema).default([]),
  budgets: z
    .array(
      budgetSchema.extend({
        id: z.string().uuid(),
        createdAt: z.string(),
      }),
    )
    .default([]),
  recurringBills: z
    .array(
      z.object({
        id: z.string().uuid(),
        title: z.string(),
        categoryId: z.string().uuid().nullable(),
        scope: financeScopeSchema,
        expectedAmount: z.number().int(),
        dueDay: z.number().int(),
        isActive: z.boolean(),
        createdAt: z.string(),
      }),
    )
    .default([]),
  recurringBillSkips: z.array(recurringBillSkipBackupSchema).default([]),
  debts: z
    .array(
      z.object({
        id: z.string().uuid(),
        title: z.string(),
        creditor: z.string(),
        categoryId: z.string().uuid().nullable(),
        scope: financeScopeSchema,
        type: financeDebtTypeSchema,
        installmentAmount: z.number().int(),
        totalInstallments: z.number().int(),
        paidInstallments: z.number().int(),
        totalAmount: z.number().int().nullable().optional(),
        paidAmount: z.number().int().default(0),
        interestRateMonthlyBps: z.number().int().nullable().optional(),
        amortizationSystem: amortizationSystemSchema.default('none'),
        startMonthYear: z.string(),
        dueDay: z.number().int(),
        notes: z.string().nullable().optional(),
        isActive: z.boolean(),
        createdAt: z.string(),
      }),
    )
    .default([]),
  transactions: z.array(transactionSchema).default([]),
});
export type BackupTablesData = z.infer<typeof backupTablesDataSchema>;

export const backupDataSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  data: backupTablesDataSchema,
});
export type BackupData = z.infer<typeof backupDataSchema>;

export const restoreBackupSchema = z.object({
  mode: z.enum(['replace', 'merge']),
  backup: backupDataSchema,
});
export type RestoreBackupInput = z.infer<typeof restoreBackupSchema>;

// ==========================================
// INTEGRAÇÃO COM CALENDÁRIO (ONDA 4)
// ==========================================

export const calendarBillItemSchema = z.object({
  id: z.string(),
  billId: z.string().uuid(),
  title: z.string(),
  categoryName: z.string(),
  categoryColor: z.string(),
  scope: financeScopeSchema,
  dueDate: z.string(),
  monthYear: z.string(),
  dueDay: z.number().int(),
  expectedAmount: z.number().int(),
  paidAmount: z.number().int().optional(),
  paidAt: z.string().optional(),
  paidTransactionId: z.string().uuid().optional(),
  status: z.enum(['pending', 'paid', 'skipped']),
});
export type CalendarBillItem = z.infer<typeof calendarBillItemSchema>;
