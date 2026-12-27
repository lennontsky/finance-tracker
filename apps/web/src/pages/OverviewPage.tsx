import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Category, RecurringBill, Transaction } from '@finance-tracker/shared';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { useCinematicEffects } from '../contexts/CinematicEffectsContext';
import { useFinanceFilter } from '../contexts/FinanceFilterContext';
import { usePaymentSimulator } from '../contexts/PaymentSimulatorContext';
import { FinanceSummaryCards } from '../features/finance/components/FinanceSummaryCards';
import { PayRecurringBillModal } from '../features/finance/components/PayRecurringBillModal';
import { PaymentSimulatorHero } from '../features/finance/components/PaymentSimulatorHero';
import { RecurringBillRow } from '../features/finance/components/RecurringBillRow';
import { TransactionHistory } from '../features/finance/components/TransactionHistory';
import {
  useBudget,
  useCategories,
  useCostCenters,
  useFinanceMutations,
  useFinanceSummary,
  useMembers,
  useRecurringBills,
  useTransactions,
} from '../features/finance/hooks/useFinanceData';
import {
  computeSimulationMetrics,
  isBillPending,
  pickBillIdsThatFit,
} from '../features/finance/lib/payment-simulator';
import { formatCentsToBRL, parseBRLInputToCents } from '../lib/currency';

type OverviewPageProps = {
  onEditTransaction: (tx: Transaction) => void;
};

