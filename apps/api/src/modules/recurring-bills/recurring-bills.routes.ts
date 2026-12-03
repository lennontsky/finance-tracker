import {
  createRecurringBillSchema,
  financeScopeSchema,
  monthYearRegex,
  payRecurringBillSchema,
  toggleSkipRecurringBillSchema,
  updateRecurringBillSchema,
} from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  createRecurringBill,
  deleteRecurringBill,
  listRecurringBills,
  payRecurringBill,
  toggleSkipRecurringBill,
  updateRecurringBill,
} from './recurring-bills.service.js';

const idParamsSchema = z.object({ id: z.string().uuid() });
const listQuerySchema = z.object({
  monthYear: z.string().regex(monthYearRegex).optional(),
  scope: financeScopeSchema.optional(),
});

export const recurringBillRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/recurring-bills',
    { schema: { tags: ['recurring-bills'], summary: 'Listar contas fixas recorrentes' } },
    async (req) => {
      const parsed = listQuerySchema.safeParse(req.query);
      const monthYear = parsed.success ? parsed.data.monthYear : undefined;
      const scope = parsed.success && parsed.data.scope ? parsed.data.scope : 'personal';
      return listRecurringBills(monthYear, scope);
    },
  );

  app.post(
    '/api/recurring-bills',
    {
      schema: {
        tags: ['recurring-bills'],
        summary: 'Criar conta fixa recorrente',
        body: toJsonSchema(createRecurringBillSchema),
      },
    },
    async (req, reply) => {
      const parsed = createRecurringBillSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid recurring bill data', details: parsed.error.flatten() });
      }
      const created = await createRecurringBill(parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/recurring-bills/:id',
    {
      schema: {
        tags: ['recurring-bills'],
        summary: 'Atualizar conta fixa recorrente',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateRecurringBillSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const b = updateRecurringBillSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid recurring bill data', details: b.error.flatten() });
      const updated = await updateRecurringBill(p.data.id, b.data);
      if (!updated) return reply.code(404).send({ error: 'Recurring bill not found' });
      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/recurring-bills/:id',
    {
      schema: {
        tags: ['recurring-bills'],
        summary: 'Excluir conta fixa recorrente',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const deleted = await deleteRecurringBill(p.data.id);
      if (!deleted) return reply.code(404).send({ error: 'Recurring bill not found' });
      return reply.code(204).send();
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/recurring-bills/:id/pay',
    {
      schema: {
        tags: ['recurring-bills'],
        summary: 'Quitar conta fixa no mês gerando despesa no extrato',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(payRecurringBillSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const b = payRecurringBillSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid payment data', details: b.error.flatten() });
      const result = await payRecurringBill(p.data.id, b.data);
      if (!result) return reply.code(404).send({ error: 'Recurring bill not found' });
      return reply.code(200).send(result);
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/recurring-bills/:id/toggle-skip',
    {
      schema: {
        tags: ['recurring-bills'],
        summary: 'Alternar status de pular conta fixa no mês',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(toggleSkipRecurringBillSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const b = toggleSkipRecurringBillSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid skip data', details: b.error.flatten() });
      const result = await toggleSkipRecurringBill(p.data.id, b.data.monthYear, b.data.skipped);
      if (!result) return reply.code(404).send({ error: 'Recurring bill not found' });
      return reply.code(200).send(result);
    },
  );
};
