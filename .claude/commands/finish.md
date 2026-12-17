---
description: Finish a task - validate, update docs and the Obsidian vault, commit on dev, do not push
---

Finish the current task. Do these in order and report the real result of each.

1. Run `npm run lint`, `npm run typecheck`, `npm run build`. If one fails, fix it (or say why not) before going on.
2. If behaviour changed, create or update the spec in `docs/superpowers/specs/` (dated `YYYY-MM-DD-name.md`).
3. Update the Obsidian vault `C:\z-Vault\mainWeb3D\`: edit the matching note, or add a note and link it from `mainWeb3D.md`.
4. `git status`, then commit on `dev` with a clear message. Do NOT push; tell the owner the exact command (`git push origin dev`).
   Never push `main`. If git fails, show the exact error and the commands the owner should run.
5. Final reply: what changed, which files, what was not verified. Short.

$ARGUMENTS
