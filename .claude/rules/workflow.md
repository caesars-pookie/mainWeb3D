# Workflow (always)

## Skills - check before acting
- `superpowers`: brainstorming -> writing-plans -> verify. Specs/plans in `docs/superpowers/specs|plans/` named `YYYY-MM-DD-name.md`.
- `ponytail`: smallest change that fully solves the task. No new dependency, abstraction or file unless needed.
- `caveman`: short blunt replies, small words.
- UI: `frontend-design`; forms/dialogs/tables/tabs/notifications also `ui-ux` and its sub-skills.
- JS -> TS: `js-to-ts`. Database/RLS/RPC: `supabase`, `supabase-postgres-best-practices`.
- Bugs: `systematic-debugging`. Before saying done: `verification-before-completion`.
- Vault notes: `obsidian-markdown`, `obsidian-notes`.
- Owner may add more skills here.

## Start of a session
1. Read `CLAUDE.md`, then the scoped rule for the files you touch.
2. If you can reach `D:\ClaudeAgentBrain\ClaudeAgentBrain`, read its `README.md` (owner decisions, status, open work).
3. `git status`, `git log -3`, then `git pull origin dev` if the tree is clean (the anime bot pushes to `dev` twice a day).
   No shell? Say so and compare with GitHub `dev` instead.

## Finish checklist (run `/finish`)
1. `npm run lint`, `npm run typecheck`, `npm run build`. Report real output, never guess. Cannot run them? Say so.
2. Write or update the spec in `docs/superpowers/specs/` if behaviour changed.
3. Update the owner's brain folder `D:\ClaudeAgentBrain\ClaudeAgentBrain` (`status.md` done/open list, `decisions.md` for new
   owner decisions). Private details go there, never in this public repo. No secrets in it either.
4. Update the Obsidian vault `C:\z-Vault\mainWeb3D\` when your tools can reach it (Claude Code on the owner's PC).
   New feature = new note + link in `mainWeb3D.md`.
5. Commit on `dev`. Do not push unless the owner says; give the exact command. If git is unavailable, say so and list the changed files.
6. Reply: what changed, which files, what was not verified.

## Habits
- Work on branch `dev` (Vercel makes a Preview of it; Production follows `main`). Merge to `main` only when the owner says.
- Run the manual list in `docs/security-checklist.md` before any deploy that touches auth, Worker, gamble or comments.
- The repo is public: no keys, private URLs, SQL dumps or personal data in committed files.
- Do not create database capture files (migrations, `db pull` output) until the owner decides how.
- Read a file before editing it. Never print or commit `secret/.env`.
- Content goes in data files (`gamesData`, `modsData`, `modelData.ts`, `animeData`), not in page components.
- New shared code in TypeScript. Keep `.jsx` files as they are unless converting on purpose.
- No test runner: verify with lint + typecheck + build + manual browser check. Say which you could not do.
- Setting changes (Supabase, Cloudflare, Vercel, GitHub) need the owner's yes first. Read-only checks are fine.
