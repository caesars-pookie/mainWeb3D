# EllenBot Animated Link 3D

A personal React/Vite website that combines a game hub, Supabase accounts,
comments and profiles, a Gemini-powered Ellen chat bot, an anime catalog, a
dice gamble, and Three.js model viewers.

This document describes the code that exists in the repository. It is intended
to give humans and coding agents enough context to make changes safely.

## At a glance

- React 19 + React Router 7
- Vite 8
- Three.js 0.187 with `GLTFLoader` and `OrbitControls`
- Zustand with browser persistence
- Supabase Auth, Postgres, RPC functions, Storage, and public avatars
- Hono running in a Cloudflare Worker
- Google Gemini with streaming NDJSON responses and optional FAQ RAG
- Oxlint and TypeScript type checking

## Main features

### Site shell

- `src/App.tsx` is the application entry shell.
- An intro video is shown before the rest of the app; it can be skipped.
- The app wraps route content in `AuthProvider`, lazy-loads route pages, and
  renders the global chat, sign-in UI, random image overlay, and
  comment reactions outside the route content.
- Unknown routes fall back to the main page.

### Account and profile system

- Supabase Auth is initialized in `src/lib/supabaseClient.ts`.
- `AuthProvider` restores and validates sessions, checks expiration, refreshes
  auth state, and reads the admin state through the public `is_admin` RPC.
- Email/password, magic links, password reset, and the OAuth providers
  implemented by `SignIn.jsx` are supported; browser-side provider behavior is
  in `src/lib/auth.ts`.
- A profile contains `username`, `description`, `avatar_url`, and an optional
  admin-only `title`.
- Avatars are uploaded to the public Supabase `avatars` bucket. The browser
  only accepts PNG, JPG, and WebP files up to 2 MB.
- Admin status and delete/comment permissions must be enforced by Supabase
  policies and RPCs; the frontend checks are not security boundaries.

### Comments

`src/shared/PageComments.tsx` is the shared comments component used by the main
page, games, anime entries, and 3D models.

The `comments.section_id` convention is:

| Content | `section_id` |
| --- | --- |
| Main page | `main-page` |
| Game | `game-one`, `game-two`, `game-three` |
| Anime | `anime-<AniList id>` |
| 3D model | `model:<model id>` |

Comments join live profile data, show an admin badge, support deleting your own
comment, and let database-verified admins delete any comment.

### Ellen chat

- `ChatWindow.jsx` loads the latest 50 stored turns for the signed-in user.
- `src/lib/gemini.ts` sends chat messages and history to `/api/chat` with the
  Supabase access token.
- Responses are streamed as newline-delimited JSON (`token`, `done`, `error`)
  and rendered token-by-token.
- Normal messages are stored in `chat_messages`; command-like messages are not
  stored.
- `worker/index.js` validates the user, applies an isolate-level IP flood guard
  and a Postgres-backed daily limit, builds Gemini history, and streams the
  response back.
- FAQ chat can retrieve up to four relevant FAQ chunks using Gemini embeddings
  and the `match_kb_chunks` RPC. `kb_chunks.embedding` is a 768-dimensional
  vector.
- Commands are recognized only when the message STARTS with `/word` (the browser and the Worker use the same rule):
  - `/unlock3d` unlocks the 3D route for the current session.
  - `/0` through `/95` dispatches a dice gamble result.
  - `/sillywalk` plays the model's `Silly Walk` clip. It needs 3D access unlocked and a
    `/3d/<model>` page open. The model has this one clip for now; add a name to
    `ANIMATION_NAMES` only when its clip really exists in the GLB.
  - Any other `/word` command is rejected in the browser: the glitch overlay turns red and
    says `NONEXISTENT COMMAND`; it is not sent to Gemini.

Gemini tool calls for `playAnimation` are also supported. The frontend and
Worker share `src/three/animations.ts` and `ANIMATION_NAMES`.

### Game progression

`src/store/progressionStore.ts` stores:

