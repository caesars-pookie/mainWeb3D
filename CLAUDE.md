# EllenBot Animated Link 3D - guide for Claude

Personal game / anime / 3D website. React 19 + Vite 8 SPA, Supabase for accounts and data,
a Cloudflare Worker (Hono) for the Gemini chat. Feature reference: [README.md](./README.md).
Specs, plans and the pre-deploy test list: [docs/](./docs/). Last reviewed: 2026-12-20.

## Start here (every new session, 2 minutes)

1. Read this file, then the scoped rule in [.claude/rules/](./.claude/rules/) for the files you will touch
   (see [.claude/README.md](./.claude/README.md) for the list), then the code. The code is the truth; if a doc and the code
   disagree, trust the code and fix the doc.
2. The owner keeps private notes outside the repo: `D:\ClaudeAgentBrain\ClaudeAgentBrain` (`README.md` first, then `decisions.md`,
   `status.md`, `project.md`, `security-notes.md`). If your tools can reach it, read it: it has the owner's decisions, hosting
   details and the open-work list. Never copy its private details into this public repo.
3. Check where you are before editing: `git status`, `git log -3`, and `git pull origin dev` if clean. The anime bot pushes to
   `dev` twice a day, so a local copy is often behind. No shell (claude.ai chat)? Compare with GitHub `dev` and say so.
4. Work on branch `dev`. Never merge or push `main`. Keep unrelated work: the empty `.github/bot/resaveDB.yml` and `.gitlab/` are
   the owner's placeholders, do not delete them.

## How to work here

- **Style:** the owner wants ponytail + caveman replies: smallest change that fully solves it, short blunt sentences, small
  words. The owner writes informal English with typos; read the intent, do not correct. Say what changed, which files, what is unverified.
- **Ask first:** read-only review and suggestions come before any Supabase / Cloudflare / Vercel / GitHub setting change.
  "Fix it" means the repo; dashboards and secrets wait for a yes.
- **Model choice:** say it before starting. Haiku (`haiku-worker`) mechanical, Sonnet (main) normal work, `opus-reviewer` (runs on Sonnet,
  go slower) for security, Worker, database, CI. Subagents exist only in Claude Code. In a chat without them, do the work
  yourself and follow the same care. See [.claude/rules/model-delegation.md](./.claude/rules/model-delegation.md).
- **Smallest complete change.** No new dependency, abstraction or file unless needed. A new dependency needs `npm install` to
  update the lockfile (CI uses `npm ci` and fails if they differ): if you cannot run npm, do not add one. New shared code is
  TypeScript; existing `.jsx` stays. Content goes in data modules (map below), not in page components.
- **Validate:** `npm run lint`, `npm run typecheck`, `npm run build`. There are no tests. Report real output and say what you
  could not check (browser, deploy, Supabase). From a chat you usually cannot run any of them: say that plainly.
- **Finish** with `/finish` (Claude Code) or the same steps by hand: docs only if behaviour changed, commit on `dev`, update the
  owner's brain folder, do not push unless the owner says.

## Hard rules

- Never open, print, edit, log or commit `secret/.env`. Keys (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, the Turnstile secret)
  never go in browser code, a `VITE_*` variable, a doc or a chat. Names of secrets are fine, values never.
- The GitHub repo is **public**. Commit no keys, private URLs, SQL dumps or personal data (no private repo paths, no email
  addresses). Keep security detail in docs to the minimum needed; the details live in the private brain folder.
- **Database: no migrations are stored and the owner has not decided how to capture the schema.** Do not add a `supabase/`
  folder, run `db pull`, or write schema/dump files until the owner says how. If a change needs SQL, give the exact SQL, say it
  must be run in Supabase by hand, and keep the Worker and frontend assumptions in sync.
- Browser checks are UX only. Admin, delete, comment, rate-limit and gamble rules are enforced by Supabase RLS/RPC and the Worker.
  Never weaken them in UI code. Do not change gamble thresholds, quiz consequences or admin grants without the owner saying so.
  See [.claude/rules/security.md](./.claude/rules/security.md).

## Branches, hosting, repos

- GitHub `dev` is the work branch; the owner merges `dev` into `main` only when things work.
- **Vercel Production follows `main`.** `dev` and `dependabot/*` branches make Previews.
- **Worker deploys from GitHub Actions on push to `main`** (after lint + typecheck). Secrets for it live only in GitHub repo secrets.
- A **private GitLab copy** exists for the owner only (no team members, ever). GitLab CI is not used. The owner runs the push routine
  himself (`git pull --no-edit origin dev`, `git push origin dev`, `git push gitlab dev`). Do not push unless asked.

