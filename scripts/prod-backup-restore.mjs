import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export function loadEnvFile(dir = rootDir) {
  const envPath = path.join(dir, '.env');
  const vars = {};
  if (!fs.existsSync(envPath)) return vars;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    vars[trimmed.slice(0, idx).trim()] = trimmed
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
  }
  return vars;
}

function getTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

export function backupFinanceDb(prodDir = rootDir) {
  const env = { ...loadEnvFile(prodDir), ...process.env };
  const pgUser = env.POSTGRES_USER || 'finance';
  const dbName = env.POSTGRES_DB || 'finance_tracker';
  const container = env.PG_CONTAINER_NAME || 'homelab_postgres';
  const backupDir = path.join(prodDir, 'data', 'backups');
  fs.mkdirSync(backupDir, { recursive: true });

  const outFile = path.join(backupDir, `finance-tracker-${getTimestamp()}.dump`);
  console.log(`💾 Gerando backup de '${dbName}' (container '${container}') em ${outFile}...`);

  const dumpBuffer = execFileSync(
    'docker',
    ['exec', container, 'pg_dump', '-U', pgUser, '-Fc', dbName],
    { maxBuffer: 256 * 1024 * 1024 },
  );
  fs.writeFileSync(outFile, dumpBuffer);

  const dumps = fs
    .readdirSync(backupDir)
    .filter((f) => f.startsWith('finance-tracker-') && f.endsWith('.dump'))
    .map((f) => ({
      fullPath: path.join(backupDir, f),
      mtimeMs: fs.statSync(path.join(backupDir, f)).mtimeMs,
    }))
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  for (const old of dumps.slice(10)) {
    fs.rmSync(old.fullPath, { force: true });
  }

  const mirrorDir = (env.FT_BACKUP_MIRROR_DIR || '').trim();
  if (mirrorDir) {
    fs.mkdirSync(mirrorDir, { recursive: true });
    const mirrorTarget = path.join(mirrorDir, path.basename(outFile));
    fs.copyFileSync(outFile, mirrorTarget);
    console.log(`🪞 Cópia espelhada em ${mirrorTarget}`);
  }

  console.log('✅ Backup concluído.');
  return outFile;
}

export function restoreFinanceDb(prodDir = rootDir, dumpFileArg) {
  const env = { ...loadEnvFile(prodDir), ...process.env };
  const pgUser = env.POSTGRES_USER || 'finance';
  const dbName = env.POSTGRES_DB || 'finance_tracker';
  const container = env.PG_CONTAINER_NAME || 'homelab_postgres';
  const backupDir = path.join(prodDir, 'data', 'backups');

  let dumpFile = dumpFileArg ? path.resolve(dumpFileArg) : null;
  if (!dumpFile) {
    const candidates = fs.existsSync(backupDir)
      ? fs
          .readdirSync(backupDir)
          .filter((f) => f.startsWith('finance-tracker-') && f.endsWith('.dump'))
          .map((f) => ({
            fullPath: path.join(backupDir, f),
            mtimeMs: fs.statSync(path.join(backupDir, f)).mtimeMs,
          }))
          .sort((a, b) => b.mtimeMs - a.mtimeMs)
      : [];

    if (candidates.length === 0) {
      console.error(`❌ Nenhum backup encontrado em ${backupDir}`);
      process.exit(1);
    }
    dumpFile = candidates[0].fullPath;
  }

  console.log(`♻️  Restaurando '${dbName}' a partir de ${dumpFile}...`);
  const dumpBuffer = fs.readFileSync(dumpFile);
  execFileSync(
    'docker',
    [
      'exec',
      '-i',
      container,
      'pg_restore',
      '-U',
      pgUser,
      '-d',
      dbName,
      '--clean',
      '--if-exists',
      '--no-owner',
    ],
    { input: dumpBuffer, stdio: ['pipe', 'inherit', 'inherit'] },
  );
  console.log('✅ Restauração concluída.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const action = process.argv[2];
  if (action === 'backup') {
    backupFinanceDb(process.argv[3] || rootDir);
  } else if (action === 'restore') {
    restoreFinanceDb(process.argv[3] || rootDir, process.argv[4]);
  } else {
    console.error('Uso: node scripts/prod-backup-restore.mjs <backup|restore> [prodDir] [dumpFile]');
    process.exit(1);
  }
}
