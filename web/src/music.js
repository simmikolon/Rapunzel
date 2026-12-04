// The music. No file: a score, written down below, played note by note on the game's own synthesizer (audio.js:
// its context and its master, so SOUND off silences it with everything else; MUSIC on the settings' sign is its
// own switch). Two pieces, both in C major, the key the game's jingles are in (GO, a lantern, a run of suns), and
// both with a bar as long as a bounce on the spot (MUSIC.bar):
//   the ballad   a troubadour's tune in 6/8, as a jig is: the signs' music (the title, the towers' screen, the
//                stats, a round's end) and the treasury's
//   the romp     a round's: four beats to the bar and twice as quick, the eighths swung, a tune that gallops as
//                his hobby horse would, over four chords that go round, with a clap on two and four
//
// Who plays: a lute (a bass string and the strings over it, each piece its own ways: um-pa-pa, rolling, oom-pah,
// driving, on tiptoe, the witch's habanera), a recorder with the tune, a music box (the tune by itself, an octave
// over the recorder, or the answer where the tune rests), a tambourine, two wood blocks (clip-clop), hands that
// clap, and now and then the pogo's spring. A note is an oscillator with a wave and an envelope of its own;
// nothing is recorded.
//
// What is played where is a mood (MOODS): its piece, which of them play, and in which key. The moods of a piece
// are one tune: a mood is taken at the next bar line and the tune goes on. A mood in the minor is the same notes
// moved down two steps of the scale, which stays on the white keys: C major becomes A minor, and the jingles
// still fit. The witch's has the minor's seventh step raised besides (G sharp: the harmonic minor), is taken on
// the next beat and is kept for some bars. A mood of threat is entered with a run down, and left with a run up.
//
// The game asks in every frame for the mood it wants (play; main.js tune), as the beds of audio.js are asked for:
// the notes are put down a little ahead (MUSIC.ahead), and when nobody asks, it stops. No timer of its own.
import { audio } from './audio.js';
import { GRAVITY, JUMP_VY } from './config.js';
import { TREELINE_Y } from './altitude.js';

// `level` is all of it: 1 as it is, 0.7 quieter still. `vol`: each player's notes at their loudest. `bar`: a
// bar's seconds (1.57: the ballad's two beats are 76 a minute, the romp's four 153); `pace`: a piece's bars to
// that time (0.9: a tenth slower). `swing`: how much of a beat the romp's first eighth takes (0.5: even). `lead`: the silence before it begins, a round's after GO's jingle.
// `after`: at a round's end the signs' music comes this long after it (its own tune is heard first). `fall`: how
// soon it is gone when it stops (the echo rings on). `echo`: how much of each echo comes back, and how dull.
// `human`: how far a string is off the beat (seconds either way) and off its loudness. `waver`: the recorder's
// waver on a long note, cents either way.
export const MUSIC = {
  level: 1,
  vol: { bass: 0.075, lute: 0.045, stab: 0.026, flute: 0.036, box: 0.045, over: 0.016, tamb: 0.012, block: 0.02, clap: 0.016, boing: 0.06 },
  bar: (2 * JUMP_VY) / GRAVITY,
  pace: { ballad: 1, romp: 1 },
  swing: 0.58,
  ahead: 0.35,
  lead: { round: 0.45, sign: 0.25 },
  after: 2.6,
  fall: 0.07,
  echo: { fb: 0.3, damp: 2400 },
  human: { t: 0.005, vol: 0.12 },
  waver: 9,
};

// The players' waves: how strong each harmonic is, from the fundamental up.
const WAVES = {
  lute: [1, 0.5, 0.33, 0.2, 0.14, 0.08, 0.05, 0.03],
  flute: [1, 0.2, 0.2, 0.05, 0.03],
  box: [1, 0.06, 0, 0.2, 0, 0.05],
};

