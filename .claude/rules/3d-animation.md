---
paths:
  - "src/pages/3d envir/**"
  - "src/three/animations.ts"
  - "src/store/sceneStore.ts"
  - "public/models/**"
---

# 3D models and animation

## How it works
- One GLB per model in `public/models/`, listed in `src/pages/3d envir/modelData.js`.
- Animation clips live INSIDE the GLB. There are no separate animation files. `ModelViewer.jsx` loads only
  `model.model` and reads `gltf.animations` from it.
- Chat command `/wave` -> `ChatWindow.jsx` -> `useSceneStore.triggerAnimation` -> `ModelViewer.jsx` plays the clip.
  The viewer clears any old pending animation when it mounts, so a command typed elsewhere is dropped.
- Clip match: lowercase, letters and digits only (`Silly Walk` matches `/sillywalk`).
- Right now the GLB has ONE clip, `Silly Walk`, so `ANIMATION_NAMES` is only `['sillywalk']`. Add a name to that list ONLY when
  its clip exists in the GLB, because chat and the Worker's Gemini tool both promise whatever the list says.
- Playback: `idle` plays on load. `idle`, `dance`, `sillywalk` and any clip with `walk` in its name loop (see `LOOPING`
  in `ModelViewer.jsx`). Every other clip plays once, holds its last frame, then returns to `idle`.

## Adding or changing an animation
1. Make the clip on the SAME skeleton as the model (the current model has 476 bones with MMD-style names; do not
   rename or re-rig bones, and Mixamo clips will not match without retargeting).
2. Export ONE glTF Binary (`.glb`) with model + all clips. Animation on, mode Actions (or NLA tracks), compression
   OFF (the viewer has no Draco/Meshopt decoder). Key only bones that move, 24-30 fps, short clips, in place (no root drift).
3. Replace `public/models/<file>.glb`. Keep a backup OUTSIDE `public/`.
4. New chat command: add the name to `ANIMATION_NAMES` in `src/three/animations.ts` (the Worker imports it, so
   `deploy-worker.yml` redeploys it on `main`). If it should loop, add it to `LOOPING` in `ModelViewer.jsx`.
5. Test: `/unlock3d`, open `/3d/<model id>`, type `/<name>` in the chat.

## Known limits
- Chat only checks that a `/3d/<id>` page is open, not that the model has the clip. A missing clip does nothing.
- The model is centered once at load from its bind pose; a clip that moves far from the origin can leave the frame.
- The catalog thumbnail (`public/models/small version/<name>.mp4|webp`) is a separate file and does not update itself.
