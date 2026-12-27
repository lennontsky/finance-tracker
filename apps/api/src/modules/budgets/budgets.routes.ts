import {
  financeScopeSchema,
  monthYearRegex,
  updateBudgetSchema,
} from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import { getBudget, getFinanceSummary, saveBudget } from './budgets.service.js';

const monthParamsSchema = z.object({
  monthYear: z.string().regex(monthYearRegex, 'Formato deve ser YYYY-MM'),
});
const scopeQuerySchema = z.object({
  scope: financeScopeSchema.optional(),
  memberId: z.string().uuid().optional(),
});

export const budgetRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Params: { monthYear: string } }>(
    '/api/budgets/:monthYear',
    {
      schema: {
        tags: ['budgets'],
        summary: 'Obter planejamento orçamentário do mês',
        params: toJsonSchema(monthParamsSchema),
      },
    },
    async (req, reply) => {
      const p = monthParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid monthYear parameter' });
      const q = scopeQuerySchema.safeParse(req.query);
      const scope = q.success && q.data.scope ? q.data.scope : 'personal';
      return getBudget(p.data.monthYear, scope);
    },
  );

  app.put<{ Params: { monthYear: string } }>(
    '/api/budgets/:monthYear',
    {
      schema: {
        tags: ['budgets'],
        summary: 'Salvar ou atualizar planejamento orçamentário do mês',
        params: toJsonSchema(monthParamsSchema),
        body: toJsonSchema(updateBudgetSchema),
      },
    },
    async (req, reply) => {
      const p = monthParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid monthYear parameter' });
      const b = updateBudgetSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid budget data', details: b.error.flatten() });
      const q = scopeQuerySchema.safeParse(req.query);
      const scope = q.success && q.data.scope ? q.data.scope : 'personal';
      return saveBudget(p.data.monthYear, b.data, scope);
    },
  );

  app.get<{ Params: { monthYear: string } }>(
    '/api/summary/:monthYear',
    {
      schema: {
        tags: ['budgets'],
        summary: 'Obter resumo financeiro consolidado do mês',
        params: toJsonSchema(monthParamsSchema),
      },
    },
    async (req, reply) => {
      const p = monthParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid monthYear parameter' });
      const q = scopeQuerySchema.safeParse(req.query);
      const scope = q.success && q.data.scope ? q.data.scope : 'personal';
      const memberId = q.success ? q.data.memberId : undefined;
      return getFinanceSummary(p.data.monthYear, scope, memberId);
    },
  );
};
