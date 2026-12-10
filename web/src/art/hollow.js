import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';
import { RNG } from '../util.js';
import { GLOW } from './darkwood.js';

// The hollow tree (hollow.js; the witch's spell `squirrel`, spells.js): the inside of a trunk, a narrow shaft, and
// who is in it. The squirrel runs up its walls with the prince, who is an acorn, in its mouth.
//   wall       a side wall of the shaft, 48 x 32 art px, as it stands on the left: the trunk's wood cut along its
//              length, bark in plates at the picture's edge, the year rings running up it, its lip toward the
//              hollow lit and chipped. Four: plain, a knot the rings go round, a check and a worm's gallery, a
//              small knot and moss in the bark
//   back       the back of the hollow, 96 x 32: old dark heartwood in flutes, the outermost in the walls' shadow.
//              Four: plain, a small knot, a check and a splinter, worm holes
//   bits, far  small pieces laid over the walls' faces and over the back (below, "what is on the walls"): the
//              tree is somebody's home
//   floor      the hollow's bottom, 96 x 24, anchor the middle of its top: litter, leaves, the squirrel's hoard
//   rim, lip   the broken top of the trunk: the back's splintered upper edge (96 x 20) and a wall's (48 x 18)
//   spray      a spray of leaves that hangs in at the top
//   squirrel   the one who is played, on the left wall as drawn (the right one is drawn with `flip`), anchor the
//              foot of the wall under it: runA, runB (climbing, paw over paw), stuck (in resin, eyes screwed up);
//              leap, out (in the air, looking right, anchor its middle; `out` with crossed eyes)
//   sit        the same squirrel on its haunches, looking right, for the two scenes (finale.js): with the acorn
//              that is the prince in its paws, with a nut, with nothing; `life`: its head, for the HUD
//   prince     the acorn the witch makes of the prince: his crown on its cap, his cheeks; frame 1: eyes wide
//   acorn      one that hangs in the shaft, to be taken in a leap; nut: what Rapunzel trades for him
//   beetle     a stag beetle on the left wall, head up, two frames of its legs
//   bore, beak the woodpecker's hole in the wall (where it will come through: on the wall, anchor its right
//              middle) and its head through it, beak into the shaft (anchor its left middle): out, and half out
//   resin      a run of resin down the wall into the shaft, and the same torn through
//   owl        on a stub out of the left wall, anchor the stub's root: awake, asleep; fly: two frames, anchor the
//              middle; stub: the stub without it, the same anchor
const WOOD = { hi: '#c79a62', lit: '#e2bb80', sap: '#bb8f58', pale: '#a97c4b', base: '#9a6f42', late: '#86603a', shade: '#74502f', dark: '#523624', deep: '#352219' };
// (the bark from within: browner than the trees' outside, in the wood's own light)
const RIND = { hi: '#8f6e50', base: '#6e5140', shade: '#553c30', dark: '#3d2a22', deep: '#2a1c18' };
const HEART = { hi: '#6a4a34', base: '#4a3226', shade: '#3a2620', dark: '#2a1b17', deep: '#1c1210' };
const FUNGI = { hi: '#ffe9c2', base: '#f0b36a', band: '#e09a55', shade: '#c9783a', under: '#fff4dc' };
const LITTER = ['#d98a2b', '#e8b84a', '#a8552a', '#c96f2a'];
const NUT = { hi: '#ffd98a', base: '#e0a850', shade: '#b07a30', cap: '#7a5632', capHi: '#9c744a', capDark: '#4f3620' };
const WALNUT = { hi: '#e8c79a', base: '#c49a66', shade: '#96693c', dark: '#6e4a2a' };
const BEETLE = { hi: '#ff8a78', base: '#d24545', shade: '#9c2a3c', dark: '#3a1a26', horn: '#ffb04a', hornDark: '#c9702a' };
const PECKER = { cap: '#e8413a', capHi: '#ff7a6a', black: '#2a2630', blackHi: '#4a4656', white: '#f4efe6', shade: '#c9c2b6', beak: '#e8dcc0', beakHi: '#fff6dc', beakDark: '#a89a80' };
const RESIN = { hi: '#fff0b0', base: '#ffb52e', shade: '#d98a1c', dark: '#a8620f' };
const OWL = { hi: '#c9a37a', base: '#a07a55', dark: '#6e5038', belly: '#e6d2b0', eye: '#ffe27a' };
const SKY = ['#bfe6ff', '#e8f6ff'];
const LEAF = { hi: '#8fd65a', base: '#4a9a3a', dark: '#2a6a30' };
// What somebody has put up in there (the walls' and the back's small pieces): cloth, pots and glass, iron, a lamp's
// light, a painted door, thread and rootlets, chalk, a bunting's pennants.
const HOME = {
  cloth: '#f4ead6', clothShade: '#d6c6a6', pink: C.ribbon, pinkHi: C.ribbonHi, blue: '#5b8fd6', blueHi: '#8fb8ee', blueDark: '#3a66a8',
  pot: '#c9703a', potHi: '#e08a52', potDark: '#96502a', glass: '#bfe0d8', glassHi: '#eefaf6', glassShade: '#8fbcb4', jam: '#8a5aa0',
  iron: '#3a3238', lamp: '#ffd98a', lampHi: '#fff3c4', door: '#4f7fc2', doorHi: '#7aa6e0', doorShade: '#39609a', doorDark: '#27426e',
  thread: '#d9c9a8', root: '#8a6a4c', rootHi: '#a8875f', chalk: '#b9ab92', chalkDim: '#8a7d68',
  flagA: '#b0506e', flagB: '#c9bfa8', flagC: '#4a6fa8', flagD: '#b0903e', flagHi: ['#d07a94', '#e6dcc6', '#7096cc', '#d0b25e'],
};
export const HOLLOW_LOOK = { dark: HEART.deep, sky: SKY, light: '#fff3d0', resin: RESIN.base, resinHi: RESIN.hi, nut: NUT.hi, chips: [WOOD.lit, WOOD.hi, WOOD.base], dust: WOOD.hi, eyes: '#ffe98a', thread: HOME.thread, fade: '#fff6dc', glow: GLOW.light, lamp: HOME.lamp };

// --- the trunk, cut open --------------------------------------------------------------
// A wall of the shaft is the trunk's wood cut along its length, as it stands on the left: bark at the picture's
// edge, two ridges with a furrow between them, the pale sapwood under it, the year rings as lines that run up the
// wall and wander, a knot they go round, and the lip toward the hollow, lit, with chips out of it. What crosses a
// tile's upper and lower edge is at the same place in all four tiles (BARK, FURROW, RINGS: a ring's wander and the
// furrow's are nought there, and no ridge is nicked there), so any tile goes over into any other.
const BARK = 8, FURROW = 4;                            // the bark is so wide at a tile's ends, its furrow there (art px)
const RINGS = [12, 16, 19, 24, 28, 31, 36, 40];        // where the year rings stand at a tile's ends
const BANDS = ['sap', 'pale', 'base', 'pale', 'base', 'base', 'pale', 'base', 'base'];      // the wood between them, from the bark inward
const LIP = 43;                                        // from here on the wall's lip, lit
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// A tile's own: how its furrow leans, the rows where a ridge of its bark is nicked (the outer one's, the inner
// one's), a knot [x, y, r], chips out of its lip [first row, last row, depth].
const WALLS = [
  { seed: 3, lean: 1.3, nicks: [[9, 24], [16]], knot: null, chips: [[6, 9, 1], [21, 23, 1]] },
  { seed: 11, lean: -1.3, nicks: [[14], [6, 22]], knot: [25, 15, 3], chips: [[11, 15, 1]] },
  { seed: 29, lean: 0.8, nicks: [[5, 19], [12, 27]], knot: null, chips: [[4, 5, 1], [15, 17, 1], [25, 26, 2]] },
  { seed: 47, lean: -0.9, nicks: [[11, 26], [18]], knot: [20, 21, 2], chips: [[8, 11, 1]] },
];
// What the wall is at column x of a tile's end, and what its broken top is lit with there (drawLip).
function woodAt(x) {
  if (x < BARK) return x === 0 ? [RIND.dark, RIND.shade] : x === FURROW ? [RIND.deep, RIND.dark] : x === FURROW - 1 || x === BARK - 1 ? [RIND.shade, RIND.base] : [RIND.base, RIND.hi];
  if (x === BARK) return [RIND.deep, RIND.dark];
  if (x >= LIP) return [x >= 46 ? WOOD.lit : WOOD.hi, WOOD.lit];
  const i = RINGS.findIndex((r) => x <= r);
  return RINGS[i] === x ? [WOOD.late, WOOD.hi] : [WOOD[BANDS[i < 0 ? RINGS.length : i]], WOOD.lit];
}

