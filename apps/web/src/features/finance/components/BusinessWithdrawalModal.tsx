import { ArrowRightLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  Category,
  CreateBusinessWithdrawalInput,
  Member,
  PaymentMethod,
} from '@finance-tracker/shared';
import { getTodayDateString } from '@finance-tracker/shared';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { parseBRLInputToCents } from '../../../lib/currency';

type BusinessWithdrawalModalProps = {
  open: boolean;
  onClose: () => void;
  businessExpenseCategories: Category[];
  personalIncomeCategories: Category[];
  members: Member[];
  onSave: (data: CreateBusinessWithdrawalInput) => Promise<unknown>;
};

export function BusinessWithdrawalModal({
  open,
  onClose,
  businessExpenseCategories,
  personalIncomeCategories,
  members,
  onSave,
}: BusinessWithdrawalModalProps) {
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('Retirada / Pró-labore');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [transactionDate, setTransactionDate] = useState(() => getTodayDateString());
  const [memberId, setMemberId] = useState('');
  const [businessCategoryId, setBusinessCategoryId] = useState('');
  const [personalCategoryId, setPersonalCategoryId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAmountStr('');
    setDescription('Retirada / Pró-labore');
    setTransactionDate(getTodayDateString());
    setMemberId(members[0]?.id || '');

    const bizDefault =
      businessExpenseCategories.find((c) => c.name.toLowerCase().includes('retirada')) ||
      businessExpenseCategories[0];
    setBusinessCategoryId(bizDefault?.id || '');

    const pfDefault =
      personalIncomeCategories.find((c) => c.name.toLowerCase().includes('salário')) ||
      personalIncomeCategories[0];
    setPersonalCategoryId(pfDefault?.id || '');
  }, [open, businessExpenseCategories, personalIncomeCategories, members]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseBRLInputToCents(amountStr);
    if (amount <= 0) return;

    try {
      setSubmitting(true);
      await onSave({
        amount,
        description: description.trim() || 'Retirada / Pró-labore',
        paymentMethod,
        transactionDate: new Date(`${transactionDate}T12:00:00.000Z`).toISOString(),
        memberId: memberId || null,
        businessCategoryId: businessCategoryId || undefined,
        personalCategoryId: personalCategoryId || undefined,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Retirar da Empresa (PJ) para Pessoal (PF)">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-3 text-xs text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200">
          <ArrowRightLeft className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <p>
            Registra atomicamente uma <strong>saída na PJ</strong> e uma{' '}
            <strong>receita na PF</strong> vinculadas. Editar ou excluir uma atualiza a outra.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Valor (R$)*
            </label>
            <input
              type="text"
              required
              placeholder="0,00"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base font-bold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Data
            </label>
            <input
              type="date"
              required
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Descrição
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Beneficiário (Membro)
            </label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="pix">Pix</option>
              <option value="debit_card">Transferência / TED</option>
              <option value="cash">Dinheiro</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Categoria Saída (PJ)
            </label>
            <select
              value={businessCategoryId}
              onChange={(e) => setBusinessCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {businessExpenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Categoria Entrada (PF)
            </label>
            <select
              value={personalCategoryId}
              onChange={(e) => setPersonalCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {personalIncomeCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Registrando...' : 'Confirmar Retirada PJ → PF'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
