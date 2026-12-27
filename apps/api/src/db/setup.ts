import { runMigrations } from './migrate.js';
import { seedDefaults } from './seed.js';

let initialized = false;

export async function ensureDatabaseSetup() {
  if (initialized || process.env.SKIP_DB_SETUP === 'true') {
    return;
  }

  await runMigrations();
  await seedDefaults();
  initialized = true;
}
