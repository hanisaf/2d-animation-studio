// scenes/sami_shorts/scene78_palm_pals_syria/asset.js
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
    title: 'Palm Pals Adventures in Syria',
    logline: 'Jenna, Danny, and the Palm Pals travel to Damascus, meet Arabic Palm Pals Layalina, Mashi, and Zaatar at the airport, and tour the Umayyad Mosque, Al-Azm Palace, and Souq al-Hamidiyah.',
    files: ['scene.js'],
    docs: 'README.md',
    cast: ['jenna', 'danny', 'palm_pals', 'arabic_palm_pals'],
    locations: ['damascus_airport', 'umayyad_mosque', 'al_azm_palace', 'souq_al_hamidiyah'],
    music: {
      prompt: 'Joyful, sun-drenched storybook travel score blending light oud-inspired plucks, playful pizzicato, sparkling marimba, and warm orchestral swells: upbeat takeoff energy at Damascus Airport, bright surprise fanfare for meeting the Arabic Palm Pals, serene wondrous chimes at the Umayyad Mosque, cheerful rhythmic bounce at Al-Azm Palace, bustling festive bazaar groove in Souq al-Hamidiyah, and a heartwarming golden evening finale.',
      bpm: 108,
      tonic: 62,
      motif: [0, 2, 4, 5, 7, 5, 4, 2],
      chords: [0, 3, 4, 0, 5, 3, 4, 0],
      sections: [
        { at: 0, energy: .55 },    // Airport arrival & title
        { at: 10, energy: .64 },   // Meeting the Arabic Palm Pals!
        { at: 28, energy: .46 },   // Umayyad Mosque courtyard wonder
        { at: 48, energy: .26 },   // Prayer Hall peaceful reverie
        { at: 64, energy: .56 },   // Al-Azm Palace courtyard fun
        { at: 86, energy: .38 },   // Al-Azm Qa'a interior art
        { at: 102, energy: .68 },  // Souq al-Hamidiyah bustle
        { at: 126, energy: .74 },  // Bakdash booza celebration!
        { at: 146, energy: .52 },  // Evening lanterns & friendship finale
        { at: 164, energy: .34 },  // Closing card & iris out
      ],
      cues: [
        { at: 0.4, type: 'harp' },
        { at: 10.2, type: 'pop' },
        { at: 14.0, type: 'ding' },
        { at: 20.6, type: 'pop' },
        { at: 23.8, type: 'whistle' },
        { at: 28.2, type: 'whoosh' },
        { at: 36.6, type: 'harp' },
        { at: 48.1, type: 'harp' },
        { at: 64.2, type: 'whoosh' },
        { at: 65.1, type: 'pop' },
        { at: 81.2, type: 'bonk' },
        { at: 86.2, type: 'harp' },
        { at: 102.2, type: 'whoosh' },
        { at: 103.0, type: 'harp' },
        { at: 126.2, type: 'ding' },
        { at: 129.8, type: 'pop' },
        { at: 146.2, type: 'harp' },
        { at: 162.0, type: 'applause', dur: 3.0, level: .62 },
        { at: 167.5, type: 'harp' },
      ],
    },
    dialogue: [
      // Shot 1: Airport Arrival (0–10)
      { at: 3.8, speaker: 'jenna', voice: V_JENNA, text: 'We made it to *Damascus*! Ready to explore?', cps: 20, hold: 1.2 },
      { at: 7.1, speaker: 'eve', voice: V_EVE, text: "I've got the whole world on me—let's see *Syria*!", cps: 22, hold: 1.0 },
      // Shot 2: Airport Surprise — Meeting the Arabic Palm Pals (10–28)
      { at: 10.6, speaker: 'layalina', voice: V_LAYALINA, text: '*Ahlan wa Sahlan!* Welcome to Damascus, friends!', cps: 20, hold: 1.2 },
      { at: 14.1, speaker: 'jenna', voice: V_JENNA, text: 'Wait—there are *Arabic Palm Pals* too?!', cps: 20, hold: 1.1 },
      { at: 17.2, speaker: 'zaatar', voice: V_ZAATAR, text: "I'm *Zaatar*, she's *Layalina*, and that's *Mashi*!", cps: 20, hold: 1.2 },
      { at: 20.8, speaker: 'bertie', voice: V_BERTIE, text: 'BEEP-BEEP! Another *bus* pal?! Brilliant!', cps: 21, hold: 1.1 },
      { at: 24.0, speaker: 'mashi', voice: V_MASHI, text: 'TOOT-TOOT! Follow me to *Old Damascus*!', cps: 21, hold: 1.4 },
      // Shot 3: Umayyad Mosque Courtyard (28–48)
      { at: 29.0, speaker: 'danny', voice: V_DANNY, text: 'Whoa! This marble courtyard shines like *glass*!', cps: 20, hold: 1.2 },
      { at: 32.7, speaker: 'layalina', voice: V_LAYALINA, text: 'Built over *1,300 years* ago—the Great Umayyad Mosque!', cps: 21, hold: 1.3 },
      { at: 36.7, speaker: 'eve', voice: V_EVE, text: 'Look! A golden *palm tree* mosaic—for Palm Pals!', cps: 21, hold: 1.2 },
      { at: 40.6, speaker: 'zaatar', voice: V_ZAATAR, text: 'Ancient Aramean and *Roman* temples once stood right here!', cps: 22, hold: 1.3 },
      { at: 44.6, speaker: 'crumble', voice: V_CRUMBLE, text: 'One spot with *3,000 years* of history?!', cps: 21, hold: 1.1 },
      // Shot 4: Umayyad Mosque Prayer Hall Interior (48–64)
      { at: 49.0, speaker: 'jenna', voice: V_JENNA, text: 'So peaceful... and look at those *chandeliers*!', cps: 20, hold: 1.2 },
      { at: 52.8, speaker: 'layalina', voice: V_LAYALINA, text: 'Inside rests the shrine of *Prophet Yahya*—John the Baptist.', cps: 21, hold: 1.3 },
      { at: 57.1, speaker: 'kringle', voice: V_KRINGLE, text: 'And three tall *minarets* watching over the city!', cps: 21, hold: 1.1 },
      { at: 60.5, speaker: 'zelie', voice: V_ZELIE, text: 'Damascus really is a *living history book*!', cps: 21, hold: 1.2 },
      // Shot 5: Al-Azm Palace Courtyard (64–86)
      { at: 65.0, speaker: 'danny', voice: V_DANNY, text: 'WAIT! They built *striped Minecraft blocks* in real life?!', cps: 21, hold: 1.3 },
      { at: 69.2, speaker: 'zaatar', voice: V_ZAATAR, text: "That's Damascene *ablaq* stone—Al-Azm Palace, built in *1749*!", cps: 21, hold: 1.4 },
      { at: 73.7, speaker: 'layalina', voice: V_LAYALINA, text: 'Fountains and bitter-orange trees kept homes *cool* in summer!', cps: 22, hold: 1.3 },
      { at: 78.0, speaker: 'zelie', voice: V_ZELIE, text: 'Ancient *air conditioning* with orange blossoms! Hehe!', cps: 22, hold: 1.2 },
      { at: 81.8, speaker: 'mashi', voice: V_MASHI, text: 'Hey! Free *orange* on my roof rack! Souvenir!', cps: 21, hold: 1.4 },
      // Shot 6: Al-Azm Palace Qa'a Reception Hall (86–102)
      { at: 87.0, speaker: 'jenna', voice: V_JENNA, text: 'Look at the hand-painted *cedar ceiling*—every inch is art!', cps: 21, hold: 1.3 },
      { at: 91.2, speaker: 'eve', voice: V_EVE, text: 'An *indoor* marble fountain too? Genius design!', cps: 21, hold: 1.2 },
      { at: 94.8, speaker: 'kringle', voice: V_KRINGLE, text: 'These crimson *cushions* look super cozy!', cps: 21, hold: 1.1 },
      { at: 98.2, speaker: 'zaatar', voice: V_ZAATAR, text: 'Save your energy—next is the *sweetest* street in town!', cps: 22, hold: 1.3 },
      // Shot 7: Souq al-Hamidiyah Afternoon (102–126)
      { at: 103.0, speaker: 'zelie', voice: V_ZELIE, text: 'Look up! *Daytime stars* shining through the roof!', cps: 21, hold: 1.3 },
      { at: 107.1, speaker: 'layalina', voice: V_LAYALINA, text: 'Welcome to *Souq al-Hamidiyah*—silks, spices, and treasures!', cps: 21, hold: 1.3 },
      { at: 111.5, speaker: 'eve', voice: V_EVE, text: 'Fun fact: the word *damask* comes from Damascus silk!', cps: 21, hold: 1.3 },
      { at: 115.6, speaker: 'zaatar', voice: V_ZAATAR, text: 'Sumac, cardamom... and world-famous *ZAATAR*!', cps: 21, hold: 1.3 },
      { at: 119.5, speaker: 'crumble', voice: V_CRUMBLE, text: 'Whoa—giant *Roman columns* right at the exit?!', cps: 21, hold: 1.2 },
      { at: 123.0, speaker: 'jenna', voice: V_JENNA, text: 'The *Temple of Jupiter*—two thousand years old!', cps: 22, hold: 1.0 },
      // Shot 8: Bakdash Booza Treat (126–146)
      { at: 127.0, speaker: 'layalina', voice: V_LAYALINA, text: 'No Damascus tour is complete without *Bakdash booza*!', cps: 21, hold: 1.3 },
      { at: 131.0, speaker: 'danny', voice: V_DANNY, text: 'Whoa!! This pistachio ice cream *stretches*!', cps: 20, hold: 1.3 },
      { at: 134.8, speaker: 'zelie', voice: V_ZELIE, text: 'Mmm! *Best* ice cream on Earth!', cps: 20, hold: 1.2 },
      { at: 138.2, speaker: 'eve', voice: V_EVE, text: 'Hey, I *AM* Earth—and I approve!', cps: 20, hold: 1.2 },
      { at: 141.6, speaker: 'bertie', voice: V_BERTIE, text: 'Five stars! Better than London tea!', cps: 20, hold: 1.4 },
      // Shot 9: Evening Lanterns Finale (146–164)
      { at: 147.0, speaker: 'eve', voice: V_EVE, text: 'Roman stone, Umayyad gold, palaces... and the *sweetest* friends!', cps: 22, hold: 1.4 },
      { at: 151.8, speaker: 'jenna', voice: V_JENNA, text: 'I drew all *ten* of us! Best travel comic ever!', cps: 21, hold: 1.3 },
      { at: 155.5, speaker: 'mashi', voice: V_MASHI, text: 'Come back anytime—my *roof rack* is always ready!', cps: 22, hold: 1.2 },
      { at: 159.1, speaker: 'danny', voice: V_DANNY, text: 'Deal! Right after I build *Al-Azm Palace* in Minecraft!', cps: 22, hold: 1.2 },
      { at: 162.4, speaker: 'layalina', voice: V_LAYALINA, text: '*Yalla!* Until our next adventure!', cps: 21, hold: 1.4 },
    ],
  });
})();
