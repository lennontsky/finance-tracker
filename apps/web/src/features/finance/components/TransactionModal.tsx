import { useEffect, useState } from 'react';
import type {
  Category,
  CostCenter,
  CreateTransactionInput,
  FinanceScope,
  Member,
  PaymentMethod,
  Transaction,
  TransactionType,
  UpdateTransactionInput,
} from '@finance-tracker/shared';
import { getTodayDateString } from '@finance-tracker/shared';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { parseBRLInputToCents } from '../../../lib/currency';

type TransactionModalProps = {
  open: boolean;
  onClose: () => void;
  scope: FinanceScope;
  categories: Category[];
  members: Member[];
  costCenters: CostCenter[];
  defaultMemberId?: string | null;
  editingTransaction?: Transaction | null;
  onCreate: (data: CreateTransactionInput) => Promise<unknown>;
  onUpdate: (id: string, data: UpdateTransactionInput) => Promise<unknown>;
};

export function TransactionModal({
  open,
  onClose,
  scope,
  categories,
  members,
  costCenters,
  defaultMemberId,
  editingTransaction,
  onCreate,
  onUpdate,
}: TransactionModalProps) {
  const isEditing = Boolean(editingTransaction);
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [memberId, setMemberId] = useState<string>('');
  const [costCenterId, setCostCenterId] = useState<string>('');
  const [transactionDate, setTransactionDate] = useState(() => getTodayDateString());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountStr((editingTransaction.amount / 100).toFixed(2).replace('.', ','));
      setDescription(editingTransaction.description);
      setCategoryId(editingTransaction.categoryId || '');
      setPaymentMethod(editingTransaction.paymentMethod);
      setMemberId(editingTransaction.memberId || '');
      setCostCenterId(editingTransaction.costCenterId || '');
      setTransactionDate(editingTransaction.transactionDate.slice(0, 10));
    } else {
      setType('expense');
      setAmountStr('');
      setDescription('');
      const defaultCat = categories.find((c) => c.type === 'expense');
      setCategoryId(defaultCat?.id || '');
      setPaymentMethod('pix');
      setMemberId(
        defaultMemberId && defaultMemberId !== 'all'
          ? defaultMemberId
          : members[0]?.id || '',
      );
      setCostCenterId('');
      setTransactionDate(getTodayDateString());
    }
  }, [open, editingTransaction, categories, members, defaultMemberId]);

  useEffect(() => {
    if (!open) return;
    if (visibleCategories.length > 0 && !visibleCategories.some((c) => c.id === categoryId)) {
      setCategoryId(visibleCategories[0].id);
    }
  }, [open, type, visibleCategories, categoryId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amount = parseBRLInputToCents(amountStr);
    if (amount <= 0) {
      setError('Informe um valor positivo.');
      return;
    }
    const resolvedCategoryId = categoryId || visibleCategories[0]?.id;
    if (!resolvedCategoryId) {
      setError('Selecione uma categoria.');
      return;
    }

    const isoDate = new Date(`${transactionDate}T12:00:00.000Z`).toISOString();

    try {
      setSubmitting(true);
      if (editingTransaction) {
        await onUpdate(editingTransaction.id, {
          type,
          amount,
          description: description.trim() || (type === 'expense' ? 'Despesa' : 'Receita'),
          categoryId: resolvedCategoryId,
          paymentMethod,
          memberId: memberId || null,
          costCenterId: costCenterId || null,
          transactionDate: isoDate,
        });
      } else {
        await onCreate({
          type,
          scope,
          amount,
          description: description.trim() || (type === 'expense' ? 'Despesa' : 'Receita'),
          categoryId: resolvedCategoryId,
          paymentMethod,
          memberId: memberId || null,
          costCenterId: costCenterId || null,
          transactionDate: isoDate,
        });
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Não foi possível salvar o lançamento.');
    } finally {
      setSubmitting(false);
    }
  }

  const isExpense = type === 'expense';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isEditing
          ? 'Editar Lançamento'
          : scope === 'business'
            ? 'Novo Lançamento (PJ)'
            : 'Novo Lançamento'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/60">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
              isExpense
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            - Despesa
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
              !isExpense
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            + Receita
          </button>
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
              data-testid="tx-amount-input"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base font-bold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Data*
            </label>
            <input
              type="date"
              required
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              data-testid="tx-date-input"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Descrição*
          </label>
          <input
            type="text"
            required
            placeholder={isExpense ? 'Ex: Mercado, Farmácia, DAS' : 'Ex: Salário, Faturamento'}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            data-testid="tx-description-input"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Categoria
          </label>
          <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {visibleCategories.map((cat) => {
              const selected = categoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    selected
                      ? isExpense
                        ? 'border-rose-600 bg-rose-50 text-rose-700 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Forma de Pagamento
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="pix">Pix</option>
              <option value="credit_card">Cartão de Crédito</option>
              <option value="debit_card">Cartão de Débito</option>
              <option value="meal_voucher">Vale Refeição / VA</option>
              <option value="cash">Dinheiro</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Membro responsável
            </label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Família / Compartilhado</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {scope === 'personal' && costCenters.length > 0 && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Centro de Custo (Opcional)
            </label>
            <select
              value={costCenterId}
              onChange={(e) => setCostCenterId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Nenhum específico</option>
              {costCenters.map((cc) => (
                <option key={cc.id} value={cc.id}>
                  {cc.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            variant={isExpense ? 'danger' : 'primary'}
            data-testid="tx-submit-btn"
          >
            {submitting
              ? 'Salvando...'
              : isEditing
                ? 'Salvar Alterações'
                : isExpense
                  ? 'Salvar Despesa'
                  : 'Salvar Receita'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
