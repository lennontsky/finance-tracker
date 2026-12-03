import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateBusinessWithdrawalInput,
  CreateCategoryInput,
  CreateCostCenterInput,
  CreateDebtInput,
  CreateMemberInput,
  CreateRecurringBillInput,
  CreateTransactionInput,
  FinanceScope,
  ImportSpreadsheetInput,
  PayDebtInstallmentInput,
  PayRecurringBillInput,
  RestoreBackupInput,
  UpdateBudgetInput,
  UpdateCategoryInput,
  UpdateCostCenterInput,
  UpdateDebtInput,
  UpdateDebtPaymentDateInput,
  UpdateMemberInput,
  UpdateRecurringBillInput,
  UpdateTransactionInput,
} from '@finance-tracker/shared';
import { queryKeys } from '../../../lib/query-keys';
import { financeApi } from '../api/financeApi';

export function useMembers(includeInactive = false) {
  return useQuery({
    queryKey: [...queryKeys.members, includeInactive],
    queryFn: () => financeApi.listMembers(includeInactive),
  });
}

export function useCostCenters(includeInactive = false) {
  return useQuery({
    queryKey: [...queryKeys.costCenters, includeInactive],
    queryFn: () => financeApi.listCostCenters(includeInactive),
  });
}

export function useCategories(scope: FinanceScope = 'personal') {
  return useQuery({
    queryKey: queryKeys.categories(scope),
    queryFn: () => financeApi.listCategories(scope),
  });
}

export function useTransactions(
  monthYear: string,
  scope: FinanceScope = 'personal',
  memberId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.transactions({ monthYear, scope, memberId }),
    queryFn: () =>
      financeApi.listTransactions({
        monthYear,
        scope,
        memberId: memberId && memberId !== 'all' ? memberId : null,
      }),
  });
}

export function useRecurringBills(monthYear: string, scope: FinanceScope = 'personal') {
  return useQuery({
    queryKey: queryKeys.recurringBills(monthYear, scope),
    queryFn: () => financeApi.listRecurringBills(monthYear, scope),
  });
}

export function useDebts(monthYear: string, scope: FinanceScope = 'personal') {
  return useQuery({
    queryKey: queryKeys.debts(monthYear, scope),
    queryFn: () => financeApi.listDebts(monthYear, scope),
  });
}

export function useDebtSchedule(monthYear: string, scope: FinanceScope = 'personal') {
  return useQuery({
    queryKey: queryKeys.debtSchedule(monthYear, scope),
    queryFn: () => financeApi.getDebtSchedule(monthYear, scope),
  });
}

export function useBudget(monthYear: string, scope: FinanceScope = 'personal') {
  return useQuery({
    queryKey: queryKeys.budget(monthYear, scope),
    queryFn: () => financeApi.getBudget(monthYear, scope),
  });
}

export function useFinanceSummary(
  monthYear: string,
  scope: FinanceScope = 'personal',
  memberId?: string | null,
) {
  const effectiveMember = memberId && memberId !== 'all' ? memberId : null;
  return useQuery({
    queryKey: queryKeys.summary(monthYear, scope, effectiveMember),
    queryFn: () => financeApi.getSummary(monthYear, scope, effectiveMember),
  });
}

