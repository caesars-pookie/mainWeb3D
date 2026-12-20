---
paths:
  - "worker/**"
  - "src/auth/**"
  - "src/lib/auth.ts"
  - "src/lib/avatar.ts"
  - "src/lib/supabaseClient.ts"
  - "src/lib/gemini.ts"
  - "src/componentsOverlay/sign/**"
  - "src/shared/TurnstileWidget.tsx"
  - "src/gamble/**"
  - "src/diceGamble/**"
  - "src/shared/PageComments.tsx"
  - "src/pages/profile/**"
  - "wrangler.toml"
  - "vercel.json"
  - ".github/workflows/**"
---

# Security rules

This work is Opus territory: delegate to `opus-reviewer` (Claude Code) or go slow and re-read every diff yourself (chat).
This repo is PUBLIC, so this file stays short on mechanics. Details of the admin/gamble flow, known weak spots and the
owner's security to-do list are in the private brain folder (`D:\ClaudeAgentBrain\ClaudeAgentBrain\security-notes.md`). Do not copy them here.

- Frontend checks are UX only. Admin, delete, comment and rate-limit rules must be enforced by Supabase policies/RPCs
  or `worker/index.js`. Never trust `isAdmin` from the client for anything that matters.
- `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` and the Turnstile secret key live only in `secret/.env` (local), Worker secrets,
  or the Supabase dashboard. Never in `VITE_*`, never in logs, never in a commit. Do not open `secret/.env`.
- The publishable Supabase key and the Turnstile site key are public and are not authorization for anything.
- Human check: sign-up, sign-in, resend and reset send a Turnstile token (`TurnstileWidget.tsx`). A token works once, so reset the
  widget after every attempt. The browser only collects the token; Supabase verifies it on the server. Never add a client-side
  "captcha passed" flag that skips it. Do not use Cloudflare's always-pass test keys on the live Supabase project.
- Do not make messages more revealing: sign-up must not say whether an email is already registered. New passwords need 8+ characters
  (also set that minimum in Supabase, the browser rule is not enforcement).
- `delete_my_account()` (Supabase RPC) deletes data and the Auth user, or demotes an admin: any edit needs a written
  reason in the spec and a manual test with a throwaway account.
- `consume_dice_roll()` rolls the dice IN THE DATABASE for signed-in non-admins. `grant_gamble_admin()` checks the database's own
  roll, not a client value. Chat commands and console tricks can never grant admin. Every demotion, deletion and grant is logged
  to `public.security_log`. Run `docs/security-checklist.md` before deploys.
- The grant and quiz-failure paths are the riskiest flows. Do not change thresholds, quiz consequences or admin grants
  without the owner saying so.
- The chat command `/0`..`/95` is client-side and can be spoofed by anyone with the console. The database must not
  hand out rewards from a client-supplied score alone. Flag it, do not widen it.
- Picture URLs: show only what `safeAvatarUrl` in `lib/avatar.ts` returns. Never render a database URL straight into `<img src>`.
- Media route `/watch`: `src` must stay a same-origin absolute path.
- Game iframe `postMessage`: keep both `event.origin` and `event.source` checks.
- Worker: login check (`requireUser`) comes before any paid work; `ipGuard` runs before it; slash commands skip nothing.
  Keep CORS to `ALLOWED_ORIGIN` plus the Preview regex. Do not use `*`.
- GitHub Actions: no `pull_request_target`, minimal `permissions`, secrets only in the deploy job.
- No SQL migrations live in this repo. For DB changes give the owner the exact SQL and say it must be run in
  Supabase separately. Keep `worker/index.js` and the frontend assumptions in sync.
