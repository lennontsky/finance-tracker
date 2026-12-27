import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { backupFinanceDb, loadEnvFile, restoreFinanceDb } from './prod-backup-restore.mjs';

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const customDirArg = args.find((a) => !a.startsWith('--'));
const prodDir = path.resolve(
  customDirArg ||
    process.env.FT_PROD_DIR ||
    (process.platform === 'win32'
      ? path.join(os.homedir(), 'prod', 'finance-tracker')
      : '/opt/finance-tracker'),
);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isDockerRunning() {
  try {
    execSync('docker version', { stdio: 'ignore', timeout: 6000 });
    return true;
  } catch {
    return false;
  }
}

async function ensureDockerRunning() {
  if (isDockerRunning()) return;
  if (process.platform === 'win32') {
    const exe = 'C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe';
    if (!fs.existsSync(exe)) throw new Error('Docker Desktop não encontrado.');
    if (isDryRun) return;
    spawn(exe, [], { detached: true, stdio: 'ignore' }).unref();
    for (let i = 0; i < 30; i++) {
      await sleep(3000);
      if (isDockerRunning()) return;
    }
  }
  throw new Error('Docker daemon não está ativo.');
}

async function waitForHealthCheck(port, timeoutSeconds = 45) {
  const url = `http://127.0.0.1:${port}/api/health`;
  for (let i = 0; i < timeoutSeconds; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // aguardando
    }
    await sleep(1000);
  }
  return false;
}

async function main() {
  console.log(`\n🚀 Finance Tracker — Deploy de Produção Local (${prodDir})`);
  if (!fs.existsSync(prodDir)) {
    throw new Error(`Diretório de produção não encontrado: ${prodDir}`);
  }

  await ensureDockerRunning();

  const env = { ...loadEnvFile(prodDir), ...process.env };
  const port = env.PROD_PORT || '4343';
  const previousCommit = execSync('git rev-parse HEAD', { cwd: prodDir, encoding: 'utf8' }).trim();
  let backupFile = null;

  try {
    if (!isDryRun) {
      execSync('git fetch origin main', { cwd: prodDir, stdio: 'inherit' });
      execSync('git checkout main', { cwd: prodDir, stdio: 'inherit' });
      execSync('git pull --ff-only origin main', { cwd: prodDir, stdio: 'inherit' });

      try {
        backupFile = backupFinanceDb(prodDir);
      } catch (err) {
        console.warn('⚠️ Aviso: não foi possível gerar backup prévio:', err?.message || err);
      }

      execSync('docker compose down', { cwd: prodDir, stdio: 'inherit' });
      execSync('docker compose up -d --build', { cwd: prodDir, stdio: 'inherit' });

      const healthy = await waitForHealthCheck(port, 45);
      if (!healthy) {
        throw new Error(`Health check falhou na porta ${port}.`);
      }

      execSync('node scripts/prod-banner.mjs', { cwd: prodDir, stdio: 'inherit' });
    } else {
      console.log('[dry-run] Executaria pull, backup em homelab_postgres, rebuild e healthcheck.');
    }
    console.log('✅ Deploy concluído com sucesso!');
  } catch (err) {
    console.error('❌ Falha no deploy, iniciando rollback:', err?.message || err);
    if (!isDryRun) {
      try {
        execSync('docker compose down', { cwd: prodDir, stdio: 'inherit' });
        if (backupFile && fs.existsSync(backupFile)) {
          restoreFinanceDb(prodDir, backupFile);
        }
        execSync(`git checkout ${previousCommit}`, { cwd: prodDir, stdio: 'inherit' });
        execSync('docker compose up -d', { cwd: prodDir, stdio: 'inherit' });
      } catch (rbErr) {
        console.error('❌ Falha durante rollback:', rbErr?.message || rbErr);
      }
    }
    process.exit(1);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => {
    console.error('❌ Erro fatal:', err?.message || err);
    process.exit(1);
  });
}
