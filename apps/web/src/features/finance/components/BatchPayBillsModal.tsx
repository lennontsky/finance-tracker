import { useEffect, useState } from 'react';
import type { Member, PaymentMethod, RecurringBill } from '@finance-tracker/shared';
import { getTodayDateString } from '@finance-tracker/shared';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { formatCentsToBRL } from '../../../lib/currency';
import { getEffectiveBillAmount } from '../lib/payment-simulator';

type BatchPayBillsModalProps = {
  open: boolean;
  onClose: () => void;
  bills: RecurringBill[];
  adjustedAmounts: Record<string, number>;
  monthYear: string;
  members: Member[];
  isSubmitting?: boolean;
  onConfirmBatch: (
    items: Array<{
      id: string;
      data: {
        actualAmount: number;
        paymentMethod: PaymentMethod;
        memberId: string | null;
        monthYear: string;
        paidAt: string;
      };
    }>,
  ) => Promise<void>;
};

/**
 * Modal de confirmação para quitar em lote todas as contas selecionadas na simulação.
 */
export function BatchPayBillsModal({
  open,
  onClose,
  bills,
  adjustedAmounts,
  monthYear,
  members,
  isSubmitting = false,
  onConfirmBatch,
}: BatchPayBillsModalProps) {
  const [payDate, setPayDate] = useState(() => getTodayDateString());
  const [payMemberId, setPayMemberId] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('pix');

  useEffect(() => {
    if (!open) return;
    setPayDate(getTodayDateString());
    setPayMemberId(members[0]?.id || '');
    setPayMethod('pix');
  }, [open, members]);

  const totalCents = bills.reduce(
    (sum, bill) => sum + getEffectiveBillAmount(bill, adjustedAmounts),
    0,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (bills.length === 0) return;

    await onConfirmBatch(
      bills.map((bill) => ({
        id: bill.id,
        data: {
          actualAmount: getEffectiveBillAmount(bill, adjustedAmounts),
          paymentMethod: payMethod,
          memberId: payMemberId || null,
          monthYear,
          paidAt: payDate,
        },
      })),
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Quitar ${bills.length} ${bills.length === 1 ? 'Conta Selecionada' : 'Contas Selecionadas'}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
          {bills.map((bill) => {
            const effective = getEffectiveBillAmount(bill, adjustedAmounts);
            const wasAdjusted =
              adjustedAmounts[bill.id] !== undefined &&
              adjustedAmounts[bill.id] !== bill.expectedAmount;

            return (
              <div
                key={bill.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {bill.title}
                  </span>
                  {wasAdjusted && (
                    <span className="ml-2 text-[11px] text-emerald-600 dark:text-emerald-400">
                      (valor ajustado)
                    </span>
                  )}
                </div>
                <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCentsToBRL(effective)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm font-bold dark:border-slate-800">
          <span>Total a lançar no extrato</span>
          <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCentsToBRL(totalCents)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Data*
            </label>
            <input
              type="date"
              required
              max={getTodayDateString()}
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Quem pagou?
            </label>
            <select
              value={payMemberId}
              onChange={(e) => setPayMemberId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">Família</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Meio
            </label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="pix">Pix</option>
              <option value="debit_card">Cartão de Débito</option>
              <option value="credit_card">Cartão de Crédito</option>
              <option value="cash">Dinheiro</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting || bills.length === 0}>
            {isSubmitting ? 'Quitando...' : 'Confirmar Tudo'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
