# Umayyad Mosque (Damascus, Syria)

> The Great Mosque of Damascus: gleaming marble courtyard (*sahn*), the gold-and-emerald mosaic Dome of the Treasury (*Qubbat al-Khazna*) on eight Corinthian columns, the Ablution Fountain pavilion, the Prayer Hall facade with the Dome of the Eagle (*Qubbat al-Nasr*) and Minaret of Jesus, the North Riwaq with the Minaret of the Bride (*Madhanat al-Arus*), plus an interior mode for the Prayer Hall (*haram*) with the Shrine of John the Baptist.

## Description

An iconic Syrian architectural set inspired by the three reference photographs in this folder (`reference_courtyard.jpg`, `reference_interior.jpg`, `reference_minaret.jpg`).

- **Courtyard (*sahn*, default):**
  - **Floor:** polished cream-and-blue Damascene marble paving with subtle sky and facade reflections.
  - **Right foreground:** the **Dome of the Treasury (*Qubbat al-Khazna*)**, an octagonal chamber resting on Corinthian columns, clad in gold-and-emerald Umayyad mosaics featuring the stylized Damascus palm tree, topped with a lead dome and crescent finial.
  - **Left midground:** the **Ablution Fountain pavilion (*Qubbat al-Nofara*)** with *ablaq* (alternating black basalt & white marble) arches, dark-wooden roof eaves, lead cupola, and shimmering water basin.
  - **South (ahead, `dir: 1`):** the grand **Prayer Hall facade** with two-tier arcades, dark cedar doors, pitched lead roofs, the gold-mosaic gabled transept, the **Dome of the Eagle (*Qubbat al-Nasr*)**, and the **Minaret of Jesus (*Madhanat Isa*)**.
  - **North (reverse, `dir: -1`):** the long two-story **North Riwaq** with white marble-clad piers and the **Minaret of the Bride (*Madhanat al-Arus*)** with its projecting dark-wooden eaves balcony.
  - **Sky:** bright Damascene sky with drifting clouds and wheeling white doves (`birds: 0` turns them off).
- **Prayer Hall Interior (*haram*, `interior: true`):**
  - Expansive red-and-gold patterned Persian prayer carpets, two-tiered Corinthian limestone colonnades, dark coffered cedar ceiling, warm glowing brass-and-crystal chandeliers, recessed gilded *mihrab*, and the marble-and-gold **Shrine of John the Baptist (Prophet Yahya)**.

## Using it

```js
const UM = LOCATIONS.umayyad_mosque;
// Courtyard (default):
UM.back(P, t, { splitZ });
// characters nearer than splitZ
UM.front(P, t, { splitZ });

// Prayer Hall interior:
UM.back(P, t, { splitZ, interior: true });
// characters nearer than splitZ
UM.front(P, t, { splitZ, interior: true });
```

| Option | What it does |
|---|---|
| `splitZ` / `toZ` | as in every set: `back` draws what's farther than `splitZ`, `front` what's nearer (down to `toZ`) |
| `interior` | `true` switches from the open-air courtyard to the Prayer Hall interior (default `false`) |
| `birds` | `0..1`, white doves in the courtyard sky (default `1`) |

## Layout (world units; a person is about 170 tall)

| Feature | Where |
|---|---|
| Courtyard marble floor | X ±960, Z −850..1550, ground Y 0 |
| Dome of the Treasury | centre (280, 540), radius 95 |
| Ablution Fountain | centre (−310, 960), radius 78 |
| South Prayer Hall facade | plane at Z 1550 |
| North Riwaq & Minaret of the Bride | plane at Z −850 |
| Interior Prayer Hall | X ±760, Z −400..1550, ceiling Y 520 |
| Interior Shrine of John the Baptist | centre (0, 680), width 190 |

## Spots

| Spot | (X, Y, Z) |
|---|---|
| Courtyard centre (`umayyadMosque.MARK`) | (0, 0, 420) |
| By the Dome of the Treasury | (120, 0, 460) |
| By the Ablution Fountain | (−190, 0, 860) |
| Prayer Hall entrance | (0, 0, 1220) |
| North Riwaq | (0, 0, −560) |
| Interior · before the Shrine | (0, 0, 360) |
| Interior · side aisle | (−450, 0, 540) |

## Cameras

`Wide · Courtyard & Treasury`, `Close · Dome of the Treasury`, `Reverse · Minaret of the Bride` (`dir: -1`), and `Wide · Prayer Hall entrance`.
