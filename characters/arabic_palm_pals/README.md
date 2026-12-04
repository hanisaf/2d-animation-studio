# Arabic Palm Pals

> A separate collection of squishy, palm-sized Arabic bean-filled plushies: **Layalina** (ليالينا), **Mashi** (ماشي), and **Zaatar** (زعتر).

## Who they are

Separate from the original [Palm Pals](../palm_pals/README.md) cast, this standalone studio character panel houses the Arabic Palm Pals collection so they can grow as a group, be browsed in their own panel, or appear alongside any cast in scenes and comics.

| Plush | `pal` key (aliases) | Theme & Personality | Look |
|---|---|---|---|
| **Layalina** | `'layalina'` (`'layalina_cake'`, `'square_cake'`, `'cake'`) | Arabic Bakery · *Sweet & Cozy* — warm, cheerful, and comforting like evening tea and fresh sponge cake | Pillowy 2×2 alternating golden-yellow and strawberry-pink square sponge cake plushie with airy crumb specks, wrapped in glossy dark-chocolate caramelized topping around the top, sides, and bottom, stubby brown arms and feet, bead eyes, rosy cheeks, and sweet embroidered smile |
| **Mashi** | `'mashi'` (`'mashi_bus'`, `'microbus'`, `'white_bus'`, `'bus'`) | Transit · *Always On the Move* — friendly, energetic neighborhood white microbus | Pillowy high-roof white microbus plushie with metallic luggage roof rack & spare tire, wide sky-blue windshield with teal sun-strip banner, side wing mirrors, chrome-slat grille, glowing headlights, front license plate, stubby black wheels, and white plushie arms |
| **Zaatar** | `'zaatar'` (`'zaatar_pie'`, `'zaatar_manoushe'`, `'manoushe'`, `'manakish'`, `'pie'`, `'flatbread'`) | Arabic Bakery · *Warm & Toasty* — cozy, savory morning-bakery companion fresh from the oven | Round golden-crusted zaatar pie (manoushe) plushie with toasted amber dough rim, warm olive-oil spread dappled with roasted sumac-brown spice patches, olive-green wild thyme streaks, toasted sesame seeds, stubby crust-colored arms and feet, bead eyes, rosy cheeks, and sweet stitched smile |

## Look & palette (`APP`)

| Character | Main Colours |
|---|---|
| Shared ink & face | Outline `#352333`, bead eyes `#1E1624`, blush `#F48996` (`#FF5C8D` on Layalina), crescent emote `#FFE27A` |
| Layalina | Golden sponge `#F2B53E` (`#FBD772` / `#D68C22`), pink sponge `#F482AA` (`#FFB8D0` / `#D45D88`), cream seam `#FFF4DF`, dark-chocolate wrap `#412015`, brown arms & feet `#4B2516` |
| Mashi | White body `#F4F4F0` (`#FFFFFF` / `#D9D8D2`), windshield `#AEE0FA`, teal banner `#36B38B`, roof rack `#AEB6C2`, grille `#D6DBE2`, headlights `#FFF099`, wheels `#352E3C` |
| Zaatar | Golden crust `#E69226` (`#F7C948` / `#B85D1A` / `#9C4716`), olive-oil spread `#DF9F4F` (`#F2C57C` / `#C07932`), sumac spice `#9A431B` (`#BA5D28` / `#7A3012`), thyme herbs `#627432` (`#819446` / `#475722`), sesame `#FFF3CC`, blush `#FF5C7D` |

## Proportions and scale

Each Arabic Palm Pal is roughly **8.5–9.2 local units wide** and **8.4–9.2 local units tall**, with its bean-weighted base resting at `y = 0`. `ARABIC_PALM_PALS_UNIT = 4.5` world units per local unit puts them at ~40 world units tall in 3D sets (matching [Palm Pals](../palm_pals/README.md) and [Clawd](../clawd/README.md)). Pass a larger `s` for close-up inserts.

## Poses

Registered in `arabic_palm_pals.js` (`CHARACTERS.arabic_palm_pals.poses`), 12 poses on the model sheet (`node render.mjs --modelsheet=arabic_palm_pals`):

- `all` · `Layalina` · `Mashi` · `Zaatar` · `party bounce`
- `Layalina · giggle` · `Layalina · night` · `Mashi · drive` · `Mashi · talk` · `Zaatar · fresh` · `Zaatar · cheer` · `Zaatar · talk`

## Rig API (`arabic_palm_pals.js`)

```js
// Draw any Arabic Palm Pal via arabicPalmPals() or its dedicated helper:
const A = arabicPalmPals(x, y, s, {
  pal: 'layalina',       // 'layalina' | 'mashi' | 'zaatar' | 'all' (grows as more Arabic Palm Pals are added)
  // body motion
  dy, jump, sq, rot, flip, sx, bounce, sway, alpha, noShadow, boil,
  // cute plushie limbs
  armL, armR,            // hand angles in rad (+armL lifts left hand up, -armR lifts right hand up)
  footL, footR,          // foot angles in rad
  noArms, noFeet,        // hide arms or feet
  // face
  eyes: 'open',          // 'open' | 'happy' | 'closed' | 'wink' | 'wide' | 'sparkle' | 'star' | 'sleepy'
  lookX, lookY, blink,   // lookX/Y in -1..1; blink: 0..1 or false
  brows: 'none',         // 'none' | 'up' | 'worried' | 'angry'
  mouth: 'smile',        // 'smile' | 'grin' | 'laugh' | 'open' | 'o' | 'O' | 'flat' | 'frown' | 'cat' (lipFlap works)
  blush: true,           // true | false | 0..1
  // extras
  emote, emoteK,         // 'crescent' | 'heart' | 'spark' | '!' | '?' | 'music' | 'zzz'
  sugar: 0,              // Layalina: floating powdered-sugar / bakery sparkles (0..1)
  jiggle: 0,             // Layalina / Zaatar: squishy baked jiggle (0..1)
  drive: 0,              // Mashi: glowing headlights & motion puff clouds (0..1)
  steam: 0,              // Zaatar: warm oven-fresh rising aroma wisps & herb sparkles (0..1)
  party: false,          // pal: 'all' celebratory group bounce
});
// A (screen px): { head, mouth, top, eyeL, eyeR, handL, handR, footL, footR, chest, center, bottom }

// Dedicated convenience wrappers:
layalinaCake(x, y, s, o);
mashiBus(x, y, s, o);
zaatarPie(x, y, s, o);
```

## Files

| File | What |
|---|---|
| `asset.js` | Manifest: title, logline, files, docs, reference art, plushie voice profile |
| `arabic_palm_pals.js` | Self-contained Arabic Palm Pals rig (Layalina, Mashi, Zaatar), shared kawaii face & limbs, crescent emote, and registered poses |
| `reference_layalina.jpg` | Inspiration photo for Layalina (golden square sponge cake with dark-chocolate top and toasted bottom crust) |
| `reference_mashi.jpg` | Inspiration photo for Mashi (white high-roof microbus with roof rack and teal windshield banner) |
| `reference_zaatar.jpg` | Hand-drawn character reference for Zaatar (round golden-crusted zaatar pie plushie with rosy cheeks and stubby arms & feet) |
