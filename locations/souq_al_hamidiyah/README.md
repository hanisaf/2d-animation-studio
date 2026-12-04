# Souq al-Hamidiyah (Damascus, Syria)

> The iconic 19th-century covered bazaar of Old Damascus: an arched corrugated-iron barrel vault with crisscrossed iron lattice trusses, bright side skylights, and starry pinhole sunbeams; two-story honey-limestone Damascene facades with carved multi-pane upper windows, dark wooden eaves cornice, wall-mounted Ottoman bracket lanterns, glowing Arabic-signed storefronts draped in Damascus brocade silks and carpets, spice stalls, Bakdash *booza* (pistachio ice cream), and the monumental Corinthian columns of the Roman Temple of Jupiter at the east end leading to the Umayyad Mosque.

Inspired by `reference_souq_arcade.jpg` in this folder.

## Using it

```js
const SH = LOCATIONS.souq_al_hamidiyah;
SH.back(P, t, { splitZ });
// characters nearer than splitZ
SH.front(P, t, { splitZ });

// Warm evening bazaar glow:
SH.back(P, t, { splitZ, sunbeams: 0, evening: 1 });
SH.front(P, t, { splitZ, sunbeams: 0, evening: 1 });
```

| Option | What it does |
|---|---|
| `splitZ` / `toZ` | as in every set: `back` draws what's farther than `splitZ`, `front` what's nearer (down to `toZ`) |
| `sunbeams` | `0..1`, volumetric sunlight shafts through the vaulted skylights and roof pinholes (default `1`) |
| `evening` | `0` or `1`, switches to deep twilight portals with warm glowing Ottoman lanterns and shopfronts (default `0`) |

## Variants

Registered in the studio's version chips (`LOCATIONS.souq_al_hamidiyah.variants`): `Afternoon Bazaar` (`sunbeams: 1, evening: 0`, default) and `Evening Glow` (`sunbeams: 0, evening: 1`).

## Layout (world units; a person is about 170 tall)

| Feature | Where |
|---|---|
| Bazaar stone-paved corridor | X ±370, Z −640..1560, ground Y 0 |
| Storefront walls | X ±370, height 380 |
| Arched corrugated-iron lattice vault | Y 380..590 |
| East portal (Temple of Jupiter) | plane at Z 1560 |
| West portal (Citadel entrance) | plane at Z −640 |

## Spots

| Spot | (X, Y, Z) |
|---|---|
| Bazaar centre (`souqAlHamidiyah.MARK`) | (0, 0, 360) |
| By the Spice Stalls | (−210, 0, 340) |
| Outside Bakdash Booza | (−180, 0, 500) |
| Textile & Carpet Row | (180, 0, 720) |
| Temple of Jupiter Exit | (0, 0, 1260) |
| West Citadel Entrance | (0, 0, −380) |

## Cameras

`Wide · Bazaar & Temple of Jupiter`, `Close · Spice Stalls & Bakdash`, `Reverse · West Entrance` (`dir: -1`), and `Wide · Toward Umayyad Plaza`.
