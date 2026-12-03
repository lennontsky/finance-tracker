import {
  Building2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Landmark,
  LayoutDashboard,
  Moon,
  Plus,
  Settings,
  Sun,
  Target,
  Users,
  Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useFinanceFilter } from '../../contexts/FinanceFilterContext';
import { usePaymentSimulator } from '../../contexts/PaymentSimulatorContext';
import { StickySimulationBar } from '../../features/finance/components/StickySimulationBar';
import { useMembers, useRecurringBills } from '../../features/finance/hooks/useFinanceData';
import { isBillPending } from '../../features/finance/lib/payment-simulator';
import { formatMonthYearLabel } from '../../lib/spreadsheet';
import { Button } from '../ui/Button';

const NAV_ITEMS = [
  { to: '/', label: 'Visão Geral', mobileLabel: 'Início', icon: LayoutDashboard },
  { to: '/planejamento', label: 'Planejamento', mobileLabel: 'Orçamento', icon: Target },
  { to: '/dividas', label: 'Dívidas', mobileLabel: 'Dívidas', icon: Landmark },
  { to: '/empresa', label: 'Empresa (PJ)', mobileLabel: 'PJ', icon: Building2 },
  { to: '/configuracoes', label: 'Configurações', mobileLabel: 'Ajustes', icon: Settings },
];

type AppShellProps = {
  children: ReactNode;
  onQuickLaunch: () => void;
};

export function AppShell({ children, onQuickLaunch }: AppShellProps) {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const {
    monthYear,
    goToPreviousMonth,
    goToNextMonth,
    selectedMemberId,
    setSelectedMemberId,
  } = useFinanceFilter();
  const simulator = usePaymentSimulator();
  const { data: members = [] } = useMembers();
  const isBusinessRoute = location.pathname.startsWith('/empresa');
  const { data: bills = [] } = useRecurringBills(monthYear, 'personal');

  const pendingBillIds = new Set(bills.filter(isBillPending).map((b) => b.id));
  const selectedPendingCount = simulator.selectedIds.filter((id) => pendingBillIds.has(id)).length;
  const isSimHighlighted =
    location.pathname === '/' ? simulator.isActive : simulator.modalOpen;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Sidebar Desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200 bg-white px-4 py-5 md:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Finance Tracker
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              PF & PJ Familiar
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 font-semibold dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span>{theme === 'dark' ? 'Modo Escuro' : 'Modo Claro'}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="md:pl-60">
        {/* Top Context Bar + Sticky Simulation Anchor */}
        <div className="sticky top-0 z-20">
          <header className="border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <button
                    type="button"
                    onClick={goToPreviousMonth}
                    aria-label="Mês anterior"
                    className="rounded-full p-1 transition hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[110px] text-center" data-testid="active-month-label">
                    {formatMonthYearLabel(monthYear)}
                  </span>
                  <button
                    type="button"
                    onClick={goToNextMonth}
                    aria-label="Próximo mês"
                    className="rounded-full p-1 transition hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <Users className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <select
                    aria-label="Filtrar por membro"
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none dark:text-slate-200"
                  >
                    <option value="all" className="dark:bg-slate-900">
                      Família (Todos)
                    </option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id} className="dark:bg-slate-900">
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Alternar tema"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 md:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>

                {!isBusinessRoute && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => simulator.triggerFromHeader(location.pathname)}
                    data-testid="global-simulate-btn"
                    className={
                      isSimHighlighted
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : ''
                    }
                  >
                    <Calculator className="h-4 w-4" />
                    <span>
                      {selectedPendingCount > 0 ? `Simular (${selectedPendingCount})` : 'Simular'}
                    </span>
                  </Button>
                )}

                <Button type="button" onClick={onQuickLaunch} data-testid="global-quick-launch-btn">
                  <Plus className="h-4 w-4" />
                  <span>Lançar</span>
                </Button>
              </div>
            </div>
          </header>

          <StickySimulationBar />
        </div>

        <main className="mx-auto max-w-6xl px-4 py-5 pb-24 md:pb-10">{children}</main>
      </div>

      {/* Bottom Navigation Mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white py-1.5 md:hidden dark:border-slate-800 dark:bg-slate-900">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium transition ${
                  isActive
                    ? 'text-emerald-600 font-semibold dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.mobileLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
