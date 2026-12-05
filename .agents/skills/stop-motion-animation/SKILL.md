---
name: stop-motion-animation
description: Create or restyle handcrafted 2.5D stop-motion animations in Safadi Animation Studio using multi-plane miniature dioramas, chroma-extracted articulated clay/felt/paper cutout puppets, engine/stopmotion.js, and tabletop foley audio. Use whenever the user asks for stop motion, claymation, felt puppets, miniature dioramas, or cutout stop-motion scenes; not for static comics (use create-comic) or arcade games (use build-arcade-game).
---

# Hybrid 2.5D Stop-Motion Animation (Dioramas + Articulated Puppets)

Build tactile *Fantastic Mr. Fox* / *Tumble Leaf* / Aardman-inspired stop-motion scenes in Safadi Animation Studio using [`engine/stopmotion.js`](../../../engine/stopmotion.js) and [`scripts/extract_puppet.mjs`](../../../scripts/extract_puppet.mjs) — with **stepped 12 fps ("on twos") timing, deterministic finger-nudge jitter, `source-atop` inter-part shadows, `WeakMap`-cached macro depth-of-field, replacement face lip-sync, and 100% offline standalone JS export support**.

Reference implementation: [`scenes/sami_shorts/scene80_stopmotion_puppet_show/`](../../../scenes/sami_shorts/scene80_stopmotion_puppet_show/).

---

## 1. Lock the Tactile Material & Studio Lamp DNA

Before generating diorama plates or sculpting/generating puppet sheets, lock down four anchors:

1. **Primary Material (`'clay' | 'felt' | 'paper'`):**
   - `'clay'`: Matte polymer clay with subtle thumbprint ridges and soft specular sheen.
   - `'felt'`: Needle-felted wool weave with cozy fiber wisps and soft edges.
   - `'paper'`: Layered craft cardstock / balsa wood with optional die-cut cream bevels (`paperBorder: true`).
2. **Tabletop Lamp Vector (`SM_LIGHTS`):** Pick a single consistent directional key light across all plates and puppets (e.g., `SM_LIGHTS.tabletopWarm` from upper-left `[-0.72, -0.68]`, `SM_LIGHTS.moonlitMiniature`, or `SM_LIGHTS.studioSoftbox`).
3. **Stepped Frame Rate:** Default `fps: 12` ("on twos" inside a `24 fps` scene) or `fps: 8` ("on threes" for heavy/chunky puppets).
4. **No Cartoon Ink Outlines:** Edges must come from physical shading, material thickness, and `source-atop` inter-limb drop shadows—never stark `#000000` vector outlines.

---

## 2. Folder Layout & Asset Registration

Scaffold the scene folder and list any `puppet.js` manifests **before** `scene.js` in `asset.js` `files:` so zero runtime `fetch()` calls are required (ensuring `file://` and standalone JS bundle compatibility):

```text
scenes/<series>/<scene_id>/
├── asset.js                        # files: ['art/puppets/<id>/puppet.js', ..., 'scene.js']
├── scene.js                        # Calls smLoadAssets(...) + scene({ ..., ready: READY, shots })
├── README.md                       # Shot breakdown & build commands
└── art/
    ├── sets/                       # 16:9 handcrafted miniature backdrop plates (git-tracked)
    ├── props/                      # Transparent cutout tabletop & foreground DOF props (git-tracked)
    ├── puppets/<puppet_id>/        # Extracted part PNGs + puppet.json + puppet.js (git-tracked)
    └── raw/                        # Raw chroma sheets & extraction manifests (gitignored)
```

---

## 3. Generate Diorama Sets, Props & Articulated Puppet Sheets

1. **Backdrop Plates (`art/sets/wide_back.jpg`):**
   - Prompt for **16:9 widescreen**, **handcrafted balsa wood / polymer clay / wool felt miniature set**, **empty clear foreground floor**, **exact key-light direction**, **NO characters**, and **NO text or watermarks**.
