import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SimulationMetrics } from '../lib/payment-simulator';
import { PaymentSimulatorHero } from './PaymentSimulatorHero';

afterEach(cleanup);

function makeMetrics(overrides: Partial<SimulationMetrics> = {}): SimulationMetrics {
  return {
    pendingBills: [
      {
        id: 'b1',
        title: 'Aluguel',
        categoryId: 'cat-1',
        scope: 'personal',
        expectedAmount: 350000,
        dueDay: 7,
        isActive: true,
        status: 'pending',
        skippedThisMonth: false,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      {
        id: 'b2',
        title: 'Luz',
        categoryId: 'cat-1',
        scope: 'personal',
        expectedAmount: 20000,
        dueDay: 14,
        isActive: true,
        status: 'pending',
        skippedThisMonth: false,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    selectedBills: [
      {
        id: 'b1',
        title: 'Aluguel',
        categoryId: 'cat-1',
        scope: 'personal',
        expectedAmount: 350000,
        dueDay: 7,
        isActive: true,
        status: 'pending',
        skippedThisMonth: false,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    unselectedBills: [
      {
        id: 'b2',
        title: 'Luz',
        categoryId: 'cat-1',
        scope: 'personal',
        expectedAmount: 20000,
        dueDay: 14,
        isActive: true,
        status: 'pending',
        skippedThisMonth: false,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    pendingSumCents: 370000,
    selectedSumCents: 350000,
    remainingSumCents: 20000,
    projectedBaseCents: 800000,
    cashBaseCents: 400000,
    activeBaseCents: 800000,
    leftoverCents: 450000,
    simulatedExpensesCents: 450000,
    commitmentPct: 44,
    ...overrides,
  };
}

describe('PaymentSimulatorHero', () => {
  it('renderiza os 4 KPIs simulados e aciona callbacks de base e ações', () => {
    const onBalanceModeChange = vi.fn();
    const onCustomBaseInputChange = vi.fn();
    const onSelectWhatFits = vi.fn();
    const onClearSelection = vi.fn();
    const onOpenBatchPay = vi.fn();
    const onExit = vi.fn();

    render(
      <PaymentSimulatorHero
        metrics={makeMetrics()}
        balanceMode="projected"
        customBaseInput="5000,00"
        onBalanceModeChange={onBalanceModeChange}
        onCustomBaseInputChange={onCustomBaseInputChange}
        onSelectWhatFits={onSelectWhatFits}
        onClearSelection={onClearSelection}
        onOpenBatchPay={onOpenBatchPay}
        onExit={onExit}
      />,
    );

    expect(screen.getByText('Saldo Simulado (Sobra)')).toBeInTheDocument();
    expect(screen.getByText('1 de 2 contas marcadas')).toBeInTheDocument();
    expect(screen.getByText('44% comprometido')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Caixa Atual/i }));
    expect(onBalanceModeChange).toHaveBeenCalledWith('cash');

    fireEvent.click(screen.getByRole('button', { name: 'Cabe no saldo' }));
    expect(onSelectWhatFits).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
    expect(onClearSelection).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Pagar selecionadas (1)' }));
    expect(onOpenBatchPay).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Sair da simulação' }));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('exibe input livre no modo custom e rótulo de déficit quando saldo é negativo', () => {
    const onCustomBaseInputChange = vi.fn();

    render(
      <PaymentSimulatorHero
        metrics={makeMetrics({ leftoverCents: -50000, commitmentPct: 120 })}
        balanceMode="custom"
        customBaseInput="3000,00"
        onBalanceModeChange={vi.fn()}
        onCustomBaseInputChange={onCustomBaseInputChange}
        onSelectWhatFits={vi.fn()}
        onClearSelection={vi.fn()}
        onOpenBatchPay={vi.fn()}
        onExit={vi.fn()}
        isInsideModal
      />,
    );

    expect(screen.getByText('Déficit na Simulação')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument();

    const input = screen.getByLabelText('Valor disponível hoje');
    fireEvent.change(input, { target: { value: '4200,00' } });
    expect(onCustomBaseInputChange).toHaveBeenCalledWith('4200,00');
  });
});