function drawWall(t, v) {
  const { p, ellipse } = t, T = WALLS[v], rng = new RNG(T.seed), K = T.knot;
  // the rings' wander: two waves to a ring, a neighbour's nearly its own; and how each is drawn down its length,
  // soft, dark only in runs, here and there not at all
  let a = rng.range(-1.6, 1.6), b = rng.range(-0.9, 0.9);
  const wave = RINGS.map(() => { a = clamp(a + rng.range(-0.7, 0.7), -2.2, 2.2); b = clamp(b + rng.range(-0.5, 0.5), -1.1, 1.1); return [a, b]; });
  const tone = RINGS.map(() => { const rows = []; while (rows.length < 32) { const c = rng.weighted([[WOOD.late, 6], [WOOD.shade, 2.2], [null, 1.6]]), n = rng.int(3, 9); for (let k = 0; k < n; k++) rows.push(c); } rows[0] = rows[1] = rows[30] = rows[31] = WOOD.late; return rows; });
  const rag = []; while (rag.length < 32) { const d = rng.pick([-1, 0, 0, 1]), n = rng.int(2, 5); for (let k = 0; k < n; k++) rag.push(d); }      // the bark's inner edge, ragged in runs
  const ringX = (i, y) => {
    let x = RINGS[i] + Math.round(wave[i][0] * Math.sin(y / 32 * TAU) + wave[i][1] * Math.sin(y / 16 * TAU));
    if (K) { const d = RINGS[i] - K[0], f = 1 - ((y - K[1]) / (K[2] + 5)) ** 2; if (f > 0 && Math.abs(d) < 11) x += Math.sign(d || 1) * Math.round(f * (K[2] + 1) * (1 - Math.abs(d) / 11)); }
    return x;
  };
  for (let y = 0; y < 32; y++) {
    // the bark: two ridges up the trunk, each in shade toward the furrow between them, which wanders; its inner
    // edge ragged; a ridge nicked across here and there, the piece under the nick lit along its top
    const fur = FURROW + Math.round(T.lean * Math.sin(y / 32 * TAU)), w = BARK + (y > 2 && y < 29 ? rag[y] : 0);
    p(0, y, w, 1, RIND.base); p(0, y, 1, 1, RIND.dark); p(fur - 1, y, 1, 1, RIND.shade); p(fur, y, 1, 1, RIND.deep); p(w - 1, y, 1, 1, RIND.shade); p(w, y, 1, 1, RIND.deep);
    if ((y * 7 + T.seed) % 5 < 2) p(fur + 1, y, 1, 1, RIND.hi);
    if ((y * 5 + T.seed) % 9 === 0) p(1, y, 1, 1, RIND.hi);
    T.nicks.forEach((rows, k) => {
      const x0 = k ? fur + 1 : 1, x1 = k ? w - 1 : fur;
      if (rows.includes(y)) p(x0, y, x1 - x0, 1, RIND.dark); else if (rows.includes(y - 1)) p(x0, y, Math.min(2, x1 - x0), 1, RIND.hi);
    });
    // the wood, band by band from the bark inward, a year ring between two
    let x0 = w + 1;
    for (let i = 0; i <= RINGS.length; i++) {
      const x1 = i < RINGS.length ? clamp(ringX(i, y), x0 + 1, LIP - 2 * (RINGS.length - i)) : LIP;
      p(x0, y, x1 - x0, 1, WOOD[BANDS[i]]);
      if (i < RINGS.length) p(x1, y, 1, 1, tone[i][y] || WOOD[BANDS[i]]);
      x0 = x1 + 1;
    }
    // the lip toward the hollow: lit, its light stopping short further in, a chip out of it here and there
    const chip = T.chips.find((c) => y >= c[0] && y <= c[1]), edge = 48 - (chip ? chip[2] : 0), inn = LIP + ((y * 3 + T.seed) % 7 === 0 ? 2 : (y + T.seed) % 5 === 0 ? 1 : 0);
    p(LIP, y, edge - LIP, 1, WOOD.base); p(inn, y, edge - inn, 1, WOOD.hi); p(edge - 2, y, 2, 1, WOOD.lit);
    if (chip && y === chip[0]) p(edge - 2, y, 2, 1, WOOD.shade);      // (under the wood that stands over it)
    if (chip && y === chip[1] && chip[2] > 1) p(edge - 1, y, 1, 1, WOOD.hi);
  }
  // flecks in the wood, short, along its length
  for (let i = 0; i < 16; i++) { const x = rng.int(BARK + 3, LIP - 3), y = rng.int(3, 26), n = rng.int(2, 3); p(x, y, 1, n, rng.chance(0.55) ? WOOD.hi : WOOD.late); }
  if (K) {
    // the knot the rings go round
    ellipse(K[0], K[1], K[2], K[2] + 1, WOOD.late); ellipse(K[0], K[1], K[2] - 1, K[2], WOOD.shade);
    if (K[2] > 2) ellipse(K[0], K[1], K[2] - 2, K[2] - 1, WOOD.dark);
    p(K[0], K[1], 1, 1, WOOD.deep); p(K[0] - 1, K[1] - 1, 1, 1, WOOD.dark);
  }
  if (v === 2) {
    // a check where the wood has dried, and a worm's gallery
    for (const [x, y, n] of [[21, 5, 3], [22, 8, 4], [21, 12, 2]]) { p(x, y, 1, n, WOOD.dark); p(x + 1, y, 1, n, WOOD.hi); }
    for (const [x, y, w, h] of [[32, 20, 1, 3], [33, 22, 2, 1], [34, 23, 1, 3], [33, 26, 2, 1]]) p(x, y, w, h, WOOD.shade);
    p(32, 19, 1, 1, WOOD.dark); p(32, 26, 1, 1, WOOD.dark);
  }
  if (v === 3) for (const [x, y, w, c] of [[1, 7, 2, C.mossDark], [1, 6, 2, C.moss], [5, 13, 2, C.mossDark], [5, 12, 1, C.moss], [1, 24, 2, C.mossDark], [2, 23, 1, C.moss]]) p(x, y, w, 1, c);      // moss on the bark
  if (v === 0) for (const [x, y] of [[15, 9], [27, 18], [34, 6], [38, 25]]) p(x, y, 1, 1, WOOD.shade);      // pin knots
}

// The back of the hollow: old heartwood in flutes that run up it, each lit along its left and in shade toward
// its right, a deep crevice between two; the outermost ones in the walls' shadow, so that the hollow is round.
// The flutes' edges wander as the walls' rings do, and stand at the same places at every tile's ends. Four.
const FLUTES = [0, 8, 19, 32, 45, 57, 70, 80, 89, 96];
const BACKS = [5, 23, 41, 59];
// A flute's three tones, the i-th from the left: its lit edge, its face, its shaded side.
function fluteTones(i) { return i === 0 || i === FLUTES.length - 2 ? [HEART.shade, HEART.dark, HEART.deep] : i === 1 || i === FLUTES.length - 3 ? [HEART.base, HEART.shade, HEART.dark] : [HEART.hi, HEART.base, HEART.shade]; }
// What the back is at column x of a tile's end (its splintered top is drawn by it, drawRim).
function backAt(x) {
  let i = 0; while (i + 2 < FLUTES.length && x >= FLUTES[i + 1]) i++;
  const [hi, face, shade] = fluteTones(i), x0 = FLUTES[i], x1 = FLUTES[i + 1];
  return [x === x0 && i ? HEART.deep : x === x0 + 1 && i ? hi : x >= x1 - Math.round((x1 - x0) * 0.36) ? shade : face, hi];
}

function drawBack(t, v) {
  const { p, ellipse } = t, rng = new RNG(BACKS[v]), n = FLUTES.length - 1;
  const wave = FLUTES.map(() => [rng.range(-2, 2), rng.range(-1.1, 1.1)]);
  const lit = FLUTES.map(() => { const rows = []; while (rows.length < 32) { const on = rng.chance(0.62), k = rng.int(2, 8); for (let q = 0; q < k; q++) rows.push(on); } rows[0] = rows[31] = true; return rows; });
  const edge = (i, y) => i === 0 ? 0 : i === n ? 96 : FLUTES[i] + Math.round(wave[i][0] * Math.sin(y / 32 * TAU) + wave[i][1] * Math.sin(y / 16 * TAU));
  for (let y = 0; y < 32; y++) {
    for (let i = 0; i < n; i++) {
      const x0 = edge(i, y), x1 = edge(i + 1, y), [hi, face, shade] = fluteTones(i);
      const sw = Math.round((FLUTES[i + 1] - FLUTES[i]) * 0.36) + (y > 1 && y < 30 ? [0, 0, 1, 1, 0, -1, -1, 0][(y + i * 3 + v) % 8] : 0);
      p(x0, y, x1 - x0, 1, face); p(x1 - sw, y, sw, 1, shade);
      if (i) { p(x0, y, 1, 1, HEART.deep); if (lit[i][y]) p(x0 + 1, y, 1, 1, hi); else if ((y * 3 + i * 5 + v) % 11 < 2) p(x0 - 1, y, 1, 1, HEART.deep); }
    }
  }
  // the grain: a few long streaks down a flute's face
  for (let k = 0; k < 20; k++) {
    const i = rng.int(1, n - 2), x = FLUTES[i] + rng.int(3, Math.max(3, Math.round((FLUTES[i + 1] - FLUTES[i]) * 0.55))), y = rng.int(3, 20), len = rng.int(3, 8);
    p(x, y, 1, len, fluteTones(i)[2]);
  }
  if (v === 1) {
    // a small knot in a flute's face
    ellipse(37, 14, 2, 3, HEART.dark); ellipse(37, 14, 1, 2, HEART.shade); p(37, 14, 1, 1, HEART.deep); p(36, 10, 3, 1, HEART.hi);
  }
  if (v === 2) {
    // a check down a flute, and a splinter that stands off
    p(22, 20, 1, 5, HEART.deep); p(23, 23, 1, 5, HEART.deep); p(24, 27, 1, 2, HEART.deep);
    p(62, 8, 1, 6, HEART.hi); p(63, 9, 1, 6, HEART.deep); p(62, 14, 2, 1, HEART.deep);
  }
  if (v === 3) {
    // worm holes
    for (const [x, y] of [[24, 8], [27, 11], [23, 13], [26, 15], [29, 9], [61, 20], [64, 23], [60, 25], [48, 6], [51, 9]]) { p(x, y, 1, 1, HEART.deep); p(x, y + 1, 1, 1, HEART.hi); }
  }
}

