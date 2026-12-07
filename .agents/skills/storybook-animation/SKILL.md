---
name: storybook-animation
description: Create or restyle 2D animations in Safadi Animation Studio using a hand-painted children's storybook aesthetic (dry-brush gouache & colored-pencil backgrounds paired with articulated painterly procedural Canvas 2D character rigs, or painted cutout puppets / pure procedural Canvas 2D). Use whenever the user asks to create a storybook-style animation, recreate an animation in the style of a reference illustration, combine painted backgrounds with procedural characters, or build picture-book animated shorts; not for static comics (use create-comic) or arcade games (use build-arcade-game).
---

# Storybook Animation (Painted Sets + Procedural Painterly Rigs)

Create hand-painted children's picture-book animations in Safadi Animation Studio that match a user's reference illustration style while keeping **100% deterministic 24fps timing, live syllable lip-sync, automatic eye blinking, crisp readable typography/UI, and fast local MP4 rendering**.

All repository paths below are relative to the project root. Locate the root from this skill's `.agents/skills/storybook-animation/` directory or Git rather than assuming the shell starts there.

---

## 1. Choose the Storybook Mode (Default: Hybrid)

Offer or confirm the right mode for the scene:

1. **Hybrid Storybook Mode *(Default — Recommended)***:
   - **Backgrounds & static tabletop props:** Hand-painted 16:9 gouache & colored-pencil image plates (`art/bg_*.jpg`) and transparent painted hero props (`art/props/*.png`) generated from the style reference.
   - **Characters & living critters:** Articulated procedural Canvas 2D storybook rigs (`story<Character>`) with big-head/petite-body picture-book proportions, window-lit directional gradients, clipped colored-pencil grain, sketchy warm double-contours, live syllable-driven mouth animation, automatic eye blinking, and smooth limb/body acting.
   - **Reference implementation:** `scenes/sami_shorts/scene78_moth_mystery_hybrid/`.
2. **Painted Cutout Puppet Mode**:
   - Hand-painted backgrounds + multi-pose transparent cutout character sheets (`2×2` grid on `#00FF00` or `#FF00FF` chroma backdrop) extracted with `scripts/extract_cutouts.mjs` and animated with breathing, talking bounce, jump arcs, shiver, and soft floor shadows.
   - **Reference implementation:** `scenes/sami_shorts/scene78_moth_mystery_storybook/`.
3. **Pure Procedural Storybook Mode *(Zero API Cost / Fully Offline)***:
   - 100% Canvas 2D: cached procedural dry-brush gouache/colored-pencil backdrop canvases (`get<Set>Canvas()`) + articulated procedural storybook rigs and animated critters.
   - **Reference implementation:** `scenes/sami_shorts/scene78_moth_mystery_procedural/`.

Never overwrite an existing scene when restyling unless the user explicitly asks to replace it; create a dedicated sibling scene folder (e.g., `scenes/<series>/<scene_id>_hybrid/`).

---

## 2. Extract the Visual Style DNA First

Before generating any art or writing code, inspect the user's style reference image (or confirm the desired storybook look) and lock down five concrete visual anchors:

1. **Medium & Texture:** e.g., dry-brush gouache and colored pencil on textured cold-press watercolor paper, chalky highlights, subtle speckles.
2. **Color Palette:** record exact hex roles — wall wash, deep shadow/drape, carved wood/ground, warm accent (ochre/gold), cool botanical accent (slate-teal/sage), warm highlight/parchment, and soft colored-pencil contour ink (warm dark plum-brown `#4B2B3A`, never harsh pure `#000000`).
3. **Lighting Direction:** note where the primary daylight/window sits (e.g., tall right-hand window casting soft diagonal chalky light shafts toward bottom-left). Match character rim highlights and ground shadows to this exact direction.
4. **Character Proportions:** oversized expressive storybook head (~42–48% of standing height), petite tapered torso, small hands/feet, soft radial rosy cheek blush, wispy curved multi-stroke colored-pencil hair or softly draped clothing folds.
5. **Scene Continuity Props:** list recurring rooms, furniture, cultural/story props, and hero items that must stay visually consistent across wide shots and close-ups.

---

## 3. Scaffold the Scene & Async Asset Preloading

