---
description: Finish a task - validate, update docs, the brain folder and the Obsidian vault, commit on dev, do not push
---

Finish the current task. Do these in order and report the real result of each.

1. Run `npm run lint`, `npm run typecheck`, `npm run build`. If one fails, fix it (or say why not) before going on.
   If you have no shell (chat), say "not run" for each; never invent a result.
2. If behaviour changed, create or update the spec in `docs/superpowers/specs/` (dated `YYYY-MM-DD-name.md`).
   If `CLAUDE.md` or a `.claude/` file now says something false, fix it in the same commit.
3. Update the brain folder `D:\ClaudeAgentBrain\ClaudeAgentBrain`: `status.md` (done / open), `decisions.md` (new owner decisions),
   `security-notes.md` (security findings). No secrets, no keys, names of secrets only.
4. Update the Obsidian vault `C:\z-Vault\mainWeb3D\` if your tools can reach it: edit the matching note, or add a note and link it
   from `mainWeb3D.md`. Not reachable? Say so.
5. `git status`, then commit on `dev` with a clear message. Do NOT push; tell the owner the exact command (`git push origin dev`).
   Never push `main`. If git fails or is missing, show the exact error (or say there is no shell) and list the changed files.
6. Final reply: what changed, which files, what was not verified. Short (ponytail + caveman style).

$ARGUMENTS
