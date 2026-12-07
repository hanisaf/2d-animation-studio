// scenes/studio_bumpers/studio_intro_storybook/scene.js: standalone 12-second Hand-Painted Storybook bumper.
// Powered by engine/intro.js (`style: 'storybook'`): cold-press watercolor paper, botanical sage wreath,
// selectable intro tunes, optional parchment title & subtitle card, and automatic optical cross-dissolve in Movie Composer.
(() => {
  const baseOpt = { style: 'storybook', standalone: true, dur: 12 };
  const cfg = normalizeStudioIntro(baseOpt);

  const sc = scene({
    duration: cfg.dur,
    fps: 24,
    bpm: 104,
    isIntroScene: true,
    introStyle: 'storybook',
    introConfig: cfg,
    _standaloneBase: baseOpt,
    shots: [[0, function storybookCrest(t, lt, dur) { drawStudioIntro(t, lt, dur, sc.introConfig || cfg); }]],
  });
})();
