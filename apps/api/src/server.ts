import { buildServer } from './app.js';

const PORT = Number(process.env.PORT || 3334);
const HOST = process.env.HOST || '0.0.0.0';

async function start() {
  const app = await buildServer();

  const shutdown = async (signal: string) => {
    app.log.info(`Recebido ${signal}, encerrando Finance Tracker API...`);
    await app.close();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  await app.listen({ port: PORT, host: HOST });
}

start().catch((err) => {
  console.error('Erro ao iniciar Finance Tracker API:', err);
  process.exit(1);
});
