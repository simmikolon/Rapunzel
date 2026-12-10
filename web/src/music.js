// The music. No file: a score, written down below, played note by note on the game's own synthesizer (audio.js:
// its context and its master, so SOUND off silences it with everything else; MUSIC on the settings' sign is its
// own switch). Six pieces, all on the white keys, as the game's jingles are (GO, a lantern, a run of suns), the
// first four with a bar as long as a bounce on the spot (MUSIC.bar):
//   the ballad   a troubadour's tune in 6/8, as a jig is: the signs' music (the title, the towers' screen, the
//                stats) and the treasury's
//   the romp     a round's outside: four beats to the bar and twice as quick, the eighths swung, a tune that
//                gallops as his hobby horse would, over four chords that go round, with a clap on two and four
//   the prowl    a round's inside the tower: a little dark and still merry. D minor with its bright sixth (the
//                Dorian mode), the tune low, a bassoon's, a bass string plucked under every note of it
//   the dash     while a power-up runs: four bars that go round, even eighths, the bass leaping octaves, the
//                music box running up and down the chords
//   the recap    a round's end, under the summary: sober. A lute alone, slower, plain and dry
//   the scamper  in the squirrel's hollow tree (the witch's spell `squirrel`): a galop, a third quicker than the
//                romp, even eighths. A xylophone has the tune, which chatters as a squirrel does, runs up the
//                scale and stops dead; its middle part goes on tiptoe in the minor, a bassoon under it
//
// Who plays: a lute (a bass string and the strings over it, each piece its own ways: um-pa-pa, rolling, oom-pah,
// driving, on tiptoe, the witch's habanera), a recorder with the tune, a bassoon with the tower's, a music box
// (the tune by itself, an octave over the recorder, or the answer where the tune rests), a tambourine, two wood
// blocks (clip-clop), hands that clap, a xylophone (the squirrel's), and now and then the pogo's spring. A note
// is an oscillator with a wave and an envelope of its own; nothing is recorded.
//
// What is played where is a mood (MOODS): its piece, which of them play, and in which key. The moods of a piece
// are one tune: a mood is taken at the next bar line and the tune goes on; a mood of another piece leaves this
// one where it is and goes on where that one was left. A mood in the minor is the same notes moved down two steps
// of the scale, which stays on the white keys: C major becomes A minor, and the jingles still fit. The witch's
// has the minor's seventh step raised besides (G sharp: the harmonic minor), is taken on the next beat and is
// kept for some bars. A mood of threat is entered with a run down, and left with a run up.
//
// The game asks in every frame for the mood it wants (play; main.js tune), as the beds of audio.js are asked for:
// the notes are put down a little ahead (MUSIC.ahead), and when nobody asks, it stops. No timer of its own.
import { audio } from './audio.js';
import { GRAVITY, JUMP_VY } from './config.js';
import { treeline } from './altitude.js';

// `level` is all of it: 1 as it is, 0.7 quieter still. `vol`: each player's notes at their loudest. `bar`: a
// bar's seconds (1.57: the ballad's two beats are 76 a minute, the romp's four 153); `pace`: a piece's bars to
// that time (0.8: a fifth slower; 4/3: a third quicker, 204 beats a minute). `swing`: how much of a beat the romp's first eighth takes (0.5: even).
// `lead`: the silence before it begins, a round's after GO's jingle. `after`: at a round's end the recap comes
// this long after it (the end's own tune is heard first). `early`: a power-up's music is no longer asked for
// this long before the power-up is over (a mood is taken about that much after it is asked for). `fall`: how
// soon it is gone when it stops (the echo rings on). `echo`: how much of each echo comes back, and how dull.
// `human`: how far a string is off the beat (seconds either way) and off its loudness. `waver`: the recorder's
// waver on a long note, cents either way.
export const MUSIC = {
  level: 1,
  vol: { bass: 0.075, lute: 0.045, stab: 0.026, flute: 0.036, reed: 0.042, box: 0.045, over: 0.016, tamb: 0.012, block: 0.02, clap: 0.016, boing: 0.06, xylo: 0.06 },
  bar: (2 * JUMP_VY) / GRAVITY,
  pace: { ballad: 1, romp: 1, prowl: 1, dash: 1, recap: 0.8, scamper: 4 / 3 },
  swing: 0.58,
  ahead: 0.35,
  lead: { round: 0.45, sign: 0.25 },
  after: 2.6,
  early: 0.5,
  fall: 0.07,
  echo: { fb: 0.3, damp: 2400 },
  human: { t: 0.005, vol: 0.12 },
  waver: 9,
};