function drawFloor(t) {
  const { p } = t, rng = new RNG(71);
  p(0, 6, 96, 18, HEART.deep);
  for (let x = 0; x < 96; x++) { const h = 2 + ((x * 7) % 5 > 2 ? 1 : 0) + (x > 52 && x < 84 ? 2 : 0); p(x, 7 - h, 1, h + 3, x % 9 < 5 ? HEART.dark : HEART.shade); if (x % 4 === 1) p(x, 7 - h, 2, 1, HEART.hi); }
  // leaves blown in
  for (let i = 0; i < 16; i++) { const x = rng.int(1, 90), y = rng.int(3, 8), c = LITTER[i % 4]; p(x, y, 4, 2, c); p(x + 1, y - 1, 2, 1, c); p(x + 3, y + 1, 2, 1, LITTER[(i + 2) % 4]); }
  // its hoard: acorns heaped
  for (const [x, y] of [[58, 2], [64, 1], [70, 2], [76, 3], [61, 4], [67, 4], [73, 5], [79, 5], [55, 5]]) { p(x, y, 4, 4, NUT.shade); p(x, y, 3, 3, NUT.base); p(x, y, 4, 1, NUT.cap); p(x + 1, y + 1, 1, 1, NUT.hi); }
}

// The back's upper edge, splintered: wood below, nothing above (the painter has the day there); and a wall's.
function drawRim(t) {
  const { p } = t, rng = new RNG(13);
  for (let x = 0; x < 96; x += 2) {
    const top = 2 + Math.round(6 + 6 * Math.sin(x * 0.21) + 4 * Math.sin(x * 0.67 + 1)) + rng.int(0, 2);
    for (let k = 0; k < 2; k++) { p(x + k, top, 1, 20 - top, backAt(x + k)[0]); p(x + k, top, 1, 2, HEART.hi); }
    p(x, top, 1, 1, WOOD.shade);
    if (rng.chance(0.3)) p(x, top + 3, 1, rng.int(3, 8), HEART.dark);
  }
}
function drawLip(t) {
  const { p } = t, rng = new RNG(17);
  for (let x = 0; x < 48; x += 2) {
    const top = 1 + Math.round(5 + 5 * Math.sin(x * 0.3 + 2) + 3 * Math.sin(x * 0.9)) + rng.int(0, 2);
    for (let k = 0; k < 2; k++) { const [c, hi] = woodAt(x + k); p(x + k, top, 1, 18 - top, c); p(x + k, top, 1, 2, hi); }
    if (x > BARK && x < LIP - 1 && rng.chance(0.4)) p(x + 1, top + 3, 1, rng.int(3, 7), WOOD.shade);
  }
  p(46, 6, 2, 12, WOOD.lit);
}
function drawSpray(t) {
  const { p } = t;
  p(9, 0, 1, 5, C.barkMid); p(8, 4, 1, 3, C.barkMid);
  for (const [x, y, w] of [[5, 3, 5], [3, 4, 6], [10, 4, 6], [1, 6, 5], [8, 7, 6], [13, 7, 4], [4, 9, 5], [10, 10, 4], [6, 12, 3]]) { p(x, y, w, 2, LEAF.base); p(x, y, w - 2, 1, LEAF.hi); p(x + w - 2, y + 1, 2, 1, LEAF.dark); }
}

