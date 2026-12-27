import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { closeDatabase } from './db/client.js';
import { ensureDatabaseSetup } from './db/setup.js';
import { backupRoutes } from './modules/backup/backup.routes.js';
import { budgetRoutes } from './modules/budgets/budgets.routes.js';
import { categoryRoutes } from './modules/categories/categories.routes.js';
import { debtRoutes } from './modules/debts/debts.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { integrationRoutes } from './modules/integrations/integrations.routes.js';
import { memberRoutes } from './modules/members/members.routes.js';
import { recurringBillRoutes } from './modules/recurring-bills/recurring-bills.routes.js';
import { spreadsheetRoutes } from './modules/spreadsheet/spreadsheet.routes.js';
import { transactionRoutes } from './modules/transactions/transactions.routes.js';

export function resolveCorsOrigin(
  corsOriginEnv = process.env.CORS_ORIGIN,
  nodeEnv = process.env.NODE_ENV,
): string[] | boolean {
  if (corsOriginEnv && corsOriginEnv.trim().length > 0) {
    const origins = corsOriginEnv
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0);
    if (origins.length > 0) {
      return origins;
    }
  }

  return nodeEnv === 'production' ? false : ['http://localhost:5174'];
}

export async function buildServer() {
  await ensureDatabaseSetup();

  const app = Fastify({ logger: true });

  app.addHook('onClose', async () => {
    await closeDatabase();
  });

  app.setErrorHandler((error, _request, reply) => {
    const errObj = error as { code?: string; message?: string };

    if (errObj.code === '22P02') {
      return reply.code(404).send({
        error: 'Not Found',
        message: 'Registro não encontrado ou identificador inválido.',
      });
    }

    if (errObj.code === '23505') {
      return reply.code(409).send({
        error: 'Conflict',
        message: 'Registro já existente ou conflito de dados.',
      });
    }

    if (errObj.code === '23503') {
      return reply.code(400).send({
        error: 'Foreign key constraint failed',
        message: 'A entidade referenciada não existe no banco de dados.',
      });
    }

    reply.send(error);
  });

  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body, done) => {
    const rawBody = (body as string | undefined)?.trim();
    if (!rawBody || rawBody.length === 0) {
      done(null, undefined);
      return;
    }
    try {
      done(null, JSON.parse(rawBody));
    } catch (err) {
      const error = err as Error & { statusCode?: number };
      error.statusCode = 400;
      done(error, undefined);
    }
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Finance Tracker API',
        description:
          'API local e privada para gestão financeira familiar (PF), empresarial (PJ), contas fixas, dívidas e orçamento.',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          internalApiKey: {
            type: 'apiKey',
            in: 'header',
            name: 'x-api-key',
            description:
              'Optional shared key enforced on internal integration routes when INTERNAL_API_KEY is configured.',
          },
        },
      },
      tags: [
        { name: 'health', description: 'Saúde do serviço e banco de dados' },
        { name: 'members', description: 'Membros da família' },
        { name: 'cost-centers', description: 'Centros de custo (Casa, Pets, Projetos)' },
        { name: 'categories', description: 'Categorias financeiras PF e PJ' },
        { name: 'transactions', description: 'Despesas e receitas' },
        { name: 'business', description: 'Operações PJ -> PF' },
        { name: 'recurring-bills', description: 'Contas fixas mensais e skips' },
        { name: 'debts', description: 'Dívidas, empréstimos e parcelamentos' },
        { name: 'budgets', description: 'Planejamento orçamentário e resumo mensal' },
        { name: 'spreadsheet', description: 'Importação e exportação .xlsx' },
        {
          name: 'backup',
          description:
            'Backup e restauração JSON (perímetro privado homelab_net / Tailscale, consumido diretamente pelo Web PWA)',
        },
        {
          name: 'integrations',
          description:
            'Integrações service-to-service na rede interna homelab_net (homelab-bot, health-tracker) com suporte opcional a INTERNAL_API_KEY',
        },
      ],
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
  });

  await app.register(cors, {
    origin: resolveCorsOrigin(),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(healthRoutes);
  await app.register(memberRoutes);
  await app.register(categoryRoutes);
  await app.register(transactionRoutes);
  await app.register(recurringBillRoutes);
  await app.register(debtRoutes);
  await app.register(budgetRoutes);
  await app.register(spreadsheetRoutes);
  await app.register(backupRoutes);
  await app.register(integrationRoutes);

  if (process.env.NODE_ENV === 'production') {
    const webDistPath = fileURLToPath(new URL('../../web/dist', import.meta.url));
    if (fs.existsSync(webDistPath)) {
      await app.register(fastifyStatic, {
        root: webDistPath,
        prefix: '/',
      });

      app.setNotFoundHandler((request, reply) => {
        if (request.url.startsWith('/api/') || request.url.startsWith('/docs')) {
          return reply.code(404).send({ error: 'Not Found' });
        }
        return reply.sendFile('index.html');
      });
    }
  }

  return app;
}
