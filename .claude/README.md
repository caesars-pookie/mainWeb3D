# .claude folder: what each part is for

Claude Code reads this folder automatically in this project. `CLAUDE.md` (repo root) is the main guide and the file a new
session reads first; this folder holds the extra rules, helpers and safety settings. In a claude.ai chat (no Claude Code), nothing
here loads by itself: read `CLAUDE.md` and the rule files for the area you touch by hand.

Last reviewed: 2026-12-20.

| Path | What it is | When it is used |
|---|---|---|
| `settings.json` | Permissions. `deny` list blocks reading `secret/`, `.env*`, `.dev.vars`; `cat/type/Get-Content` on secret files; pushing to `main`, force pushes; `wrangler secret/deploy`, `supabase db`, `vercel --prod`; editing this file. Best effort: it cannot stop every possible command, and it does not bind other tools (e.g. a Filesystem MCP). | Always, before any tool call (Claude Code) |
| `rules/workflow.md` | Skills to use, start-of-session steps, finish checklist, habits | Always loaded |
| `rules/model-delegation.md` | Which model does what: Haiku, Sonnet (main), `opus-reviewer`; what to do when there are no subagents | Always loaded |
| `rules/security.md` | Worker, auth, human check, Supabase, gamble/dice, comments, profile, avatars, CORS, CI rules | Only when those files are touched |
| `rules/glitch-effect.md` | Rules for the glitch overlay, chat commands, `/watch` timing | Only when chat, overlay, dice, `App.jsx` are touched |
| `rules/3d-animation.md` | How the GLB + clips + chat commands fit together, how to export from Blender | Only when 3D viewer, models, `animations.ts` are touched |
| `agents/haiku-worker.md` | Cheap helper for mechanical, low-risk jobs (renames, data entries, CSS, notes). Forbidden from security, Worker, CI, Docker | When the main agent delegates (Claude Code only) |
| `agents/opus-reviewer.md` | Careful helper for security, Worker, database, CI and final review. Its `model` is `sonnet` (no Opus on this plan), so it works slower and re-reads diffs | When the main agent delegates (Claude Code only) |
| `commands/finish.md` | The `/finish` command: lint, typecheck, build, spec, brain folder, Obsidian vault note, commit (no push) | When you type `/finish` |
| `README.md` | This file | Humans and new sessions |

Outside the repo (owner's private notes, not committed): `D:\ClaudeAgentBrain\ClaudeAgentBrain` (decisions, status, open work,
security notes). `CLAUDE.md` says when to read it.

Keep it true: when you change behaviour, fix the rule or line that describes it in the same commit. A wrong rule is worse than none.

Add a rule: new `.md` in `rules/`. Add `paths:` in its frontmatter to load it only for those files.
Add a helper: new `.md` in `agents/` with `name`, `description`, `model`, `tools`.
Add a command: new `.md` in `commands/`; the file name is the command.
