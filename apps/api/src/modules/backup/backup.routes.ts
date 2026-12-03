import { restoreBackupSchema } from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import { exportBackup, restoreBackup } from './backup.service.js';

export const backupRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/backup',
    { schema: { tags: ['backup'], summary: 'Exportar backup completo em JSON (todas as 8 tabelas)' } },
    async () => exportBackup(),
  );

  app.post(
    '/api/backup/restore',
    {
      schema: {
        tags: ['backup'],
        summary: 'Restaurar backup JSON (replace ou merge em transação atômica)',
        body: toJsonSchema(restoreBackupSchema),
      },
    },
    async (req, reply) => {
      const parsed = restoreBackupSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid backup payload', details: parsed.error.flatten() });
      }
      return restoreBackup(parsed.data);
    },
  );
};
