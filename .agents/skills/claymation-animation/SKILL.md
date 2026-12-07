---
name: claymation-animation
description: Create or restyle 2D animations in Safadi Animation Studio using a Hybrid 2.5D Stop-Motion Claymation aesthetic (pregenerated macro-photographed plasticine miniature diorama plates paired with fluid 24fps procedural Canvas 2D character rigs shaded via clayify()/withClayStyle(), plus subtle plate-locked studio lighting effects and physically integrated animated JavaScript clay props). Use whenever the user asks to create a claymation or plasticine stop-motion style animation, restyle an existing scene into claymation, or build tactile clay sets and props; not for static comics (use create-comic), hand-painted picture books (use storybook-animation), or arcade games (use build-arcade-game).
---

# Claymation Animation (Miniature Plasticine Dioramas + Fluid 2.5D Clay Rigs)

Create tactile stop-motion miniature clay animations in Safadi Animation Studio while preserving **fluid 24fps JavaScript character acting, live syllable lip-sync, automatic eye blinking, zero 3D mesh reconstruction, and fast parallel MP4 rendering**.

All repository paths below are relative to the project root.

---

## 1. Core Architecture & Non-Negotiable Rules

1. **Never overwrite an existing scene** when restyling into claymation unless explicitly asked; scaffold a dedicated sibling scene folder (`scenes/<series>/<scene_id>_clay/`) and register it in `scenes/<series>/series.js`.
2. **Pregenerated Clay Diorama Plates (`art/bg_*.jpg`)**:
   - 16:9 widescreen macro-photographed plasticine & polymer-clay miniature tabletop sets (soft rounded chamfered edges, subtle thumbprint whorls, wooden sculpting-tool seams, rich ambient occlusion in crevices, practical softbox key lighting, tack-sharp midground acting stage, and shallow macro depth-of-field bokeh on far backgrounds).
   - **Empty stage**: NO people/characters, NO animals/plushies, NO text, NO speech bubbles, NO watermarks.
3. **Fluid 24fps Procedural JS Characters (`clayify()` in `engine/core.js`)**:
   - Keep characters as 100% existing procedural JS rigs (`sami`, `jenna`, `danny`, `palmPals`, `arabicPalmPals`, `jester`, etc.)—never rebuild rigs in 3D/WebGL.
   - Declare `clay: true` in `asset({...})` and `scene({ clay: true, ... })` so clay rendering is active out of the box and live-toggleable in Studio via the **`clay style`** checkbox (`--no-clay` / `?clay=0`).

---

## 2. Generate & Visually Calibrate Clay Diorama Plates (`PLATE_META`)

1. Generate `art/bg_*.jpg` plates at `16:9` (and optimize to `~2240×1260` JPEG quality ~84 so files stay ~500–700 KB in Git). Declare `art: { key: 'art/bg_*.jpg' }` in `asset.js` so standalone JavaScript exports automatically inline the plates as data URLs.
2. **Visually inspect every generated `bg_*.jpg` before writing coordinates** and record a `PLATE_META[key]` entry:
   - `light`: `{ dir: [lx, ly], rim, shade, bounce, shadowColor, shadowSkew, shadowScaleY, shadowBlur }` (`dir` points *toward* the key light source in screen space, e.g. `[0.58, -0.81]` for an upper-right skylight; `shadowSkew > 0` throws shadows left and `< 0` throws right; **sign of `shadowScaleY` sets depth direction**: positive `+` projects shadows *backward* away from camera for front-lit plates, negative `-` projects shadows *forward* toward camera for backlit windows/outdoor skies—always match the baked shadows in the plate!).
   - `dofZones`: `{ far: 2.1, tarmac: 1.35, mid: 0, near: 3.3 }` (optical macro blur in px by depth plane).
   - `lamps`: normalized `[u, v, radius, seed, strength, floorU, floorV]` for practical tungsten lamps.
   - `occluders`: normalized `[u, v]` polygons for pillars, flags/pedestals, window mullions, or counters that animated JS background props must pass *behind*.

---

## 3. Render Fluid JS Characters as Tactile 2.5D Clay Models

Wrap each character draw call in `withLight(meta.light, () => clayify(() => rig(x, y, s, rigOpts), opts))`:

```js
function drawClayActor(id, x, y, s, opts = {}, lightCfg) {
  const useClay = fxEnabled('clay');
  const rigOpts = { ...opts, noShadow: useClay || !!opts.noShadow };
  return withLight(lightCfg, () => clayify(() => CHARACTERS[id].draw(x, y, s, rigOpts), {
    x, y, s,
    jump: opts.jump ?? 0,
    flip: !!opts.flip,
    shadow: opts.noShadow ? false : 'floor',
    contactRx: s * 3.1,
    contactRy: s * 0.68,
    contactAlpha: 0.52,
    reflect: 0.06,
  }));
}
```