1. Create the scene directory and register it in its series file (`scenes/<series>/series.js`):
   ```
   scenes/<series>/<scene_id>/
     asset.js          # title, logline, cast, music, cues, dialogue
     scene.js          # IIFE scene registering scene({ ..., ready: READY, shots })
     README.md         # shot table, cast, preview & build commands
     art/
       bg_*.jpg        # 16:9 hand-painted background plates
       props/*.png     # transparent painted static hero props (Hybrid / Cutout)
       sprites/*.png   # transparent cutout character poses (Cutout mode only)
       raw/            # gitignored raw chroma sheets before extraction
   ```
2. **Always preload image assets via `ready`:** `engine/timeline.js` automatically awaits `SCENES[id]?.ready` inside `requireScene(id)` before painting frame 0 in both Studio and `render.mjs`. Load and `.decode()` every image up front:
   ```js
   const IMG = {};
   function loadImage(src) {
     return new Promise((ok, bad) => {
       const im = new Image();
       im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im));
       im.onerror = () => bad(new Error('Failed to load storybook art: ' + src));
       im.src = src;
     });
   }
   const READY = Promise.all(
     Object.entries(MANIFEST).map(([k, src]) => loadImage(src).then(im => { IMG[k] = im; }))
   );
   // At the bottom of scene.js:
   scene({ duration, fps: 24, bpm, ready: READY, shots: [...] });
   ```
   *(Use `scene({ ... })` — not `registerScene(...)`.)*

---

## 4. Generate Painted Background Plates & Hero Prop Sheets

When generating painted assets (via the `image-generator` subagent or Gemini image generation):

### Background Plates (`art/bg_*.jpg`)
- Always pass the user's style reference image path explicitly in every prompt.
- Specify **16:9 widescreen**, **empty staging space** (e.g., clear foreground rug or tabletop surface where animated characters/props will act), **NO people/characters**, **NO speech bubbles, text, or watermarks**, and exact continuity props across camera angles (wide shot, macro close-up, tabletop close-up, drawer interior, magical sunburst backdrop).
- Inspect every generated background visually before coding coordinates so character feet, shadows, and tabletop props land pixel-accurately.

### Transparent Prop & Cutout Sheets (`art/raw/` → `art/props/` or `art/sprites/`)
- **Batch related poses/states in one sheet** (e.g., `2×1` closed/open prop sheet, `2×2` 4-pose character sheet) to lock character/prop identity and save image-generation quota.
- **Pick a non-conflicting flat chroma backdrop**:
  - Use solid `#00FF00` bright neon green for warm/plum/blue/pink/white subjects.
  - Use solid `#FF00FF` bright neon magenta when a subject itself contains green (e.g., sage-green tissue box or leafy plants).
  - Explicitly instruct: *"Flat uniform solid chroma background, NO cast shadows on background, NO ground line, NO grid lines, NO borders, NO labels, generous pure chroma margin around every item."*
- **Extract clean transparent PNGs** with the bundled script:
  ```sh
  node .agents/skills/storybook-animation/scripts/extract_cutouts.mjs \
    --manifest=path/to/cutouts.json
  ```
  The script performs two-stage exterior + interior-hole flood-fill chroma keying, 2px soft edge feathering, directional chroma despill (zero green/magenta halos), tight auto-crop with 8px padding, and outputs a verification contact sheet rendered over dusty plum (`#8C6278`). Always visually inspect the verification sheet before using the sprites; if a top-row shoe dips across the 50% midpoint of a `2×2` sheet, set `"rowSplit": 0.515` in the manifest entry.

---

## 5. Author Painterly Procedural Character Rigs & Atmosphere

To make procedural Canvas 2D characters blend seamlessly into hand-painted gouache backgrounds:

1. **Cached Cold-Press Paper Tooth & Colored-Pencil Hatch Pattern** (built once at init):
   - Cache a `128×128` repeatable dry-brush / diagonal colored-pencil hatch `CanvasPattern` and overlay it inside every filled character/clothing/hair/prop shape (`fillGouache()`).
   - Cache a `480×270` cold-press watercolor paper grain canvas and draw it globally at `alpha ≈ 0.45–0.52` over the full frame at the end of every shot to unify painted plates, procedural rigs, and UI cards.