// A note's name as a step of the scale, counted from C0, seven to an octave; and a step's pitch (Hz): C major's,
// and the same with every G a semitone up (SHARP: with a mood's shift of -2, A minor's leading note).
const LETTERS = 'CDEFGAB', SCALE = [0, 2, 4, 5, 7, 9, 11];
const stepOf = (name) => LETTERS.indexOf(name[0]) + 7 * +name.slice(1);
export const FREQ = Float32Array.from({ length: 70 }, (_, s) => 16.3516 * 2 ** (Math.floor(s / 7) + SCALE[s % 7] / 12));
export const SHARP = FREQ.map((f, s) => (s % 7 === 4 ? f * 2 ** (1 / 12) : f));

// The chords: the lute's bass string on the first beat and on the second (`alt`), the two strings after a beat
// and the one above them where it rolls (`pa`, `top`), and the two it strikes together in the romp (`st`).
const CHORDS = {
  C: { bass: 'C3', alt: 'G3', pa: ['E4', 'G4'], top: 'C5', st: ['E4', 'G4'] },
  F: { bass: 'F3', alt: 'C3', pa: ['F4', 'A4'], top: 'C5', st: ['A3', 'C4'] },
  G: { bass: 'G3', alt: 'D3', pa: ['G4', 'B4'], top: 'D5', st: ['B3', 'D4'] },
  Am: { bass: 'A2', alt: 'E3', pa: ['A4', 'C5'], top: 'E5', st: ['C4', 'E4'] },
  Em: { bass: 'E3', alt: 'B2', pa: ['E4', 'G4'], top: 'B4', st: ['B3', 'E4'] },
};

// The ballad's tune, a line to a bar: a note and its length in eighths (six to a bar; one if none is given; `-`
// rests). A: the theme, eight bars, up the chord and down again as he goes. B: its middle part, running. A2: the
// theme as it comes back last, its first half another way round.
const BALLAD = {
  A: ['G5:2 E5 G5:2 C6', 'A5:2 G5 E5:3', 'F5:2 A5 G5:2 F5', 'E5:2 D5 D5:3', 'G5:2 E5 G5:2 C6', 'E6:2 D6 C6:2 B5', 'A5:2 F5 D5:2 B4', 'C5:3 -:3'],
  B: ['A5 B5 C6 B5:2 A5', 'G5:2 E5 G5:3', 'F5 G5 A5 G5:2 F5', 'E5:2 C5 E5:3', 'A5 B5 C6 D6:2 C6', 'B5:2 G5 E5:2 G5', 'A5:2 C6 A5:2 F5', 'G5:2 F5 D5:3'],
  A2: ['G5:2 E5 G5 A5 B5', 'C6:2 G5 E5:3', 'F5:2 A5 C6:2 A5', 'B5:2 G5 D5:3', 'G5:2 E5 G5:2 C6', 'E6:2 D6 C6:2 B5', 'A5:2 F5 D5:2 B4', 'C5:3 -:3'],
};
// The romp's, eight eighths to a bar. A: the gallop (two short and a long: da-da-dum), the same figure a step
// lower from bar to bar, and a stutter up into its last note. B: its middle part, off the beat (three, three and
// two). A2: the gallop as it comes back last, each bar reaching higher.
const ROMP = {
  A: ['E5 G5 C6:2 A5 G5 E5:2', 'D5 G5 B5:2 A5 G5 D5:2', 'C5 E5 A5:2 G5 E5 C5:2', 'F5 A5 C6 A5 G5:2 -:2',
    'E5 G5 C6:2 A5 G5 E5:2', 'D5 G5 B5:2 D6 B5 G5:2', 'A5 A5 F5:2 B5 B5 G5:2', 'C6:2 G5 E5 C5:2 -:2'],
  B: ['A5:2 C6 A5:3 G5:2', 'G5:2 C6 G5:3 E5:2', 'D5:2 G5 B5:3 A5:2', 'C6:2 A5 E5:3 -:2',
    'A5:2 C6 A5:3 G5:2', 'G5:2 C6 G5:3 E5:2', 'D5 E5 G5 A5 B5 D6 B5:2', 'D6:2 B5:2 G5:2 -:2'],
  A2: ['E5 G5 C6:2 E6 C6 G5:2', 'D5 G5 B5:2 D6 B5 G5:2', 'C5 E5 A5:2 C6 A5 E5:2', 'F5 A5 C6 A5 G5:2 -:2',
    'E5 G5 C6:2 A5 G5 E5:2', 'D5 G5 B5:2 D6 B5 G5:2', 'A5 A5 F5:2 B5 B5 G5:2', 'C6:2 G5 E5 C5:2 -:2'],
};
// ... and what answers where the romp's tune rests (`~`: the pogo's spring, a string that bends up an octave).
const NONE = '-:8';
const REPLY = {
  intro: [NONE, '-:6 D5 D5'],
  A: [NONE, NONE, NONE, '-:6 C6 G5', NONE, NONE, NONE, '-:6 ~C3:2'],
  B: [NONE, NONE, NONE, '-:6 E5 G5', NONE, NONE, NONE, '-:6 B4 D5'],
  rest: ['-:6 ~C3:2', '-:4 E5 C5 A4:2', '-:6 ~F3:2', '-:2 D5 E5 G5 A5 B5 D6'],
};

