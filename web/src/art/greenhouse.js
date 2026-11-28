import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';
import { RNG } from '../util.js';
import { STONEWORK as K, SHADE, recede } from './interior.js';

// The greenhouse, one of the witch's own rooms above the belfry (rooms.js):
// the rampion the tale began with grows here, in pots and tubs along a
// walkway whose railing is a trellis, under windows with glazing bars and a
// flower box on every sill. What rides on the chain is a planter with two
// lights in jars; the room's spring is a great mushroom in a pot.
//
// Leaves keep to the forest's greens and are lit from above; the blossoms
// are violet (the rampion's bells), white and yellow, never red (red is
// what bites); pots are terracotta. What stands at the back wall steps back
// into it like the other floors' furniture (interior.js recede), what he
// stands on stays bright.

const FOLIAGE = { hi: C.grassLight, lit: C.moss, base: C.leaf, shade: C.grassDark, dark: C.leafDark };
const POT = { hi: '#e6a877', base: '#c47c4c', shade: '#96583a', dark: '#643a2a' };
const BLOOM = [['#d9c8ff', '#a57fc4'], [C.white, K.candle], [C.sun1, C.sun2]];      // violet, white, yellow
const CAP = { hi: C.furHi, base: C.fur, shade: C.furDark, spot: C.belly };          // the mushroom: a penny bun's brown
const TIN = { hi: K.chainHi, base: K.chain, dark: K.chainDark };
export const GREENHOUSE_LOOK = { jarLight: '#e4ff9a' };

// A terracotta pot, its rim's left end at (x, y).
function pot(p, x, y, w, h) {
  p(x + 1, y + 2, w - 2, h - 2, POT.base); p(x + 1, y + 2, 1, h - 2, POT.hi); p(x + w - 3, y + 2, 2, h - 2, POT.shade); p(x + 1, y + h - 1, w - 2, 1, POT.dark);
  p(x, y, w, 2, POT.base); p(x, y, w, 1, POT.hi); p(x + w - 1, y, 1, 2, POT.shade);
}
const LEAVES = [FOLIAGE.base, C.grass, FOLIAGE.base, FOLIAGE.shade];
function leaf(p, x, y, i) { const c = LEAVES[i % 4]; p(x, y, 2, 2, c); p(x + (i % 2), y + 2, 1, 1, c); p(x, y, 1, 1, i % 3 ? FOLIAGE.lit : FOLIAGE.hi); }
function bloom(p, x, y, k) { const [hi, base] = BLOOM[k % 3]; p(x, y, 2, 2, base); p(x, y, 1, 1, hi); }
// A mound of leaves on the art grid: lobes off centre, lit on top, dark underneath.
function bush(t, lobes) {
  for (const [x, y, r] of lobes) t.disc(x, y, r, FOLIAGE.base);
  for (const [x, y, r] of lobes) if (r > 3) { t.disc(x + 1, y + Math.ceil(r / 2), r - 2, FOLIAGE.shade); }
  for (const [x, y, r] of lobes) { t.disc(x - 1, y - Math.ceil(r / 3), Math.max(1, r - 3), FOLIAGE.lit); t.p(x - 2, y - r + 1, 2, 1, FOLIAGE.hi); }
}

