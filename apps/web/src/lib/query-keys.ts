import type { FinanceScope } from '@finance-tracker/shared';

export const queryKeys = {
  members: ['members'] as const,
  costCenters: ['cost-centers'] as const,
  categories: (scope: FinanceScope) => ['categories', scope] as const,
  transactions: (params: {
    monthYear: string;
    scope: FinanceScope;
    memberId?: string | null;
  }) => ['transactions', params] as const,
  recurringBills: (monthYear: string, scope: FinanceScope) =>
    ['recurring-bills', monthYear, scope] as const,
  debts: (monthYear: string, scope: FinanceScope) => ['debts', monthYear, scope] as const,
  debtSchedule: (monthYear: string, scope: FinanceScope) =>
    ['debts', 'schedule', monthYear, scope] as const,
  budget: (monthYear: string, scope: FinanceScope) => ['budget', monthYear, scope] as const,
  summary: (monthYear: string, scope: FinanceScope, memberId?: string | null) =>
    ['summary', monthYear, scope, memberId ?? 'all'] as const,
};
