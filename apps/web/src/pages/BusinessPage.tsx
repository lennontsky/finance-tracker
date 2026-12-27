import { ArrowRightLeft } from 'lucide-react';
import { useState } from 'react';
import type { Transaction } from '@finance-tracker/shared';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useCinematicEffects } from '../contexts/CinematicEffectsContext';
import { useFinanceFilter } from '../contexts/FinanceFilterContext';
import { BusinessWithdrawalModal } from '../features/finance/components/BusinessWithdrawalModal';
import { FinanceSummaryCards } from '../features/finance/components/FinanceSummaryCards';
import { TransactionHistory } from '../features/finance/components/TransactionHistory';
import {
  useCategories,
  useCostCenters,
  useFinanceMutations,
  useFinanceSummary,
  useMembers,
  useTransactions,
} from '../features/finance/hooks/useFinanceData';
import { formatCentsToBRL } from '../lib/currency';

type BusinessPageProps = {
  onEditTransaction: (tx: Transaction) => void;
};

export function BusinessPage({ onEditTransaction }: BusinessPageProps) {
  const { monthYear, selectedMemberId } = useFinanceFilter();
  const { triggerEffect } = useCinematicEffects();
  const memberFilter = selectedMemberId !== 'all' ? selectedMemberId : null;

  const { data: bizCategories = [] } = useCategories('business');
  const { data: pfCategories = [] } = useCategories('personal');
  const { data: members = [] } = useMembers();
  const { data: costCenters = [] } = useCostCenters();
  const { data: transactions = [] } = useTransactions(monthYear, 'business', memberFilter);
  const { data: summary } = useFinanceSummary(monthYear, 'business', memberFilter);
  const mutations = useFinanceMutations();

  const [isWithdrawalOpen, setIsWithdrawalOpen] = useState(false);

  const bizExpenseCats = bizCategories.filter((c) => c.type === 'expense');
  const pfIncomeCats = pfCategories.filter((c) => c.type === 'income');

  const safeSummary = summary || {
    monthYear,
    scope: 'business' as const,
    totalIncome: 0,
    totalExpenses: 0,
    totalWithdrawals: 0,
    cashFlowBalance: 0,
    balance: 0,
    plannedIncome: 0,
    totalBudgetCaps: 0,
    plannedSavings: 0,
    budgetCaps: {},
    categoryExpenses: {},
    pendingBillsCount: 0,
    pendingBillsAmount: 0,
    pendingDebtsAmount: 0,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Caixa da Empresa (PJ)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Faturamento, impostos, encargos, despesas operacionais e retiradas para a PF
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setIsWithdrawalOpen(true)}
          data-testid="open-withdrawal-btn"
        >
          <ArrowRightLeft className="h-4 w-4" />
          <span>Retirar para PF</span>
        </Button>
      </div>

      <FinanceSummaryCards summary={safeSummary} scope="business" />

      <Card className="p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Saídas por Categoria (PJ)</h2>
            <p className="text-xs text-slate-500">
              Participação de impostos, encargos, contador e retiradas no mês
            </p>
          </div>
        </div>

        {bizExpenseCats.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">
            Nenhuma categoria de saída PJ cadastrada.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bizExpenseCats.map((cat) => {
              const spent = safeSummary.categoryExpenses[cat.id] || 0;
              const pct =
                safeSummary.totalExpenses > 0
                  ? Math.min(100, Math.round((spent / safeSummary.totalExpenses) * 100))
                  : 0;
              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{cat.name}</span>
                    <span className="font-bold">{formatCentsToBRL(spent)}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="mt-1 block text-[11px] text-slate-400">
                    {pct}% das saídas PJ
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <TransactionHistory
        transactions={transactions}
        categories={bizCategories}
        members={members}
        costCenters={costCenters}
        scope="business"
        onEdit={onEditTransaction}
        onDelete={(id) => void mutations.deleteTransaction.mutateAsync(id)}
      />

      <BusinessWithdrawalModal
        open={isWithdrawalOpen}
        onClose={() => setIsWithdrawalOpen(false)}
        businessExpenseCategories={bizExpenseCats}
        personalIncomeCategories={pfIncomeCats}
        members={members}
        onSave={async (data) => {
          const res = await mutations.createBusinessWithdrawal.mutateAsync(data);
          triggerEffect('cash_rain');
          return res;
        }}
      />
    </div>
  );
}