// --- on the walkway ------------------------------------------------------------
// The potting bench, 36 x 40 art px, from its top middle: the rampion in
// bloom, a lettuce, a tray of seedlings; under it the watering can and a
// stack of pots.
function drawBench(t) {
  const { p, line, disc } = t;
  p(0, 22, 36, 3, C.plank); p(0, 22, 36, 1, C.plankHi); p(0, 24, 36, 1, C.plankDark);
  for (const x of [2, 32]) { p(x, 25, 2, 15, C.plankDark); p(x, 25, 1, 15, C.plank); }
  p(4, 34, 28, 2, C.plank); p(4, 34, 28, 1, C.plankHi);
  // the rampion: tall stems, violet bells down them
  pot(p, 1, 16, 9, 6);
  for (const [x, top] of [[3, 5], [5, 1], [7, 7]]) p(x, top, 1, 16 - top, FOLIAGE.base);
  for (const [x, y] of [[2, 5], [5, 1], [4, 4], [7, 7], [6, 8], [2, 9], [5, 11]]) bloom(p, x, y, 0);
  leaf(p, 1, 13, 0); leaf(p, 7, 12, 1); leaf(p, 4, 14, 2);
  // a lettuce in the big pot
  pot(p, 12, 15, 11, 7);
  disc(17, 11, 4, FOLIAGE.base); disc(17, 12, 3, FOLIAGE.lit); p(15, 8, 4, 1, FOLIAGE.hi); p(14, 10, 1, 2, FOLIAGE.hi); p(17, 11, 2, 2, FOLIAGE.hi);
  p(13, 13, 2, 2, FOLIAGE.shade); p(20, 13, 2, 2, FOLIAGE.shade); p(17, 14, 2, 1, FOLIAGE.shade);
  // seedlings in a tray, a trowel stuck in beside them
  p(25, 19, 10, 3, C.plankDark); p(25, 19, 10, 1, C.plank);
  for (const [x, h] of [[26, 2], [29, 4], [32, 3]]) { p(x, 19 - h, 1, h, C.grass); p(x - 1, 18 - h, 1, 1, FOLIAGE.hi); p(x + 1, 18 - h, 1, 1, FOLIAGE.hi); }
  p(23, 12, 1, 6, C.plankDark); p(23, 11, 1, 2, C.plankHi); p(22, 18, 3, 3, TIN.base); p(22, 18, 1, 3, TIN.hi);
  // under the bench: the watering can ...
  p(8, 27, 9, 7, TIN.base); p(8, 27, 2, 7, TIN.hi); p(15, 27, 2, 7, TIN.dark); p(8, 27, 9, 1, TIN.hi);
  line(8, 32, 4, 27, TIN.base); p(3, 25, 2, 2, TIN.hi); p(2, 26, 1, 1, TIN.base);
  p(17, 28, 2, 1, TIN.dark); p(18, 29, 1, 4, TIN.dark); p(17, 32, 2, 1, TIN.dark); p(10, 25, 5, 1, TIN.base); p(10, 26, 1, 1, TIN.base); p(14, 26, 1, 1, TIN.dark);
  // ... and pots, one inside the other
  pot(p, 22, 28, 9, 6); p(23, 26, 7, 2, POT.base); p(23, 26, 7, 1, POT.hi); p(24, 24, 5, 2, POT.shade); p(24, 24, 5, 1, POT.base);
}

// A lemon tree in a tub, 28 x 54 art px, from its top middle.
function drawLemonTree(t) {
  const { p } = t;
  p(7, 42, 14, 12, C.plank); p(7, 42, 2, 12, C.plankHi); p(19, 42, 2, 12, C.plankDark); for (const x of [12, 16]) p(x, 43, 1, 11, C.plankDark);
  for (const y of [44, 50]) { p(6, y, 16, 2, K.iron); p(6, y, 16, 1, K.ironHi); }
  p(8, 41, 12, 1, C.barkShadow);
  p(13, 27, 2, 14, C.barkMid); p(13, 27, 1, 14, C.barkLight); p(15, 31, 2, 1, C.barkMid); p(11, 34, 2, 1, C.barkMid);
  bush(t, [[9, 14, 7], [19, 12, 7], [14, 21, 7], [22, 20, 4], [6, 21, 4], [13, 7, 5]]);
  for (const [x, y] of [[5, 17], [11, 12], [19, 16], [15, 23], [23, 21], [9, 24], [20, 7]]) { p(x, y, 2, 2, C.sun2); p(x, y, 1, 1, C.sun1); p(x + 1, y + 2, 1, 1, C.sun3); }
}

// A fan trellis in a trough, 30 x 58 art px, from its top middle: a bean
// has wound up it, white and violet in bloom.
function drawTrellis(t) {
  const { p, line } = t;
  for (const x of [2, 9, 15, 21, 28]) line(15, 50, x, Math.abs(x - 15) > 8 ? 5 : x === 15 ? 0 : 2, C.plank, x === 15 ? 1 : 2);
  for (const [y, hw] of [[34, 6], [19, 10], [8, 12]]) { p(15 - hw, y, hw * 2 + 1, 2, C.plank); p(15 - hw, y, hw * 2 + 1, 1, C.plankHi); }
  pot(p, 6, 50, 18, 8);
  const r = new RNG(5310);
  for (const [x0, ph, top] of [[9, 0, 2], [15, 1.3, 5], [21, 2.4, 3]]) {
    let n = 0;
    for (let y = 49; y > top; y--) {
      const x = Math.round(x0 + Math.sin(y / 5 + ph) * (2 + (50 - y) / 9));
      p(x, y, 1, 1, FOLIAGE.dark);
      if (y % 2 === 0) leaf(p, x + (n % 2 ? 1 : -2), y - 1, n++);
      if (y % 6 === 2) bloom(p, x + (n % 2 ? -2 : 1), y, r.int(0, 1));
    }
  }
  for (const [x, y] of [[8, 47], [20, 46], [13, 48]]) leaf(p, x, y, x);
  for (const [x, y] of [[5, 22], [24, 30]]) { p(x, y, 1, 4, FOLIAGE.lit); p(x, y, 1, 1, FOLIAGE.hi); }      // two pods
}

