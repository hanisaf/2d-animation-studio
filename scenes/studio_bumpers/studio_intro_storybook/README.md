# Safadi Animation Studio Intro — Storybook Edition (`studio_intro_storybook`)

> A 12-second hand-painted children's picture-book opening (**"Safadi Animation Studio proudly presents"**) crafted to pair seamlessly with storybook episodes (`scene77_palm_pals_adventure_storybook`, `scene78_palm_pals_syria_storybook`, etc.).

## Visual Aesthetic
Mirrors the exact composition, silhouette, laurels, film reels, crown star, curved ribbon, title & subtitle card, and 12-second choreography of the Classic Golden-Age Crest (`studio_intro`), re-rendered in a hand-drawn storybook medium:
- **Matte Gouache Palette:** dusty velvet-plum backdrop (`#60384C` → `#20101B`), warm buttercream-ochre sunbeams & medallion (`#F6DF9C` → `#B07D34`), matte dusty crimson-berry velvet shield (`#A9465D` → `#521C2E`), and warm cream lettering (`#FBF1D6`).
- **Hand-Drawn Linework & Texture:** hand-wobbled organic medallion rings, double-pass sketchy warm colored-pencil contours (`#482937`), livelier hand-drawn boil, clipped dry-brush colored-pencil hatch tooth inside painted shapes, and a global cold-press watercolor paper tooth overlay.
- **Seamless Optical Dissolve & Acoustic Oriental *Takht* Score:** cross-dissolves smoothly into Shot 0 (both when prepended to a scene and when placed ahead of a clip in Movie Composer) accompanied by an acoustic **Maqam Hijaz** arrangement featuring Syrian Oud, breathy Ney reed flute, shimmering Qanun zither sweeps, and gentle Darbuka & Riq percussion.

## Ways to Use It

### 1. Prepend to Any Storybook Scene (1 Line)
```js
scene({
  intro: {
    style: 'storybook',
    showTitle: true,
    title: 'Palm Pals Adventures in Syria',
    subtitle: 'By Jenna Safadi. Starring Jenna & Danny Safadi',
    tune: 'oriental', // 'oriental' | 'fanfare' | 'musicbox' | 'playful' | 'none'
    dur: 12,
  },
  duration: 214,
  shots: [...],
});

// Or shorthand using the scene's own title (subtitle optional via Studio UI or --intro-subtitle):
scene({ intro: 'storybook-title', ... });
scene({ intro: 'storybook', ... }); // crest only (no title card)
```

### 2. Standalone Bumper (Studio UI, Movie Composer, or CLI)
- Open **`studio_intro_storybook`** in Studio, choose a **Tune**, type an optional **Title** and **Subtitle** in the panel, preview, and export — or place it ahead of any clip in the **Movie Composer** for an automatic optical cross-dissolve.
- CLI rendering:
  ```bash
  # Standalone 12 s storybook bumper
  node render.mjs --scene=studio_intro_storybook --build

  # Standalone 12 s storybook bumper with custom title, subtitle, and tune
  node render.mjs --scene=studio_intro_storybook --intro-title="Palm Pals: The Adventure" --intro-subtitle="By Jenna Safadi" --intro-tune=musicbox --build

  # Prepend onto any existing scene via CLI
  node render.mjs --scene=scene79_palm_pals_visiting_syria --with-intro=storybook-title --build
  ```
