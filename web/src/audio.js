// Tiny WebAudio synthesizer. No audio files: every effect is generated.
// The context is created lazily on the first user gesture (browser policy).
import { STORAGE_KEY, LEGACY_STORAGE_KEY } from './config.js';
import { platform } from './platform.js';

// A 0.1 s silent WAV, built at runtime (no asset file). Playing it through an
// <audio> element on a user gesture switches iOS's audio session from
// "ambient" (silenced by the ring/silent switch) to "playback", which is the
// only way Web Audio output gets past that switch. The native shell skips it
// on purpose: there the game stays ambient and respects the switch.
function silentWavUrl() {
  const rate = 8000, samples = 800;
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + samples, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, 'data'); v.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

export const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);

class Synth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuf = null;
    this.silentEl = null;
    this.sessionPrimed = false;
    // Sound although the phone's ring/silent switch says silent. A browser always tries (the silent <audio> element
    // below); in the app it is the player's setting (setThroughSilent), and off means the switch mutes the game.
    this.throughSilent = !platform.isNative;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      // iOS suspends ("interrupts") the context in the background; the next
      // gesture will resume it and re-prime the media session.
      this.sessionPrimed = false;
      if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    });
    try {
      const saved = JSON.parse(platform.storage.get(STORAGE_KEY + '.audio') || platform.storage.get(LEGACY_STORAGE_KEY + '.audio') || '{}');
      this.muted = !!saved.muted;
    } catch (_) { /* ignore */ }
  }

  // Must be called from inside a user-gesture handler (touchend / click /
  // keyup count on iOS; touchstart alone does not). Safe to call repeatedly.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      // 1 second of white noise, reused by every noisy effect.
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    // 'suspended' before the first gesture, 'interrupted' after backgrounding on iOS.
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
      // The classic iOS unlock: start an empty buffer inside the gesture.
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.ctx.createBuffer(1, 1, 22050);
        src.connect(this.ctx.destination);
        src.start(0);
      } catch (_) { /* ignore */ }
    }
    if (this.throughSilent) this.primeSession();
  }

  // The app's setting "sound in silent mode". WebKit decides the audio session by what plays: Web Audio alone is
  // 'ambient' (the silent switch mutes it, another app's music plays on), a playing <audio> element makes it
  // 'playback' (it sounds whatever the switch says, and another app's music stops). Where WebKit lets the page say
  // which it wants (navigator.audioSession, iOS 16.4 on), it is told as well.
  setThroughSilent(on) {
    this.throughSilent = !!on;
    try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'ambient'; } catch (_) { /* ignore */ }
    if (on) { this.sessionPrimed = false; if (this.ctx) this.primeSession(); }
    else if (this.silentEl) { try { this.silentEl.pause(); } catch (_) { /* ignore */ } this.sessionPrimed = false; }
  }

  primeSession() {
    if (this.sessionPrimed) return;
    try {
      if (!this.silentEl) {
        this.silentEl = document.createElement('audio');
        this.silentEl.src = silentWavUrl();
        this.silentEl.setAttribute('playsinline', '');
        this.silentEl.preload = 'auto';
      }
      const p = this.silentEl.play();
      if (p && p.then) p.then(() => { this.sessionPrimed = true; }).catch(() => {});
    } catch (_) { /* ignore */ }
  }

  get running() { return !!this.ctx && this.ctx.state === 'running'; }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
    try { platform.storage.set(STORAGE_KEY + '.audio', JSON.stringify({ muted: m })); } catch (_) { /* ignore */ }
  }
  toggleMute() { this.setMuted(!this.muted); return this.muted; }

  get ready() { return !!this.ctx && !this.muted; }

  // Helpers -------------------------------------------------------------
  tone({ type = 'sine', freq = 440, to = null, dur = 0.2, vol = 0.3, attack = 0.005, slide = 'exp', delay = 0 }) {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (to != null) {
      if (slide === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
      else o.frequency.linearRampToValueAtTime(to, t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  noise({ dur = 0.2, vol = 0.2, filter = 'lowpass', freq = 1000, to = null, q = 1, delay = 0 }) {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t0);
    if (to != null) f.frequency.exponentialRampToValueAtTime(Math.max(10, to), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t0);
    s.stop(t0 + dur + 0.05);
  }

  // The weather's two beds of noise (weather.js): rain, a hiss, and wind, a low rush that rises in a gust, each
  // at a level 0..1. Made when one is first asked for and left running, silent while there is no weather.
  weather(rain, wind) {
    if (!this.ctx) return;
    if (!this.wx) {
      if (rain <= 0 && wind <= 0) return;
      const bed = (type, freq, q) => {
        const s = this.ctx.createBufferSource();
        s.buffer = this.noiseBuf; s.loop = true;
        const f = this.ctx.createBiquadFilter();
        f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = this.ctx.createGain();
        g.gain.value = 0;
        s.connect(f).connect(g).connect(this.master);
        s.start();
        return { f, g };
      };
      this.wx = { rain: bed('highpass', 2400, 0.5), wind: bed('bandpass', 280, 0.8) };
    }
    const t = this.ctx.currentTime;
    this.wx.rain.g.gain.setTargetAtTime(0.06 * rain, t, 0.5);
    this.wx.wind.g.gain.setTargetAtTime(0.12 * wind, t, 0.25);
    this.wx.wind.f.frequency.setTargetAtTime(240 + 560 * wind, t, 0.3);
  }
  // Thunder after sheet lightning: a crack, then a long low roll.
  thunder() {
    this.noise({ dur: 0.22, vol: 0.16, filter: 'lowpass', freq: 1200, to: 240, delay: 0.3 });
    this.noise({ dur: 1.8, vol: 0.28, filter: 'lowpass', freq: 200, to: 45, q: 0.6, delay: 0.38 });
  }

  // Effects --------------------------------------------------------------
  // Haptics ride on the events (before the tones, so they play when muted);
  // in a browser platform.haptic() is a no-op. Landings and pickups are light
  // taps, a combo makes a landing firmer, like the pitch; hits are hard, the
  // boost a rush.
  bounce(combo = 0) {
    platform.haptic('bounce', 0.6 + Math.min(combo, 12) / 30);
    const base = 300 + Math.min(combo, 12) * 18;
    this.tone({ type: 'triangle', freq: base, to: base * 2.2, dur: 0.16, vol: 0.22 });
    this.tone({ type: 'sine', freq: base * 0.5, to: base * 0.8, dur: 0.12, vol: 0.18 });
  }
  weakBounce() {
    platform.haptic('soft');
    this.tone({ type: 'triangle', freq: 240, to: 380, dur: 0.14, vol: 0.18 });
    this.noise({ dur: 0.25, vol: 0.12, filter: 'bandpass', freq: 1800, to: 600, q: 0.7 });
  }
  spring() {
    platform.haptic('spring');
    this.tone({ type: 'square', freq: 320, to: 1100, dur: 0.28, vol: 0.12 });
    this.tone({ type: 'sine', freq: 500, to: 1600, dur: 0.3, vol: 0.2 });
  }
  boost() {
    platform.haptic('boost');
    this.noise({ dur: 0.35, vol: 0.25, filter: 'bandpass', freq: 600, to: 4000, q: 1.2 });
    this.tone({ type: 'sine', freq: 420, to: 1300, dur: 0.3, vol: 0.14 });
  }
  boostEmpty() {
    this.tone({ type: 'square', freq: 200, to: 150, dur: 0.1, vol: 0.06 });
  }
  crumble() {
    this.noise({ dur: 0.35, vol: 0.3, filter: 'lowpass', freq: 2500, to: 300, q: 0.5 });
    this.tone({ type: 'square', freq: 140, to: 60, dur: 0.2, vol: 0.08 });
  }
  poof(soft = false) {
    // a cloud landing: a soft airy thump, rounder than the branch bounce
    platform.haptic('soft');
    this.noise({ dur: soft ? 0.22 : 0.18, vol: soft ? 0.16 : 0.2, filter: 'lowpass', freq: 1400, to: 300, q: 0.6 });
    this.tone({ type: 'sine', freq: soft ? 220 : 280, to: soft ? 300 : 420, dur: 0.14, vol: soft ? 0.1 : 0.14 });
  }
  dissolve() {
    // a wispy cloud coming apart
    this.noise({ dur: 0.45, vol: 0.2, filter: 'bandpass', freq: 2200, to: 700, q: 0.8 });
  }
  paper() {
    // landing on a paper lantern: a soft thump with a crackle
    platform.haptic('soft');
    this.noise({ dur: 0.16, vol: 0.18, filter: 'lowpass', freq: 900, to: 250, q: 0.7 });
    this.noise({ dur: 0.08, vol: 0.07, filter: 'highpass', freq: 3000, delay: 0.02 });
    this.tone({ type: 'sine', freq: 190, to: 280, dur: 0.12, vol: 0.1 });
  }
  wings() {
    // a stork beating its wings as it comes in
    for (let i = 0; i < 3; i++) this.noise({ dur: 0.14, vol: 0.1, filter: 'bandpass', freq: 500, to: 250, q: 1.2, delay: i * 0.22 });
  }
  squawk() {
    platform.haptic('soft');   // the stork catches him
    this.tone({ type: 'sawtooth', freq: 760, to: 420, dur: 0.12, vol: 0.1 });
    this.tone({ type: 'sawtooth', freq: 680, to: 380, dur: 0.14, vol: 0.09, delay: 0.14 });
  }
  whoosh() {
    // entering an updraft: a soft rising rush of air
    this.noise({ dur: 0.5, vol: 0.18, filter: 'bandpass', freq: 400, to: 1800, q: 0.7 });
  }
  snip() {
    // the scissors closing on the braid: two metallic clicks
    for (let i = 0; i < 2; i++) {
      this.noise({ dur: 0.03, vol: 0.2, filter: 'highpass', freq: 4000, delay: i * 0.12 });
      this.tone({ type: 'square', freq: 2600 - i * 400, to: 1900, dur: 0.07, vol: 0.06, delay: i * 0.12 });
    }
  }
  braidFall() {
    // the cut braid dropping away: a long falling whoosh and a soft thud
    this.noise({ dur: 0.9, vol: 0.22, filter: 'bandpass', freq: 1600, to: 180, q: 0.7 });
    this.tone({ type: 'sine', freq: 180, to: 60, dur: 0.5, vol: 0.14, delay: 0.5 });
  }
  creak() {
    // a window guard rising behind the sill: a visor's squeal and a knock
    this.tone({ type: 'sawtooth', freq: 900, to: 1400, dur: 0.16, vol: 0.045, slide: 'linear' });
    this.noise({ dur: 0.06, vol: 0.1, filter: 'lowpass', freq: 600 });
  }
  grab() {
    // the arm shooting out: a quick whoosh and a jingle of mail
    this.noise({ dur: 0.2, vol: 0.2, filter: 'bandpass', freq: 500, to: 2200, q: 1 });
    this.noise({ dur: 0.1, vol: 0.07, filter: 'highpass', freq: 5000, delay: 0.12 });
  }
  grunt() {
    // a guard winding up: a short low "hup"
    this.tone({ type: 'sawtooth', freq: 170, to: 110, dur: 0.14, vol: 0.12 });
    this.noise({ dur: 0.08, vol: 0.06, filter: 'bandpass', freq: 700, q: 1.5 });
  }
  clank() {
    // a pogo on a helmet
    platform.haptic('clank');
    this.tone({ type: 'square', freq: 1100, to: 420, dur: 0.16, vol: 0.12 });
    this.noise({ dur: 0.12, vol: 0.18, filter: 'highpass', freq: 2500 });
    this.tone({ type: 'sine', freq: 300, to: 120, dur: 0.2, vol: 0.14 });
  }
  rattle() {
    // a flowerpot wobbling on the railing
    for (let i = 0; i < 4; i++) this.tone({ type: 'square', freq: 900 + (i % 2) * 150, dur: 0.04, vol: 0.07, delay: i * 0.16 });
  }
  shatter() {
    this.noise({ dur: 0.22, vol: 0.28, filter: 'highpass', freq: 1800 });
    this.tone({ type: 'sine', freq: 1400, to: 500, dur: 0.18, vol: 0.1 });
    this.noise({ dur: 0.3, vol: 0.12, filter: 'lowpass', freq: 800, to: 200, delay: 0.03 });
  }
  thunderWarn() {
    // a low rumble while the storm cloud charges
    this.noise({ dur: 0.9, vol: 0.22, filter: 'lowpass', freq: 160, to: 70, q: 0.8 });
    this.tone({ type: 'sine', freq: 55, to: 40, dur: 0.8, vol: 0.12 });
  }
  thunderCrack() {
    this.noise({ dur: 0.08, vol: 0.32, filter: 'highpass', freq: 1800 });
    this.noise({ dur: 0.5, vol: 0.3, filter: 'lowpass', freq: 900, to: 120, q: 0.6, delay: 0.03 });
    this.tone({ type: 'sine', freq: 110, to: 38, dur: 0.45, vol: 0.2, delay: 0.03 });
  }
  bonk() {
    platform.haptic('bonk');
    this.tone({ type: 'sine', freq: 140, to: 50, dur: 0.22, vol: 0.4 });
    this.noise({ dur: 0.08, vol: 0.2, filter: 'lowpass', freq: 900 });
  }
  stomp(haptic = true) {
    if (haptic) platform.haptic('stomp');
    this.tone({ type: 'square', freq: 260, to: 90, dur: 0.14, vol: 0.14 });
    this.noise({ dur: 0.12, vol: 0.15, filter: 'bandpass', freq: 500, q: 2 });
  }
  hurt() {
    platform.haptic('hurt');
    this.tone({ type: 'sawtooth', freq: 400, to: 90, dur: 0.35, vol: 0.18 });
    this.noise({ dur: 0.25, vol: 0.2, filter: 'highpass', freq: 800 });
  }
  pickup(haptic = true) {
    if (haptic) platform.haptic('bounce', 0.8);
    this.tone({ type: 'sine', freq: 880, dur: 0.1, vol: 0.18 });
    this.tone({ type: 'sine', freq: 1320, dur: 0.18, vol: 0.18, delay: 0.07 });
  }
  lantern() {
    platform.haptic('bounce', 1);
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.35, vol: 0.14, delay: i * 0.06 }));
  }
  heart() {
    platform.haptic('bounce', 1);
    [659, 784, 988, 1319].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 0.3, vol: 0.16, delay: i * 0.08 }));
  }
  // A bat waking under its branch: two thin squeaks.
  squeak() {
    this.tone({ type: 'square', freq: 2900, to: 3600, dur: 0.05, vol: 0.04 });
    this.tone({ type: 'square', freq: 3200, to: 4200, dur: 0.06, vol: 0.04, delay: 0.08 });
  }
  // The flock announced: a scatter of calls coming nearer.
  flockWarn() {
    for (let i = 0; i < 7; i++) this.tone({ type: 'sawtooth', freq: 1500 + (i % 3) * 260, to: 1100 + (i % 2) * 300, dur: 0.07, vol: 0.03 + i * 0.006, delay: i * 0.16 });
  }
  // Many wings: the stream arriving, or the prince bursting through it.
  flockWings() {
    for (let i = 0; i < 5; i++) this.noise({ dur: 0.1, vol: 0.09, filter: 'bandpass', freq: 700, to: 320, q: 1.1, delay: i * 0.07 });
  }
  // Turned back by the birds: a soft thump and an indignant call.
  flockTurn() {
    platform.haptic('soft');
    this.noise({ dur: 0.1, vol: 0.16, filter: 'lowpass', freq: 700 });
    this.tone({ type: 'sawtooth', freq: 1300, to: 900, dur: 0.1, vol: 0.07 });
    this.tone({ type: 'sawtooth', freq: 1500, to: 1000, dur: 0.1, vol: 0.06, delay: 0.1 });
  }
  // A string of lights brushed in passing: one soft bell, the string's own
  // step of a pentatonic scale, so a climb past several plays a little tune.
  chime(step = 0) {
    const f = [1047, 1175, 1319, 1568, 1760][((step % 5) + 5) % 5];
    this.tone({ type: 'sine', freq: f, dur: 0.5, vol: 0.07 });
    this.tone({ type: 'triangle', freq: f * 2, dur: 0.22, vol: 0.025 });
  }
  // Sleigh bells (Christmas: the sleigh that crosses the moon, a string of lights brushed in passing): a run of
  // bright little strokes, each a few high partials and a breath of noise, not quite even in time or strength.
  jingle(strokes = 6, vol = 1) {
    for (let i = 0; i < strokes; i++) {
      const delay = i * 0.13 + (i % 2) * 0.025, v = vol * (0.55 + 0.45 * ((i * 7) % 3) / 2);
      this.tone({ type: 'triangle', freq: 3520, dur: 0.09, vol: 0.035 * v, delay });
      this.tone({ type: 'sine', freq: 4699, dur: 0.07, vol: 0.025 * v, delay });
      this.tone({ type: 'square', freq: 5920, dur: 0.03, vol: 0.008 * v, delay });
      this.noise({ dur: 0.04, vol: 0.02 * v, filter: 'highpass', freq: 7000, delay });
    }
  }
  // The bell inside the tower, rung by a landing: a strike and its long hum.
  bell() {
    platform.haptic('spring');
    this.tone({ type: 'sine', freq: 392, dur: 1.4, vol: 0.2 });
    this.tone({ type: 'sine', freq: 784, dur: 0.9, vol: 0.09 });
    this.tone({ type: 'triangle', freq: 1176, dur: 0.5, vol: 0.05 });
    this.tone({ type: 'square', freq: 1960, dur: 0.05, vol: 0.04 });
  }
  // A landing on a chandelier: its chains and candle cups clink.
  clink() {
    this.tone({ type: 'triangle', freq: 2100, dur: 0.08, vol: 0.04 });
    this.tone({ type: 'triangle', freq: 2640, dur: 0.1, vol: 0.03, delay: 0.05 });
  }
  // The spider's web: flown into (a soft stretch), a tug at it (a pluck, a
  // step higher each time), torn (a rip), and the spider setting out (ticks).
  webCatch() {
    platform.haptic('soft');
    this.tone({ type: 'sine', freq: 520, to: 260, dur: 0.22, vol: 0.14 });
    this.noise({ dur: 0.12, vol: 0.06, filter: 'highpass', freq: 3000 });
  }
  webTug(n = 1) {
    platform.haptic('bounce', 0.7);
    const f = 440 * Math.pow(1.26, n);
    this.tone({ type: 'triangle', freq: f, to: f * 1.5, dur: 0.09, vol: 0.14 });
    this.noise({ dur: 0.07, vol: 0.07, filter: 'highpass', freq: 2500 });
  }
  webTear() {
    platform.haptic('spring');
    this.noise({ dur: 0.22, vol: 0.16, filter: 'bandpass', freq: 3200, to: 900, q: 0.8 });
    this.tone({ type: 'triangle', freq: 700, to: 1400, dur: 0.14, vol: 0.1 });
  }
  skitter() { for (let i = 0; i < 5; i++) this.tone({ type: 'square', freq: 1700 + (i % 2) * 300, dur: 0.02, vol: 0.03, delay: i * 0.07 }); }
  // The witch's cat: a meow as it crouches, a hiss as it pounces, a yowl as it is sent off.
  meow() {
    this.tone({ type: 'sawtooth', freq: 620, to: 880, dur: 0.16, vol: 0.06, slide: 'lin' });
    this.tone({ type: 'sawtooth', freq: 880, to: 560, dur: 0.22, vol: 0.06, delay: 0.16, slide: 'lin' });
  }
  hiss() { this.noise({ dur: 0.22, vol: 0.14, filter: 'highpass', freq: 3200 }); }
  yowl() {
    platform.haptic('bounce', 0.8);
    this.tone({ type: 'sawtooth', freq: 900, to: 1500, dur: 0.12, vol: 0.09, slide: 'lin' });
    this.tone({ type: 'sawtooth', freq: 1500, to: 500, dur: 0.3, vol: 0.09, delay: 0.12, slide: 'lin' });
  }
  // The lights are out: a breath that takes the flames, a low note after it.
  lightsOut() {
    this.noise({ dur: 0.5, vol: 0.12, filter: 'bandpass', freq: 1400, to: 300, q: 0.8 });
    this.tone({ type: 'sine', freq: 196, to: 131, dur: 0.7, vol: 0.12, delay: 0.15 });
  }
  // A chandelier's candles catch: a small rush and a warm chord.
  candleLit() {
    platform.haptic('soft');
    this.noise({ dur: 0.16, vol: 0.08, filter: 'bandpass', freq: 900, to: 2600, q: 1 });
    for (const [f, d] of [[523, 0], [659, 0.05], [784, 0.1]]) this.tone({ type: 'triangle', freq: f, dur: 0.3, vol: 0.07, delay: d });
  }
  // Through a gate: the door's latch and creak, then a rising pair of notes.
  gate() {
    platform.haptic('spring');
    this.noise({ dur: 0.08, vol: 0.14, filter: 'lowpass', freq: 500 });
    this.tone({ type: 'sawtooth', freq: 140, to: 260, dur: 0.24, vol: 0.05, slide: 'lin' });
    this.tone({ type: 'triangle', freq: 523, dur: 0.16, vol: 0.12, delay: 0.3 });
    this.tone({ type: 'triangle', freq: 784, dur: 0.3, vol: 0.12, delay: 0.46 });
  }
  // A golden door: the latch, then gold answering, a run of bright notes up.
  goldDoor() {
    platform.haptic('spring');
    this.noise({ dur: 0.08, vol: 0.12, filter: 'lowpass', freq: 600 });
    [659, 784, 988, 1175, 1319, 1568, 1976].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.26, vol: 0.1, delay: 0.1 + i * 0.055 }));
    this.tone({ type: 'sine', freq: 2637, dur: 0.6, vol: 0.05, delay: 0.5 });
  }
  // The treasury's bubble takes him: two soft notes sliding up.
  bubble() {
    platform.haptic('soft');
    this.tone({ type: 'sine', freq: 392, to: 784, dur: 0.28, vol: 0.14, slide: 'exp' });
    this.tone({ type: 'sine', freq: 587, to: 1175, dur: 0.32, vol: 0.1, delay: 0.12, slide: 'exp' });
  }
  // And lets him go: a pop.
  bubblePop() {
    this.noise({ dur: 0.05, vol: 0.12, filter: 'highpass', freq: 2400 });
    this.tone({ type: 'sine', freq: 1320, to: 1980, dur: 0.07, vol: 0.12 });
  }
  // A piece of the hoard taken: bright notes up, one more the more it is worth.
  treasure(value = 3) {
    platform.haptic('bounce', 1);
    const notes = [1047, 1319, 1568, 2093].slice(0, value >= 10 ? 4 : value >= 5 ? 3 : 2);
    notes.forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.22, vol: 0.12, delay: i * 0.06 }));
    this.tone({ type: 'sine', freq: notes[notes.length - 1] * 2, dur: 0.3, vol: 0.04, delay: notes.length * 0.06 });
  }
  // A chest thrown open: the lid's knock, then coins ringing out.
  chest() {
    platform.haptic('spring');
    this.noise({ dur: 0.07, vol: 0.2, filter: 'lowpass', freq: 420 });
    for (let i = 0; i < 7; i++) this.tone({ type: 'square', freq: 1760 + (i % 3) * 330 + i * 90, dur: 0.05, vol: 0.05, delay: 0.05 + i * 0.045 });
    this.tone({ type: 'sine', freq: 1319, dur: 0.3, vol: 0.12, delay: 0.1 });
    this.tone({ type: 'sine', freq: 1976, dur: 0.4, vol: 0.1, delay: 0.2 });
  }
  // The great chained book: a thump of boards, then the spell in it.
  tome() {
    platform.haptic('spring');
    this.noise({ dur: 0.1, vol: 0.2, filter: 'lowpass', freq: 380 });
    for (let i = 0; i < 4; i++) this.tone({ type: 'triangle', freq: 392 * Math.pow(1.26, i), dur: 0.16, vol: 0.09, delay: 0.04 + i * 0.05 });
    this.tone({ type: 'sine', freq: 1568, dur: 0.4, vol: 0.05, delay: 0.24 });
  }
  // The bat swarm is coming: a flurry of squeaks.
  swarmWarn() { for (let i = 0; i < 6; i++) this.tone({ type: 'square', freq: 2300 + (i % 3) * 420, to: 3100 + (i % 2) * 500, dur: 0.05, vol: 0.04, delay: i * 0.09 }); }
  // The ghost: fading in (a soft rising "ooh"), popped by a pogo (a falling whoop).
  ghostIn() {
    this.tone({ type: 'sine', freq: 330, to: 520, dur: 0.5, vol: 0.07, attack: 0.15, slide: 'lin' });
    this.tone({ type: 'sine', freq: 495, to: 780, dur: 0.5, vol: 0.03, attack: 0.2, slide: 'lin' });
  }
  ghostPop() {
    this.tone({ type: 'sine', freq: 700, to: 180, dur: 0.3, vol: 0.14 });
    this.noise({ dur: 0.18, vol: 0.06, filter: 'lowpass', freq: 900 });
  }
  // A power-up starts: each has its own short motif.
  power(kind) {
    platform.haptic('spring');
    if (kind === 'star') {
      // a bright run up two octaves with a shimmer on top
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.22, vol: 0.15, delay: i * 0.05 }));
      this.tone({ type: 'sine', freq: 3136, dur: 0.5, vol: 0.05, delay: 0.3 });
    } else if (kind === 'cloak') {
      // a whisper and a whole-tone step down: gone
      this.noise({ dur: 0.5, vol: 0.14, filter: 'bandpass', freq: 3000, to: 500, q: 0.8 });
      [988, 880, 784, 698, 622].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 0.22, vol: 0.11, delay: i * 0.07 }));
    } else if (kind === 'spring') {
      // boing: two sweeps, the second higher
      this.tone({ type: 'square', freq: 180, to: 720, dur: 0.16, vol: 0.1 });
      this.tone({ type: 'sine', freq: 240, to: 960, dur: 0.18, vol: 0.18 });
      this.tone({ type: 'square', freq: 260, to: 1300, dur: 0.22, vol: 0.1, delay: 0.16 });
      this.tone({ type: 'sine', freq: 340, to: 1700, dur: 0.26, vol: 0.18, delay: 0.16 });
    } else if (kind === 'magnet') {
      // a hum that pulls upward, twice
      for (let i = 0; i < 2; i++) {
        this.tone({ type: 'sawtooth', freq: 110, to: 330, dur: 0.2, vol: 0.09, delay: i * 0.2, slide: 'linear' });
        this.tone({ type: 'sine', freq: 440, to: 1320, dur: 0.2, vol: 0.14, delay: i * 0.2 });
      }
    } else {
      // the feather: breath and three soft notes floating down
      this.noise({ dur: 0.6, vol: 0.1, filter: 'bandpass', freq: 1200, to: 2600, q: 0.6 });
      [1319, 1047, 880].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 0.4, vol: 0.12, delay: i * 0.12 }));
    }
  }
  // the last moments of a power-up, three times; then its end
  powerWarn() { this.tone({ type: 'triangle', freq: 990, dur: 0.07, vol: 0.1 }); }
  powerEnd() {
    this.tone({ type: 'triangle', freq: 660, to: 330, dur: 0.22, vol: 0.12 });
    this.tone({ type: 'sine', freq: 440, to: 220, dur: 0.25, vol: 0.08, delay: 0.05 });
  }
  witchWarn() {
    // "heh-heh-heh" cackle: short descending FM-ish blips.
    for (let i = 0; i < 5; i++) {
      this.tone({ type: 'sawtooth', freq: 620 - i * 60, to: 380 - i * 40, dur: 0.11, vol: 0.09, delay: i * 0.13 });
      this.tone({ type: 'square', freq: 1240 - i * 120, to: 760 - i * 80, dur: 0.09, vol: 0.04, delay: i * 0.13 });
    }
  }
  // --- a tower's finale (finale.js) ---
  // her spell: a quick glitter upward
  spell() { [880, 1320, 1760, 2640].forEach((f, i) => this.tone({ type: 'triangle', freq: f, to: f * 1.5, dur: 0.12, vol: 0.07, delay: i * 0.045 })); }
  // the frog she turns him into
  croak() {
    this.tone({ type: 'sawtooth', freq: 190, to: 120, dur: 0.11, vol: 0.12 });
    this.tone({ type: 'sawtooth', freq: 210, to: 130, dur: 0.14, vol: 0.12, delay: 0.16 });
  }
  // the tower grows: a rumble that swells, and a rush of air rising with it, for `dur` seconds ...
  towerGrow(dur = 2.8) {
    this.noise({ dur, vol: 0.3, filter: 'lowpass', freq: 90, to: 420, q: 0.7 });
    this.noise({ dur: dur * 0.9, vol: 0.16, filter: 'bandpass', freq: 300, to: 2600, q: 0.8, delay: dur * 0.1 });
    this.tone({ type: 'sawtooth', freq: 55, to: 220, dur, vol: 0.08 });
  }
  // ... and stands
  towerStop() {
    this.noise({ dur: 0.5, vol: 0.34, filter: 'lowpass', freq: 240, to: 50 });
    this.tone({ type: 'sine', freq: 90, to: 40, dur: 0.4, vol: 0.2 });
  }
  witchSwoosh() {
    this.noise({ dur: 0.7, vol: 0.28, filter: 'bandpass', freq: 300, to: 2500, q: 0.8 });
  }
  gameOver() {
    platform.haptic('over');
    [392, 330, 262, 196].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.45, vol: 0.2, delay: i * 0.22 }));
  }
  // GO: the round's jingle
  start() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.28, vol: 0.16, delay: i * 0.07 }));
  }
  // countdown beats: a short blip rising toward the start
  count(n) {
    const f = { 3: 440, 2: 550, 1: 660 }[n] || 440;
    this.tone({ type: 'triangle', freq: f, dur: 0.12, vol: 0.16 });
    this.tone({ type: 'sine', freq: f * 2, dur: 0.08, vol: 0.06 });
  }
  // the summary's counter ticking up
  // The parlour's cuckoo (enemies.js Cuckoo): its clock ticks twice, quicker and louder than a clock does, before
  // the door opens; the bird calls its two notes as it shoots out; one who comes down on it gets a squawk and
  // the twang of the tongs; knocked silly, the spring lets go.
  cuckooTick() { for (const d of [0, 0.27]) { this.tone({ type: 'square', freq: 1900, dur: 0.03, vol: 0.06, delay: d }); this.tone({ type: 'square', freq: 1300, dur: 0.03, vol: 0.05, delay: d + 0.13 }); } }
  cuckoo() { this.tone({ type: 'sine', freq: 784, dur: 0.14, vol: 0.16 }); this.tone({ type: 'triangle', freq: 784, dur: 0.14, vol: 0.06 }); this.tone({ type: 'sine', freq: 622, dur: 0.22, vol: 0.16, delay: 0.17 }); this.tone({ type: 'triangle', freq: 622, dur: 0.22, vol: 0.06, delay: 0.17 }); }
  cuckooSquawk() { this.tone({ type: 'sawtooth', freq: 900, to: 500, dur: 0.12, vol: 0.07 }); this.tone({ type: 'square', freq: 220, to: 660, dur: 0.18, vol: 0.05, delay: 0.02 }); }
  cuckooBroken() { this.tone({ type: 'square', freq: 700, to: 90, dur: 0.5, vol: 0.08 }); this.tone({ type: 'sine', freq: 1200, to: 300, dur: 0.35, vol: 0.06, delay: 0.05 }); }
  // The potion room's broom (enemies.js Broom): it has seen him, two quick taps of its stick; it sweeps, straw
  // over stone; it has swept him aside, a swish and a thump; it is knocked over, wood on stone and the pails'
  // water; it gets up again, the taps going up.
  broomWind() { for (const d of [0, 0.12]) this.tone({ type: 'square', freq: 520, to: 420, dur: 0.05, vol: 0.07, delay: d }); }
  broomSweep() { this.noise({ dur: 0.4, vol: 0.09, filter: 'bandpass', freq: 2600, to: 1200, q: 0.8 }); }
  broomShove() { this.noise({ dur: 0.16, vol: 0.14, filter: 'bandpass', freq: 1800, to: 700, q: 1 }); this.tone({ type: 'sine', freq: 180, to: 90, dur: 0.12, vol: 0.14, delay: 0.03 }); platform.haptic('bonk'); }
  broomDown() { for (const [d, f] of [[0, 300], [0.07, 220], [0.16, 260]]) this.tone({ type: 'square', freq: f, to: f * 0.7, dur: 0.05, vol: 0.09, delay: d }); this.noise({ dur: 0.3, vol: 0.1, filter: 'lowpass', freq: 1800, to: 500, delay: 0.05 }); }
  broomUp() { for (const [d, f] of [[0, 380], [0.1, 520]]) this.tone({ type: 'square', freq: f, dur: 0.05, vol: 0.06, delay: d }); }
  // The observatory's star sprite (enemies.js StarSprite): burst into stardust, a glass chime running up.
  starDust() { for (const [d, f] of [[0, 1320], [0.06, 1760], [0.12, 2090], [0.19, 2640]]) this.tone({ type: 'sine', freq: f, dur: 0.22, vol: 0.09, delay: d }); this.tone({ type: 'triangle', freq: 660, to: 1320, dur: 0.2, vol: 0.05 }); }
  tick() { this.tone({ type: 'square', freq: 1400, dur: 0.025, vol: 0.035 }); }
  // a small hop on the title's lawn: a soft pat instead of the bounce
  hop() {
    this.noise({ dur: 0.08, vol: 0.08, filter: 'lowpass', freq: 700, to: 250 });
  }
  // The magpie (enemies.js Magpie): her chatter, a dry rattle of four; a sun taken, a small bright ping going up;
  // knocked out of the air, an indignant squawk that drops.
  magpie() {
    for (let i = 0; i < 4; i++) {
      this.noise({ dur: 0.045, vol: 0.08, filter: 'bandpass', freq: 2300, q: 3, delay: i * 0.085 });
      this.tone({ type: 'sawtooth', freq: 880, to: 680, dur: 0.04, vol: 0.045, delay: i * 0.085 });
    }
  }
  steal() { this.tone({ type: 'triangle', freq: 1760, to: 2640, dur: 0.07, vol: 0.06 }); }
  magpieOut() {
    this.tone({ type: 'sawtooth', freq: 1100, to: 420, dur: 0.16, vol: 0.09 });
    this.noise({ dur: 0.1, vol: 0.07, filter: 'bandpass', freq: 1800, q: 2, delay: 0.02 });
  }
  // The hedgehog (enemies.js Hedgehog): he rolls up, a dry rustle of spines; thrown on his back, a squeak and a soft thump.
  bristle() { for (let i = 0; i < 3; i++) this.noise({ dur: 0.04, vol: 0.07, filter: 'highpass', freq: 3600, delay: i * 0.05 }); }
  hogFlip() {
    this.tone({ type: 'square', freq: 1500, to: 2400, dur: 0.09, vol: 0.05 });
    this.noise({ dur: 0.1, vol: 0.1, filter: 'lowpass', freq: 500, delay: 0.08 });
  }
  // The gargoyle (enemies.js Gargoyle): stone grinding as he wakes, the knock of his landing on the wall, and
  // the crack when a pogo turns him back to stone.
  grind() {
    this.noise({ dur: 0.55, vol: 0.14, filter: 'bandpass', freq: 240, to: 420, q: 2.5 });
    this.tone({ type: 'sawtooth', freq: 62, to: 88, dur: 0.5, vol: 0.07 });
  }
  stoneLand() {
    this.tone({ type: 'sine', freq: 120, to: 60, dur: 0.14, vol: 0.16 });
    this.noise({ dur: 0.08, vol: 0.1, filter: 'lowpass', freq: 700 });
  }
  stoneBreak() {
    this.noise({ dur: 0.07, vol: 0.2, filter: 'highpass', freq: 1800 });
    this.tone({ type: 'square', freq: 180, to: 60, dur: 0.2, vol: 0.12 });
    this.noise({ dur: 0.3, vol: 0.14, filter: 'lowpass', freq: 500, delay: 0.05 });
  }
  // The witch's apprentice (enemies.js Apprentice): her giggle as she peeks in, the thunk of her broom against a
  // trunk, and the falling "whee" when a pogo sends her tumbling.
  giggle() { [1320, 1560, 1320, 1760, 1480].forEach((f, i) => this.tone({ type: 'triangle', freq: f, to: f * 1.08, dur: 0.06, vol: 0.07, delay: i * 0.075 })); }
  thunk() {
    this.tone({ type: 'sine', freq: 170, to: 70, dur: 0.16, vol: 0.2 });
    this.noise({ dur: 0.07, vol: 0.12, filter: 'lowpass', freq: 800 });
  }
  whee() { this.tone({ type: 'triangle', freq: 1500, to: 420, dur: 0.4, vol: 0.09, slide: 'linear' }); }
  // The will-o'-the-wisp (enemies.js Wisp): it wakes, a glassy shimmer going up; it has burnt him, a small laugh;
  // it is put out, a hiss that falls.
  wisp() { [1568, 2093, 2637].forEach((f, i) => this.tone({ type: 'sine', freq: f, to: f * 1.03, dur: 0.16, vol: 0.07, delay: i * 0.07 })); }
  wispLaugh() { [2093, 1760, 2093, 1568].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 0.05, vol: 0.05, delay: i * 0.06 })); }
  wispOut() {
    this.noise({ dur: 0.22, vol: 0.12, filter: 'highpass', freq: 2600 });
    this.tone({ type: 'sine', freq: 1400, to: 300, dur: 0.22, vol: 0.06 });
  }
  // The imp (enemies.js Imp): the fizz of the flask he lifts, the flick of the throw, the flask bursting (glass and
  // a wet pop), and his squeak when he is knocked off his seat.
  fizz() { this.noise({ dur: 0.4, vol: 0.06, filter: 'highpass', freq: 4200 }); this.tone({ type: 'sine', freq: 900, to: 1500, dur: 0.35, vol: 0.04 }); }
  toss() { this.noise({ dur: 0.1, vol: 0.09, filter: 'bandpass', freq: 900, to: 2200, q: 1.5 }); }
  flaskBurst() {
    this.noise({ dur: 0.09, vol: 0.14, filter: 'highpass', freq: 3000 });
    this.tone({ type: 'sine', freq: 520, to: 180, dur: 0.14, vol: 0.1, delay: 0.02 });
  }
  impDown() { this.tone({ type: 'square', freq: 1800, to: 700, dur: 0.18, vol: 0.06 }); }
  // The gingerbread man (enemies.js Gingerbread): his fright, a small squeak going up; away, a laugh of three; caught,
  // a biscuit's crunch.
  eek() { this.tone({ type: 'square', freq: 1700, to: 2600, dur: 0.1, vol: 0.05 }); }
  teehee() { [1480, 1760, 1480].forEach((f, i) => this.tone({ type: 'triangle', freq: f, to: f * 1.1, dur: 0.07, vol: 0.06, delay: i * 0.09 })); }
  crunch() {
    this.noise({ dur: 0.07, vol: 0.16, filter: 'highpass', freq: 1500 });
    this.noise({ dur: 0.1, vol: 0.12, filter: 'bandpass', freq: 900, q: 1.5, delay: 0.06 });
  }
  // The snapping plant (enemies.js Snapper): it opens, a wet creak going up; it snaps shut, a clap; it burps a sun.
  snapOpen() { this.tone({ type: 'sawtooth', freq: 180, to: 420, dur: 0.16, vol: 0.06 }); }
  snap() { this.noise({ dur: 0.05, vol: 0.14, filter: 'bandpass', freq: 1300, q: 2 }); this.tone({ type: 'square', freq: 300, to: 120, dur: 0.06, vol: 0.07 }); }
  burp() { this.tone({ type: 'sawtooth', freq: 140, to: 90, dur: 0.16, vol: 0.09, delay: 0.1 }); }
  click() { this.tone({ type: 'square', freq: 700, dur: 0.05, vol: 0.06 }); }
  chirp() {
    // squirrel alarm: two quick rising chirps
    this.tone({ type: 'square', freq: 1500, to: 2300, dur: 0.06, vol: 0.05 });
    this.tone({ type: 'square', freq: 1600, to: 2600, dur: 0.07, vol: 0.05, delay: 0.09 });
  }
  milestone() {
    [784, 988, 1175, 1568].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 0.3, vol: 0.14, delay: i * 0.06 }));
  }
}

export const audio = new Synth();
