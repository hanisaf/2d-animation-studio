# Palm Pals Adventures in Syria (Claymation Pilot)

> A 2-shot Hybrid 2.5D Claymation pilot restyling Shots 1 and 2 (`0–33.5 s`) of *Palm Pals Adventures in Syria*: macro-photographed plasticine miniature diorama sets of Damascus International Airport paired with fluid 24 fps procedural JavaScript character rigs shaded as tactile sculpted clay figurines, recorded Gemini TTS character voices, and physically integrated animated JavaScript clay props.

- **Length:** 33.5 s · **FPS:** 24 · **BPM:** 108 · **Default Style:** `clay: true` (live-toggleable in Studio via **clay style**)
- **Cast:** Jenna, Danny, Palm Pals (Eve Earth, Zelie Pink Lemonade, Kringle Cookie, Crumble Cookie, Bertie Red Bus), Arabic Palm Pals (Layalina, Mashi, Zaatar)
- **Clay Diorama Plates (`art/`):**
  - `art/bg_damascus_airport_wide.jpg` — Wide Arrivals Hall miniature plasticine diorama (Shot 1)
  - `art/bg_damascus_airport_welcome.jpg` — Closer Arrivals Welcome Zone & *ablaq* archway clay diorama (Shot 2)
- **Design Document:** [`docs/0.3.0_CLAYMATION_STYLE_PLAN.md`](../../../docs/0.3.0_CLAYMATION_STYLE_PLAN.md)

## Shot List

| # | Time | Clay Diorama Plate | Action, Clay Props & Living Environment |
|---|---|---|---|
| 1 | 0–12.5 s | `bg_damascus_airport_wide.jpg` | Sculpted clay title plaque & location banner; Jenna (rolling her clay pink suitcase), Danny, and the five Palm Pals arrive across the 8-point Damascene clay star floor. Outside the arched glass, far-DoF clay cloud puffs drift, a miniature clay airliner climbs with puffing clay contrail beads, and a clay airport luggage tug pulls baggage carts behind the clay Syrian flag pedestals and mullions. |
| 2 | 12.5–33.5 s | `bg_damascus_airport_welcome.jpg` | Closer camera at the sculpted *ablaq* welcome arch; Layalina, Mashi, and Zaatar pop out with a sculpted clay *"Ahlan wa Sahlan!"* welcome plaque; tabletop camera thumps on `"SURPRISE!"`, `"BEEP-BEEP!"`, and `"TOOT-TOOT!"` as Bertie and Mashi trade excited bus greetings. |

## Preview & Build Commands

```bash
# Multi-beat verification contact sheet
node render.mjs --scene=scene78_palm_pals_syria_clay \
  --sheet=1.4,5.2,9.2,13.6,18.2,22.5,26.2,30.5 \
  --cols=4 --out=out/check/scene78_palm_pals_syria_clay_sheet.jpg

# Compare Clay ON vs Clay OFF on the exact same frames
node render.mjs --scene=scene78_palm_pals_syria_clay --no-clay \
  --sheet=5.2,18.2 --cols=2 --out=out/check/scene78_clay_off_compare.jpg

# Full 1080p 24fps MP4 build with character TTS voices & Arabic subtitle footer
node render.mjs --scene=scene78_palm_pals_syria_clay --build
```
