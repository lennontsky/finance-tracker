import {
  createCategorySchema,
  financeScopeSchema,
  transactionTypeSchema,
  updateCategorySchema,
} from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from './categories.service.js';

const idParamsSchema = z.object({ id: z.string().uuid() });
const querySchema = z.object({
  type: transactionTypeSchema.optional(),
  scope: financeScopeSchema.optional(),
});

export const categoryRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/categories',
    { schema: { tags: ['categories'], summary: 'Listar categorias financeiras' } },
    async (req) => {
      const parsed = querySchema.safeParse(req.query);
      const type = parsed.success ? parsed.data.type : undefined;
      const scope = parsed.success && parsed.data.scope ? parsed.data.scope : 'personal';
      return listCategories(type, scope);
    },
  );

  app.post(
    '/api/categories',
    {
      schema: {
        tags: ['categories'],
        summary: 'Criar categoria financeira',
        body: toJsonSchema(createCategorySchema),
      },
    },
    async (req, reply) => {
      const parsed = createCategorySchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid category data', details: parsed.error.flatten() });
      }
      const created = await createCategory(parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/categories/:id',
    {
      schema: {
        tags: ['categories'],
        summary: 'Atualizar categoria financeira',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateCategorySchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const b = updateCategorySchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid category data', details: b.error.flatten() });
      const updated = await updateCategory(p.data.id, b.data);
      if (!updated) return reply.code(404).send({ error: 'Category not found' });
      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/categories/:id',
    {
      schema: {
        tags: ['categories'],
        summary: 'Excluir categoria financeira',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const deleted = await deleteCategory(p.data.id);
      if (!deleted) return reply.code(404).send({ error: 'Category not found' });
      return reply.code(204).send();
    },
  );
};