// A piece: its parts in their order, each with a chord to a bar (`F/G`: half a bar each). The intro is played
// once, when it begins; from A1 on it goes round (a `pass` each time). `steps`: the eighths to its bar; `swing`:
// see MUSIC; `echo`: how long its echo is, in bars.
const THEME = 'C C F G C Am F/G C', ROUND = 'C G Am F C G F/G C';
export const PIECES = {
  ballad: { steps: 6, swing: 0.5, echo: 1 / 2, form: [
    { name: 'intro', chords: 'C G' },
    { name: 'A1', chords: THEME, tune: BALLAD.A },
    { name: 'A2', chords: THEME, tune: BALLAD.A },
    { name: 'B', chords: 'Am Em F C Am Em F G', tune: BALLAD.B },
    { name: 'A3', chords: THEME, tune: BALLAD.A2 },
    { name: 'rest', chords: 'C F C G' }] },
  romp: { steps: 8, swing: MUSIC.swing, echo: 1 / 4, form: [
    { name: 'intro', chords: 'C G', reply: REPLY.intro },
    { name: 'A1', chords: ROUND, tune: ROMP.A, reply: REPLY.A },
    { name: 'A2', chords: ROUND, tune: ROMP.A, reply: REPLY.A },
    { name: 'B', chords: 'F C G Am F C G G', tune: ROMP.B, reply: REPLY.B },
    { name: 'A3', chords: ROUND, tune: ROMP.A2, reply: REPLY.A },
    { name: 'rest', chords: 'C Am F G', reply: REPLY.rest }] },
};

const chord = (name) => { const c = CHORDS[name]; return { name, bass: stepOf(c.bass), alt: stepOf(c.alt), pa: c.pa.map(stepOf), top: stepOf(c.top), st: c.st.map(stepOf) }; };
// (a bar's eighths: the note that begins on each, or none)
const slots = (text, steps) => {
  const out = new Array(steps).fill(null);
  let at = 0;
  for (const word of text.split(' ')) {
    const [name, n = 1] = word.split(':'), boing = name[0] === '~';
    if (name !== '-') out[at] = { s: stepOf(boing ? name.slice(1) : name), n: +n, boing };
    at += +n;
  }
  out.len = at;
  return out;
};
// Every bar of a piece: the part it belongs to, its chord (`b`: the second half's, where there are two), its tune
// and its answer; how long a bar of it is (seconds), and when each of its eighths is due, in bars (`off`: the
// romp's are swung).
for (const [name, P] of Object.entries(PIECES)) {
  P.name = name;
  P.bar = MUSIC.bar / MUSIC.pace[name];
  P.bars = P.form.flatMap((part) => part.chords.split(' ').map((names, i) => {
    const [a, b] = names.split('/');
    return { part: part.name, a: chord(a), b: b ? chord(b) : null, tune: part.tune ? slots(part.tune[i], P.steps) : null, reply: part.reply ? slots(part.reply[i], P.steps) : null };
  }));
  P.loop = P.bars.findIndex((b) => b.part !== 'intro');
  P.off = Float32Array.from({ length: P.steps + 1 }, (_, s) => (P.swing === 0.5 ? s / P.steps : (Math.floor(s / 2) + (s % 2) * P.swing) / (P.steps / 2)));
}
// A run of notes, an eighth each (a mood's sting): the steps, -1 where one is held.
const run = (text) => { const out = []; for (const word of text.split(' ')) { const [name, n = 1] = word.split(':'); out.push(stepOf(name)); for (let i = 1; i < +n; i++) out.push(-1); } return out; };
// (the wood blocks: E and B are in every key the moods have)
const BLOCK = { hi: stepOf('E5'), lo: stepOf('B4') };

