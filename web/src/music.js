// The music. No file: a score, written down below, played note by note on the game's own synthesizer (audio.js:
// its context and its master, so SOUND off silences it with everything else; MUSIC on the settings' sign is its
// own switch). A troubadour's tune for a prince on a pogo stick: in 6/8, as a jig is, and in C major, the key the
// game's jingles are in (GO, a lantern, a run of suns). A bar is as long as a bounce on the spot (MUSIC.bar), so
// the tune goes at about his pace without following him.
//
// Who plays: a lute (a bass string on the beats and two strings after each, um-pa-pa; or rolling up and down the
// chord as a harp would), a recorder with the tune, a music box (the tune by itself, or an octave over the
// recorder), a tambourine. A note is an oscillator with a wave and an envelope of its own; nothing is recorded.
//
// What is played where is a mood (MOODS): which of them play, and in which key. The moods are one tune: a mood is
// taken at the next bar line and the tune goes on. A mood in the minor is the same notes moved down two steps of
// the scale, which stays on the white keys: C major becomes A minor, and the jingles still fit.
//
// The game asks in every frame for the mood it wants (play; main.js tune), as the beds of audio.js are asked for:
// the notes are put down a little ahead (MUSIC.ahead), and when nobody asks, it stops. No timer of its own.
import { audio } from './audio.js';
import { GRAVITY, JUMP_VY } from './config.js';
import { TREELINE_Y } from './altitude.js';

// `level` is all of it: 1 as it is, 0.7 quieter still. `vol`: each player's notes at their loudest. `bar`: a
// bar's seconds (1.57: 76 beats a minute, two to a bar). `lead`: the silence before it begins, a round's after
// GO's jingle. `after`: at a round's end the signs' music comes this long after it (its own tune is heard first).
// `fall`: how soon it is gone when it stops (the echo rings on). `echo`: how much of each echo comes back, and
// how dull. `human`: how far a string is off the beat (seconds either way) and off its loudness.
export const MUSIC = {
  level: 1,
  vol: { bass: 0.075, lute: 0.045, flute: 0.036, box: 0.045, over: 0.016, tamb: 0.012 },
  bar: (2 * JUMP_VY) / GRAVITY,
  ahead: 0.35,
  lead: { round: 0.45, sign: 0.25 },
  after: 2.6,
  fall: 0.07,
  echo: { fb: 0.3, damp: 2400 },
  human: { t: 0.005, vol: 0.12 },
};

// The players' waves: how strong each harmonic is, from the fundamental up.
const WAVES = {
  lute: [1, 0.5, 0.33, 0.2, 0.14, 0.08, 0.05, 0.03],
  flute: [1, 0.2, 0.2, 0.05, 0.03],
  box: [1, 0.06, 0, 0.2, 0, 0.05],
};

// A note's name as a step of the scale, counted from C0, seven to an octave; and a step's pitch (Hz): C major's.
const LETTERS = 'CDEFGAB', SCALE = [0, 2, 4, 5, 7, 9, 11];
const stepOf = (name) => LETTERS.indexOf(name[0]) + 7 * +name.slice(1);
export const FREQ = Float32Array.from({ length: 70 }, (_, s) => 16.3516 * 2 ** (Math.floor(s / 7) + SCALE[s % 7] / 12));

