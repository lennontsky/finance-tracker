import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { FinanceScope, Transaction } from '@finance-tracker/shared';
import { AppShell } from './components/layout/AppShell';
import { FinanceFilterProvider, useFinanceFilter } from './contexts/FinanceFilterContext';
import {
  PaymentSimulatorProvider,
  usePaymentSimulator,
} from './contexts/PaymentSimulatorContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { BatchPayBillsModal } from './features/finance/components/BatchPayBillsModal';
import { PaymentSimulatorModal } from './features/finance/components/PaymentSimulatorModal';
import { TransactionModal } from './features/finance/components/TransactionModal';
import {
  useCategories,
  useCostCenters,
  useFinanceMutations,
  useMembers,
  useRecurringBills,
} from './features/finance/hooks/useFinanceData';
import { isBillPending } from './features/finance/lib/payment-simulator';
import { BusinessPage } from './pages/BusinessPage';
import { DebtsPage } from './pages/DebtsPage';
import { OverviewPage } from './pages/OverviewPage';
import { PlanningPage } from './pages/PlanningPage';
import { SettingsPage } from './pages/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function AppRoutes() {
  const location = useLocation();
  const { monthYear, selectedMemberId } = useFinanceFilter();
  const simulator = usePaymentSimulator();
  const activeScope: FinanceScope = location.pathname.startsWith('/empresa')
    ? 'business'
    : 'personal';

  const { data: categories = [] } = useCategories(activeScope);
  const { data: members = [] } = useMembers();
  const { data: costCenters = [] } = useCostCenters();
  const { data: personalBills = [] } = useRecurringBills(monthYear, 'personal');
  const mutations = useFinanceMutations();

  const selectedBatchBills = personalBills.filter(
    (bill) => isBillPending(bill) && simulator.selectedIds.includes(bill.id),
  );

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  function handleQuickLaunch() {
    setEditingTx(null);
    setTxModalOpen(true);
  }

  function handleEditTransaction(tx: Transaction) {
    setEditingTx(tx);
    setTxModalOpen(true);
  }

  return (
    <AppShell onQuickLaunch={handleQuickLaunch}>
      <Routes>
        <Route path="/" element={<OverviewPage onEditTransaction={handleEditTransaction} />} />
        <Route path="/planejamento" element={<PlanningPage />} />
        <Route path="/dividas" element={<DebtsPage />} />
        <Route
          path="/empresa"
          element={<BusinessPage onEditTransaction={handleEditTransaction} />}
        />
        <Route path="/configuracoes" element={<SettingsPage />} />
      </Routes>

      <TransactionModal
        open={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        scope={editingTx ? editingTx.scope : activeScope}
        categories={categories}
        members={members}
        costCenters={costCenters}
        defaultMemberId={selectedMemberId}
        editingTransaction={editingTx}
        onCreate={(data) => mutations.createTransaction.mutateAsync(data)}
        onUpdate={(id, data) => mutations.updateTransaction.mutateAsync({ id, data })}
      />

      <PaymentSimulatorModal />

      <BatchPayBillsModal
        open={simulator.batchPayModalOpen}
        onClose={() => simulator.setBatchPayModalOpen(false)}
        bills={selectedBatchBills}
        adjustedAmounts={simulator.adjustedAmounts}
        monthYear={monthYear}
        members={members}
        isSubmitting={mutations.payRecurringBillsBatch.isPending}
        onConfirmBatch={async (items) => {
          await mutations.payRecurringBillsBatch.mutateAsync(items);
          simulator.pruneAfterPayment(items.map((item) => item.id));
          simulator.setBatchPayModalOpen(false);
        }}
      />
    </AppShell>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <FinanceFilterProvider>
          <PaymentSimulatorProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </PaymentSimulatorProvider>
        </FinanceFilterProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
