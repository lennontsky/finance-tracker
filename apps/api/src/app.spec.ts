import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('./db/client.js', () => ({
  db: {
    execute: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    query: {
      members: { findMany: vi.fn().mockResolvedValue([]) },
      costCenters: { findMany: vi.fn().mockResolvedValue([]) },
      categories: { findMany: vi.fn().mockResolvedValue([]) },
      transactions: { findMany: vi.fn().mockResolvedValue([]) },
      recurringBills: { findMany: vi.fn().mockResolvedValue([]) },
      recurringBillSkips: { findMany: vi.fn().mockResolvedValue([]) },
      debts: { findMany: vi.fn().mockResolvedValue([]) },
      budgets: { findFirst: vi.fn().mockResolvedValue(null) },
    },
    select: vi.fn(() => ({ from: vi.fn().mockResolvedValue([]) })),
  },
  closeDatabase: vi.fn().mockResolvedValue(undefined),
}));

import { buildServer } from './app.js';

describe('Finance Tracker Fastify App (route smoke)', () => {
  let app: Awaited<ReturnType<typeof buildServer>>;

  beforeAll(async () => {
    process.env.SKIP_DB_SETUP = 'true';
    app = await buildServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health responde 200 com status ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe('ok');
    expect(body.database).toBe('connected');
  });

  it('POST /api/transactions rejeita payload inválido com 400', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/transactions',
      payload: { amount: -10, description: '' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('GET /api/summary/:monthYear retorna resumo consolidado', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/summary/2026-12' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      monthYear: '2026-12',
      scope: 'personal',
      totalIncome: 0,
      totalExpenses: 0,
      balance: 0,
    });
  });

  it('GET /api/integrations/calendar/bills retorna array vazio sem contas', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/integrations/calendar/bills?startDate=2026-12-01&endDate=2026-12-31',
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([]);
  });
});