// The moods. `piece`: which one; `shift`: steps of the scale it is moved by (-2: the minor); `sharp`: with the
// leading note; `wet`: how much echo; `level`: how loud beside the others; `plays`: who plays in which part, a
// table to a pass (they take turns). `quick`: taken on the next beat, not at the bar line; `stay`: kept for so
// many bars at least; `sting`: the run it is entered with (its notes as they sound); `waver`: the recorder's
// waver (cents; from the note's start), where it is not MUSIC's. The players:
//   u  the lute, um-pa-pa (the ballad)       f  the recorder has the tune       t  the tambourine
//   r  the lute, rolling                     l  the recorder, an octave lower   k  the wood blocks, clip-clop
//   s  the lute, a note or two               b  the music box has it (with the  c  hands clap on two and four
//   o  the lute, oom-pah (the romp from         recorder: an octave over it)
//      here: bass on one and three,          a  the answers where the tune rests (the music box; the recorder
//      two strings on two and four)             where the box has the tune), and the pogo's spring
//   n  on tiptoe: single strings, short
//   d  driving: the bass on every beat, the strings after each
//   x  the habanera: the bass long, short, long, long
const all = (who) => ({ intro: who, A1: who, A2: who, B: who, A3: who, rest: who });
// (the run a mood of threat is left with: up the mood's scale)
const RELIEF = run('C5 D5 E5 G5 C6:2');
export const MOODS = {
  // the signs (the title, the towers' screen, the stats, a round's end): the ballad, a music box over a harp
  sign: { piece: 'ballad', shift: 0, wet: 0.2, level: 0.8, plays: [{ intro: 'r', A1: 'br', A2: 'br', B: 'fr', A3: 'br', rest: 'r' }] },
  // the treasury: the ballad, the music box
  vault: { piece: 'ballad', shift: 0, wet: 0.3, level: 0.8, plays: [all('br')] },
  // a round outside, among the trees: the romp, all of them
  outside: { piece: 'romp', shift: 0, wet: 0.1, level: 1, plays: [
    { intro: 'oka', A1: 'foka', A2: 'fbokca', B: 'brta', A3: 'fboktca', rest: 'okca' },
    { intro: 'oka', A1: 'boka', A2: 'fokca', B: 'fota', A3: 'fboktca', rest: 'okta' }] },
  // above the trees: lighter, further away
  sky: { piece: 'romp', shift: 0, wet: 0.22, level: 0.95, plays: [{ intro: 'ra', A1: 'bra', A2: 'frta', B: 'bra', A3: 'fbrta', rest: 'ra' }] },
  // inside the tower: the minor, on tiptoe, in a hall
  inside: { piece: 'romp', shift: -2, wet: 0.26, level: 1, plays: [
    { intro: 'nk', A1: 'bnka', A2: 'lnka', B: 'bnta', A3: 'lbnka', rest: 'nka' },
    { intro: 'nk', A1: 'lnka', A2: 'bnkca', B: 'lnta', A3: 'lbnkca', rest: 'nka' }] },
  // a storm, a blizzard: the minor, driving, the recorder low
  storm: { piece: 'romp', shift: -2, wet: 0.14, level: 1, sting: run('A5 G5 E5 D5 C5 A4:3'), plays: [{ intro: 'dt', A1: 'ldt', A2: 'lbdt', B: 'ldta', A3: 'lbdtc', rest: 'dta' }] },
  // the witch is about (or her scissors): the minor with its leading note, a habanera, the recorder wavering
  witch: { piece: 'romp', shift: -2, sharp: true, wet: 0.2, level: 1, quick: true, stay: 3, waver: 30, sting: run('G5 F5 D5 B4 A4:2'), plays: [all('lbxk')] },
  // where the lights are out: the tune is gone, a string or two go on
  dark: { piece: 'romp', shift: -2, wet: 0.34, level: 0.9, plays: [all('s')] },
};
for (const M of Object.values(MOODS)) for (const P of M.plays) for (const part of Object.keys(P)) { const who = {}; for (const ch of P[part]) who[ch] = true; P[part] = who; }

