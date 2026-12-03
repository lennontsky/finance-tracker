import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { SimulationBalanceMode } from '../features/finance/lib/payment-simulator';
import { parseBRLInputToCents } from '../lib/currency';
import { useFinanceFilter } from './FinanceFilterContext';

type PaymentSimulatorContextValue = {
  isActive: boolean;
  setActive: (active: boolean) => void;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  batchPayModalOpen: boolean;
  setBatchPayModalOpen: (open: boolean) => void;
  isHeroScrolledOut: boolean;
  setHeroScrolledOut: (scrolledOut: boolean) => void;
  selectedIds: string[];
  toggleBill: (id: string, activateOnSelect?: boolean) => void;
  setSelectedIds: (ids: string[]) => void;
  clearSelection: () => void;
  adjustedAmounts: Record<string, number>;
  setAdjustedAmount: (billId: string, cents: number | null, expectedAmount: number) => void;
  balanceMode: SimulationBalanceMode;
  setBalanceMode: (mode: SimulationBalanceMode) => void;
  customBaseInput: string;
  customBaseCents: number;
  setCustomBaseInput: (raw: string) => void;
  triggerFromHeader: (pathname: string) => void;
  exitSimulation: () => void;
  pruneAfterPayment: (billIds: string[]) => void;
};

const PaymentSimulatorContext = createContext<PaymentSimulatorContextValue | null>(null);

/**
 * Mantém o estado efêmero do Modo Simulação de Pagamentos (PF) durante a sessão,
 * reiniciando automaticamente seleções e ajustes temporários ao trocar de mês.
 */
export function PaymentSimulatorProvider({ children }: { children: ReactNode }) {
  const { monthYear } = useFinanceFilter();

  const [isActive, setActive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [batchPayModalOpen, setBatchPayModalOpen] = useState(false);
  const [isHeroScrolledOut, setHeroScrolledOut] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [adjustedAmounts, setAdjustedAmounts] = useState<Record<string, number>>({});
  const [balanceMode, setBalanceMode] = useState<SimulationBalanceMode>('projected');
  const [customBaseInput, setCustomBaseInput] = useState('0,00');

  useEffect(() => {
    setActive(false);
    setModalOpen(false);
    setBatchPayModalOpen(false);
    setHeroScrolledOut(false);
    setSelectedIds([]);
    setAdjustedAmounts({});
  }, [monthYear]);

  const toggleBill = useCallback((id: string, activateOnSelect = true) => {
    setSelectedIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        return prev.filter((item) => item !== id);
      }
      if (activateOnSelect) {
        setActive(true);
      }
      return [...prev, id];
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const setAdjustedAmount = useCallback(
    (billId: string, cents: number | null, expectedAmount: number) => {
      setAdjustedAmounts((prev) => {
        if (cents === null || cents <= 0 || cents === expectedAmount) {
          if (!(billId in prev)) return prev;
          const next = { ...prev };
          delete next[billId];
          return next;
        }
        return { ...prev, [billId]: cents };
      });
    },
    [],
  );

  const triggerFromHeader = useCallback((pathname: string) => {
    if (pathname === '/') {
      setModalOpen(false);
      setActive((prev) => !prev);
      return;
    }
    setModalOpen((prev) => !prev);
  }, []);

  const exitSimulation = useCallback(() => {
    setActive(false);
    setModalOpen(false);
    setHeroScrolledOut(false);
  }, []);

  const pruneAfterPayment = useCallback((billIds: string[]) => {
    if (billIds.length === 0) return;
    const paidSet = new Set(billIds);
    setSelectedIds((prev) => prev.filter((id) => !paidSet.has(id)));
    setAdjustedAmounts((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const id of billIds) {
        if (id in next) {
          delete next[id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const customBaseCents = parseBRLInputToCents(customBaseInput);

  return (
    <PaymentSimulatorContext.Provider
      value={{
        isActive,
        setActive,
        modalOpen,
        setModalOpen,
        batchPayModalOpen,
        setBatchPayModalOpen,
        isHeroScrolledOut,
        setHeroScrolledOut,
        selectedIds,
        toggleBill,
        setSelectedIds,
        clearSelection,
        adjustedAmounts,
        setAdjustedAmount,
        balanceMode,
        setBalanceMode,
        customBaseInput,
        customBaseCents,
        setCustomBaseInput,
        triggerFromHeader,
        exitSimulation,
        pruneAfterPayment,
      }}
    >
      {children}
    </PaymentSimulatorContext.Provider>
  );
}

export function usePaymentSimulator() {
  const ctx = useContext(PaymentSimulatorContext);
  if (!ctx) {
    throw new Error('usePaymentSimulator must be used inside PaymentSimulatorProvider');
  }
  return ctx;
}