// The players' waves: how strong each harmonic is, from the fundamental up.
const WAVES = {
  lute: [1, 0.5, 0.33, 0.2, 0.14, 0.08, 0.05, 0.03],
  flute: [1, 0.2, 0.2, 0.05, 0.03],
  reed: [1, 0.8, 0.62, 0.5, 0.36, 0.3, 0.2, 0.16, 0.1, 0.08, 0.05, 0.04],
  box: [1, 0.06, 0, 0.2, 0, 0.05],
  xylo: [1, 0.04, 0.34, 0, 0.06, 0.1],
};

// A note's name as a step of the scale, counted from C0, seven to an octave; and a step's pitch (Hz): C major's,
// and the same with every G a semitone up (SHARP: with a mood's shift of -2, A minor's leading note).
const LETTERS = 'CDEFGAB', SCALE = [0, 2, 4, 5, 7, 9, 11];
const stepOf = (name) => LETTERS.indexOf(name[0]) + 7 * +name.slice(1);
export const FREQ = Float32Array.from({ length: 70 }, (_, s) => 16.3516 * 2 ** (Math.floor(s / 7) + SCALE[s % 7] / 12));
export const SHARP = FREQ.map((f, s) => (s % 7 === 4 ? f * 2 ** (1 / 12) : f));