export function OverviewPage({ onEditTransaction }: OverviewPageProps) {
  const { monthYear, selectedMemberId } = useFinanceFilter();
  const memberFilter = selectedMemberId !== 'all' ? selectedMemberId : null;
  const simulator = usePaymentSimulator();
  const { triggerEffect, triggerCelebrationSalvo } = useCinematicEffects();
  const heroSentinelRef = useRef<HTMLDivElement | null>(null);

  const { data: categories = [] } = useCategories('personal');
  const { data: members = [] } = useMembers();
  const { data: costCenters = [] } = useCostCenters();
  const { data: transactions = [] } = useTransactions(monthYear, 'personal', memberFilter);
  const { data: recurringBills = [] } = useRecurringBills(monthYear, 'personal');
  const { data: budget } = useBudget(monthYear, 'personal');
  const { data: summary } = useFinanceSummary(monthYear, 'personal', memberFilter);
  const mutations = useFinanceMutations();

  const [editingCapCat, setEditingCapCat] = useState<Category | null>(null);
  const [capInput, setCapInput] = useState('');

  const [payingBillState, setPayingBillState] = useState<{
    bill: RecurringBill;
    effectiveAmount: number;
  } | null>(null);

  useEffect(() => {
    if (!simulator.isActive) {
      simulator.setHeroScrolledOut(false);
      return;
    }

    const el = heroSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const scrolledOut = !entry.isIntersecting && entry.boundingClientRect.top < 80;
        simulator.setHeroScrolledOut(scrolledOut);
      },
      { threshold: 0 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      simulator.setHeroScrolledOut(false);
    };
  }, [simulator.isActive, simulator.setHeroScrolledOut]);

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const budgetCaps = budget?.categoryCaps || {};
  const categoryExpenses = summary?.categoryExpenses || {};

  const safeSummary = summary || {
    monthYear,
    scope: 'personal' as const,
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

  const simMetrics = computeSimulationMetrics({
    bills: recurringBills,
    summary: safeSummary,
    selectedIds: simulator.selectedIds,
    adjustedAmounts: simulator.adjustedAmounts,
    balanceMode: simulator.balanceMode,
    customBaseCents: simulator.customBaseCents,
  });

  async function handleSaveCap(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCapCat) return;
    const newCap = parseBRLInputToCents(capInput);
    await mutations.saveBudget.mutateAsync({
      monthYear,
      scope: 'personal',
      data: {
        totalIncomeTarget: budget?.totalIncomeTarget || 0,
        categoryCaps: { ...budgetCaps, [editingCapCat.id]: newCap },
      },
    });
    setEditingCapCat(null);
  }

  function handleSelectWhatFits() {
    const fitted = pickBillIdsThatFit(
      simMetrics.pendingBills,
      simulator.adjustedAmounts,
      simMetrics.activeBaseCents,
    );
    simulator.setSelectedIds(fitted);
    simulator.setActive(true);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Visão Geral Familiar (PF)
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Acompanhamento de receitas, despesas, tetos por categoria e vencimentos do mês
        </p>
      </div>

      {simulator.isActive ? (
        <>
          <PaymentSimulatorHero
            metrics={simMetrics}
            balanceMode={simulator.balanceMode}
            customBaseInput={simulator.customBaseInput}
            onBalanceModeChange={simulator.setBalanceMode}
            onCustomBaseInputChange={simulator.setCustomBaseInput}
            onSelectWhatFits={handleSelectWhatFits}
            onClearSelection={simulator.clearSelection}
            onOpenBatchPay={() => simulator.setBatchPayModalOpen(true)}
            onExit={simulator.exitSimulation}
          />
          <div ref={heroSentinelRef} className="h-px w-full" aria-hidden="true" />
        </>
      ) : (
        <FinanceSummaryCards summary={safeSummary} scope="personal" />
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Progresso de Tetos */}
        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Tetos por Categoria
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Consumo mensal em relação ao planejamento
              </p>
            </div>
            <Link
              to="/planejamento"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
            >
              Planejar mês
            </Link>
          </div>

          <div className="space-y-3">
            {expenseCategories.map((cat) => {
              const spent = categoryExpenses[cat.id] || 0;
              const cap = budgetCaps[cat.id] || 0;
              const pct = cap > 0 ? Math.round((spent / cap) * 100) : 0;
              const barColor =
                pct >= 100 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';

              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {cat.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCapCat(cat);
                          setCapInput((cap / 100).toFixed(2).replace('.', ','));
                        }}
                        className="text-[11px] text-slate-400 hover:text-emerald-600 hover:underline"
                      >
                        editar teto
                      </button>
                    </div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {formatCentsToBRL(spent)} / {formatCentsToBRL(cap)} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Contas Fixas do Mês */}
        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Contas Fixas do Mês
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Quitação rápida com lançamento automático no extrato
              </p>
            </div>
            <Link
              to="/planejamento"
              className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Gerenciar
            </Link>
          </div>

          {recurringBills.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Nenhuma conta fixa cadastrada. Adicione em Planejamento.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recurringBills.map((bill) => (
                <RecurringBillRow
                  key={bill.id}
                  bill={bill}
                  isSelected={simulator.selectedIds.includes(bill.id)}
                  adjustedAmount={simulator.adjustedAmounts[bill.id]}
                  onToggleSelect={(id) => simulator.toggleBill(id, true)}
                  onAdjustAmount={simulator.setAdjustedAmount}
                  onPay={(targetBill, effectiveAmount) =>
                    setPayingBillState({ bill: targetBill, effectiveAmount })
                  }
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <TransactionHistory
        transactions={transactions}
        categories={categories}
        members={members}
        costCenters={costCenters}
        scope="personal"
        onEdit={onEditTransaction}
        onDelete={(id) => void mutations.deleteTransaction.mutateAsync(id)}
      />

      {/* Modal Editar Teto */}
      <Modal
        open={Boolean(editingCapCat)}
        onClose={() => setEditingCapCat(null)}
        title={`Teto Mensal: ${editingCapCat?.name || ''}`}
      >
        <form onSubmit={handleSaveCap} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Valor do Teto (R$)
            </label>
            <input
              type="text"
              required
              value={capInput}
              onChange={(e) => setCapInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base font-bold dark:border-slate-700 dark:bg-slate-950"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditingCapCat(null)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar Teto</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Pagar Conta Fixa */}
      <PayRecurringBillModal
        bill={payingBillState?.bill ?? null}
        initialAmountCents={payingBillState?.effectiveAmount}
        monthYear={monthYear}
        members={members}
        isSubmitting={mutations.payRecurringBill.isPending}
        onClose={() => setPayingBillState(null)}
        onConfirm={async ({ billId, ...data }) => {
          const pendingCountBefore = recurringBills.filter((b) => isBillPending(b)).length;
          await mutations.payRecurringBill.mutateAsync({ id: billId, data });
          simulator.pruneAfterPayment([billId]);
          setPayingBillState(null);
          if (pendingCountBefore <= 1) {
            triggerCelebrationSalvo();
          } else {
            triggerEffect('explosion');
          }
        }}
      />
    </div>
  );
}