// The mood of a round, by where he is and what is about (main.js asks in every frame of one). When he has fallen
// there is none: a life lost and a round's end have their own tunes. With a life left it is held, and goes on
// where it was when he is back at the stage's door; a round that is over begins it anew.
const witchy = (e) => e.kind === 'witch' || e.kind === 'scissors';
export function moodOf(world) {
  if (!world.player.alive) return world.canRetry ? 'hold' : null;
  if (world.darkness > 0.5) return 'dark';
  if (world.vault) return 'vault';
  if (world.enemies.some(witchy)) return 'witch';
  const kind = world.bg.weather.kind;
  if (!world.place.inside && (kind === 'storm' || kind === 'blizzard')) return 'storm';
  if (world.place.inside) return 'inside';
  return world.cam.y >= TREELINE_Y ? 'sky' : 'outside';
}

const either = () => Math.random() * 2 - 1;
// (how long a note of n eighths is that begins on the eighth s of a bar of P: seconds)
const span = (P, s, n) => (P.off[s + n] - P.off[s]) * P.bar;

class Music {
  constructor() {
    this.on = true;           // the player's setting (settings.js)
    this.ctx = null;          // the context its players are built on (audio's: build)
    this.state = 'off';       // 'on': it plays; 'held': a pause, it goes on from where it was; 'off': it begins anew
    this.name = null;         // the mood it plays, its table, its piece and its pitches
    this.mood = null;
    this.piece = null;
    this.freq = FREQ;
    this.want = null;         // the mood that is asked for: taken at the next bar line (or beat)
    this.who = null;          // who plays in the bar that is being put down
    this.bar = 0; this.s = 0; this.pass = 0;      // where it is: the bar of the piece, the eighth in it, how often it has gone round
    this.where = { ballad: { bar: 0, pass: 0 }, romp: { bar: 0, pass: 0 } };      // ... and where each piece was left for the other
    this.t0 = 0;              // when that bar began (the context's clock)
    this.stayed = 0;          // the bar lines since the mood was taken
    this.run = null; this.ran = 0; this.runShift = 0;      // a run that is being played in the tune's place, how far it is, the steps it is moved by
    this.gen = null;          // what plays since it last began goes through this (hush lets it fall)
    this.old = [];            // ... and the ones before, until they have rung out
    this.heard = null;        // (voice, hz, t, seconds, step): called for every note put down (tools/checks/music.mjs)
  }

