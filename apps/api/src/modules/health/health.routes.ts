import { sql } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/health',
    {
      schema: {
        tags: ['health'],
        summary: 'Health check da API e conectividade PostgreSQL',
      },
    },
    async (_request, reply) => {
      try {
        await db.execute(sql`SELECT 1`);
        return {
          status: 'ok',
          service: 'finance-tracker-api',
          database: 'connected',
          timestamp: new Date().toISOString(),
        };
      } catch (err: unknown) {
        app.log.error(err);
        return reply.code(503).send({
          status: 'error',
          service: 'finance-tracker-api',
          database: 'disconnected',
          timestamp: new Date().toISOString(),
        });
      }
    },
  );
};