What `clayify()` + `withClayStyle()` in `engine/core.js` do automatically:
- Upgrades flat `#HEX` fills on every body part into world-aligned 3-stop clay bulge gradients (`flip`- and `rotate`-aware).
- Replaces harsh dark cartoon ink outlines with **"Sculpted Clay Crevice"** seams + subtle `2–5px` part-separation shadows so monochrome overlapping limbs (e.g., white suit arm over white coat) stay crisp without 2D ink borders.
- Shades stroked limbs/posts as 3D rolled-clay cylinders and indents thin facial lines like sculpting-tool grooves.
- Applies macro silhouette wraparound AO, soft waxy plasticine specular sheen, underside floor bounce tint, **body-locked** seamless `256×256` thumbprint/dimple relief (anchored to `(x, y - jump*s, s, flip)` so texture never swims during movement), and dual contact-crease AO + softbox `castShadow()`.

---

## 4. Living Clay Environments & The 5-Rule Physical Integration Contract

Run all location-specific effects inside `drawClayBackdrop()`'s `X.translate(W / 2 + panX, H / 2 + panY)` transform using normalized `0..1` plate coordinates (`-dw / 2 + u * dw`, `-dh / 2 + v * dh`):

### Tier A — Easy Subtle Plate-Space Studio FX
- Breathing practical tungsten lamp halos (`globalCompositeOperation = 'screen'`) + warm breathing floor reflection pools.
- Diagonal skylight softbox light shafts + slowly drifting warm studio dust motes.
- **Heavy-clay strip-warping (`warpImgWaveH`)**: keep amplitude low (`amp: 2.0–3.0 px`, `speed: 1.4–1.6`) on organic clay palm fronds/foliage so thick clay feels heavy and malleable; never strip-warp rigid masonry, flags, or sharp edges.

### Tier B — Complex Animated JS Clay Objects (`clayObject()`)
Every animated JS background object (vehicles, clouds, climbing planes, carousel bags, fountains, birds, doors) MUST obey all 5 rules to look real against the 3D clay backdrop:
1. **Stop-Motion Material Translation**: Build from chunky rounded geometry (`smooth: 0.25–0.40`) rendered through `clayObject()` (e.g., plump 3D cream-white plasticine spheres for clouds/contrails/smoke—never translucent digital airbrush gradients).
2. **Perspective & Depth Scale**: Match movement scale and speed to the plate's horizon/floor tilt (or calibrate `persp(meta.perspCam)`).
3. **Optical Depth-of-Field Matching**: Wrap far exterior objects in `layer(..., { blur: meta.dofZones.far })` and extreme-corner 2.5D foreground parallax props (`1.48×` pan) in `layer(..., { blur: meta.dofZones.near })`.
4. **3D Architectural Occlusion**: Wrap moving background objects in `withPlateOccluders(dw, dh, meta.occluders, () => ...)` (`evenodd` inverse polygon clip) so vehicles/planes/critters pass cleanly **behind** pillars, flag pedestals, and window mullions in the JPEG plate (or layer chroma-extracted `art/props/*.png` cutouts in front).
5. **Surface-Aware Shadows**: Pass `shadow: 'floor' | 'table' | 'wall'` + `light: meta.light` to `clayObject()` so every JS prop casts matching AO contact and directional shadows.

---

## 5. Tactile Clay UI, Visual QA & MP4 Build

1. Use **beveled plasticine speech plaques** (`drawClayPlaque` / `drawClayBubble`) with top-left satin highlight rims, sculpted conical clay pointer tails, rolled-clay corner rivets, and debossed `Fredoka` typography—never harsh flat white vector bubbles.
2. Render a multi-beat contact sheet + consecutive-frame motion strip first:
   ```sh
   node render.mjs --scene=<scene_id>_clay \
     --sheet=1.6,4.8,8.6,13.4,18.2,22.2,25.4,29.2 \
     --cols=2 --w=960 --out=out/check/<scene_id>_clay_sheet.jpg
   ```
3. Visually verify zero overlap between starburst SFX medallions, speech plaques, character faces, and foreground corner parallax; confirm clean `withPlateOccluders` masking, planted dual floor shadows, and that every character's cast shadow angle (`shadowSkew` left/right and `shadowScaleY` forward/backward sign) runs parallel to the plate's baked shadows.
4. Build the full 1080p 24fps MP4:
   ```sh
   node render.mjs --scene=<scene_id>_clay --build
   ```

---

## 6. Reference Files

- `docs/design/0.3.0_CLAYMATION_STYLE_PLAN.md`: Full Hybrid 2.5D Claymation technical architecture & design specification.
- `engine/core.js`: `withClayStyle()`, `clayify()`, `clayObject()`, `withPlateOccluders()`, `fxEnabled('clay')`.
- `scenes/sami_shorts/scene78_palm_pals_syria_clay/scene.js`: **Canonical Hybrid 2.5D Claymation Pilot** (2 clay diorama plates, 10 fluid clay-shaded JS characters, occluded tarmac clay luggage tug, climbing clay airliner with clay contrail beads, rolling carousel bag, near-DoF clay palm parallax, and beveled clay speech plaques).
