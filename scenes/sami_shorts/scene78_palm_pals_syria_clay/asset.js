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
    title: 'Palm Pals Adventures in Syria (Claymation Edition)',
    logline: 'Full Hybrid 2.5D claymation edition of Jenna, Danny, the Palm Pals, and Arabic Palm Pals exploring Damascus International Airport, the Great Umayyad Mosque, Al-Azm Palace, and Souq al-Hamidiyah across miniature plasticine diorama sets.',
    clay: true,
    art: {
      wide: 'art/bg_damascus_airport_wide.jpg',
      welcome: 'art/bg_damascus_airport_welcome.jpg',
      umayyad_court: 'art/bg_umayyad_courtyard.jpg',
      umayyad_in: 'art/bg_umayyad_interior.jpg',
      azm_court: 'art/bg_azm_courtyard.jpg',
      azm_qaa: 'art/bg_azm_qaa.jpg',
      souq_day: 'art/bg_souq_afternoon.jpg',
      bakdash: 'art/bg_bakdash_booza.jpg',
      souq_eve: 'art/bg_souq_evening.jpg',
    },
    files: ['voice.js', 'scene.js'],
    docs: 'README.md',
    cast: ['jenna', 'danny', 'palm_pals', 'arabic_palm_pals'],
    locations: [],
    tts: {                                         // scripts/tts_gemini.mjs scene78_palm_pals_syria_clay
      model: 'gemini-3.1-flash-tts-preview',
      level: .62,
      duck: .34,
      tempo: 1.15,
      maxTempo: 1.32,
      gap: .35,
      shotMargin: .15,
      retime: 'fit',
      shots: [0, 12.5, 33.5, 59.5, 80, 108, 128.5, 161.5, 184.5, 208, 214],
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
      prompt: 'Playful tactile stop-motion travel score with warm marimba mallets, acoustic oud plucks, light pizzicato strings, cheerful brass pops, serene wondrous chimes at the Umayyad Mosque, rhythmic bounce at Al-Azm Palace, festive bazaar groove in Souq al-Hamidiyah, and a heartwarming golden lantern evening finale.',
      bpm: 108,
      tonic: 62,
      motif: [0, 2, 4, 5, 7, 5, 4, 2],
      chords: [0, 3, 4, 0, 5, 3, 4, 0],
      sections: [
        { at: 0, energy: .55 },     // Shot 1: Damascus Airport arrival & clay title plaque
        { at: 12.5, energy: .64 },  // Shot 2: Surprise meeting with Arabic Palm Pals!
        { at: 33.5, energy: .46 },  // Shot 3: Umayyad Mosque courtyard wonder
        { at: 59.5, energy: .26 },  // Shot 4: Prayer Hall peaceful reverie
        { at: 80.0, energy: .56 },  // Shot 5: Al-Azm Palace courtyard fun
        { at: 108.0, energy: .38 }, // Shot 6: Al-Azm Qa'a interior art
        { at: 128.5, energy: .68 }, // Shot 7: Souq al-Hamidiyah bustle
        { at: 161.5, energy: .74 }, // Shot 8: Bakdash booza celebration!
        { at: 184.5, energy: .52 }, // Shot 9: Evening lanterns & friendship finale
        { at: 208.0, energy: .34 }, // Shot 10: Closing card & iris out
      ],
      cues: [
        { at: 0.4, type: 'harp' },
        { at: 12.7, type: 'pop' },
        { at: 16.8, type: 'ding' },
        { at: 24.9, type: 'pop' },
        { at: 28.5, type: 'whistle' },
        { at: 33.7, type: 'whoosh' },
        { at: 44.3, type: 'harp' },
        { at: 59.6, type: 'harp' },
        { at: 80.2, type: 'whoosh' },
        { at: 81.1, type: 'pop' },
        { at: 102.4, type: 'bonk' },
        { at: 108.2, type: 'harp' },
        { at: 128.7, type: 'whoosh' },
        { at: 129.5, type: 'harp' },
        { at: 161.7, type: 'ding' },
        { at: 166.0, type: 'pop' },
        { at: 184.7, type: 'harp' },
        { at: 204.0, type: 'applause', dur: 3.0, level: .62 },
        { at: 211.5, type: 'harp' },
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
      // Shot 3: Umayyad Mosque Courtyard (33.5–59.5 s)
      { at: 34.5, speaker: 'danny', voice: V_DANNY, text: 'Whoa! This marble courtyard shines like *glass*!', ar: 'واو! هذه الساحة الرخامية تلمع مثل الزجاج!', cps: 11.71, hold: 0.35 },
      { at: 38.98, speaker: 'layalina', voice: V_LAYALINA, text: 'Built over *1,300 years* ago—the Great Umayyad Mosque!', ar: 'بُني قبل أكثر من ١٣٠٠ عام... الجامع الأموي الكبير!', cps: 10.49, hold: 0.35 },
      { at: 44.49, speaker: 'eve', voice: V_EVE, text: 'Look! A golden *palm tree* mosaic—for Palm Pals!', ar: 'انظروا! فسيفساء نخلة ذهبية... تليق بـ بالم بالز!', cps: 9.19, hold: 0.35 },
      { at: 50.05, speaker: 'zaatar', voice: V_ZAATAR, text: 'Ancient Aramean and *Roman* temples once stood right here!', ar: 'قامت هنا قديماً معابد آرامية ورومانية عريقة!', cps: 13.68, hold: 0.35 },
      { at: 54.7, speaker: 'crumble', voice: V_CRUMBLE, text: 'One spot with *3,000 years* of history?!', ar: 'مكان واحد يجمع ثلاثة آلاف عام من التاريخ؟!', cps: 10.1, hold: 0.72 },
      // Shot 4: Umayyad Mosque Prayer Hall Interior (59.5–80.0 s)
      { at: 60.5, speaker: 'jenna', voice: V_JENNA, text: 'So peaceful... and look at those *chandeliers*!', ar: 'ما أهدأ هذا المكان... وانظروا إلى تلك الثريات!', cps: 11.55, hold: 0.35 },
      { at: 64.95, speaker: 'layalina', voice: V_LAYALINA, text: 'Inside rests the shrine of *Prophet Yahya*—John the Baptist.', ar: 'وفي الداخل مقام النبي يحيى عليه السلام.', cps: 12.72, hold: 0.35 },
      { at: 70.06, speaker: 'kringle', voice: V_KRINGLE, text: 'And three tall *minarets* watching over the city!', ar: 'وثلاث مآذن شامخة تطل على المدينة!', cps: 12.7, hold: 0.35 },
      { at: 74.31, speaker: 'zelie', voice: V_ZELIE, text: 'Damascus really is a *living history book*!', ar: 'دمشق حقاً كتاب تاريخ حيّ!', cps: 9.25, hold: 0.94 },
      // Shot 5: Al-Azm Palace Courtyard (80.0–108.0 s)
      { at: 81, speaker: 'danny', voice: V_DANNY, text: 'WAIT! They built *striped Minecraft blocks* in real life?!', ar: 'لحظة! هل بنوا مكعبات ماينكرافت المخططة في الحقيقة؟!', cps: 12.88, hold: 0.35 },
      { at: 85.9, speaker: 'zaatar', voice: V_ZAATAR, text: "That's Damascene *ablaq* stone—Al-Azm Palace, built in *1749*!", ar: 'هذا حجر الأبلق الدمشقي... قصر العظم الذي بُني عام ١٧٤٩!', cps: 9.9, hold: 0.35 },
      { at: 92.31, speaker: 'layalina', voice: V_LAYALINA, text: 'Fountains and bitter-orange trees kept homes *cool* in summer!', ar: 'كانت النوافير وأشجار النارنج تلطّف الجو في الصيف!', cps: 13.02, hold: 0.35 },
      { at: 97.47, speaker: 'zelie', voice: V_ZELIE, text: 'Ancient *air conditioning* with orange blossoms! Hehe!', ar: 'تكييف قديم بعطر زهر النارنج! هيهي!', cps: 10.92, hold: 0.35 },
      { at: 102.78, speaker: 'mashi', voice: V_MASHI, text: 'Hey! Free *orange* on my roof rack! Souvenir!', ar: 'هيه! برتقالة مجانية على السطح! أجمل تذكار!', cps: 10.6, hold: 0.84 },
      // Shot 6: Al-Azm Palace Qa'a Reception Hall (108.0–128.5 s)
      { at: 109, speaker: 'jenna', voice: V_JENNA, text: 'Look at the hand-painted *cedar ceiling*—every inch is art!', ar: 'انظروا إلى سقف خشب الأرز المرسوم يدوياً... كل تفصيل لوحة فنية!', cps: 13.73, hold: 0.35 },
      { at: 113.7, speaker: 'eve', voice: V_EVE, text: 'An *indoor* marble fountain too? Genius design!', ar: 'ونافورة رخامية داخل البيت أيضاً؟ تصميم عبقري!', cps: 10.07, hold: 0.35 },
      { at: 118.72, speaker: 'kringle', voice: V_KRINGLE, text: 'These crimson *cushions* look super cozy!', ar: 'هذه الوسائد القرمزية تبدو مريحة جداً!', cps: 11.42, hold: 0.35 },
      { at: 122.69, speaker: 'zaatar', voice: V_ZAATAR, text: 'Save your energy—next is the *sweetest* street in town!', ar: 'وفّروا نشاطكم... المحطة القادمة هي أحلى شارع في دمشق!', cps: 11.74, hold: 0.97 },
      // Shot 7: Souq al-Hamidiyah Afternoon (128.5–161.5 s)
      { at: 129.5, speaker: 'zelie', voice: V_ZELIE, text: 'Look up! *Daytime stars* shining through the roof!', ar: 'انظروا للأعلى! نجوم نهارية تتلألأ من السقف!', cps: 10.41, hold: 0.35 },
      { at: 134.66, speaker: 'layalina', voice: V_LAYALINA, text: 'Welcome to *Souq al-Hamidiyah*—silks, spices, and treasures!', ar: 'أهلاً بكم في سوق الحميدية... حرير وتوابل وكنوز!', cps: 11.77, hold: 0.35 },
      { at: 140.14, speaker: 'eve', voice: V_EVE, text: 'Fun fact: the word *damask* comes from Damascus silk!', ar: 'معلومة جميلة: كلمة «داماسك» جاءت من الحرير الدمشقي!', cps: 10.31, hold: 0.35 },
      { at: 145.64, speaker: 'zaatar', voice: V_ZAATAR, text: 'Sumac, cardamom... and world-famous *ZAATAR*!', ar: 'سمّاق وهيل... والزعتر الدمشقي الشهير عالمياً!', cps: 7.99, hold: 0.35 },
      { at: 151.57, speaker: 'crumble', voice: V_CRUMBLE, text: 'Whoa—giant *Roman columns* right at the exit?!', ar: 'واو... أعمدة رومانية عملاقة عند مخرج السوق؟!', cps: 11.52, hold: 0.35 },
      { at: 155.94, speaker: 'jenna', voice: V_JENNA, text: 'The *Temple of Jupiter*—two thousand years old!', ar: 'إنه معبد جوبيتر... عمره ألفا عام!', cps: 10.52, hold: 0.96 },
      // Shot 8: Bakdash Booza Treat (161.5–184.5 s)
      { at: 162.5, speaker: 'layalina', voice: V_LAYALINA, text: 'No Damascus tour is complete without *Bakdash booza*!', ar: 'لا تكتمل جولة دمشق من دون بوظة بكداش!', cps: 12.59, hold: 0.35 },
      { at: 167.1, speaker: 'danny', voice: V_DANNY, text: 'Whoa!! This pistachio ice cream *stretches*!', ar: 'واو!! هذه البوظة بالفستق تتمطّط!', cps: 10.14, hold: 0.35 },
      { at: 171.8, speaker: 'zelie', voice: V_ZELIE, text: 'Mmm! *Best* ice cream on Earth!', ar: 'ممم! أطيب بوظة على وجه الأرض!', cps: 9.09, hold: 0.35 },
      { at: 175.54, speaker: 'eve', voice: V_EVE, text: 'Hey, I *AM* Earth—and I approve!', ar: 'هيه، أنا الأرض نفسها... وأوافق تماماً!', cps: 7.76, hold: 0.35 },
      { at: 179.96, speaker: 'bertie', voice: V_BERTIE, text: 'Five stars! Better than London tea!', ar: 'خمس نجوم! أطيب حتى من شاي لندن!', cps: 10.66, hold: 0.94 },
      // Shot 9: Evening Lanterns Finale (184.5–208.0 s)
      { at: 185.5, speaker: 'eve', voice: V_EVE, text: 'Roman stone, Umayyad gold, palaces... and the *sweetest* friends!', ar: 'أحجار رومانية وذهب أموي وقصور... وأطيب الأصدقاء!', cps: 10.45, hold: 0.35 },
      { at: 192.08, speaker: 'jenna', voice: V_JENNA, text: 'I drew all *ten* of us! Best travel comic ever!', ar: 'رسمتنا جميعاً... نحن العشرة! أجمل قصة مصوّرة لرحلة!', cps: 12.33, hold: 0.35 },
      { at: 196.28, speaker: 'mashi', voice: V_MASHI, text: 'Come back anytime—my *roof rack* is always ready!', ar: 'عودوا في أي وقت... سطحي جاهز دائماً!', cps: 14.25, hold: 0.35 },
      { at: 200.13, speaker: 'danny', voice: V_DANNY, text: 'Deal! Right after I build *Al-Azm Palace* in Minecraft!', ar: 'اتفقنا! فور أن أبني قصر العظم في ماينكرافت!', cps: 15.23, hold: 0.35 },
      { at: 204.16, speaker: 'layalina', voice: V_LAYALINA, text: '*Yalla!* Until our next adventure!', ar: 'يلّا! إلى مغامرتنا القادمة!', cps: 11.54, hold: 0.75 },
    ],
  });
})();