// The rain barrel, 24 x 30 art px, from its top middle; the frog that sits
// on its rim is drawn apart (`frog`: eyes open, eyes shut, croaking).
function drawBarrel(t) {
  const { p } = t;
  p(3, 6, 18, 24, C.plank); p(3, 6, 2, 24, C.plankHi); p(18, 6, 3, 24, C.plankDark);
  for (const x of [8, 12, 16]) p(x, 7, 1, 23, C.plankDark);
  p(2, 12, 20, 12, C.plank); p(2, 12, 1, 12, C.plankHi); p(20, 12, 2, 12, C.plankDark); for (const x of [8, 12, 16]) p(x, 12, 1, 12, C.plankDark);     // the belly
  for (const y of [9, 25]) { p(2, y, 20, 2, K.iron); p(2, y, 20, 1, K.ironHi); }
  p(3, 4, 18, 2, C.plankDark); p(3, 4, 18, 1, C.plankHi);                                 // the rim
  p(5, 5, 14, 1, C.tunicHi); p(6, 5, 4, 1, '#bfe6ff'); p(13, 5, 3, 1, FOLIAGE.lit); p(15, 5, 1, 1, FOLIAGE.hi);      // water, a lily leaf
  p(10, 28, 4, 2, C.plankDark);
}
function drawFrog(t, frame) {
  const { p } = t;
  p(1, 3, 8, 4, C.grass); p(2, 2, 6, 1, C.grass); p(1, 3, 5, 1, FOLIAGE.hi); p(2, 4, 3, 1, FOLIAGE.hi); p(7, 5, 2, 2, FOLIAGE.shade);
  p(0, 6, 3, 1, FOLIAGE.shade); p(7, 6, 3, 1, FOLIAGE.shade);                              // feet
  for (const x of [2, 6]) {
    p(x, 0, 2, 3, C.grass); p(x, 0, 2, 1, FOLIAGE.hi);
    if (frame === 1) p(x, 1, 2, 1, FOLIAGE.shade); else { p(x, 1, 2, 1, C.eyeWhite); p(x + 1, 1, 1, 1, C.black); }
  }
  if (frame === 2) { p(3, 5, 4, 3, C.belly); p(3, 5, 4, 1, C.white); p(4, 4, 2, 1, C.belly); }      // its throat blown up
  else p(3, 5, 4, 1, C.belly);
}

