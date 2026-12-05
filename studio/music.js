// Deterministic scene soundtrack: procedural music and cartoon dialogue share one timeline.
// One OfflineAudioContext render supplies studio playback and both video exporters.
const SCENE_AUDIO_CACHE = new Map();

function synthesizeSceneAudio(sc, sampleRate = 48000) {
  if (!sc.music && !sc.dialogue?.length && !sc.introMusic) return Promise.resolve(null);
  const introKey = sc.introConfig ? `:intro=${sc.introConfig.style}:${sc.introConfig.dur}:${sc.introConfig.showTitle ? 't' : 'c'}` : '';
  const key = `${sc.id}:${sampleRate}:${sc.duration}${introKey}`;
  if (!SCENE_AUDIO_CACHE.has(key)) SCENE_AUDIO_CACHE.set(key, buildSceneAudio(sc, sampleRate).catch(e => { SCENE_AUDIO_CACHE.delete(key); throw e; }));
  return SCENE_AUDIO_CACHE.get(key);
}

// Bound the active oscillator graph for long lessons. Overlap retains note releases
// across joins; each section keeps the original music phase and dialogue seeds.
async function buildSceneAudio(sc, sampleRate) {
  if (sc.introOffset > 0) {
    const totalLen = Math.ceil(sc.duration * sampleRate);
    const introSamples = Math.min(totalLen, Math.round(sc.introOffset * sampleRate));
    const output = new AudioBuffer({ numberOfChannels: 2, length: totalLen, sampleRate });
    const hasBody = (sc.duration - sc.introOffset) > 0.01 && Boolean(sc.music || sc.dialogue?.length);
    if (sc.introMusic && introSamples > 0) {
      // Allow the final harp/chime shimmer to ring smoothly across the visual dissolve into the main scene.
      const tailSec = hasBody ? Math.min(0.9, sc.duration - sc.introOffset) : 0;
      const introBuf = await buildSceneAudioChunk({ id: `${sc.id}:intro`, duration: sc.introOffset + tailSec, music: sc.introMusic, dialogue: [] }, sampleRate, 0);
      const copyLen = Math.min(totalLen, introBuf.length);
      const fadeStart = Math.max(0, Math.round((sc.introOffset - (hasBody ? 0.45 : 0.35)) * sampleRate));
      const fadeLen = Math.max(1, copyLen - fadeStart);
      for (let channel = 0; channel < 2; channel++) {
        const dst = output.getChannelData(channel), src = introBuf.getChannelData(channel);
        dst.set(src.subarray(0, copyLen), 0);
        for (let i = fadeStart; i < copyLen; i++) {
          const u = (i - fadeStart) / fadeLen;
          dst[i] *= 0.5 * (1 + Math.cos(Math.PI * u)); // equal-power smooth cosine fade-out
        }
      }
    }
    const bodyDur = sc.duration - sc.introOffset;
    if (hasBody) {
      const bodyBuf = await buildSceneAudio({ ...sc, duration: bodyDur, introOffset: 0, introMusic: null }, sampleRate);
      const copyLen = Math.min(totalLen - introSamples, bodyBuf.length);
      const easeInSamples = Math.min(copyLen, Math.round(0.22 * sampleRate));
      if (copyLen > 0) {
        for (let channel = 0; channel < 2; channel++) {
          const dst = output.getChannelData(channel), src = bodyBuf.getChannelData(channel);
          for (let i = 0; i < copyLen; i++) {
            const gain = i < easeInSamples ? 0.5 * (1 - Math.cos(Math.PI * (i / easeInSamples))) : 1;
            dst[introSamples + i] = Math.max(-1, Math.min(1, dst[introSamples + i] + src[i] * gain));
          }
        }
      }
    }
    return output;
  }
  if (sc.duration <= 16) return buildSceneAudioChunk(sc, sampleRate);
  const output = new AudioBuffer({ numberOfChannels: 2, length: Math.ceil(sc.duration * sampleRate), sampleRate });
  const overlap = Math.max(2, 60 / (sc.music?.bpm || 100) * 1.25);
  const dialogue = [...(sc.dialogue || [])].sort((a, b) => a.at - b.at).map((line, audioIndex) => ({ ...line, audioIndex }));
  for (let first = 0; first < output.length; first += 12 * sampleRate) {
    const last = Math.min(output.length, first + 12 * sampleRate);
    const lead = Math.min(first, Math.ceil(overlap * sampleRate)), offset = (first - lead) / sampleRate;
    const end = last / sampleRate;
    let music;
    if (sc.music) {
      const sections = [...(sc.music.sections || [{ at: 0, energy: .5 }])].sort((a, b) => a.at - b.at);
      const current = sections.filter(section => section.at <= offset).at(-1) || sections[0];
      music = { ...sc.music, sections: [{ ...current, at: 0 }, ...sections.filter(section => section.at > offset && section.at < end).map(section => ({ ...section, at: section.at - offset }))],
        cues: (sc.music.cues || []).filter(cue => cue.at >= offset && cue.at < end).map(cue => ({ ...cue, at: cue.at - offset })) };
    }
    const part = { ...sc, duration: end - offset, music,
      dialogue: dialogue.filter(line => {
        const clip = typeof voiceClipFor === 'function' ? voiceClipFor(sc.id, line) : null;
        const dur = clip ? clip.dur : line.text.replace(/\*/g, '').length / (line.cps ?? 18);
        return line.at < end && line.at + .2 + dur + .5 > offset;
      }).map(line => ({ ...line, at: line.at - offset })) };
    const buffer = await buildSceneAudioChunk(part, sampleRate, offset);
    for (let channel = 0; channel < 2; channel++) output.getChannelData(channel).set(buffer.getChannelData(channel).subarray(lead, lead + last - first), first);
  }
  return output;
}

