import { useState } from 'react';
import type { RecurringBill } from '@finance-tracker/shared';
import { Modal } from '../../../components/ui/Modal';
import { useCinematicEffects } from '../../../contexts/CinematicEffectsContext';
import { useFinanceFilter } from '../../../contexts/FinanceFilterContext';
import { usePaymentSimulator } from '../../../contexts/PaymentSimulatorContext';
import {
  useFinanceMutations,
  useFinanceSummary,
  useMembers,
  useRecurringBills,
} from '../hooks/useFinanceData';
import {
  computeSimulationMetrics,
  isBillPending,
  pickBillIdsThatFit,
} from '../lib/payment-simulator';
import { PayRecurringBillModal } from './PayRecurringBillModal';
import { PaymentSimulatorHero } from './PaymentSimulatorHero';
import { RecurringBillRow } from './RecurringBillRow';

/**
 * Modal amplo de simulação acionado pelo botão "Simular" no cabeçalho quando o usuário
 * está em outras páginas PF (como Planejamento ou Dívidas).
 */
export function PaymentSimulatorModal() {
  const { monthYear, selectedMemberId } = useFinanceFilter();
  const memberFilter = selectedMemberId !== 'all' ? selectedMemberId : null;
  const simulator = usePaymentSimulator();
  const { triggerEffect, triggerCelebrationSalvo } = useCinematicEffects();
  const mutations = useFinanceMutations();

  const { data: bills = [] } = useRecurringBills(monthYear, 'personal');
  const { data: summary } = useFinanceSummary(monthYear, 'personal', memberFilter);
  const { data: members = [] } = useMembers();

  const [payingBillState, setPayingBillState] = useState<{
    bill: RecurringBill;
    effectiveAmount: number;
  } | null>(null);

  const metrics = computeSimulationMetrics({
    bills,
    summary,
    selectedIds: simulator.selectedIds,
    adjustedAmounts: simulator.adjustedAmounts,
    balanceMode: simulator.balanceMode,
    customBaseCents: simulator.customBaseCents,
  });

  function handleSelectWhatFits() {
    const fitted = pickBillIdsThatFit(
      metrics.pendingBills,
      simulator.adjustedAmounts,
      metrics.activeBaseCents,
    );
    simulator.setSelectedIds(fitted);
  }

  return (
    <>
      <Modal
        open={simulator.modalOpen}
        onClose={() => simulator.setModalOpen(false)}
        title={`Simulador de Pagamentos (${monthYear})`}
        maxWidthClass="max-w-4xl"
      >
        <div className="space-y-4">
          <PaymentSimulatorHero
            metrics={metrics}
            balanceMode={simulator.balanceMode}
            customBaseInput={simulator.customBaseInput}
            onBalanceModeChange={simulator.setBalanceMode}
            onCustomBaseInputChange={simulator.setCustomBaseInput}
            onSelectWhatFits={handleSelectWhatFits}
            onClearSelection={simulator.clearSelection}
            onOpenBatchPay={() => simulator.setBatchPayModalOpen(true)}
            onExit={() => simulator.setModalOpen(false)}
            isInsideModal
          />

          {bills.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Nenhuma conta fixa cadastrada para este mês.
            </p>
          ) : (
            <div className="space-y-2.5">
              {bills.map((bill) => (
                <RecurringBillRow
                  key={bill.id}
                  bill={bill}
                  isSelected={simulator.selectedIds.includes(bill.id)}
                  adjustedAmount={simulator.adjustedAmounts[bill.id]}
                  onToggleSelect={(id) => simulator.toggleBill(id, false)}
                  onAdjustAmount={simulator.setAdjustedAmount}
                  onPay={(targetBill, effectiveAmount) =>
                    setPayingBillState({ bill: targetBill, effectiveAmount })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </Modal>

      <PayRecurringBillModal
        bill={payingBillState?.bill ?? null}
        initialAmountCents={payingBillState?.effectiveAmount}
        monthYear={monthYear}
        members={members}
        isSubmitting={mutations.payRecurringBill.isPending}
        onClose={() => setPayingBillState(null)}
        onConfirm={async ({ billId, ...data }) => {
          const pendingCountBefore = bills.filter((b) => isBillPending(b)).length;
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
    </>
  );
}
