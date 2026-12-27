import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  CalendarClock,
  Wallet,
} from 'lucide-react';
import type { FinanceScope, FinanceSummary } from '@finance-tracker/shared';
import { Card } from '../../../components/ui/Card';
import { formatCentsToBRL } from '../../../lib/currency';

type FinanceSummaryCardsProps = {
  summary: FinanceSummary;
  scope: FinanceScope;
};

export function FinanceSummaryCards({ summary, scope }: FinanceSummaryCardsProps) {
  const isBusiness = scope === 'business';
  const isPositive = summary.balance >= 0;
  const displayIncome = isBusiness
    ? summary.totalIncome
    : summary.totalIncome > 0
      ? summary.totalIncome
      : summary.plannedIncome;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isBusiness ? 'Saldo do Mês (PJ)' : 'Saldo Disponível'}
          </span>
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              isPositive
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                : 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
            }`}
          >
            <Wallet className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2">
          <p
            className={`text-xl font-bold tracking-tight sm:text-2xl ${
              isPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCentsToBRL(summary.balance)}
          </p>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            {isBusiness
              ? 'Entradas PJ - Saídas PJ'
              : summary.memberId
                ? 'Entradas - Saídas do membro'
                : 'Renda - Despesas - A Vencer'}
          </span>
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isBusiness ? 'Entradas PJ (+)' : 'Receitas (+)'}
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
            <ArrowDownLeft className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2">
          <p className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
            {formatCentsToBRL(displayIncome)}
          </p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
            {isBusiness
              ? 'Faturamento no mês'
              : summary.totalIncome > 0
                ? 'Entradas realizadas'
                : summary.plannedIncome > 0
                  ? 'Renda prevista no plano'
                  : 'Nenhuma entrada'}
          </span>
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isBusiness ? 'Saídas PJ (-)' : 'Despesas (-)'}
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2">
          <p className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
            {formatCentsToBRL(summary.totalExpenses)}
          </p>
          <span className="text-[11px] text-rose-600 dark:text-rose-400">
            {isBusiness ? 'Impostos, encargos e retiradas' : 'Gastos realizados no mês'}
          </span>
        </div>
      </Card>

      {isBusiness ? (
        <Card className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Retirado para PF
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
              {formatCentsToBRL(summary.totalWithdrawals)}
            </p>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400">
              Pró-labore / Lucros transferidos
            </span>
          </div>
        </Card>
      ) : (
        <Card className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Contas a Vencer
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
              {formatCentsToBRL(summary.pendingBillsAmount)}
            </p>
            <span className="text-[11px] text-amber-600 dark:text-amber-400">
              {summary.pendingBillsCount}{' '}
              {summary.pendingBillsCount === 1 ? 'conta pendente' : 'contas pendentes'}
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}
