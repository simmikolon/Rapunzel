import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';
import { RNG } from '../util.js';

// The hollow tree (hollow.js; the witch's spell `squirrel`, spells.js): the inside of a trunk, a narrow shaft, and
// who is in it. The squirrel runs up its walls with the prince, who is an acorn, in its mouth.
//   wall       a side wall of the shaft, 48 x 32 art px, as it stands on the left: the trunk's wood cut through,
//              bark at the picture's edge, its lip toward the hollow lit. Four: plain, a knothole with the day in
//              it, bracket fungi, a knot and moss
//   back       the back of the hollow, 96 x 32: old dark heartwood, its grain running up. Three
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
const WOOD = { hi: '#c79a62', lit: '#e2bb80', base: '#9a6f42', shade: '#74502f', dark: '#523624', deep: '#352219' };
const HEART = { hi: '#6a4a34', base: '#4a3226', shade: '#3a2620', dark: '#2a1b17', deep: '#1c1210' };
const FUNGI = { hi: '#ffe9c2', base: '#f0b36a', shade: '#c9783a', under: '#fff4dc' };
const LITTER = ['#d98a2b', '#e8b84a', '#a8552a', '#c96f2a'];
const NUT = { hi: '#ffd98a', base: '#e0a850', shade: '#b07a30', cap: '#7a5632', capHi: '#9c744a', capDark: '#4f3620' };
const WALNUT = { hi: '#e8c79a', base: '#c49a66', shade: '#96693c', dark: '#6e4a2a' };
const BEETLE = { hi: '#ff8a78', base: '#d24545', shade: '#9c2a3c', dark: '#3a1a26', horn: '#ffb04a', hornDark: '#c9702a' };
const PECKER = { cap: '#e8413a', capHi: '#ff7a6a', black: '#2a2630', blackHi: '#4a4656', white: '#f4efe6', shade: '#c9c2b6', beak: '#e8dcc0', beakHi: '#fff6dc', beakDark: '#a89a80' };
const RESIN = { hi: '#fff0b0', base: '#ffb52e', shade: '#d98a1c', dark: '#a8620f' };
const OWL = { hi: '#c9a37a', base: '#a07a55', dark: '#6e5038', belly: '#e6d2b0', eye: '#ffe27a' };
const SKY = ['#bfe6ff', '#e8f6ff'];
const LEAF = { hi: '#8fd65a', base: '#4a9a3a', dark: '#2a6a30' };
export const HOLLOW_LOOK = { dark: HEART.deep, sky: SKY, light: '#fff3d0', resin: RESIN.base, resinHi: RESIN.hi, nut: NUT.hi, chips: [WOOD.lit, WOOD.hi, WOOD.base], dust: WOOD.hi, eyes: '#ffe98a', thread: '#d9c9a8', fade: '#fff6dc' };

// The grain: streaks that run up the trunk, of uneven length, over x0 .. x1 of a tile h high; they wrap over the
// tile's ends, so that one tile goes over into the next.
function grain(p, x0, x1, h, n, colors, rng) {
  for (let i = 0; i < n; i++) {
    const x = rng.int(x0, x1 - 1), y0 = rng.int(0, h - 1), len = rng.int(4, 15), c = rng.pick(colors);
    for (let k = 0; k < len; k++) if (k < 2 || rng.next() > 0.14) p(x, (y0 + k) % h, 1, 1, c);
  }
}