// --- what is on the walls and on the back ----------------------------------------------
// Small pieces laid over the tiles (hollow.js WALL_BITS, FAR_BITS says which where): the tree is somebody's home.
// On a wall's face, as on the left wall (anchor the middle):
//   hole      a knothole right through, the day in it and a leaf
//   pane      a little window with curtains, a flower in a pot on its sill
//   fungi     bracket fungi, one over the other; shrooms: three mushrooms that glow
//   pantry    a niche with two shelves: a jar, honey, a mug, hazelnuts, a sack
//   door      somebody's door, painted blue, a lantern over it
//   portrait  a picture of a squirrel on a nail; peek: a young one looking out of its hole (frame 1: a blink)
//   heart     one carved into the wood; ivy: a strand in from the bark; moss: a cushion with two flowers
//   wash      the washing on a line; lamp: a jar of fireflies on a nail
// On the back, further away and darker:
//   den       a hole (the painter has a pair of eyes in it now and then); burl: a great knot
//   roots     rootlets out of a crack; slit: a crack with the day behind it; claws: somebody's, long ago
//   chalk     what the squirrel has drawn: an acorn, a heart, its tally; and a crown, an arrow up, a squirrel
//   feather   an owl's, stuck in a crack; bunting: pennants on a thread; glow: the mushrooms, dimmer
function drawHole(t) {
  const { p, ellipse } = t;
  ellipse(10, 8, 9, 7, WOOD.late); ellipse(10, 7, 9, 6, WOOD.hi);      // the roll of wood grown round it: lit on top
  ellipse(10, 8, 7, 5, WOOD.dark); ellipse(10, 8, 6, 4, WOOD.deep); ellipse(11, 8, 5, 3, SKY[0]);
  p(8, 6, 5, 1, SKY[1]); p(7, 7, 3, 1, SKY[1]);
  p(12, 9, 4, 2, LEAF.base); p(13, 8, 2, 1, LEAF.hi); p(15, 10, 1, 1, LEAF.dark); p(11, 10, 2, 1, LEAF.dark);
}
function drawPane(t) {
  const { p } = t, F = WOOD.lit, S = WOOD.shade;
  p(4, 0, 7, 1, S); p(2, 1, 11, 1, S); p(1, 2, 13, 14, S);                      // its reveal
  p(4, 1, 7, 1, F); p(3, 2, 9, 1, F); p(2, 3, 11, 13, F);                       // the frame
  p(5, 2, 5, 1, SKY[0]); p(4, 3, 7, 1, SKY[0]); p(3, 4, 9, 11, SKY[0]);         // the day in its glass
  p(4, 4, 3, 2, SKY[1]); p(4, 6, 2, 1, SKY[1]); p(9, 11, 2, 2, SKY[1]);
  p(7, 2, 1, 13, F); p(3, 9, 9, 1, F);                                          // its bars
  for (const [x, y, w] of [[3, 4, 3], [3, 5, 2], [3, 6, 2], [3, 7, 1], [3, 8, 1], [9, 4, 3], [10, 5, 2], [10, 6, 2], [11, 7, 1], [11, 8, 1]]) p(x, y, w, 1, HOME.cloth);      // curtains, tied back
  p(4, 5, 1, 1, HOME.pink); p(10, 4, 1, 1, HOME.pink); p(11, 6, 1, 1, HOME.pink); p(3, 7, 1, 1, HOME.pink); p(5, 4, 1, 1, HOME.clothShade); p(9, 4, 1, 1, HOME.clothShade);
  p(1, 15, 14, 1, WOOD.lit); p(1, 16, 14, 1, WOOD.hi); p(2, 17, 12, 1, S);      // the sill
  p(11, 12, 4, 3, HOME.pot); p(11, 12, 4, 1, HOME.potHi); p(14, 13, 1, 2, HOME.potDark);      // a flower in a pot
  p(13, 9, 1, 3, LEAF.dark); p(12, 10, 1, 1, LEAF.base); p(14, 11, 1, 1, LEAF.base);
  p(12, 7, 3, 2, HOME.pink); p(13, 6, 1, 1, HOME.pinkHi); p(12, 7, 1, 1, HOME.pinkHi); p(13, 8, 1, 1, C.gold);
}
function drawFungi(t) {
  const { p } = t;
  for (const [x, y, w] of [[2, 3, 9], [10, 10, 11], [0, 18, 8]]) {
    p(x, y, w, 3, FUNGI.base); p(x + 1, y - 1, w - 2, 1, FUNGI.base); p(x + 1, y - 1, w - 4, 1, FUNGI.hi); p(x, y, 3, 1, FUNGI.hi);
    p(x + 2, y + 1, w - 5, 1, FUNGI.band); p(x + 1, y + 3, w - 2, 1, FUNGI.under); p(x + w - 3, y + 1, 3, 2, FUNGI.shade); p(x + 2, y + 4, w - 5, 1, WOOD.dark);
  }
}
function drawShrooms(t, dim) {
  const { p } = t, G = GLOW, hi = dim ? G.cap : G.hi, capC = dim ? G.shade : G.cap, sh = dim ? G.gill : G.shade, stem = dim ? G.stemShade : G.stem;
  const cap = (x, y, w) => { p(x + 1, y, w - 2, 1, hi); p(x, y + 1, w, 1, capC); p(x, y + 2, w, 1, sh); p(x + 1, y + 3, w - 2, 1, G.gill); p(x + 1, y + 1, 1, 1, hi); };
  p(6, 5, 2, 5, stem); p(7, 6, 1, 4, G.stemShade); p(1, 9, 1, 2, stem); p(12, 10, 1, 1, stem);
  cap(3, 1, 8); cap(0, 5, 4); cap(10, 6, 4);
  p(0, 10, 14, 1, C.mossDark); p(2, 10, 3, 1, C.moss); p(9, 10, 2, 1, C.moss); p(4, 11, 7, 1, C.mossDark);
}
function drawPantry(t) {
  const { p } = t;
  p(2, 0, 20, 19, WOOD.dark); p(1, 1, 22, 17, WOOD.dark); p(2, 1, 20, 16, WOOD.deep); p(2, 0, 20, 1, WOOD.shade);      // the niche, cut into the wood
  p(2, 8, 20, 1, WOOD.hi); p(2, 9, 20, 1, WOOD.late); p(1, 17, 22, 1, WOOD.lit); p(2, 18, 20, 1, WOOD.late);          // its shelf, its sill
  // a jar under a cloth, honey, a mug
  p(4, 4, 4, 4, HOME.glass); p(4, 5, 4, 3, HOME.jam); p(4, 4, 1, 3, HOME.glassHi); p(3, 3, 6, 1, HOME.cloth); p(4, 2, 4, 1, HOME.cloth); p(5, 3, 2, 1, HOME.pink);
  p(10, 4, 5, 4, RESIN.base); p(14, 4, 1, 4, RESIN.shade); p(11, 5, 1, 2, RESIN.hi); p(10, 3, 5, 1, HOME.cloth); p(11, 2, 3, 1, HOME.clothShade); p(10, 7, 5, 1, RESIN.shade);
  p(17, 5, 3, 3, HOME.cloth); p(20, 6, 1, 1, HOME.cloth); p(17, 6, 3, 1, HOME.blue); p(19, 5, 1, 3, HOME.clothShade);
  // hazelnuts, a sack
  for (const [x, y] of [[3, 14], [7, 14], [5, 12], [10, 14]]) { p(x, y, 3, 3, WALNUT.base); p(x, y, 2, 1, WALNUT.hi); p(x + 2, y + 1, 1, 2, WALNUT.shade); p(x + 1, y + 2, 1, 1, WALNUT.dark); }
  p(15, 12, 6, 5, HOME.cloth); p(16, 11, 4, 1, HOME.clothShade); p(17, 10, 2, 1, HOME.cloth); p(20, 13, 1, 4, HOME.clothShade); p(15, 16, 6, 1, HOME.clothShade); p(17, 13, 2, 2, HOME.blue);
}
function drawDoor(t) {
  const { p } = t, D = HOME;
  p(5, 1, 7, 1, WOOD.shade); p(3, 2, 11, 1, WOOD.shade); p(2, 3, 13, 19, WOOD.shade);      // its reveal
  p(5, 2, 7, 1, WOOD.lit); p(4, 3, 9, 1, WOOD.lit); p(3, 4, 11, 18, WOOD.lit);            // the frame
  p(6, 3, 5, 1, D.door); p(5, 4, 7, 1, D.door); p(4, 5, 9, 17, D.door);                    // the door, of three boards, painted
  p(4, 5, 1, 17, D.doorHi); p(5, 4, 2, 1, D.doorHi); p(6, 3, 2, 1, D.doorHi); p(7, 4, 1, 18, D.doorShade); p(10, 4, 1, 18, D.doorShade); p(12, 6, 1, 16, D.doorShade);
  p(8, 6, 2, 1, D.doorDark); p(7, 7, 4, 3, D.doorDark); p(8, 10, 2, 1, D.doorDark); p(8, 7, 2, 3, D.lamp); p(8, 7, 1, 1, D.lampHi);      // a round pane in it, lit from within
  p(4, 12, 6, 1, D.iron); p(9, 11, 1, 1, D.iron); p(4, 19, 6, 1, D.iron); p(9, 18, 1, 1, D.iron);      // its hinges
  p(11, 15, 1, 1, C.gold); p(11, 16, 1, 1, C.goldDark);                                    // the knob
  p(1, 22, 15, 1, WOOD.lit); p(2, 23, 13, 1, WOOD.shade);                                  // the step
  p(13, 0, 3, 1, D.iron); p(15, 1, 1, 2, D.iron); p(14, 3, 3, 1, D.iron); p(14, 4, 3, 2, D.lamp); p(15, 4, 1, 1, D.lampHi); p(14, 6, 3, 1, D.iron);      // a lantern over it
}
function drawPortrait(t) {
  const { p } = t;
  p(6, 0, 1, 1, HOME.iron); p(5, 1, 1, 1, HOME.thread); p(7, 1, 1, 1, HOME.thread); p(4, 2, 1, 1, HOME.thread); p(8, 2, 1, 1, HOME.thread);
  p(1, 3, 11, 12, C.goldDark); p(1, 3, 11, 1, C.gold); p(1, 3, 1, 11, C.gold); p(2, 14, 10, 1, WOOD.shade);      // the frame
  p(3, 5, 7, 8, HOME.cloth);
  p(4, 6, 1, 1, C.furDark); p(8, 6, 1, 1, C.furDark); p(4, 7, 5, 4, C.fur); p(4, 7, 2, 1, C.furHi);           // a squirrel, from the front
  p(5, 8, 1, 1, '#1a1410'); p(7, 8, 1, 1, '#1a1410'); p(5, 9, 3, 2, C.belly); p(6, 9, 1, 1, C.furDark);
  p(4, 11, 5, 2, C.furDark); p(5, 11, 3, 2, C.fur); p(6, 12, 1, 1, C.belly);
}
function drawPeek(t, blink) {
  const { p, ellipse } = t;
  ellipse(8, 7, 7, 6, WOOD.late); ellipse(8, 6, 7, 5, WOOD.hi); ellipse(8, 7, 6, 4, WOOD.dark); ellipse(8, 7, 5, 3, WOOD.deep);
  p(5, 3, 2, 2, C.fur); p(10, 3, 2, 2, C.fur); p(5, 2, 1, 1, C.furHi); p(11, 2, 1, 1, C.furHi);      // ears, with tufts
  p(5, 5, 7, 5, C.fur); p(6, 4, 5, 1, C.fur); p(5, 5, 3, 1, C.furHi); p(11, 6, 1, 4, C.furDark);
  p(6, 8, 5, 2, C.belly); p(8, 8, 1, 1, C.furDark);
  if (blink) { p(6, 7, 2, 1, C.furDark); p(9, 7, 2, 1, C.furDark); }
  else { p(6, 6, 1, 2, '#1a1410'); p(10, 6, 1, 2, '#1a1410'); p(6, 6, 1, 1, '#f4f4f4'); p(10, 6, 1, 1, '#f4f4f4'); p(6, 7, 1, 1, '#1a1410'); p(10, 7, 1, 1, '#1a1410'); }
  p(4, 10, 3, 1, C.furHi); p(10, 10, 3, 1, C.furHi); p(3, 11, 11, 1, WOOD.hi);      // its paws on the rim
}
function drawHeart(t) {
  const { p } = t;
  const cut = [[1, 0], [2, 0], [6, 0], [7, 0], [0, 1], [3, 1], [5, 1], [8, 1], [0, 2], [4, 2], [8, 2], [0, 3], [8, 3], [1, 4], [7, 4], [2, 5], [6, 5], [3, 6], [5, 6], [4, 7]];
  for (const [x, y] of cut) p(x + 2, y + 2, 1, 1, WOOD.hi);
  for (const [x, y] of cut) p(x + 1, y + 1, 1, 1, WOOD.dark);
}
function drawIvy(t) {
  const { p, line } = t;
  const way = [[2, 0], [3, 3], [5, 6], [4, 10], [7, 13], [9, 17], [8, 21], [10, 24]];
  for (let i = 0; i + 1 < way.length; i++) line(way[i][0], way[i][1], way[i + 1][0], way[i + 1][1], LEAF.dark);
  for (const [x, y, s] of [[0, 2, 0], [5, 2, 1], [1, 6, 0], [7, 7, 1], [1, 10, 0], [8, 11, 1], [4, 15, 0], [11, 15, 1], [5, 19, 0], [11, 20, 1], [7, 23, 0], [11, 24, 1]]) {
    p(x, y, 3, 2, LEAF.base); p(x + 1, y + 2, 1, 1, LEAF.dark); p(x + (s ? 1 : 0), y, 2, 1, LEAF.hi); p(x + (s ? 0 : 2), y + 1, 1, 1, LEAF.dark);
  }
}
function drawMoss(t) {
  const { p } = t;
  for (const [x, y, w, c] of [[6, 1, 5, C.moss], [3, 2, 10, C.moss], [1, 3, 14, C.grass], [0, 4, 17, C.grass], [1, 5, 15, C.mossDark], [4, 6, 9, C.mossDark]]) p(x, y, w, 1, c);
  p(4, 3, 5, 1, C.moss); p(11, 3, 2, 1, C.moss); p(2, 4, 3, 1, C.mossDark); p(12, 4, 4, 1, C.mossDark); p(7, 5, 3, 1, C.grass);
  p(7, 1, 2, 1, C.grassLight); p(4, 2, 1, 1, C.grassLight); p(10, 2, 1, 1, C.grassLight); p(2, 3, 1, 1, C.grassLight);
  p(8, 0, 1, 1, '#ffffff'); p(13, 2, 1, 1, HOME.pinkHi);      // two flowers
}
function drawWash(t) {
  const { p } = t;
  p(0, 0, 2, 2, WOOD.dark); p(0, 0, 1, 1, WOOD.hi); p(24, 1, 2, 2, WOOD.dark); p(24, 1, 1, 1, WOOD.hi);
  p(2, 1, 5, 1, HOME.thread); p(7, 2, 12, 1, HOME.thread); p(19, 2, 5, 1, HOME.thread); p(18, 2, 1, 1, HOME.thread);
  p(4, 2, 2, 5, HOME.cloth); p(4, 6, 3, 1, HOME.cloth); p(4, 3, 2, 1, HOME.pink); p(4, 5, 2, 1, HOME.pink); p(5, 2, 1, 5, HOME.clothShade); p(4, 3, 1, 1, HOME.pinkHi);      // a sock
  p(9, 3, 7, 1, HOME.blue); p(10, 4, 5, 5, HOME.blue); p(9, 4, 1, 1, HOME.blue); p(15, 4, 1, 1, HOME.blue); p(14, 4, 1, 5, HOME.blueDark); p(12, 3, 1, 1, HOME.cloth); p(10, 4, 1, 3, HOME.blueHi);      // a shirt
  p(19, 3, 3, 5, HOME.pink); p(19, 5, 3, 1, HOME.pinkHi); p(21, 3, 1, 5, C.ribbonDark); p(19, 8, 1, 1, HOME.pink); p(21, 8, 1, 1, C.ribbonDark);      // a scarf
  p(4, 1, 1, 1, WOOD.dark); p(12, 2, 1, 1, WOOD.dark); p(20, 2, 1, 1, WOOD.dark);      // pegs
}
function drawLamp(t) {
  const { p } = t;
  p(4, 0, 1, 1, HOME.iron); p(4, 1, 1, 2, HOME.thread);
  p(2, 3, 5, 1, C.goldDark); p(3, 3, 2, 1, C.gold);
  p(2, 4, 5, 8, HOME.glassShade); p(1, 5, 7, 6, HOME.glassShade); p(2, 5, 5, 6, WOOD.dark); p(2, 5, 1, 3, HOME.glassHi);
  p(3, 6, 1, 1, HOME.lampHi); p(5, 8, 2, 1, HOME.lamp); p(5, 8, 1, 1, HOME.lampHi); p(3, 10, 1, 1, HOME.lamp); p(5, 6, 1, 1, HOME.lamp);
}
// ... and on the back
function drawDen(t) {
  const { p, ellipse } = t;
  ellipse(9, 7, 8, 6, HEART.dark); ellipse(9, 7, 7, 5, HEART.deep);
  p(4, 12, 10, 1, HEART.hi); p(2, 11, 3, 1, HEART.hi); p(14, 11, 2, 1, HEART.base); p(5, 13, 7, 1, HEART.base);
}
function drawBurl(t) {
  const { p, ellipse } = t;
  ellipse(10, 9, 9, 8, HEART.dark); ellipse(10, 9, 8, 7, HEART.shade); ellipse(10, 9, 6, 5, HEART.base); ellipse(10, 9, 4, 3, HEART.shade); ellipse(10, 9, 2, 1, HEART.dark); p(10, 9, 1, 1, HEART.deep);
  p(6, 2, 7, 1, HEART.hi); p(4, 3, 3, 1, HEART.hi); p(2, 5, 1, 4, HEART.hi); p(7, 5, 4, 1, HEART.hi);
}
function drawRoots(t) {
  const { p, line } = t;
  p(2, 0, 12, 1, HEART.deep); p(4, 1, 8, 1, HEART.deep);
  for (const way of [[[4, 1], [3, 7], [4, 13], [3, 18]], [[7, 1], [8, 9], [7, 15], [8, 22]], [[10, 1], [11, 7], [12, 13]], [[12, 1], [13, 5]]]) {
    for (let i = 0; i + 1 < way.length; i++) line(way[i][0], way[i][1], way[i + 1][0], way[i + 1][1], HOME.root);
    const e = way[way.length - 1]; p(e[0], e[1], 1, 1, HOME.rootHi);
  }
  p(5, 9, 1, 1, HOME.root); p(9, 12, 1, 1, HOME.root); p(6, 17, 1, 1, HOME.root);
}
function drawSlit(t) {
  const { p } = t;
  p(2, 0, 1, 4, HEART.deep); p(3, 3, 1, 3, HEART.deep); p(3, 6, 1, 4, SKY[1]); p(2, 9, 1, 6, SKY[1]); p(1, 11, 1, 3, SKY[0]); p(3, 10, 1, 3, SKY[0]);
  p(2, 15, 1, 3, HEART.deep); p(1, 17, 1, 4, HEART.deep); p(4, 7, 1, 3, HEART.hi); p(3, 13, 1, 2, HEART.hi);
}
function drawClaws(t) {
  const { line } = t;
  for (const x of [1, 5, 9]) { line(x + 1, 1, x + 3, 16, HEART.deep); line(x, 1, x + 2, 16, HEART.hi); }
}
function drawChalk(t, v) {
  const { p, line, ring } = t, c = HOME.chalk, d = HOME.chalkDim;
  if (v === 0) {
    // an acorn, a heart, how many it has put by
    p(4, 0, 1, 2, c); p(2, 2, 5, 1, c); p(1, 3, 7, 2, c); p(2, 4, 1, 1, d); p(5, 3, 1, 1, d);
    p(1, 5, 1, 4, c); p(7, 5, 1, 4, c); p(2, 9, 1, 2, c); p(6, 9, 1, 2, c); p(3, 11, 3, 1, c); p(4, 12, 1, 1, c);
    for (const [x, y] of [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [3, 1], [6, 1], [0, 2], [6, 2], [1, 3], [5, 3], [2, 4], [4, 4], [3, 5]]) p(x + 11, y + 4, 1, 1, c);
    for (const x of [21, 23, 25, 27]) p(x, 4, 1, 7, c);
    line(20, 9, 28, 5, d);
    for (const [x, w] of [[2, 5], [9, 7], [18, 4], [24, 4]]) p(x, 15, w, 1, d);
  } else {
    // a crown, an arrow up to it, and itself
    for (const [x, y, w] of [[2, 0, 1], [5, 0, 1], [8, 0, 1], [2, 1, 2], [5, 1, 1], [7, 1, 2], [2, 2, 7]]) p(x, y, w, 1, c);
    p(5, 6, 1, 12, c); p(4, 7, 3, 1, c); p(3, 8, 1, 1, c); p(7, 8, 1, 1, c); p(5, 5, 1, 1, c); p(2, 9, 1, 1, d); p(8, 9, 1, 1, d);
    ring(15, 9, 2, c); p(13, 6, 1, 1, c); p(17, 6, 1, 1, c); p(14, 9, 1, 1, d); p(16, 9, 1, 1, d);      // its head, its ears
    p(15, 12, 1, 5, c); p(13, 13, 5, 1, c); p(14, 17, 1, 2, c); p(16, 17, 1, 2, c);
    ring(20, 14, 3, c); p(20, 14, 1, 1, c); p(18, 17, 2, 1, c);      // its tail
  }
}
function drawFeather(t) {
  const { p } = t;
  p(2, 14, 5, 1, HEART.deep); p(3, 15, 3, 1, HEART.deep);
  for (const [y, x, w] of [[1, 3, 2], [2, 2, 4], [3, 2, 5], [4, 1, 6], [5, 1, 6], [6, 1, 7], [7, 1, 7], [8, 2, 6], [9, 2, 5], [10, 2, 5], [11, 3, 3], [12, 3, 3]]) {
    p(x, y, w, 1, y % 3 === 0 ? OWL.belly : OWL.base); p(x + w - 1, y, 1, 1, OWL.dark);
  }
  p(4, 0, 1, 15, OWL.hi); p(4, 13, 1, 2, OWL.belly);
}
function drawBunting(t) {
  const { p } = t, tones = [HOME.flagA, HOME.flagB, HOME.flagC, HOME.flagD];
  const sag = (x) => 1 + Math.round(3 * Math.sin(Math.PI * x / 43));
  p(0, 0, 2, 2, HEART.hi); p(42, 0, 2, 2, HEART.hi);
  for (let x = 1; x < 43; x++) p(x, sag(x), 1, 1, HOME.rootHi);
  [3, 10, 17, 24, 31, 37].forEach((x, i) => { const y = sag(x + 2) + 1, c = tones[i % 4]; p(x, y, 5, 2, c); p(x + 1, y + 2, 3, 2, c); p(x + 2, y + 4, 1, 1, c); p(x, y, 2, 1, HOME.flagHi[i % 4]); });
}

