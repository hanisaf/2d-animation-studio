// scenes/studio_bumpers/studio_intro/scene.js: standalone 10-second Classic Golden-Age Cartoon Crest bumper.
// Powered by engine/intro.js: supports optional title/subtitle (via Studio panel, URL ?title=...&subtitle=...,
// or CLI --intro-title=...) and dissolves smoothly into the next clip in the Movie Composer.
(() => {
  const baseOpt = { style: 'classic', standalone: true, dur: 10 };
  const cfg = normalizeStudioIntro(baseOpt);

  const sc = scene({
    duration: cfg.dur,
    fps: 24,
    bpm: 112,
    isIntroScene: true,
    introStyle: 'classic',
    introConfig: cfg,
    _standaloneBase: baseOpt,
    shots: [[0, function studioCrest(t, lt, dur) { drawStudioIntro(t, lt, dur, sc.introConfig || cfg); }]],
  });
})();
