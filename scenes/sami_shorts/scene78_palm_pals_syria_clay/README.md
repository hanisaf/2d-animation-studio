# Palm Pals Adventures in Syria (Claymation Edition)

> Full 10-shot Hybrid 2.5D Claymation edition (`214 s` / `3:34`) of *Palm Pals Adventures in Syria*: nine macro-photographed plasticine miniature diorama sets across Damascus paired with fluid 24 fps procedural JavaScript character rigs shaded as tactile sculpted clay figurines (`clayify()`), full recorded Gemini TTS character voices, Arabic subtitle footer, and physically integrated animated JavaScript clay props.

- **Length:** 214 s (3:34) · **FPS:** 24 · **BPM:** 108 · **Default Style:** `clay: true` (live-toggleable in Studio via **clay style**)
- **Cast:** Jenna (with modest Damascene headscarf at the Umayyad Mosque), Danny, Palm Pals (Eve Earth, Zelie Pink Lemonade, Kringle Cookie, Crumble Cookie, Bertie Red Bus), Arabic Palm Pals (Layalina, Mashi, Zaatar)
- **Clay Diorama Plates (`art/`):**
  - `art/bg_damascus_airport_wide.jpg` — Wide Arrivals Hall miniature plasticine diorama (Shot 1)
  - `art/bg_damascus_airport_welcome.jpg` — Closer Arrivals Welcome Zone & *ablaq* archway clay diorama (Shot 2)
  - `art/bg_umayyad_courtyard.jpg` — Great Umayyad Mosque sunlit marble courtyard & Dome of the Treasury clay diorama (Shot 3)
  - `art/bg_umayyad_interior.jpg` — Umayyad Mosque Prayer Hall & Shrine of Prophet Yahya clay diorama (Shot 4)
  - `art/bg_azm_courtyard.jpg` — Al-Azm Palace striped *ablaq* courtyard, *bahra* fountain & bitter-orange garden clay diorama (Shot 5)
  - `art/bg_azm_qaa.jpg` — Al-Azm Palace *Qa'a* Reception Hall, *ajami* ceiling & indoor *fasqiya* fountain clay diorama (Shot 6)
  - `art/bg_souq_afternoon.jpg` — Souq al-Hamidiyah afternoon vaulted roof, silks, spices & Roman Temple of Jupiter clay diorama (Shot 7)
  - `art/bg_bakdash_booza.jpg` — Historic Bakdash *booza* ice-cream parlor alcove inside Souq al-Hamidiyah clay diorama (Shot 8)
  - `art/bg_souq_evening.jpg` — Souq al-Hamidiyah evening Ottoman lanterns & moonlit Roman columns clay diorama (Shots 9–10)
- **Design Document:** [`docs/design/0.3.0_CLAYMATION_STYLE_PLAN.md`](../../../docs/design/0.3.0_CLAYMATION_STYLE_PLAN.md)

## Shot List

| # | Time | Clay Diorama Plate | Action, Clay Props & Living Environment |
|---|---|---|---|
| 1 | 0–12.5 s | `bg_damascus_airport_wide.jpg` | Sculpted clay title plaque & location banner; Jenna (rolling her clay pink suitcase), Danny, and the five Palm Pals arrive across the 8-point Damascene clay star floor. Far-DoF clay clouds, climbing clay airliner with contrail beads, occluded tarmac clay luggage tug, rolling carousel bag, and heavy-clay palm sway. |
| 2 | 12.5–33.5 s | `bg_damascus_airport_welcome.jpg` | Closer camera at the sculpted *ablaq* welcome arch; Layalina, Mashi, and Zaatar pop out with a sculpted clay *"Ahlan wa Sahlan!"* welcome plaque; tabletop camera thumps on `"SURPRISE!"`, `"BEEP-BEEP!"`, and `"TOOT-TOOT!"`. |
| 3 | 33.5–59.5 s | `bg_umayyad_courtyard.jpg` | Jenna wears her modest headscarf and holds a sculpted clay sketchbook; Danny slides across the shining clay marble plaza (full floor reflections on all 10 characters); sculpted 3D plasticine doves & far-DoF clay clouds wheel behind the minarets and Dome of the Treasury; golden mosaic relief glints. |
| 4 | 59.5–80.0 s | `bg_umayyad_interior.jpg` | Serene Prayer Hall with glowing brass chandelier halos, twinkling crystal drops, breathing diagonal clerestory sunbeams, emerald shimmer across Prophet Yahya's shrine dome, and warm carpet reflection pools. |
| 5 | 80.0–108.0 s | `bg_azm_courtyard.jpg` | Danny holds up a sculpted clay Minecraft block beside the striped *ablaq* arches; living glossy-clay turquoise *bahra* fountain with hopping clay water droplets; fluttering plasticine orange-blossom petals; near-DoF clay bitter-orange branch parallax; clay bitter orange plops onto Mashi's roof rack (`"PLOP!"`). |
| 6 | 108.0–128.5 s | `bg_azm_qaa.jpg` | Hand-painted *ajami* ceiling, breathing stained-glass *qamariya* jewel sparkles, 7 flickering filigree brass lanterns, living tiered indoor *fasqiya* marble clay fountain, and Jenna sketching in her clay sketchbook. |
| 7 | 128.5–161.5 s | `bg_souq_afternoon.jpg` | Twinkling starry vaulted-roof pinholes & drifting golden sunbeams, far-DoF clay clouds occluded behind the ancient Roman Temple of Jupiter columns, heavy-clay sway on hanging Damascus silks, glowing bazaar lanterns, and near-DoF clay silk corner parallax. |
| 8 | 161.5–184.5 s | `bg_bakdash_booza.jpg` | Dedicated Bakdash *booza* parlor alcove with hammered-steel pounding tub, wooden mallets, and Aleppo pistachio bowls; `"THUMP! THUMP!"` camera thumps; Jenna, Danny (huge stretchy pull!), Zelie, and Eve enjoy sculpted clay pistachio *booza* cones. |
| 9 | 184.5–208.0 s | `bg_souq_evening.jpg` | Glowing crescent moon, twinkling night stars & shooting star occluded behind the Roman columns; 6 flickering Ottoman brass wall lanterns + cobblestone pools; drifting golden fireflies; near-DoF pendulum-swaying foreground clay brass lanterns; Jenna shows her finished 10-character clay comic sketchbook while Mashi sports his souvenir orange. |
| 10 | 208.0–214.0 s | `bg_souq_evening.jpg` | Celebratory group wave beneath the glowing lanterns, sculpted clay *"شكراً دمشق! · The End!"* closing plaque, and warm iris-out. |

## Preview & Build Commands

```bash
# Multi-beat verification contact sheet across all 10 shots
node render.mjs --scene=scene78_palm_pals_syria_clay \
  --sheet=5.2,18.2,45.5,66.0,102.6,115.0,147.0,168.5,193.5,210.5 \
  --cols=5 --out=out/check/scene78_palm_pals_syria_clay_full_sheet.jpg

# Compare Clay ON vs Clay OFF on the exact same frames
node render.mjs --scene=scene78_palm_pals_syria_clay --no-clay \
  --sheet=45.5,102.6,168.5,193.5 --cols=2 --out=out/check/scene78_clay_off_compare.jpg

# Full 1080p 24fps MP4 build with character TTS voices & Arabic subtitle footer
node render.mjs --scene=scene78_palm_pals_syria_clay --build
```
