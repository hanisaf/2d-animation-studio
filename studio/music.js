// Deterministic scene soundtrack: procedural music and cartoon dialogue share one timeline.
// One OfflineAudioContext render supplies studio playback and both video exporters.
const SCENE_AUDIO_CACHE = new Map();

function _scenePageTurnEvents(sc) {
  if (!sc || typeof sceneTransitionEvents !== 'function') return [];
  return sceneTransitionEvents(sc)
    .filter(ev => ev.cfg.sound && (ev.cfg.type === 'storybook' || ev.cfg.type === 'page-curl' || ev.cfg.type === 'comic'))
    .map(ev => ({ at: ev.at, dur: ev.dur, dir: ev.cfg.direction === 'rtl' ? -1 : 1, kind: ev.cfg.type }));
}
function sceneHasSynthesizedAudio(sc) {
  return Boolean(sc && (sc.music || sc.dialogue?.length || sc.introMusic || _scenePageTurnEvents(sc).length));
}

function synthesizeSceneAudio(sc, sampleRate = 48000) {
  if (!sceneHasSynthesizedAudio(sc)) return Promise.resolve(null);
  const introKey = sc.introConfig ? `:intro=${sc.introConfig.style}:${sc.introConfig.tune || 'oriental'}:${sc.introConfig.dur}:${sc.introConfig.showTitle ? 't' : 'c'}` : '';
  const tr = sc.transitionConfig;
  const transKey = tr ? `:tr=${tr.type}:${tr.dur}:${tr.sound ? 1 : 0}:${tr.direction}:${tr.skipIntro ? 1 : 0}` : '';
  const key = `${sc.id}:${sampleRate}:${sc.duration}${introKey}${transKey}`;
  if (!SCENE_AUDIO_CACHE.has(key)) SCENE_AUDIO_CACHE.set(key, buildSceneAudio(sc, sampleRate).catch(e => { SCENE_AUDIO_CACHE.delete(key); throw e; }));
  return SCENE_AUDIO_CACHE.get(key);
}

