// studio/voice-over.js: opening and outro sounds, microphone voice-over recording, and WebVTT transcripts.
//
//   sc.openingSound / sc.outroSound   an id in SOUND_LIBRARY: its first SOUND_CLIP.len seconds are faded in at the very
//                                     start / end of the video. addSoundFile(file) registers a file the user uploads.
//   sc.voiceTake                      { pcm: Float32Array (mono, 48 kHz, in video time), rate, introOffset, end, saved }
//                                     rate: the playback speed it was recorded at. The finished video shows the scene at
//                                     that speed (a studio intro keeps its own), so the voice is never sped up or slowed.
//   videoTime(sc, t) / sceneTime(sc, v)   scene time ↔ time in the finished video; the same unless the take has a rate
//   sceneSoundtrack(sc)               everything the scene sounds like, mixed: its own audio + both sounds + the voice
//   new VoiceRecorder({...})          microphone → take. The microphone's sample count is the clock: the player shows the
//                                     frame at recorder.time, so voice and picture cannot drift, whatever the frame rate.
//   sceneVTT(sc)                      the scene's narration as a WebVTT transcript
const VOICE_SR = 48000;
const SOUND_CLIP = { len: 4, fadeIn: 1, fadeOut: .8 };
const SOUND_LIBRARY = { whiteboard: { label: 'The Whiteboard Session', src: 'assets/audio/whiteboard_session.mp3' } };

async function _soundClip(bytes) {                                      // first seconds of an audio file, 48 kHz stereo
  const buf = await new OfflineAudioContext(2, 1, VOICE_SR).decodeAudioData(bytes);
  const n = Math.min(buf.length, Math.round(SOUND_CLIP.len * VOICE_SR)), ch = c => buf.getChannelData(Math.min(c, buf.numberOfChannels - 1)).slice(0, n);
  if (!n) throw new Error('the audio file is empty');
  return { L: ch(0), R: ch(1) };
}
async function addSoundFile(file) {
  let clip; try { clip = await _soundClip(await file.arrayBuffer()); } catch { throw new Error(`"${file.name}" is not an audio file this browser can read`); }
  const id = `file${Object.keys(SOUND_LIBRARY).length}`;
  SOUND_LIBRARY[id] = { label: file.name, clip: Promise.resolve(clip), uploaded: true };
  return id;
}
function soundClip(id) {
  const s = SOUND_LIBRARY[id];
  return s.clip ??= fetch(s.src).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }).then(_soundClip).catch(e => { s.clip = null; throw e; });
}

const videoTime = (sc, t) => { const r = sc.voiceTake?.rate ?? 1, i = sc.introOffset || 0; return t <= i ? t : i + (t - i) / r; };
const sceneTime = (sc, v) => { const r = sc.voiceTake?.rate ?? 1, i = sc.introOffset || 0; return v <= i ? v : i + (v - i) * r; };
const videoDuration = sc => videoTime(sc, sc.duration);

// The scene with its sound events moved to video time. Notes, words and page turns keep their own speed and pitch.
function retimedForAudio(sc) {
  const r = sc.voiceTake?.rate ?? 1; if (r === 1) return sc;
  const move = list => list?.map(e => ({ ...e, at: e.at / r }));               // body time: a studio intro is added by the synthesizer
  return { ...sc, duration: videoDuration(sc), dialogue: move(sc.dialogue), _pageTurns: _scenePageTurnEvents(sc).map(e => ({ ...e, at: videoTime(sc, e.at) })),
    music: sc.music && { ...sc.music, sections: move(sc.music.sections), cues: move(sc.music.cues) } };
}

const sceneHasExtras = sc => Boolean(sc && (sc.openingSound || sc.outroSound || sc.voiceTake));

// Keep a take aligned with the body of the scene when a studio intro is added, removed or changed after recording.
function fitVoiceTake(sc) {
  const t = sc.voiceTake, len = Math.ceil(videoDuration(sc) * VOICE_SR), intro = sc.introOffset || 0, shift = Math.round((intro - t.introOffset) * VOICE_SR);
  if (shift || t.pcm.length !== len) {
    const pcm = new Float32Array(len), from = Math.max(0, -shift), at = Math.max(0, shift);
    pcm.set(t.pcm.subarray(from, from + Math.max(0, len - at)), at);
    Object.assign(t, { pcm, introOffset: intro, end: Math.max(0, Math.min(videoDuration(sc), t.end + shift / VOICE_SR)) });
  }
  return t;
}