// --- high on the wall ------------------------------------------------------------
// A hanging basket, 24 x 40 art px, from its hook (it sways): three cords,
// a wicker bowl, a mound of leaves in bloom, runners hanging down.
function drawBasket(t) {
  const { p, line } = t;
  p(11, 0, 2, 2, K.iron);
  line(12, 2, 4, 13, C.ropeDark); line(12, 2, 20, 13, C.ropeDark); p(12, 2, 1, 11, C.rope);
  bush(t, [[8, 11, 4], [15, 10, 5], [12, 13, 4]]);
  bloom(p, 6, 9, 2); bloom(p, 14, 7, 1); bloom(p, 18, 11, 0); bloom(p, 10, 12, 1);
  p(3, 14, 18, 2, C.plank); p(3, 14, 18, 1, C.plankHi); p(4, 16, 16, 3, C.plank); p(4, 16, 2, 3, C.plankHi); p(17, 16, 3, 3, C.plankDark); p(6, 19, 12, 2, C.plankDark);
  for (let x = 6; x < 19; x += 3) p(x, 15, 1, 5, C.plankDark);                              // the weave
  for (const [x, len, k] of [[4, 14, 0], [9, 19, 1], [15, 11, 2], [19, 17, 3]]) {
    for (let i = 0; i < len; i++) p(x + (Math.floor(i / 5) % 2), 17 + i, 1, 1, FOLIAGE.dark);
    for (let i = 2; i < len; i += 4) leaf(p, x + (i % 8 < 4 ? -1 : 1), 17 + i, k + i);
    bloom(p, x, 17 + len, k);
  }
}
// The gardener's board, 28 x 34 art px, from its top middle: a spade, a
// rake and the shears on their pegs, her straw hat on the last one.
function drawTools(t) {
  const { p, line } = t;
  p(0, 1, 28, 4, C.plank); p(0, 1, 28, 1, C.plankHi); p(0, 4, 28, 1, C.plankDark);
  for (const x of [4, 11, 17, 23]) { p(x, 3, 2, 2, K.iron); p(x, 3, 1, 1, K.ironHi); }
  // the spade
  p(4, 5, 2, 17, C.plank); p(4, 5, 1, 17, C.plankHi); p(3, 5, 4, 1, C.plankDark);
  p(2, 22, 6, 8, TIN.base); p(2, 22, 2, 7, TIN.hi); p(6, 23, 2, 6, TIN.dark); p(3, 30, 4, 1, TIN.base); p(4, 31, 2, 1, TIN.dark);
  // the rake
  p(11, 5, 2, 22, C.plank); p(11, 5, 1, 22, C.plankHi); p(8, 27, 8, 2, TIN.base); p(8, 27, 8, 1, TIN.hi); for (const x of [8, 10, 12, 14]) p(x, 29, 1, 3, TIN.dark);
  // the shears, open
  line(16, 6, 19, 14, TIN.base); line(20, 6, 17, 14, TIN.hi); p(17, 9, 2, 2, K.iron); p(15, 14, 2, 4, C.plankDark); p(19, 14, 2, 4, C.plankDark); p(15, 14, 1, 3, C.plank);
  // the straw hat
  p(20, 7, 8, 2, C.broomStraw); p(20, 7, 8, 1, C.lanternHi); p(22, 4, 5, 3, C.broomStraw); p(22, 4, 3, 1, C.lanternHi); p(26, 5, 1, 3, C.lanternFrame); p(22, 6, 5, 1, '#a57fc4'); p(21, 9, 6, 1, C.lanternFrame);
}
// A wicker cage, its door open, 20 x 30 art px, from its ring; the little
// bird that sits in the doorway is drawn apart (`bird`, two frames) and
// hops out onto the sill of it now and then.
function drawCage(t) {
  const { p } = t;
  p(9, 0, 2, 3, K.iron); p(9, 0, 1, 1, K.ironHi);
  const rows = [[8, 11], [6, 13], [4, 15], [3, 16], [2, 17], [2, 17]];
  rows.forEach(([x0, x1], i) => { p(x0, 3 + i, x1 - x0 + 1, 1, C.broomStraw); p(x0, 3 + i, 2, 1, C.lanternHi); });
  for (let y = 9; y < 24; y++) for (const x of [2, 6, 13, 17]) p(x, y, 1, 1, x > 10 ? C.lanternFrame : C.broomStraw);
  p(2, 15, 16, 1, C.broomStraw); p(2, 15, 4, 1, C.lanternHi);
  p(1, 24, 18, 3, C.broomStraw); p(1, 24, 18, 1, C.lanternHi); p(1, 26, 18, 1, C.lanternFrame); p(15, 24, 4, 3, C.lanternFrame);
  p(4, 27, 2, 2, C.lanternFrame); p(14, 27, 2, 2, C.lanternFrame);
  p(7, 16, 6, 8, '#221e30'); p(7, 16, 6, 1, C.lanternFrame);                              // the doorway, the dark inside
  p(13, 16, 1, 8, C.lanternFrame); p(14, 17, 3, 6, C.broomStraw); p(14, 17, 3, 1, C.lanternHi); p(16, 18, 1, 5, C.lanternFrame);     // its door stood open
}
function drawBird(t, frame) {
  const { p } = t;
  const up = frame === 1 ? 1 : 0;
  p(1, 2, 5, 4, C.sun2); p(2, 1 - 0, 3, 1, C.sun2); p(1, 2, 3, 1, C.sun1); p(2, 4, 3, 2, C.sun1); p(5, 3, 1, 3, C.sun3);
  p(0, 4 - up * 2, 1, 2, C.sun3); p(0, 3 - up * 2, 1, 1, C.braidDark);                    // the tail, up when it chirps
  p(5, 1, 2, 2, C.sun2); p(5, 1, 1, 1, C.sun1); p(6, 1, 1, 1, C.black); p(7, 2, 1, 1, C.beak);
  p(2, 6, 1, 1, C.beak); p(4, 6, 1, 1, C.beak);
}
// Flowers hung up to dry on a cord, 32 x 22 art px, from its top middle.
function drawDrying(t) {
  const { p } = t;
  p(0, 0, 2, 2, K.iron); p(30, 0, 2, 2, K.iron);
  for (let x = 1; x < 31; x++) p(x, 1 + Math.round(Math.sin((x - 1) / 29 * Math.PI) * 3), 1, 1, C.rope);
  [[4, 0], [10, 1], [16, 2], [22, 0], [27, 1]].forEach(([x, k], i) => {
    const y = 2 + Math.round(Math.sin((x - 1) / 29 * Math.PI) * 3);
    p(x, y, 1, 2, C.ropeDark);
    p(x - 1, y + 2, 3, 6 + (i % 2) * 2, i % 2 ? FOLIAGE.shade : FOLIAGE.base); p(x - 1, y + 2, 1, 5, FOLIAGE.lit);
    const b = y + 8 + (i % 2) * 2;
    for (const [dx, dy] of [[-2, 0], [0, 1], [1, -1], [-1, 3], [1, 3], [0, 5]]) bloom(p, x + dx, b + dy, k);
  });
}