// The chords: the lute's bass string on the first beat and on the second (`alt`), the two strings after a beat
// and the one above them where it rolls (`pa`, `top`), and the two it strikes together (`st`).
const CHORDS = {
  C: { bass: 'C3', alt: 'G3', pa: ['E4', 'G4'], top: 'C5', st: ['E4', 'G4'] },
  F: { bass: 'F3', alt: 'C3', pa: ['F4', 'A4'], top: 'C5', st: ['A3', 'C4'] },
  G: { bass: 'G3', alt: 'D3', pa: ['G4', 'B4'], top: 'D5', st: ['B3', 'D4'] },
  Am: { bass: 'A2', alt: 'E3', pa: ['A4', 'C5'], top: 'E5', st: ['C4', 'E4'] },
  Em: { bass: 'E3', alt: 'B2', pa: ['E4', 'G4'], top: 'B4', st: ['B3', 'E4'] },
  Dm: { bass: 'D3', alt: 'A2', pa: ['F4', 'A4'], top: 'D5', st: ['D4', 'F4'] },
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
// The prowl's, written where the bassoon plays it: an octave under the romp's. A: a skip (long, short, a note
// held over the beat, short, long), up the chord of D minor and up the bright one of G. B: its middle part,
// broader, in F. A2: the skip as it comes back last, running up into each bar.
const PROWL = {
  A: ['D4:2 F4 A4:2 G4 F4:2', 'G4:2 B4 D5:2 B4 G4:2', 'A4:2 F4 D4:2 E4 F4:2', 'E4:2 C4 E4:2 C4 -:2',
    'D4:2 F4 A4:2 G4 F4:2', 'G4:2 B4 D5:2 E5 D5:2', 'C5:2 G4 E4 A4:2 E4 C4', 'D4:2 A3 D4:2 -:3'],
  B: ['A4:2 C5:2 F5:3 E5', 'E5:2 G4:2 C5:4', 'D5:2 A4:2 F5:3 E5', 'E5:2 C5:2 A4:2 -:2',
    'A4:2 C5:2 F5:3 E5', 'G5:2 E5:2 C5:4', 'B4 C5 D5 E5 F5 G5 D5:2', 'E5:2 C5:2 A4:2 -:2'],
  A2: ['D4 E4 F4 A4:2 G4 F4:2', 'G4 A4 B4 D5:2 B4 G4:2', 'A4 G4 F4 D4:2 E4 F4:2', 'E4:2 C4 E4:2 C4 -:2',
    'D4:2 F4 A4:2 G4 F4:2', 'G4:2 B4 D5:2 E5 D5:2', 'C5:2 G4 E4 A4:2 E4 C4', 'D4:2 A3 D4:2 -:3'],
};
const PROWL_REPLY = {
  intro: [NONE, '-:6 A5 A5'],
  A: [NONE, NONE, NONE, '-:6 G5 E5', NONE, NONE, NONE, '-:6 ~D3:2'],
  B: [NONE, NONE, NONE, '-:6 E5 A5', NONE, NONE, NONE, '-:6 E5 C5'],
  rest: ['-:6 ~D3:2', '-:4 E5 G5 E5:2', '-:6 ~D3:2', '-:2 A4 B4 C5 D5 E5 A5'],
};
// The dash's four bars: the recorder's call (a long note and a short one, climbing), and under it what the music
// box runs (`fig`: up and down the chord, an eighth each).
const DASH = {
  tune: ['G5:3 G5 A5:3 A5', 'G5:3 G5 B5:3 B5', 'C6:3 C6 A5:3 A5', 'B5:3 B5 D6:4'],
  fig: ['G5 C6 E6 C6 A5 C6 F6 C6', 'G5 C6 E6 G6 D6 B5 G5 B5', 'E6 C6 A5 C6 F6 C6 A5 C6', 'D6 B5 G5 B5 D6 G6 D6 B5'],
};
// The recap's eight: long notes that come down a step at a time and say no more than they must.
const RECAP = ['E5:4 G5:4', 'D5:6 B4:2', 'C5:4 E5:4', 'B4:6 -:2', 'A4:4 C5:4', 'G4:4 C5:4', 'A4:2 C5:2 F5:4', 'D5:6 -:2'];
// The scamper's, eight even eighths to a bar. A: the squirrel's chatter (three quick notes on one pitch, then
// off it and back), the same a step lower, a run up the scale as it runs up its tree, two hops at the top, and
// it stops dead. B: its middle part, on tiptoe in the minor, written where the bassoon plays it (the xylophone
// an octave over it), with a chatter where it stops to listen. A2: the chatter as it comes back last, reaching
// higher, with no stop before its end.
const SCAMPER = {
  A: ['G5 G5 G5 E5 G5 C6 G5:2', 'F5 F5 F5 D5 F5 B5 G5:2', 'D5 E5 F5 G5 A5 B5 C6 D6', 'E6:2 C6:2 -:4',
    'G5 G5 G5 E5 G5 C6 G5:2', 'A5 A5 A5 F5 A5 C6 A5:2', 'D6 C6 B5 A5 G5 F5 E5 D5', 'C5:2 C6:2 -:4'],
  B: ['A3:2 C4:2 E4:2 C4:2', 'A3:2 C4:2 E4 E4 E4:2', 'D4:2 F4:2 A4:2 F4:2', 'E4 E4 E4:2 -:4',
    'A3:2 C4:2 E4:2 C4:2', 'D4:2 F4:2 A4 A4 A4:2', 'G3 A3 B3 C4 D4 E4 F4 G4', 'B4:2 D5:2 -:4'],
  A2: ['G5 G5 G5 E5 G5 C6 E6:2', 'F5 F5 F5 D5 F5 B5 D6:2', 'D5 E5 F5 G5 A5 B5 C6 D6', 'E6 D6 C6 B5 C6:2 -:2',
    'G5 G5 G5 E5 G5 C6 G5:2', 'A5 A5 A5 F5 A5 C6 A5:2', 'D6 C6 B5 A5 G5 F5 E5 D5', 'C5 E5 G5 C6 C6:2 -:2'],
};
// ... and what answers where it stops: the pogo's spring, an acorn that tumbles down the chord, the chatter from
// further up the tree, and three notes up into the tune whenever it begins.
const UP = '-:5 D5 E5 F5';
const SCAMPER_REPLY = {
  intro: ['G5 G5 G5:2 -:4', 'G5 G5 G5:2 - D5 E5 F5'],
  A: [NONE, NONE, NONE, '-:4 ~C3:2 -:2', NONE, NONE, NONE, '-:4 G4 E4 C4:2'],
  B: [NONE, NONE, NONE, '-:4 E6 E6 E6:2', NONE, NONE, NONE, UP],
  A2: [NONE, NONE, NONE, '-:6 ~C3:2', NONE, NONE, NONE, '-:6 ~C3:2'],
  rest: ['G5 G5 G5:2 -:2 ~C3:2', UP],
};

// A piece: its parts in their order, each with a chord to a bar (`F/G`: half a bar each). An intro is played
// once, when the music begins with it; from the next part on it goes round (a `pass` each time). `steps`: the
// eighths to its bar, `beat`: to its beat; `swing`: see MUSIC; `echo`: how long its echo is, in bars. `high`:
// the music box plays so many steps over what is written (the prowl's tune is the bassoon's); `tonic`: its scale
// begins so many steps over C; `relief`: a threat is left for it with a run up; `fresh`: it begins at its top
// whenever it is taken.
const THEME = 'C C F G C Am F/G C', ROUND = 'C G Am F C G F/G C', SKIP = 'Dm G Dm C Dm G C/Am Dm', GALOP = 'C G G C C F G C';
export const PIECES = {
  ballad: { steps: 6, beat: 3, swing: 0.5, echo: 1 / 2, form: [
    { name: 'intro', chords: 'C G' },
    { name: 'A1', chords: THEME, tune: BALLAD.A },
    { name: 'A2', chords: THEME, tune: BALLAD.A },
    { name: 'B', chords: 'Am Em F C Am Em F G', tune: BALLAD.B },
    { name: 'A3', chords: THEME, tune: BALLAD.A2 },
    { name: 'rest', chords: 'C F C G' }] },
  romp: { steps: 8, beat: 2, swing: MUSIC.swing, echo: 1 / 4, relief: true, form: [
    { name: 'intro', chords: 'C G', reply: REPLY.intro },
    { name: 'A1', chords: ROUND, tune: ROMP.A, reply: REPLY.A },
    { name: 'A2', chords: ROUND, tune: ROMP.A, reply: REPLY.A },
    { name: 'B', chords: 'F C G Am F C G G', tune: ROMP.B, reply: REPLY.B },
    { name: 'A3', chords: ROUND, tune: ROMP.A2, reply: REPLY.A },
    { name: 'rest', chords: 'C Am F G', reply: REPLY.rest }] },
  prowl: { steps: 8, beat: 2, swing: MUSIC.swing, echo: 1 / 4, relief: true, high: 7, tonic: 1, form: [
    { name: 'intro', chords: 'Dm Dm', reply: PROWL_REPLY.intro },
    { name: 'A1', chords: SKIP, tune: PROWL.A, reply: PROWL_REPLY.A },
    { name: 'A2', chords: SKIP, tune: PROWL.A, reply: PROWL_REPLY.A },
    { name: 'B', chords: 'F C Dm Am F C G Am', tune: PROWL.B, reply: PROWL_REPLY.B },
    { name: 'A3', chords: SKIP, tune: PROWL.A2, reply: PROWL_REPLY.A },
    { name: 'rest', chords: 'Dm C Dm Am', reply: PROWL_REPLY.rest }] },
  dash: { steps: 8, beat: 2, swing: 0.5, echo: 1 / 4, fresh: true, form: [
    { name: 'A1', chords: 'C/F C/G Am/F G', tune: DASH.tune, fig: DASH.fig }] },
  recap: { steps: 8, beat: 2, swing: 0.5, echo: 1 / 4, form: [
    { name: 'A1', chords: 'C G Am Em F C F G', tune: RECAP }] },
  scamper: { steps: 8, beat: 2, swing: 0.5, echo: 1 / 4, fresh: true, form: [
    { name: 'intro', chords: 'C G', reply: SCAMPER_REPLY.intro },
    { name: 'A1', chords: GALOP, tune: SCAMPER.A, reply: SCAMPER_REPLY.A },
    { name: 'A2', chords: GALOP, tune: SCAMPER.A, reply: SCAMPER_REPLY.A },
    { name: 'B', chords: 'Am Am Dm Em Am Dm G G', tune: SCAMPER.B, reply: SCAMPER_REPLY.B },
    { name: 'A3', chords: GALOP, tune: SCAMPER.A2, reply: SCAMPER_REPLY.A2 },
    { name: 'rest', chords: 'C G', reply: SCAMPER_REPLY.rest }] },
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
// Every bar of a piece: the part it belongs to, its chord (`b`: the second half's, where there are two), its
// tune, its answer and what runs under it; how long a bar of it is (seconds), and when each of its eighths is
// due, in bars (`off`: the swung ones late).
for (const [name, P] of Object.entries(PIECES)) {
  P.name = name;
  P.bar = MUSIC.bar / MUSIC.pace[name];
  P.high = P.high || 0; P.tonic = P.tonic || 0;
  const line = (part, key, i) => (part[key] ? slots(part[key][i], P.steps) : null);
  P.bars = P.form.flatMap((part) => part.chords.split(' ').map((names, i) => {
    const [a, b] = names.split('/');
    return { part: part.name, a: chord(a), b: b ? chord(b) : null, tune: line(part, 'tune', i), reply: line(part, 'reply', i), fig: line(part, 'fig', i) };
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
// table to a pass (they take turns). `quick`: taken on the next beat, not at the bar line, and though another
// is to stay; `brief`: left on the next beat; `stay`: kept for so many bars at least; `sting`: the run it is
// entered with (its notes as they sound); `waver`: the recorder's waver (cents; from the note's start), where
// it is not MUSIC's. The players:
//   u  the lute, um-pa-pa (the ballad)       f  the recorder has the tune       t  the tambourine, on two and four
//   r  the lute, rolling                     l  the recorder, an octave lower   j  ... after every beat
//   s  the lute, a note or two               g  the bassoon has it              k  the wood blocks, clip-clop
//   o  the lute, oom-pah (four beats to      p  a bass string plucked under     c  hands clap on two and four
//      the bar from here: bass on one and       every note of the tune
//      three, two strings on two and four)   b  the music box has it (with another: an octave over it)
//   e  only the two strings on two and four  m  the lute has it
//   n  on tiptoe: single strings, short      i  the music box runs up and down the chord under it
//   d  driving: the bass on every beat,      a  the answers where the tune rests (the music box; the recorder
//      the strings after each                   where the box has the tune), and the pogo's spring
//   x  the habanera: the bass long, short, long, long
//   y  the bass leaps octaves, an eighth each
//   q  plain: the bass on one, a string on every other beat
//   w  the xylophone has the tune (an octave over the bassoon, where that has it too), and the answers
const all = (who) => ({ intro: who, A1: who, A2: who, B: who, A3: who, rest: who });
// (the run a mood of threat is left with: up the scale of the mood that follows)
const RELIEF = run('C5 D5 E5 G5 C6:2');
export const MOODS = {
  // the signs (the title, the towers' screen, the stats): the ballad, a music box over a harp
  sign: { piece: 'ballad', shift: 0, wet: 0.2, level: 0.8, plays: [{ intro: 'r', A1: 'br', A2: 'br', B: 'fr', A3: 'br', rest: 'r' }] },
  // the treasury: the ballad, the music box
  vault: { piece: 'ballad', shift: 0, wet: 0.3, level: 0.8, plays: [all('br')] },
  // a round outside, among the trees: the romp, all of them
  outside: { piece: 'romp', shift: 0, wet: 0.1, level: 1, plays: [
    { intro: 'oka', A1: 'foka', A2: 'fbokca', B: 'brta', A3: 'fboktca', rest: 'okca' },
    { intro: 'oka', A1: 'boka', A2: 'fokca', B: 'fota', A3: 'fboktca', rest: 'okta' }] },
  // above the trees: lighter, further away
  sky: { piece: 'romp', shift: 0, wet: 0.22, level: 0.95, plays: [{ intro: 'ra', A1: 'bra', A2: 'frta', B: 'bra', A3: 'fbrta', rest: 'ra' }] },
  // inside the tower: the prowl, the bassoon low with a bass string under it, in a hall
  inside: { piece: 'prowl', shift: 0, wet: 0.24, level: 1, plays: [
    { intro: 'nka', A1: 'gpeka', A2: 'gpbekca', B: 'bnta', A3: 'gpbektca', rest: 'nkca' },
    { intro: 'nka', A1: 'bnka', A2: 'gpekca', B: 'gpeta', A3: 'gpbektca', rest: 'nkta' }] },
  // a storm, a blizzard: the romp in the minor, driving, the recorder low
  storm: { piece: 'romp', shift: -2, wet: 0.14, level: 1, sting: run('A5 G5 E5 D5 C5 A4:3'), plays: [{ intro: 'dt', A1: 'ldt', A2: 'lbdt', B: 'ldta', A3: 'lbdtc', rest: 'dta' }] },
  // the witch is about (or her scissors): the minor with its leading note, a habanera, the recorder wavering
  witch: { piece: 'romp', shift: -2, sharp: true, wet: 0.2, level: 1, quick: true, stay: 3, waver: 30, sting: run('G5 F5 D5 B4 A4:2'), plays: [all('lbxk')] },
  // where the lights are out: the prowl with its tune gone, a string or two go on
  dark: { piece: 'prowl', shift: 0, wet: 0.34, level: 0.9, plays: [all('s')] },
  // a power-up runs: the dash, from the next beat until the beat it is over
  power: { piece: 'dash', shift: 0, wet: 0.1, level: 1, quick: true, brief: true, plays: [all('fiyecj')] },
  // a round's end, under the summary: the recap, a lute alone, dry
  over: { piece: 'recap', shift: 0, wet: 0.05, level: 0.9, brief: true, plays: [all('qm')] },
  // in the squirrel's hollow tree (the witch's spell `squirrel`): the scamper, the xylophone, dry as a tree is
  // within. No wood blocks: the woodpecker's knock is a warning, and it is wood on wood too
  hollow: { piece: 'scamper', shift: 0, wet: 0.06, level: 0.85, plays: [
    { intro: 'nwa', A1: 'woja', A2: 'wloca', B: 'gwnta', A3: 'wfocja', rest: 'nwa' },
    { intro: 'nwa', A1: 'wfoja', A2: 'wocja', B: 'gwnta', A3: 'wfocja', rest: 'nwa' }] },
};
for (const M of Object.values(MOODS)) for (const P of M.plays) for (const part of Object.keys(P)) { const who = {}; for (const ch of P[part]) who[ch] = true; P[part] = who; }

// The mood of a round, by where he is and what is about (main.js asks in every frame of one). A life lost stops
// nothing where the good fairy comes: she has him in a moment, and the music plays on while she holds time.
// Where a life lost is the last door (a tower without her) it is held, and goes on where it was when he is back
// at the door. With no life left there is none: a round's end has its own tune, and a round that is over begins
// it anew. A power-up's is over all the others, and is given up a moment before the power-up is (MUSIC.early).
// In the squirrel's tree nothing of the tower is about: its own, whatever else.
const witchy = (e) => e.kind === 'witch' || e.kind === 'scissors';
export function moodOf(world) {
  const pl = world.player;
  if (!pl.alive && !(world.canRetry && world.fairyComes)) return world.canRetry ? 'hold' : null;      // (the good fairy brings him back and it plays on; a door holds it)
  if (world.hollowed) return 'hollow';
  if (pl.power && pl.powerT > MUSIC.early) return 'power';
  if (world.darkness > 0.5) return 'dark';
  if (world.vault) return 'vault';
  if (world.enemies.some(witchy)) return 'witch';
  const kind = world.bg.weather.kind;
  if (!world.place.inside && (kind === 'storm' || kind === 'blizzard')) return 'storm';
  if (world.place.inside) return 'inside';
  return world.cam.y >= treeline() ? 'sky' : 'outside';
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
    this.where = {};          // ... and where each piece was left for another (build)
    for (const name of Object.keys(PIECES)) this.where[name] = { bar: 0, pass: 0 };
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
    this.waves = { lute: wave(WAVES.lute), flute: wave(WAVES.flute), reed: wave(WAVES.reed), box: wave(WAVES.box), xylo: wave(WAVES.xylo) };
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
  // An eighth begins, due at `t`. The mood that is asked for is taken at a bar line; on any beat if it is a quick
  // one or the one that plays is brief; and not while the one that plays is to stay, unless it is a quick one.
  enter(t) {
    let taken = false;
    if (this.want !== this.name) {
      const M = MOODS[this.want], was = this.mood;
      const kept = !!was && was.stay > 0 && this.stayed < was.stay && !M.quick;
      if (!kept && (this.s === 0 || ((M.quick || (was && was.brief)) && this.s % this.piece.beat === 0))) { this.take(M, was, t); taken = true; }
    }
    if (this.s === 0 || taken) this.who = this.mood.plays[this.pass % this.mood.plays.length][this.piece.bars[this.bar].part];
  }
  take(M, was, t) {
    const P = PIECES[M.piece];
    if (!was || M.piece !== was.piece) {
      // another piece: this one is left where it is (a bar left in its middle will begin again), that one goes
      // on where it was left, without its intro, and its bar begins on this eighth
      if (was) { const w = this.where[was.piece]; w.bar = this.bar; w.pass = this.pass; }
      const w = this.where[M.piece];
      if (P.fresh) { w.bar = 0; w.pass = 0; }
      if (was && w.bar < P.loop) w.bar = P.loop;
      this.bar = w.bar; this.pass = w.pass; this.piece = P;
      this.s = 0; this.t0 = t;
    }
    this.name = this.want; this.mood = M; this.freq = M.sharp ? SHARP : FREQ;
    this.stayed = this.s === 0 ? 0 : -1;      // (the rest of a bar is not one of the bars it stays)
    const at = Math.max(t, this.ctx.currentTime);
    for (const k in this.sends) this.sends[k].gain.setTargetAtTime(k === M.piece ? M.wet : 0, at, 0.3);
    this.out.gain.setTargetAtTime(MUSIC.level * M.level, at, 0.3);
    // into a threat with its sting; out of one, into a round's piece, with a run up
    this.run = !was ? null : M.sting || (was.sting && P.relief ? RELIEF : null);
    this.ran = 0; this.runShift = M.sting ? 0 : M.shift + P.tonic;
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
      } else if (W.y) {
        // leaping: the bass on the beat, its octave after it
        this.pluck('bass', ch.bass + sh + (beat ? 0 : 7), t, beat ? V.bass * 0.85 : V.bass * 0.55, 0.12);
      } else if (W.q) {
        // plain: the bass on one (and on three, where the chord changes), a string on every other beat
        if (s === 0 || (two && s === 4)) this.pluck('bass', ch.bass + sh, t, V.bass * 0.85, 0.5);
        else if (beat) this.pluck('lute', ch.pa[s === 4 ? 1 : 0] + sh, t, V.lute * (s === 4 ? 0.8 : 0.65), 0.4);
      } else if (W.r) {
        // rolling: the bass, then up the chord and down again
        if (k === 0 && (s === 0 || two)) this.pluck('bass', ch.bass + sh, t, V.bass * 0.9);
        else if (s !== 1 && s !== 5) this.pluck('lute', (two ? ch.pa[k - 2] : s === 4 ? ch.top : s < 4 ? ch.pa[s - 2] : ch.pa[7 - s]) + sh, t, s === 4 ? V.lute : V.lute * 0.85);
      } else if (W.s) {
        if (s === 0) this.pluck('bass', ch.bass + sh, t, V.bass * 0.8);
        else if (s === 3 || s === 6) this.pluck('lute', ch.pa[s === 3 ? 1 : 0] + sh, t, V.lute * (s === 3 ? 0.9 : 0.7));
      }
      if (W.e && k === 2) this.strike(ch, sh, t, V.stab);
      if (W.k && k < 2) this.knock(k === 0 ? BLOCK.hi : BLOCK.lo, t, k === 0 ? V.block : V.block * 0.7);
      if (W.c && k === 2) this.clap(t, V.clap);
      if (W.t && (k === 2 || s === 7)) this.jingle(t, k === 2 ? V.tamb : V.tamb * 0.5);
      if (W.j && !beat) this.jingle(t, V.tamb * 0.6);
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
      const low = W.l ? 7 : 0, with_ = W.f || W.l || W.g, len = span(P, s, n.n);
      if (W.f || W.l) this.blow(n.s + sh - low, t, len * (P.steps === 6 ? 1 : 0.88), V.flute);
      if (W.g) this.hum(n.s + sh, t, len * 0.86, V.reed);
      if (W.p) this.pluck('bass', n.s + sh - 7, t, V.bass * 0.7, 0.16);
      if (W.m) this.pluck('lute', n.s + sh, t, V.lute * 1.25, 0.5);
      if (W.b) this.ping(n.s + sh + (W.f ? 7 : P.high), t, with_ ? V.over : V.box, with_ ? 0.2 : 0.32);
      if (W.w) this.tap(n.s + sh + (W.g ? 7 : 0), t, V.xylo);
    }
    const q = W.i && B.fig && B.fig[s];
    if (q) this.ping(q.s + sh, t, V.box * 0.55, 0.12);
    const a = W.a && B.reply && B.reply[s];
    if (a) {
      if (a.boing) this.boing(a.s + sh, t, V.boing);
      else if (W.b && !W.f && !W.l && !W.g) this.blow(a.s + sh, t, span(P, s, a.n) * 0.88, V.flute * 0.85);
      else if (W.w) this.tap(a.s + sh, t, V.xylo * 0.8);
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
  // The bassoon: a reed, full of overtones (they are what a phone's speaker gives of a low note), tongued, plain.
  hum(step, t, dur, vol) {
    const c = this.ctx, f = this.freq[step], rise = Math.min(0.03, dur * 0.2), end = t + dur - 0.04;
    const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.setPeriodicWave(this.waves.reed); o.frequency.value = f;
    lp.type = 'lowpass'; lp.Q.value = 1.4; lp.frequency.value = Math.min(2400, Math.max(900, f * 4.5)); g.gain.value = 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.setTargetAtTime(vol * 0.75, t + rise, 0.12); g.gain.setTargetAtTime(0, end, 0.03);
    o.connect(lp).connect(g).connect(this.gen);
    o.start(t); o.stop(end + 0.2);
    if (this.heard) this.heard('reed', f, t, dur, step);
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
  // The xylophone: a bar of wood struck, the mallet's knock in it, and gone at once (a tune of quick notes stays
  // a row of single ones).
  tap(step, t, vol) {
    const c = this.ctx, f = this.freq[step];
    const o = c.createOscillator(), g = c.createGain(), k = c.createOscillator(), kg = c.createGain();
    o.setPeriodicWave(this.waves.xylo); o.frequency.value = f; g.gain.value = 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, 0.055);
    k.type = 'triangle'; k.frequency.setValueAtTime(f * 3, t); k.frequency.exponentialRampToValueAtTime(f * 2, t + 0.01); kg.gain.value = 0;
    kg.gain.setValueAtTime(0, t); kg.gain.linearRampToValueAtTime(vol * 0.3, t + 0.002); kg.gain.setTargetAtTime(0, t + 0.002, 0.008);
    o.connect(g).connect(this.gen); k.connect(kg).connect(this.gen);
    o.start(t); o.stop(t + 0.45); k.start(t); k.stop(t + 0.08);
    if (this.heard) this.heard('xylo', f, t, 0.055, step);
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