async function buildSceneAudioChunk(sc, sampleRate, musicOffset = 0) {
  const ctx = new OfflineAudioContext(2, Math.ceil(sc.duration * sampleRate), sampleRate);
  const master = ctx.createGain(), musicBus = ctx.createGain(), voiceBus = ctx.createGain(), limiter = ctx.createDynamicsCompressor();
  master.gain.value = 1.8;
  limiter.threshold.value = -9; limiter.knee.value = 8; limiter.ratio.value = 5;
  master.connect(limiter).connect(ctx.destination);
  musicBus.connect(master); voiceBus.connect(master);

  if (sc.music) {
    const score = sc.music;
    const scale = [0, 2, 4, 5, 7, 9, 11], tonic = score.tonic ?? 60;
    const frequency = degree => {
      const octave = Math.floor(degree / 7), step = ((degree % 7) + 7) % 7;
      return 440 * 2 ** ((tonic + scale[step] + octave * 12 - 69) / 12);
    };
    function tone(at, dur, freq, level, wave = 'sine', pan = 0, brightness = 1) {
      if (at < 0 || at >= sc.duration || dur <= 0) return;
      const osc = ctx.createOscillator(), env = ctx.createGain(), filter = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner();
      osc.type = wave; osc.frequency.setValueAtTime(freq, at);
      filter.type = 'lowpass'; filter.frequency.value = Math.min(9000, Math.max(250, freq * brightness));
      stereo.pan.value = pan;
      const end = Math.min(sc.duration, at + dur), peak = Math.min(end, at + .018);
      env.gain.setValueAtTime(.0001, at);
      env.gain.linearRampToValueAtTime(Math.max(.0002, level), peak);
      env.gain.exponentialRampToValueAtTime(.0001, end);
      osc.connect(filter).connect(env).connect(stereo).connect(musicBus);
      osc.start(at); osc.stop(end);
    }
    function bell(at, degree, level = .08, dur = .55) {
      const f = frequency(degree);
      tone(at, dur, f, level, 'sine', -.18, 8);
      tone(at, dur * .55, f * 2.01, level * .25, 'sine', .22, 8);
    }
    function thump(at, level = .1) {
      if (at < 0 || at >= sc.duration) return;
      const osc = ctx.createOscillator(), env = ctx.createGain(), end = Math.min(sc.duration, at + .22);
      osc.type = 'sine'; osc.frequency.setValueAtTime(180, at); osc.frequency.exponentialRampToValueAtTime(68, end);
      env.gain.setValueAtTime(.0001, at); env.gain.linearRampToValueAtTime(level, Math.min(end, at + .008)); env.gain.exponentialRampToValueAtTime(.0001, end);
      osc.connect(env).connect(musicBus); osc.start(at); osc.stop(end);
    }

    const beat = 60 / (score.bpm || 100), motif = score.motif || [0, 2, 4, 2, 5, 4, 2, 1], chords = score.chords || [0, 3, 4, 0];
    const sections = [...(score.sections || [{ at: 0, energy: .5 }])].sort((a, b) => a.at - b.at);
    const sectionAt = t => { let current = sections[0]; for (const section of sections) { if (section.at > t) break; current = section; } return current; };
    for (let step = Math.ceil(musicOffset * 2 / beat); step * beat / 2 - musicOffset < sc.duration; step++) {
      const at = step * beat / 2 - musicOffset, section = sectionAt(at), energy = section.energy ?? .5;
      if (energy <= 0) continue;
      const bar = Math.floor(step / 8), chord = chords[bar % chords.length], halfBeat = step % 2;
      if (!halfBeat) {
        const pulse = (step / 2) % 4;
        if (pulse === 0 || pulse === 2) tone(at, beat * .75, frequency(chord - 14), .14 * energy, 'triangle', -.08, 5);
        if (pulse === 1 || pulse === 3) for (const degree of [chord, chord + 2, chord + 4]) tone(at, beat * .46, frequency(degree - 7), .035 * energy, 'triangle', .12, 3);
        if (energy >= .55 && pulse === 0) thump(at, .045 * energy);
      }
      if ((energy >= .48 || !halfBeat) && (step % 8 !== 7 || energy >= .7)) {
        const degree = chord + motif[step % motif.length];
        bell(at, degree, .075 * energy, beat * (halfBeat ? .38 : .65));
      }
    }

    let noise = null;                                                     // the shared noise buffer for applause and drumrolls
    for (const cue of score.cues || []) {
      const at = cue.at;
      if (cue.type === 'pop') { bell(at, 14, .17, .22); bell(at + .075, 18, .11, .28); }
      else if (cue.type === 'ding') { bell(at, 18, .22, 1.25); bell(at + .015, 21, .08, .85); }
      else if (cue.type === 'bonk') { thump(at, .24); bell(at + .045, 2, .055, .25); }
      else if (cue.type === 'whoosh') for (let i = 0; i < 6; i++) bell(at + i * .045, 7 + i, .045, .16);
      else if (cue.type === 'plip') { bell(at, 16, .12, .32); bell(at + .08, 21, .08, .45); }
      else if (cue.type === 'cricket') for (let i = 0; i < 3; i++) tone(at + i * .07, .05, 4200, .05, 'square', .3, 1.2);
      else if (cue.type === 'scratch') scratch(at);
      else if (cue.type === 'whistle') for (let i = 0; i < 12; i++) tone(at + i * .045, .07, i % 2 ? 2950 : 2550, .06, 'sine', 0, 2);   // a referee's trill
      else if (cue.type === 'gulp') { thump(at, .12); tone(at + .03, .12, 260, .06, 'sine', 0, 2); tone(at + .1, .1, 180, .05, 'sine', 0, 2); }
      else if (cue.type === 'applause') applause(at, cue.dur ?? 3, cue.level ?? 1);      // a crowd clapping: swells in, tails off
      else if (cue.type === 'drumroll') drumroll(at, cue.dur ?? 1);                      // a snare roll that builds to the next hit
      else if (cue.type === 'splash') splash(at, cue.level ?? 1);                       // a bath splash: a thump and a spray of water
      else if (cue.type === 'harp') for (let i = 0; i < 12; i++) bell(at + i * .055, 2 + i, .05 + .004 * i, 1.1);   // a rising glissando (into or out of a story)
      else if (cue.type === 'clay_step') { const lv = cue.level ?? 1, pn = cue.pan ?? 0; thump(at, .075 * lv); noiseHit(at + .005, .042, .085 * lv, 760 + 180 * hash(at * 13.7), 1.5, pn); }
      else if (cue.type === 'wood_tap') { const lv = cue.level ?? 1, pn = cue.pan ?? 0, p = cue.pitch ?? 1; tone(at, .046, 510 * p, .13 * lv, 'triangle', pn, 4); noiseHit(at, .024, .08 * lv, 1750 * p, 2.2, pn); }
      else if (cue.type === 'felt_rustle') { const lv = cue.level ?? 1, pn = cue.pan ?? 0; for (let i = 0; i < 4; i++) noiseHit(at + i * .026, .055, .065 * lv * (1 - i * .16), 1850 + i * 280, 1.1, pn); }
      else if (cue.type === 'prop_plop') { const lv = cue.level ?? 1, pn = cue.pan ?? 0; thump(at, .09 * lv); tone(at + .008, .065, 290, .09 * lv, 'sine', pn, 3); tone(at + .032, .075, 470, .10 * lv, 'sine', pn, 4); }
      else if (cue.type === 'shutter_click') { const lv = cue.level ?? 1; noiseHit(at, .016, .09 * lv, 3400, 2.6, -.08); noiseHit(at + .022, .018, .07 * lv, 2600, 2.4, .08); }
    }
    // filtered bursts from one shared, seeded noise buffer (deterministic: the same soundtrack every render)
    function noiseHit(at, dur, level, freq, q = 1.2, pan = 0) {
      if (at < 0 || at >= sc.duration) return;
      if (!noise) { noise = ctx.createBuffer(1, sampleRate, sampleRate); const d = noise.getChannelData(0), r = mulberry(24); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; }
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain(), stereo = ctx.createStereoPanner(), end = Math.min(sc.duration, at + dur);
      src.buffer = noise; filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q; stereo.pan.value = pan;
      env.gain.setValueAtTime(.0001, at); env.gain.linearRampToValueAtTime(level, Math.min(end, at + .004)); env.gain.exponentialRampToValueAtTime(.0001, end);
      src.connect(filter).connect(env).connect(stereo).connect(musicBus); src.start(at, hash(at * 91.7) * .9); src.stop(end);
    }
    function splash(at, level) {
      thump(at, .12 * level);
      for (let i = 0; i < 16; i++) noiseHit(at + i * .02 + hash(i * 1.7 + at) * .06, .16 + .22 * hash(i * 2.9), .24 * level * (1 - i / 18), 600 + 2200 * hash(i * 3.3 + at), .8, hash(i * 5.1) * 1.2 - .6);
    }
    function applause(at, dur, level) {
      const n = Math.floor(dur * 70);
      for (let i = 0; i < n; i++) {
        const u = hash(i * 3.17 + at), when = at + u * dur, k = Math.min(1, (when - at) / .35) * (1 - Math.pow((when - at) / dur, 2));
        noiseHit(when, .05 + .03 * hash(i * 1.3), .3 * level * k, 1100 + 1700 * hash(i * 7.7 + at), 1.4, hash(i * 5.1) * 1.6 - .8);
      }
    }
    function drumroll(at, dur) {
      for (let x = 0; x < dur - .05; x += .045) noiseHit(at + x, .07, .05 + .12 * (x / dur), 2400, .9, Math.sin(x * 40) * .2);
    }
    // a record scratch: a fast saw sweep down, then back up
    function scratch(at) {
      if (at < 0 || at >= sc.duration) return;
      const osc = ctx.createOscillator(), env = ctx.createGain(), filter = ctx.createBiquadFilter(), end = Math.min(sc.duration, at + .42);
      osc.type = 'sawtooth'; filter.type = 'bandpass'; filter.frequency.value = 1400; filter.Q.value = .7;
      osc.frequency.setValueAtTime(900, at); osc.frequency.exponentialRampToValueAtTime(120, at + .18); osc.frequency.exponentialRampToValueAtTime(600, end);
      env.gain.setValueAtTime(.0001, at); env.gain.linearRampToValueAtTime(.22, at + .01); env.gain.setValueAtTime(.18, at + .3); env.gain.exponentialRampToValueAtTime(.0001, end);
      osc.connect(filter).connect(env).connect(musicBus); osc.start(at); osc.stop(end);
    }
  }

  // Bubble text is the timing source: each word gets short vowel-like syllables while its letters appear.
  // The text remains in the bubble; these sounds intentionally do not attempt intelligible speech.
  const lines = [...(sc.dialogue || [])].sort((a, b) => a.at - b.at);
  for (const [lineIndex, line] of lines.entries()) {
    if (line.kind === 'think' || line.silent) continue;
    const clip = voiceClipFor(sc.id, line);
    if (clip) {                                               // a recorded line (scripts/tts_gemini.mjs): play it as the bubble types
      const bytes = Uint8Array.from(atob(clip.src.slice(clip.src.indexOf(',') + 1)), c => c.charCodeAt(0));
      const src = ctx.createBufferSource(), gain = ctx.createGain(), at = line.at + .2;
      src.buffer = await ctx.decodeAudioData(bytes.buffer);
      gain.gain.value = (clip.level ?? sc.tts?.level ?? .6) * (line.energy ?? 1);
      src.connect(gain).connect(voiceBus);
      if (at >= 0 && at < sc.duration) src.start(at);
      else if (at < 0 && -at < src.buffer.duration) src.start(0, -at);
      continue;
    }
    const voice = line.voice || ASSETS.character[line.speaker]?.voice || {};
    const syls = dialogueSyllables(line, voice);
    for (let syllableIndex = 0; syllableIndex < syls.length; syllableIndex++) {
      const s = syls[syllableIndex];
      cartoonSyllable(ctx, voiceBus, s.at, s.dur, { ...voice, level: (voice.level ?? .13) * (line.energy ?? 1) }, (line.audioIndex ?? lineIndex) * 97 + syllableIndex, s.vowel);
    }
  }
  if (sc.music && lines.length) {
    musicBus.gain.setValueAtTime(1, 0);
    // Merge overlapping spoken ranges so a second line cannot lift the music during the first.
    const ranges = [];
    for (const line of lines) {
      if (line.kind === 'think' || line.silent) continue;
      const clip = voiceClipFor(sc.id, line), end = Math.min(sc.duration, line.at + .2 + (clip ? clip.dur : line.text.replace(/\*/g, '').length / (line.cps ?? 18)) + .18);
      if (end <= 0) continue;
      const start = Math.max(0, line.at);
      if (ranges.length && start <= ranges[ranges.length - 1][1] + .25) ranges[ranges.length - 1][1] = Math.max(end, ranges[ranges.length - 1][1]);
      else ranges.push([start, end]);
    }
    const duck = sc.tts?.duck ?? .48;
    for (const [start, end] of ranges) {
      musicBus.gain.setValueAtTime(1, start);
      musicBus.gain.linearRampToValueAtTime(duck, Math.min(end, start + .13));
      musicBus.gain.setValueAtTime(duck, end);
      musicBus.gain.linearRampToValueAtTime(1, Math.min(sc.duration, end + .38));
    }
  }
  return ctx.startRendering();
}