  // The players, on audio's context: their waves, an echo to each piece (as long as a beat of it), the way out
  // through audio's master.
  build(c) {
    this.ctx = c; this.state = 'off'; this.name = null; this.mood = null; this.gen = null; this.old.length = 0;
    if (!c) return;
    const wave = (h) => { const im = new Float32Array(h.length + 1); im.set(h, 1); return c.createPeriodicWave(new Float32Array(h.length + 1), im); };
    this.waves = { lute: wave(WAVES.lute), flute: wave(WAVES.flute), box: wave(WAVES.box) };
    this.mix = c.createGain();
    this.out = c.createGain(); this.out.gain.value = MUSIC.level;
    this.mix.connect(this.out);
    this.sends = {};
    for (const [name, P] of Object.entries(PIECES)) {
      const send = this.sends[name] = c.createGain(), delay = c.createDelay(1.5), back = c.createGain(), damp = c.createBiquadFilter();
      send.gain.value = 0; delay.delayTime.value = P.bar * P.echo; back.gain.value = MUSIC.echo.fb; damp.type = 'lowpass'; damp.frequency.value = MUSIC.echo.damp;
      this.mix.connect(send).connect(delay).connect(damp).connect(this.out);
      damp.connect(back).connect(delay);
    }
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
    if (this.state !== 'on') this.begin(this.state === 'held' && name !== 'sign' && !!this.mood);
    let due = this.t0 + this.piece.off[this.s] * this.piece.bar;
    if (due < now) { this.t0 += now + 0.02 - due; due = now + 0.02; }      // (the page was away, or a frame took very long: it goes on from where it was)
    while (due < now + MUSIC.ahead) {
      this.enter(due);
      const P = this.piece;
      this.step(this.s, due);
      if (++this.s === P.steps) {
        this.s = 0; this.t0 += P.bar; this.stayed++;
        if (++this.bar === P.bars.length) { this.bar = P.loop; this.pass++; }
      }
      due = this.t0 + P.off[this.s] * P.bar;
    }
  }
  begin(goOn) {
    const c = this.ctx;
    this.gen = c.createGain();
    this.gen.connect(this.mix);
    this.state = 'on';
    this.run = null;
    if (goOn) { this.t0 = c.currentTime + 0.06 - this.piece.off[this.s] * this.piece.bar; return; }
    this.bar = 0; this.s = 0; this.pass = 0; this.name = null; this.mood = null;
    for (const k in this.where) { this.where[k].bar = 0; this.where[k].pass = 0; }
    this.piece = PIECES[MOODS[this.want].piece];
    this.t0 = c.currentTime + MUSIC.lead[this.want === 'sign' ? 'sign' : 'round'];
  }
  // It stops: what plays falls silent at once, the echo rings out. `hold`: to go on from here.
  hush(hold) {
    const t = this.ctx.currentTime;
    this.gen.gain.setTargetAtTime(0, t, MUSIC.fall);
    this.old.push({ g: this.gen, t: t + 1 });
    this.gen = null;
    this.state = hold ? 'held' : 'off';
  }
  // An eighth begins, due at `t`. The mood that is asked for is taken at a bar line (a quick one on any beat, if
  // it is of the same piece), but not while the one that plays is to stay.
  enter(t) {
    let taken = false;
    if (this.want !== this.name) {
      const M = MOODS[this.want], was = this.mood, same = !!was && M.piece === was.piece;
      const kept = same && was.stay > 0 && this.stayed < was.stay;
      if (!kept && (this.s === 0 || (same && M.quick && this.s % 2 === 0))) { this.take(M, was, same, t); taken = true; }
    }
    if (this.s === 0 || taken) this.who = this.mood.plays[this.pass % this.mood.plays.length][this.piece.bars[this.bar].part];
  }
  take(M, was, same, t) {
    if (!same) {
      // the other piece: this one is left where it is, that one goes on where it was left
      if (was) { const w = this.where[was.piece]; w.bar = this.bar; w.pass = this.pass; }
      const w = this.where[M.piece];
      this.bar = w.bar; this.pass = w.pass; this.piece = PIECES[M.piece];
    }
    this.name = this.want; this.mood = M; this.freq = M.sharp ? SHARP : FREQ; this.stayed = this.s === 0 ? 0 : -1;      // (the rest of a bar is not one of the bars it stays)
    const at = Math.max(t, this.ctx.currentTime);
    for (const k in this.sends) this.sends[k].gain.setTargetAtTime(k === M.piece ? M.wet : 0, at, 0.3);
    this.out.gain.setTargetAtTime(MUSIC.level * M.level, at, 0.3);
    // into a threat with its sting, out of one with a run up
    this.run = !same ? null : M.sting || (was.sting ? RELIEF : null);
    this.ran = 0; this.runShift = M.sting ? 0 : M.shift;
  }