function drawWall(t, v) {
  const { p, ellipse } = t, seed = [3, 11, 29, 47][v], rng = new RNG(seed);
  p(0, 0, 48, 32, WOOD.base);
  grain(p, 7, 43, 32, 34, [WOOD.shade, WOOD.shade, WOOD.hi, WOOD.dark], rng);
  for (let y = 0; y < 32; y++) {
    // the bark, at the picture's edge
    const w = 4 + ((y * 5 + seed) % 3);
    p(0, y, w, 1, C.barkDeep); p(w, y, 1, 1, C.barkDark);
    if ((y * 7 + seed) % 6 === 0) p(1, y, 2, 1, C.barkMid);
    // the lip toward the hollow: lit, notched where the wood has broken out
    const e = (y * 3 + seed) % 7 === 0 ? 2 : (y + seed) % 5 === 0 ? 1 : 0;
    p(43 + e, y, 5 - e, 1, WOOD.hi); p(46, y, 2, 1, WOOD.lit);
    if (e) p(43, y, e, 1, WOOD.shade);
    if ((y * 11 + seed) % 9 === 0) p(47, y, 1, 1, WOOD.base);
  }
  if (v === 1) {
    // a knothole right through: the day in it, a leaf
    ellipse(22, 15, 9, 7, WOOD.dark); ellipse(22, 15, 8, 6, WOOD.deep); ellipse(22, 15, 6, 4, SKY[0]);
    p(18, 12, 6, 1, SKY[1]); p(17, 13, 3, 1, SKY[1]);
    p(24, 16, 4, 2, LEAF.base); p(25, 15, 2, 1, LEAF.hi); p(27, 18, 2, 1, LEAF.dark);
    p(15, 21, 12, 1, WOOD.hi); p(29, 18, 2, 3, WOOD.hi);
  }
  if (v === 2) {
    // bracket fungi, one over the other
    for (const [x, y, w] of [[12, 8, 9], [20, 15, 11], [10, 23, 8]]) {
      p(x, y, w, 3, FUNGI.base); p(x + 1, y - 1, w - 2, 1, FUNGI.base); p(x + 1, y - 1, w - 4, 1, FUNGI.hi); p(x, y, 3, 1, FUNGI.hi);
      p(x + 1, y + 3, w - 2, 1, FUNGI.under); p(x + w - 3, y + 1, 3, 2, FUNGI.shade); p(x + 2, y + 4, w - 5, 1, WOOD.dark);
    }
  }
  if (v === 3) {
    // a knot, and moss on the bark
    ellipse(20, 19, 6, 5, WOOD.shade); ellipse(20, 19, 4, 3, WOOD.dark); ellipse(20, 19, 2, 1, WOOD.deep); p(16, 15, 6, 1, WOOD.hi);
    for (const [x, y, w] of [[3, 4, 5], [2, 5, 7], [3, 6, 4], [4, 24, 4], [3, 25, 6]]) p(x, y, w, 1, C.moss);
    p(4, 4, 2, 1, C.grassLight); p(5, 24, 2, 1, C.grassLight);
  }
}

function drawBack(t, v) {
  const { p, line, ellipse } = t, seed = [5, 23, 41][v], rng = new RNG(seed);
  p(0, 0, 96, 32, HEART.base);
  grain(p, 0, 96, 32, 110, [HEART.shade, HEART.shade, HEART.dark, HEART.dark, HEART.hi], rng);
  if (v === 1) {
    ellipse(24, 10, 5, 4, HEART.dark); ellipse(24, 10, 3, 2, HEART.deep); p(21, 6, 5, 1, HEART.hi);
    ellipse(70, 24, 4, 3, HEART.dark); p(68, 21, 4, 1, HEART.hi);
    line(50, 0, 52, 8, HEART.deep); line(52, 8, 51, 15, HEART.deep);
  }
  if (v === 2) {
    // somebody's claws, long ago
    for (const x of [34, 38, 42]) line(x, 6, x + 4, 20, HEART.hi);
    p(60, 12, 9, 6, HEART.shade); p(62, 11, 5, 1, HEART.shade); p(61, 18, 6, 1, HEART.shade);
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

// The back's upper edge, splintered: wood below, nothing above (the painter has the day there).
function drawRim(t) {
  const { p } = t, rng = new RNG(13);
  for (let x = 0; x < 96; x += 2) {
    const top = 2 + Math.round(6 + 6 * Math.sin(x * 0.21) + 4 * Math.sin(x * 0.67 + 1)) + rng.int(0, 2);
    p(x, top, 2, 20 - top, HEART.base); p(x, top, 2, 2, HEART.hi); p(x, top, 1, 1, WOOD.shade);
    if (rng.chance(0.3)) p(x, top + 3, 1, rng.int(3, 8), HEART.dark);
  }
}
function drawLip(t) {
  const { p } = t, rng = new RNG(17);
  for (let x = 0; x < 48; x += 2) {
    const top = 1 + Math.round(5 + 5 * Math.sin(x * 0.3 + 2) + 3 * Math.sin(x * 0.9)) + rng.int(0, 2);
    p(x, top, 2, 18 - top, x < 6 ? C.barkDeep : WOOD.base); p(x, top, 2, 2, x < 6 ? C.barkMid : WOOD.lit);
    if (x >= 6 && rng.chance(0.4)) p(x + 1, top + 3, 1, rng.int(3, 7), WOOD.shade);
  }
  p(46, 6, 2, 12, WOOD.lit);
}
function drawSpray(t) {
  const { p } = t;
  p(9, 0, 1, 5, C.barkMid); p(8, 4, 1, 3, C.barkMid);
  for (const [x, y, w] of [[5, 3, 5], [3, 4, 6], [10, 4, 6], [1, 6, 5], [8, 7, 6], [13, 7, 4], [4, 9, 5], [10, 10, 4], [6, 12, 3]]) { p(x, y, w, 2, LEAF.base); p(x, y, w - 2, 1, LEAF.hi); p(x + w - 2, y + 1, 2, 1, LEAF.dark); }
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
  const atWall = { ax: 0, ay: 0.5 }, mid = { ax: 0.5, ay: 0.5 };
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
    back: [0, 1, 2].map((v) => makeSprite(96, 32, (t) => drawBack(t, v))),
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
