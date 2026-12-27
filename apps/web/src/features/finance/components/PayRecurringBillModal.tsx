import { useEffect, useState } from 'react';
import type { Member, PaymentMethod, RecurringBill } from '@finance-tracker/shared';
import { getTodayDateString } from '@finance-tracker/shared';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { formatCentsToBRL, parseBRLInputToCents } from '../../../lib/currency';

type PayRecurringBillModalProps = {
  bill: RecurringBill | null;
  initialAmountCents?: number;
  monthYear: string;
  members: Member[];
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    billId: string;
    actualAmount: number;
    paymentMethod: PaymentMethod;
    memberId: string | null;
    monthYear: string;
    paidAt: string;
  }) => Promise<void>;
};

/**
 * Modal de quitação individual de conta fixa já preenchido com o valor final simulado (quando houver).
 */
export function PayRecurringBillModal({
  bill,
  initialAmountCents,
  monthYear,
  members,
  isSubmitting = false,
  onClose,
  onConfirm,
}: PayRecurringBillModalProps) {
  const [payAmountStr, setPayAmountStr] = useState('');
  const [payMemberId, setPayMemberId] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('pix');
  const [payDate, setPayDate] = useState(() => getTodayDateString());

  useEffect(() => {
    if (!bill) return;
    const initial = initialAmountCents ?? bill.expectedAmount;
    setPayAmountStr((initial / 100).toFixed(2).replace('.', ','));
    setPayMemberId(members[0]?.id || '');
    setPayMethod('pix');
    setPayDate(getTodayDateString());
  }, [bill, initialAmountCents, members]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bill) return;
    const actualAmount = parseBRLInputToCents(payAmountStr);
    if (actualAmount <= 0) return;

    await onConfirm({
      billId: bill.id,
      actualAmount,
      paymentMethod: payMethod,
      memberId: payMemberId || null,
      monthYear,
      paidAt: payDate,
    });
  }

  const hasAdjustedInitial =
    Boolean(bill) &&
    initialAmountCents !== undefined &&
    bill !== null &&
    initialAmountCents !== bill.expectedAmount;

  return (
    <Modal
      open={Boolean(bill)}
      onClose={onClose}
      title={`Quitar Conta Fixa: ${bill?.title || ''}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {hasAdjustedInitial && bill && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
            Pré-preenchido com o valor final ajustado na simulação (previsto padrão:{' '}
            <strong>{formatCentsToBRL(bill.expectedAmount)}</strong>).
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Valor Pago (R$)*
            </label>
            <input
              type="text"
              required
              value={payAmountStr}
              onChange={(e) => setPayAmountStr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base font-bold dark:border-slate-700 dark:bg-slate-950"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Data do Pagamento*
            </label>
            <input
              type="date"
              required
              max={getTodayDateString()}
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Quem pagou?
            </label>
            <select
              value={payMemberId}
              onChange={(e) => setPayMemberId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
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
              Meio de Pagamento
            </label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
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
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Quitando...' : 'Confirmar Pagamento'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