// --- small things -----------------------------------------------------------------
// A pot on an iron bracket, 12 x 18 art px, from its top middle: a runner
// hangs out of it, one bloom on its end.
function drawPotBracket(t) {
  const { p } = t;
  bush(t, [[6, 3, 3], [3, 4, 2], [9, 4, 2]]); bloom(p, 7, 1, 2);
  pot(p, 2, 6, 8, 5);
  p(0, 11, 12, 1, K.iron); p(0, 11, 12, 1, K.ironHi); p(0, 12, 1, 4, K.iron); p(1, 12, 1, 1, K.iron); p(2, 13, 1, 1, K.iron);
  for (let i = 0; i < 7; i++) p(10 + (i > 3 ? 1 : 0), 6 + i, 1, 1, FOLIAGE.dark);
  leaf(p, 9, 8, 0); leaf(p, 10, 11, 1); bloom(p, 10, 14, 0);
}
// A glass jar on a cord with a glow-worm in it, 8 x 14 art px, from its top middle.
function drawJar(t, lit) {
  const { p } = t;
  p(3, 0, 2, 1, K.iron); p(3, 1, 2, 3, C.ropeDark); p(2, 4, 4, 1, C.plankDark);
  p(1, 5, 6, 8, lit ? '#cfe8b0' : '#7f95a8'); p(1, 5, 1, 8, lit ? C.white : '#b7c9d6'); p(6, 6, 1, 7, lit ? '#9fc07a' : '#5f7388'); p(2, 13, 4, 1, lit ? '#9fc07a' : '#5f7388');
  if (lit) { p(3, 8, 2, 2, C.sun1); p(3, 10, 2, 1, FOLIAGE.hi); p(2, 11, 3, 1, FOLIAGE.lit); } else p(3, 11, 2, 1, FOLIAGE.shade);
}

