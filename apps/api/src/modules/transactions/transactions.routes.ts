import {
  createBusinessWithdrawalSchema,
  createTransactionSchema,
  financeScopeSchema,
  monthYearRegex,
  transactionTypeSchema,
  updateTransactionSchema,
} from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  createBusinessWithdrawal,
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from './transactions.service.js';

const idParamsSchema = z.object({ id: z.string().uuid() });
const listQuerySchema = z.object({
  monthYear: z.string().regex(monthYearRegex).optional(),
  type: transactionTypeSchema.optional(),
  scope: financeScopeSchema.optional(),
  memberId: z.string().uuid().optional(),
  costCenterId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
});

export const transactionRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/transactions',
    { schema: { tags: ['transactions'], summary: 'Listar transações financeiras' } },
    async (req) => {
      const parsed = listQuerySchema.safeParse(req.query);
      return listTransactions(parsed.success ? parsed.data : undefined);
    },
  );

  app.post(
    '/api/transactions',
    {
      schema: {
        tags: ['transactions'],
        summary: 'Criar transação financeira',
        body: toJsonSchema(createTransactionSchema),
      },
    },
    async (req, reply) => {
      const parsed = createTransactionSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid transaction data', details: parsed.error.flatten() });
      }
      const created = await createTransaction(parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/transactions/:id',
    {
      schema: {
        tags: ['transactions'],
        summary: 'Atualizar transação financeira',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateTransactionSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const b = updateTransactionSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid transaction data', details: b.error.flatten() });
      const updated = await updateTransaction(p.data.id, b.data);
      if (!updated) return reply.code(404).send({ error: 'Transaction not found' });
      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/transactions/:id',
    {
      schema: {
        tags: ['transactions'],
        summary: 'Excluir transação financeira',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const deleted = await deleteTransaction(p.data.id);
      if (!deleted) return reply.code(404).send({ error: 'Transaction not found' });
      return reply.code(204).send();
    },
  );

  app.post(
    '/api/business/withdrawals',
    {
      schema: {
        tags: ['business'],
        summary: 'Registrar retirada PJ -> PF vinculada atomicamente',
        body: toJsonSchema(createBusinessWithdrawalSchema),
      },
    },
    async (req, reply) => {
      const parsed = createBusinessWithdrawalSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid withdrawal data', details: parsed.error.flatten() });
      }
      const result = await createBusinessWithdrawal(parsed.data);
      return reply.code(201).send(result);
    },
  );
};
