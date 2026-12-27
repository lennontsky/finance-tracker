import { and, asc, eq, isNotNull } from 'drizzle-orm';
import type { CalendarBillItem, FinanceScope } from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../../db/client.js';
import { recurringBills, recurringBillSkips, transactions } from '../../db/schema.js';
import { requireInternalApiKey } from '../../lib/internal-auth.js';

const COLOR_NAME_TO_HEX: Record<string, string> = {
  indigo: '#6366f1',
  amber: '#f59e0b',
  emerald: '#10b981',
  sky: '#0ea5e9',
  purple: '#a855f7',
  rose: '#f43f5e',
  blue: '#3b82f6',
  orange: '#f97316',
};

const querySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  scope: z.enum(['personal', 'business']).optional(),
});

export async function getCalendarBillsFeed(params: {
  startDate?: string;
  endDate?: string;
  scope?: FinanceScope;
}): Promise<CalendarBillItem[]> {
  const now = new Date();
  const qStart = params.startDate
    ? new Date(params.startDate)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const qEnd = params.endDate
    ? new Date(params.endDate)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

  const billConditions = [eq(recurringBills.isActive, true)];
  if (params.scope) {
    billConditions.push(eq(recurringBills.scope, params.scope));
  }

  const [billsList, skipsList, paidTxs] = await Promise.all([
    db.query.recurringBills.findMany({
      where: and(...billConditions),
      with: { category: true },
      orderBy: [asc(recurringBills.dueDay)],
    }),
    db.select().from(recurringBillSkips),
    db.query.transactions.findMany({
      where: and(
        eq(transactions.type, 'expense'),
        isNotNull(transactions.recurringBillId),
      ),
    }),
  ]);

  const skipSet = new Set(skipsList.map((s) => `${s.recurringBillId}_${s.monthYear}`));
  const paidMap = new Map<string, (typeof paidTxs)[0]>();
  for (const tx of paidTxs) {
    if (tx.recurringBillId && tx.transactionDate) {
      paidMap.set(`${tx.recurringBillId}_${tx.transactionDate.slice(0, 7)}`, tx);
    }
  }

  const items: CalendarBillItem[] = [];
  const curr = new Date(Date.UTC(qStart.getUTCFullYear(), qStart.getUTCMonth(), 1));
  const endMonth = new Date(Date.UTC(qEnd.getUTCFullYear(), qEnd.getUTCMonth(), 1));

  while (curr <= endMonth) {
    const year = curr.getUTCFullYear();
    const month = curr.getUTCMonth() + 1;
    const monthYear = `${year}-${String(month).padStart(2, '0')}`;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

    for (const bill of billsList) {
      const actualDueDay = Math.min(bill.dueDay, daysInMonth);
      const dateKey = `${monthYear}-${String(actualDueDay).padStart(2, '0')}`;
      const occStart = new Date(`${dateKey}T00:00:00.000Z`);
      const occEnd = new Date(`${dateKey}T23:59:59.999Z`);

      if (occEnd >= qStart && occStart <= qEnd) {
        const paidTx = paidMap.get(`${bill.id}_${monthYear}`);
        const isSkipped = skipSet.has(`${bill.id}_${monthYear}`);
        const rawColor = bill.category?.color || 'amber';
        const categoryColor = rawColor.startsWith('#')
          ? rawColor
          : COLOR_NAME_TO_HEX[rawColor] || '#f59e0b';

        items.push({
          id: `bill_${bill.id}_${monthYear}`,
          billId: bill.id,
          title: bill.title,
          categoryName: bill.category?.name || 'Conta Fixa',
          categoryColor,
          scope: bill.scope as FinanceScope,
          dueDate: `${dateKey}T12:00:00.000Z`,
          monthYear,
          dueDay: bill.dueDay,
          expectedAmount: bill.expectedAmount,
          paidAmount: paidTx?.amount,
          paidAt: paidTx?.transactionDate,
          paidTransactionId: paidTx?.id,
          status: paidTx ? 'paid' : isSkipped ? 'skipped' : 'pending',
        });
      }
    }

    curr.setUTCMonth(curr.getUTCMonth() + 1);
  }

  items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return items;
}

/**
 * Service-to-service integration routes intended to run on the internal Docker
 * network (`homelab_net`), consumed by sibling services such as `homelab-bot`
 * and `health-tracker`.
 *
 * When `INTERNAL_API_KEY` is configured, callers must provide it via either
 * the `x-api-key` header or `Authorization: Bearer <key>`. When unset, routes
 * stay open on the private network for backwards compatibility.
 */
export const integrationRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/integrations/calendar/bills',
    {
      preHandler: requireInternalApiKey,
      schema: {
        tags: ['integrations'],
        summary: 'Feed de contas fixas para integração com calendário externo (Onda 4)',
        description:
          'Rota interna na rede Docker `homelab_net` (ex.: `homelab-bot` e `health-tracker`). Quando `INTERNAL_API_KEY` está definida, exige header `x-api-key` ou `Authorization: Bearer <key>`.',
        security: [{}, { internalApiKey: [] }],
      },
    },
    async (req) => {
      const parsed = querySchema.safeParse(req.query);
      return getCalendarBillsFeed(parsed.success ? parsed.data : {});
    },
  );
};
