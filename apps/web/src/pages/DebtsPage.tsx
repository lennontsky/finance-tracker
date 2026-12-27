import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Landmark,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AmortizationSystem,
  Debt,
  FinanceDebtType,
  PaymentMethod,
} from '@finance-tracker/shared';
import { getTodayDateString } from '@finance-tracker/shared';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { useCinematicEffects } from '../contexts/CinematicEffectsContext';
import { useFinanceFilter } from '../contexts/FinanceFilterContext';
import { useTheme } from '../contexts/ThemeContext';
import {
  useCategories,
  useDebts,
  useDebtSchedule,
  useFinanceMutations,
  useMembers,
} from '../features/finance/hooks/useFinanceData';
import { formatCentsToBRL, parseBRLInputToCents } from '../lib/currency';

export function DebtsPage() {
  const { monthYear } = useFinanceFilter();
  const { theme } = useTheme();
  const { triggerEffect, triggerCelebrationSalvo } = useCinematicEffects();
  const isDark = theme === 'dark';

  const { data: categories = [] } = useCategories('personal');
  const { data: members = [] } = useMembers();
  const { data: debts = [] } = useDebts(monthYear, 'personal');
  const { data: schedule = [] } = useDebtSchedule(monthYear, 'personal');
  const mutations = useFinanceMutations();

  const expenseCategories = categories.filter((c) => c.type === 'expense');

  // Create / Edit Debt Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [debtType, setDebtType] = useState<FinanceDebtType>('installments');
  const [title, setTitle] = useState('');
  const [creditor, setCreditor] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [installmentAmountStr, setInstallmentAmountStr] = useState('');
  const [totalInstallmentsStr, setTotalInstallmentsStr] = useState('12');
  const [paidInstallmentsStr, setPaidInstallmentsStr] = useState('0');
  const [totalAmountStr, setTotalAmountStr] = useState('');
  const [paidAmountStr, setPaidAmountStr] = useState('0');
  const [startMonthYear, setStartMonthYear] = useState(monthYear);
  const [dueDayStr, setDueDayStr] = useState('10');
  const [interestPctStr, setInterestPctStr] = useState('');
  const [amortSystem, setAmortSystem] = useState<AmortizationSystem>('none');

  // Pay Modal
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);
  const [payAmountStr, setPayAmountStr] = useState('');
  const [payMemberId, setPayMemberId] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('pix');
  const [payDate, setPayDate] = useState(() => getTodayDateString());

  // Edit Payment Date Modal
  const [editingPayment, setEditingPayment] = useState<{
    debtId: string;
    transactionId: string;
    description: string;
    paidAt: string;
  } | null>(null);
  const [editDateInput, setEditDateInput] = useState('');

  const totalContracted = debts.reduce((s, d) => s + (d.totalAmount || 0), 0);
  const totalAmortized = debts.reduce((s, d) => s + (d.amortizedAmount || 0), 0);
  const totalRemaining = debts.reduce((s, d) => s + (d.remainingBalance || 0), 0);
  const overallPct =
    totalContracted > 0 ? Math.min(100, Math.round((totalAmortized / totalContracted) * 100)) : 0;

  const projectedInMonth = debts.filter((d) => d.isProjectedInMonth);
  const monthCommitted = projectedInMonth.reduce((s, d) => s + d.installmentAmount, 0);
  const monthPending = projectedInMonth.filter((d) => d.statusInMonth === 'pending').length;

  const chartData = schedule.map((item) => ({
    ...item,
    Parcelas: item.installmentsTotal / 100,
    SaldoDevedor: item.remainingBalance / 100,
  }));

  function openNewDebt() {
    setEditingDebt(null);
    setDebtType('installments');
    setTitle('');
    setCreditor('');
    setCategoryId(expenseCategories[0]?.id || '');
    setInstallmentAmountStr('');
    setTotalInstallmentsStr('12');
    setPaidInstallmentsStr('0');
    setTotalAmountStr('');
    setPaidAmountStr('0');
    setStartMonthYear(monthYear);
    setDueDayStr('10');
    setInterestPctStr('');
    setAmortSystem('none');
    setFormOpen(true);
  }

  function openEditDebt(debt: Debt) {
    setEditingDebt(debt);
    setDebtType(debt.type);
    setTitle(debt.title);
    setCreditor(debt.creditor);
    setCategoryId(debt.categoryId || expenseCategories[0]?.id || '');
    setInstallmentAmountStr((debt.installmentAmount / 100).toFixed(2).replace('.', ','));
    setTotalInstallmentsStr(String(debt.totalInstallments));
    setPaidInstallmentsStr(String(debt.paidInstallments));
    setTotalAmountStr(((debt.totalAmount || 0) / 100).toFixed(2).replace('.', ','));
    setPaidAmountStr(((debt.paidAmount || 0) / 100).toFixed(2).replace('.', ','));
    setStartMonthYear(debt.startMonthYear);
    setDueDayStr(String(debt.dueDay));
    setInterestPctStr(
      debt.interestRateMonthlyBps ? (debt.interestRateMonthlyBps / 100).toFixed(2) : '',
    );
    setAmortSystem(debt.amortizationSystem || 'none');
    setFormOpen(true);
  }

  async function handleSaveDebt(e: React.FormEvent) {
    e.preventDefault();
    const resolvedCategory = categoryId || expenseCategories[0]?.id;
    if (!resolvedCategory || !title.trim() || !creditor.trim()) return;

    const dueDay = Math.min(31, Math.max(1, Number.parseInt(dueDayStr, 10) || 10));
    const parsedInterest = Number.parseFloat(interestPctStr.replace(',', '.'));
    const interestRateMonthlyBps =
      !Number.isNaN(parsedInterest) && parsedInterest > 0
        ? Math.round(parsedInterest * 100)
        : null;

    const payload =
      debtType === 'free'
        ? {
            title: title.trim(),
            creditor: creditor.trim(),
            categoryId: resolvedCategory,
            scope: 'personal' as const,
            type: 'free' as const,
            totalAmount: parseBRLInputToCents(totalAmountStr),
            paidAmount: parseBRLInputToCents(paidAmountStr),
            installmentAmount: 0,
            totalInstallments: 1,
            paidInstallments: 0,
            interestRateMonthlyBps,
            amortizationSystem: amortSystem,
            startMonthYear,
            dueDay,
          }
        : {
            title: title.trim(),
            creditor: creditor.trim(),
            categoryId: resolvedCategory,
            scope: 'personal' as const,
            type: 'installments' as const,
            installmentAmount: parseBRLInputToCents(installmentAmountStr),
            totalInstallments: Math.max(1, Number.parseInt(totalInstallmentsStr, 10) || 1),
            paidInstallments: Math.max(0, Number.parseInt(paidInstallmentsStr, 10) || 0),
            interestRateMonthlyBps,
            amortizationSystem: amortSystem,
            startMonthYear,
            dueDay,
          };

    if (editingDebt) {
      await mutations.updateDebt.mutateAsync({ id: editingDebt.id, data: payload });
    } else {
      await mutations.createDebt.mutateAsync(payload);
    }
    setFormOpen(false);
  }

  function openPayModal(debt: Debt) {
    setPayingDebt(debt);
    setPayAmountStr(
      debt.type === 'free'
        ? ((debt.remainingBalance || 0) / 100).toFixed(2).replace('.', ',')
        : (debt.installmentAmount / 100).toFixed(2).replace('.', ','),
    );
    setPayMemberId(members[0]?.id || '');
    setPayMethod('pix');
    setPayDate(getTodayDateString());
  }

  async function handleConfirmPay(e: React.FormEvent) {
    e.preventDefault();
    if (!payingDebt) return;
    const actualAmount = parseBRLInputToCents(payAmountStr) || payingDebt.installmentAmount;
    if (actualAmount <= 0) return;

    const targetDebt = payingDebt;
    await mutations.payDebtInstallment.mutateAsync({
      id: targetDebt.id,
      data: {
        monthYear,
        actualAmount,
        paymentMethod: payMethod,
        memberId: payMemberId || null,
        paidAt: payDate,
      },
    });
    setPayingDebt(null);
    const completesDebt =
      targetDebt.type === 'free'
        ? (targetDebt.remainingBalance || 0) <= actualAmount
        : targetDebt.paidInstallments + 1 >= targetDebt.totalInstallments;
    if (completesDebt) {
      triggerCelebrationSalvo();
    } else {
      triggerEffect('explosion');
    }
  }

  async function handleConfirmEditPaymentDate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPayment || !editDateInput) return;
    await mutations.updateDebtPaymentDate.mutateAsync({
      debtId: editingPayment.debtId,
      transactionId: editingPayment.transactionId,
      data: { paidAt: editDateInput },
    });
    setEditingPayment(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Dívidas, Empréstimos & Parcelamentos
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Controle do passivo, amortizações e projeção dos próximos 12 meses
          </p>
        </div>

        <Button type="button" onClick={openNewDebt} data-testid="new-debt-btn">
          <Plus className="h-4 w-4" />
          <span>Nova Dívida / Parcelamento</span>
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/40 dark:bg-rose-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-900 dark:text-rose-200">
              Saldo Devedor
            </span>
            <TrendingDown className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-xl font-bold sm:text-2xl">{formatCentsToBRL(totalRemaining)}</p>
          <span className="text-[11px] text-rose-700 dark:text-rose-300">
            Contratado: {formatCentsToBRL(totalContracted)}
          </span>
        </Card>

        <Card className="border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-900 dark:text-emerald-200">
              Total Amortizado
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-bold sm:text-2xl">{formatCentsToBRL(totalAmortized)}</p>
          <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
            {overallPct}% quitado
          </span>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Parcelas ({monthYear})
            </span>
            <Wallet className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-xl font-bold sm:text-2xl">{formatCentsToBRL(monthCommitted)}</p>
          <span className="text-[11px] text-slate-500">
            {projectedInMonth.length} ativa(s) • {monthPending} pendente(s)
          </span>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Contratos Ativos
            </span>
            <Landmark className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-xl font-bold sm:text-2xl">{debts.length}</p>
          <span className="text-[11px] text-slate-500">
            {debts.filter((d) => (d.remainingBalance || 0) > 0).length} com saldo em aberto
          </span>
        </Card>
      </div>

      {/* Gráfico 12 meses */}
      {debts.length > 0 && (
        <Card className="p-4">
          <h3 className="text-sm font-semibold">Curva de Amortização (12 Meses)</h3>
          <p className="mb-3 text-xs text-slate-500">
            Queda projetada do saldo devedor e parcelas mensais
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
                <XAxis dataKey="label" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} />
                <YAxis
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  tickFormatter={(v) => `R$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                />
                <Tooltip formatter={(val: number) => formatCentsToBRL(Math.round(val * 100))} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Parcelas" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="SaldoDevedor" name="Saldo Devedor" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Lista de Dívidas */}
      {debts.length === 0 ? (
        <Card className="p-8 text-center text-xs text-slate-400">
          Nenhuma dívida ou parcelamento cadastrado ainda.
        </Card>
      ) : (
        <div className="space-y-4">
          {debts.map((debt) => {
            const isPaidInMonth = debt.statusInMonth === 'paid';
            const isPendingInMonth = debt.statusInMonth === 'pending';

            return (
              <Card key={debt.id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold">{debt.title}</h3>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {debt.creditor}
                      </span>
                      {debt.interestRateMonthlyBps ? (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {(debt.interestRateMonthlyBps / 100).toFixed(2)}% a.m.
                        </span>
                      ) : null}
                      {isPaidInMonth && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Quitado no mês
                        </span>
                      )}
                      {isPendingInMonth && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                          <Clock className="h-3 w-3" /> Pendente no mês
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {debt.type === 'free'
                        ? `Dívida livre • Restante ${formatCentsToBRL(debt.remainingBalance || 0)} de ${formatCentsToBRL(debt.totalAmount || 0)}`
                        : `Parcela ${debt.currentInstallmentInMonth || '-'}/${debt.totalInstallments} • ${formatCentsToBRL(debt.installmentAmount)}/mês • Restam ${debt.remainingInstallments} (${formatCentsToBRL(debt.remainingBalance || 0)})`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {(isPendingInMonth || debt.type === 'free') && (debt.remainingBalance || 0) > 0 && (
                      <Button type="button" onClick={() => openPayModal(debt)}>
                        {debt.type === 'free' ? 'Amortizar' : 'Quitar Parcela'}
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditDebt(debt)}
                      title="Editar dívida"
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void mutations.deleteDebt.mutateAsync(debt.id)}
                      title="Excluir dívida"
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[11px] text-slate-500">
                    <span>Progresso de quitação</span>
                    <span className="font-semibold">{debt.progressPercentage || 0}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${debt.progressPercentage || 0}%` }}
                    />
                  </div>
                </div>

                {debt.payments && debt.payments.length > 0 && (
                  <div className="mt-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Histórico de Pagamentos ({debt.payments.length})
                    </p>
                    <div className="space-y-1">
                      {debt.payments.slice(0, 5).map((p) => {
                        const [y, m, d] = p.paidAt.slice(0, 10).split('-');
                        return (
                          <div
                            key={p.transactionId}
                            className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
                          >
                            <span className="flex items-center gap-1.5">
                              <CalendarDays className="h-3 w-3 text-slate-400" />
                              <span>{`${d}/${m}/${y}`}</span>
                              <span>•</span>
                              <span className="truncate">{p.description}</span>
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{formatCentsToBRL(p.amount)}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPayment({
                                    debtId: debt.id,
                                    transactionId: p.transactionId,
                                    description: p.description,
                                    paidAt: p.paidAt.slice(0, 10),
                                  });
                                  setEditDateInput(p.paidAt.slice(0, 10));
                                }}
                                title="Editar data do pagamento"
                                className="text-slate-400 hover:text-emerald-600"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Criar / Editar Dívida */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingDebt ? 'Editar Dívida' : 'Nova Dívida / Parcelamento'}
      >
        <form onSubmit={handleSaveDebt} className="space-y-4">
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/60">
            <button
              type="button"
              onClick={() => setDebtType('installments')}
              className={`flex-1 rounded-md py-1.5 text-xs font-semibold ${
                debtType === 'installments'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-500'
              }`}
            >
              Parcelado Fixo
            </button>
            <button
              type="button"
              onClick={() => setDebtType('free')}
              className={`flex-1 rounded-md py-1.5 text-xs font-semibold ${
                debtType === 'free'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-500'
              }`}
            >
              Saldo Aberto (Livre)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Título*</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Financiamento Auto"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Credor*</label>
              <input
                type="text"
                required
                value={creditor}
                onChange={(e) => setCreditor(e.target.value)}
                placeholder="Ex: Banco Itaú"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Categoria</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {debtType === 'installments' ? (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Valor Parcela (R$)*</label>
                <input
                  type="text"
                  required
                  value={installmentAmountStr}
                  onChange={(e) => setInstallmentAmountStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Total Parcelas*</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={totalInstallmentsStr}
                  onChange={(e) => setTotalInstallmentsStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Já Pagas</label>
                <input
                  type="number"
                  min={0}
                  value={paidInstallmentsStr}
                  onChange={(e) => setPaidInstallmentsStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Valor Total (R$)*</label>
                <input
                  type="text"
                  required
                  value={totalAmountStr}
                  onChange={(e) => setTotalAmountStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Já Amortizado (R$)</label>
                <input
                  type="text"
                  value={paidAmountStr}
                  onChange={(e) => setPaidAmountStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Mês de Início (YYYY-MM)*</label>
              <input
                type="month"
                required
                value={startMonthYear}
                onChange={(e) => setStartMonthYear(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Dia Vencimento</label>
              <input
                type="number"
                min={1}
                max={31}
                value={dueDayStr}
                onChange={(e) => setDueDayStr(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Campos preparatórios para Onda 3 */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-dashed border-slate-200 p-3 dark:border-slate-800">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500">
                Taxa de Juros (% a.m. - Opcional)
              </label>
              <input
                type="text"
                placeholder="Ex: 1,49"
                value={interestPctStr}
                onChange={(e) => setInterestPctStr(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500">
                Sistema de Amortização
              </label>
              <select
                value={amortSystem}
                onChange={(e) => setAmortSystem(e.target.value as AmortizationSystem)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="none">Sem juros / Fixo</option>
                <option value="price">Tabela Price</option>
                <option value="sac">SAC</option>
                <option value="compound">Juros Compostos</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">{editingDebt ? 'Salvar Alterações' : 'Cadastrar Dívida'}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Quitar Parcela / Amortizar */}
      <Modal
        open={Boolean(payingDebt)}
        onClose={() => setPayingDebt(null)}
        title={`Quitar: ${payingDebt?.title || ''}`}
      >
        <form onSubmit={handleConfirmPay} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Valor Pago (R$)*</label>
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
              <label className="mb-1 block text-xs font-medium">Data do Pagamento*</label>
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
              <label className="mb-1 block text-xs font-medium">Quem pagou?</label>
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
              <label className="mb-1 block text-xs font-medium">Meio de Pagamento</label>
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
            <Button type="button" variant="secondary" onClick={() => setPayingDebt(null)}>
              Cancelar
            </Button>
            <Button type="submit">Confirmar Quitação</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Editar Data do Pagamento */}
      <Modal
        open={Boolean(editingPayment)}
        onClose={() => setEditingPayment(null)}
        title="Editar Data do Pagamento"
      >
        <form onSubmit={handleConfirmEditPaymentDate} className="space-y-4">
          <p className="text-xs text-slate-500">{editingPayment?.description}</p>
          <div>
            <label className="mb-1 block text-xs font-medium">Nova Data*</label>
            <input
              type="date"
              required
              max={getTodayDateString()}
              value={editDateInput}
              onChange={(e) => setEditDateInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditingPayment(null)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar Data</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
