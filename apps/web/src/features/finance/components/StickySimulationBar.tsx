import { ArrowUp } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { useFinanceFilter } from '../../../contexts/FinanceFilterContext';
import { usePaymentSimulator } from '../../../contexts/PaymentSimulatorContext';
import { formatCentsToBRL } from '../../../lib/currency';
import { useFinanceSummary, useRecurringBills } from '../hooks/useFinanceData';
import { computeSimulationMetrics } from '../lib/payment-simulator';

/**
 * Faixa compacta ancorada logo abaixo da barra superior quando o usuário rola a Visão Geral
 * para longe do painel completo do Modo Simulação.
 */
export function StickySimulationBar() {
  const location = useLocation();
  const { monthYear, selectedMemberId } = useFinanceFilter();
  const memberFilter = selectedMemberId !== 'all' ? selectedMemberId : null;
  const simulator = usePaymentSimulator();

  const shouldShow =
    location.pathname === '/' &&
    simulator.isActive &&
    simulator.isHeroScrolledOut &&
    !simulator.modalOpen;

  const { data: bills = [] } = useRecurringBills(monthYear, 'personal');
  const { data: summary } = useFinanceSummary(monthYear, 'personal', memberFilter);

  if (!shouldShow) return null;

  const metrics = computeSimulationMetrics({
    bills,
    summary,
    selectedIds: simulator.selectedIds,
    adjustedAmounts: simulator.adjustedAmounts,
    balanceMode: simulator.balanceMode,
    customBaseCents: simulator.customBaseCents,
  });

  const isPositive = metrics.leftoverCents >= 0;
  const barColor = !isPositive
    ? 'bg-rose-500'
    : metrics.commitmentPct >= 85
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <div
      data-testid="sticky-simulation-bar"
      className="border-b-2 border-emerald-500/80 bg-emerald-50/95 backdrop-blur-md shadow-md dark:border-emerald-500/50 dark:bg-slate-900/95"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-600 dark:text-slate-300">Sobra Simulada:</span>
            <span
              className={`text-sm font-bold tabular-nums ${
                isPositive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCentsToBRL(metrics.leftoverCents)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400">Selecionadas:</span>
            <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {formatCentsToBRL(metrics.selectedSumCents)} ({metrics.selectedBills.length})
            </span>
          </div>

          <div className="hidden items-center gap-1.5 sm:flex">
            <span className="text-slate-500 dark:text-slate-400">Restante:</span>
            <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
              {formatCentsToBRL(metrics.remainingSumCents)} ({metrics.unselectedBills.length})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            disabled={metrics.selectedBills.length === 0}
            onClick={() => simulator.setBatchPayModalOpen(true)}
          >
            Pagar ({metrics.selectedBills.length})
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>Topo</span>
          </Button>
        </div>
      </div>

      <div className="h-1 w-full bg-slate-200 dark:bg-slate-800">
        <div
          className={`h-full transition-all duration-200 ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(0, metrics.commitmentPct))}%` }}
        />
      </div>
    </div>
  );
}
