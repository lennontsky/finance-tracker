import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { FinanceScope, Transaction } from '@finance-tracker/shared';
import { AppShell } from './components/layout/AppShell';
import { FinanceFilterProvider, useFinanceFilter } from './contexts/FinanceFilterContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { TransactionModal } from './features/finance/components/TransactionModal';
import {
  useCategories,
  useCostCenters,
  useFinanceMutations,
  useMembers,
} from './features/finance/hooks/useFinanceData';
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
  const { selectedMemberId } = useFinanceFilter();
  const activeScope: FinanceScope = location.pathname.startsWith('/empresa')
    ? 'business'
    : 'personal';

  const { data: categories = [] } = useCategories(activeScope);
  const { data: members = [] } = useMembers();
  const { data: costCenters = [] } = useCostCenters();
  const mutations = useFinanceMutations();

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
    </AppShell>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <FinanceFilterProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </FinanceFilterProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
