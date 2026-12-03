import {
  createCostCenterSchema,
  createMemberSchema,
  updateCostCenterSchema,
  updateMemberSchema,
} from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  createCostCenter,
  createMember,
  deleteCostCenter,
  deleteMember,
  listCostCenters,
  listMembers,
  updateCostCenter,
  updateMember,
} from './members.service.js';

const idParamsSchema = z.object({ id: z.string().uuid() });

export const memberRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/members', { schema: { tags: ['members'], summary: 'Listar membros' } }, async (req) => {
    const includeInactive = (req.query as { includeInactive?: string })?.includeInactive === 'true';
    return listMembers(includeInactive);
  });

  app.post(
    '/api/members',
    {
      schema: {
        tags: ['members'],
        summary: 'Criar membro',
        body: toJsonSchema(createMemberSchema),
      },
    },
    async (req, reply) => {
      const parsed = createMemberSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid member data', details: parsed.error.flatten() });
      }
      const created = await createMember(parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/members/:id',
    {
      schema: {
        tags: ['members'],
        summary: 'Atualizar membro',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateMemberSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const b = updateMemberSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid member data', details: b.error.flatten() });
      const updated = await updateMember(p.data.id, b.data);
      if (!updated) return reply.code(404).send({ error: 'Member not found' });
      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/members/:id',
    { schema: { tags: ['members'], summary: 'Excluir membro', params: toJsonSchema(idParamsSchema) } },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const deleted = await deleteMember(p.data.id);
      if (!deleted) return reply.code(404).send({ error: 'Member not found' });
      return reply.code(204).send();
    },
  );

  app.get(
    '/api/cost-centers',
    { schema: { tags: ['cost-centers'], summary: 'Listar centros de custo' } },
    async (req) => {
      const includeInactive = (req.query as { includeInactive?: string })?.includeInactive === 'true';
      return listCostCenters(includeInactive);
    },
  );

  app.post(
    '/api/cost-centers',
    {
      schema: {
        tags: ['cost-centers'],
        summary: 'Criar centro de custo',
        body: toJsonSchema(createCostCenterSchema),
      },
    },
    async (req, reply) => {
      const parsed = createCostCenterSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid cost center data', details: parsed.error.flatten() });
      }
      const created = await createCostCenter(parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/cost-centers/:id',
    {
      schema: {
        tags: ['cost-centers'],
        summary: 'Atualizar centro de custo',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateCostCenterSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const b = updateCostCenterSchema.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: 'Invalid cost center data', details: b.error.flatten() });
      const updated = await updateCostCenter(p.data.id, b.data);
      if (!updated) return reply.code(404).send({ error: 'Cost center not found' });
      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/cost-centers/:id',
    {
      schema: {
        tags: ['cost-centers'],
        summary: 'Excluir centro de custo',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (req, reply) => {
      const p = idParamsSchema.safeParse(req.params);
      if (!p.success) return reply.code(400).send({ error: 'Invalid id parameter' });
      const deleted = await deleteCostCenter(p.data.id);
      if (!deleted) return reply.code(404).send({ error: 'Cost center not found' });
      return reply.code(204).send();
    },
  );
};
