// scenes/sami_shorts/scene78_palm_pals_syria_clay/asset.js
(() => {
  const V_JENNA = { style: 'melodic', baseHz: 332, brightness: 1.20, level: .14, pan: -.18 };
  const V_DANNY = { style: 'sporty', baseHz: 288, brightness: 1.12, level: .14, pan: .18 };
  const V_EVE = { style: 'bouncy', baseHz: 375, brightness: 1.15, level: .13, pan: -.14 };
  const V_ZELIE = { style: 'melodic', baseHz: 468, brightness: 1.28, level: .13, pan: -.08 };
  const V_KRINGLE = { style: 'bouncy', baseHz: 350, brightness: 1.08, level: .12, pan: -.22 };
  const V_CRUMBLE = { style: 'bouncy', baseHz: 405, brightness: 1.18, level: .12, pan: -.06 };
  const V_BERTIE = { style: 'measured', baseHz: 262, brightness: 1.04, level: .13, pan: -.16 };
  const V_LAYALINA = { style: 'melodic', baseHz: 432, brightness: 1.22, level: .13, pan: .14 };
  const V_MASHI = { style: 'sporty', baseHz: 305, brightness: 1.15, level: .13, pan: .20 };
  const V_ZAATAR = { style: 'bouncy', baseHz: 342, brightness: 1.14, level: .13, pan: .12 };

  asset({
    title: 'Palm Pals Adventures in Syria (Claymation Pilot)',
    logline: 'Hybrid 2.5D claymation pilot of Shots 1–2 at Damascus International Airport: miniature plasticine diorama sets, fluid clay-shaded JavaScript characters, and physically integrated animated clay props.',
    clay: true,
    art: {
      wide: 'art/bg_damascus_airport_wide.jpg',
      welcome: 'art/bg_damascus_airport_welcome.jpg',
    },
    files: ['voice.js', 'scene.js'],
    docs: 'README.md',
    cast: ['jenna', 'danny', 'palm_pals', 'arabic_palm_pals'],
    locations: [],
    tts: {
      model: 'gemini-3.1-flash-tts-preview',
      level: .62,
      duck: .34,
      tempo: 1.15,
      maxTempo: 1.32,
      gap: .35,
      shotMargin: .15,
      retime: 'fit',
      shots: [0, 12.5, 33.5],
      voices: {
        jenna: { voice: 'Leda', style: "Say in a cheerful, expressive 9-year-old girl's voice, lively and natural, at an upbeat cartoon pace:" },
        danny: { voice: 'Puck', style: "Say in an energetic, playful 6-year-old boy's voice full of excitement and wonder, lively cartoon pace:" },
        eve: { voice: 'Aoede', style: "Say in a bright, warm, curious animated plushie voice, friendly and upbeat:" },
        zelie: { voice: 'Laomedeia', style: "Say in a bubbly, giggly, delighted little cartoon plushie voice, light and sparkly:" },
        kringle: { voice: 'Callirrhoe', style: "Say in a warm, cozy, cheerful animated plushie voice, gentle and upbeat:" },
        crumble: { voice: 'Zephyr', style: "Say in a playful, bright, wide-eyed animated plushie voice, lively and amazed:" },
        bertie: { voice: 'Iapetus', style: "Say with a cheerful, jovial British London accent as a proud little animated red bus, brisk and upbeat:" },
        layalina: { voice: 'Sulafat', style: "Say in a warm, gracious female voice with a gentle Syrian Levantine accent in clear English, pronouncing Arabic names authentically, lively and welcoming:" },
        mashi: { voice: 'Fenrir', style: "Say in an upbeat, energetic male cartoon voice with a cheerful Syrian Levantine accent in clear English, friendly and brisk:" },
        zaatar: { voice: 'Achird', style: "Say in a warm, friendly, enthusiastic male storyteller voice with a gentle Syrian Levantine accent in clear English, pronouncing Arabic names authentically, lively pace:" },
      },
    },
    music: {
      prompt: 'Playful tactile stop-motion travel score with warm marimba mallets, acoustic oud plucks, light pizzicato strings, and cheerful brass pops.',
      bpm: 108,
      tonic: 62,
      motif: [0, 2, 4, 5, 7, 5, 4, 2],
      chords: [0, 3, 4, 0, 5, 3, 4, 0],
      sections: [
        { at: 0, energy: .55 },     // Shot 1: Damascus Airport arrival & clay title plaque
        { at: 12.5, energy: .64 },  // Shot 2: Surprise meeting with Arabic Palm Pals!
      ],
      cues: [
        { at: 0.4, type: 'harp' },
        { at: 12.7, type: 'pop' },
        { at: 16.8, type: 'ding' },
        { at: 24.9, type: 'pop' },
        { at: 28.5, type: 'whistle' },
      ],
    },
    dialogue: [
      // Shot 1: Airport Arrival (0–12.5 s)
      { at: 3.8, speaker: 'jenna', voice: V_JENNA, text: 'We made it to *Damascus*! Ready to explore?', ar: 'وصلنا إلى دمشق! هل أنتم مستعدون للاستكشاف؟', cps: 13.63, hold: 0.35 },
      { at: 7.36, speaker: 'eve', voice: V_EVE, text: "I've got the whole world on me—let's see *Syria*!", ar: 'العالم كله مرسوم عليّ... هيّا نكتشف سوريا!', cps: 12.48, hold: 1 },
      // Shot 2: Airport Surprise — Meeting the Arabic Palm Pals (12.5–33.5 s)
      { at: 13.1, speaker: 'layalina', voice: V_LAYALINA, text: '*Ahlan wa Sahlan!* Welcome to Damascus, friends!', ar: 'أهلاً وسهلاً بكم في دمشق يا أصدقاء!', cps: 13.99, hold: 0.35 },
      { at: 16.94, speaker: 'jenna', voice: V_JENNA, text: 'Wait—there are *Arabic Palm Pals* too?!', ar: 'لحظة... هل يوجد بالم بالز عرب أيضاً؟!', cps: 12.37, hold: 0.35 },
      { at: 20.48, speaker: 'zaatar', voice: V_ZAATAR, text: "I'm *Zaatar*, she's *Layalina*, and that's *Mashi*!", ar: 'أنا زعتر، وهذه ليالينا، وذلك ماشي!', cps: 11.15, hold: 0.35 },
      { at: 25.07, speaker: 'bertie', voice: V_BERTIE, text: 'BEEP-BEEP! Another *bus* pal?! Brilliant!', ar: 'بيب بيب! صديق حافلة آخر؟! رائع!', cps: 12.44, hold: 0.35 },
      { at: 28.76, speaker: 'mashi', voice: V_MASHI, text: 'TOOT-TOOT! Follow me to *Old Damascus*!', ar: 'توت توت! اتبعوني إلى دمشق القديمة!', cps: 10.91, hold: 1 },
    ],
  });
})();
