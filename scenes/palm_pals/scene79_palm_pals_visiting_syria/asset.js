// scenes/palm_pals/scene79_palm_pals_visiting_syria/asset.js
(() => {
  const V_EVE = { style: 'bouncy', baseHz: 378, brightness: 1.16, level: .12, pan: .12 };
  const V_BERTIE = { style: 'measured', baseHz: 264, brightness: 1.04, level: .13, pan: -.14 };

  const V_KRINGLE = { style: 'measured', baseHz: 296, brightness: 1.08, level: .13, pan: -.22 };
  const V_ZELIE = { style: 'bouncy', baseHz: 425, brightness: 1.18, level: .12, pan: .08 };

  asset({
    title: 'Palm Pals Visiting Syria (Storybook Edition)',
    logline: 'Eve Earth, Bertie Red Bus, Zelie, Kringle, and Crumble exit Damascus International Airport for Syria—only for Bertie to remind an overexcited Eve that they are staying at Great-Grandpa and Great-Grandma’s!',
    files: ['scene.js'],
    docs: 'README.md',
    cast: ['palm_pals'],
    locations: ['damascus_airport'],
    music: {
      prompt: 'Warm, sunlit children’s picture-book travel score with playful pizzicato, light oud-inspired plucks, bouncy marimba for Eve Earth sprinting out of Damascus Airport, a dramatic comedic silence beat for Bertie’s shout, and a cozy heartwarming acoustic stroll heading down an Old Damascus lane toward Great-Grandpa and Great-Grandma’s house.',
      bpm: 108,
      tonic: 62,
      motif: [0, 2, 4, 5, 7, 5, 4, 2],
      chords: [0, 3, 4, 0, 5, 3, 4, 0],
      sections: [
        { at: 0, energy: .46 },     // Shot 1: Title & airport arrival
        { at: 9.0, energy: .64 },   // Shot 2: Exiting airport & Eve zooms!
        { at: 17.0, energy: .76 },  // Shot 3: Chase! "Eve Earth, wait!"
        { at: 24.5, energy: .08 },  // Shot 4: Comic silence / dramatic shout!
        { at: 28.2, energy: .22 },  // Stunned pause
        { at: 30.0, energy: .40 },  // Shot 5: Staying with Great-Grandpa & Great-Grandma
        { at: 40.0, energy: .58 },  // Shot 6: Heading down Damascus lane!
      ],
      cues: [
        { at: 0.35, type: 'harp' },
        { at: 3.15, type: 'pop' },
        { at: 5.75, type: 'ding' },
        { at: 10.6, type: 'whoosh' },
        { at: 17.4, type: 'whistle' },
        { at: 20.6, type: 'whoosh' },
        { at: 25.0, type: 'bonk' },
        { at: 26.2, type: 'scratch' },
        { at: 35.3, type: 'ding' },
        { at: 38.0, type: 'pop' },
        { at: 40.2, type: 'harp' },
      ],
    },
    dialogue: [
      // Shot 1 (0–9.0 s): Arriving inside Damascus Airport (Panels 1 & 2)
      { at: 3.2, speaker: 'eve', voice: V_EVE, text: "We're *here*!", cps: 18, hold: 1.3 },
      { at: 5.8, speaker: 'eve', voice: V_EVE, text: 'At *Syria*!', cps: 17, hold: 1.9 },
      // Shot 2 (9.0–17.0 s): Exiting the airport — Eve rockets ahead (Panel 3)
      { at: 10.8, speaker: 'eve', voice: V_EVE, text: 'I wanna see the *hotel*!!', cps: 18, hold: 3.2 },
      // Shot 3 (17.0–24.5 s): Bertie chases Eve (Panel 4)
      { at: 17.5, speaker: 'bertie', voice: V_BERTIE, text: '*Eve Earth*, wait!', cps: 18, hold: 1.7 },
      { at: 20.8, speaker: 'eve', voice: V_EVE, text: "No! I'm too *excited*!", cps: 18, hold: 2.0 },
      // Shot 4 (24.5–30.0 s): Dramatic shout! (Panel 5)
      { at: 25.0, speaker: 'bertie', voice: V_BERTIE, kind: 'shout', energy: 1.25, text: "THERE'S NO *HOTELS* IN SYRIA!!", cps: 17, hold: 2.8 },
      // Shot 5 (30.0–40.0 s): Staying at Great-Grandpa & Great-Grandma's (Panels 6 & 7)
      { at: 30.4, speaker: 'eve', voice: V_EVE, text: 'Then *where* are we going?', cps: 19, hold: 0.9 },
      { at: 32.7, speaker: 'bertie', voice: V_BERTIE, text: "We're going to stay at *family*.", cps: 20, hold: 0.9 },
      { at: 35.3, speaker: 'bertie', voice: V_BERTIE, text: 'At *Great-Grandpa* and *Great-Grandma*!', cps: 20, hold: 0.9 },
      { at: 38.0, speaker: 'eve', voice: V_EVE, text: 'Oh... *yeah*.', cps: 15, hold: 1.3 },
      // Shot 6 (40–46 s): Two hands full, except for Zelie
      { at: 40.1, speaker: 'kringle', voice: V_KRINGLE, text: 'Everyone, hold a *suitcase* in each hand!', cps: 22, hold: .5 },
      { at: 42.4, speaker: 'kringle', voice: V_KRINGLE, text: "Except *Zelie*! She's the youngest.", cps: 20, hold: .55 },
      { at: 44.6, speaker: 'zelie', voice: V_ZELIE, text: '*Yay!*', cps: 10, hold: .75 },
    ],
  });
})();