// --- the squirrel -------------------------------------------------------------------
// The acorn it carries in its mouth, its cap's left end at (x, y): the prince's crown on it.
function carried(p, x, y) {
  p(x + 1, y - 2, 1, 1, C.gold); p(x + 3, y - 2, 1, 1, C.gold); p(x + 1, y - 1, 3, 1, C.gold);
  p(x, y, 5, 2, NUT.cap); p(x + 1, y, 2, 1, NUT.capHi);
  p(x + 1, y + 2, 3, 3, NUT.base); p(x + 1, y + 2, 1, 2, NUT.hi); p(x + 3, y + 4, 1, 1, NUT.shade);
}
// On the left wall, head up: 24 x 28 art px. `pose`: 0, 1 the two steps of its climb, 2 stuck (its eyes screwed up).
function drawClimb(t, pose) {
  const { p, disc, ellipse } = t, b = pose === 1 ? 1 : 0, y0 = 2;
  // the tail: out behind its back and up, bushy, lit along its outer side
  disc(13, 23 + y0 - b, 3, C.fur); disc(17, 20 + y0, 4, C.fur); disc(19, 14 + y0 + b, 4, C.fur); disc(18, 8 + y0 + b, 3, C.fur);
  disc(19, 13 + y0 + b, 2, C.furHi); p(18, 6 + y0 + b, 2, 3, C.furHi); p(21, 15 + y0 + b, 1, 4, C.furHi); p(18, 22 + y0, 2, 1, C.furHi);
  p(13, 26 + y0 - b, 5, 1, C.furDark); p(16, 24 + y0, 4, 1, C.furDark); p(14, 17 + y0, 2, 3, C.furDark);
  // the body, its belly to the wall
  ellipse(8, 16 + y0, 4, 7, C.fur); p(4, 11 + y0, 2, 10, C.belly); p(5, 10 + y0, 2, 2, C.belly); p(11, 11 + y0, 1, 7, C.furHi); p(8, 23 + y0, 4, 1, C.furDark);
  // the head: ears, an eye, the muzzle
  disc(8, 7 + y0, 4, C.fur); p(10, 1 + y0, 2, 3, C.fur); p(11, 2 + y0, 1, 2, C.furDark); p(6, 2 + y0, 2, 2, C.fur); p(8, 3 + y0, 3, 1, C.furHi); p(11, 5 + y0, 1, 3, C.furHi);
  p(4, 7 + y0, 3, 3, C.belly); p(3, 6 + y0, 1, 1, C.furDark);
  if (pose === 2) { p(6, 6 + y0, 3, 1, C.black); p(7, 5 + y0, 1, 1, C.black); } else { p(7, 5 + y0, 1, 2, C.black); p(6, 5 + y0, 1, 1, C.white); }
  p(5, 9 + y0, 1, 1, C.cheek);
  // its paws on the wall, one over the other
  const f = pose === 1 ? 11 : 8, h = pose === 1 ? 19 : 22;
  p(1, f + y0, 4, 2, C.furDark); p(1, f + y0, 3, 1, C.fur); p(0, f + y0, 1, 1, C.furDark);
  p(1, h + y0, 5, 2, C.furDark); p(2, h + y0, 3, 1, C.fur); p(0, h + y0 + 1, 1, 1, C.furDark);
  carried(p, 0, 3 + y0 - (pose === 2 ? 0 : b));
}
// In the air, looking right: 34 x 18 art px, stretched out, the tail streaming. `out`: crossed eyes; `hold`: the
// acorn in its mouth (not before it has him: the scene where the spell is cast, finale.js).
function drawLeap(t, out, hold = true) {
  const { p, disc, ellipse } = t;
  ellipse(6, 7, 6, 4, C.fur); disc(2, 5, 2, C.furHi); p(1, 4, 7, 1, C.furHi); p(3, 10, 8, 1, C.furDark); p(0, 8, 2, 2, C.furDark);
  ellipse(17, 9, 8, 4, C.fur); p(11, 6, 10, 1, C.furHi); p(12, 11, 11, 2, C.belly); p(13, 13, 8, 1, C.furDark);
  p(8, 12, 5, 2, C.furDark); p(6, 13, 3, 1, C.fur);                                    // the hind legs, trailing
  disc(25, 7, 4, C.fur); p(23, 1, 2, 3, C.fur); p(24, 2, 1, 2, C.furDark); p(26, 2, 2, 2, C.fur); p(23, 4, 4, 1, C.furHi);
  p(26, 8, 3, 3, C.belly); p(29, 7, 1, 1, C.furDark); p(25, 10, 1, 1, C.cheek);
  if (out) { for (const d of [-1, 0, 1]) { p(26 + d, 6 + d, 1, 1, C.black); p(26 + d, 6 - d, 1, 1, C.black); } }
  else { p(26, 5, 1, 2, C.black); p(27, 5, 1, 1, C.white); }
  p(24, 12, 6, 2, C.furDark); p(27, 12, 3, 1, C.fur);                                  // the arms, ahead
  if (hold) carried(p, 29, 9);
}
// On its haunches, looking right: 24 x 24 art px. `hold`: 'prince' (the acorn with his crown in its paws), or nothing
// (its paws out: what it holds in a scene is laid over them, finale.js); `glad`: eyes shut.
function drawSit(t, hold, glad) {
  const { p, disc, ellipse } = t;
  // the tail, a great S behind it
  ellipse(5, 15, 4, 6, C.fur); disc(6, 7, 4, C.fur); disc(8, 3, 3, C.fur); disc(6, 6, 2, C.furHi); p(7, 1, 3, 2, C.furHi); p(2, 12, 1, 6, C.furHi); p(2, 19, 5, 2, C.furDark);
  ellipse(14, 16, 5, 6, C.fur); ellipse(15, 17, 3, 4, C.belly); p(10, 12, 1, 6, C.furHi);
  disc(16, 8, 4, C.fur); p(14, 2, 2, 3, C.fur); p(15, 3, 1, 2, C.furDark); p(17, 2, 2, 3, C.fur); p(14, 5, 4, 1, C.furHi);
  p(17, 9, 3, 3, C.belly); p(20, 8, 1, 1, C.furDark); p(16, 11, 1, 1, C.cheek);
  if (glad) { p(16, 7, 3, 1, C.black); p(16, 6, 1, 1, C.black); p(18, 6, 1, 1, C.black); } else { p(17, 6, 1, 2, C.black); p(18, 6, 1, 1, C.white); }
  p(11, 21, 4, 2, C.furDark); p(15, 21, 4, 2, C.furDark); p(12, 21, 2, 1, C.fur);      // feet
  p(17, 13, 3, 2, C.furDark); p(18, 13, 2, 1, C.fur);                                  // paws
  if (hold === 'prince') {
    p(20, 8, 1, 1, C.gold); p(22, 7, 1, 2, C.gold); p(24, 8, 1, 1, C.goldDark); p(20, 9, 5, 1, C.gold); p(22, 9, 1, 1, C.gem);
    p(19, 10, 7, 2, NUT.cap); p(20, 10, 3, 1, NUT.capHi); p(20, 12, 5, 4, NUT.base); p(20, 12, 1, 3, NUT.hi); p(24, 14, 1, 2, NUT.shade); p(21, 16, 3, 1, NUT.shade);
    p(21, 13, 1, 1, C.black); p(23, 13, 1, 1, C.black); p(22, 15, 1, 1, C.cheek);
  }
}
function drawLife(t) {
  const { p, disc } = t;
  disc(6, 7, 4, C.fur); p(2, 1, 2, 4, C.fur); p(3, 2, 1, 2, C.furDark); p(8, 1, 2, 4, C.fur); p(8, 2, 1, 2, C.furDark); p(4, 3, 4, 1, C.furHi);
  p(4, 8, 5, 3, C.belly); p(4, 6, 1, 2, C.black); p(8, 6, 1, 2, C.black); p(6, 8, 1, 1, C.furDark); p(3, 9, 1, 1, C.cheek); p(9, 9, 1, 1, C.cheek);
}