// --- at the windows ----------------------------------------------------------------
// Glazing bars for a window, 30 x 72 art px: the opening from its sill (the
// sprite's bottom middle is the anchor) to the top of its arch. A mullion,
// three transoms, a fan in the arch.
function drawGlazing(t) {
  const { p, line } = t;
  const bar = '#c3ccc0', hi = '#e6ece2';
  p(14, 2, 2, 70, bar); p(14, 2, 1, 70, hi);
  for (const y of [13, 33, 53]) { p(0, y, 30, 2, bar); p(0, y, 30, 1, hi); }
  line(15, 13, 4, 5, bar); line(15, 13, 25, 5, bar);
}
// The flower box on a sill, 40 x 14 art px, the anchor the sill's top
// middle (row 6): blooms above it, runners over its front.
function drawFlowerBox(t) {
  const { p } = t;
  bush(t, [[6, 5, 3], [13, 4, 4], [21, 5, 3], [28, 4, 4], [35, 5, 3]]);
  [[5, 2, 0], [12, 0, 1], [16, 3, 2], [20, 2, 0], [27, 0, 2], [31, 3, 1], [35, 2, 0], [9, 4, 2], [24, 4, 1]].forEach(([x, y, k]) => bloom(p, x, y, k));
  p(1, 6, 38, 5, C.plank); p(1, 6, 38, 1, C.plankHi); p(1, 10, 38, 1, C.plankDark); p(38, 6, 1, 5, C.plankDark); for (const x of [10, 20, 30]) p(x, 7, 1, 3, C.plankDark);
  for (const [x, len] of [[4, 3], [15, 2], [26, 3], [34, 2]]) { for (let i = 0; i < len; i++) p(x, 7 + i, 1, 1, FOLIAGE.dark); leaf(p, x - 1, 7 + len, x); }
}

// --- the walkway ---------------------------------------------------------------------
// The greenhouse's walkway, 142 x 30 art px, the anchor the middle of its
// floor line (row 14) as the other floors' are: boards on curled iron
// brackets, a railing of crossed laths with plants in boxes along it and
// runners down from them. In shade, and no lit top to it.
function drawWalkway(t) {
  const { p, line } = t;
  for (let x = 8; x < 142; x += 26) { p(x, 17, 2, 11, SHADE.dark); line(x + 2, 26, x + 9, 19, SHADE.dark); p(x + 9, 17, 2, 3, SHADE.deep); p(x + 3, 22, 2, 2, SHADE.deep); }
  p(0, 14, 142, 3, SHADE.base); p(0, 14, 142, 1, SHADE.hi); p(0, 16, 142, 1, SHADE.deep);
  for (let x = 6; x < 142; x += 11) p(x, 15, 1, 2, SHADE.dark);
  // the railing: posts, and laths crossed between them
  for (let x = 1; x < 142; x += 14) {
    if (x + 14 < 142) { line(x + 2, 3, x + 13, 13, SHADE.dark); line(x + 13, 3, x + 2, 13, SHADE.dark); }
    p(x, 1, 2, 13, SHADE.base); p(x, 1, 1, 13, SHADE.hi);
  }
  p(0, 1, 142, 2, SHADE.base); p(0, 1, 142, 1, SHADE.hi);
  // boxes on the rail, leaves over their fronts
  const r = new RNG(5320);
  for (const x of [10, 38, 52, 94, 122]) {
    for (let i = 0; i < 4; i++) { const lx = x + i * 3 + r.int(0, 1); p(lx, -0 + r.int(0, 1), 3, 2, i % 2 ? FOLIAGE.shade : FOLIAGE.base); p(lx, 0, 1, 1, FOLIAGE.lit); }
    p(x, 2, 13, 3, SHADE.dark); p(x, 2, 13, 1, SHADE.base);
    for (const dx of [2, 7, 11]) { const len = r.int(3, 9); for (let i = 0; i < len; i++) p(x + dx + (i > 4 ? 1 : 0), 5 + i, 1, 1, FOLIAGE.dark); p(x + dx - 1, 5 + len, 2, 2, FOLIAGE.base); p(x + dx - 1, 5 + len, 1, 1, FOLIAGE.lit); if (r.chance(0.5)) bloom(p, x + dx, 4 + Math.floor(len / 2), r.int(0, 2)); }
  }
}

