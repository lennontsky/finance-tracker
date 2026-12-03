import {
  financeScopeSchema,
  getCurrentMonthYear,
  importSpreadsheetSchema,
  monthYearRegex,
} from '@finance-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import { exportSpreadsheet, importSpreadsheet } from './spreadsheet.service.js';

const exportQuerySchema = z.object({
  monthYear: z.string().regex(monthYearRegex).optional(),
  scope: financeScopeSchema.optional(),
});

export const spreadsheetRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/spreadsheet/export',
    { schema: { tags: ['spreadsheet'], summary: 'Exportar dados financeiros por aba mensal (YYYY-MM)' } },
    async (req) => {
      const parsed = exportQuerySchema.safeParse(req.query);
      const monthYear = parsed.success && parsed.data.monthYear
        ? parsed.data.monthYear
        : getCurrentMonthYear();
      const scope = parsed.success && parsed.data.scope ? parsed.data.scope : 'personal';
      return exportSpreadsheet(monthYear, scope);
    },
  );

  app.post(
    '/api/spreadsheet/import',
    {
      schema: {
        tags: ['spreadsheet'],
        summary: 'Importar planilha mensal (.xlsx parseado)',
        body: toJsonSchema(importSpreadsheetSchema),
      },
    },
    async (req, reply) => {
      const parsed = importSpreadsheetSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid spreadsheet payload', details: parsed.error.flatten() });
      }
      return importSpreadsheet(parsed.data);
    },
  );
};
