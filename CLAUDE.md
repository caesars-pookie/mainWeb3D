# EllenBot Animated Link 3D - guide for Claude

Personal game / anime / 3D website. React 19 + Vite 8 SPA, Supabase for accounts and data,
a Cloudflare Worker (Hono) for the Gemini chat. Fuller feature reference: [README.md](./README.md).
Specs, plans and the pre-deploy test list: [docs/](./docs/).

## How to work here (every task)

1. Read this file, then the scoped rule in [.claude/rules/](./.claude/rules/) for the files you touch, then the code.
2. Work on branch `dev`. Never merge or push `main`. Check `git status` first if you have a shell;
   keep unrelated work (the empty `.github/bot/` and `.gitlab/` are the owner's).
3. Pick the model before starting and say it: Haiku (`haiku-worker`) for mechanical jobs, Sonnet (main)
   for normal work, `opus-reviewer` (runs on Sonnet, so go slower) for security, Worker, database, CI.
   Details: [.claude/rules/model-delegation.md](./.claude/rules/model-delegation.md).
4. Smallest complete change. No new dependency, abstraction or file unless needed. New shared code is TypeScript;
   existing `.jsx` stays. Content goes in data modules (see map below), not in page components.
5. Validate: `npm run lint`, `npm run typecheck`, `npm run build`. There are no tests. Report real output and say
   what you could not check (browser, deploy, Supabase).
6. Finish with `/finish`: update docs only if behaviour changed, commit on `dev`. Do not push unless the owner says.
7. Reply short and blunt (owner uses ponytail + caveman style): what changed, files, what is unverified.

## Hard rules

- Never open, print, edit, log or commit `secret/.env`. Keys (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`)
  never go in browser code or any `VITE_*` variable.
- The GitHub repo is **public**. A private GitLab repo for the owner/team is planned. Commit no keys, no private URLs,
  no SQL dumps, no personal data. Keep security detail in docs to the minimum needed.
- **Database: no migrations are stored and the owner has not decided how to capture the schema.** Do not add a
  `supabase/` folder, run `db pull`, or write schema/dump files until the owner says how. If a change needs SQL, give
  the exact SQL, say it must be run in Supabase by hand, and keep the Worker and frontend assumptions in sync.
- Browser checks are UX only. Admin, delete, comment, rate-limit and gamble rules are enforced by Supabase RLS/RPC
  and the Worker. Never weaken them in UI code. Do not change gamble thresholds, quiz consequences or admin grants
  without the owner saying so. See [.claude/rules/security.md](./.claude/rules/security.md).

## The project in one minute

```text
Browser (React SPA, Vercel serves branch dev)
  |-- Supabase directly: auth, profiles, comments, chat history, avatars, dice/gamble RPCs
  '-- /api/*  --Vercel rewrite-->  Cloudflare Worker (Hono)  -->  Supabase (service role) + Gemini
Local dev: Vite :5173 proxies /api to `wrangler dev` :3001 (reads secret/.env)
```

- **Shell:** `src/App.jsx` plays an intro, wraps the app in `AuthProvider`, lazy-loads route pages and mounts global
  overlays (chat, sign-in, theme, glitch effect). Unknown routes show the main page. `/watch` is outside the shell
  on purpose (no auth, chat or theme) and `src` must stay a same-origin absolute path.
- **Games:** Unity WebGL builds in `public/unity/<id>/`. Finishing one posts `game-complete`; `GamePage.jsx` checks
  both `event.origin` and `event.source`.
- **Progression:** `progressionStore` (localStorage `ellen-progression`) unlocks `/3d` (any finished game, or
  `/unlock3d` for the tab session). It is UX, not authorization.
- **Chat:** `ChatWindow.jsx` -> `lib/gemini.ts` -> `POST /api/chat` -> `worker/index.js` (validates the Supabase token,
  IP flood guard, daily limit RPC, FAQ RAG, streamed NDJSON `token`/`done`/`error`). Normal messages are stored in
  `chat_messages`; slash commands are not.
- **Chat commands:** a message that STARTS with `/word` (same rule in browser and Worker). `/theme`, `/unlock3d`,
  `/0`..`/95` (display only, spoofable), and the animation names. Every command branch calls `commandFx()`.
- **3D:** catalog in `modelData.js`, GLB files in `public/models/`, `ModelViewer.jsx` loads one GLB per model and plays
  the animation clips stored inside it. Chat commands reach it through `sceneStore`. Pipeline and Blender export:
  [.claude/rules/3d-animation.md](./.claude/rules/3d-animation.md).
- **Dice / gamble:** signed-in non-admins roll in the database (`consume_dice_roll`); guests and admins roll locally.
  Low totals open `GambleQuiz`; failing it calls `delete_my_account()` (the database demotes an admin or deletes a
  normal account). Glitch overlay timing rules: [.claude/rules/glitch-effect.md](./.claude/rules/glitch-effect.md).
- **Anime:** `public/data/anime.json` (generated from AniList by a script and a scheduled workflow), loaded only by
  `animeData/animeSource.js`. Favorites are browser-only (`ellen-anime-favorites`).

## Where to edit

| Task | File |
| --- | --- |
| Add a game / mod / 3D model | [gameDefinitions.ts](./src/gamesData/gameDefinitions.ts) / [modList.ts](./src/modsData/modList.ts) / [modelData.js](./src/pages/3d%20envir/modelData.js) |
| Routes, shell, overlays | [App.jsx](./src/App.jsx), [main.jsx](./src/main.jsx) |
| Auth, Supabase client | [auth/](./src/auth/), [lib/auth.ts](./src/lib/auth.ts), [lib/supabaseClient.ts](./src/lib/supabaseClient.ts) |
| Chat UI and commands | [ChatWindow.jsx](./src/componentsOverlay/chat/ChatWindow.jsx), [lib/gemini.ts](./src/lib/gemini.ts) |
| Worker API | [worker/index.js](./worker/index.js), [wrangler.toml](./wrangler.toml) |
| Animation names | [three/animations.ts](./src/three/animations.ts) (also read by the Worker) |
| 3D viewer | [ModelViewer.jsx](./src/pages/3d%20envir/ModelViewer.jsx), [sceneStore.ts](./src/store/sceneStore.ts) |
| Comments | [shared/PageComments.tsx](./src/shared/PageComments.tsx) (`section_id`: `main-page`, `game-one..three`, `anime-<id>`, `model:<id>`) |
| Dice / gamble | [diceGamble/](./src/diceGamble/), [gamble/](./src/gamble/), outcomes in `outcomes.js` |
| Anime data / FAQ vectors | [update-anime-data.mjs](./scripts/update-anime-data.mjs), [ingest_faq.js](./scripts/ingest_faq.js) |
| CI, deploy, Dependabot | [.github/](./.github/), [vercel.json](./vercel.json) |
| Specs, plans, test list | [docs/](./docs/) |

## Commands

```powershell
npm install
npm run dev         # Vite, only this PC: http://localhost:5173
npm run dev:expose  # Vite open to the network (phone / dev tunnel testing only)
npm run server      # Wrangler, only this PC: http://127.0.0.1:3001 (reads secret/.env)
npm run lint        # oxlint
npm run typecheck   # tsc --noEmit, covers .ts/.tsx only
npm run build
node scripts/update-anime-data.mjs [--episodes-only]
node scripts/ingest_faq.js
```

## Environment

Browser-safe: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_BASE_URL` (only if `/api` is not proxied).
Worker (Wrangler secrets, never in source): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`,
`GEMINI_MODEL`, `ALLOWED_ORIGIN` (comma-separated; Vercel preview URLs of this project are allowed by regex).
Vite reads `secret/` as its env dir.

## Automation

`ci.yml` (lint, typecheck, build on push/PR), `codeql.yml`, `security.yml` (npm audit + gitleaks, weekly),
`deploy-worker.yml` (on push to `main` when the Worker, `wrangler.toml` or `animations.ts` change),
`anime-update.yml` (scheduled data refresh), Dependabot (monthly, minor/patch grouped, majors by hand, targets `dev`).

## Known gaps (do not describe these as solved)

- No tests; `tsc` ignores `.jsx`.
- No SQL/migrations in the repo (owner decision pending, see Hard rules).
- CSP header is Report-Only with no report endpoint and still allows `unsafe-eval`.
- Worker IP guard is an in-memory map per isolate (resets when recycled). Behind the Vercel rewrite `CF-Connecting-IP` is
  Vercel's address (confirmed 2026-12-17), so the guard uses the first `X-Forwarded-For` entry, which a caller hitting
  the Worker directly could fake. The real limits are the per-user burst limit (`CHAT_LIMITER` binding in
  `wrangler.toml`) and the per-user/day Postgres limit.
- `/3d/:modelId` is not re-gated; only the `/3d` catalog checks the unlock.
- Chat only checks that a 3D model page is open, not that the model has the clip it announces.
- Docker: the frontend container has no `/api` proxy and the API container runs `wrangler dev` with secrets passed as
  plain env vars (unverified). Not production-ready.
- Worker uses the legacy `@google/generative-ai` SDK.
- `deploy-worker.yml` has no lint/typecheck gate and ignores `package.json` changes.

## Validation checklist (manual, after touching these areas)

direct routes and unknown routes, intro/skip, `/watch`; sign-in, OAuth, profile/avatar; comments and delete
permissions; chat history, streaming, limits, every command branch; game completion + 3D unlock; model load, clip
playback, orbit, viewport pause; anime search/seasons/favorites; dice limits and the quiz consequences
(use two throwaway accounts, see [docs/security-checklist.md](./docs/security-checklist.md)).
