# Safadi Animation Studio Intro (`studio_intro`)

> Classic Golden-Age Cartoon Crest opening: **"Safadi Animation Studio proudly presents"**, backed by rotating art-deco sunbeams, a laurel-flanked brass-and-velvet medallion, an unfurling golden ribbon banner, sparkle pops, an optional title & subtitle card, optical cross-dissolve, and a distinct procedural Oriental *Takht* tune in **Maqam Hijaz** (Oud, Qanun, Ney/Strings, Darbuka & Riq).

## Ways to Use It

### 1. Standalone Bumper (Movie Composer or Direct Export)
- Open **`studio_intro`** directly in Studio to preview, scrub, or export as MP4 / standalone JS.
- Add **`studio_intro`** as the first clip in the **Movie Composer** to open a multi-scene compilation.

### 2. Prepend to Any Scene in Code (1 Line)
Add `intro` to any scene's `scene({...})` call (or its `asset.js`):

```js
// Standard studio crest (8.0 s): "Safadi Animation Studio proudly presents"
scene({
  intro: true,
  duration: 20,
  shots: [[0, opening], [8.5, payoff]],
});

// Crest + automatic episode title card (12.0 s, uses scene title; subtitle is optional, optical cross-dissolve into shot 0)
scene({
  intro: { showTitle: true },
  duration: 20,
  shots: [[0, opening], [8.5, payoff]],
});

// Custom title, optional subtitle, and tune ('oriental' | 'fanfare' | 'musicbox' | 'playful' | 'none')
scene({
  intro: {
    showTitle: true,
    title: 'Palm Pals Adventures in Syria',
    subtitle: 'By Jenna Safadi. Starring Jenna & Danny Safadi',
    tune: 'oriental',
    dur: 12,
    transition: 'dissolve',
  },
  duration: 20,
  shots: [[0, opening], [8.5, payoff]],
});
```

All existing shot timestamps, `t` references, music, and dialogue stay untouched—`engine/intro.js` shifts the timeline and blends the procedural fanfare automatically before the scene's own soundtrack begins.

### 3. Studio UI Toggle & URL Parameters
- Select any scene in Studio, pick **Intro: Off / Classic crest / Classic + title / Storybook / Storybook + title**, choose a **Tune** (`Oriental (Hijaz)`, `Classic Fanfare`, `Storybook Music Box`, `Playful Cartoon`, or `Silent`), and optionally type a **Title** and **Subtitle** in the playback bar.
- URL parameters: `?scene=scene01_juggling&intro=title&introTune=fanfare&subtitle=By+Jenna+Safadi`.

### 4. CLI Rendering (`render.mjs`)
```bash
# Render standalone bumper
node render.mjs --scene=studio_intro --build

# Render any existing scene with the studio crest prepended
node render.mjs --scene=scene01_juggling --with-intro --build

# Render any existing scene with the studio crest + episode title card + chosen tune
node render.mjs --scene=scene01_juggling --with-intro=title --intro-tune=oriental --build
```

## Shot Beat Sheet

| Time | Beat |
|---|---|
| `0.00–0.46 s` | Classic cartoon iris opens onto plum-velvet backdrop & rotating art-deco sunbeams; snare drumroll builds |
| `0.26–1.48 s` | Brass-and-velvet medallion, crown star, and golden laurel wreaths spring in; ribbon banner unfurls (`SAFADI` · `ANIMATION STUDIO`) with pop & harp glissando |
| `1.42–2.55 s` | Golden filigree divider draws out; *"proudly presents"* glides in on a sparkling chime with diagonal metallic glint sweep |
| `2.55–3.95 s` | Gentle camera push, twinkling sparkles, second metallic sheen |
| `3.95–4.60 s` | *(Standard)* Classic cartoon iris-out to transition cleanly into shot 0 |
| `3.62–7.40 s` | *(When `showTitle: true`)* Crest lifts cleanly into a top hallmark badge while an ornate Golden-Age Title Card reveals the series eyebrow and episode title, followed by a classic iris-out |
