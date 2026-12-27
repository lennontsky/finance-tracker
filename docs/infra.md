# Infraestrutura, Tailscale & Deploy — Finance Tracker

## 1. Arquitetura Compartilhada (`home-infra`)

Em produção no servidor doméstico (`homelab-server`), o `finance-tracker` conecta-se ao container central `homelab_postgres` (PostgreSQL 17) mantido no repositório irmão `../home-infra` através da rede Docker externa `homelab_net`. Serviços irmãos como `homelab-bot` e `health-tracker` também consomem as rotas de integração pela mesma rede interna.

```mermaid
flowchart LR
    Cel["📱 Celular / Desktop (Tailscale)"] -->|"http://homelab-server:4343"| App["💰 finance_tracker_app (:4343)"]
    Bot["🤖 homelab-bot"] -->|"homelab_net (/api/integrations/*)"| App
    HT["🩺 health-tracker"] -->|"homelab_net (/api/integrations/*)"| App
    App -->|"homelab_net"| PG[("🐘 homelab_postgres\ndb: finance_tracker")]
```

### Pré-requisito de Produção (Primeira Vez)

1. Subir a infraestrutura compartilhada em `../home-infra`:
   ```bash
   cd ../home-infra
   cp .env.example .env
   docker compose up -d
   ```
2. Provisionar o `.env` real no servidor (mantenha segredos fora do Git — ex.: em um cofre no **Bitwarden**):
   ```bash
   cd ../finance-tracker
   cp .env.example .env
   # Defina uma POSTGRES_PASSWORD forte (obrigatória no docker-compose.yml)
   # Opcional: defina CORS_ORIGIN e INTERNAL_API_KEY
   pnpm prod:up
   ```

### Variáveis de Segurança em Produção

- **`POSTGRES_PASSWORD` (obrigatória):** o `docker-compose.yml` falha imediatamente caso não esteja definida (`:?POSTGRES_PASSWORD is required`).
- **`CORS_ORIGIN` (opcional):** lista separada por vírgulas de origens permitidas no navegador. Quando vazia em produção, apenas requisições same-origin (PWA servido pelo próprio container) são aceitas.
- **`INTERNAL_API_KEY` (opcional):** quando definida, exige header `x-api-key` ou `Authorization: Bearer <key>` em `/api/integrations/*` (ex.: `homelab-bot` / `health-tracker`). Quando vazia, as rotas seguem acessíveis apenas dentro da rede privada `homelab_net`.
- **Backup JSON (`/api/backup`, `/api/backup/restore`):** mantido exclusivamente no perímetro privado (`homelab_net` / Tailscale) para consumo direto pelo Web PWA sem exposição pública.

---

## 2. Acesso Remoto via Tailscale (PWA Independente)

- **URL de Produção:** `http://homelab-server:4343`
- O `finance-tracker` possui manifesto PWA e ícones próprios, podendo ser instalado na tela inicial do celular lado a lado com o `health-tracker` (`http://homelab-server`), sem conflito de porta ou proxy.
- O container roda com usuário não-privilegiado (`USER node`) e responde sinais `SIGTERM`/`SIGINT` diretamente para encerramento limpo.

---

## 3. Backup, Restauração & Deploy

- `pnpm prod:backup`: executa `pg_dump -Fc` do database `finance_tracker` no container `homelab_postgres`, salvando em `data/backups/` (mantém os 10 últimos + espelho opcional em `FT_BACKUP_MIRROR_DIR`).
- `pnpm prod:restore`: restaura o último `.dump` (ou caminho passado como argumento) no database `finance_tracker`.
- `pnpm prod:deploy`: atualiza `main`, gera backup preventivo, faz rebuild de `finance_tracker_app` e valida `/api/health` na porta `4343` com rollback automático em caso de falha — sem reiniciar o `homelab_postgres`.