2. **Foreground & Midground Props (`art/raw/diorama_props.jpg` → `art/props/`):**
   - Batch 2–4 miniature props on flat solid `#FF00FF` (when green foliage is present) or `#00FF00` chroma with **zero cast shadows, zero grid lines, and generous chroma margins**.
3. **Articulated Puppet Sheets (`art/raw/<puppet>_sheet.png` → `art/puppets/<puppet_id>/`):**
   - Either sculpt high-DPI (`3000×2400`) clay/felt sheets via headless Canvas (like [`scripts/sculpt_pilot_puppets.mjs`](../../../scripts/sculpt_pilot_puppets.mjs)) or generate an exploded part grid on solid chroma.
   - Include **rounded ball-socket limb ends** oriented vertically along `+Y` (`head`, `torso`, `pelvis`, `arm_up`, `arm_low`, `hand_open`, `hand_point`/`hand_wave`, `leg_up`, `leg_low`, `foot`) plus modular **replacement face pieces** (`mouth_closed`, `mouth_smile`, `mouth_open`, `mouth_o`, `mouth_wide`, `eyes_open`, `eyes_half`, `eyes_closed`, `brows_normal`, `brows_up`).
4. **Extract & Visually Verify Pivots:**
   ```sh
   node scripts/extract_puppet.mjs --manifest=scenes/<series>/<scene_id>/art/raw/<puppet>_manifest.json
   ```
   Always inspect the generated `out/check/<puppet>_rig.jpg` calibration contact sheet to verify halo-free edges and red/white pivot crosshairs before rigging.

---

## 4. Rigging, 2.5D Diorama Staging & Camera Rules

1. **Preload via `smLoadAssets` + `scene({ ready })`:**
   `smLoadAssets` decodes every image before frame 0 and records URLs in `SM_SCENE_IMAGES[sceneId]` so `studio/javascript-export.js` embeds them automatically as offline `data:` URLs.
2. **Scale Inside `P.billboard`:**
   `P.billboard(x, y, z, fn)` in [`engine/persp.js`](../../../engine/persp.js) **already scales `X` by perspective factor `k`**. Pass world-unit puppet scale `s` (e.g., `PS = 0.76`, **never `k`**) to `drawPuppet(PUPPET, 0, 0, PS, ...)` and `drawSmProp(...)` inside `P.billboard`!
3. **Crown-Adaptive Speech Bubbles:**
   In macro close-ups, compute bubble vertical offset dynamically from the puppet's returned anchors so bubbles never cover faces:
   ```js
   const crownGap = Math.max(95, (a.mouth[1] - a.top[1]) + 95);
   callout(line.text, a.mouth[0], a.mouth[1], t - line.at, { speaker: line.speaker, dy: -crownGap, ... });
   ```
4. **End Every Shot with `smCameraFinish` & Tabletop Foley:**
   - Call `smCameraFinish(t, { fps: 12, material: 'clay', flicker: 0.015, grain: 0.28, vignette: 0.45 })` before queuing speech bubbles.
   - Pair movements and cuts with `studio/music.js` foley cues: `clay_step`, `wood_tap`, `felt_rustle`, `prop_plop`, and `shutter_click`.
5. **Live Rig Debugging:**
   Open `studio.html?scene=<scene_id>&smDebug=1` (or call `setSmDebug(true)`) to overlay live cyan bone vectors and red pivot crosshairs.

---

## 5. Verification Checklist

```sh
node render.mjs --scene=<scene_id> --sheet=1,3,5,7,9,11
node render.mjs --scene=<scene_id> --build
node scripts/test-stopmotion.mjs
```

Visually inspect `out/check/<scene_id>.jpg` to confirm feet sit planted on the diorama floor with dark contact shadows, limbs bend cleanly without socket gaps, DOF separates foreground/background planes, and speech bubbles clear character heads across every focal length.
