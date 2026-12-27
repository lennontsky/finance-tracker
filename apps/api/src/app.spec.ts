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

import { buildServer, resolveCorsOrigin } from './app.js';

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

  it('resolveCorsOrigin faz parse de lista separada por vírgula e aplica fallbacks seguros', () => {
    expect(resolveCorsOrigin('http://homelab-server:4343, https://finance.local ', 'production')).toEqual([
      'http://homelab-server:4343',
      'https://finance.local',
    ]);
    expect(resolveCorsOrigin(undefined, 'development')).toEqual(['http://localhost:5174']);
    expect(resolveCorsOrigin(undefined, 'production')).toBe(false);
  });

  it('CORS permite apenas origens configuradas (fallback dev http://localhost:5174)', async () => {
    const allowed = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'http://localhost:5174' },
    });
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5174');

    const disallowed = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'https://untrusted.example.com' },
    });
    expect(disallowed.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('INTERNAL_API_KEY protege /api/integrations/calendar/bills quando configurada', async () => {
    const originalKey = process.env.INTERNAL_API_KEY;
    process.env.INTERNAL_API_KEY = 'super-secret-key';

    try {
      const missing = await app.inject({
        method: 'GET',
        url: '/api/integrations/calendar/bills',
      });
      expect(missing.statusCode).toBe(401);

      const invalid = await app.inject({
        method: 'GET',
        url: '/api/integrations/calendar/bills',
        headers: { 'x-api-key': 'wrong-key' },
      });
      expect(invalid.statusCode).toBe(401);

      const validHeader = await app.inject({
        method: 'GET',
        url: '/api/integrations/calendar/bills',
        headers: { 'x-api-key': 'super-secret-key' },
      });
      expect(validHeader.statusCode).toBe(200);

      const validBearer = await app.inject({
        method: 'GET',
        url: '/api/integrations/calendar/bills',
        headers: { authorization: 'Bearer super-secret-key' },
      });
      expect(validBearer.statusCode).toBe(200);
    } finally {
      if (originalKey === undefined) {
        delete process.env.INTERNAL_API_KEY;
      } else {
        process.env.INTERNAL_API_KEY = originalKey;
      }
    }
  });
});
