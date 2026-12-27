import type {
  AmortizationScheduleItem,
  BackupData,
  Budget,
  Category,
  CostCenter,
  CreateBusinessWithdrawalInput,
  CreateCategoryInput,
  CreateCostCenterInput,
  CreateDebtInput,
  CreateMemberInput,
  CreateRecurringBillInput,
  CreateTransactionInput,
  Debt,
  ExportSpreadsheetResponse,
  FinanceScope,
  FinanceSummary,
  ImportSpreadsheetInput,
  ImportSpreadsheetResult,
  Member,
  PayDebtInstallmentInput,
  PayRecurringBillInput,
  RecurringBill,
  RestoreBackupInput,
  Transaction,
  UpdateBudgetInput,
  UpdateCategoryInput,
  UpdateCostCenterInput,
  UpdateDebtInput,
  UpdateDebtPaymentDateInput,
  UpdateMemberInput,
  UpdateRecurringBillInput,
  UpdateTransactionInput,
} from '@finance-tracker/shared';
import { api } from '../../../lib/api-client';

export const financeApi = {
  // Members & Cost Centers
  listMembers: (includeInactive = false) =>
    api.get<Member[]>(`/api/members${includeInactive ? '?includeInactive=true' : ''}`),
  createMember: (data: CreateMemberInput) => api.post<Member>('/api/members', data),
  updateMember: (id: string, data: UpdateMemberInput) =>
    api.patch<Member>(`/api/members/${id}`, data),
  deleteMember: (id: string) => api.delete(`/api/members/${id}`),

  listCostCenters: (includeInactive = false) =>
    api.get<CostCenter[]>(`/api/cost-centers${includeInactive ? '?includeInactive=true' : ''}`),
  createCostCenter: (data: CreateCostCenterInput) =>
    api.post<CostCenter>('/api/cost-centers', data),
  updateCostCenter: (id: string, data: UpdateCostCenterInput) =>
    api.patch<CostCenter>(`/api/cost-centers/${id}`, data),
  deleteCostCenter: (id: string) => api.delete(`/api/cost-centers/${id}`),

  // Categories
  listCategories: (scope: FinanceScope = 'personal') =>
    api.get<Category[]>(`/api/categories?scope=${encodeURIComponent(scope)}`),
  createCategory: (data: CreateCategoryInput) => api.post<Category>('/api/categories', data),
  updateCategory: (id: string, data: UpdateCategoryInput) =>
    api.patch<Category>(`/api/categories/${id}`, data),
  deleteCategory: (id: string) => api.delete(`/api/categories/${id}`),

  // Transactions & Withdrawals
  listTransactions: (filters: {
    monthYear?: string;
    scope?: FinanceScope;
    memberId?: string | null;
  }) => {
    const params = new URLSearchParams();
    if (filters.monthYear) params.set('monthYear', filters.monthYear);
    if (filters.scope) params.set('scope', filters.scope);
    if (filters.memberId) params.set('memberId', filters.memberId);
    const qs = params.toString();
    return api.get<Transaction[]>(`/api/transactions${qs ? `?${qs}` : ''}`);
  },
  createTransaction: (data: CreateTransactionInput) =>
    api.post<Transaction>('/api/transactions', data),
  updateTransaction: (id: string, data: UpdateTransactionInput) =>
    api.patch<Transaction>(`/api/transactions/${id}`, data),
  deleteTransaction: (id: string) => api.delete(`/api/transactions/${id}`),
  createBusinessWithdrawal: (data: CreateBusinessWithdrawalInput) =>
    api.post<{ businessTransaction: Transaction; personalTransaction: Transaction }>(
      '/api/business/withdrawals',
      data,
    ),

  // Recurring Bills
  listRecurringBills: (monthYear: string, scope: FinanceScope = 'personal') =>
    api.get<RecurringBill[]>(
      `/api/recurring-bills?monthYear=${encodeURIComponent(monthYear)}&scope=${encodeURIComponent(scope)}`,
    ),
  createRecurringBill: (data: CreateRecurringBillInput) =>
    api.post<RecurringBill>('/api/recurring-bills', data),
  updateRecurringBill: (id: string, data: UpdateRecurringBillInput) =>
    api.patch<RecurringBill>(`/api/recurring-bills/${id}`, data),
  deleteRecurringBill: (id: string) => api.delete(`/api/recurring-bills/${id}`),
  payRecurringBill: (id: string, data: PayRecurringBillInput) =>
    api.post<{ billId: string; paidAmount: number; transaction: Transaction }>(
      `/api/recurring-bills/${id}/pay`,
      data,
    ),
  toggleSkipRecurringBill: (id: string, data: { monthYear: string; skipped?: boolean }) =>
    api.post<{ recurringBillId: string; monthYear: string; skippedThisMonth: boolean }>(
      `/api/recurring-bills/${id}/toggle-skip`,
      data,
    ),

  // Debts
  listDebts: (monthYear: string, scope: FinanceScope = 'personal') =>
    api.get<Debt[]>(
      `/api/debts?monthYear=${encodeURIComponent(monthYear)}&scope=${encodeURIComponent(scope)}`,
    ),
  getDebtSchedule: (monthYear: string, scope: FinanceScope = 'personal') =>
    api.get<AmortizationScheduleItem[]>(
      `/api/debts/schedule?monthYear=${encodeURIComponent(monthYear)}&months=12&scope=${encodeURIComponent(scope)}`,
    ),
  createDebt: (data: CreateDebtInput) => api.post<Debt>('/api/debts', data),
  updateDebt: (id: string, data: UpdateDebtInput) => api.patch<Debt>(`/api/debts/${id}`, data),
  deleteDebt: (id: string) => api.delete(`/api/debts/${id}`),
  payDebtInstallment: (id: string, data: PayDebtInstallmentInput) =>
    api.post(`/api/debts/${id}/pay`, data),
  updateDebtPaymentDate: (
    debtId: string,
    transactionId: string,
    data: UpdateDebtPaymentDateInput,
  ) => api.patch(`/api/debts/${debtId}/payments/${transactionId}`, data),

  // Budgets & Summary
  getBudget: (monthYear: string, scope: FinanceScope = 'personal') =>
    api.get<Budget>(
      `/api/budgets/${encodeURIComponent(monthYear)}?scope=${encodeURIComponent(scope)}`,
    ),
  saveBudget: (
    monthYear: string,
    data: UpdateBudgetInput,
    scope: FinanceScope = 'personal',
  ) =>
    api.put<Budget>(
      `/api/budgets/${encodeURIComponent(monthYear)}?scope=${encodeURIComponent(scope)}`,
      data,
    ),
  getSummary: (
    monthYear: string,
    scope: FinanceScope = 'personal',
    memberId?: string | null,
  ) => {
    const params = new URLSearchParams({ scope });
    if (memberId) params.set('memberId', memberId);
    return api.get<FinanceSummary>(
      `/api/summary/${encodeURIComponent(monthYear)}?${params.toString()}`,
    );
  },

  // Spreadsheet & Backup
  exportSpreadsheet: (monthYear: string, scope: FinanceScope = 'personal') =>
    api.get<ExportSpreadsheetResponse>(
      `/api/spreadsheet/export?monthYear=${encodeURIComponent(monthYear)}&scope=${encodeURIComponent(scope)}`,
    ),
  importSpreadsheet: (data: ImportSpreadsheetInput) =>
    api.post<ImportSpreadsheetResult>('/api/spreadsheet/import', data),
  exportBackup: () => api.get<BackupData>('/api/backup'),
  restoreBackup: (data: RestoreBackupInput) =>
    api.post<{ mode: string; insertedCounts: Record<string, number> }>(
      '/api/backup/restore',
      data,
    ),
};