// Bound the active oscillator graph for long lessons. Overlap retains note releases
// across joins; each section keeps the original music phase and dialogue seeds.
async function buildSceneAudio(sc, sampleRate) {
  const allPageTurns = sc._pageTurns ?? _scenePageTurnEvents(sc);
  if (sc.introOffset > 0) {
    const totalLen = Math.ceil(sc.duration * sampleRate);
    const introSamples = Math.min(totalLen, Math.round(sc.introOffset * sampleRate));
    const output = new AudioBuffer({ numberOfChannels: 2, length: totalLen, sampleRate });
    const bodyPageTurns = allPageTurns.filter(ev => ev.at >= sc.introOffset - 0.01).map(ev => ({ ...ev, at: Math.max(0, ev.at - sc.introOffset) }));
    const hasBody = (sc.duration - sc.introOffset) > 0.01 && Boolean(sc.music || sc.dialogue?.length || bodyPageTurns.length);
    if (sc.introMusic && introSamples > 0) {
      // Allow the final harp/chime shimmer to ring smoothly across the visual dissolve into the main scene.
      const tailSec = hasBody ? Math.min(0.9, sc.duration - sc.introOffset) : 0;
      const introBuf = await buildSceneAudioChunk({ id: `${sc.id}:intro`, duration: sc.introOffset + tailSec, music: sc.introMusic, dialogue: [], _pageTurns: [] }, sampleRate, 0);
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
      const bodyBuf = await buildSceneAudio({ ...sc, duration: bodyDur, introOffset: 0, introMusic: null, _pageTurns: bodyPageTurns }, sampleRate);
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
  if (sc.duration <= 16) return buildSceneAudioChunk({ ...sc, _pageTurns: allPageTurns }, sampleRate);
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
      _pageTurns: allPageTurns.filter(ev => ev.at + ev.dur > offset && ev.at < end).map(ev => ({ ...ev, at: ev.at - offset })),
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
  const master = ctx.createGain(), musicBus = ctx.createGain(), voiceBus = ctx.createGain(), sfxBus = ctx.createGain(), limiter = ctx.createDynamicsCompressor();
  master.gain.value = 1.8;
  limiter.threshold.value = -9; limiter.knee.value = 8; limiter.ratio.value = 5;
  master.connect(limiter).connect(ctx.destination);
  musicBus.connect(master); voiceBus.connect(master); sfxBus.connect(master);

  // Realistic, warm deterministic storybook paper-turn SFX (soft page lift -> silky air sweep -> cozy page settle).
  let sharedNoise = null;
  function getSharedNoise() {
    if (!sharedNoise) {
      sharedNoise = ctx.createBuffer(1, sampleRate, sampleRate);
      const d = sharedNoise.getChannelData(0), r = mulberry(24);
      for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    }
    return sharedNoise;
  }
  function pageTurnSfx(at, dur = 1.10, dir = 1, level = 1) {
    if (at < 0 || at >= sc.duration) return;
    const t0 = at;
    const turnDur = Math.max(0.32, Math.min(1.55, dur * 0.86));
    const end = Math.min(sc.duration, t0 + turnDur);
    if (end <= t0 + 0.08) return;
    const buf = getSharedNoise();

    // 1. Silky mid-band paper air sweep panning smoothly across the open book
    const sw = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), env = ctx.createGain(), pan = ctx.createStereoPanner();
    sw.buffer = buf; sw.loop = true;
    bp.type = 'bandpass'; bp.Q.value = 1.15;
    const mid = t0 + (end - t0) * 0.44;
    bp.frequency.setValueAtTime(540, t0);
    bp.frequency.exponentialRampToValueAtTime(1480, mid);
    bp.frequency.exponentialRampToValueAtTime(420, end);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.115 * level, Math.min(end, t0 + (end - t0) * 0.28));
    env.gain.exponentialRampToValueAtTime(0.055 * level, Math.min(end, t0 + (end - t0) * 0.68));
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    pan.pan.setValueAtTime(0.28 * dir, t0);
    pan.pan.linearRampToValueAtTime(-0.28 * dir, end);
    sw.connect(bp).connect(env).connect(pan).connect(sfxBus);
    sw.start(t0, hash(at * 37.3 + 1.1) * 0.7); sw.stop(end);

    // 2. Delicate crisp cotton-paper rustle / lift shimmer
    const cr = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), cEnv = ctx.createGain(), cPan = ctx.createStereoPanner();
    cr.buffer = buf; cr.loop = true;
    hp.type = 'bandpass'; hp.Q.value = 1.85;
    hp.frequency.setValueAtTime(2400, t0);
    hp.frequency.exponentialRampToValueAtTime(3800, mid);
    hp.frequency.exponentialRampToValueAtTime(1900, end);
    cEnv.gain.setValueAtTime(0.0001, t0);
    cEnv.gain.linearRampToValueAtTime(0.048 * level, Math.min(end, t0 + (end - t0) * 0.22));
    cEnv.gain.exponentialRampToValueAtTime(0.022 * level, Math.min(end, t0 + (end - t0) * 0.60));
    cEnv.gain.exponentialRampToValueAtTime(0.0001, end);
    cPan.pan.setValueAtTime(0.32 * dir, t0);
    cPan.pan.linearRampToValueAtTime(-0.24 * dir, end);
    cr.connect(hp).connect(cEnv).connect(cPan).connect(sfxBus);
    cr.start(t0, hash(at * 83.1 + 4.7) * 0.7); cr.stop(end);

    // 3. Cozy soft page-settle pat as the sheet lands on the left stack
    const setAt = Math.min(sc.duration - 0.02, t0 + (end - t0) * 0.74);
    const setEnd = Math.min(sc.duration, setAt + 0.14);
    if (setEnd > setAt + 0.02) {
      const st = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), sEnv = ctx.createGain(), sPan = ctx.createStereoPanner();
      st.buffer = buf;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(640, setAt); lp.frequency.exponentialRampToValueAtTime(220, setEnd);
      sEnv.gain.setValueAtTime(0.0001, setAt);
      sEnv.gain.linearRampToValueAtTime(0.075 * level, Math.min(setEnd, setAt + 0.018));
      sEnv.gain.exponentialRampToValueAtTime(0.0001, setEnd);
      sPan.pan.value = -0.26 * dir;
      st.connect(lp).connect(sEnv).connect(sPan).connect(sfxBus);
      st.start(setAt, hash(at * 51.9 + 9.2) * 0.7); st.stop(setEnd);
    }
  }
  // Playful comic-page camera zoom-out -> glide -> zoom-in swoosh + subtle paper snap.
  function comicZoomSfx(at, dur = 1.30, dir = 1, level = 0.85) {
    if (at < 0 || at >= sc.duration) return;
    const t0 = at;
    const end = Math.min(sc.duration, t0 + Math.max(0.45, Math.min(1.75, dur)));
    const span = end - t0;
    if (span <= 0.14) return;
    const buf = getSharedNoise();

    // 1. Airy zoom-out swoosh (first ~38%)
    const zOutEnd = Math.min(end, t0 + span * 0.40);
    const s1 = ctx.createBufferSource(), f1 = ctx.createBiquadFilter(), e1 = ctx.createGain(), p1 = ctx.createStereoPanner();
    s1.buffer = buf; s1.loop = true;
    f1.type = 'bandpass'; f1.Q.value = 1.35;
    f1.frequency.setValueAtTime(1450, t0);
    f1.frequency.exponentialRampToValueAtTime(480, zOutEnd);
    e1.gain.setValueAtTime(0.0001, t0);
    e1.gain.linearRampToValueAtTime(0.095 * level, Math.min(zOutEnd, t0 + span * 0.12));
    e1.gain.exponentialRampToValueAtTime(0.0001, zOutEnd);
    p1.pan.setValueAtTime(-0.18 * dir, t0);
    p1.pan.linearRampToValueAtTime(0, zOutEnd);
    s1.connect(f1).connect(e1).connect(p1).connect(sfxBus);
    s1.start(t0, hash(at * 29.7 + 2.3) * 0.7); s1.stop(zOutEnd);

    // 2. Crisp paper flick at mid-page glide (~46%)
    const midAt = t0 + span * 0.44;
    const midEnd = Math.min(end, midAt + 0.12);
    if (midEnd > midAt + 0.02) {
      const s2 = ctx.createBufferSource(), f2 = ctx.createBiquadFilter(), e2 = ctx.createGain();
      s2.buffer = buf;
      f2.type = 'bandpass'; f2.Q.value = 2.0;
      f2.frequency.setValueAtTime(2200, midAt);
      f2.frequency.exponentialRampToValueAtTime(3200, midEnd);
      e2.gain.setValueAtTime(0.0001, midAt);
      e2.gain.linearRampToValueAtTime(0.045 * level, Math.min(midEnd, midAt + 0.02));
      e2.gain.exponentialRampToValueAtTime(0.0001, midEnd);
      s2.connect(f2).connect(e2).connect(sfxBus);
      s2.start(midAt, hash(at * 67.3 + 5.1) * 0.7); s2.stop(midEnd);
    }

    // 3. Rising zoom-in whoosh into the new panel (last ~38%)
    const zInAt = t0 + span * 0.60;
    if (end > zInAt + 0.06) {
      const s3 = ctx.createBufferSource(), f3 = ctx.createBiquadFilter(), e3 = ctx.createGain(), p3 = ctx.createStereoPanner();
      s3.buffer = buf; s3.loop = true;
      f3.type = 'bandpass'; f3.Q.value = 1.3;
      f3.frequency.setValueAtTime(520, zInAt);
      f3.frequency.exponentialRampToValueAtTime(1620, end);
      e3.gain.setValueAtTime(0.0001, zInAt);
      e3.gain.linearRampToValueAtTime(0.095 * level, Math.min(end, zInAt + (end - zInAt) * 0.52));
      e3.gain.exponentialRampToValueAtTime(0.0001, end);
      p3.pan.setValueAtTime(0, zInAt);
      p3.pan.linearRampToValueAtTime(0.18 * dir, end);
      s3.connect(f3).connect(e3).connect(p3).connect(sfxBus);
      s3.start(zInAt, hash(at * 43.9 + 8.7) * 0.7); s3.stop(end);
    }
  }
  for (const pt of sc._pageTurns || []) {
    if (pt.at >= 0 && pt.at < sc.duration) {
      if (pt.kind === 'comic') comicZoomSfx(pt.at, pt.dur, pt.dir ?? 1);
      else pageTurnSfx(pt.at, pt.dur, pt.dir ?? 1, pt.kind === 'page-curl' ? 0.92 : 1.0);
    }
  }

  if (sc.music) {
    const score = sc.music;
    let noise = null;                                                     // the shared noise buffer for percussion, applause, and drumrolls
    function ensureNoise() {
      if (!noise) {
        noise = ctx.createBuffer(1, sampleRate, sampleRate);
        const d = noise.getChannelData(0), r = mulberry(24);
        for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
      }
      return noise;
    }
    // filtered bursts from one shared, seeded noise buffer (deterministic: the same soundtrack every render)
    function noiseHit(at, dur, level, freq, q = 1.2, pan = 0, filterType = 'bandpass') {
      if (at < 0 || at >= sc.duration || dur <= 0) return;
      const buf = ensureNoise();
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain(), stereo = ctx.createStereoPanner(), end = Math.min(sc.duration, at + dur);
      src.buffer = buf; filter.type = filterType; filter.frequency.value = freq; filter.Q.value = q; stereo.pan.value = pan;
      env.gain.setValueAtTime(.0001, at); env.gain.linearRampToValueAtTime(Math.max(.0002, level), Math.min(end, at + .004)); env.gain.exponentialRampToValueAtTime(.0001, end);
      src.connect(filter).connect(env).connect(stereo).connect(musicBus); src.start(at, hash(at * 91.7) * .9); src.stop(end);
    }

    if (score.style === 'oriental') {
      // Takht Sharqi (التخت الشرقي) synthesizer: Oud, Qanun, Ney/Oriental Strings, Darbuka & Riq in Maqam Hijaz.
      const tonic = score.tonic ?? 62;
      const isStory = score.variant === 'storybook';
      const semiHz = semi => 440 * 2 ** ((tonic + semi - 69) / 12);

      // Shared walnut-bowl body resonance for the Syrian Oud
      const oudBody = ctx.createBiquadFilter();
      oudBody.type = 'peaking';
      oudBody.frequency.value = 265;
      oudBody.Q.value = 1.35;
      oudBody.gain.value = 4.5;
      oudBody.connect(musicBus);

      function oudStroke(at, dur, freq, level, pan = -0.12, graceFreq = 0) {
        if (at < 0 || at >= sc.duration || dur <= 0) return;
        const end = Math.min(sc.duration, at + Math.max(dur, 0.24));
        const osc1 = ctx.createOscillator(), osc2 = ctx.createOscillator();
        const mix1 = ctx.createGain(), mix2 = ctx.createGain();
        const filter = ctx.createBiquadFilter(), env = ctx.createGain(), stereo = ctx.createStereoPanner();
        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc2.detune.value = 4.5; // paired double-course string warmth
        mix1.gain.value = isStory ? 0.46 : 0.56;
        mix2.gain.value = 0.54;
        if (graceFreq > 0 && at + 0.046 < end) {
          osc1.frequency.setValueAtTime(graceFreq, at);
          osc1.frequency.exponentialRampToValueAtTime(freq, at + 0.046);
          osc2.frequency.setValueAtTime(graceFreq, at);
          osc2.frequency.exponentialRampToValueAtTime(freq, at + 0.046);
        } else {
          osc1.frequency.setValueAtTime(freq, at);
          osc2.frequency.setValueAtTime(freq, at);
        }
        filter.type = 'lowpass';
        filter.Q.value = 1.35;
        const fPeak = Math.min(7200, Math.max(500, freq * (isStory ? 5.8 : 7.2)));
        const fWarm = Math.min(3400, Math.max(320, freq * 2.15));
        filter.frequency.setValueAtTime(fPeak, at);
        filter.frequency.exponentialRampToValueAtTime(fWarm, Math.min(end, at + 0.16));

        const peak = Math.min(end, at + 0.006);
        env.gain.setValueAtTime(0.0001, at);
        env.gain.linearRampToValueAtTime(Math.max(0.0002, level), peak);
        env.gain.exponentialRampToValueAtTime(0.0001, end);
        stereo.pan.value = pan;

        osc1.connect(mix1).connect(filter);
        osc2.connect(mix2).connect(filter);
        filter.connect(env).connect(stereo).connect(oudBody);
        osc1.start(at); osc1.stop(end);
        osc2.start(at); osc2.stop(end);
        // Subtle risha (plectrum) transient
        noiseHit(at, 0.009, level * 0.24, 2150, 1.8, pan);
      }

      function oudNote(ev) {
        const at = ev.at - musicOffset;
        if (at + ev.dur < 0 || at >= sc.duration) return;
        const freq = semiHz(ev.semi);
        const graceFreq = ev.graceSemi !== undefined ? semiHz(ev.graceSemi) : 0;
        const baseLv = (ev.level ?? 0.9) * (isStory ? 0.145 : 0.16);
        if (!ev.neyOnly) {
          if (ev.tremolo && ev.dur >= 0.24) {
            // Authentic Syrian Oud fardash (rapid plectrum tremolo on sustained climax notes)
            const step = 0.068, count = Math.max(2, Math.floor((ev.dur * 0.78) / step));
            for (let i = 0; i < count; i++) {
              const st = at + i * step;
              const swell = i === 0 ? 1.0 : (0.52 + 0.24 * Math.sin((i / count) * Math.PI));
              oudStroke(st, i === count - 1 ? ev.dur * 0.65 : step * 2.1, freq, baseLv * swell, -0.14, i === 0 ? graceFreq : 0);
            }
          } else {
            oudStroke(at, ev.dur * 1.25, freq, baseLv, -0.14, graceFreq);
          }
          if (ev.octave) {
            oudStroke(at + 0.008, ev.dur * 1.3, semiHz(ev.semi - 12), baseLv * 0.58, 0.08, 0);
          }
        }
        if (ev.ney || ev.neyOnly) {
          neyNote(at, ev.dur, freq, (ev.level ?? 0.9) * (ev.neyOnly ? 0.105 : (isStory ? 0.095 : 0.088)), graceFreq);
        }
      }

      function neyNote(at, dur, freq, level, graceFreq = 0) {
        if (at >= sc.duration || at + dur <= 0 || dur <= 0.04) return;
        const t0 = Math.max(0, at), end = Math.min(sc.duration, at + dur + 0.08);
        if (end <= t0 + 0.02) return;
        const osc1 = ctx.createOscillator(), osc2 = ctx.createOscillator();
        const mix1 = ctx.createGain(), mix2 = ctx.createGain();
        const filter = ctx.createBiquadFilter(), env = ctx.createGain(), stereo = ctx.createStereoPanner();
        osc1.type = 'triangle';
        osc2.type = isStory ? 'sine' : 'sawtooth'; // Storybook: pure breathy reed Ney; Classic: Ney + lush Oriental strings
        if (!isStory) osc2.detune.value = -5;
        mix1.gain.value = 0.72;
        mix2.gain.value = isStory ? 0.30 : 0.34;
        const f2 = isStory ? freq * 2 : freq;
        if (graceFreq > 0 && t0 === at && t0 + 0.055 < end) {
          osc1.frequency.setValueAtTime(graceFreq, t0);
          osc1.frequency.exponentialRampToValueAtTime(freq, t0 + 0.055);
          osc2.frequency.setValueAtTime(isStory ? graceFreq * 2 : graceFreq, t0);
          osc2.frequency.exponentialRampToValueAtTime(f2, t0 + 0.055);
        } else {
          osc1.frequency.setValueAtTime(freq, t0);
          osc2.frequency.setValueAtTime(f2, t0);
        }
        // Expressive delayed Levantine vibrato
        if (end - t0 > 0.18) {
          const vib = ctx.createOscillator(), vibGain = ctx.createGain();
          vib.type = 'sine';
          vib.frequency.value = 5.4;
          vibGain.gain.setValueAtTime(0.001, t0);
          vibGain.gain.linearRampToValueAtTime(freq * 0.0095, Math.min(end, t0 + 0.14));
          vib.connect(vibGain);
          vibGain.connect(osc1.frequency);
          vibGain.connect(osc2.frequency);
          vib.start(t0); vib.stop(end);
        }
        filter.type = 'lowpass';
        filter.Q.value = 1.15;
        filter.frequency.value = Math.min(5400, freq * (isStory ? 3.1 : 3.8));
        const atk = Math.min(end - 0.01, t0 + 0.055);
        const rel = Math.max(atk, end - 0.09);
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(Math.max(0.0002, level), atk);
        env.gain.setValueAtTime(Math.max(0.0002, level * 0.86), rel);
        env.gain.exponentialRampToValueAtTime(0.0001, end);
        stereo.pan.value = 0.18;

        osc1.connect(mix1).connect(filter);
        osc2.connect(mix2).connect(filter);
        filter.connect(env).connect(stereo).connect(musicBus);
        osc1.start(t0); osc1.stop(end);
        osc2.start(t0); osc2.stop(end);
        // Gentle airy reed breath whisper
        noiseHit(t0, Math.min(0.22, end - t0), level * (isStory ? 0.16 : 0.10), Math.min(4800, freq * 2.2), 3.6, 0.18);
      }

      function qanunSweep(q) {
        const semis = q.semis || [];
        for (let i = 0; i < semis.length; i++) {
          const at = (q.at - musicOffset) + i * (q.spacing ?? 0.04);
          if (at < 0 || at >= sc.duration) continue;
          const freq = semiHz(semis[i]);
          const end = Math.min(sc.duration, at + (q.dur ?? 0.9));
          const pan = -0.34 + 0.68 * (i / Math.max(1, semis.length - 1));
          const lv = (q.level ?? 0.8) * (isStory ? 0.062 : 0.072) * (0.85 + 0.25 * (i / Math.max(1, semis.length - 1)));
          const osc1 = ctx.createOscillator(), osc2 = ctx.createOscillator();
          const mix1 = ctx.createGain(), mix2 = ctx.createGain();
          const filter = ctx.createBiquadFilter(), env = ctx.createGain(), stereo = ctx.createStereoPanner();
          osc1.type = 'sawtooth'; osc1.frequency.setValueAtTime(freq, at);
          osc2.type = 'sine'; osc2.frequency.setValueAtTime(freq * 2, at);
          mix1.gain.value = 0.68; mix2.gain.value = 0.32;
          filter.type = 'lowpass'; filter.Q.value = 1.2;
          filter.frequency.setValueAtTime(Math.min(8500, freq * 8.5), at);
          filter.frequency.exponentialRampToValueAtTime(Math.min(4200, freq * 2.9), Math.min(end, at + 0.12));
          env.gain.setValueAtTime(0.0001, at);
          env.gain.linearRampToValueAtTime(Math.max(0.0002, lv), Math.min(end, at + 0.004));
          env.gain.exponentialRampToValueAtTime(0.0001, end);
          stereo.pan.value = pan;
          osc1.connect(mix1).connect(filter);
          osc2.connect(mix2).connect(filter);
          filter.connect(env).connect(stereo).connect(musicBus);
          osc1.start(at); osc1.stop(end);
          osc2.start(at); osc2.stop(end);
        }
      }

      function darbukaAndRiq(p) {
        const at = p.at - musicOffset;
        if (at < 0 || at >= sc.duration) return;
        const lv = (p.level ?? 0.8) * (isStory ? 0.82 : 1.0);
        if (p.kind === 'dum') {
          // Deep resonant goblet-drum center bass stroke
          const end = Math.min(sc.duration, at + 0.23);
          const osc = ctx.createOscillator(), slap = ctx.createOscillator(), env = ctx.createGain(), slapEnv = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(172, at);
          osc.frequency.exponentialRampToValueAtTime(64, end);
          env.gain.setValueAtTime(0.0001, at);
          env.gain.linearRampToValueAtTime(0.19 * lv, Math.min(end, at + 0.005));
          env.gain.exponentialRampToValueAtTime(0.0001, end);
          osc.connect(env).connect(musicBus);
          osc.start(at); osc.stop(end);

          const sEnd = Math.min(sc.duration, at + 0.048);
          slap.type = 'triangle';
          slap.frequency.setValueAtTime(340, at);
          slap.frequency.exponentialRampToValueAtTime(118, sEnd);
          slapEnv.gain.setValueAtTime(0.0001, at);
          slapEnv.gain.linearRampToValueAtTime(0.065 * lv, Math.min(sEnd, at + 0.003));
          slapEnv.gain.exponentialRampToValueAtTime(0.0001, sEnd);
          slap.connect(slapEnv).connect(musicBus);
          slap.start(at); slap.stop(sEnd);
        } else if (p.kind === 'tak' || p.kind === 'ka') {
          // Crisp ceramic/metal rim slap ('tak') or light left-hand tap ('ka')
          const isTak = p.kind === 'tak';
          const end = Math.min(sc.duration, at + (isTak ? 0.056 : 0.038));
          const osc = ctx.createOscillator(), env = ctx.createGain(), stereo = ctx.createStereoPanner();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isTak ? 1140 : 940, at);
          osc.frequency.exponentialRampToValueAtTime(isTak ? 760 : 700, end);
          env.gain.setValueAtTime(0.0001, at);
          env.gain.linearRampToValueAtTime((isTak ? 0.082 : 0.048) * lv, Math.min(end, at + 0.003));
          env.gain.exponentialRampToValueAtTime(0.0001, end);
          stereo.pan.value = isTak ? 0.16 : -0.14;
          osc.connect(env).connect(stereo).connect(musicBus);
          osc.start(at); osc.stop(end);
          noiseHit(at, isTak ? 0.044 : 0.030, (isTak ? 0.105 : 0.062) * lv, isTak ? 3400 : 2850, 2.2, stereo.pan.value);
        } else if (p.kind === 'riq') {
          // Crisp brass tambourine zill jingle
          noiseHit(at, 0.078, 0.072 * lv, 6900, 3.0, -0.24, 'bandpass');
          const end = Math.min(sc.duration, at + 0.042);
          for (const zf of [5840, 7620]) {
            const zo = ctx.createOscillator(), ze = ctx.createGain(), zp = ctx.createStereoPanner();
            zo.type = 'sine'; zo.frequency.setValueAtTime(zf, at);
            ze.gain.setValueAtTime(0.0001, at);
            ze.gain.linearRampToValueAtTime(0.016 * lv, Math.min(end, at + 0.002));
            ze.gain.exponentialRampToValueAtTime(0.0001, end);
            zp.pan.value = -0.24;
            zo.connect(ze).connect(zp).connect(musicBus);
            zo.start(at); zo.stop(end);
          }
        } else if (p.kind === 'shimmer') {
          const dur = p.dur ?? 0.42, steps = Math.max(3, Math.floor(dur / 0.030));
          for (let i = 0; i < steps; i++) {
            const st = at + i * 0.030;
            if (st >= sc.duration) break;
            const envShape = Math.sin(((i + 0.5) / steps) * Math.PI);
            noiseHit(st, 0.045, 0.062 * lv * envShape, i % 2 === 0 ? 6500 : 8300, 3.2, -0.22 + (i % 2) * 0.44);
          }
        }
      }

      for (const b of score.bass || []) {
        const at = b.at - musicOffset;
        if (at >= 0 && at < sc.duration) {
          oudStroke(at, b.dur ?? 0.55, semiHz(b.semi), (b.level ?? 0.8) * (isStory ? 0.145 : 0.165), -0.06, 0);
        }
      }
      for (const m of score.melody || []) oudNote(m);
      for (const q of score.qanun || []) qanunSweep(q);
      for (const p of score.perc || []) darbukaAndRiq(p);
    } else {
      const scale = score.scale || [0, 2, 4, 5, 7, 9, 11], tonic = score.tonic ?? 60;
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

function muxEncodedAudio(muxer, chunk, meta, codec) {
  const description = meta?.decoderConfig?.description;
  if (codec === 'aac' && description) {
    const bytes = ArrayBuffer.isView(description)
      ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
      : new Uint8Array(description);
    // Some AAC encoders return an ES descriptor (tag 0x03) where mp4-muxer expects
    // a raw AudioSpecificConfig. Keep the muxer's AAC-LC config for the configured rate and channels.
    if (bytes[0] === 0x03) {
      muxer.addAudioChunk(chunk);
      return;
    }
  }
  muxer.addAudioChunk(chunk, meta);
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
    const aenc = new AudioEncoder({ output: (chunk, meta) => muxEncodedAudio(muxer, chunk, meta, aCfg.mux), error: e => { encErr = e; } });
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