// The tune, a line to a bar: a note and its length in eighths (six to a bar; one if none is given; `-` rests).
// A: the theme, eight bars, up the chord and down again as he goes. B: its middle part, running. A2: the theme
// as it comes back last, its first half another way round.
const TUNE = {
  A: ['G5:2 E5 G5:2 C6', 'A5:2 G5 E5:3', 'F5:2 A5 G5:2 F5', 'E5:2 D5 D5:3', 'G5:2 E5 G5:2 C6', 'E6:2 D6 C6:2 B5', 'A5:2 F5 D5:2 B4', 'C5:3 -:3'],
  B: ['A5 B5 C6 B5:2 A5', 'G5:2 E5 G5:3', 'F5 G5 A5 G5:2 F5', 'E5:2 C5 E5:3', 'A5 B5 C6 D6:2 C6', 'B5:2 G5 E5:2 G5', 'A5:2 C6 A5:2 F5', 'G5:2 F5 D5:3'],
  A2: ['G5:2 E5 G5 A5 B5', 'C6:2 G5 E5:3', 'F5:2 A5 C6:2 A5', 'B5:2 G5 D5:3', 'G5:2 E5 G5:2 C6', 'E6:2 D6 C6:2 B5', 'A5:2 F5 D5:2 B4', 'C5:3 -:3'],
};
// The chords: the lute's bass string on the first beat and on the second, the two strings after a beat, and the
// one above them where it rolls.
const CHORDS = {
  C: { bass: 'C3', alt: 'G3', pa: ['E4', 'G4'], top: 'C5' },
  F: { bass: 'F3', alt: 'C3', pa: ['F4', 'A4'], top: 'C5' },
  G: { bass: 'G3', alt: 'D3', pa: ['G4', 'B4'], top: 'D5' },
  Am: { bass: 'A2', alt: 'E3', pa: ['A4', 'C5'], top: 'E5' },
  Em: { bass: 'E3', alt: 'B2', pa: ['E4', 'G4'], top: 'B4' },
};
// The piece: its parts in their order, each with a chord to a bar (`F/G`: half a bar each). The intro is played
// once, when it begins; from A1 on it goes round (a `pass` each time).
const THEME = 'C C F G C Am F/G C';
const FORM = [
  { name: 'intro', chords: 'C G' },
  { name: 'A1', chords: THEME, tune: TUNE.A },
  { name: 'A2', chords: THEME, tune: TUNE.A },
  { name: 'B', chords: 'Am Em F C Am Em F G', tune: TUNE.B },
  { name: 'A3', chords: THEME, tune: TUNE.A2 },
  { name: 'rest', chords: 'C F C G' },
];

const chord = (name) => { const c = CHORDS[name]; return { name, bass: stepOf(c.bass), alt: stepOf(c.alt), pa: c.pa.map(stepOf), top: stepOf(c.top) }; };
// (a bar's six eighths: the note that begins on each, or none)
const slots = (text) => {
  const out = [null, null, null, null, null, null];
  let at = 0;
  for (const word of text.split(' ')) { const [name, n = 1] = word.split(':'); if (name !== '-') out[at] = { s: stepOf(name), n: +n }; at += +n; }
  return out;
};
// Every bar of the piece: the part it belongs to, its chord (`b`: the second half's, where there are two), its tune.
export const BARS = FORM.flatMap((part) => part.chords.split(' ').map((names, i) => {
  const [a, b] = names.split('/');
  return { part: part.name, a: chord(a), b: b ? chord(b) : null, tune: part.tune ? slots(part.tune[i]) : null };
}));
const LOOP = BARS.findIndex((b) => b.part !== 'intro');

