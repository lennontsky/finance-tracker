import { ArrowRightLeft, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type {
  Category,
  CostCenter,
  FinanceScope,
  Member,
  Transaction,
} from '@finance-tracker/shared';
import { Card } from '../../../components/ui/Card';
import { formatCentsToBRL } from '../../../lib/currency';

const PAYMENT_LABELS: Record<string, string> = {
  pix: 'Pix',
  credit_card: 'Cartão de Crédito',
  debit_card: 'Cartão de Débito',
  meal_voucher: 'VR / VA',
  cash: 'Dinheiro',
};

type TransactionHistoryProps = {
  transactions: Transaction[];
  categories: Category[];
  members: Member[];
  costCenters: CostCenter[];
  scope: FinanceScope;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
};

export function TransactionHistory({
  transactions,
  categories,
  members,
  costCenters,
  scope,
  onEdit,
  onDelete,
}: TransactionHistoryProps) {
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income'>('all');
  const [search, setSearch] = useState('');

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const memberMap = new Map(members.map((m) => [m.id, m.name]));
  const costCenterMap = new Map(costCenters.map((cc) => [cc.id, cc.name]));

  const filtered = transactions.filter((tx) => {
    if (filterType !== 'all' && tx.type !== filterType) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const catName = (tx.categoryId && categoryMap.get(tx.categoryId)?.name) || '';
      if (
        !tx.description.toLowerCase().includes(q) &&
        !catName.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <Card className="p-4">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {scope === 'business' ? 'Extrato PJ' : 'Extrato de Lançamentos'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Histórico do mês com edição e exclusão direta
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar descrição ou categoria..."
            className="w-48 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />

          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium dark:border-slate-800 dark:bg-slate-800/60">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`rounded-md px-2.5 py-1 transition ${
                filterType === 'all'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setFilterType('expense')}
              className={`rounded-md px-2.5 py-1 transition ${
                filterType === 'expense'
                  ? 'bg-white text-rose-600 shadow-xs dark:bg-slate-700 dark:text-rose-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Gastos
            </button>
            <button
              type="button"
              onClick={() => setFilterType('income')}
              className={`rounded-md px-2.5 py-1 transition ${
                filterType === 'income'
                  ? 'bg-white text-emerald-600 shadow-xs dark:bg-slate-700 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Entradas
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          Nenhum lançamento encontrado neste mês com os filtros atuais.
        </p>
      ) : (
        <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto pr-1 dark:divide-slate-800/70">
          {filtered.map((tx) => {
            const isExpense = tx.type === 'expense';
            const catName = (tx.categoryId && categoryMap.get(tx.categoryId)?.name) || 'Geral';
            const memberName = tx.memberId ? memberMap.get(tx.memberId) : null;
            const costCenterName = tx.costCenterId ? costCenterMap.get(tx.costCenterId) : null;
            const [y, m, d] = tx.transactionDate.slice(0, 10).split('-');
            const dateFormatted = `${d}/${m}/${y}`;

            return (
              <div
                key={tx.id}
                className="group flex items-center justify-between gap-2 py-2.5 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {tx.description}
                    </span>
                    {tx.linkedTransactionId && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        <ArrowRightLeft className="h-2.5 w-2.5" />
                        PJ ↔ PF
                      </span>
                    )}
                    {costCenterName && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {costCenterName}
                      </span>
                    )}
                  </div>

                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
                    <span>{dateFormatted}</span>
                    <span>•</span>
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      {catName}
                    </span>
                    <span>•</span>
                    <span>{PAYMENT_LABELS[tx.paymentMethod] || tx.paymentMethod}</span>
                    {memberName && (
                      <>
                        <span>•</span>
                        <span>{memberName}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`text-sm font-bold ${
                      isExpense
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {isExpense ? '- ' : '+ '}
                    {formatCentsToBRL(tx.amount)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onEdit(tx)}
                    aria-label={`Editar ${tx.description}`}
                    title="Editar lançamento"
                    className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(tx.id)}
                    aria-label={`Excluir ${tx.description}`}
                    title="Excluir lançamento"
                    className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
