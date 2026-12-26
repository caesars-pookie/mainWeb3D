# Bots and automation

What runs by itself in this repo. GitHub only reads the fixed paths —
`.github/workflows/*.yml` and `.github/dependabot.yml`. This folder is the
human map; files here do not run.

| Name | Where | When | What it does |
| --- | --- | --- | --- |
| Resave database | `.github/workflows/resaveDB.yml` | Daily 00:00 local (23:00 UTC) + script/workflow push to `dev` + manual | Runs `scripts/resave-db.mjs`: full Supabase snapshot to `data/db-backup.json` (encrypted), row counts to `data/db-summary.json`, commits and pushes to `dev` |
| Update anime data | `.github/workflows/anime-update.yml` | 06:17 & 18:17 UTC + Monday full + manual | Runs `scripts/update-anime-data.mjs`: refreshes `public/data/anime.json`, pushes to `dev` |
| Deploy Worker | `.github/workflows/deploy-worker.yml` | Push to `main` touching `worker/**`, `wrangler.toml`, `animations.ts`, `package*.json` + manual | Lint, typecheck, `wrangler deploy` |
| CI | `.github/workflows/ci.yml` | Push / PR to `main` or `dev` | `npm ci`, lint, typecheck, build |
| CodeQL | `.github/workflows/codeql.yml` | Security scan | Static analysis |
| Security | `.github/workflows/security.yml` | Weekly | `npm audit` + gitleaks |
| Dependabot | `.github/dependabot.yml` | Monthly | npm + Actions PRs to `dev`; majors ignored |

## Run by hand

- Actions tab -> workflow -> **Run workflow** (pick `dev` for data bots).
- Database backup locally (needs `SUPABASE_URL` or `VITE_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BACKUP_PASSPHRASE`):
  `node scripts/resave-db.mjs`
- Decrypt the latest backup to `data/db-restore.json` (plain text, gitignored):
  `node scripts/resave-db.mjs --decrypt`

## Repo secrets (names only)

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BACKUP_PASSPHRASE` - database backup
- `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` - Worker deploy

## Rules

- Scheduled workflows only fire from the default branch (`main`).
- Data bots check out `dev` and push to `dev`.
- Do not move workflow YAML files or `dependabot.yml` out of their paths; GitHub stops seeing them.
- Never commit `secret/.env`, keys, or a decrypted `db-restore.json`.