// In video time: videoDuration(sc) long.
async function sceneSoundtrack(sc, SR = VOICE_SR, warnings = []) {
  if (SR !== VOICE_SR) throw new Error(`sceneSoundtrack renders at ${VOICE_SR} Hz`);
  const base = await sceneBaseAudio(retimedForAudio(sc), videoDuration(sc), SR, warnings), { L, R } = base;
  const add = async (id, atEnd) => {
    let c; try { c = await soundClip(id); }
    catch (e) { warnings.push(`sound "${SOUND_LIBRARY[id].label}" left out (${location.protocol === 'file:' ? 'open the studio with npm run studio' : e.message})`); return; }
    const n = Math.min(c.L.length, L.length), at = atEnd ? L.length - n : 0, fi = Math.min(n / 2, SOUND_CLIP.fadeIn * SR), fo = Math.min(n / 2, SOUND_CLIP.fadeOut * SR);
    for (let i = 0; i < n; i++) {
      const k = Math.min(1, i / fi, (n - 1 - i) / fo), g = .5 - .5 * Math.cos(Math.PI * k);
      L[at + i] += c.L[i] * g; R[at + i] += c.R[i] * g;
    }
  };
  if (sc.openingSound) await add(sc.openingSound, false);
  if (sc.outroSound) await add(sc.outroSound, true);
  if (sc.voiceTake) { const v = fitVoiceTake(sc).pcm, n = Math.min(v.length, L.length); for (let i = 0; i < n; i++) { L[i] += v[i]; R[i] += v[i]; } }
  for (const ch of [L, R]) for (let i = 0; i < ch.length; i++) ch[i] = Math.max(-1, Math.min(1, ch[i]));
  const out = new AudioBuffer({ numberOfChannels: 2, length: L.length, sampleRate: SR });
  out.copyToChannel(L, 0); out.copyToChannel(R, 1);
  return out;
}

// ---------- microphone ----------
const _CAPTURE_WORKLET = `registerProcessor('voice-capture', class extends AudioWorkletProcessor {
  constructor() { super(); this.on = false; this.gen = 0; this.buf = new Float32Array(1024); this.n = 0; this.peak = 0; this.q = 0;
    this.port.onmessage = e => { if (e.data.on) this.n = 0; else this.flush(); this.on = e.data.on; this.gen = e.data.gen; }; }
  flush() { if (this.n) this.port.postMessage({ gen: this.gen, pcm: this.buf.slice(0, this.n) }); this.n = 0; }
  process([input]) {
    const chans = input.length, len = chans ? input[0].length : 128;
    for (let i = 0; i < len; i++) {
      let v = 0; for (let c = 0; c < chans; c++) v += input[c][i] / chans;
      this.peak = Math.max(this.peak, Math.abs(v));
      if (this.on) { this.buf[this.n++] = v; if (this.n === this.buf.length) this.flush(); }
    }
    if (++this.q % 16 === 0) { this.port.postMessage({ peak: this.peak }); this.peak = 0; }
    return true;
  }
});`;

