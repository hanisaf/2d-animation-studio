asset({
  title: 'Safadi Animation Studio Intro (Classic)',
  logline: '10-second Classic Golden-Age Cartoon Crest opening ("Safadi Animation Studio proudly presents") with optional episode title card, procedural fanfare, and automatic optical cross-dissolve into the next scene.',
  cast: [],
  locations: [],
  files: ['scene.js'],
  docs: 'README.md',
  music: typeof studioIntroMusic === 'function' ? studioIntroMusic({ style: 'classic', standalone: true, dur: 10 }) : undefined,
});
