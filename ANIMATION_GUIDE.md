# Animation guide

Read this before writing a scene, rig or set. It is modelled on PDoomVideo's guide: the same "pure function of time" discipline, adapted to a 2D canvas cartoon.

## How a scene works

Every asset is a self-contained folder (see `docs/HANDBOOK.md` §8): a scene is `scenes/<id>/` with `asset.js` (title, logline, cast, locations, audio), `README.md` (synopsis, script, shot list: **write it first**) and `scene.js`, wrapped in an IIFE so its helpers stay private:

```js
(() => {
  const R = LOCATIONS.throne_room, U = JF_UNIT, JZ = R.MARK.z;
  function opening(t, lt, dur) { ... }             // a shot: paints the WHOLE frame
  function payoff(t, lt, dur) { ... }
  scene({ duration: 20, fps: 24, bpm: 100,          // id, title and audio come from the folder's asset.js
          shots: [[0, opening], [8.5, payoff]] });
})();
```

- A shot is called as `fn(t, lt, dur)`: scene time, time since the shot started, and shot length. Cuts land on each shot's start time. Several shots can share one camera function to make a continuous move (see `camA` in scene 01).
- **Shot transitions (`engine/transitions.js`):** pass `transition: 'storybook' | 'page-curl' | 'comic' | 'dissolve' | 'fade' | { type, dur, direction, grid, sound, ... }` in `scene({...})` (or override a single cut via `[t0, fn, { transition: ... }]`). `storybook` flips shots like an open hardcover picture book (`1.10 s` default); `page-curl` peels the corner diagonally with a parchment reverse and translucent bleed-through; `comic` zooms out from each shot onto a big multi-panel comic page (configurable `2×1`–`3×3` grid with `PAGE X / N` headers and real neighboring panel art, `1.30 s` default) and zooms into the next shot. Transitions can also be switched live in Studio, via URL (`?transition=comic&transitionGrid=3x2&transitionDur=1.30&transitionDir=ltr`), or via CLI (`--transition=...`, `--no-transition`, `--transition-dur=...`, `--transition-dir=ltr|rtl`, `--transition-grid=2x2|3x2|3x3`).
- **Frames render in parallel and out of order.** Every shot must be a pure function of `t`. Keep no state between frames and never call `Math.random()`. Use `hash(i)` for stable randomness and `jit(a)` for hand-drawn wobble.
- Create assets with `scripts/new.sh character|location|scene <name>`: it makes the folder from a template and adds the name to `registry.js`. Extra code files go in the folder and in its `asset.js` `files` list.

## Canvas, sets and the camera

- The frame is 1920×1080, with y pointing down.
- **Sets are 3D** (`engine/persp.js`). World axes are X right, Y up (floor = 0) and Z into the screen; a person is about 170 units tall. A shot builds a camera: `const P = persp({ x, y: eyeHeight, z, f: 1000, hy: horizonY })`.
  - `P.p(X, Y, Z)` returns `[sx, sy, k]`, where `k` is px per world unit at that depth.
  - To dolly, move `z`. To tilt up, raise `hy`. For a telephoto look, raise `f`.
  - Optional 3D camera angles: pass `yaw`, `pitch`, `roll` (radians) or `lookAt: [X, Y, Z]` for orbiting / 2-point / 3-point perspective shots (when omitted, the fast 1-point path runs unchanged).
  - To keep a character's feet at a fixed screen height while dollying, solve `hy = feetY - y * k` (see `camA` / `camB`).