- `completedGames` in `localStorage`
- `sessionUnlocked` only for the lifetime of the tab session

Finishing any game unlocks `/3d` permanently on that browser. `/unlock3d`
grants only a session unlock. These are UX/progression controls, not account
authorization.

Game definitions live in `src/gamesData/gameDefinitions.ts`. Unity WebGL builds
are expected at `public/unity/<game-id>/index.html`. The game iframe can mark a
game complete by posting:

```js
window.parent.postMessage(
  { type: 'game-complete' },
  window.location.origin,
)
```

The code verifies both `event.origin` and `event.source` before marking it
complete.

### Dice gamble

`src/diceGamble/DiceGamble.jsx` provides the daily dice system. Signed-in users
use `dice_rolls_left` and `consume_dice_roll`; signed-out guests use a
browser-local daily counter. Admins are unlimited.

Result ranges and media are configured in `src/diceGamble/outcomes.ts`. A low
result opens `GambleQuiz.tsx`, whose wrong answer or timeout calls the Supabase
RPC `delete_my_account()` once per quiz. The database decides: an admin becomes a
normal user (title and admin badges removed), a normal user's account is deleted,
and a repeat call within 30 seconds of a demotion is ignored. Each event is written
to `public.security_log`.

### 3D gallery

- `/3d` is a gated model catalog.
- Model entries are declared in `src/pages/3d envir/modelData.ts`.
- GLB files belong in `public/models/`.
- `ModelViewer.jsx` loads GLB data with Three.js, centers and resizes the
  model, supports orbit controls and auto-rotation, and pauses rendering when
  the canvas is not visible or the tab is hidden.
- `ModelPreview.tsx` provides catalog previews.
- `useSceneStore` carries a pending chat-triggered animation to the 3D page. `ModelViewer.jsx` plays the
  matching clip from the GLB (names are compared lowercase without spaces or symbols). `idle` plays on load and loops,
  as do `dance` and walk-like clips; the rest play once and return to `idle`. Typing a command while no model page is
  open does nothing.

The site currently includes `smoll_ellen.glb` with its animation clips stored inside the file. Animations are NOT
separate files: export one GLB (model + clips) and replace the file in `public/models/`. Clip names must match a name in
`src/three/animations.ts` (currently only `sillywalk`). Details for Claude Code:
`.claude/rules/3d-animation.md`.

### Anime catalog

- `/anime` loads `public/data/anime.json`.
- `/anime/:id` shows a single anime and linked seasons.
- Anime and seasons are updated from AniList with
  `scripts/update-anime-data.mjs`.
- Favorite anime IDs are stored only in the `ellen-anime-favorites`
  `localStorage` key.
- The favorites are client-side only; the store is ready to be replaced by
  Supabase later.
- Season groups are represented by `seasonGroupId`; the catalog shows one
  representative card per group and exposes its seasons on the detail page.

### Video and media route

`/watch?src=/path&type=video|image&forced=1` renders `/watch` media in a full
screen player. The `src` must be a same-origin absolute path. Forced content
cannot normally be paused or closed until it ends.

## Routes

| Route | Page |
| --- | --- |
| `/` | Main menu and FAQ |
| `/games/:gameId` | Unity/game detail or placeholder |
| `/3d` | Gated 3D model catalog |
| `/3d/:modelId` | Three.js model viewer and comments |
| `/anime` | Anime search and favorites |
| `/anime/:id` | Anime detail and season tabs |
| `/profile` | Supabase profile editor |
| `/mods` | Mod recommendations |
| `/watch` | Full-screen video/image route |

Route pages are lazy-loaded in `src/App.tsx`.

## Project layout