// --- on the chain ----------------------------------------------------------------------
// The planter, 30 x 24 art px (the chandelier's slot: its top is row 9, the
// anchor the middle of that row): a wooden trough on three chains, moss on
// it, leaves over its sides, runners under it, and at each end a jar with a
// light in it. Frames 0 and 1: the lights flicker; 2: out.
function drawPlanter(t, frame) {
  const { p, line } = t;
  line(15, 1, 3, 8, K.chainDark); line(15, 1, 27, 8, K.chainDark); p(14, 1, 2, 8, K.chain); p(14, 0, 2, 2, K.chainHi);
  // runners under it first
  for (const [x, len, k] of [[4, 8, 0], [10, 11, 1], [17, 7, 2], [23, 10, 3]]) {
    for (let i = 0; i < len; i++) p(x + (Math.floor(i / 4) % 2), 13 + i, 1, 1, FOLIAGE.dark);
    for (let i = 1; i < len; i += 3) leaf(p, x + (i % 6 < 3 ? -1 : 1), 13 + i, k + i);
    if (k % 2 === 0) bloom(p, x, 13 + len, k);
  }
  p(1, 9, 28, 4, C.plank); p(1, 9, 28, 1, C.plankHi); p(1, 12, 28, 1, C.plankDark); p(28, 9, 1, 4, C.plankDark); for (const x of [8, 15, 22]) p(x, 10, 1, 2, C.plankDark);
  p(2, 13, 26, 1, K.iron);
  p(6, 9, 18, 1, FOLIAGE.lit); p(8, 9, 3, 1, FOLIAGE.hi); p(17, 9, 4, 1, FOLIAGE.hi);     // moss: he lands on it
  for (const [x, y, i] of [[0, 10, 0], [5, 11, 1], [20, 11, 2], [27, 10, 3], [12, 11, 0]]) leaf(p, x, y, i);
  bloom(p, 9, 11, 1); bloom(p, 24, 11, 2);
  // the jars
  for (const x of [3, 24]) {
    const lit = frame !== 2;
    p(x, 4, 3, 5, lit ? '#cfe8b0' : '#7f95a8'); p(x, 4, 1, 5, lit ? C.white : '#b7c9d6'); p(x, 3, 3, 1, C.plankDark);
    if (lit) { p(x + 1, 6 - ((frame + (x > 10 ? 1 : 0)) % 2), 1, 2, C.sun1); p(x + 1, 7, 1, 1, C.sun2); } else p(x + 1, 7, 1, 1, K.iron);
  }
}
// The mushroom, 26 x 26 art px (the bell's slot: he lands on row 1, the
// anchor the middle of that row): a great brown cap on a fat stem, in a pot
// on the chain. Frame 1: the cap pressed down by a landing.
function drawMushroom(t, frame) {
  const { p } = t;
  const d = frame ? 3 : 0;                                                     // how far the cap has given
  pot(p, 6, 18, 14, 8); p(7, 17, 12, 1, C.barkShadow); p(8, 16, 3, 1, FOLIAGE.lit); p(15, 16, 4, 1, FOLIAGE.base); p(16, 16, 1, 1, FOLIAGE.hi);
  p(9 - (frame ? 1 : 0), 9 + d, 8 + (frame ? 2 : 0), 8 - d, C.belly); p(9 - (frame ? 1 : 0), 9 + d, 2, 8 - d, C.white); p(15 + (frame ? 1 : 0), 9 + d, 2, 8 - d, '#d8c9a0');
  const rows = frame
    ? [[4, 21], [1, 24], [0, 25], [0, 25], [1, 24]]
    : [[8, 17], [5, 20], [3, 22], [2, 23], [1, 24], [1, 24], [0, 25], [0, 25], [2, 23]];
  rows.forEach(([x0, x1], i) => {
    const y = 1 + d + i, last = i === rows.length - 1;
    p(x0, y, x1 - x0 + 1, 1, last ? CAP.shade : CAP.base);
    if (!last) { p(x0, y, Math.max(2, Math.round((x1 - x0) * 0.3)), 1, CAP.hi); p(x1 - 2, y, 3, 1, CAP.shade); }
  });
  for (const [x, y] of frame ? [[6, 5], [13, 4], [19, 6]] : [[6, 4], [12, 2], [17, 5], [9, 7], [21, 7]]) { p(x, y, 2, 1, CAP.spot); p(x, y, 1, 1, C.white); }
  p(4, 10 + d - (frame ? 5 : 0) + (frame ? 4 : 0), 18, 1, '#d8c9a0');                    // the gills' edge under the cap
  if (!frame) { p(11, 12, 1, 1, C.black); p(15, 12, 1, 1, C.black); p(12, 14, 3, 1, CAP.shade); p(10, 13, 1, 1, C.cheek); p(16, 13, 1, 1, C.cheek); }      // a face on the stem
  else { p(10, 13, 2, 1, C.black); p(15, 13, 2, 1, C.black); p(12, 15, 3, 1, CAP.shade); }                                                              // eyes squeezed shut
}
// What runs across the wall of every storey, high up (interior.js draws a
// room's `band` there, and what hangs high hangs from it), 142 x 16 art
// px, the anchor its top middle: a pergola's beam on brackets, overgrown,
// leaves and blooms hanging from it in tufts.
function drawPergola(t) {
  const { p } = t;
  const r = new RNG(5330);
  p(0, 2, 142, 3, SHADE.base); p(0, 2, 142, 1, SHADE.hi); p(0, 4, 142, 1, SHADE.deep);
  for (let x = 4; x < 142; x += 19) { p(x, 0, 3, 7, SHADE.dark); p(x, 0, 1, 7, SHADE.base); }
  for (let x = 1; x < 140; x += r.int(3, 6)) {
    const len = r.int(1, 4) + (r.chance(0.22) ? r.int(4, 8) : 0);
    for (let i = 0; i < len; i++) p(x + (i > 3 ? 1 : 0), 3 + i, 1, 1, FOLIAGE.dark);
    leaf(p, x - 1, 1 + r.int(0, 2), x); if (len > 2) leaf(p, x, 2 + len, x + 1);
    if (r.chance(0.3)) bloom(p, x, 4 + len, r.int(0, 2));
  }
}
// A firefly's spark for the room at night, 3 x 3 art px.
function drawSpark(t) { const { p } = t; p(1, 0, 1, 3, C.sun1); p(0, 1, 3, 1, C.sun1); p(1, 1, 1, 1, C.white); }

