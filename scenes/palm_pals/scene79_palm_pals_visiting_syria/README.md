# Palm Pals Visiting Syria (Storybook Edition)

> **46 seconds · 1920 × 1080 · 24 fps · Hybrid Storybook Mode · Series: Palm Pals**  
> Opening chapter of the hand-drawn comic *Palm Pals Visiting Syria*: Eve Earth, Bertie Red Bus, Zelie Pink Lemonade, Kringle Cookie, and Crumble Cookie arrive at Damascus International Airport, step outside into the Syrian sunshine, and set off for Great-Grandpa and Great-Grandma's house after a hilarious hotel mix-up.

## Cast
- **Eve Earth** (`palm_pals` · `'eve'`): Wearing her travel backpack, bursting with excitement to see the "hotel".
- **Bertie Red Bus** (`palm_pals` · `'bertie'`): Trying to keep everyone together—and delivering the dramatic reminder that they're staying with family!
- **Zelie Pink Lemonade** (`palm_pals` · `'zelie'`): Strolling along happily behind the group.
- **Kringle Cookie** (`palm_pals` · `'kringle'`): Pushing a tall wheeled luggage cart stacked with colorful suitcases.
- **Crumble Cookie** (`palm_pals` · `'crumble'`): Waddling along carrying two travel bags, one in each hand.

## Painted Storybook Plates (`art/`)
1. `bg_damascus_airport.jpg` — Sunlit Damascus International Airport arrivals hall (reused from the existing Damascus Airport storybook plate).
2. `bg_airport_exit.jpg` — Exterior sunlit promenade right outside Damascus International Airport's arched glass exit doors, framed by date palms, a Syrian flag, and Mount Qasioun.
3. `bg_damascus_lane.jpg` — Sunlit Old Damascus cobblestone lane lined with striped *ablaq* stone walls, jasmine vines, and bitter-orange trees leading toward Great-Grandpa and Great-Grandma's family doorway.

## Shot List (46 s)

| # | Time | Location | Action & Dialogue |
|---|---|---|---|
| 1 | `0–9.0 s` | Damascus Airport Arrivals Hall | Title card fades; Eve Earth (with backpack) bounces up thrilled (*"We're here!"* → *"At Syria!"*) as Bertie, Zelie, Kringle (pushing luggage cart), and Crumble (carrying two bags) gather from baggage claim. |
| 2 | `9.0–17.0 s` | Exiting Damascus Airport | All five Palm Pals exit onto the sunlit promenade; Eve Earth rockets ahead with happy `^ ^` eyes (*"I wanna see the hotel!!"*). |
| 3 | `17.0–24.5 s` | Airport Promenade (Tracking) | Bertie calls frantically (*"Eve Earth, wait!"*) while Crumble, Zelie, and Kringle trail behind; Eve zooms faster (*"No! I'm too excited!"*). |
| 4 | `24.5–30.0 s` | Airport Promenade (Close-Up) | Bertie squeezes his eyes shut (`> <`) and shouts (*"THERE'S NO HOTELS IN SYRIA!!"*); Eve skids to a stunned stop (`SKID!`). |
| 5 | `30.0–40.0 s` | Airport Promenade (Two-Shot) | Kringle unloads and returns the cart while Eve asks (*"Then where are we going?"*); Bertie smiles (*"We're going to stay at family."* → *"At Great-Grandpa and Great-Grandma!"*); Eve grins bashfully (*"Oh... yeah."*). |
| 6 | `40.0–46.0 s` | Old Damascus Lane | Kringle asks everyone to carry a suitcase in each hand except Zelie, the youngest. Four pals carry two cases each as Zelie jumps and cheers *“Yay!”* (*"To Be Continued..."*). |

## Preview & Build

```bash
node render.mjs --scene=scene79_palm_pals_visiting_syria \
  --sheet=1.4,4.0,6.6,12.8,18.8,22.2,26.2,31.2,34.0,36.6,38.8,43.0 \
  --cols=4 --out=out/check/scene79_sheet.jpg
node render.mjs --scene=scene79_palm_pals_visiting_syria --build
```
