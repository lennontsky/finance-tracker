import { CheckCircle2, Clock, MinusCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  Category,
  Member,
  PaymentMethod,
  RecurringBill,
  Transaction,
} from '@finance-tracker/shared';
import { getTodayDateString } from '@finance-tracker/shared';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { useFinanceFilter } from '../contexts/FinanceFilterContext';
import { FinanceSummaryCards } from '../features/finance/components/FinanceSummaryCards';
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
import { formatCentsToBRL, parseBRLInputToCents } from '../lib/currency';

type OverviewPageProps = {
  onEditTransaction: (tx: Transaction) => void;
};

export function OverviewPage({ onEditTransaction }: OverviewPageProps) {
  const { monthYear, selectedMemberId } = useFinanceFilter();
  const memberFilter = selectedMemberId !== 'all' ? selectedMemberId : null;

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

  const [payingBill, setPayingBill] = useState<RecurringBill | null>(null);
  const [payAmountStr, setPayAmountStr] = useState('');
  const [payMemberId, setPayMemberId] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('pix');
  const [payDate, setPayDate] = useState(() => getTodayDateString());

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

  function openPayBill(bill: RecurringBill, membersList: Member[]) {
    setPayingBill(bill);
    setPayAmountStr((bill.expectedAmount / 100).toFixed(2).replace('.', ','));
    setPayMemberId(membersList[0]?.id || '');
    setPayMethod('pix');
    setPayDate(getTodayDateString());
  }

  async function handleConfirmPayBill(e: React.FormEvent) {
    e.preventDefault();
    if (!payingBill) return;
    const actualAmount = parseBRLInputToCents(payAmountStr);
    if (actualAmount <= 0) return;
    await mutations.payRecurringBill.mutateAsync({
      id: payingBill.id,
      data: {
        actualAmount,
        paymentMethod: payMethod,
        memberId: payMemberId || null,
        monthYear,
        paidAt: payDate,
      },
    });
    setPayingBill(null);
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

      <FinanceSummaryCards summary={safeSummary} scope="personal" />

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
              {recurringBills.map((bill) => {
                const isPaid = bill.status === 'paid';
                const isSkipped = !isPaid && Boolean(bill.skippedThisMonth);

                return (
                  <div
                    key={bill.id}
                    className={`flex items-center justify-between rounded-xl border p-3 ${
                      isPaid
                        ? 'border-emerald-200/70 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/15'
                        : isSkipped
                          ? 'border-slate-200 bg-slate-50/60 opacity-70 dark:border-slate-800 dark:bg-slate-900/40'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            isSkipped ? 'line-through text-slate-500' : ''
                          }`}
                        >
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
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Vence dia {String(bill.dueDay).padStart(2, '0')} •{' '}
                        {isPaid && bill.paidAmount
                          ? `Pago ${formatCentsToBRL(bill.paidAmount)}`
                          : `Previsto ${formatCentsToBRL(bill.expectedAmount)}`}
                      </p>
                    </div>

                    {!isPaid && !isSkipped && (
                      <Button type="button" onClick={() => openPayBill(bill, members)}>
                        Pagar
                      </Button>
                    )}
                  </div>
                );
              })}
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
      <Modal
        open={Boolean(payingBill)}
        onClose={() => setPayingBill(null)}
        title={`Quitar Conta Fixa: ${payingBill?.title || ''}`}
      >
        <form onSubmit={handleConfirmPayBill} className="space-y-4">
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
            <Button type="button" variant="secondary" onClick={() => setPayingBill(null)}>
              Cancelar
            </Button>
            <Button type="submit">Confirmar Pagamento</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
