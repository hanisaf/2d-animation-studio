# The Clay Apple Checkup (Stop-Motion)

Pilot showcase for the **Hybrid 2.5D Diorama + Articulated Cutout Puppet** stop-motion pipeline ([`engine/stopmotion.js`](../../../engine/stopmotion.js)).

## Visual & Technical Highlights

- **Multi-Plane Miniature Diorama (`drawDiorama` + `persp.js`):**
  - `art/sets/wide_back.jpg` (`z = 740`): Handcrafted balsa-wood, polymer-clay, and wool-felt miniature clinic/workshop lit from an upper-left 3200K tabletop window.
  - `art/props/side_table.png` + `clay_apple.png` (`z = 445`): Mid-plane interactive props in the focal zone.
  - `art/props/felt_fern.png` + `felt_books.png` (`z = 225–292`): Close foreground framing props with cached `WeakMap` macro depth-of-field blur (`smBlurImage`).
- **Articulated Cutout Puppets (`definePuppet` / `drawPuppet`):**
  - **Doctor Sami (`art/puppets/sami_clay/`):** 20 extracted PNG parts (head, coat/stethoscope torso, pelvis, limbs, open/pointing hands, 5 replacement clay mouths, 3 eye blink states, 2 brow pairs) with clay thumbprint texture boil.
  - **Jenna (`art/puppets/jenna_felt/`):** 20 extracted PNG parts (curly side ponytail & butterfly-clip head, needle-felted floral tee + pleated tulle skirt, plum leggings, open/waving hands, 5 replacement mouths, 3 eye states, 2 brow pairs) with wool-felt fiber boil.
  - **`source-atop` Inter-Part Shadows:** Limbs and replacement mouths cast physical thickness shadows strictly onto underlying body parts—never floating onto distant walls.
- **Stop-Motion Craft Layer:** Stepped 12 fps ("on twos") timing inside a 24 fps timeline, deterministic per-bone finger-nudge jitter, 2-bone IK (`ik2`) prop pickup, stepped tungsten lamp flicker, and tabletop foley SFX (`shutter_click`, `clay_step`, `felt_rustle`, `wood_tap`, `prop_plop`).

## Shot Breakdown (15.0 s @ 24 fps / stepped 12 fps)

| Shot | Time | Setup & Action |
|---|---|---|
| 1 | `0.0 – 5.2s` | **Wide Miniature Establish:** Motion-control dolly into the sunlit balsa-wood diorama framed by blurred foreground fern & felt storybooks; Sami walks onto the wool rug and waves to Jenna. |
| 2 | `5.2 – 10.4s` | **Medium Tabletop Prop Pickup:** Jenna admires the thumbprint-textured clay apple; Sami reaches out with 2-bone IK (`ik2`) and lifts the clay apple off the miniature table (`PLOP!`). |
| 3 | `10.4 – 15.0s` | **85mm Macro Close-Up:** Creamy `7.5 px` bokeh background shelves and foreground framing; crisp replacement clay mouth lip-sync, stepped blinks, and a mechanical Bolex shutter iris-out. |

## Preview & Build Commands

```sh
# Re-extract puppet parts & pivot calibration sheets from raw chroma sheets
node scripts/extract_puppet.mjs --manifest=scenes/sami_shorts/scene80_stopmotion_puppet_show/art/raw/sami_manifest.json
node scripts/extract_puppet.mjs --manifest=scenes/sami_shorts/scene80_stopmotion_puppet_show/art/raw/jenna_manifest.json
node scripts/extract_puppet.mjs --manifest=scenes/sami_shorts/scene80_stopmotion_puppet_show/art/raw/props_manifest.json

# Render contact sheet & full MP4
node render.mjs --scene=scene80_stopmotion_puppet_show --sheet=1,3,4.6,5.8,8.3,9.8,11.0,12.8,14.3
node render.mjs --scene=scene80_stopmotion_puppet_show --build
```
