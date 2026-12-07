asset({
  title: 'Safadi Animation Studio Intro (Classic)',
  logline: '12-second Classic Golden-Age Cartoon Crest opening ("Safadi Animation Studio proudly presents") with selectable intro tunes (Oriental Maqam Hijaz default, Classic Fanfare, Storybook Music Box, Playful Cartoon, or Silent), optional episode title and subtitle card, and automatic optical cross-dissolve into the next scene.',
  cast: [],
  locations: [],
  files: ['scene.js'],
  docs: 'README.md',
  music: typeof studioIntroMusic === 'function' ? studioIntroMusic({ style: 'classic', standalone: true, dur: 12 }) : undefined,
});
