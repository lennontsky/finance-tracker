import { CheckCircle2, Clock, MinusCircle } from 'lucide-react';
import { useState } from 'react';
import type { RecurringBill } from '@finance-tracker/shared';
import { Button } from '../../../components/ui/Button';
import { formatCentsToBRL, parseBRLInputToCents } from '../../../lib/currency';

type RecurringBillRowProps = {
  bill: RecurringBill;
  isSelected: boolean;
  adjustedAmount?: number;
  onToggleSelect: (billId: string) => void;
  onAdjustAmount: (billId: string, cents: number | null, expectedAmount: number) => void;
  onPay: (bill: RecurringBill, effectiveAmount: number) => void;
};

/**
 * Linha de conta fixa do mês com seleção para simulação, ajuste temporário de valor final
 * e botão individual de quitação.
 */
export function RecurringBillRow({
  bill,
  isSelected,
  adjustedAmount,
  onToggleSelect,
  onAdjustAmount,
  onPay,
}: RecurringBillRowProps) {
  const isPaid = bill.status === 'paid';
  const isSkipped = !isPaid && Boolean(bill.skippedThisMonth);
  const isPending = !isPaid && !isSkipped;

  const [isEditingAmount, setIsEditingAmount] = useState(false);
  const [amountInput, setAmountInput] = useState('');

  const effectiveAmount = adjustedAmount ?? bill.expectedAmount;
  const hasAdjustedAmount = isPending && adjustedAmount !== undefined && adjustedAmount !== bill.expectedAmount;

  function startEditing() {
    setAmountInput((effectiveAmount / 100).toFixed(2).replace('.', ','));
    setIsEditingAmount(true);
  }

  function commitAmountEdit() {
    const parsed = parseBRLInputToCents(amountInput);
    if (parsed > 0) {
      onAdjustAmount(bill.id, parsed, bill.expectedAmount);
    }
    setIsEditingAmount(false);
  }

  const containerClass = isPaid
    ? 'border-emerald-200/70 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/15'
    : isSkipped
      ? 'border-slate-200 bg-slate-50/60 opacity-70 dark:border-slate-800 dark:bg-slate-900/40'
      : isSelected
        ? 'border-emerald-400 bg-emerald-50/50 dark:border-emerald-600/70 dark:bg-emerald-950/25'
        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950';

  return (
    <div
      className={`flex flex-col gap-2.5 rounded-xl border p-3 transition sm:flex-row sm:items-center sm:justify-between ${containerClass}`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-sm font-semibold ${isSkipped ? 'line-through text-slate-500' : ''}`}>
            {bill.title}
          </span>
          {isPaid ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> Pago
            </span>
          ) : isSkipped ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <MinusCircle className="h-3 w-3" /> Pulado
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              <Clock className="h-3 w-3" /> Pendente
            </span>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span>Vence dia {String(bill.dueDay).padStart(2, '0')}</span>
          <span>•</span>
          {isPaid && bill.paidAmount ? (
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              Pago {formatCentsToBRL(bill.paidAmount)}
            </span>
          ) : isEditingAmount ? (
            <span className="inline-flex items-center gap-1.5">
              <label className="font-medium text-slate-700 dark:text-slate-200">Final R$:</label>
              <input
                type="text"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitAmountEdit();
                  } else if (e.key === 'Escape') {
                    setIsEditingAmount(false);
                  }
                }}
                aria-label={`Valor final de ${bill.title}`}
                className="w-24 rounded-md border border-emerald-500 bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-slate-100"
                autoFocus
              />
              <button
                type="button"
                onClick={commitAmountEdit}
                className="rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => setIsEditingAmount(false)}
                className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                Cancelar
              </button>
            </span>
          ) : hasAdjustedAmount ? (
            <>
              <span>
                Previsto <span className="line-through">{formatCentsToBRL(bill.expectedAmount)}</span>
              </span>
              <span>•</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                Final {formatCentsToBRL(effectiveAmount)}
              </span>
              <button
                type="button"
                onClick={() => onAdjustAmount(bill.id, null, bill.expectedAmount)}
                className="ml-1 text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
              >
                restaurar
              </button>
            </>
          ) : (
            <span>Previsto {formatCentsToBRL(bill.expectedAmount)}</span>
          )}
        </div>
      </div>

      {isPending && (
        <div className="flex shrink-0 items-center justify-end gap-2">
          {!isEditingAmount && (
            <button
              type="button"
              onClick={startEditing}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              Ajustar valor
            </button>
          )}

          <label
            title="Selecionar conta para simulação"
            className={`inline-flex cursor-pointer items-center justify-center rounded-lg border p-1.5 transition ${
              isSelected
                ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/60'
                : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
            }`}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onToggleSelect(bill.id)}
              aria-label={`Selecionar ${bill.title} na simulação`}
              data-testid={`sim-checkbox-${bill.id}`}
              className="h-4 w-4 cursor-pointer accent-emerald-600"
            />
          </label>

          <Button type="button" onClick={() => onPay(bill, effectiveAmount)}>
            Pagar
          </Button>
        </div>
      )}
    </div>
  );
}
