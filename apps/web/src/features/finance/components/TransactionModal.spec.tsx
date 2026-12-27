import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TransactionModal } from './TransactionModal';

afterEach(cleanup);

const mockCategories = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Alimentação',
    color: 'amber',
    icon: 'Utensils',
    type: 'expense' as const,
    scope: 'personal' as const,
    isDefault: true,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
];

const mockMembers = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Member A',
    avatarColor: 'indigo',
    isActive: true,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
];

describe('TransactionModal', () => {
  it('envia criação de nova despesa com valor em centavos', async () => {
    const onCreate = vi.fn().mockResolvedValue({});
    const onUpdate = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();

    render(
      <TransactionModal
        open={true}
        onClose={onClose}
        scope="personal"
        categories={mockCategories}
        members={mockMembers}
        costCenters={[]}
        onCreate={onCreate}
        onUpdate={onUpdate}
      />,
    );

    fireEvent.change(screen.getByTestId('tx-amount-input'), { target: { value: '59,90' } });
    fireEvent.change(screen.getByTestId('tx-description-input'), {
      target: { value: 'Padaria do Bairro' },
    });
    fireEvent.click(screen.getByTestId('tx-submit-btn'));

    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1));
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'expense',
        scope: 'personal',
        amount: 5990,
        description: 'Padaria do Bairro',
        categoryId: '11111111-1111-4111-8111-111111111111',
      }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it('preenche valores existentes e dispara onUpdate ao editar lançamento', async () => {
    const onCreate = vi.fn().mockResolvedValue({});
    const onUpdate = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();

    render(
      <TransactionModal
        open={true}
        onClose={onClose}
        scope="personal"
        categories={mockCategories}
        members={mockMembers}
        costCenters={[]}
        editingTransaction={{
          id: '33333333-3333-4333-8333-333333333333',
          type: 'expense',
          scope: 'personal',
          amount: 12000,
          description: 'Supermercado',
          categoryId: '11111111-1111-4111-8111-111111111111',
          paymentMethod: 'pix',
          memberId: '22222222-2222-4222-8222-222222222222',
          costCenterId: null,
          linkedTransactionId: null,
          recurringBillId: null,
          debtId: null,
          transactionDate: '2026-12-01T12:00:00.000Z',
          createdAt: '2026-12-01T12:00:00.000Z',
        }}
        onCreate={onCreate}
        onUpdate={onUpdate}
      />,
    );

    expect(screen.getByTestId('tx-description-input')).toHaveValue('Supermercado');
    fireEvent.change(screen.getByTestId('tx-description-input'), {
      target: { value: 'Supermercado Atualizado' },
    });
    fireEvent.click(screen.getByTestId('tx-submit-btn'));

    await waitFor(() => expect(onUpdate).toHaveBeenCalledTimes(1));
    expect(onUpdate).toHaveBeenCalledWith(
      '33333333-3333-4333-8333-333333333333',
      expect.objectContaining({
        amount: 12000,
        description: 'Supermercado Atualizado',
      }),
    );
  });
});