// The prince as an acorn: 12 x 16 art px, anchor its foot. His crown on its cap, two eyes, his cheeks.
function drawPrinceAcorn(t, wide) {
  const { p, ellipse } = t;
  p(3, 2, 6, 2, C.gold); p(3, 0, 1, 2, C.gold); p(5, 0, 2, 2, C.gold); p(8, 0, 1, 2, C.goldDark); p(8, 2, 1, 2, C.goldDark); p(5, 2, 2, 1, C.gem);
  p(1, 4, 10, 3, NUT.cap); p(0, 5, 12, 2, NUT.cap); p(2, 4, 5, 1, NUT.capHi); p(1, 6, 10, 1, NUT.capDark);
  for (const x of [2, 5, 8]) p(x, 5, 1, 1, NUT.capDark);
  ellipse(6, 11, 5, 4, NUT.base); p(2, 8, 3, 3, NUT.hi); p(8, 13, 3, 2, NUT.shade); p(5, 15, 3, 1, NUT.shade);
  if (wide) { p(3, 9, 2, 3, C.white); p(7, 9, 2, 3, C.white); p(4, 10, 1, 1, C.black); p(7, 10, 1, 1, C.black); p(5, 13, 2, 1, C.black); }
  else { p(4, 10, 1, 2, C.black); p(7, 10, 1, 2, C.black); p(5, 13, 2, 1, NUT.shade); }
  p(2, 12, 2, 1, C.cheek); p(8, 12, 2, 1, C.cheek);
}
// ... and big, for the two scenes (finale.js: on the rail of Rapunzel's balcony he is looked at): 18 x 24 art px,
// anchor its foot. His crown, the cap's scales set by hand, his eyes, his moustache, his cheeks. `wide`: startled.
function drawBigAcorn(t, wide) {
  const { p, ellipse } = t;
  p(5, 2, 8, 3, C.gold); p(5, 0, 1, 2, C.gold); p(8, 0, 2, 2, C.gold); p(12, 0, 1, 2, C.goldDark); p(12, 2, 1, 3, C.goldDark); p(6, 4, 6, 1, C.goldDark); p(8, 3, 2, 1, C.gem);
  p(3, 5, 12, 1, NUT.cap); p(2, 6, 14, 1, NUT.cap); p(1, 7, 16, 3, NUT.cap); p(1, 10, 16, 1, NUT.capDark);
  p(4, 5, 6, 1, NUT.capHi); p(3, 6, 4, 1, NUT.capHi); p(2, 7, 2, 1, NUT.capHi);
  for (const [x, y] of [[7, 7], [11, 6], [14, 8], [4, 9], [9, 9], [12, 9]]) p(x, y, 1, 1, NUT.capDark);
  ellipse(9, 16, 7, 6, NUT.base); p(4, 12, 3, 2, NUT.hi); p(3, 13, 2, 4, NUT.hi); p(13, 18, 3, 3, NUT.shade); p(11, 20, 3, 2, NUT.shade); p(7, 22, 5, 1, NUT.shade); p(8, 23, 2, 1, NUT.shade);
  if (wide) { p(5, 12, 3, 4, C.white); p(10, 12, 3, 4, C.white); p(6, 13, 1, 2, C.black); p(11, 13, 1, 2, C.black); p(8, 19, 2, 2, C.black); }
  else { p(6, 13, 2, 3, C.black); p(10, 13, 2, 3, C.black); p(6, 13, 1, 1, C.white); p(10, 13, 1, 1, C.white); }
  p(6, 17, 6, 1, C.hair); p(5, 18, 2, 1, C.hair); p(11, 18, 2, 1, C.hair);
  p(3, 17, 2, 1, C.cheek); p(13, 17, 2, 1, C.cheek);
}
// The nut Rapunzel gives for him: a walnut, 9 x 9 art px, its seam down the middle.
function drawWalnut(t) {
  const { p, disc } = t;
  disc(4, 4, 4, WALNUT.base); p(1, 2, 3, 2, WALNUT.hi); p(2, 1, 2, 1, WALNUT.hi); p(6, 5, 2, 3, WALNUT.shade); p(3, 7, 4, 1, WALNUT.shade);
  p(4, 0, 1, 3, WALNUT.dark); p(5, 3, 1, 3, WALNUT.dark); p(4, 6, 1, 3, WALNUT.dark); p(2, 5, 1, 1, WALNUT.shade); p(6, 2, 1, 1, WALNUT.hi); p(7, 3, 1, 1, WALNUT.shade);
}
function drawAcorn(t) {
  const { p } = t;
  p(3, 0, 1, 2, NUT.cap); p(1, 2, 5, 2, NUT.cap); p(0, 3, 7, 1, NUT.cap); p(2, 2, 2, 1, NUT.capHi); p(1, 4, 5, 1, NUT.capDark);
  p(1, 5, 5, 3, NUT.base); p(1, 5, 2, 2, NUT.hi); p(5, 6, 1, 2, NUT.shade); p(2, 8, 3, 1, NUT.shade); p(3, 9, 1, 1, NUT.shade);
}
function drawNut(t) { const { p } = t; p(1, 1, 5, 5, NUT.shade); p(0, 2, 6, 3, NUT.base); p(1, 1, 4, 1, NUT.base); p(1, 2, 2, 2, NUT.hi); p(2, 0, 3, 1, NUT.cap); p(2, 6, 3, 1, NUT.shade); }