function cartoonSyllable(ctx, bus, at, dur, voice, seed, vowel) {
  if (at < 0 || at >= ctx.length / ctx.sampleRate) return;
  const end = Math.min(at + dur, ctx.length / ctx.sampleRate);
  const shape = { a: [780, 1450], e: [540, 2050], i: [420, 2300], o: [570, 1050], u: [410, 900], y: [470, 2050] }[vowel.toLowerCase()] || [650, 1400];
  const osc = ctx.createOscillator(), envelope = ctx.createGain(), pan = ctx.createStereoPanner();
  const first = ctx.createBiquadFilter(), second = ctx.createBiquadFilter();
  const mix1 = ctx.createGain(), mix2 = ctx.createGain();
  const style = voice.style || 'bouncy', variation = Math.sin(seed * 12.9898 + 3.4);
  const notes = { measured: [0, 0, -1, 1, -2], sporty: [0, 3, -1, 4, 1], melodic: [0, 3, 5, 2, 7, 4], bouncy: [0, 2, -1, 4], regal: [0, -2, -1, -3, -4], rumble: [0, 1, -2, 2, -1], robot: [0, 0, 0, -5, 0, 0, 7] }[style] || [0, 2, -1, 4];
  const pitch = (voice.baseHz ?? 220) * 2 ** ((notes[seed % notes.length] + (style === 'robot' ? 0 : variation * (style === 'measured' ? .35 : .8))) / 12);   // robot: a flat monotone
  const bend = { measured: 1.018, sporty: 1.12, melodic: 1.15, bouncy: 1.07, regal: .98, rumble: 1.035, robot: 1 }[style] ?? 1.07;
  osc.type = style === 'sporty' || style === 'regal' || style === 'robot' ? 'square' : 'sawtooth';
  osc.frequency.setValueAtTime(pitch * (style === 'melodic' ? .96 : style === 'robot' ? 1 : .91), at);
  osc.frequency.linearRampToValueAtTime(pitch * bend, Math.min(end, at + dur * .46));
  osc.frequency.linearRampToValueAtTime(pitch * (style === 'measured' ? .97 : 1), end);   // (robot: bend 1, so it stays flat)
  first.type = second.type = 'bandpass'; first.Q.value = .8; second.Q.value = 1.1;
  first.frequency.value = shape[0] * (voice.brightness ?? 1);
  second.frequency.value = shape[1] * (voice.brightness ?? 1);
  mix1.gain.value = .8; mix2.gain.value = .34;
  envelope.gain.setValueAtTime(.0001, at);
  const attack = style === 'robot' ? .004 : style === 'sporty' ? .008 : style === 'measured' || style === 'rumble' ? .026 : .018;
  const release = style === 'robot' ? .008 : style === 'sporty' || style === 'regal' ? .024 : style === 'measured' || style === 'rumble' ? .06 : .045;
  envelope.gain.linearRampToValueAtTime(voice.level ?? .13, Math.min(end, at + attack));
  envelope.gain.setValueAtTime(voice.level ?? .13, Math.max(at + attack, end - release));
  envelope.gain.exponentialRampToValueAtTime(.0001, end);
  pan.pan.value = Math.max(-.4, Math.min(.4, voice.pan ?? 0));
  osc.connect(first).connect(mix1).connect(envelope);
  osc.connect(second).connect(mix2).connect(envelope);
  envelope.connect(pan).connect(bus);
  osc.start(at); osc.stop(end);
}