2. **Directional Window Lighting & Warm Contours**:
   - Fill faces, hair, and garments with radial/linear gradients lit from the background's window side (warm cream-peach highlight → base hue → soft mauve-plum shadow).
   - Replace stark black digital ink with a double-pass warm colored-pencil contour (`#4B2B3A`, primary pass + 36%-alpha offset secondary pass).
   - Ground every standing character with a soft radial contact shadow (`rgba(46,22,36,0.38)` shrinking smoothly with `jump`) and subtle soft drop shadow (`shadowBlur: 12`, `rgba(48,24,38,0.20)`).
3. **Lush Curved Hair (Never Spiky Radiating Lines)**:
   - Draw a full curved gouache hair silhouette (`bezierCurveTo` crown + sweeping bangs), clip to that path (`ctx.clip()`), and paint 30–40 curved highlight/shadow colored-pencil strokes *inside* the silhouette, plus 1–2 gentle crown tufts.
4. **Real-Time Expressive Acting**:
   - **Syllable lip-sync:** drive mouth shapes (`open`, `O`, `grin`, `smile`, `shock`, `ewww`, `frown`) from `activeLine(t, who)` + subtle talking head/body bounce.
   - **Auto-blinking & emotions:** blink automatically on a ~3.5s cycle (`blinkSeed` offset per character) with emotion overrides (`open`, `wide`, `happy`, `squeeze`, `glow`, `closed`) and expressive eyebrows (`normal`, `worried`, `up`, `angry`).
   - **Expressive panic/action staging:** when a character throws arms up in panic, draw the raised arms *in front of* the head/scarf rim so the silhouette reads boldly.
5. **Storybook Parchment Speech Bubbles & Harmonized UI**:
   - Use warm cream-parchment speech bubbles (`#FFFDF7` → `#F7EEDB`) with sketchy colored-pencil borders, serif typography (`Georgia, "Palatino Linotype", serif`), burgundy/terracotta `*emphasis*` styling, exact `measureText` word-wrapping, and frame-edge clamping so text **never** clips.
   - Harmonize any HUDs, phones, or labels (e.g., deep slate-teal botanical field-guide cards, muted forest-teal headers, parchment message cards) with the storybook palette instead of harsh neon vector UI.
   - Add diagonal sunlit chalk shafts, gently drifting golden dust motes, and a subtle warm dusty-plum edge vignette (`storybookFinish(t)`).
6. **Engine Storybook Helpers (`engine/core.js`):** The core engine provides built-in `withStorybookStyle(cfg, fn)`, `storybookify(fn, opts)`, and `drawStorybookPaper(alpha)` (activated globally via `Style: Storybook`, `--style=storybook`, or per scene via `scene({ style: 'storybook', fx: { lighting: true, shadows: true } })`), alongside `clamp`, `lerp`, `seg`, `ease`, `easeIn`, `easeOut`, `backOut`, `kick`, `rgba`, `starPts`, `rectPts`, `shape`, `circle`, `ellipse`, `line`, `W`, `H`, `X`, `ASSETS`, `scene`. Define `const easeInOut = u => { const k = clamp(u); return k * k * (3 - 2 * k); };` locally if needed.

---

## 6. Subtle Living Background Animation, 2.5D Parallax & Camera Acting

Painted plates (`art/bg_*.jpg`) should feel gently alive rather than completely frozen. Keep all background motion **100% deterministic (zero `Math.random`), lightweight (~10–15 ms/frame), and subordinate to character acting**:

1. **Paint Living Details Inside the Backdrop Transform:**
   - Execute location-specific effects inside `drawBackdrop()`'s `X.translate(W / 2 + panX, H / 2 + panY)` transform using normalized `0..1` plate coordinates (`-dw / 2 + u * dw`, `-dh / 2 + v * dh`). Every cloud, fountain jet, lantern glow, and sparkle stays pixel-locked to the painted set through any pan or zoom.
   - Visually inspect every generated `bg_*.jpg` before placing coordinates so effects align accurately with windows, fountains, fixtures, and skylights.