async function listMicrophones() {                                      // [{ id, label }]; labels stay empty until the user allows the microphone
  const all = await navigator.mediaDevices?.enumerateDevices?.() ?? [];
  return all.filter(d => d.kind === 'audioinput' && d.deviceId && !['default', 'communications'].includes(d.deviceId)).map(d => ({ id: d.deviceId, label: d.label }));
}
async function openMicrophone(id) {                                     // id '' = the system default; also the fallback when the chosen one is gone
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This page cannot use a microphone. Open the studio with npm run studio, in Chrome or Edge');
  const get = deviceId => navigator.mediaDevices.getUserMedia({ audio: { ...(deviceId ? { deviceId: { exact: deviceId } } : {}), echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
  try {
    try { return { stream: await get(id), fellBack: false }; }
    catch (e) { if (!id || !['OverconstrainedError', 'NotFoundError'].includes(e.name)) throw e; return { stream: await get(''), fellBack: true }; }
  } catch (e) {
    throw new Error({ NotAllowedError: 'Microphone access was blocked. Allow it from the icon in the address bar, then try again',
      NotFoundError: 'No microphone found', NotReadableError: 'Another program is using the microphone' }[e.name] || `Microphone error: ${e.message}`);
  }
}

class VoiceRecorder {
  // take: { pcm }; onTime() after new samples, onLevel(peak 0..1), onEnd() when the take is full, onLost() if the microphone disappears
  constructor({ take, onTime, onLevel, onEnd, onLost }) { Object.assign(this, { take, onTime, onLevel, onEnd, onLost, pos: 0, gen: 0, on: false, ctx: null, stream: null, deviceId: null }); }
  get time() { return this.pos / VOICE_SR; }
  get live() { return Boolean(this.stream?.getAudioTracks().some(t => t.readyState === 'live')); }
  async open(deviceId = '') {
    this.release();
    const { stream, fellBack } = await openMicrophone(deviceId);
    this.stream = stream; this.deviceId = deviceId;
    try {
      const ctx = this.ctx = new AudioContext({ sampleRate: VOICE_SR, latencyHint: 'interactive' });
      const url = URL.createObjectURL(new Blob([_CAPTURE_WORKLET], { type: 'text/javascript' }));
      try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
      const node = this.node = new AudioWorkletNode(ctx, 'voice-capture'), mute = ctx.createGain(); mute.gain.value = 0;
      ctx.createMediaStreamSource(stream).connect(node).connect(mute).connect(ctx.destination);       // muted: only keeps the graph running
      node.port.onmessage = e => e.data.pcm ? this.write(e.data) : this.onLevel?.(e.data.peak);
      stream.getAudioTracks()[0].onended = () => { if (this.stream === stream) this.onLost?.(); };
      await ctx.resume();
    } catch (e) { this.release(); throw e; }
    return { fellBack };
  }
  write({ gen, pcm }) {
    if (gen !== this.gen || this.pos >= this.take.pcm.length) return;                     // samples from before a seek
    const out = this.take.pcm, n = Math.min(pcm.length, out.length - this.pos);
    for (let i = 0; i < n; i++, this.seg++) out[this.pos + i] = this.seg < 240 ? pcm[i] * this.seg / 240 : pcm[i];   // 5 ms ramp: no click where a segment starts
    this.pos += n; this.take.end = Math.max(this.take.end, this.time); this.take.saved = false;
    this.onTime?.();
    if (this.pos >= out.length) { this.pause(); this.onEnd?.(); }
  }
  start() { this.on = true; this.seg = 0; this.node.port.postMessage({ on: true, gen: ++this.gen }); }
  pause() { if (this.on) this.node?.port.postMessage({ on: false, gen: this.gen }); this.on = false; }
  seek(t) { const on = this.on; this.pause(); this.gen++; this.pos = Math.max(0, Math.min(this.take.pcm.length, Math.round(t * VOICE_SR))); if (on) this.start(); }
  release() { this.on = false; this.gen++; const s = this.stream; this.stream = null; s?.getTracks().forEach(t => t.stop()); this.ctx?.close().catch(() => {}); this.ctx = this.node = null; }
}

// ---------- transcript ----------
// The narration, word for word, at its cue times. Long lines become several cues, cut near punctuation where possible.
function sceneVTT(sc) {
  if (!sc.narration?.length) return null;
  const time = t => { const ms = Math.round(t * 1000), p = (n, w = 2) => String(n).padStart(w, '0'); return `${p(Math.floor(ms / 36e5))}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`; };
  const out = ['WEBVTT', ''], off = sc.introOffset || 0; let n = 0;
  for (const l of sc.narration) {
    const words = l.text.replace(/[*_`]/g, '').trim().split(/\s+/), chars = words.join(' ').length, parts = Math.ceil(chars / 84);
    const cuts = [0];
    for (let p = 1; p < parts; p++) {
      let best = null, len = 0;
      for (let i = 0; i < words.length - 1; i++) {
        len += words[i].length + 1; if (i + 1 <= cuts[p - 1]) continue;
        const cost = Math.abs(len - chars * p / parts) - (/[.?!:;]$/.test(words[i]) ? 16 : /,$/.test(words[i]) ? 10 : 0);
        if (!best || cost < best.cost) best = { cost, i: i + 1 };
      }
      if (best) cuts.push(best.i);
    }
    cuts.push(words.length);
    for (let p = 0; p + 1 < cuts.length; p++) {
      const at = k => videoTime(sc, off + l.at + l.dur * cuts[k] / words.length);
      out.push(String(++n), `${time(at(p))} --> ${time(at(p + 1))}`, words.slice(cuts[p], cuts[p + 1]).join(' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), '');
    }
  }
  return new Blob([out.join('\n')], { type: 'text/vtt' });
}