// --- who is in its way ----------------------------------------------------------------
// A stag beetle on the left wall, head up: 14 x 18 art px, anchor the wall at its middle. Its legs on the wall,
// its shell toward the shaft, lit on top; its antlers are what warns.
function drawBeetle(t, frame) {
  const { p, ellipse } = t;
  ellipse(7, 11, 4, 6, BEETLE.base); p(5, 5, 5, 2, BEETLE.hi); p(9, 7, 2, 5, BEETLE.hi); p(4, 15, 6, 2, BEETLE.shade); p(7, 7, 1, 9, BEETLE.shade);
  p(4, 3, 6, 3, BEETLE.dark); p(5, 3, 3, 1, BEETLE.shade); p(8, 4, 1, 1, C.white);
  p(3, 0, 1, 3, BEETLE.horn); p(4, 0, 1, 1, BEETLE.horn); p(9, 0, 1, 3, BEETLE.horn); p(8, 0, 1, 1, BEETLE.horn); p(3, 2, 2, 1, BEETLE.hornDark); p(8, 2, 2, 1, BEETLE.hornDark); p(5, 1, 1, 1, BEETLE.hornDark); p(7, 1, 1, 1, BEETLE.hornDark);
  for (const [i, y] of [[0, 7], [1, 11], [2, 15]]) { const d = (i + frame) % 2; p(0, y + d, 4, 1, BEETLE.shade); p(0, y + d + 1, 1, 1, BEETLE.shade); }
  p(11, 9, 2, 1, BEETLE.shade); p(11, 13, 2, 1, BEETLE.shade);
}
// The woodpecker's hole in the wall, 12 x 12 art px, anchor its right middle (the wall's lip): bored round, pale
// splinters about it, black inside.
function drawBore(t) {
  const { p, ellipse } = t;
  ellipse(6, 6, 5, 5, WOOD.shade); ellipse(6, 6, 4, 4, WOOD.deep); ellipse(6, 6, 3, 3, '#0e0908');
  p(2, 1, 3, 1, WOOD.lit); p(1, 3, 1, 3, WOOD.lit); p(8, 10, 3, 1, WOOD.lit); p(10, 2, 1, 2, WOOD.hi); p(0, 8, 2, 1, WOOD.hi); p(5, 11, 2, 1, WOOD.hi);
}
// Its head through the wall, beak into the shaft: 26 x 14 art px, anchor its left middle. Frame 1: half out, the
// beak alone.
function drawBeak(t, half) {
  const { p } = t, dx = half ? -11 : 0;
  // splinters where it broke through
  p(0, 1, 2, 2, WOOD.lit); p(0, 11, 3, 2, WOOD.lit); p(1, 4, 1, 2, WOOD.hi); p(0, 8, 2, 1, WOOD.hi); p(2, 0, 2, 1, WOOD.hi);
  if (!half) {
    p(1, 3, 10, 9, PECKER.black); p(2, 2, 8, 1, PECKER.black); p(2, 12, 7, 1, PECKER.black);
    p(2, 1, 8, 3, PECKER.cap); p(3, 1, 5, 1, PECKER.capHi); p(9, 3, 2, 1, PECKER.cap);
    p(4, 6, 7, 4, PECKER.white); p(4, 10, 6, 1, PECKER.shade); p(2, 5, 9, 1, PECKER.blackHi);
    p(7, 6, 2, 2, C.black); p(8, 6, 1, 1, C.white);
  }
  for (const [y, x0, x1] of [[5, 11, 19], [6, 11, 25], [7, 11, 23], [8, 11, 20], [9, 11, 15]]) {
    const a = Math.max(0, x0 + dx), b = x1 + dx;
    if (b > a) p(a, y, b - a, 1, y === 5 ? PECKER.beakHi : y >= 8 ? PECKER.beakDark : PECKER.beak);
  }
  p(Math.max(0, 11 + dx), 7, 8, 1, PECKER.beakDark);
}
// Resin down the left wall, 10 x 28 art px, anchor the wall at its middle: amber, lit on top, a bead at its end.
function drawResin(t, torn) {
  const { p } = t, rows = torn ? [3, 4, 4, 3, 2, 2, 3, 3, 2, 1, 1, 2, 2, 1, 1, 2, 3, 3, 2, 1, 1, 1, 2, 2, 1, 0, 0, 0] : [4, 6, 7, 8, 8, 7, 6, 6, 7, 8, 8, 7, 6, 5, 5, 6, 7, 7, 6, 5, 4, 3, 2, 2, 4, 5, 5, 3];
  rows.forEach((w, y) => { if (!w) return; p(0, y, w, 1, RESIN.base); p(w - 1, y, 1, 1, RESIN.shade); if (y > 0 && rows[y - 1] < w) p(rows[y - 1], y, w - rows[y - 1], 1, RESIN.hi); });
  p(0, 0, torn ? 3 : 4, 1, RESIN.hi); p(1, 2, 2, 3, RESIN.hi); p(1, 9, 1, 3, RESIN.hi); p(1, 16, 1, 2, RESIN.hi); p(2, 3, 1, 1, C.white);
  if (!torn) { p(1, 25, 1, 1, C.white); p(2, 27, 2, 1, RESIN.dark); p(4, 12, 2, 1, RESIN.shade); }
  else { p(4, 6, 3, 1, RESIN.base); p(7, 7, 2, 1, RESIN.shade); p(3, 15, 4, 1, RESIN.base); p(7, 16, 1, 1, RESIN.shade); }
}
// The owl on a stub out of the left wall: 24 x 26 art px, anchor the stub's root at the wall. Round, tufted, big
// eyes. `asleep`: they are shut.
function drawStub(t, y = 0) {
  const { p } = t;
  p(0, y, 16, 3, WOOD.shade); p(0, y, 15, 1, WOOD.hi); p(15, y + 1, 2, 2, WOOD.dark); p(0, y + 3, 12, 1, WOOD.dark);
}
function drawOwl(t, asleep) {
  const { p, disc, ellipse } = t;
  drawStub(t, 22);
  ellipse(11, 13, 7, 9, OWL.base); p(5, 1, 2, 4, OWL.dark); p(15, 1, 2, 4, OWL.dark); p(6, 4, 10, 1, OWL.hi); p(4, 9, 1, 5, OWL.hi);
  p(17, 9, 2, 10, OWL.dark); p(16, 18, 2, 3, OWL.dark);
  ellipse(11, 16, 4, 5, OWL.belly); for (const [x, y] of [[9, 14], [12, 15], [10, 17], [13, 18], [9, 19]]) p(x, y, 2, 1, OWL.dark);
  if (asleep) { disc(7, 8, 3, OWL.hi); disc(14, 8, 3, OWL.hi); p(5, 9, 5, 1, OWL.dark); p(12, 9, 5, 1, OWL.dark); }
  else { disc(7, 8, 3, OWL.eye); disc(14, 8, 3, OWL.eye); p(7, 8, 2, 2, C.black); p(14, 8, 2, 2, C.black); p(7, 8, 1, 1, C.white); p(14, 8, 1, 1, C.white); p(4, 5, 4, 1, OWL.dark); p(13, 5, 4, 1, OWL.dark); }
  p(10, 10, 2, 2, C.storkBeakHi); p(10, 11, 1, 1, C.storkBeak);
  p(7, 21, 3, 1, C.storkBeak); p(12, 21, 3, 1, C.storkBeak);
}
// ... and across the shaft: 38 x 22 art px, anchor its middle. Frame 0 its wings up, 1 down.
function drawOwlFly(t, frame) {
  const { p, disc, ellipse } = t;
  const wing = frame ? [[11, 1, 12], [12, 0, 13], [13, 1, 13], [14, 2, 12], [15, 3, 11], [16, 5, 9], [17, 7, 6]] : [[2, 2, 8], [3, 1, 10], [4, 0, 11], [5, 0, 12], [6, 1, 12], [7, 3, 11], [8, 6, 8], [9, 9, 5]];
  for (const [y, x0, n] of wing) { p(x0, y, n, 1, OWL.dark); p(38 - x0 - n, y, n, 1, OWL.dark); if (n > 6) { p(x0 + 2, y, n - 5, 1, OWL.base); p(38 - x0 - n + 3, y, n - 5, 1, OWL.base); } }
  ellipse(19, 12, 6, 8, OWL.base); p(14, 2, 2, 4, OWL.dark); p(22, 2, 2, 4, OWL.dark); p(15, 5, 8, 1, OWL.hi);
  ellipse(19, 15, 3, 4, OWL.belly); p(18, 14, 2, 1, OWL.dark); p(19, 16, 2, 1, OWL.dark);
  disc(16, 9, 3, OWL.eye); disc(22, 9, 3, OWL.eye); p(16, 9, 2, 2, C.black); p(22, 9, 2, 2, C.black); p(13, 6, 4, 1, OWL.dark); p(21, 6, 4, 1, OWL.dark);
  p(18, 11, 2, 2, C.storkBeakHi); p(16, 20, 2, 1, C.storkBeak); p(20, 20, 2, 1, C.storkBeak);
}

