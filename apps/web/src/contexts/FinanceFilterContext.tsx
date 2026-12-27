import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getCurrentMonthYear, shiftMonthYear } from '@finance-tracker/shared';

type FinanceFilterContextValue = {
  monthYear: string;
  setMonthYear: (monthYear: string) => void;
  goToPreviousMonth: () => void;
  goToNextMonth: () => void;
  selectedMemberId: string; // 'all' | uuid
  setSelectedMemberId: (id: string) => void;
};

const FinanceFilterContext = createContext<FinanceFilterContextValue | null>(null);
const MEMBER_FILTER_KEY = 'ft_active_member_filter_v1';

export function FinanceFilterProvider({ children }: { children: ReactNode }) {
  const [monthYear, setMonthYear] = useState<string>(() => getCurrentMonthYear());
  const [selectedMemberId, setSelectedMemberId] = useState<string>(() => {
    return localStorage.getItem(MEMBER_FILTER_KEY) || 'all';
  });

  useEffect(() => {
    localStorage.setItem(MEMBER_FILTER_KEY, selectedMemberId);
  }, [selectedMemberId]);

  return (
    <FinanceFilterContext.Provider
      value={{
        monthYear,
        setMonthYear,
        goToPreviousMonth: () => setMonthYear((prev) => shiftMonthYear(prev, -1)),
        goToNextMonth: () => setMonthYear((prev) => shiftMonthYear(prev, 1)),
        selectedMemberId,
        setSelectedMemberId,
      }}
    >
      {children}
    </FinanceFilterContext.Provider>
  );
}

export function useFinanceFilter() {
  const ctx = useContext(FinanceFilterContext);
  if (!ctx) throw new Error('useFinanceFilter must be used inside FinanceFilterProvider');
  return ctx;
}