  // The eighth `s` of the bar, due at `t`: every player's note that begins on it.
  step(s, t) {
    const P = this.piece, B = P.bars[this.bar], W = this.who, V = MUSIC.vol, sh = this.mood.shift;
    const half = P.steps / 2, two = !!B.b, ch = two && s >= half ? B.b : B.a;
    if (P.steps === 6) {
      const k = two ? s % 3 : s;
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
      if (W.t && (s === 3 || s === 5)) this.jingle(t, s === 3 ? V.tamb : V.tamb * 0.55);
    } else {
      const k = s % 4, beat = s % 2 === 0;      // (k: the eighth of the half bar; the beats are the even ones)
      if (W.o) {
        // oom-pah: the bass on one and three, two strings struck together on two and four
        if (k === 0) this.pluck('bass', (s === 0 || two ? ch.bass : ch.alt) + sh, t, s === 0 ? V.bass : V.bass * 0.85);
        else if (k === 2) this.strike(ch, sh, t, V.stab);
      } else if (W.n) {
        // on tiptoe: the same with one short string at a time, and one more before the bar line
        if (k === 0) this.pluck('bass', (s === 0 || two ? ch.bass : ch.alt) + sh, t, V.bass * 0.8, 0.16);
        else if (k === 2) this.pluck('lute', ch.st[s === 2 ? 1 : 0] + sh, t, V.lute * 0.8, 0.09);
        else if (s === 7) this.pluck('lute', ch.st[1] + sh, t, V.lute * 0.5, 0.09);
      } else if (W.d) {
        // driving: the bass on every beat, the strings after each
        if (beat) this.pluck('bass', (s === 4 && !two ? ch.alt : ch.bass) + sh, t, s === 0 ? V.bass : V.bass * 0.8, 0.2);
        else this.strike(ch, sh, t, V.stab * (k === 3 ? 0.9 : 0.7));
      } else if (W.x) {
        // the habanera: long, short, long, long (root, fifth, root, fifth), the strings on two and four
        if (s === 0 || s === 4) this.pluck('bass', ch.bass + sh, t, s === 0 ? V.bass : V.bass * 0.85);
        else if (s === 3 || s === 6) this.pluck('bass', ch.alt + sh, t, V.bass * 0.7, 0.2);
        if (k === 2) this.strike(ch, sh, t, V.stab * 0.7);
      } else if (W.r) {
        // rolling: the bass, then up the chord and down again
        if (k === 0 && (s === 0 || two)) this.pluck('bass', ch.bass + sh, t, V.bass * 0.9);
        else if (s !== 1 && s !== 5) this.pluck('lute', (two ? ch.pa[k - 2] : s === 4 ? ch.top : s < 4 ? ch.pa[s - 2] : ch.pa[7 - s]) + sh, t, s === 4 ? V.lute : V.lute * 0.85);
      } else if (W.s) {
        if (s === 0) this.pluck('bass', ch.bass + sh, t, V.bass * 0.8);
        else if (s === 3 || s === 6) this.pluck('lute', ch.pa[s === 3 ? 1 : 0] + sh, t, V.lute * (s === 3 ? 0.9 : 0.7));
      }
      if (W.k && k < 2) this.knock(k === 0 ? BLOCK.hi : BLOCK.lo, t, k === 0 ? V.block : V.block * 0.7);
      if (W.c && k === 2) this.clap(t, V.clap);
      if (W.t && (k === 2 || s === 7)) this.jingle(t, k === 2 ? V.tamb : V.tamb * 0.5);
    }
    // a run in the tune's place (a mood's sting): the music box, a string under it
    if (this.run) {
      const n = this.ran < this.run.length ? this.run[this.ran] : -2;
      this.ran++;
      if (n >= 0) { this.ping(n + this.runShift, t, V.box, 0.24); this.pluck('lute', n + this.runShift - 7, t, V.lute, 0.2); }
      if (n === -2) this.run = null; else return;
    }
    const n = B.tune && B.tune[s];
    if (n) {
      const low = W.l ? 7 : 0;
      if (W.f || W.l) this.blow(n.s + sh - low, t, span(P, s, n.n) * (P.steps === 6 ? 1 : 0.88), V.flute);
      if (W.b) this.ping(n.s + sh + (W.f ? 7 : 0), t, W.f || W.l ? V.over : V.box, W.f || W.l ? 0.2 : 0.32);
    }
    const a = W.a && B.reply && B.reply[s];
    if (a) {
      if (a.boing) this.boing(a.s + sh, t, V.boing);
      else if (W.b && !W.f && !W.l) this.blow(a.s + sh, t, span(P, s, a.n) * 0.88, V.flute * 0.85);
      else this.ping(a.s + sh, t, V.box * 0.8, 0.24);
    }
  }