function sceneWavBlob(buffer) {
  const length = buffer.length, bytes = new ArrayBuffer(44 + length * 4), view = new DataView(bytes);
  const label = (at, value) => { for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i)); };
  label(0, 'RIFF'); view.setUint32(4, bytes.byteLength - 8, true); label(8, 'WAVE'); label(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true);
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * 4, true);
  view.setUint16(32, 4, true); view.setUint16(34, 16, true); label(36, 'data'); view.setUint32(40, length * 4, true);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  for (let i = 0; i < length; i++) {
    view.setInt16(44 + i * 4, Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), true);
    view.setInt16(46 + i * 4, Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), true);
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

// Encode a synthesized AudioBuffer as compressed AAC-in-M4A (or Opus-in-MP4) via WebCodecs + mp4-muxer (~12-16x smaller
// than raw PCM WAV for standalone JavaScript exports). Falls back transparently to sceneWavBlob() if unsupported.
async function sceneCompressedAudioBlob(buffer, bitrate = 128000) {
  if (!('AudioEncoder' in window) || !window.Mp4Muxer) return sceneWavBlob(buffer);
  const SR = buffer.sampleRate, ch = Math.min(2, buffer.numberOfChannels);
  let aCfg = null;
  for (const c of [{ codec: 'mp4a.40.2', mux: 'aac', br: bitrate }, { codec: 'opus', mux: 'opus', br: Math.min(bitrate, 96000) }]) {
    const cfg = { codec: c.codec, sampleRate: SR, numberOfChannels: ch, bitrate: c.br };
    try {
      if ((await AudioEncoder.isConfigSupported(cfg)).supported) { aCfg = { ...c, cfg }; break; }
    } catch {}
  }
  if (!aCfg) return sceneWavBlob(buffer);
  try {
    const muxer = new Mp4Muxer.Muxer({
      target: new Mp4Muxer.ArrayBufferTarget(), fastStart: 'in-memory', firstTimestampBehavior: 'offset',
      audio: { codec: aCfg.mux, numberOfChannels: ch, sampleRate: SR },
    });
    let encErr = null;
    const aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: e => { encErr = e; } });
    aenc.configure(aCfg.cfg);
    const L = buffer.getChannelData(0), R = ch > 1 ? buffer.getChannelData(1) : L, len = buffer.length;
    for (let i = 0; i < len; i += 1024) {
      if (encErr) throw encErr;
      const m = Math.min(1024, len - i), data = new Float32Array(m * ch);
      data.set(L.subarray(i, i + m), 0);
      if (ch > 1) data.set(R.subarray(i, i + m), m);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: m, numberOfChannels: ch, timestamp: Math.round(i / SR * 1e6), data });
      aenc.encode(ad); ad.close();
      if (aenc.encodeQueueSize > 32) await new Promise(r => setTimeout(r, 0));
    }
    await aenc.flush(); aenc.close(); if (encErr) throw encErr;
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'audio/mp4' });
  } catch (e) {
    console.warn('Compressed audio export failed, falling back to WAV:', e);
    return sceneWavBlob(buffer);
  }
}

async function sceneWavBase64(id) {
  const buffer = await synthesizeSceneAudio(SCENES[id]);
  if (!buffer) return null;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(sceneWavBlob(buffer));
  });
}
