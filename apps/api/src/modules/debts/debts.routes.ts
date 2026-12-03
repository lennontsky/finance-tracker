import {
  createDebtSchema,
  financeScopeSchema,
  monthYearRegex,
  payDebtInstallmentSchema,
  updateDebtPaymentDateSchema,
  updateDebtSchema,
} from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  createDebt,
  deleteDebt,
  getDebtAmortizationSchedule,
  listDebts,
  payDebtInstallment,
  updateDebt,
  updateDebtPaymentDate,
} from './debts.service.js';

const idParamsSchema = z.object({ id: z.string().uuid() });
const debtPaymentParamsSchema = z.object({
  id: z.string().uuid(),
  transactionId: z.string().uuid(),
});
const listQuerySchema = z.object({
  monthYear: z.string().regex(monthYearRegex).optional(),
  scope: financeScopeSchema.optional(),
});
const scheduleQuerySchema = z.object({
  monthYear: z.string().regex(monthYearRegex),
  months: z.coerce.number().int().min(1).max(60).default(12),
  scope: financeScopeSchema.optional(),
});

export const debtRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/debts',
    { schema: { tags: ['debts'], summary: 'Listar dívidas e parcelamentos' } },
    async (req) => {
      const parsed = listQuerySchema.safeParse(req.query);
      const monthYear = parsed.success ? parsed.data.monthYear : undefined;
      const scope = parsed.success && parsed.data.scope ? parsed.data.scope : 'personal';
      return listDebts(monthYear, scope);
    },
  );

  app.get(
    '/api/debts/schedule',
    { schema: { tags: ['debts'], summary: 'Curva de amortização projetada (12 meses)' } },
    async (req, reply) => {
      const parsed = scheduleQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid schedule query', details: parsed.error.flatten() });
      }
      return getDebtAmortizationSchedule(
        parsed.data.monthYear,
        parsed.data.months,
        parsed.data.scope ?? 'personal',
      );
    },
  );

  app.post(
    '/api/debts',
    {
      schema: {
        tags: ['debts'],
        summary: 'Cadastrar nova dívida ou parcelamento',
        body: toJsonSchema(createDebtSchema),
      },
    },
    async (req, reply) => {
      const parsed = createDebtSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid debt data', details: parsed.error.flatten() });
      }
      const created = await createDebt(parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/debts/:id',
    {
      schema: {
        tags: ['debts'],
        summary: 'Atualizar dívida ou parcelamento',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateDebtSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const b = updateDebtSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid debt data', details: b.error.flatten() });
      const updated = await updateDebt(p.data.id, b.data);
      if (!updated) return reply.code(404).send({ error: 'Debt not found' });
      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/debts/:id',
    {
      schema: {
        tags: ['debts'],
        summary: 'Excluir dívida ou parcelamento',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const deleted = await deleteDebt(p.data.id);
      if (!deleted) return reply.code(404).send({ error: 'Debt not found' });
      return reply.code(204).send();
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/debts/:id/pay',
    {
      schema: {
        tags: ['debts'],
        summary: 'Quitar parcela ou amortizar dívida gerando despesa no extrato',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(payDebtInstallmentSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const b = payDebtInstallmentSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid payment data', details: b.error.flatten() });
      const result = await payDebtInstallment(p.data.id, b.data);
      if (!result) return reply.code(404).send({ error: 'Debt not found' });
      return reply.code(200).send(result);
    },
  );

  app.patch<{ Params: { id: string; transactionId: string } }>(
    '/api/debts/:id/payments/:transactionId',
    {
      schema: {
        tags: ['debts'],
        summary: 'Editar data de pagamento de uma parcela/amortização quitada',
        params: toJsonSchema(debtPaymentParamsSchema),
        body: toJsonSchema(updateDebtPaymentDateSchema),
      },
    },
    async (req, reply) => {
      const p = debtPaymentParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid debt or transaction id parameter' });
      const b = updateDebtPaymentDateSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid payment date data', details: b.error.flatten() });
      const updated = await updateDebtPaymentDate(p.data.id, p.data.transactionId, b.data);
      if (!updated) return reply.code(404).send({ error: 'Debt payment not found' });
      return reply.code(200).send(updated);
    },
  );
};