// The moods. `shift`: steps of the scale the piece is moved by (-2: the minor); `wet`: how much echo; `level`:
// how loud beside the others; `plays`: who plays in which part, a table to a pass (they take turns). The players:
//   u  the lute, um-pa-pa         f  the recorder has the tune       t  the tambourine
//   r  the lute, rolling          l  the recorder, an octave lower
//   s  the lute, a note or two    b  the music box has it (with the recorder: an octave over it)
const all = (who) => ({ intro: who, A1: who, A2: who, B: who, A3: who, rest: who });
export const MOODS = {
  // the signs (the title, the towers' screen, the stats, a round's end): a music box over a harp
  sign: { shift: 0, wet: 0.2, level: 0.8, plays: [{ intro: 'r', A1: 'br', A2: 'br', B: 'fr', A3: 'br', rest: 'r' }] },
  // a round outside, among the trees: all of them
  outside: { shift: 0, wet: 0.12, level: 1, plays: [
    { intro: 'u', A1: 'fu', A2: 'fut', B: 'br', A3: 'fbut', rest: 'u' },
    { intro: 'u', A1: 'bu', A2: 'fut', B: 'fr', A3: 'fbut', rest: 'u' }] },
  // above the trees: lighter, further away
  sky: { shift: 0, wet: 0.24, level: 0.9, plays: [{ intro: 'r', A1: 'br', A2: 'fr', B: 'br', A3: 'fbr', rest: 'r' }] },
  // inside the tower: the minor, in a hall
  inside: { shift: -2, wet: 0.3, level: 0.95, plays: [{ intro: 'r', A1: 'fr', A2: 'fr', B: 'br', A3: 'fbr', rest: 'r' }] },
  // the treasury: the music box
  vault: { shift: 0, wet: 0.3, level: 0.8, plays: [all('br')] },
  // a storm, a blizzard: the minor, the recorder low
  storm: { shift: -2, wet: 0.16, level: 1, plays: [{ intro: 'u', A1: 'lu', A2: 'lu', B: 'lr', A3: 'lu', rest: 'u' }] },
  // where the lights are out: the tune is gone, a string or two go on
  dark: { shift: -2, wet: 0.34, level: 0.9, plays: [all('s')] },
};
for (const M of Object.values(MOODS)) for (const P of M.plays) for (const part of Object.keys(P)) { const who = {}; for (const ch of P[part]) who[ch] = true; P[part] = who; }

// The mood of a round, by where he is (main.js asks in every frame of one). When he has fallen there is none: a
// life lost and a round's end have their own tunes. With a life left it is held, and goes on where it was when he
// is back at the stage's door; a round that is over begins it anew.
export function moodOf(world) {
  if (!world.player.alive) return world.canRetry ? 'hold' : null;
  if (world.darkness > 0.5) return 'dark';
  if (world.vault) return 'vault';
  if (world.place.inside) return 'inside';
  const kind = world.bg.weather.kind;
  if (kind === 'storm' || kind === 'blizzard') return 'storm';
  return world.cam.y >= TREELINE_Y ? 'sky' : 'outside';
}

const either = () => Math.random() * 2 - 1;

class Music {
  constructor() {
    this.on = true;           // the player's setting (settings.js)
    this.ctx = null;          // the context its players are built on (audio's: build)
    this.state = 'off';       // 'on': it plays; 'held': a pause, it goes on from where it was; 'off': it begins anew
    this.name = null;         // the mood it plays, and its table
    this.mood = null;
    this.want = null;         // the mood that is asked for: taken at the next bar line
    this.who = null;          // who plays in the bar that is being put down
    this.bar = 0; this.s = 0; this.pass = 0;      // where it is: the bar of BARS, the eighth in it, how often it has gone round
    this.at = 0;              // when that eighth is due (the context's clock)
    this.gen = null;          // what plays since it last began goes through this (hush lets it fall)
    this.old = [];            // ... and the ones before, until they have rung out
    this.heard = null;        // (voice, hz, t, seconds, step): called for every note put down (tools/checks/music.mjs)
  }
  get eighth() { return MUSIC.bar / 6; }

  // The players, on audio's context: their waves, the echo (a beat long), the way out through audio's master.
  build(c) {
    this.ctx = c; this.state = 'off'; this.name = null; this.gen = null; this.old.length = 0;
    if (!c) return;
    const wave = (h) => { const im = new Float32Array(h.length + 1); im.set(h, 1); return c.createPeriodicWave(new Float32Array(h.length + 1), im); };
    this.waves = { lute: wave(WAVES.lute), flute: wave(WAVES.flute), box: wave(WAVES.box) };
    this.mix = c.createGain();
    this.out = c.createGain(); this.out.gain.value = MUSIC.level;
    this.send = c.createGain(); this.send.gain.value = 0;
    const delay = c.createDelay(1.5), back = c.createGain(), damp = c.createBiquadFilter();
    delay.delayTime.value = this.eighth * 3; back.gain.value = MUSIC.echo.fb; damp.type = 'lowpass'; damp.frequency.value = MUSIC.echo.damp;
    this.mix.connect(this.out);
    this.mix.connect(this.send).connect(delay).connect(damp).connect(this.out);
    damp.connect(back).connect(delay);
    this.out.connect(audio.master);
  }