```text
src/
  App.tsx                  App shell, intro, routes, global overlays
  main.tsx                 React DOM and BrowserRouter bootstrap
  auth/                    Auth context and provider
  componentsOverlay/       Chat, sign-in, comments, random overlays
  diceGamble/              Dice UI, outcomes, and gamble quiz
  gamble/                  Gamble quiz questions and styles
  gamesData/               Game catalog definitions
  lib/                     Auth, avatar, Gemini, and Supabase clients
  modsData/                Mod recommendation catalog
  pages/                   Route-level React components
  shared/                  Reusable comments, hanger, and errors
  store/                   Zustand persisted/session stores
  three/                   Shared 3D animation name definitions
  animeData/               AniList JSON loader and season grouping

worker/
  index.js                 Hono API, auth, chat, RAG, limits, and deletion

public/
  assets/                  UI and character images
  frame/                   Pixel-art steel border rails (jaws theme)
  hang/                    Ellen Joe theme images
  data/anime.json          Generated anime catalog
  dice_images/             Dice animation frames
  gamble/                  Gamble result media
  models/                  GLB 3D models
  sounds/                  Success/fail audio
  unity/                   Optional Unity WebGL builds

scripts/
  update-anime-data.mjs    AniList catalog refresh
  ingest_faq.js            Gemini FAQ embeddings into Supabase
  ellenbot_faq_rag_revised.jsonl

docker/
  Dockerfile               Frontend/API container targets
  docker-compose.yml       Local/VPS compose setup
  .env.docker.example      Template for .env.docker (no real values)
  VPS_SELF_HOSTING.txt     Notes for leaving Vercel/Cloudflare

docs/
  security-checklist.md    Manual tests to run before every deploy
  superpowers/specs|plans  Dated design specs and plans

.github/
  workflows/               ci, codeql, security, deploy-worker, anime-update
  dependabot.yml           Monthly grouped updates into dev

.claude/                   Claude Code rules, agents, commands, settings
CLAUDE.md                  How Claude should work in this repo
```



## Local development

Requires Node.js 22 for the Docker image and a supported Node version for local
npm tooling.

```powershell
npm install
npm run dev
```

Frontend: `http://localhost:5173`

Start the Worker in a second terminal:

```powershell
npm run server
```

Worker: `http://localhost:3001`

Vite proxies `/api` to `http://localhost:3001`. The frontend and Worker need
matching local Supabase and Gemini configuration.

## Supabase contract

This repository does not contain database migrations. The following tables,
RPC functions, policies, and storage buckets are assumed to exist:

Tables:

- `profiles`
- `comments`
- `chat_messages`
- `admins`
- `kb_documents`
- `kb_chunks`
- `security_log`

RPC functions:

- `is_admin`
- `consume_chat_message_limit`
- `dice_rolls_left`
- `consume_dice_roll`
- `grant_gamble_admin`
- `delete_my_account`
- `match_kb_chunks`

Storage:

- public bucket `avatars`
- avatar paths `<user-id>/avatar.png|jpg|webp`

When changing auth, comments, chat limits, gamble limits, or RAG, update and
deploy the database migration separately. Keep the frontend and
`worker/index.js` assumptions in sync. No SQL migration directory is currently
included in this repository.

## Worker API

### `GET /api/health`

Health endpoint. Returns `{ "ok": true }`.

### `POST /api/chat`

Requires `Authorization: Bearer <Supabase access token>`.

Request:

```json
{
  "message": "Hello",
  "history": [
    { "role": "user", "parts": [{ "text": "Previous question" }] }
  ]
}
```

Response: streamed NDJSON.

```text
{"type":"token","text":"..."}
{"type":"done","functionCall":{"name":"playAnimation","args":{"animation":"sillywalk"}}}
```

Limits:

- 30 normal requests per IP per 15 minutes in the Worker isolate (checked before login, using the visitor's
  `X-Forwarded-For` address because behind Vercel `CF-Connecting-IP` is Vercel's own)
- 8 messages per minute per signed-in user (Cloudflare rate-limit binding `CHAT_LIMITER`)
- 20 user messages per day through `consume_chat_message_limit`
- nothing is exempt from the IP flood guard, and commands also consume the
  Postgres-backed per-user limit
- the IP map resets when an isolate is recycled

### Account deletion

There is no Worker route for this any more. The browser calls the Supabase RPC
`delete_my_account()` (signed-in users only), which deletes the account or demotes
an admin in one atomic step. See the gamble section above.

## Scripts and content utilities

### Anime catalog

```powershell
node scripts/update-anime-data.mjs
node scripts/update-anime-data.mjs --count 5000
node scripts/update-anime-data.mjs --episodes-only
node scripts/update-anime-data.mjs "C:\full\path\to\anime.json"
```

The full refresh loads the top 5000 popular AniList anime by default, follows
season relations, and refreshes episode fields. Use `--count 500` to choose a
different catalog size. `--episodes-only` is cheaper and intended for frequent
runs. Failures leave the existing JSON untouched.

### FAQ RAG

Configure `secret/.env`, then run:

```powershell
node scripts/ingest_faq.js
node scripts/ingest_faq.js "C:\full\path\to\faq.jsonl"
```

The script replaces all existing rows whose `kb_documents.source` starts with
`faq:` and generates `768`-dimension `gemini-embedding-001` vectors.

## Docker

Copy the Docker environment template:

```powershell
Copy-Item docker/.env.docker.example .env.docker
docker compose --env-file .env.docker up --build -d
```

Open `http://localhost:8080`.

The compose file builds a static frontend on port `3000` and a Wrangler API
container on port `3001`. Add `ALLOWED_ORIGIN` and configure `VITE_API_BASE_URL`
when the browser-facing frontend cannot reach `/api` through the same origin.
This setup is not production-tested: the static frontend does not proxy `/api`, and
the API container runs `wrangler dev`.

## Automation

- `ci.yml`: lint, typecheck and build on push and pull requests.
- `codeql.yml`, `security.yml`: code scanning, `npm audit` and gitleaks (also weekly).
- `deploy-worker.yml`: deploys the Worker on push to `main` when `worker/**`,
  `wrangler.toml` or `src/three/animations.ts` change.
- `anime-update.yml`: scheduled refresh of `public/data/anime.json`.
- Dependabot: monthly, minor and patch updates grouped into one PR against `dev`;
  major versions are upgraded by hand.

## Deployment

### Vercel frontend

The included `vercel.json` proxies `/api/:path*` to
`https://ellenbot-backend.ellenjoe-chat.workers.dev` and rewrites every frontend
route to `index.html`.

Set at least:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Set `VITE_API_BASE_URL` if `vercel.json` is not used or if the Worker has a
different public URL.

### Cloudflare Worker

Set these Worker secrets rather than committing them:

```powershell
wrangler secret put GEMINI_API_KEY
wrangler secret put GEMINI_MODEL
wrangler secret put SUPABASE_URL
wrangler secret put SUPABASE_SERVICE_ROLE_KEY
wrangler secret put ALLOWED_ORIGIN
```

Deploy with Wrangler after updating `wrangler.toml` or `worker/index.js`.

## Validation commands

```powershell
npm run lint
npm run typecheck
npm run build
npm run dev
npm run server
```

Before changing a route or shared component, also verify the affected page,
auth state, mobile behavior, and local/production API path.

## Safe editing guide

- Keep React route components in `src/pages/`.
- Put reusable overlays and UI under `src/componentsOverlay/`.
- Put global comments, hangers, and loading code under `src/shared/`.
- Add route definitions in `src/App.tsx` and keep the wildcard fallback in mind.
- Keep public asset URLs rooted at `/`, such as `/models/file.glb`.
- Add a game to `src/gamesData/gameDefinitions.ts`; the Unity build folder must
  match its `id`.
- Add a model to `src/pages/3d envir/modelData.ts`; add the GLB to
  `public/models/`.
- A chat animation command needs its name in `src/three/animations.ts` (the Worker
  reads the same list) and a clip with that name inside the model's GLB.
- Add/modify page comments by passing the exact database `sectionId` convention.
- Treat `localStorage` progression and favorite stores as browser-only data.
- Keep all private credentials in `secret/.env`, Worker secrets, or server
  deployment configuration.
- Do not use the Supabase publishable key as authorization for server-only
  operations.
