import { restoreBackupSchema } from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import { exportBackup, restoreBackup } from './backup.service.js';

/**
 * Full database JSON backup and restore routes.
 *
 * Security boundary: these routes intentionally operate strictly within the
 * private network perimeter (`homelab_net` / Tailscale) and must NOT be exposed
 * directly to the public internet. They are NOT gated by `INTERNAL_API_KEY`
 * because the first-party Web PWA (`SettingsPage`) calls them directly without
 * service credentials.
 */
export const backupRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/backup',
    {
      schema: {
        tags: ['backup'],
        summary: 'Exportar backup completo em JSON (todas as 8 tabelas)',
        description:
          'Uso restrito ao perímetro privado (`homelab_net` / Tailscale). Consumido diretamente pela tela de Configurações do Web PWA.',
      },
    },
    async () => exportBackup(),
  );

  app.post(
    '/api/backup/restore',
    {
      schema: {
        tags: ['backup'],
        summary: 'Restaurar backup JSON (replace ou merge em transação atômica)',
        description:
          'Uso restrito ao perímetro privado (`homelab_net` / Tailscale). Consumido diretamente pela tela de Configurações do Web PWA.',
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
