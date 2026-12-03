import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url:
      process.env.DATABASE_URL ||
      'postgresql://finance:finance123@127.0.0.1:5434/finance_tracker',
  },
  strict: true,
  verbose: true,
});
