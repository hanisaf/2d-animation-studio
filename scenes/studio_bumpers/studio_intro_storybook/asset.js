asset({
  title: 'Safadi Animation Studio Intro (Storybook)',
  logline: '12-second hand-drawn gouache mirror of the Classic Golden-Age Cartoon Crest ("Safadi Animation Studio proudly presents") rendered with matte gouache pigments, sketchy double-pass colored-pencil contours, dry-brush hatch tooth, cold-press watercolor paper, selectable intro tunes (Oriental Hijaz default), optional title & subtitle card, and optical cross-dissolve.',
  cast: [],
  locations: [],
  files: ['scene.js'],
  docs: 'README.md',
  music: typeof studioIntroMusic === 'function' ? studioIntroMusic({ style: 'storybook', standalone: true, dur: 12 }) : undefined,
});