export function buildHollow() {
  const atWall = { ax: 0, ay: 0.5 }, mid = { ax: 0.5, ay: 0.5 }, at0 = { ax: 0, ay: 0 };
  const squirrel = {
    runA: makeSprite(24, 30, (t) => drawClimb(t, 0), { ax: 0, ay: 1 }), runB: makeSprite(24, 30, (t) => drawClimb(t, 1), { ax: 0, ay: 1 }),
    stuck: makeSprite(24, 30, (t) => drawClimb(t, 2), { ax: 0, ay: 1 }),
    leap: makeSprite(34, 18, (t) => drawLeap(t, false), mid), out: makeSprite(34, 18, (t) => drawLeap(t, true), mid),
    bound: makeSprite(34, 18, (t) => drawLeap(t, false, false), mid),
    sit: { prince: makeSprite(26, 24, (t) => drawSit(t, 'prince', false), undefined, { axPx: 14 * 4, ayPx: 23 * 4 }), glad: makeSprite(26, 24, (t) => drawSit(t, null, true), undefined, { axPx: 14 * 4, ayPx: 23 * 4 }), none: makeSprite(26, 24, (t) => drawSit(t, null, false), undefined, { axPx: 14 * 4, ayPx: 23 * 4 }) },
    life: makeSprite(12, 12, drawLife), lifeScale: 0.75,
  };
  return {
    wall: [0, 1, 2, 3].map((v) => makeSprite(48, 32, (t) => drawWall(t, v), { ax: 1, ay: 1 })),
    back: [0, 1, 2, 3].map((v) => makeSprite(96, 32, (t) => drawBack(t, v))),
    // what is on the walls' faces and on the back (hollow.js WALL_BITS, FAR_BITS): each from its upper left, on the tiles' grid
    bits: {
      hole: makeSprite(20, 16, drawHole, at0), pane: makeSprite(16, 18, drawPane, at0), fungi: makeSprite(22, 23, drawFungi, at0), shrooms: makeSprite(14, 12, (t) => drawShrooms(t, false), at0),
      pantry: makeSprite(24, 19, drawPantry, at0), door: makeSprite(18, 24, drawDoor, at0), portrait: makeSprite(13, 15, drawPortrait, at0), peek: [0, 1].map((f) => makeSprite(16, 14, (t) => drawPeek(t, f), at0)),
      heart: makeSprite(11, 10, drawHeart, at0), ivy: makeSprite(16, 27, drawIvy, at0), moss: makeSprite(17, 7, drawMoss, at0), wash: makeSprite(26, 10, drawWash, at0), lamp: makeSprite(9, 12, drawLamp, at0),
    },
    far: {
      den: makeSprite(18, 14, drawDen, at0), burl: makeSprite(20, 18, drawBurl, at0), roots: makeSprite(16, 23, drawRoots, at0), slit: makeSprite(5, 21, drawSlit, at0), claws: makeSprite(13, 18, drawClaws, at0),
      chalk: makeSprite(30, 16, (t) => drawChalk(t, 0), at0), doodle: makeSprite(24, 19, (t) => drawChalk(t, 1), at0), feather: makeSprite(9, 16, drawFeather, at0), bunting: makeSprite(44, 10, drawBunting, at0),
      glow: makeSprite(14, 12, (t) => drawShrooms(t, true), at0),
    },
    floor: makeSprite(96, 24, drawFloor, undefined, { axPx: 48 * 4, ayPx: 6 * 4 }),
    rim: makeSprite(96, 20, drawRim), lip: makeSprite(48, 18, drawLip, { ax: 1, ay: 1 }), spray: makeSprite(18, 15, drawSpray, { ax: 0.5, ay: 0 }),
    squirrel, life: squirrel.life, lifeScale: squirrel.lifeScale,      // (`life`: where the HUD looks for a climber's head)
    prince: [0, 1].map((f) => makeSprite(12, 16, (t) => drawPrinceAcorn(t, f))),
    big: [0, 1].map((f) => makeSprite(18, 24, (t) => drawBigAcorn(t, f))), walnut: makeSprite(9, 9, drawWalnut, mid),
    acorn: makeSprite(7, 10, drawAcorn, { ax: 0.5, ay: 0 }), nut: makeSprite(6, 7, drawNut, mid),
    beetle: [0, 1].map((f) => makeSprite(14, 18, (t) => drawBeetle(t, f), atWall)),
    bore: makeSprite(12, 12, drawBore, { ax: 1, ay: 0.5 }), beak: [0, 1].map((f) => makeSprite(26, 14, (t) => drawBeak(t, f), atWall)),
    resin: [0, 1].map((f) => makeSprite(10, 28, (t) => drawResin(t, f), atWall)),
    owl: [0, 1].map((f) => makeSprite(24, 26, (t) => drawOwl(t, f), undefined, { axPx: 0, ayPx: 22 * 4 })), stub: makeSprite(17, 4, (t) => drawStub(t), undefined, { axPx: 0, ayPx: 0 }), owlFly: [0, 1].map((f) => makeSprite(38, 22, (t) => drawOwlFly(t, f), mid)),
  };
}
