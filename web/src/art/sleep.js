import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';

// What the witch's spell `fairy` brings (spells.js: the prince asleep, the good fairy under him with a cushion):
//   cushion   the cushion Lady Sparkalot flies under him with, 52 x 20 art px, anchor the middle of its top: a plump
//             pillow of rose satin on a little cloud, lit along its top and shaded underneath, a button in its
//             middle with folds running out from it, gold piping round its seam, its corners pulled out into ears
//             with a tassel each, a few gold stars sewn on
//   z, zBig   the z's that rise from him while he sleeps
//   tuft      the end of Rapunzel's braid, with its bow: what she tickles his nose with at the end (finale.js)
// The prince asleep is his own sprite with his eyes shut and a nightcap on (art/prince.js buildPrince `asleep`).
const CUSHION = { hi: '#ffd9e6', base: '#ff9dbd', shade: '#e0668f', dark: '#b3466e', seam: '#ffeef4', cloud: '#ffffff', cloudShade: '#cfe0f2' };
function drawCushion(t) {
  const { p, disc, ellipse } = t;
  // the little cloud it rides on: lobes that look out under it and at its sides, lit on top, shaded underneath
  const puff = (cx, cy, r) => { disc(cx, cy + 1, r, CUSHION.cloudShade); disc(cx, cy, r, CUSHION.cloud); };
  puff(7, 13, 4); puff(44, 14, 4); puff(16, 15, 3); puff(36, 16, 3);
  ellipse(26, 15, 10, 4, CUSHION.cloudShade); ellipse(26, 14, 10, 4, CUSHION.cloud);
  p(3, 12, 2, 1, CUSHION.cloud); p(47, 12, 2, 1, CUSHION.cloud);
  // the pillow's rows, from the top: [left end, width], bulging in the middle, the corners pulled out into ears
  const rows = [[9, 34], [5, 42], [3, 46], [2, 48], [1, 50], [0, 52], [0, 52], [1, 50], [2, 48], [4, 44], [7, 38], [11, 30]];
  rows.forEach(([x, n], i) => p(x, 1 + i, n, 1, i < 2 ? CUSHION.hi : i < 6 ? CUSHION.base : i < 10 ? CUSHION.shade : CUSHION.dark));
  // satin: the light along its top stops short at the right, a sheen lower down, and the shade creeping up under the ears
  p(11, 1, 22, 1, CUSHION.seam); p(7, 2, 9, 1, CUSHION.seam); p(5, 4, 5, 1, CUSHION.hi); p(12, 5, 3, 1, CUSHION.hi); p(33, 3, 4, 1, CUSHION.hi);
  p(1, 6, 3, 1, CUSHION.shade); p(48, 6, 3, 1, CUSHION.shade); p(46, 5, 3, 1, CUSHION.shade);
  // the button in its middle, and the folds that run out from it
  p(25, 4, 3, 2, CUSHION.dark); p(25, 4, 2, 1, C.gold); p(21, 4, 3, 1, CUSHION.shade); p(29, 5, 4, 1, CUSHION.shade); p(23, 3, 2, 1, CUSHION.shade); p(28, 3, 2, 1, CUSHION.shade); p(22, 6, 2, 1, CUSHION.shade); p(29, 7, 2, 1, CUSHION.dark); p(18, 5, 2, 1, CUSHION.shade);
  // gold piping along the seam, round its middle, worn where it turns under
  p(1, 7, 50, 1, C.goldDark); p(3, 7, 12, 1, C.gold); p(19, 7, 9, 1, C.gold); p(33, 7, 7, 1, C.gold); p(44, 7, 4, 1, C.gold);
  // the ears: a knot and a tassel each, the left one swinging out a little
  p(0, 5, 2, 2, C.gold); p(0, 8, 1, 3, C.gold); p(1, 8, 1, 2, C.goldDark); p(0, 11, 1, 1, C.goldDark);
  p(50, 5, 2, 2, C.gold); p(51, 8, 1, 4, C.gold); p(50, 8, 1, 2, C.goldDark); p(50, 11, 1, 1, C.goldDark);
  // stars sewn on, no two alike
  p(10, 4, 3, 1, C.gold); p(11, 3, 1, 3, C.gold);
  p(40, 3, 1, 1, C.gold); p(39, 4, 3, 1, C.gold); p(40, 5, 1, 1, C.gold);
  p(34, 5, 1, 1, C.gold); p(17, 3, 1, 1, C.gold); p(44, 9, 2, 1, C.goldDark); p(14, 9, 1, 1, C.goldDark); p(31, 10, 1, 1, C.goldDark);
}
const Z_LOOK = { ink: '#eaf5ff', shade: '#a9cdf0' };
function drawZ(t, n) {
  const { p } = t;
  p(0, 0, n, 1, Z_LOOK.ink); p(0, n - 1, n, 1, Z_LOOK.ink);
  for (let i = 1; i < n - 1; i++) p(n - 1 - i, i, 1, 1, Z_LOOK.ink);
  p(1, n - 1, n - 1, 1, Z_LOOK.shade);
}
// The braid's end: a few turns of the plait, the bow that ties it, the loose tuft below it (pointing down as drawn;
// the scene turns it).
function drawTuft(t) {
  const { p } = t;
  for (let i = 0; i < 4; i++) { p(2, i * 3, 5, 3, C.braid); p(i % 2 ? 2 : 4, i * 3, 3, 1, C.braidHi); p(i % 2 ? 5 : 2, i * 3 + 2, 2, 1, C.braidShade); }
  p(0, 12, 9, 2, C.bow); p(1, 12, 3, 1, C.bowHi); p(6, 13, 2, 1, C.bowDark); p(4, 12, 1, 2, C.bowDark);
  p(2, 14, 5, 3, C.braid); p(2, 14, 2, 2, C.braidHi); p(1, 17, 2, 3, C.braid); p(4, 17, 2, 4, C.braidShade); p(6, 16, 1, 3, C.braid); p(3, 19, 1, 2, C.braidHi);
}

export function buildSleep() {
  return {
    cushion: makeSprite(52, 20, drawCushion, undefined, { axPx: 26 * 4, ayPx: 2 * 4 }),
    z: makeSprite(4, 4, (t) => drawZ(t, 4), { ax: 0.5, ay: 0.5 }),
    zBig: makeSprite(6, 6, (t) => drawZ(t, 6), { ax: 0.5, ay: 0.5 }),
    tuft: makeSprite(9, 21, drawTuft, { ax: 0.5, ay: 0 }),
  };
}