export function useFinanceMutations() {
  const qc = useQueryClient();

  const invalidateFinance = () => {
    void qc.invalidateQueries({ queryKey: ['transactions'] });
    void qc.invalidateQueries({ queryKey: ['summary'] });
    void qc.invalidateQueries({ queryKey: ['recurring-bills'] });
    void qc.invalidateQueries({ queryKey: ['debts'] });
    void qc.invalidateQueries({ queryKey: ['budget'] });
  };

  return {
    createMember: useMutation({
      mutationFn: (data: CreateMemberInput) => financeApi.createMember(data),
      onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.members }),
    }),
    updateMember: useMutation({
      mutationFn: ({ id, data }: { id: string; data: UpdateMemberInput }) =>
        financeApi.updateMember(id, data),
      onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.members }),
    }),
    deleteMember: useMutation({
      mutationFn: (id: string) => financeApi.deleteMember(id),
      onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.members }),
    }),

    createCostCenter: useMutation({
      mutationFn: (data: CreateCostCenterInput) => financeApi.createCostCenter(data),
      onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.costCenters }),
    }),
    updateCostCenter: useMutation({
      mutationFn: ({ id, data }: { id: string; data: UpdateCostCenterInput }) =>
        financeApi.updateCostCenter(id, data),
      onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.costCenters }),
    }),
    deleteCostCenter: useMutation({
      mutationFn: (id: string) => financeApi.deleteCostCenter(id),
      onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.costCenters }),
    }),

    createCategory: useMutation({
      mutationFn: (data: CreateCategoryInput) => financeApi.createCategory(data),
      onSuccess: () => void qc.invalidateQueries({ queryKey: ['categories'] }),
    }),
    updateCategory: useMutation({
      mutationFn: ({ id, data }: { id: string; data: UpdateCategoryInput }) =>
        financeApi.updateCategory(id, data),
      onSuccess: () => void qc.invalidateQueries({ queryKey: ['categories'] }),
    }),
    deleteCategory: useMutation({
      mutationFn: (id: string) => financeApi.deleteCategory(id),
      onSuccess: () => void qc.invalidateQueries({ queryKey: ['categories'] }),
    }),

    createTransaction: useMutation({
      mutationFn: (data: CreateTransactionInput) => financeApi.createTransaction(data),
      onSuccess: invalidateFinance,
    }),
    updateTransaction: useMutation({
      mutationFn: ({ id, data }: { id: string; data: UpdateTransactionInput }) =>
        financeApi.updateTransaction(id, data),
      onSuccess: invalidateFinance,
    }),
    deleteTransaction: useMutation({
      mutationFn: (id: string) => financeApi.deleteTransaction(id),
      onSuccess: invalidateFinance,
    }),
    createBusinessWithdrawal: useMutation({
      mutationFn: (data: CreateBusinessWithdrawalInput) =>
        financeApi.createBusinessWithdrawal(data),
      onSuccess: invalidateFinance,
    }),

    createRecurringBill: useMutation({
      mutationFn: (data: CreateRecurringBillInput) => financeApi.createRecurringBill(data),
      onSuccess: invalidateFinance,
    }),
    updateRecurringBill: useMutation({
      mutationFn: ({ id, data }: { id: string; data: UpdateRecurringBillInput }) =>
        financeApi.updateRecurringBill(id, data),
      onSuccess: invalidateFinance,
    }),
    deleteRecurringBill: useMutation({
      mutationFn: (id: string) => financeApi.deleteRecurringBill(id),
      onSuccess: invalidateFinance,
    }),
    payRecurringBill: useMutation({
      mutationFn: ({ id, data }: { id: string; data: PayRecurringBillInput }) =>
        financeApi.payRecurringBill(id, data),
      onSuccess: invalidateFinance,
    }),
    payRecurringBillsBatch: useMutation({
      mutationFn: async (items: Array<{ id: string; data: PayRecurringBillInput }>) => {
        const results = [];
        for (const item of items) {
          results.push(await financeApi.payRecurringBill(item.id, item.data));
        }
        return results;
      },
      onSuccess: invalidateFinance,
    }),
    toggleSkipRecurringBill: useMutation({
      mutationFn: ({ id, monthYear }: { id: string; monthYear: string }) =>
        financeApi.toggleSkipRecurringBill(id, { monthYear }),
      onSuccess: invalidateFinance,
    }),

    createDebt: useMutation({
      mutationFn: (data: CreateDebtInput) => financeApi.createDebt(data),
      onSuccess: invalidateFinance,
    }),
    updateDebt: useMutation({
      mutationFn: ({ id, data }: { id: string; data: UpdateDebtInput }) =>
        financeApi.updateDebt(id, data),
      onSuccess: invalidateFinance,
    }),
    deleteDebt: useMutation({
      mutationFn: (id: string) => financeApi.deleteDebt(id),
      onSuccess: invalidateFinance,
    }),
    payDebtInstallment: useMutation({
      mutationFn: ({ id, data }: { id: string; data: PayDebtInstallmentInput }) =>
        financeApi.payDebtInstallment(id, data),
      onSuccess: invalidateFinance,
    }),
    updateDebtPaymentDate: useMutation({
      mutationFn: ({
        debtId,
        transactionId,
        data,
      }: {
        debtId: string;
        transactionId: string;
        data: UpdateDebtPaymentDateInput;
      }) => financeApi.updateDebtPaymentDate(debtId, transactionId, data),
      onSuccess: invalidateFinance,
    }),

    saveBudget: useMutation({
      mutationFn: ({
        monthYear,
        data,
        scope = 'personal',
      }: {
        monthYear: string;
        data: UpdateBudgetInput;
        scope?: FinanceScope;
      }) => financeApi.saveBudget(monthYear, data, scope),
      onSuccess: invalidateFinance,
    }),

    importSpreadsheet: useMutation({
      mutationFn: (data: ImportSpreadsheetInput) => financeApi.importSpreadsheet(data),
      onSuccess: () => void qc.invalidateQueries(),
    }),

    restoreBackup: useMutation({
      mutationFn: (data: RestoreBackupInput) => financeApi.restoreBackup(data),
      onSuccess: () => void qc.invalidateQueries(),
    }),
  };
}
