# Al-Azm Palace (Damascus, Syria)

> Built in 1749 in the Old City of Damascus: signature *ablaq* (alternating white limestone, dark basalt & warm ochre) pointed-arch arcades, an octagonal marble-and-turquoise courtyard fountain (*bahra*), lush bitter-orange (*naranj*) and cypress gardens with a rectangular water channel, the *Salamlek* *iwan*, and a traditional Damascene *Qa'a* reception hall interior.

## Description

An iconic Syrian architectural set inspired by the two reference photographs in this folder (`reference_courtyard_wide.jpg`, `reference_courtyard_fountain.jpg`).

- **Courtyard (*Harem*, default):**
  - **Floor:** geometric Damascene patterned stone paving in cream limestone, warm ochre, and dark basalt bands.
  - **Foreground centerpiece:** the **Octagonal Fountain (*Bahra*)** clad in veined cream-and-rose marble panels with a bright turquoise-blue tiled interior, animated concentric ripples, and a sparkling central water jet.
  - **North (ahead, `dir: 1`):** the grand five-arch **pointed-arch *riwaq* arcade** in horizontal *ablaq* masonry with spandrel medallions, slender marble columns, carved wooden *mashrabiya* railings, and gently swaying brass lanterns; behind the roofline rise a tall cypress tree, lead dome, and historic square minaret.
  - **Side wings:** two-story *ablaq* left wing with dark wooden eaves and clerestory windows; right-hand raised garden bed with a rectangular blue water channel (*salsabil*), potted boxwood, fruiting bitter-orange (*naranj*) tree, and towering cypress.
  - **South (reverse, `dir: -1`):** the **Salamlek *iwan*** reception arch flanked by *ablaq* rooms, wooden shutters, and upper stained-glass *qamariya* windows.
  - **Sky:** clear Damascene blue sky with drifting clouds and wheeling white doves (`birds: 0` turns them off).
- **Reception Hall Interior (*Qa'a*, `interior: true`):**
  - Inlaid geometric marble floor, central octagonal indoor fountain (*fasqiya*), raised *tazar* platform with crimson-and-gold brocade *diwan* cushions, painted *ajami* cedarwood wall panels and coffered ceiling, and warm glowing brass lanterns.

## Using it

```js
const AP = LOCATIONS.al_azm_palace;
// Courtyard (default):
AP.back(P, t, { splitZ });
// characters nearer than splitZ
AP.front(P, t, { splitZ });

// Damascene Qa'a interior:
AP.back(P, t, { splitZ, interior: true });
// characters nearer than splitZ
AP.front(P, t, { splitZ, interior: true });
```

| Option | What it does |
|---|---|
| `splitZ` / `toZ` | as in every set: `back` draws what's farther than `splitZ`, `front` what's nearer (down to `toZ`) |
| `interior` | `true` switches from the open-air courtyard to the *Qa'a* reception hall interior (default `false`) |
| `birds` | `0..1`, white doves in the courtyard sky (default `0.7`) |

## Layout (world units; a person is about 170 tall)

| Feature | Where |
|---|---|
| Courtyard paved floor | X ±820, Z −760..1320, ground Y 0 |
| Octagonal Fountain (*Bahra*) | centre (−110, 360), radius 132 |
| Right-hand garden & water channel | X 360..790, Z 120..920 |
| North *ablaq* arcade facade | plane at Z 1320 |
| South *Salamlek iwan* facade | plane at Z −760 |
| Interior *Qa'a* hall | X ±640, Z −360..1240, ceiling Y 440 |
| Interior *Fasqiya* fountain | centre (0, 480), radius 78 |

## Spots

| Spot | (X, Y, Z) |
|---|---|
| Courtyard · by the Fountain (`alAzmPalace.MARK`) | (80, 0, 360) |
| Courtyard · centre | (0, 0, 620) |
| By the Bitter-Orange Tree | (260, 0, 720) |
| Main Arcade steps | (0, 0, 1080) |
| Salamlek Iwan | (0, 0, −480) |
| Interior Qa'a · by the Fasqiya | (0, 0, 280) |
| Interior Qa'a · Diwan | (0, 0, 920) |

## Variants

Registered in the studio's version chips (`LOCATIONS.al_azm_palace.variants`): `Courtyard` (`interior: false`, default) and `Qa'a Interior` (`interior: true`).

## Cameras

`Wide · Courtyard & Arcade`, `Close · Octagonal Fountain`, `Reverse · Salamlek Iwan` (`dir: -1`), `Wide · Arcade Gallery`, and `Qa'a · Reception Hall`.