// What hangs under a ledge in here (world.js; the anchor the slab's
// underside): a runner with a bloom, 8 x 14 art px.
function drawRunner(t) {
  const { p } = t;
  for (let i = 0; i < 10; i++) p(3 + (Math.floor(i / 4) % 2), i, 1, 1, FOLIAGE.dark);
  leaf(p, 1, 1, 0); leaf(p, 4, 4, 1); leaf(p, 1, 7, 2); bloom(p, 3, 10, 0); p(4, 12, 1, 1, FOLIAGE.base);
}

const RECEDE = { bench: 0.36, lemon: 0.36, trellis: 0.3, barrel: 0.42, frog: 0.3, basket: 0.3, tools: 0.42, cage: 0.36, bird: 0.15, drying: 0.36, potBracket: 0.36, glazing: 0.5, flowerBox: 0.24, walkway: 0.42, band: 0.36 };

export function buildGreenhouse() {
  const top = { ax: 0.5, ay: 0 };
  const art = {
    bench: makeSprite(36, 40, drawBench, top),
    lemon: makeSprite(28, 54, drawLemonTree, top),
    trellis: makeSprite(30, 58, drawTrellis, top),
    barrel: makeSprite(24, 30, drawBarrel, top),
    frog: [0, 1, 2].map((f) => makeSprite(10, 8, (t) => drawFrog(t, f), { ax: 0.5, ay: 1 })),
    basket: makeSprite(24, 40, drawBasket, top),
    tools: makeSprite(28, 34, drawTools, top),
    cage: makeSprite(20, 30, drawCage, top),
    bird: [0, 1].map((f) => makeSprite(8, 7, (t) => drawBird(t, f), { ax: 0.5, ay: 1 })),
    drying: makeSprite(32, 22, drawDrying, top),
    potBracket: makeSprite(12, 18, drawPotBracket, top),
    jar: [true, false].map((lit) => makeSprite(8, 14, (t) => drawJar(t, lit), top)),
    glazing: makeSprite(30, 72, drawGlazing, { ax: 0.5, ay: 1 }),
    flowerBox: makeSprite(40, 14, drawFlowerBox, undefined, { axPx: 20 * 4, ayPx: 6 * 4 }),
    walkway: makeSprite(142, 30, drawWalkway, undefined, { axPx: 71 * 4, ayPx: 14 * 4 }),
    lamp: [0, 1, 2].map((f) => makeSprite(30, 24, (t) => drawPlanter(t, f), undefined, { axPx: 15 * 4, ayPx: 9 * 4 })),
    spring: [0, 1].map((f) => makeSprite(26, 26, (t) => drawMushroom(t, f), undefined, { axPx: 13 * 4, ayPx: 1 * 4 })),
    band: makeSprite(142, 16, drawPergola, top),
    spark: makeSprite(3, 3, drawSpark, { ax: 0.5, ay: 0.5 }),
    under: makeSprite(8, 14, drawRunner, top),
  };
  for (const [key, k] of Object.entries(RECEDE)) for (const sp of [].concat(art[key])) recede(sp, k);
  return art;
}