## The project in one minute

```text
Browser (React SPA on Vercel; Production = main, Previews = dev)
  |-- Supabase directly: auth, profiles, comments, chat history, avatars, dice/gamble RPCs
  '-- /api/*  --Vercel rewrite-->  Cloudflare Worker (Hono)  -->  Supabase (service role) + Gemini
Local dev: Vite :5173 proxies /api to `wrangler dev` :3001 (reads secret/.env)
```

- **Shell:** `src/App.jsx` plays an intro, wraps the app in `AuthProvider`, lazy-loads route pages and mounts global
  overlays (chat, sign-in, theme, glitch effect). Unknown routes show the main page. `/watch` is outside the shell
  on purpose (no auth, chat or theme) and `src` must stay a same-origin absolute path.
- **Auth:** email + password and 4 OAuth buttons (Google, GitHub, Facebook, Discord) in `SignIn.jsx`; password reset in
  `PasswordRecovery.jsx`. Sign-up, sign-in, resend and reset send a Cloudflare **Turnstile** token (`shared/TurnstileWidget.tsx`)
  when `VITE_TURNSTILE_SITE_KEY` is set. Supabase checks it on the server once its CAPTCHA switch is on. New passwords need 8+ characters.
- **Games:** Unity WebGL builds in `public/unity/<id>/` (the folder does not exist yet, pages show a placeholder). Finishing one
  posts `game-complete`; `GamePage.jsx` checks both `event.origin` and `event.source`.
- **Progression:** `progressionStore` (localStorage `ellen-progression`) unlocks `/3d` (any finished game, or `/unlock3d` for the
  tab session). It is UX, not authorization.
- **Chat:** `ChatWindow.jsx` -> `lib/gemini.ts` -> `POST /api/chat` -> `worker/index.js` (token shape + Supabase login check, IP flood
  guard, burst limit, daily limit RPC, FAQ RAG, streamed NDJSON `token`/`done`/`error`). Normal messages are stored in
  `chat_messages`; slash commands are not.
- **Chat commands:** a message that STARTS with `/word` (same rule in browser and Worker). `/theme`, `/unlock3d`,
  `/0`..`/95` (display only, spoofable), and the animation names. Every command branch calls `commandFx()`.
- **3D:** catalog in `modelData.js`, GLB files in `public/models/`, `ModelViewer.jsx` loads one GLB per model and plays the
  animation clips stored inside it. Chat commands reach it through `sceneStore`. Pipeline and Blender export:
  [.claude/rules/3d-animation.md](./.claude/rules/3d-animation.md).
- **Dice / gamble:** signed-in non-admins roll in the database (`consume_dice_roll`); guests and admins roll locally.
  Low totals open `GambleQuiz`; failing it calls `delete_my_account()` (the database demotes an admin or deletes a normal
  account). Glitch overlay timing rules: [.claude/rules/glitch-effect.md](./.claude/rules/glitch-effect.md).
- **Anime:** `public/data/anime.json` (generated from AniList by a script and a scheduled workflow), loaded only by
  `animeData/animeSource.js`. Favorites are browser-only (`ellen-anime-favorites`).
- **Supabase contract (no SQL in the repo):** tables `profiles`, `comments`, `chat_messages`, `admins`, `kb_documents`,
  `kb_chunks`, `security_log`; RPCs `is_admin`, `consume_chat_message_limit`, `dice_rolls_left`, `consume_dice_roll`,
  `grant_gamble_admin`, `delete_my_account`, `match_kb_chunks`; public storage bucket `avatars` (`<user-id>/avatar.png|jpg|webp`).

## Where to edit

