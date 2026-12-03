# Infraestrutura, Tailscale & Deploy — Finance Tracker

## 1. Arquitetura Compartilhada (`home-infra`)

Em produção no servidor doméstico (`sistema-zinho`), o `finance-tracker` conecta-se ao container central `homelab_postgres` (PostgreSQL 17) mantido no repositório irmão `../home-infra` através da rede Docker externa `homelab_net`.

```mermaid
flowchart LR
    Cel["📱 Celular (Tailscale)"] -->|"http://sistema-zinho:4343"| App["💰 finance_tracker_app (:4343)"]
    App -->|"homelab_net"| PG[("🐘 homelab_postgres\ndb: finance_tracker")]
```

### Pré-requisito de Produção (Primeira Vez)

1. Subir a infraestrutura compartilhada em `../home-infra`:
   ```bash
   cd ../home-infra
   cp .env.example .env
   docker compose up -d
   ```
2. Subir o `finance-tracker` na porta `4343`:
   ```bash
   cd ../finance-tracker
   cp .env.example .env
   pnpm prod:up
   ```

---

## 2. Acesso Remoto via Tailscale (PWA Independente)

- **URL de Produção:** `http://sistema-zinho:4343`
- O `finance-tracker` possui manifesto PWA e ícones próprios, podendo ser instalado na tela inicial do celular lado a lado com o `health-tracker` (`http://sistema-zinho`), sem conflito de porta ou proxy.

---

## 3. Backup, Restauração & Deploy

- `pnpm prod:backup`: executa `pg_dump -Fc` do database `finance_tracker` no container `homelab_postgres`, salvando em `data/backups/` (mantém os 10 últimos + espelho opcional em `FT_BACKUP_MIRROR_DIR`).
- `pnpm prod:restore`: restaura o último `.dump` (ou caminho passado como argumento) no database `finance_tracker`.
- `pnpm prod:deploy`: atualiza `main`, gera backup preventivo, faz rebuild de `finance_tracker_app` e valida `/api/health` na porta `4343` com rollback automático em caso de falha — sem reiniciar o `homelab_postgres`.