  // A string: bright as it is plucked, duller as it rings (a filter that closes), not quite on the beat.
  pluck(voice, step, t, vol, ring = voice === 'bass' ? 0.38 : 0.26) {
    const c = this.ctx, f = this.freq[step], bass = voice === 'bass', H = MUSIC.human;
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
  // Two strings struck together, short (the chord on two and four).
  strike(ch, shift, t, vol) {
    this.pluck('lute', ch.st[0] + shift, t, vol, 0.1);
    this.pluck('lute', ch.st[1] + shift, t, vol, 0.1);
  }
  // The pogo's spring: a string that bends up an octave as it rings.
  boing(step, t, vol) {
    const c = this.ctx, f = this.freq[step];
    const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.setPeriodicWave(this.waves.lute);
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2, t + 0.2);
    lp.type = 'lowpass'; lp.Q.value = 2; g.gain.value = 0;
    lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(2400, t + 0.2);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.setTargetAtTime(0, t + 0.05, 0.11);
    o.connect(lp).connect(g).connect(this.gen);
    o.start(t); o.stop(t + 0.8);
    if (this.heard) this.heard('boing', f, t, 0.3, step);
  }
  // The recorder: a breath for as long as the note is, a waver in it once it has stood a moment (the witch's
  // wavers from the start, and wide).
  blow(step, t, dur, vol) {
    const c = this.ctx, f = this.freq[step], rise = Math.min(0.035, dur * 0.2), end = t + dur - 0.035, wide = this.mood.waver;
    const o = c.createOscillator(), g = c.createGain();
    o.setPeriodicWave(this.waves.flute); o.frequency.value = f; g.gain.value = 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.setTargetAtTime(vol * 0.8, t + rise, 0.15); g.gain.setTargetAtTime(0, end, 0.03);
    if (dur > 0.4 || (wide && dur > 0.2)) {
      const l = c.createOscillator(), lg = c.createGain(), from = wide ? 0.04 : 0.18;
      l.frequency.value = wide ? 6.4 : 5.2; lg.gain.value = 0; lg.gain.setValueAtTime(0, t + from); lg.gain.linearRampToValueAtTime(wide || MUSIC.waver, t + from + (wide ? 0.1 : 0.24));      // (cents either way)
      l.connect(lg).connect(o.detune);
      l.start(t); l.stop(end + 0.2);
    }
    o.connect(g).connect(this.gen);
    o.start(t); o.stop(end + 0.2);
    if (this.heard) this.heard('flute', f, t, dur, step);
  }
  // The music box: a tine struck, ringing out.
  ping(step, t, vol, ring) {
    const c = this.ctx, f = this.freq[step];
    const o = c.createOscillator(), g = c.createGain();
    o.setPeriodicWave(this.waves.box); o.frequency.value = f; g.gain.value = 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, ring);
    o.connect(g).connect(this.gen);
    o.start(t); o.stop(t + ring * 6);
    if (this.heard) this.heard('box', f, t, ring, step);
  }
  // A wood block: a knock that drops to its note at once and is gone (two of them are a hoof's clip-clop).
  knock(step, t, vol) {
    const c = this.ctx, f = FREQ[step];
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.012); g.gain.value = 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, 0.022);
    o.connect(g).connect(this.gen);
    o.start(t); o.stop(t + 0.2);
    if (this.heard) this.heard('block', f, t, 0.05, step);
  }
  // Hands: three claps as one (nobody claps quite together), then the room.
  clap(t, vol) {
    const c = this.ctx, s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = audio.noiseBuf;
    bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.1; g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    for (let i = 0; i < 3; i++) { const at = t + i * 0.011; g.gain.linearRampToValueAtTime(vol, at + 0.002); if (i < 2) g.gain.linearRampToValueAtTime(vol * 0.25, at + 0.01); }
    g.gain.setTargetAtTime(0, t + 0.024, 0.04);
    s.connect(bp).connect(g).connect(this.gen);
    s.start(t, Math.random() * 0.5, 0.4);
    if (this.heard) this.heard('clap', 0, t, 0.12, -1);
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
