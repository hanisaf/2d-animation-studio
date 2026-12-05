asset({
  title: 'Safadi Animation Studio Intro (Storybook)',
  logline: '10-second hand-drawn gouache mirror of the Classic Golden-Age Cartoon Crest ("Safadi Animation Studio proudly presents") rendered with matte gouache pigments, sketchy double-pass colored-pencil contours, dry-brush hatch tooth, cold-press watercolor paper, optional title card, and optical cross-dissolve.',
  cast: [],
  locations: [],
  files: ['scene.js'],
  docs: 'README.md',
  music: typeof studioIntroMusic === 'function' ? studioIntroMusic({ style: 'storybook', standalone: true, dur: 10 }) : undefined,
});
