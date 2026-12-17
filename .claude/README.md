# .claude folder: what each part is for

Claude Code reads this folder automatically in this project. `CLAUDE.md` (repo root) is the main guide;
this folder holds the extra rules, helpers and safety settings.

| Path | What it is | When it is used |
|---|---|---|
| `settings.json` | Permissions. `deny` list blocks reading `secret/` and `.env*`, `cat/type/Get-Content` on secret files, and pushing to `main`. Best effort: it cannot stop every possible command. | Always, before any tool call |
| `rules/workflow.md` | Skills to use, habits, finish checklist | Always loaded |
| `rules/model-delegation.md` | Which model does what: Haiku, Sonnet (main), `opus-reviewer` | Always loaded |
| `rules/security.md` | Worker, auth, Supabase, gamble/dice, comments, profile, CORS rules | Only when those files are touched |
| `rules/glitch-effect.md` | Rules for the glitch overlay, chat commands, `/watch` timing | Only when chat, overlay, dice, `App.jsx` are touched |
| `rules/3d-animation.md` | How the GLB + clips + chat commands fit together, how to export from Blender | Only when 3D viewer, models, `animations.ts` are touched |
| `agents/haiku-worker.md` | Cheap helper for mechanical, low-risk jobs (renames, data entries, CSS, notes). Forbidden from security, Worker, CI, Docker | When the main agent delegates |
| `agents/opus-reviewer.md` | Careful helper for security, Worker, database, CI and final review. Its `model` is `sonnet` (no Opus on this plan), so it works slower and re-reads diffs | When the main agent delegates |
| `commands/finish.md` | The `/finish` command: lint, typecheck, build, spec, Obsidian vault note, commit (no push) | When you type `/finish` |
| `README.md` | This file | Humans only |

Add a rule: new `.md` in `rules/`. Add `paths:` in its frontmatter to load it only for those files.
Add a helper: new `.md` in `agents/` with `name`, `description`, `model`, `tools`.
Add a command: new `.md` in `commands/`; the file name is the command.