  // Asked in every frame: the mood to play (MOODS), 'hold' for a pause, or none. A mood asked for while another
  // plays is taken at the next bar line. After a hold a round's mood goes on from where it was; anything else
  // begins at the top.
  play(name) {
    const c = audio.ctx;
    if (c !== this.ctx) this.build(c);
    if (!c) return;
    const now = c.currentTime, can = this.on && !audio.muted;
    while (this.old.length && now > this.old[0].t) this.old.shift().g.disconnect();
    if (!can || !MOODS[name]) {
      if (this.state === 'on') this.hush(can && name === 'hold');
      else if (name !== 'hold') this.state = 'off';
      return;
    }
    this.want = name;
    if (this.state !== 'on') this.begin(this.state === 'held' && name !== 'sign');
    if (this.at < now) this.at = now + 0.02;      // (the page was away, or a frame took very long: it goes on from where it was)
    while (this.at < now + MUSIC.ahead) {
      if (this.s === 0) this.enter();
      this.step(this.s, this.at);
      this.at += this.eighth;
      if (++this.s === 6) { this.s = 0; if (++this.bar === BARS.length) { this.bar = LOOP; this.pass++; } }
    }
  }
  begin(goOn) {
    const c = this.ctx;
    this.gen = c.createGain();
    this.gen.connect(this.mix);
    if (!goOn) { this.bar = 0; this.s = 0; this.pass = 0; }
    this.at = c.currentTime + (goOn ? 0.06 : MUSIC.lead[this.want === 'sign' ? 'sign' : 'round']);
    this.name = null;
    this.state = 'on';
    this.enter();
  }
  // It stops: what plays falls silent at once, the echo rings out. `hold`: to go on from here.
  hush(hold) {
    const t = this.ctx.currentTime;
    this.gen.gain.setTargetAtTime(0, t, MUSIC.fall);
    this.old.push({ g: this.gen, t: t + 1 });
    this.gen = null;
    this.state = hold ? 'held' : 'off';
  }
  // A bar begins: in the mood that is asked for now.
  enter() {
    if (this.want !== this.name) {
      const M = this.mood = MOODS[this.name = this.want], t = Math.max(this.at, this.ctx.currentTime);
      this.send.gain.setTargetAtTime(M.wet, t, 0.3);
      this.out.gain.setTargetAtTime(MUSIC.level * M.level, t, 0.3);
    }
    this.who = this.mood.plays[this.pass % this.mood.plays.length][BARS[this.bar].part];
  }

  // The eighth `s` of the bar, due at `t`: every player's note that begins on it.
  step(s, t) {
    const B = BARS[this.bar], W = this.who, V = MUSIC.vol, sh = this.mood.shift;
    const two = !!B.b, ch = two && s >= 3 ? B.b : B.a, k = two ? s % 3 : s;
    if (W.u) {
      // um-pa-pa: the bass string on the beat (the chord's fifth on the second), two strings after it
      if (s % 3 === 0) this.pluck('bass', (k === 0 ? ch.bass : ch.alt) + sh, t, k === 0 ? V.bass : V.bass * 0.8);
      else this.pluck('lute', ch.pa[(s % 3) - 1] + sh, t, s % 3 === 1 ? V.lute : V.lute * 0.85);
    } else if (W.r) {
      // rolling: up the chord and down again (two chords to the bar: up each)
      if (k === 0) this.pluck('bass', ch.bass + sh, t, V.bass * 0.9);
      else this.pluck('lute', (two ? ch.pa[k - 1] : s === 3 ? ch.top : s < 3 ? ch.pa[s - 1] : ch.pa[5 - s]) + sh, t, s === 3 ? V.lute : V.lute * 0.85);
    } else if (W.s) {
      if (s === 0) this.pluck('bass', ch.bass + sh, t, V.bass * 0.8);
      else if (s === 2 || s === 5) this.pluck('lute', ch.pa[s === 2 ? 1 : 0] + sh, t, V.lute * (s === 2 ? 0.9 : 0.7));
    }
    const n = B.tune && B.tune[s];
    if (n) {
      if (W.f || W.l) this.blow(n.s + sh - (W.l ? 7 : 0), t, n.n * this.eighth, V.flute);
      if (W.b) this.ping(n.s + sh + (W.f ? 7 : 0), t, W.f ? V.over : V.box, W.f ? 0.2 : 0.32);
    }
    if (W.t && (s === 3 || s === 5)) this.jingle(t, s === 3 ? V.tamb : V.tamb * 0.55);
  }