2. **Choose Subtle, High-Craft Environmental Motion:**
   - **Skies & Windows:** Drifting gouache clouds, multi-depth bird flocks, twinkling night stars / occasional shooting star, or distant vehicles—clipped cleanly to window/arch openings, with thin window mullions re-stroked softly on top so exterior motion sits *outside* the glass.
   - **Water & Fountains:** Expanding concentric ripples, bubbling central plumes, delicate parabolic water arcs/droplets, and gentle elliptical water-surface shimmer (`warpImgWaveH` with `anchor: 'water'`).
   - **Light & Atmosphere:** Multi-frequency flickering lantern/chandelier halos (`globalCompositeOperation = 'screen'`), breathing diagonal sunbeams or roof pinhole shafts, warm floor reflection pools, passing cloud shadows on courtyards, and drifting fireflies or falling blossom petals/leaves.
   - **Breeze Strip-Warping Guardrail:** Limit pixel strip-warping (`warpImgWaveH`) to **organic, softly textured surfaces** (water pools, hanging curtains anchored cleanly at the top rod, distant foliage crowns anchored at the trunk). **Do NOT strip-warp sharp hero emblems, flags, or crisp graphic silhouettes**—slice distortion breaks clean painted linework; keep flags and hero graphics crisp and static from the painted plate.
3. **2.5D Foreground Parallax Framing:**
   - After rendering characters, optionally paint soft foreground framing motifs (swaying corner leaves, overhanging branches, pendulum-swinging lanterns, silk corners, or shadowed arch edges) moving at `1.4×–1.6×` the backdrop pan speed.
   - Keep foreground parallax strictly tucked into the **extreme frame corners/edges** so it adds depth without ever covering faces, props, or speech bubbles.
4. **Motivated Camera Acting:**
   - Add gentle organic camera breathing (`±2.5–4 px` slow sinusoidal float) on top of smooth `easeInOut` pans/zooms.
   - On comic impacts or energetic beats (`bonk`, `PLOP!`, `BEEP-BEEP!`, `THUMP!`), trigger brief damped micro-shakes/zoom punches (`computeShotCam`) and apply `(shakeX, shakeY)` identically to **both** the backdrop and the character stage so character feet stay planted.

---

## 7. Visual Inspection & Full MP4 Build

1. **Render a multi-shot contact sheet first** covering every shot and key comedic/UI beat:
   ```sh
   node render.mjs --scene=<scene_id> \
     --sheet=1.5,5.0,11.0,15.5,20.2,24.8,33.8,37.2,43.0,47.5,54.8,65.8,81.2 \
     --cols=4 --out=out/check/<scene_id>_sheet.jpg
   ```
2. **Inspect the contact sheet visually** and fix any issues before encoding video:
   - No character standing "on top of" furniture/drawers in close-ups (peek cleanly over the bottom-left/bottom-right frame rim at close-up scale instead).
   - Zero overlap between starburst SFX badges, character heads, speech bubbles, foreground parallax elements, and key props (coins, lamps, text).
   - No clipped words inside speech bubbles; bubble tails point clearly toward the active speaker.
   - Character lighting, proportions, and hair silhouettes harmonize naturally with the painted plates, and living-backdrop effects (clouds, jets, glows, warps) align cleanly with zero hard rectangular seams or distorted hero motifs.
3. **Build the full 1080p 24fps MP4 with synthesized soundtrack:**
   ```sh
   node render.mjs --scene=<scene_id> --build
   # → out/<scene_id>/<scene_id>.mp4
   ```
   *(On macOS headless Chrome, `render.mjs` launches `/Applications/Google Chrome.app`; ensure Chrome can launch cleanly. If interrupted, `render.mjs` auto-recovers remaining chunks.)*

---

## 8. Reference Files in This Repository

- `engine/timeline.js`: `requireScene(id)` automatically awaits `SCENES[id]?.ready`.
- `scenes/sami_shorts/scene78_palm_pals_syria_storybook/scene.js`: **Canonical Living-Backdrop Hybrid Storybook Edition** (7 painted plates with pixel-locked environmental animation, animated fountains, flickering chandeliers/lanterns, pinhole sunbeams, 2.5D foreground corner parallax, and beat-motivated camera acting).
- `scenes/sami_shorts/scene78_moth_mystery_hybrid/scene.js`: **Canonical Hybrid Storybook Edition** (painted plates + painted hero props + upgraded gouache-shaded procedural character rigs & critters).
- `scenes/sami_shorts/scene78_moth_mystery_storybook/scene.js`: **Canonical Painted Cutout Mode** (painted plates + 15 transparent cutout sprites).
- `scenes/sami_shorts/scene78_moth_mystery_procedural/scene.js`: **Canonical Pure Procedural Mode** (100% pure Canvas 2D, zero external images).
- `.agents/skills/storybook-animation/scripts/extract_cutouts.mjs`: Reusable Puppeteer Canvas chroma-key, despill, auto-crop & verification contact-sheet tool.
