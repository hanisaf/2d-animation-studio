# Palm Pals: The Adventure (Claymation Edition)

> **180 seconds (3:00) · 1920 × 1080 · 24 fps · Hybrid 2.5D Stop-Motion Claymation Mode**  
> Built with the `claymation-animation` skill as a tactile miniature plasticine sibling edition of [Palm Pals: The Adventure](../scene77_palm_pals_adventure/README.md) (leaving the classic and storybook editions untouched).

## What's Inside
- **6 macro-photographed plasticine miniature diorama plates** (`art/bg_*.jpg`) with per-plate `PLATE_META` softbox lighting, depth-of-field zones, practical miniature tungsten lamp halos, and `withPlateOccluders()` depth masking:
  1. `bg_bedroom_day.jpg` & `bg_bedroom_night.jpg` — Pixel-matched daytime/nighttime twin plates of Eve Earth's miniature plasticine bedroom for a seamless sunrise cross-fade in Shot 2, glowing night stars & bedside lamp, and the cobalt-blue portal opening in Shot 7.
  2. `bg_kitchen.jpg` — Tactile miniature pancake kitchen with practical pendant lamp glow, steaming clay skillet, flipping pancakes, and wooden breakfast table staging.
  3. `bg_entryway.jpg` — Cozy striped-wallpaper foyer with arched wooden door, glowing brass lantern, sunlit sidelight, and rival showdown staging.
  4. `bg_adventure_world.jpg` — Vibrant miniature plasticine Adventure World meadow with drifting DoF-blurred 3D clay clouds, gnarled clay oak canopy, swirling blue/golden clay portals, and a chunky sculpted plasticine bear chase.
  5. `bg_sunny_lawn.jpg` — Sunlit backyard plasticine grass clearing with sculpted garden hedge (for the two Dads to peek over) and soft bokeh cottage corner.
- **Fluid 24 fps clay-shaded Palm Pals rigs (`clayify()`)** for `Eve Earth`, `Zelie Pink Lemonade`, `Eve's Dad`, and `Zelie's Papa` — complete with body-locked thumbprint relief, sculpted clay crevices, directional softbox rim/shadow grounding, live syllable lip-sync, and automatic eye blinking.
- **Sculpted clay hero props & tactile UI:** `clayObject()` brown plaid explorer hat, golden key, sizzling skillet & floppy/bitten pancakes, wooden spatula, swirling plasticine portals, chunky clay bear, rainbow clay heart, beveled plasticine speech/thought plaques, and sculpted clay SFX medallions.

## Preview & Build

```bash
# Open in Studio
open "studio.html?scene=scene77_palm_pals_adventure_clay&play=true"

# Contact sheet across all 12 shots
node render.mjs --scene=scene77_palm_pals_adventure_clay \
  --sheet=2.5,8.0,22.0,37.0,54.0,69.0,87.5,95.5,112.0,127.0,133.8,148.5,158.5,171.5,178.5 \
  --cols=3 --w=640 --out=out/check/scene77_clay_sheet.jpg

# Build full 1080p 24fps MP4
node render.mjs --scene=scene77_palm_pals_adventure_clay --build
```