- **Layers & depth sorting:** call `set.back(P, t, { splitZ })`, then the characters, then `set.front(P, t, { splitZ })`. Anything nearer than `splitZ` (columns, for example) is painted over the characters. For scenes with multiple characters/props at arbitrary depths, use `const st = depthStage(P); st.add(zOrPt, fn); st.flush();`.
- **Depth of field, bloom & grading:** wrap the set in `layer(() => set.back(...), { blur })` (resolution ramps smoothly from full to half over `blur: 0.5–1.5`; supports `composite`, `alpha`, and explicit `scale`, including `scale: 1` for full resolution). Use `bloom(fn, { radius, strength })` for glowing lights/magic/sparkles and `grade({ warmth, tint, mode, alpha })` for shot-level colour grading (applied before grain and speech bubbles).
- **Static backgrounds:** `staticLayer(key, fn, options)` caches up to four layers, including baked blur/filter effects. Use it only for painters whose pixels stay fixed for the same key; include every camera, split-depth, palette, lighting, and set-option input in the key. Scene, effective M2/M3 flags, transform, blur/filter, and resolution are included automatically; scene selection clears the cache. Keep animated sets and boiling linework in `layer()` instead. See [the handbook example](docs/HANDBOOK.md#64-layers-depth-of-field-and-draw-order).
- **Directional lighting & cast shadows (`withLight`, `lit`, `castShadow`, `renderActor`):** wrap a shot or character in `withLight({ dir, rim, rimPx, shade, shadePx, tint, shadowColor, shadowSkew, shadowScaleY }, () => ...)`, then draw subjects with `lit(() => ...)`, `castShadow(() => ..., footX, footY, { reflect, reflectScale, blur })`, or let the global character rig wrapper apply them automatically whenever `lighting` / `shadows` are enabled. Pass `noShadow: fxEnabled('shadows')` to custom rigs when using `castShadow`. Note the shadow projection sign convention: a head `h` px above feet lands at `(sx - shadowSkew * h, gY - shadowScaleY * h)` — `shadowSkew > 0` throws left (`< 0` throws right), while `shadowScaleY > 0` projects backward (front-lit) and `shadowScaleY < 0` projects forward toward the camera (backlit windows/outdoor skies).
- **2.5D Claymation & Storybook styles (`clayify` / `withClayStyle` / `storybookify` / `withStorybookStyle`):**
  - **Claymation (`style: 'clay'`):** renders any procedural JS character rig or prop as a tactile plasticine figurine (per-part 3-stop clay bulge gradients, sculpted crevice seams, rolled-clay limb cylinders, and body-locked thumbprint/dimple relief) via `clayify(() => ..., { x, y, s, jump, flip, shadow: 'floor' | 'table' | 'wall' | false })`. Use `withPlateOccluders(dw, dh, polys, fn)` (`evenodd` inverse clip) to pass animated JS clay props cleanly behind pillars or mullions in pregenerated clay diorama plates (`docs/design/0.3.0_CLAYMATION_STYLE_PLAN.md`).
  - **Storybook (`style: 'storybook'`):** renders characters, props, and 3D sets in hand-painted dry-brush gouache & colored pencil (directional gouache washes, clipped diagonal colored-pencil hatch tooth, warm `#4B2B3A` sketchy double-pass contours, body-locked pencil texture, and global cold-press watercolor paper grain via `drawStorybookPaper()`).
- **Unified global Style & FX controls:** All optional FX (`lighting`, `shadows`, `motion` — calligraphic tapered `line()` / `taperStroke`, `trail`, `smear`, `spring`) default to **OFF** globally, and `style` defaults to `'hand-drawn'` (`'clay'` or `'storybook'` on stylized scenes). Every control works globally across all scenes, character browsers, and location previews, and can be configured via Studio UI (`Style: Hand-Drawn | Claymation | Storybook`, `lighting`, `shadows`, `brush & motion`), URL (`?style=storybook&lighting=1&shadows=1&motion=1`), CLI (`node render.mjs ... --style=hand-drawn|clay|storybook --lighting --shadows --motion`, plus aliases `--clay`, `--storybook`, `--m2`/`--no-m2`, `--m3`/`--no-m3`), standalone embeds (`data-style`, `data-lighting`, `data-shadows`, `data-motion`), or per scene (`scene({ style: 'clay' | 'storybook', fx: { lighting: true, shadows: true, motion: false } })`). See `docs/design/0.3.0_UNIFIED_STYLING_AND_FX_PLAN.md`.
- **2D camera** for shake or roll on top: `camBegin(cx, cy, zoom, rot)` … `camEnd()`, with `shakeXY(t, amount)`.

## Drawing API (`engine/core.js`)

- `shape(pts, { fill, stroke, lw | lwPx, smooth, closed, alpha, dash })` fills or strokes a point list. Pass `smooth: true` for a Catmull-Rom curve and `stroke: null` for no outline. `lw` is in local units (it scales with the character); `lwPx` is in screen px.
- `taperStroke(pts, { w0, wMid, w1, lwPx, profile, fill, smooth, alpha })` paints a variable-width brush ribbon (pure vector path; SVG-export safe).
- `line(pts, o)`, `ellipse(cx, cy, rx, ry, o)`, `circle`, `rectPts`, `ellPts`, `starPts`, `linGrad`, `radGrad`, `mixCol`, `rgba`.
- `ik2(root, target, a, b, prefDir)` is two-bone IK for arms and legs. `polyAt` and `polySlice` walk along limbs.
- `withBoil(px, fn, seed)` sets the linework jitter (characters use about 0.7 px; sets use 0). Pass a stable `seed` (e.g. `'jester'`) to isolate a character's jitter from earlier draw calls.
- Timing & motion helpers:
  - `seg(t, a, b)` gives 0..1 progress through [a, b].
  - `kf(t, [[t0, v0], [t1, v1]…], ease)` interpolates keyframes; values may be numbers or arrays.
  - Easings: `ease`, `easeIn`, `easeOut`, `backOut` (overshoot), `elasticOut`.
  - `spring(t, t0, { freq, damp })` transitions 0 → 1 with damped spring overshoot; `kick(t, t0, decay)` is an impulse; `boing(t, t0, freq, decay)` is a damped wobble.
  - `trail(t, fn, { steps, dt, alpha })` paints sub-frame motion afterimages; `smear(ptsNow, ptsPrev, o)` paints a swept motion-blur hull.
  - `wob(t, freq, phase)` is a sine, and `pulse(t)` hits on the beat of `bpm`.
- **Callouts & lip sync:** `callout(text, ax, ay, age, { dx, dy, size, cps, hold, speaker, kind: 'talk' | 'shout' | 'think' | 'whisper' | 'robot' })` draws a speech bubble whose tail points at (ax, ay). Wrap `*words*` in asterisks to colour them. It returns `{ talking, visible, viseme, mouth }`; pass `said` or `said.talking` to `lipFlap(t, said, restMouth)` to sync mouth shapes directly to dialogue syllables (or recorded TTS envelopes in `voice.js`).
- **Effects:**
  - `sfx(txt, x, y, size, colour, age)` is a comic sound effect that pops in and fades out.
  - `flash(k)` is a full-frame flash, and `iris(cx, cy, r)` is an iris-out.
  - These all draw as overlays above everything, in screen space.

## Characters

A character is a function `name(x, y, s, o) → anchors`. `(x, y)` is the floor point between the feet and `s` is px per local unit. In a set, use `s = UNIT * P.k(Z)`. It returns screen-px anchors (`head`, `mouth`, `hatTip`, `handL`, …) that scenes use to attach props, callouts and irises. See `characters/jester_fester/README.md` for Fester's full pose and face options.

**Mood changes are animated, never snapped.** Go through a blink, squeeze or squash and land the new face on an emote pop. Hold expressions long enough to read (at least 0.3 s).

## Style rules

- **Look:** a clean cartoon. Characters use flat saturated fills and plum ink outlines. Sets use pastel fills and gentle gradients, with thinner outlines.
- **Motion:** everything moves. The camera always drifts, pushes or tilts. Characters bob, and their hat tips and bells swing. Use anticipation (a crouch) before big actions, squash on impacts and overshoot on poses (`backOut`, `boing`).
- **Readability:** one focal action per shot, with a clear silhouette. Keep the lead character large (about 55–75% of frame height in medium shots) and soften the background behind them.
- **Text:** one callout at a time, placed beside the head so the tail doesn't cross the face. Use few SFX, and only on hits.

## Checking your work

```bash
node render.mjs --scene=<id> --sheet=1,2.5,4,6 --cols=3 --out=out/check/a.jpg   # contact sheet
node render.mjs --scene=<id> --sheet=$(python3 -c "print(','.join(f'{10+i/24:.4f}' for i in range(6)))") --cols=6   # consecutive frames
node render.mjs --scene=<id> --clip=6:12                                          # preview MP4 of a range
node render.mjs --modelsheet=jester_fester                                        # a character's model sheet
node render.mjs --location=dces --character=jester_fester                         # every camera of a set, stand-in on the mark
```

Check the first and last frame of every shot, motion across consecutive frames around each hit, every cut, and whether the text is readable. Then build with `scripts/build_scene.sh <id>`.
