# Jenna

![Jenna reference](reference.jpeg)

> Alma's funny 9 year old cousin who likes gymnastics, drawing, creating stories and comics.

## Who she is

Jenna is Alma's cousin. She is a funny 9-year-old girl who likes gymnastics and drawing. She also likes creating stories and comics. She is very creative.

## Look

Based on the supplied reference, she wears a pale pink T-shirt with pastel flowers and two butterflies, a pleated knee-length pink tulle skirt over fitted plum pants/leggings, ribbed white socks, and pink slip-on sneakers with white rubber soles. She has warm light brown skin (`#DFB197`), large brown eyes, visible ears, and brown wavy hair (`#543722`) tied into a curly side ponytail over her right shoulder. Two small pink butterfly clips hold the front waves back.

## Proportions and scale

About 27 local units tall. `JENNA_UNIT = 5.0` makes her about 135 world units tall. `(x, y)` is the floor point between her feet; `s` is pixels per local unit.

## Poses

Registered in `jenna.js` (`CHARACTERS.jenna.poses`): rest · hi! · talk · giggle · surprised · wink · shy · sad · skip · brainstorming:comics · dance: bounce · dance: disco · dance: twirl · dance: star jump · dance: floss · super dance.

**brainstorming:comics** loops every eight seconds: Jenna pulls out a spiral sketch pad and draws comic panels with a pencil. A light bulb glows above her head, and two thought bubbles appear with illustrated ideas inside: **Super Cat!** (a masked cat with a cape) and **Moon Quest!** (a rocket and the Moon). Those ideas gradually appear on the pad, followed by “POW!” and “Next stop: the Moon!” The pose returns the usual screen-pixel anchors. Preview bounds include the bulb and idea bubbles.

## Rig API (`jenna.js`)

```js
const A = jenna(x, y, s, { /* pose + face options */ });
// A (screen px): head, mouth, top, eyeL, eyeR, chest, belly, handL, handR, footL, footR
```

Use `seated: true` with a hip drop (`dy`) and planted `footL` / `footR` targets to spread the skirt over her lap and keep the bent legs visible. Chair staging belongs to the scene.

Use `spin` (radians) to twirl her about her vertical axis (she shows her back while `cos(spin) < 0`) and `hairSwing` (`-1..1`) to swing her low side ponytail; `jennaDance(t, 'twirl')` drives both automatically.

## Files

| File | What |
|---|---|
| `asset.js` | manifest: title, logline, files, docs, reference art |
| `jenna.js` | the rig + registered poses |

## Fighting poses

The asset manifest loads [the shared fighting pose library](../fighting-poses.js) after this rig. In the studio, select a `fight:` pose to preview its looping animation. Existing scene poses remain available.

See [the fighting pose guide](../FIGHTING.md) for the move list, character-specific specials, timing, and the drawing API for either facing direction.

Use `outfit: 'winter'` for a fitted pink quilted jacket with long sleeves and purple pants. `zip: 0..1` positions its zipper pull. This outfit follows the same limb IK, leaning, jumping and vertical spins as her default clothes.

Use `headscarf: true` (or a custom CSS hex color string) for a modest draped Damascene-trimmed headscarf covering her hair and shoulders (e.g., when visiting mosques).
