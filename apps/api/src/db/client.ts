import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema.js';

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://finance:finance123@127.0.0.1:5434/finance_tracker';

export const sql = postgres(connectionString, {
  max: Number(process.env.DB_MAX_CONNECTIONS || 20),
  idle_timeout: 20,
  connect_timeout: 10,
});

export const db = drizzle(sql, { schema });

export async function closeDatabase(): Promise<void> {
  await sql.end({ timeout: 5 });
}
