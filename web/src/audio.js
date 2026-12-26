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

// The beds (Synth.bed, hold): asked for at most every BED_EVERY seconds; silent BED_HOLD after the last asking,
// falling in about BED_FALL. The rocket's lets go sooner: it stops when the thumb does.
const BED_EVERY = 0.04, BED_HOLD = 0.5, BED_FALL = 0.2, ROCKET_HOLD = 0.14;
// The rain's hiss at its fullest, a storm's (Synth.weather). (0.06 until 2026-12-03: Simon found it loud.)
const RAIN = 0.03;
// The wind (Synth.weather). `level` is all of it: 1 as it is, 0.7 quieter still. `breeze` and `gust`: how loud its
// voices are at a full breeze and at a gust's height (low, mid, and for a gust the howl); `leaves`: the leaves at
// their loudest; `howlQ`: how thin the whistling is; `howls`: the share of the gusts that whistle.
// (Until 2026-12-03 it was one voice: a band of noise at 240 to 800 Hz and up to 0.13.)
const WIND = { level: 1, breeze: [0.055, 0.024], gust: [0.07, 0.07, 0.11], leaves: 0.03, howlQ: 11, howls: 0.4 };
const CALM = { pitch: 1, low: 1, mid: 1, howl: 0, howlAt: 1200 };
// Another gust: how high it is pitched, how much of it is body and how much rush, whether it whistles and where.
function gustVoice() {
  const r = Math.random;
  return { pitch: 0.65 + 0.55 * r(), low: 0.45 + 0.85 * r(), mid: 0.45 + r(), howl: r() < WIND.howls ? 0.5 + r() : 0, howlAt: 700 + 900 * r() };
}
// 0..1, going up and down slowly and never quite the same way twice (two sines that do not fit each other).
const wander = (t, f1, f2, ph) => 0.5 + 0.3 * Math.sin(t * f1 + ph) + 0.2 * Math.sin(t * f2 + ph * 2.3);
// The steps a run of suns goes up by (Synth.sun): a pentatonic scale over an octave.
const SUN_RUN = [1, 1.122, 1.26, 1.498, 1.682, 2];
// The air rushing past (Synth.rush): how loud its body and its hiss are at full speed, and how soon after the
// last asking it lets go and how softly.
const RUSH = { body: 0.08, hiss: 0.05, hold: 0.3, fall: 0.15 };
// Who speaks in a bubble (Synth.voice): the wave of the voice, where it is pitched (Hz), how loud it is and how
// it wavers ([times a second, Hz]). Rapunzel high and clear, the witch low and nasal, the prince in between and
// cheerful, his son a little higher. And the steps a line's syllables are taken from (semitones over the pitch).
const VOICES = {
  rapunzel: { type: 'triangle', at: 830, vol: 0.09, vib: [6.5, 16] },
  witch: { type: 'sawtooth', at: 290, vol: 0.075, vib: [9, 14] },
  prince: { type: 'square', at: 392, vol: 0.05, vib: [5.5, 6] },
  lord: { type: 'square', at: 494, vol: 0.048, vib: [5.5, 7] },
  emma: { type: 'triangle', at: 1046, vol: 0.085, vib: [7.5, 18] },      // a child of five (origin.js)
  mum: { type: 'triangle', at: 622, vol: 0.085, vib: [6, 12] },         // her mother (origin.js): a woman's voice, lower than Rapunzel's
  squirrel: { type: 'square', at: 1568, vol: 0.03, vib: [11, 22] },      // the squirrel that has snatched him (finale.js, the witch's spell `squirrel`): high and quick
};
const SPEECH = [0, 2, 4, 2, 5, 4, 7, 4];
// How many syllables a line has, near enough: its groups of vowels, a word's silent last e not counted ("here",
// "come"; "bubble" and "rescue" keep theirs).
function syllables(text) {
  let n = 0;
  for (const w of text.toLowerCase().split(/[^a-z']+/)) { const g = (w.match(/[aeiouy]+/g) || []).length; n += g > 1 && /[^aeiouyl]e$/.test(w) ? g - 1 : g; }
  return n;
}

class Synth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuf = null;
    this.silentEl = null;
    this.sessionPrimed = false;
    this.longBuf = null;          // four seconds of noise for the beds (bed)
    this.wx = null;               // the weather's beds (weather)
    this.jet = null;              // the rocket's (rocket)
    this.air = null;              // the air rushing past (rush)
    this.cues = new Map();        // what was last heard of things that are only drawn (cue)
    this.sunAt = -9; this.sunRun = 0;      // when the last sun was taken, and how many in a row (sun)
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
      this.use(new AC());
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
  // Everything is played on `ctx` from now on: the speaker's (unlock), or one that renders into a buffer
  // (tools/checks/sounds.mjs measures the effects that way).
  use(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(ctx.destination);
    // 1 second of white noise, reused by every noisy effect; the beds have a longer one, made when one is first
    // asked for (bed): a second that comes round again is heard in a sound that stays.
    const len = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.longBuf = null; this.wx = null; this.jet = null; this.air = null;
    this.cues.clear();
    this.sunAt = -9; this.sunRun = 0;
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
  // `vib`: [times a second, Hz either way] shakes the pitch (a neigh, an owl, a shriek).
  tone({ type = 'sine', freq = 440, to = null, dur = 0.2, vol = 0.3, attack = 0.005, slide = 'exp', delay = 0, vib = null }) {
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
    if (vib) {
      const l = this.ctx.createOscillator(), lg = this.ctx.createGain();
      l.frequency.value = vib[0]; lg.gain.value = vib[1];
      l.connect(lg).connect(o.frequency);
      l.start(t0); l.stop(t0 + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  noise({ dur = 0.2, vol = 0.2, filter = 'lowpass', freq = 1000, to = null, q = 1, delay = 0, attack = 0.01 }) {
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
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t0, Math.random());      // (not the same grain of it every time)
    s.stop(t0 + dur + 0.05);
  }

  // A bed: noise through a filter, running all the time, at a level that is asked for again and again while it
  // is to be heard (hold). Nobody asking, it falls silent by itself: a paused game and a menu are quiet, and so is
  // a round that is over. Its noise is four seconds long and each bed reads it at a pace of its own (`rate`), so
  // that no two of them are the same noise and none comes round soon.
  bed(type, freq, q, rate = 1) {
    const c = this.ctx;
    if (!this.longBuf) {
      const len = c.sampleRate * 4;
      this.longBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.longBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource();
    s.buffer = this.longBuf; s.loop = true; s.playbackRate.value = rate;
    const f = c.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.value = 0;
    s.connect(f).connect(g).connect(this.master);
    s.start(0, Math.random() * 3);
    return { f, g: g.gain };
  }
  // `param` goes toward `v` from now on (in about `tc` seconds), and to nothing `after` seconds after the last
  // time this was said, in about `fall`. (What is taken back each time is only that fall, which has not begun.)
  hold(param, v, t, tc, after = BED_HOLD, fall = after < BED_HOLD ? 0.05 : BED_FALL) {
    param.cancelScheduledValues(t);
    param.setTargetAtTime(v, t, tc);
    param.setTargetAtTime(0, t + after, fall);
  }

  // The weather's beds (background.js updateAtmosphere says each step how much of each there is, 0..1 and a little
  // over): the rain, a hiss; the wind; and the leaves the wind goes through, where there are trees.
  // The wind is three voices and not one, and none of them stands still (WIND): `low`, the body of it; `mid`, the
  // rush; `howl`, a thin whistling as round a corner of the tower, which only some gusts have. A breeze is the low
  // voice and a breath of the middle one, swelling and sinking by itself. A gust comes on top, and every gust is
  // another one: it is rolled when it begins how high it is pitched, how much of it is body and how much rush, and
  // whether it whistles (gustVoice).
  weather(rain, breeze = 0, gust = 0, leaves = 0) {
    if (!this.ctx) return;
    let x = this.wx;
    if (!x) {
      if (rain <= 0 && breeze <= 0 && gust <= 0 && leaves <= 0) return;
      x = this.wx = { t: -1, was: 0, still: false, voice: CALM,
        rain: this.bed('highpass', 2400, 0.5),
        low: this.bed('lowpass', 320, 0.7, 0.62), mid: this.bed('bandpass', 560, 1.1), howl: this.bed('bandpass', 1300, WIND.howlQ, 1.31),
        leaves: this.bed('highpass', 3400, 0.7, 1.17) };
    }
    const t = this.ctx.currentTime;
    if (t - x.t < BED_EVERY) return;      // (the world asks every step: far more often than an ear follows)
    x.t = t;
    // (a fine day with no wind: said once, and then nothing is set until there is something again)
    const still = rain <= 0 && breeze <= 0 && gust <= 0 && leaves <= 0;
    if (still && x.still) return;
    x.still = still;
    if (gust > 0.02 && x.was <= 0.02) x.voice = gustVoice();
    x.was = gust;
    const V = x.voice, L = WIND.level, a = wander(t, 0.31, 0.83, 1.3), b = wander(t, 0.47, 1.21, 4.1), c = wander(t, 1.9, 3.1, 2.2);
    this.hold(x.rain.g, RAIN * rain, t, 0.5);
    this.hold(x.low.g, L * (WIND.breeze[0] * breeze * (0.45 + 0.55 * a) + WIND.gust[0] * gust * V.low * (0.7 + 0.3 * b)), t, 0.3);
    x.low.f.frequency.setTargetAtTime((280 + 140 * a + 260 * gust) * V.pitch, t, 0.3);
    this.hold(x.mid.g, L * (WIND.breeze[1] * breeze * (0.3 + 0.7 * b) + WIND.gust[1] * gust * V.mid * (0.7 + 0.3 * c)), t, 0.25);
    x.mid.f.frequency.setTargetAtTime((430 + 240 * b + 380 * gust) * V.pitch, t, 0.3);
    this.hold(x.howl.g, L * WIND.gust[2] * V.howl * gust * gust * (0.3 + 0.7 * c), t, 0.2);
    x.howl.f.frequency.setTargetAtTime(V.howlAt * (0.95 + 0.1 * a + 0.2 * gust), t, 0.25);
    this.hold(x.leaves.g, L * WIND.leaves * Math.min(1, leaves) * (0.4 + 0.6 * wander(t, 9.7, 15.1, 0.7)), t, 0.06);
  }
  // Lord Springalot's rocket while it burns (player.js updateRocket says so every step it does): a roar, a hiss
  // over it and the nozzle's drone, none of them steady.
  rocket(level = 1) {
    if (!this.ready) return;
    let x = this.jet;
    if (!x) {
      const c = this.ctx, o = c.createOscillator(), og = c.createGain(), of = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 92; of.type = 'lowpass'; of.frequency.value = 700; og.gain.value = 0;
      o.connect(of).connect(og).connect(this.master); o.start();
      x = this.jet = { t: -1, roar: this.bed('bandpass', 820, 0.8, 0.83), hiss: this.bed('highpass', 3600, 0.6, 1.41), drone: og.gain, pitch: o.frequency };
    }
    const t = this.ctx.currentTime;
    if (t - x.t < BED_EVERY) return;
    x.t = t;
    const a = wander(t, 23, 37, 0.4), b = wander(t, 5.3, 8.9, 2);
    this.hold(x.roar.g, level * 0.085 * (0.7 + 0.3 * a), t, 0.03, ROCKET_HOLD);
    x.roar.f.frequency.setTargetAtTime(700 + 320 * b, t, 0.08);
    this.hold(x.hiss.g, level * 0.03 * (0.6 + 0.4 * a), t, 0.03, ROCKET_HOLD);
    this.hold(x.drone, level * 0.05, t, 0.04, ROCKET_HOLD);
    x.pitch.setTargetAtTime(88 + 22 * b, t, 0.1);
  }
  // The air rushing past: the opening story's ride down the tower with the braid's end, and a tower growing in its
  // finale. `level`, 0..1, is how fast it goes by; it is said every step it does, and stops by itself.
  rush(level = 1) {
    if (!this.ready) return;
    let x = this.air;
    if (!x) x = this.air = { t: -1, body: this.bed('lowpass', 420, 0.7, 0.71), hiss: this.bed('bandpass', 1000, 0.9, 1.23) };
    const t = this.ctx.currentTime;
    if (t - x.t < BED_EVERY) return;
    x.t = t;
    const v = Math.min(1, Math.max(0, level)), a = wander(t, 2.3, 3.7, 1.1);
    this.hold(x.body.g, RUSH.body * v * (0.75 + 0.25 * a), t, 0.12, RUSH.hold, RUSH.fall);
    x.body.f.frequency.setTargetAtTime(240 + 420 * v, t, 0.15);
    this.hold(x.hiss.g, RUSH.hiss * v * v * (0.7 + 0.3 * a), t, 0.12, RUSH.hold, RUSH.fall);
    x.hiss.f.frequency.setTargetAtTime(600 + 800 * v, t, 0.15);
  }
  // What is heard of something that is only drawn (a frog on a barrel, a fire in a stove: rooms.js): the painter
  // says in every frame it draws the thing which beat `n` of its own it is in, and the sound comes once when that
  // has changed. Never at first sight: what has just come into the picture does not all call out at once.
  cue(id, n, name) {
    if (!this.ready) return;
    const C = this.cues;
    if (C.get(id) === n) return;
    const known = C.has(id);
    if (C.size > 80) C.clear();
    C.set(id, n);
    if (known) this[name]();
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
  // a liana (liana.js): he takes hold of it, a rustle and a creak; the creak at each end of a swing; the flower turns
  // gold, one small bright note (it says when: in time with it a tap is right); and it lets him go, with the wind of a
  // throw at the right moment, with a rustle at any other
  lianaHold() {
    platform.haptic('bounce', 1);
    this.noise({ dur: 0.16, vol: 0.14, filter: 'bandpass', freq: 2600, q: 0.8 });
    this.tone({ type: 'triangle', freq: 190, to: 300, dur: 0.16, vol: 0.16, delay: 0.02 });
  }
  lianaTurn() { this.tone({ type: 'triangle', freq: 250, to: 205, dur: 0.14, vol: 0.07 }); }
  lianaRipe() { this.tone({ type: 'sine', freq: 1319, dur: 0.16, vol: 0.1 }); this.tone({ type: 'sine', freq: 1976, dur: 0.12, vol: 0.05, delay: 0.03 }); }
  lianaLet(good) {
    if (!good) { this.noise({ dur: 0.12, vol: 0.1, filter: 'bandpass', freq: 2200, q: 0.8 }); this.tone({ type: 'sine', freq: 260, to: 420, dur: 0.14, vol: 0.14 }); return; }
    platform.haptic('spring');
    this.noise({ dur: 0.42, vol: 0.2, filter: 'bandpass', freq: 900, to: 3200, q: 0.9 });
    this.tone({ type: 'triangle', freq: 330, to: 990, dur: 0.3, vol: 0.2 });
    [784, 988, 1319].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.14, vol: 0.13, delay: 0.08 + i * 0.06 }));
  }
  // a willow rod (willow.js): it bends under him, a long low creak that goes down with him; and it whips him up, a swish
  // that rises, with a twang of the wood, far out on it a longer one with the robin's startled chirp in it
  willowBend() {
    platform.haptic('bounce', 1);
    this.tone({ type: 'triangle', freq: 230, to: 96, dur: 0.24, vol: 0.2 });
    this.noise({ dur: 0.2, vol: 0.07, filter: 'bandpass', freq: 700, to: 320, q: 3 });
  }
  willowSnap(far) {
    this.noise({ dur: far ? 0.3 : 0.16, vol: far ? 0.2 : 0.12, filter: 'bandpass', freq: 700, to: far ? 4200 : 2400, q: 0.9 });
    this.tone({ type: 'triangle', freq: 130, to: far ? 780 : 420, dur: far ? 0.26 : 0.16, vol: 0.2 });
    if (!far) return;
    platform.haptic('spring');
    [2350, 2790, 2490].forEach((f, i) => this.tone({ type: 'sine', freq: f, to: f * 1.12, dur: 0.06, vol: 0.05, delay: 0.1 + i * 0.075 }));
  }
  // a toadstool on a trunk: a soft thump, and a wobble that slides up
  toad() {
    platform.haptic('spring');
    this.tone({ type: 'sine', freq: 150, to: 90, dur: 0.12, vol: 0.3 });
    this.tone({ type: 'triangle', freq: 210, to: 780, dur: 0.3, vol: 0.22, delay: 0.05 });
    this.tone({ type: 'sine', freq: 420, to: 1250, dur: 0.26, vol: 0.1, delay: 0.09 });
  }
  // a figure taken in one go (figures.js): four quick steps up, and the top one rings on
  figure() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: i === 3 ? 0.42 : 0.12, vol: 0.2, delay: i * 0.075 }));
    this.tone({ type: 'sine', freq: 2093, dur: 0.5, vol: 0.07, delay: 0.24 });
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
  // his momentum (flow.js `momentum`): a landing in the middle, one soft plucked note, a step higher with every one;
  // the last (`full`) with its octave
  swing(n = 1, full = false) {
    const k = SUN_RUN[Math.min(Math.max(n, 1) - 1, SUN_RUN.length - 1)];
    this.tone({ type: 'triangle', freq: 587 * k, dur: 0.13, vol: 0.13 });
    if (full) { platform.haptic('spring'); this.tone({ type: 'sine', freq: 1174 * k, dur: 0.24, vol: 0.09, delay: 0.06 }); }
  }
  // a chain's link, the second and on (flow.js `chain`): two bright notes, a step higher with every link
  chain(n = 2) {
    platform.haptic('bounce', 1);
    const k = SUN_RUN[Math.min(Math.max(n, 2) - 2, SUN_RUN.length - 1)];
    this.tone({ type: 'triangle', freq: 660 * k, dur: 0.09, vol: 0.16 });
    this.tone({ type: 'triangle', freq: 990 * k, dur: 0.16, vol: 0.16, delay: 0.07 });
    this.tone({ type: 'sine', freq: 1320 * k, dur: 0.2, vol: 0.08, delay: 0.14 });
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
  // The good fairy comes for him (fairy.js): her wand's glitter running up, and a small bell that rings on. It is
  // what a life lost sounds like in the endless tower.
  fairy() {
    [1047, 1319, 1568, 2093, 2637].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.14, vol: 0.06, delay: i * 0.05 }));
    this.tone({ type: 'sine', freq: 1568, dur: 0.5, vol: 0.07, delay: 0.3 });
    this.tone({ type: 'sine', freq: 2093, dur: 0.6, vol: 0.05, delay: 0.38 });
  }
  // And lets him go: a pop.
  bubblePop() {
    this.noise({ dur: 0.05, vol: 0.12, filter: 'highpass', freq: 2400 });
    this.tone({ type: 'sine', freq: 1320, to: 1980, dur: 0.07, vol: 0.12 });
  }
  // A thing pops up out of nothing (the tower's next rows when the witch has made it higher, world.js popIn): a
  // small round plop, the `i`th of `n` in a run, which climbs the white keys' five notes from the G over middle
  // C to the A two octaves up. Quiet: there are twenty in a second and a half.
  plop(i = 0, n = 1) {
    const step = n > 1 ? Math.round(i / (n - 1) * 11) : 0;
    const f = 392 * Math.pow(2, ([0, 2, 4, 7, 9][step % 5] + 12 * Math.floor(step / 5)) / 12);
    this.tone({ type: 'sine', freq: f * 0.62, to: f, dur: 0.09, vol: 0.055 });
    this.noise({ dur: 0.025, vol: 0.02, filter: 'highpass', freq: 3200 });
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
  // she hovers and takes aim before her dive (the endless tower, flow.js): a shrill "hee!" that rises, and a snap
  witchAim() {
    this.tone({ type: 'sawtooth', freq: 430, to: 900, dur: 0.24, vol: 0.08 });
    this.tone({ type: 'square', freq: 860, to: 1800, dur: 0.2, vol: 0.03, delay: 0.02 });
    this.tone({ type: 'sawtooth', freq: 900, to: 680, dur: 0.1, vol: 0.07, delay: 0.26 });
  }
  // --- a tower's finale (finale.js) ---
  // her spell: a quick glitter upward
  spell() { [880, 1320, 1760, 2640].forEach((f, i) => this.tone({ type: 'triangle', freq: f, to: f * 1.5, dur: 0.12, vol: 0.07, delay: i * 0.045 })); }
  // the frog she turns him into
  croak() {
    this.tone({ type: 'sawtooth', freq: 190, to: 120, dur: 0.11, vol: 0.12 });
    this.tone({ type: 'sawtooth', freq: 210, to: 130, dur: 0.14, vol: 0.12, delay: 0.16 });
  }
  // The frog's tongue (the witch's spell, spells.js): it flicks out at something, a quick wet "thwip" up; at the
  // air (`hit` 0) a shorter one that falls back.
  tongue(hit = 1) {
    if (hit) platform.haptic('bounce', 1);
    this.tone({ type: 'sine', freq: hit ? 320 : 420, to: hit ? 1500 : 260, dur: hit ? 0.08 : 0.07, vol: hit ? 0.1 : 0.06 });
    this.noise({ dur: 0.03, vol: hit ? 0.05 : 0.03, filter: 'bandpass', freq: 2400, q: 1.2 });
  }
  // The frog comes down on something: no spring under him, a soft wet plop (the landing's haptic as the pogo's).
  frogLand() {
    platform.haptic('bounce', 0.6);
    this.tone({ type: 'sine', freq: 250, to: 150, dur: 0.09, vol: 0.16 });
    this.noise({ dur: 0.04, vol: 0.05, filter: 'bandpass', freq: 900, q: 0.9 });
  }
  // --- the witch's spell `fairy`: he is asleep, and the good fairy catches him on her cushion (spells.js Catch) ---
  // He comes down on her cushion: a soft deep thump with a puff of air in it, and no spring (the landing's haptic
  // as the pogo's). It is heard at every catch: quiet.
  pillow() {
    platform.haptic('bounce', 0.7);
    this.tone({ type: 'sine', freq: 170, to: 95, dur: 0.12, vol: 0.17 });
    this.noise({ dur: 0.1, vol: 0.05, filter: 'lowpass', freq: 700, to: 260, q: 0.6 });
  }
  // He snores: a breath drawn in, rattling and low, and let out as a small whistle.
  snore() {
    this.tone({ type: 'sawtooth', freq: 78, to: 104, dur: 0.42, vol: 0.06, attack: 0.08, vib: [24, 9] });
    this.noise({ dur: 0.4, vol: 0.035, filter: 'bandpass', freq: 320, to: 520, q: 1.1, attack: 0.08 });
    this.tone({ type: 'sine', freq: 1250, to: 930, dur: 0.34, vol: 0.035, attack: 0.05, delay: 0.5 });
  }
  // He yawns as her "Sleep!" takes him: a voice that rises and sinks away, long.
  yawn() {
    this.tone({ type: 'triangle', freq: 300, to: 520, dur: 0.26, vol: 0.07, attack: 0.05, vib: [5, 8] });
    this.tone({ type: 'triangle', freq: 520, to: 190, dur: 0.5, vol: 0.07, attack: 0.02, delay: 0.24, vib: [5, 8] });
  }
  // Rapunzel tickles his nose with the end of her braid: a quick run of tiny brushes, up and down.
  tickle() {
    for (let i = 0; i < 6; i++) this.noise({ dur: 0.045, vol: 0.03, filter: 'bandpass', freq: i % 2 ? 3400 : 2600, q: 1.6, delay: i * 0.12 });
    [1760, 1976, 1760, 2093].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 0.06, vol: 0.03, delay: 0.06 + i * 0.18 }));
  }
  // ... and he sneezes himself awake: "a-", a breath up, and "-CHOO", a burst of air and a voice that drops.
  sneeze() {
    platform.haptic('hurt');
    this.noise({ dur: 0.07, vol: 0.14, filter: 'highpass', freq: 1800, attack: 0.003 });
    this.noise({ dur: 0.22, vol: 0.1, filter: 'bandpass', freq: 2600, to: 700, q: 0.7, delay: 0.02 });
    this.tone({ type: 'square', freq: 620, to: 260, dur: 0.2, vol: 0.06, delay: 0.02 });
  }
  // --- the witch's spell `squirrel`: the squirrel runs up the inside of its tree with him (hollow.js) ---
  // Its leap to the other wall: claws off the bark, a small rush of air going up. Heard at every leap: quiet.
  leap() {
    platform.haptic('bounce', 0.6);
    this.noise({ dur: 0.09, vol: 0.05, filter: 'bandpass', freq: 900, to: 2600, q: 1.2 });
    this.tone({ type: 'triangle', freq: 620, to: 980, dur: 0.07, vol: 0.035 });
  }
  // ... and it squeaks as it leaps (the idea of Simon's daughter): a short bright "eek!" that jumps up, one of
  // four pitches by the leap's number, so that a tree's thirty leaps are not one sound.
  leapSqueak(i = 0) {
    const f = [2350, 2750, 2150, 3000][i % 4];
    this.tone({ type: 'sine', freq: f * 0.7, to: f, dur: 0.05, vol: 0.11, attack: 0.004 });
    this.tone({ type: 'sine', freq: f, to: f * 1.14, dur: 0.075, vol: 0.1, delay: 0.042, vib: [38, f * 0.03] });
    this.tone({ type: 'triangle', freq: f * 2, to: f * 2.2, dur: 0.05, vol: 0.02, delay: 0.042 });
  }
  // ... and its claws on the bark again: two dry ticks.
  clawLand() {
    this.noise({ dur: 0.025, vol: 0.06, filter: 'highpass', freq: 2400, attack: 0.002 });
    this.noise({ dur: 0.03, vol: 0.045, filter: 'bandpass', freq: 1500, q: 2, delay: 0.035 });
  }
  // The woodpecker knocks on the trunk from outside: a hollow wooden knock, a little higher with each of the three.
  peck(i = 0) {
    const f = 300 * Math.pow(1.06, i);
    this.tone({ type: 'sine', freq: f, to: f * 0.62, dur: 0.07, vol: 0.16, attack: 0.002 });
    this.noise({ dur: 0.03, vol: 0.08, filter: 'bandpass', freq: 1300, q: 2.5, attack: 0.002 });
  }
  // ... and its beak comes through the wall: wood that splits, and its cry.
  peckOut() {
    platform.haptic('spring');
    this.noise({ dur: 0.12, vol: 0.16, filter: 'bandpass', freq: 2200, to: 700, q: 0.9, attack: 0.002 });
    this.tone({ type: 'sine', freq: 210, to: 90, dur: 0.12, vol: 0.14 });
    this.tone({ type: 'square', freq: 1900, to: 2500, dur: 0.07, vol: 0.035, delay: 0.07 });
  }
  // Resin: it runs into it, a wet smack that sinks; a tug at it, a string that stretches, higher each time; torn
  // free, a sticky rip and a small pop.
  resin() {
    platform.haptic('soft');
    this.noise({ dur: 0.1, vol: 0.1, filter: 'lowpass', freq: 900, to: 300, q: 0.8 });
    this.tone({ type: 'sine', freq: 300, to: 150, dur: 0.2, vol: 0.12 });
  }
  resinTug(n = 1) {
    platform.haptic('bounce', 0.7);
    const f = 260 * Math.pow(1.22, n);
    this.tone({ type: 'sawtooth', freq: f, to: f * 1.7, dur: 0.12, vol: 0.06, slide: 'lin' });
    this.noise({ dur: 0.06, vol: 0.05, filter: 'bandpass', freq: 1200, q: 2 });
  }
  resinTear() {
    platform.haptic('spring');
    this.noise({ dur: 0.18, vol: 0.13, filter: 'bandpass', freq: 700, to: 2600, q: 0.9 });
    this.tone({ type: 'sine', freq: 500, to: 1300, dur: 0.09, vol: 0.1, delay: 0.12 });
  }
  // An acorn taken in a leap: a small wooden tock and a bright note, a step up with each one of a row.
  acorn(n = 1) {
    const f = 1175 * Math.pow(1.122, (n - 1) % 3);
    this.tone({ type: 'sine', freq: 520, to: 380, dur: 0.035, vol: 0.09, attack: 0.002 });
    this.tone({ type: 'triangle', freq: f, dur: 0.12, vol: 0.07, delay: 0.02 });
    this.tone({ type: 'sine', freq: f * 2, dur: 0.08, vol: 0.02, delay: 0.02 });
  }
  // The owl sets out for it: soft wide wings, two beats, and a cry that falls.
  swoop() {
    for (let i = 0; i < 2; i++) this.noise({ dur: 0.16, vol: 0.09 - i * 0.02, filter: 'lowpass', freq: 520, to: 260, q: 0.7, attack: 0.03, delay: i * 0.17 });
    this.tone({ type: 'sine', freq: 620, to: 400, dur: 0.22, vol: 0.05, attack: 0.03, delay: 0.05, vib: [7, 10] });
  }
  // Out of the tree's top, into the day: air that opens, leaves, three bright notes going up.
  treeOut() {
    this.noise({ dur: 0.5, vol: 0.07, filter: 'highpass', freq: 1800, to: 5200, attack: 0.1 });
    [1047, 1319, 1568].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.24, vol: 0.06, delay: 0.08 + i * 0.09 }));
  }
  // The squirrel chatters ("Mine!"): three quick high squeaks, the last one up. And it gnaws at its nut.
  chatter() { [2100, 1900, 2500].forEach((f, i) => this.tone({ type: 'square', freq: f, to: f * (i === 2 ? 1.25 : 0.92), dur: 0.05, vol: 0.04, delay: i * 0.075 })); }
  gnaw() { for (let i = 0; i < 5; i++) this.noise({ dur: 0.03, vol: 0.06, filter: 'bandpass', freq: 2400 + (i % 2) * 500, q: 3, delay: i * 0.085, attack: 0.002 }); }
  // The witch's word turns him into an acorn: a pop that drops, and a wooden tock as he lands on the rail.
  acornPop() {
    this.tone({ type: 'sine', freq: 900, to: 240, dur: 0.16, vol: 0.12 });
    this.noise({ dur: 0.06, vol: 0.08, filter: 'highpass', freq: 2200 });
    this.tone({ type: 'sine', freq: 430, to: 300, dur: 0.05, vol: 0.12, delay: 0.3, attack: 0.002 });
  }
  // Rapunzel's kiss: a smack, and two bright notes after it.
  kiss() {
    this.noise({ dur: 0.03, vol: 0.09, filter: 'highpass', freq: 2600, attack: 0.002 });
    this.tone({ type: 'sine', freq: 950, to: 1900, dur: 0.07, vol: 0.1, delay: 0.02 });
    [1568, 2093].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.22, vol: 0.07, delay: 0.16 + i * 0.09 }));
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
  // (`after`: seconds it waits, for what is heard first: the whistle of a fall)
  gameOver(after = 0) {
    platform.haptic('over');
    [392, 330, 262, 196].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.45, vol: 0.2, delay: after + i * 0.22 }));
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

  // --- What was silent until 2026-12-03 ------------------------------------------------------------------
  // What he lands on has a voice of its own under the bounce, a quiet one: stone is a dry tock with grit in it,
  // boards knock hollow, a branch's twigs and leaves shake, a ribbon's silk snaps taut, iron rings.
  surface(kind) {
    if (kind === 'stone') { this.tone({ type: 'sine', freq: 210, to: 120, dur: 0.07, vol: 0.1 }); this.noise({ dur: 0.04, vol: 0.05, filter: 'highpass', freq: 2600 }); }
    else if (kind === 'boards') { this.tone({ type: 'triangle', freq: 250, to: 160, dur: 0.09, vol: 0.1 }); this.tone({ type: 'square', freq: 500, to: 320, dur: 0.04, vol: 0.02 }); }
    else if (kind === 'leaf') this.noise({ dur: 0.13, vol: 0.04, filter: 'bandpass', freq: 4400, to: 2600, q: 0.7, delay: 0.02 });
    else if (kind === 'silk') this.noise({ dur: 0.07, vol: 0.045, filter: 'bandpass', freq: 1800, to: 3800, q: 1.2 });
    else if (kind === 'metal') { this.tone({ type: 'triangle', freq: 1480, dur: 0.2, vol: 0.05 }); this.tone({ type: 'sine', freq: 2230, dur: 0.12, vol: 0.025 }); }
  }
  // ... and what lies on it: snow packs down under him (a soft crump), rain flies up (a small splash).
  snowStep() {
    this.noise({ dur: 0.12, vol: 0.1, filter: 'bandpass', freq: 1000, to: 520, q: 1.4 });
    this.noise({ dur: 0.07, vol: 0.05, filter: 'lowpass', freq: 600, delay: 0.03 });
  }
  splash() {
    this.noise({ dur: 0.09, vol: 0.05, filter: 'bandpass', freq: 2400, to: 5200, q: 1 });
    this.tone({ type: 'sine', freq: 900, to: 1500, dur: 0.05, vol: 0.025 });
  }
  // A sun taken. One by itself is the pickup's two notes; taken one soon after the other they go up a scale, so
  // an arc of suns is a run of notes (and a magnet's catch a flourish).
  sun() {
    platform.haptic('bounce', 0.8);
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.sunRun = t - this.sunAt < 0.7 ? Math.min(this.sunRun + 1, SUN_RUN.length - 1) : 0;
    this.sunAt = t;
    const k = SUN_RUN[this.sunRun];
    this.tone({ type: 'sine', freq: 880 * k, dur: 0.1, vol: 0.18 });
    this.tone({ type: 'sine', freq: 1320 * k, dur: 0.18, vol: 0.18, delay: 0.07 });
  }
  // The hobby horse on his pogo stick (and Lord Springalot's pony, `pitch` higher): it neighs as the round
  // begins (`after` the jingle's first notes), up and then a long way down, shaking; and when he is hit it whinnies, short and startled.
  neigh(pitch = 1, after = 0) {
    this.tone({ type: 'sawtooth', freq: 720 * pitch, to: 1250 * pitch, dur: 0.12, vol: 0.075, delay: after, vib: [27, 50 * pitch] });
    this.tone({ type: 'sawtooth', freq: 1250 * pitch, to: 520 * pitch, dur: 0.5, vol: 0.08, delay: after + 0.11, slide: 'linear', vib: [21, 95 * pitch] });
    this.noise({ dur: 0.5, vol: 0.035, filter: 'bandpass', freq: 1900 * pitch, q: 1.5, delay: after + 0.05 });
  }
  whinny(pitch = 1) {
    this.tone({ type: 'sawtooth', freq: 1050 * pitch, to: 1500 * pitch, dur: 0.06, vol: 0.075, delay: 0.1, vib: [30, 70 * pitch] });
    this.tone({ type: 'sawtooth', freq: 1500 * pitch, to: 780 * pitch, dur: 0.24, vol: 0.075, delay: 0.16, slide: 'linear', vib: [26, 110 * pitch] });
  }
  // Down to his last heart: it beats, twice.
  lowHeart() {
    for (const [d, f, v] of [[0.42, 190, 0.2], [0.6, 170, 0.15]]) { this.tone({ type: 'sine', freq: f, to: f * 0.62, dur: 0.11, vol: v, delay: d }); this.tone({ type: 'triangle', freq: f * 2, to: f * 1.24, dur: 0.06, vol: v * 0.2, delay: d }); }
  }
  // Out of the bottom of the picture: a whistle that falls after him, and a thump far below.
  fall() {
    this.whistle(0.6);
    this.noise({ dur: 0.14, vol: 0.14, filter: 'lowpass', freq: 420, delay: 0.62 });
    this.tone({ type: 'sine', freq: 150, to: 70, dur: 0.16, vol: 0.16, delay: 0.62 });
  }
  // In the towers a fall or a last heart costs a life and he goes on from the door: three notes down, lighter
  // than the end's four. And at the door, with one life left: two low knocks.
  lifeLost(after = 0) {
    [523, 415, 311].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.24, vol: 0.13, delay: after + 0.3 + i * 0.14 }));
  }
  lastLife() {
    for (let i = 0; i < 2; i++) { this.tone({ type: 'sine', freq: 233, dur: 0.18, vol: 0.16, delay: i * 0.24 }); this.tone({ type: 'triangle', freq: 466, dur: 0.1, vol: 0.05, delay: i * 0.24 }); }
  }
  // The title's show-off hop: he turns right over, a little whirl with glitter on it.
  flourish() {
    this.noise({ dur: 0.32, vol: 0.04, filter: 'bandpass', freq: 700, to: 2600, q: 1.2 });
    [784, 988, 1175, 1568].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.1, vol: 0.045, delay: 0.06 + i * 0.05 }));
  }
  // Every hundred metres (the five hundreds have the milestone's four): two small notes.
  mark() {
    this.tone({ type: 'triangle', freq: 988, dur: 0.09, vol: 0.07 });
    this.tone({ type: 'triangle', freq: 1319, dur: 0.16, vol: 0.07, delay: 0.08 });
  }
  // A stage's door, the way on: the latch and the creak as at any gate, and then a stage is done, four notes up.
  stageDoor() {
    platform.haptic('spring');
    this.noise({ dur: 0.08, vol: 0.14, filter: 'lowpass', freq: 500 });
    this.tone({ type: 'sawtooth', freq: 140, to: 260, dur: 0.24, vol: 0.05, slide: 'lin' });
    [523, 659, 784, 1047].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: i === 3 ? 0.4 : 0.18, vol: 0.12, delay: 0.28 + i * 0.1 }));
    this.tone({ type: 'sine', freq: 2093, dur: 0.5, vol: 0.04, delay: 0.6 });
  }
  // Where it goes on is said ("To the door!"): a small horn call.
  hint() {
    this.tone({ type: 'triangle', freq: 659, dur: 0.14, vol: 0.09 });
    this.tone({ type: 'triangle', freq: 880, dur: 0.3, vol: 0.09, delay: 0.13 });
  }
  // Inside, a new floor says its name: a soft low fifth, as in a big room.
  floor() {
    this.tone({ type: 'sine', freq: 262, dur: 0.7, vol: 0.08, attack: 0.03 });
    this.tone({ type: 'sine', freq: 392, dur: 0.7, vol: 0.06, attack: 0.03, delay: 0.07 });
    this.tone({ type: 'triangle', freq: 784, dur: 0.3, vol: 0.02, delay: 0.07 });
  }
  // The storm has passed: three soft notes up, and a bird tries its voice again.
  stormPassed() {
    [523, 659, 784].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 0.6, vol: 0.06, attack: 0.04, delay: i * 0.14 }));
    this.tweet(0.7);
  }

  // --- The older enemies: each has a voice now ---
  // The crow: its call as it comes into the picture, twice and hoarse; sent spinning, one squawk that falls.
  caw() {
    for (let i = 0; i < 2; i++) {
      this.tone({ type: 'sawtooth', freq: 540, to: 430, dur: 0.14, vol: 0.045, delay: i * 0.2, vib: [41, 45] });
      this.noise({ dur: 0.13, vol: 0.03, filter: 'bandpass', freq: 1500, q: 2, delay: i * 0.2 });
    }
  }
  crowOut() {
    this.tone({ type: 'sawtooth', freq: 660, to: 290, dur: 0.22, vol: 0.08, vib: [36, 55] });
    this.noise({ dur: 0.15, vol: 0.05, filter: 'bandpass', freq: 1400, q: 2 });
  }
  // The spider: its thread paying out as it drops at him, a quick zip down; pogoed, the thread twangs.
  spiderDrop() {
    this.tone({ type: 'triangle', freq: 1600, to: 480, dur: 0.24, vol: 0.05 });
    this.noise({ dur: 0.05, vol: 0.03, filter: 'highpass', freq: 4000 });
  }
  spiderOut() {
    this.tone({ type: 'triangle', freq: 300, to: 900, dur: 0.1, vol: 0.09 });
    this.tone({ type: 'triangle', freq: 600, to: 1500, dur: 0.08, vol: 0.04, delay: 0.04 });
    this.tone({ type: 'square', freq: 2500, to: 1800, dur: 0.05, vol: 0.025, delay: 0.02 });
  }
  // The squirrel knocked off its branch: two squeaks, each lower.
  squirrelOut() {
    this.tone({ type: 'square', freq: 2300, to: 1300, dur: 0.11, vol: 0.05 });
    this.tone({ type: 'square', freq: 1800, to: 900, dur: 0.12, vol: 0.04, delay: 0.1 });
  }
  // The bat: leathery wings as it lets go and swoops; knocked out of the air, a squeak that drops.
  batFlap() {
    for (let i = 0; i < 4; i++) this.noise({ dur: 0.055, vol: 0.12 - i * 0.014, filter: 'bandpass', freq: 950, to: 500, q: 1.4, delay: i * 0.085 });
  }
  batOut() { this.tone({ type: 'square', freq: 3600, to: 1500, dur: 0.14, vol: 0.045 }); }
  // The guard's halberd as he thrusts: a swish and the blade's ring.
  thrust() {
    this.noise({ dur: 0.13, vol: 0.12, filter: 'bandpass', freq: 1200, to: 3800, q: 1.3 });
    this.tone({ type: 'triangle', freq: 2700, dur: 0.12, vol: 0.03, delay: 0.09 });
  }
  // The witch thrown off her broom's course by the boost: a shriek, up and away.
  witchOuch() {
    this.tone({ type: 'sawtooth', freq: 700, to: 1350, dur: 0.1, vol: 0.07 });
    this.tone({ type: 'sawtooth', freq: 1350, to: 480, dur: 0.36, vol: 0.07, delay: 0.1, slide: 'linear', vib: [17, 80] });
    this.tone({ type: 'square', freq: 2700, to: 960, dur: 0.3, vol: 0.015, delay: 0.1 });
  }
  // The hedgehog on his feet again: two small grunts. And one knocked silly (the snapping plant): a wobble.
  hogUp() {
    for (let i = 0; i < 2; i++) this.tone({ type: 'sawtooth', freq: 250 + i * 40, to: 200 + i * 40, dur: 0.06, vol: 0.05, delay: i * 0.1 });
  }
  daze() { this.tone({ type: 'triangle', freq: 950, to: 480, dur: 0.45, vol: 0.06, slide: 'linear', vib: [9, 130] }); }

  // --- What lives in the forest and on the wall, and is only for the eye and the ear ---
  // A small bird: a few chirps, never the same phrase (`vol`: how near).
  tweet(vol = 1) {
    const n = 2 + Math.floor(Math.random() * 3), base = 2600 + Math.random() * 1500;
    for (let i = 0; i < n; i++) {
      const f = base * (0.85 + Math.random() * 0.4), up = Math.random() < 0.6;
      this.tone({ type: 'sine', freq: f, to: f * (up ? 1.35 : 0.72), dur: 0.05 + Math.random() * 0.05, vol: 0.035 * vol, delay: i * (0.09 + Math.random() * 0.05) });
    }
  }
  // ... taking off from its bough as he comes near: quick small wings.
  flutter() {
    for (let i = 0; i < 4; i++) this.noise({ dur: 0.035, vol: 0.045, filter: 'bandpass', freq: 1900, q: 1.5, delay: i * 0.055 });
  }
  // An owl in its knot hole: hoo, hooo.
  hoot() {
    const f = 330 + Math.random() * 60;
    this.tone({ type: 'sine', freq: f, to: f * 0.94, dur: 0.2, vol: 0.05, attack: 0.04 });
    this.tone({ type: 'sine', freq: f * 0.97, to: f * 0.86, dur: 0.5, vol: 0.05, attack: 0.06, delay: 0.32, vib: [5, 4] });
    this.tone({ type: 'triangle', freq: f * 2, to: f * 1.72, dur: 0.4, vol: 0.006, attack: 0.06, delay: 0.32 });
  }
  // Doves flying up from a string course: wings clapping, quick and then away.
  doves() {
    for (let i = 0; i < 6; i++) this.noise({ dur: 0.05, vol: 0.07 - i * 0.008, filter: 'bandpass', freq: 1100 - i * 60, q: 1.1, delay: i * (0.07 + i * 0.006) });
    this.tone({ type: 'sine', freq: 520, to: 430, dur: 0.22, vol: 0.03, attack: 0.03, delay: 0.1, vib: [24, 16] });
  }
  // The tower's clock as he climbs past it: one stroke of its bell.
  strike() {
    this.tone({ type: 'sine', freq: 330, dur: 1.5, vol: 0.07 });
    this.tone({ type: 'sine', freq: 662, dur: 0.9, vol: 0.03 });
    this.tone({ type: 'triangle', freq: 991, dur: 0.4, vol: 0.016 });
    this.tone({ type: 'square', freq: 1650, dur: 0.04, vol: 0.015 });
  }
  // Inside the tower: water somewhere, one drop and what the walls give back of it.
  drip() {
    const f = 1300 + Math.random() * 700;
    this.tone({ type: 'sine', freq: f, to: f * 0.6, dur: 0.05, vol: 0.05 });
    this.tone({ type: 'sine', freq: f * 1.5, dur: 0.03, vol: 0.02, delay: 0.04 });
    this.tone({ type: 'sine', freq: f, to: f * 0.6, dur: 0.05, vol: 0.016, delay: 0.19 });
    this.tone({ type: 'sine', freq: f, to: f * 0.6, dur: 0.05, vol: 0.006, delay: 0.38 });
  }
  // --- The rooms above the belfry (rooms.js): what stands in them is heard ---
  // The greenhouse: the frog on the barrel's rim, and the bird in the cage's open door.
  ribbit() {
    for (const d of [0, 0.15]) this.tone({ type: 'sawtooth', freq: 190, to: 270, dur: 0.1, vol: 0.05, delay: d, vib: [48, 35] });
  }
  birdsong() {
    [3100, 3700, 3300].forEach((f, i) => this.tone({ type: 'sine', freq: f, to: f * 1.2, dur: 0.07, vol: 0.03, delay: i * 0.1 }));
  }
  // A fire (the kitchen's oven, the parlour's stove): it spits, a few sparks.
  crackle() {
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) this.noise({ dur: 0.016, vol: 0.03 + Math.random() * 0.035, filter: 'highpass', freq: 1800 + Math.random() * 1500, attack: 0.002, delay: Math.random() * 0.4 });
  }
  // The kitchen's mouse, on its way under the table.
  mouse() {
    for (const d of [0, 0.08]) this.tone({ type: 'square', freq: 4300, to: 5200, dur: 0.035, vol: 0.024, delay: d });
  }
  // The potion room's brew: a bubble comes up and bursts.
  blub() {
    const f = 170 + Math.random() * 90;
    this.tone({ type: 'sine', freq: f, to: f * 2.4, dur: 0.09, vol: 0.07 });
    if (Math.random() < 0.5) this.tone({ type: 'sine', freq: f * 1.3, to: f * 3, dur: 0.07, vol: 0.05, delay: 0.13 });
  }
  // The observatory: the sphere's rings turn, a small glassy chime.
  twinkle() {
    const notes = [2093, 2349, 2637, 3136, 3520];
    for (let i = 0; i < 3; i++) this.tone({ type: 'sine', freq: notes[Math.floor(Math.random() * notes.length)], dur: 0.5, vol: 0.022, delay: i * 0.13 });
  }

  // --- The signs ---
  // A sign comes down on its ropes and knocks against its post, twice.
  sign() {
    this.noise({ dur: 0.24, vol: 0.035, filter: 'bandpass', freq: 500, to: 950, q: 1 });
    this.tone({ type: 'triangle', freq: 230, to: 150, dur: 0.08, vol: 0.1, delay: 0.3 });
    this.tone({ type: 'triangle', freq: 280, to: 200, dur: 0.05, vol: 0.04, delay: 0.44 });
  }
  // BACK, DONE, MENU: the click, a step lower. A pause is two notes down, on again two notes up.
  back() { this.tone({ type: 'square', freq: 520, dur: 0.05, vol: 0.06 }); }
  pauseOn() {
    this.tone({ type: 'triangle', freq: 660, dur: 0.07, vol: 0.09 });
    this.tone({ type: 'triangle', freq: 494, dur: 0.12, vol: 0.09, delay: 0.08 });
  }
  pauseOff() {
    this.tone({ type: 'triangle', freq: 494, dur: 0.07, vol: 0.09 });
    this.tone({ type: 'triangle', freq: 660, dur: 0.12, vol: 0.09, delay: 0.08 });
  }
  // A tower chosen on the towers' screen: the higher the tower, the higher its note.
  pick(n = 1) {
    const f = 392 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14][Math.max(0, Math.min(6, n - 1))] / 12);
    this.tone({ type: 'triangle', freq: f, dur: 0.14, vol: 0.1 });
    this.tone({ type: 'sine', freq: f * 2, dur: 0.1, vol: 0.04 });
  }

  // --- the opening story and a tower's finale (story.js, finale.js) -------------------------------------------
  // Somebody speaks: a bubble pops up, and there are no words, a syllable for each of the line's in the speaker's
  // voice (VOICES). A line always sounds the same (its notes are taken from its letters); its last syllable is
  // the longest, held for a call and going up for a question.
  voice(who, text = '') {
    if (!this.ready) return;
    const V = VOICES[who] || VOICES.prince;
    const n = Math.max(1, Math.min(5, syllables(text)));
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
    const asks = /\?/.test(text);
    this.tone({ type: 'sine', freq: 420, to: 780, dur: 0.045, vol: 0.05 });
    for (let i = 0; i < n; i++) {
      const last = i === n - 1, f = V.at * Math.pow(2, (SPEECH[(h + i * 3) % SPEECH.length] + (last ? (asks ? 5 : 3) : 0)) / 12);
      this.tone({ type: V.type, freq: f, to: f * (last ? (asks ? 1.25 : 1.04) : 0.9), dur: last ? 0.16 : 0.085, vol: V.vol, attack: 0.012, delay: 0.06 + i * 0.115, vib: V.vib });
    }
  }
  // Rapunzel's fright as the witch comes: a breath drawn in, sharply.
  gasp() {
    this.tone({ type: 'triangle', freq: 990, to: 1560, dur: 0.1, vol: 0.07, attack: 0.02 });
    this.noise({ dur: 0.12, vol: 0.03, filter: 'bandpass', freq: 2800, q: 1.4 });
  }
  // He comes down out of the sky, for `dur` seconds: a whistle that falls with him (a fall out of the picture; onto
  // the lawn after one of the witch's tricks).
  whistle(dur = 0.6) {
    this.tone({ type: 'sine', freq: 1150, to: 240, dur, vol: 0.1 });
    this.tone({ type: 'triangle', freq: 1150, to: 240, dur, vol: 0.03 });
  }
}

export const audio = new Synth();