  // A string: bright as it is plucked, duller as it rings (a filter that closes), not quite on the beat.
  pluck(voice, step, t, vol) {
    const c = this.ctx, f = FREQ[step], bass = voice === 'bass', ring = bass ? 0.38 : 0.26, H = MUSIC.human;
    t = Math.max(c.currentTime, t + either() * H.t); vol *= 1 + either() * H.vol;
    const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.setPeriodicWave(this.waves.lute); o.frequency.value = f;
    lp.type = 'lowpass'; lp.Q.value = 0.7; g.gain.value = 0;
    lp.frequency.setValueAtTime(bass ? 2600 : 5200, t); lp.frequency.setTargetAtTime(Math.max(500, f * (bass ? 4 : 2.5)), t, 0.07);      // (the bass keeps more of its overtones: a phone's speaker gives little under 250 Hz, and they are what is heard of it there)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, ring);
    o.connect(lp).connect(g).connect(this.gen);
    o.start(t); o.stop(t + ring * 6);
    if (this.heard) this.heard(voice, f, t, ring, step);
  }
  // The recorder: a breath for as long as the note is, a waver in it once it has stood a moment.
  blow(step, t, dur, vol) {
    const c = this.ctx, f = FREQ[step], end = t + dur - 0.035;
    const o = c.createOscillator(), g = c.createGain();
    o.setPeriodicWave(this.waves.flute); o.frequency.value = f; g.gain.value = 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.035); g.gain.setTargetAtTime(vol * 0.8, t + 0.035, 0.15); g.gain.setTargetAtTime(0, end, 0.03);
    if (dur > 0.4) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = 5.2; lg.gain.value = 0; lg.gain.setValueAtTime(0, t + 0.18); lg.gain.linearRampToValueAtTime(9, t + 0.42);      // (cents either way)
      l.connect(lg).connect(o.detune);
      l.start(t); l.stop(end + 0.2);
    }
    o.connect(g).connect(this.gen);
    o.start(t); o.stop(end + 0.2);
    if (this.heard) this.heard('flute', f, t, dur, step);
  }
  // The music box: a tine struck, ringing out.
  ping(step, t, vol, ring) {
    const c = this.ctx, f = FREQ[step];
    const o = c.createOscillator(), g = c.createGain();
    o.setPeriodicWave(this.waves.box); o.frequency.value = f; g.gain.value = 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, ring);
    o.connect(g).connect(this.gen);
    o.start(t); o.stop(t + ring * 6);
    if (this.heard) this.heard('box', f, t, ring, step);
  }
  // The tambourine: its jingles, once.
  jingle(t, vol) {
    const c = this.ctx, s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = audio.noiseBuf;
    hp.type = 'highpass'; hp.frequency.value = 5200; g.gain.value = 0;      // (nothing before its time: noise that begins between two samples would be heard at full for one of them)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, 0.035);
    s.connect(hp).connect(g).connect(this.gen);
    s.start(t, Math.random() * 0.6, 0.3);
    if (this.heard) this.heard('tamb', 0, t, 0.1, -1);
  }
}

export const music = new Music();
