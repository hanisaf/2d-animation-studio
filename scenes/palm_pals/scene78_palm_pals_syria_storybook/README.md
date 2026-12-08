# Palm Pals Adventures in Syria (Storybook Edition)

> **226 seconds (12 s Storybook Studio Intro + 214 s Episode) · 1920 × 1192 (1920 × 1080 video + 112 px dedicated Arabic subtitle bar below) · 24 fps · Hybrid Storybook Mode**  
> Built with the `storybook-animation` skill as a hand-painted picture-book sibling edition of [Palm Pals Adventures in Syria](../scene78_palm_pals_syria/README.md) (leaving the original 3D set version untouched). See the full plot & timestamped screenplay in [SCRIPT.md](../scene78_palm_pals_syria/SCRIPT.md).

## What's Inside
- **7 hand-painted 16:9 dry-brush gouache & colored-pencil background plates** (`art/bg_*.jpg`) enhanced with pixel-locked living background motion, 2.5D corner foreground parallax, and beat-motivated camera acting:
  1. `bg_damascus_airport.jpg` — Sunlit Damascus International Airport arrivals hall with parked airliner, Mount Qasioun, baggage claim, ceremonial Syrian flags, drifting sky clouds, climbing distant airliner behind window mullions, blinking strobes, swaying palms, and warm pendant lamp halos.
  2. `bg_umayyad_courtyard.jpg` — Umayyad Mosque marble courtyard (*sahn*), golden Dome of the Treasury, Prayer Hall facade, minarets, drifting clouds, 9-dove wheeling flock, sweeping marble cloud shadows, and golden mosaic sparkles.
  3. `bg_umayyad_interior.jpg` — Warm chandelier-lit Umayyad Mosque Prayer Hall (*haram*) with terracotta Persian carpets, Shrine of Prophet Yahya, breathing clerestory sunbeams, and 3 flickering golden chandeliers.
  4. `bg_azm_courtyard.jpg` — Al-Azm Palace (1749) courtyard with striped *ablaq* arcades, living turquoise octagonal fountain (*bahra*) with water shimmer, ripples & bubbling spray arcs, swaying bitter-orange & cypress trees, drifting orange-blossom petals, and foreground overhanging orange branch parallax.
  5. `bg_azm_qaa.jpg` — Ornate Damascene *Qa'a* reception hall with animated indoor marble fountain (*fasqiya*) plumes & bowl cascades, crimson *diwan* cushions, flickering brass lanterns, stained-glass light motes, and hand-painted *ajami* cedar ceiling.
  6. `bg_souq_afternoon.jpg` — Afternoon Souq al-Hamidiyah covered bazaar with breathing starry pinhole sunbeams, breeze-swaying hanging silks, pulsing bazaar lanterns, spice sacks, and drifting clouds behind the Roman Temple of Jupiter columns.
  7. `bg_souq_evening.jpg` — Twilight Souq al-Hamidiyah glowing with flickering Ottoman lanterns & cobblestone light pools, pulsing crescent moon, twinkling Damascus stars & shooting star, swaying evening silks, fireflies, and pendulum-swinging foreground brass lanterns.
- **Painterly gouache-shaded articulated character rigs** (`Jenna` with modest Damascene headscarf inside the Umayyad Mosque, `Danny`, all 5 `Palm Pals`, and all 3 `Arabic Palm Pals`: `Layalina`, `Mashi`, and `Zaatar`) rendered with colored-pencil hatch tooth, directional sunlit wash, soft radial contact shadows, warm parchment serif speech bubbles, starburst SFX, sunlit dust motes, and unified cold-press watercolor paper grain.
- **Real storybook page-flip shot transitions** (`engine/transitions.js`, default `storybook` at `1.10 s`, also selectable in Studio UI or CLI as `page-curl`, `comic` with configurable `2×1`–`3×3` comic page grids, `dissolve`, `fade`, or `cut`): turns the opening title card and every shot like pages in a physical hardcover picture book with flexible 3D curved paper motion, center-spine gutter & cast shadows, clothbound burgundy/gold cover edges, progressive fanned page stacks, and soft paper-turn rustle SFX.

## Preview & Build

```bash
node render.mjs --scene=scene78_palm_pals_syria_storybook \
  --sheet=1.8,5.2,11.6,24.8,33.8,52.0,66.4,82.6,88.4,108.4,132.4,153.2,166.0 \
  --cols=4 --out=out/check/palm_pals_syria_storybook_sheet.jpg
scripts/build_scene.sh scene78_palm_pals_syria_storybook
# Or try alternate shot transitions from the CLI:
node render.mjs --scene=scene78_palm_pals_syria_storybook --transition=page-curl --build
node render.mjs --scene=scene78_palm_pals_syria_storybook --transition=comic --transition-grid=3x2 --build
```