| Task | File |
| --- | --- |
| Add a game / mod / 3D model | [gameDefinitions.ts](./src/gamesData/gameDefinitions.ts) / [modList.ts](./src/modsData/modList.ts) / [modelData.js](./src/pages/3d%20envir/modelData.js) |
| Routes, shell, overlays | [App.jsx](./src/App.jsx), [main.jsx](./src/main.jsx) |
| Auth, Supabase client, human check | [auth/](./src/auth/), [SignIn.jsx](./src/componentsOverlay/sign/SignIn.jsx), [TurnstileWidget.tsx](./src/shared/TurnstileWidget.tsx), [lib/auth.ts](./src/lib/auth.ts), [lib/supabaseClient.ts](./src/lib/supabaseClient.ts) |
| Chat UI and commands | [ChatWindow.jsx](./src/componentsOverlay/chat/ChatWindow.jsx), [lib/gemini.ts](./src/lib/gemini.ts) |
| Worker API | [worker/index.js](./worker/index.js), [wrangler.toml](./wrangler.toml) |
| Animation names | [three/animations.ts](./src/three/animations.ts) (also read by the Worker) |
| 3D viewer | [ModelViewer.jsx](./src/pages/3d%20envir/ModelViewer.jsx), [sceneStore.ts](./src/store/sceneStore.ts) |
| Comments | [shared/PageComments.tsx](./src/shared/PageComments.tsx) (`section_id`: `main-page`, `game-one..three`, `anime-<id>`, `model:<id>`) |
| Dice / gamble | [diceGamble/](./src/diceGamble/), [gamble/](./src/gamble/), outcomes in `outcomes.js` |
| Avatars | [lib/avatar.ts](./src/lib/avatar.ts) (the only place that decides which picture URLs are shown) |
| Anime data / FAQ vectors | [update-anime-data.mjs](./scripts/update-anime-data.mjs), [ingest_faq.js](./scripts/ingest_faq.js) |
| Headers, CSP, `/api` rewrite | [vercel.json](./vercel.json) |
| CI, deploy, Dependabot | [.github/](./.github/) |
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

## Environment (names only)

- Browser-safe (in `secret/.env` locally and in Vercel env): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`,
  `VITE_TURNSTILE_SITE_KEY` (public Turnstile site key, optional), `VITE_API_BASE_URL` (only if `/api` is not proxied).
  In Vercel's form the NAME goes in the Key box and ONLY the value goes in the Value box (pasting `NAME=value` there broke the check once).
- Worker (Wrangler secrets, never in source): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`,
  `ALLOWED_ORIGIN` (comma-separated; Vercel preview URLs of this project are allowed by regex).
- Turnstile secret key: only in the Supabase dashboard (Authentication > Attack Protection), nowhere else.
- GitHub repo secrets for the Worker deploy: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
- Vite reads `secret/` as its env dir.

## Automation

`ci.yml` (lint, typecheck, build on push/PR), `codeql.yml`, `security.yml` (npm audit + gitleaks, weekly),
`deploy-worker.yml` (on push to `main` when `worker/**`, `wrangler.toml`, `animations.ts`, `package.json` or the lockfile change;
runs lint + typecheck first), `anime-update.yml` (scheduled data refresh, pushes to `dev`), Dependabot (monthly, minor/patch
grouped, majors by hand, targets `dev`).

## Known gaps (do not describe these as solved)

- No tests; `tsc` ignores `.jsx`.
- No SQL/migrations in the repo (owner decision pending, see Hard rules).
- CSP header is Report-Only with no report endpoint and still allows `unsafe-eval` and inline scripts. Enforcing it needs a test on a
  Preview deploy; Unity builds under `/unity/` may need a looser rule than the app.
- The Worker IP guard is best effort (in memory, per isolate). The real chat limits are the per-user burst limit (`CHAT_LIMITER` in
  `wrangler.toml`) and the per-user/day Postgres limit.
- The human check (Turnstile) is live on the dev site and CAPTCHA is on in Supabase. Production (`main`) still needs the same site key (already in Vercel for Production) and the code merged. If sign-in ever shows "the human check could not load", read the red `Turnstile could not start:` line in the browser console.
- `/3d/:modelId` is not re-gated; only the `/3d` catalog checks the unlock.
- Chat only checks that a 3D model page is open, not that the model has the clip it announces.
- Docker: the frontend container has no `/api` proxy and the API container runs `wrangler dev` with secrets passed as plain env vars
  (unverified). Not production-ready; the owner does not need it yet.
- Worker uses the legacy `@google/generative-ai` SDK.
- Not verifiable from chat: GitHub branch protection and secret scanning, Supabase RLS/policies, Vercel and Cloudflare settings.

## Validation checklist (manual, after touching these areas)

direct routes and unknown routes, intro/skip, `/watch`; sign-in, sign-up, reset (with and without the human check), OAuth,
profile/avatar; comments and delete permissions; chat history, streaming, limits, every command branch; game completion + 3D
unlock; model load, clip playback, orbit, viewport pause; anime search/seasons/favorites; dice limits and the quiz consequences
(use two throwaway accounts, see [docs/security-checklist.md](./docs/security-checklist.md)).
