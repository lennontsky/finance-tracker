import { Button } from '../../../components/ui/Button';
import { formatCentsToBRL } from '../../../lib/currency';
import type { SimulationBalanceMode, SimulationMetrics } from '../lib/payment-simulator';

type PaymentSimulatorHeroProps = {
  metrics: SimulationMetrics;
  balanceMode: SimulationBalanceMode;
  customBaseInput: string;
  onBalanceModeChange: (mode: SimulationBalanceMode) => void;
  onCustomBaseInputChange: (raw: string) => void;
  onSelectWhatFits: () => void;
  onClearSelection: () => void;
  onOpenBatchPay: () => void;
  onExit: () => void;
  isInsideModal?: boolean;
};

/**
 * Painel Hero de destaque que sobrescreve os 4 KPIs principais quando o Modo Simulação
 * está ativo na Visão Geral (ou no topo do Modal Amplo de Simulação).
 */
export function PaymentSimulatorHero({
  metrics,
  balanceMode,
  customBaseInput,
  onBalanceModeChange,
  onCustomBaseInputChange,
  onSelectWhatFits,
  onClearSelection,
  onOpenBatchPay,
  onExit,
  isInsideModal = false,
}: PaymentSimulatorHeroProps) {
  const isPositiveLeftover = metrics.leftoverCents >= 0;
  const barColor = !isPositiveLeftover
    ? 'bg-rose-500'
    : metrics.commitmentPct >= 85
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <section
      aria-label="Painel do Modo Simulação"
      className="space-y-3 rounded-2xl border-2 border-emerald-500/80 bg-gradient-to-b from-emerald-50/70 to-white p-4 shadow-md dark:border-emerald-500/50 dark:from-emerald-950/35 dark:to-slate-900"
    >
      {/* Cabeçalho: badge, seletor de base e ações */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            Modo Simulação Ativo
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Base de cálculo:
          </span>

          <div className="inline-flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onBalanceModeChange('projected')}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                balanceMode === 'projected'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              Projetado ({formatCentsToBRL(metrics.projectedBaseCents)})
            </button>
            <button
              type="button"
              onClick={() => onBalanceModeChange('cash')}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                balanceMode === 'cash'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              Caixa Atual ({formatCentsToBRL(metrics.cashBaseCents)})
            </button>
            <button
              type="button"
              onClick={() => onBalanceModeChange('custom')}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                balanceMode === 'custom'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              Tenho hoje
            </button>

            {balanceMode === 'custom' && (
              <label className="ml-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span>R$</span>
                <input
                  type="text"
                  aria-label="Valor disponível hoje"
                  value={customBaseInput}
                  onChange={(e) => onCustomBaseInputChange(e.target.value)}
                  className="w-24 rounded-md border border-emerald-500 bg-white px-2 py-1 text-xs font-bold tabular-nums text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-slate-100"
                />
              </label>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" onClick={onSelectWhatFits}>
            Cabe no saldo
          </Button>
          <Button type="button" variant="secondary" onClick={onClearSelection}>
            Limpar
          </Button>
          <Button
            type="button"
            disabled={metrics.selectedBills.length === 0}
            onClick={onOpenBatchPay}
          >
            Pagar selecionadas ({metrics.selectedBills.length})
          </Button>
          <Button type="button" variant="ghost" onClick={onExit}>
            {isInsideModal ? 'Fechar' : 'Sair da simulação'}
          </Button>
        </div>
      </div>

      {/* 4 KPIs Sobrescritos */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          className={`rounded-xl border bg-white p-3.5 dark:bg-slate-900 ${
            isPositiveLeftover
              ? 'border-emerald-300 dark:border-emerald-800'
              : 'border-rose-300 dark:border-rose-800'
          }`}
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isPositiveLeftover ? 'Saldo Simulado (Sobra)' : 'Déficit na Simulação'}
          </span>
          <p
            className={`mt-1 text-xl font-bold tabular-nums sm:text-2xl ${
              isPositiveLeftover
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCentsToBRL(metrics.leftoverCents)}
          </p>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Base {formatCentsToBRL(metrics.activeBaseCents)} −{' '}
            {formatCentsToBRL(metrics.selectedSumCents)}
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Selecionadas p/ Pagar
          </span>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-600 sm:text-2xl dark:text-emerald-400">
            {formatCentsToBRL(metrics.selectedSumCents)}
          </p>
          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {metrics.selectedBills.length} de {metrics.pendingBills.length} contas marcadas
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Despesas (Simuladas)
          </span>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl dark:text-slate-100">
            {formatCentsToBRL(metrics.simulatedExpensesCents)}
          </p>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Já pagas + seleção atual
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Restante a Vencer
          </span>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl dark:text-slate-100">
            {formatCentsToBRL(metrics.remainingSumCents)}
          </p>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {metrics.unselectedBills.length} contas fora (antes:{' '}
            {formatCentsToBRL(metrics.pendingSumCents)})
          </span>
        </div>
      </div>

      {/* Barra proporcional de comprometimento */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-300">
            Comprometimento da base escolhida
          </span>
          <span
            className={`font-bold tabular-nums ${
              !isPositiveLeftover
                ? 'text-rose-600 dark:text-rose-400'
                : metrics.commitmentPct >= 85
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {metrics.activeBaseCents > 0
              ? `${metrics.commitmentPct}% comprometido`
              : 'Base zerada'}
            {!isPositiveLeftover
              ? ` • Faltam ${formatCentsToBRL(Math.abs(metrics.leftoverCents))}`
              : ''}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-200 ${barColor}`}
            style={{ width: `${Math.min(100, Math.max(0, metrics.commitmentPct))}%` }}
          />
        </div>
      </div>
    </section>
  );
}
