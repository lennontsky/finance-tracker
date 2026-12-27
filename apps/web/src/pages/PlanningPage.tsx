import { CalendarClock, Check, Pencil, PiggyBank, Plus, Target, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Category, RecurringBill } from '@finance-tracker/shared';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { useFinanceFilter } from '../contexts/FinanceFilterContext';
import {
  BudgetDonutChart,
  BudgetVsActualBarChart,
} from '../features/finance/components/BudgetCharts';
import {
  useBudget,
  useCategories,
  useDebts,
  useFinanceMutations,
  useFinanceSummary,
  useRecurringBills,
} from '../features/finance/hooks/useFinanceData';
import { formatCentsToBRL, parseBRLInputToCents } from '../lib/currency';

export function PlanningPage() {
  const { monthYear } = useFinanceFilter();
  const { data: categories = [] } = useCategories('personal');
  const { data: budget } = useBudget(monthYear, 'personal');
  const { data: summary } = useFinanceSummary(monthYear, 'personal');
  const { data: recurringBills = [] } = useRecurringBills(monthYear, 'personal');
  const { data: debts = [] } = useDebts(monthYear, 'personal');
  const mutations = useFinanceMutations();

  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [incomeInput, setIncomeInput] = useState('');

  // Modal Criar / Editar Conta Fixa
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  const [billCategory, setBillCategory] = useState<Category | null>(null);
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('10');

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const budgetCaps = budget?.categoryCaps || {};
  const plannedIncome = budget?.totalIncomeTarget || 0;
  const categoryExpenses = summary?.categoryExpenses || {};

  const totalBudgetCaps = expenseCategories.reduce(
    (sum, cat) => sum + (budgetCaps[cat.id] || 0),
    0,
  );
  const plannedSavings = plannedIncome - totalBudgetCaps;

  const activeBills = recurringBills.filter((b) => !b.skippedThisMonth);
  const projectedDebtsTotal = debts
    .filter((d) => d.isProjectedInMonth)
    .reduce((sum, d) => sum + d.installmentAmount, 0);
  const totalCommittedFixed =
    activeBills.reduce((sum, b) => sum + b.expectedAmount, 0) + projectedDebtsTotal;

  async function handleSaveIncome(e: React.FormEvent) {
    e.preventDefault();
    const nextIncome = parseBRLInputToCents(incomeInput);
    await mutations.saveBudget.mutateAsync({
      monthYear,
      scope: 'personal',
      data: { totalIncomeTarget: nextIncome, categoryCaps: budgetCaps },
    });
    setIsEditingIncome(false);
  }

  async function handleCapBlur(catId: string, rawVal: string) {
    const nextCap = Math.max(0, Math.round((Number.parseFloat(rawVal) || 0) * 100));
    if (nextCap === (budgetCaps[catId] || 0)) return;
    await mutations.saveBudget.mutateAsync({
      monthYear,
      scope: 'personal',
      data: {
        totalIncomeTarget: plannedIncome,
        categoryCaps: { ...budgetCaps, [catId]: nextCap },
      },
    });
  }

  function openNewBill(cat: Category) {
    setEditingBill(null);
    setBillCategory(cat);
    setBillTitle('');
    setBillAmount('');
    setBillDueDay('10');
    setBillModalOpen(true);
  }

  function openEditBill(bill: RecurringBill, cat: Category) {
    setEditingBill(bill);
    setBillCategory(cat);
    setBillTitle(bill.title);
    setBillAmount((bill.expectedAmount / 100).toFixed(2).replace('.', ','));
    setBillDueDay(String(bill.dueDay));
    setBillModalOpen(true);
  }

  async function handleSaveBill(e: React.FormEvent) {
    e.preventDefault();
    if (!billCategory || !billTitle.trim()) return;
    const expectedAmount = parseBRLInputToCents(billAmount);
    const dueDay = Math.min(31, Math.max(1, Number.parseInt(billDueDay, 10) || 10));
    if (expectedAmount <= 0) return;

    if (editingBill) {
      await mutations.updateRecurringBill.mutateAsync({
        id: editingBill.id,
        data: {
          title: billTitle.trim(),
          categoryId: billCategory.id,
          expectedAmount,
          dueDay,
        },
      });
    } else {
      await mutations.createRecurringBill.mutateAsync({
        title: billTitle.trim(),
        categoryId: billCategory.id,
        scope: 'personal',
        expectedAmount,
        dueDay,
      });
    }
    setBillModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Planejamento Orçamentário
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Defina renda prevista, tetos por categoria, contas fixas e acompanhe sua sobra mensal
        </p>
      </div>

      {/* KPIs de Planejamento */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
              Renda Prevista
            </span>
            <button
              type="button"
              onClick={() => {
                setIncomeInput((plannedIncome / 100).toFixed(2).replace('.', ','));
                setIsEditingIncome(true);
              }}
              className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Editar
            </button>
          </div>
          <p className="mt-2 text-xl font-bold sm:text-2xl">{formatCentsToBRL(plannedIncome)}</p>
          <span className="text-[11px] text-indigo-700 dark:text-indigo-300">
            Salários e receitas fixas
          </span>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Orçamento Alocado
            </span>
            <Target className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-xl font-bold sm:text-2xl">{formatCentsToBRL(totalBudgetCaps)}</p>
          <span className="text-[11px] text-slate-500">
            {plannedIncome > 0
              ? `${Math.round((totalBudgetCaps / plannedIncome) * 100)}% da renda prevista`
              : 'Soma dos tetos'}
          </span>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Fixas + Parcelas
            </span>
            <CalendarClock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-xl font-bold sm:text-2xl">
            {formatCentsToBRL(totalCommittedFixed)}
          </p>
          <span className="text-[11px] text-amber-600 dark:text-amber-400">
            {activeBills.length} de {recurringBills.length} contas ativas
          </span>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Reserva Planejada
            </span>
            <PiggyBank className="h-4 w-4 text-emerald-500" />
          </div>
          <p
            className={`mt-2 text-xl font-bold sm:text-2xl ${
              plannedSavings >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCentsToBRL(plannedSavings)}
          </p>
          <span className="text-[11px] text-slate-400">
            {plannedSavings >= 0 ? 'Meta de poupança do mês' : 'Orçamento estourado'}
          </span>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-4">
          <h3 className="text-sm font-semibold">Divisão do Orçamento</h3>
          <p className="mb-2 text-xs text-slate-500">Participação de cada categoria no teto</p>
          <BudgetDonutChart categories={expenseCategories} budgetCaps={budgetCaps} />
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-semibold">Planejado vs. Realizado</h3>
          <p className="mb-2 text-xs text-slate-500">Comparativo por categoria no mês</p>
          <BudgetVsActualBarChart
            categories={expenseCategories}
            budgetCaps={budgetCaps}
            categoryExpenses={categoryExpenses}
          />
        </Card>
      </div>

      {/* Cards por Categoria */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {expenseCategories.map((cat) => {
          const cap = budgetCaps[cat.id] || 0;
          const spent = categoryExpenses[cat.id] || 0;
          const bills = recurringBills.filter((b) => b.categoryId === cat.id);
          const catFixed =
            bills
              .filter((b) => !b.skippedThisMonth)
              .reduce((s, b) => s + b.expectedAmount, 0) +
            debts
              .filter((d) => d.categoryId === cat.id && d.isProjectedInMonth)
              .reduce((s, d) => s + d.installmentAmount, 0);
          const variableMargin = cap - catFixed;
          const pct = cap > 0 ? Math.round((spent / cap) * 100) : 0;

          return (
            <Card key={cat.id} className="flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <h4 className="text-sm font-bold">{cat.name}</h4>
                    <span className="text-[11px] text-slate-500">
                      Gasto: {formatCentsToBRL(spent)} ({pct}%)
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="block text-[10px] font-medium uppercase text-slate-400">
                      Teto (R$)
                    </span>
                    <input
                      key={`${cat.id}-${cap}`}
                      type="number"
                      step="50"
                      defaultValue={cap > 0 ? cap / 100 : ''}
                      placeholder="0"
                      onBlur={(e) => void handleCapBlur(cat.id, e.target.value)}
                      className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-right text-xs font-bold focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Contas Fixas ({bills.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => openNewBill(cat)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      <Plus className="h-3 w-3" /> Conta Fixa
                    </button>
                  </div>

                  {bills.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-200 p-2 text-center text-[11px] text-slate-400 dark:border-slate-800">
                      Nenhuma conta fixa nesta categoria.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {bills.map((bill) => {
                        const isSkipped = Boolean(bill.skippedThisMonth);
                        return (
                          <div
                            key={bill.id}
                            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                              isSkipped
                                ? 'bg-slate-50 opacity-70 dark:bg-slate-800/60'
                                : 'border border-emerald-200/70 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void mutations.toggleSkipRecurringBill.mutateAsync({
                                    id: bill.id,
                                    monthYear,
                                  })
                                }
                                title={
                                  isSkipped
                                    ? 'Incluir neste mês'
                                    : 'Desmarcar (Nada para este mês)'
                                }
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  !isSkipped
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-800'
                                }`}
                              >
                                <Check className="h-3 w-3 stroke-[3]" />
                              </button>
                              <span
                                className={`truncate font-medium ${
                                  isSkipped ? 'line-through text-slate-400' : ''
                                }`}
                              >
                                {bill.title} (dia {bill.dueDay})
                              </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <span className="font-semibold">
                                {formatCentsToBRL(bill.expectedAmount)}
                              </span>
                              <button
                                type="button"
                                onClick={() => openEditBill(bill, cat)}
                                title="Editar conta fixa"
                                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void mutations.deleteRecurringBill.mutateAsync(bill.id)}
                                title="Excluir conta fixa"
                                className="text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] dark:border-slate-800">
                <span className="text-slate-500">Margem para gastos variáveis:</span>
                <span
                  className={`font-bold ${
                    variableMargin >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {formatCentsToBRL(variableMargin)}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Modal Renda Prevista */}
      <Modal
        open={isEditingIncome}
        onClose={() => setIsEditingIncome(false)}
        title="Renda Familiar Prevista no Mês"
      >
        <form onSubmit={handleSaveIncome} className="space-y-4">
          <input
            type="text"
            required
            value={incomeInput}
            onChange={(e) => setIncomeInput(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-lg font-bold dark:border-slate-700 dark:bg-slate-950"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsEditingIncome(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar Renda</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Criar / Editar Conta Fixa */}
      <Modal
        open={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        title={
          editingBill
            ? `Editar Conta Fixa (${billCategory?.name || ''})`
            : `Nova Conta Fixa (${billCategory?.name || ''})`
        }
      >
        <form onSubmit={handleSaveBill} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Título*</label>
            <input
              type="text"
              required
              placeholder="Ex: Aluguel, Internet, Condomínio"
              value={billTitle}
              onChange={(e) => setBillTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Valor Previsto (R$)*</label>
              <input
                type="text"
                required
                placeholder="0,00"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Dia de Vencimento*</label>
              <input
                type="number"
                min={1}
                max={31}
                required
                value={billDueDay}
                onChange={(e) => setBillDueDay(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setBillModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">{editingBill ? 'Salvar Alterações' : 'Criar Conta Fixa'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
