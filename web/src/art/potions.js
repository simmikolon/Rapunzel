import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';
import { RNG } from '../util.js';
import { STONEWORK as K, SHADE, recede } from './interior.js';

// The potion room, one of the witch's own rooms above the belfry
// (rooms.js): a cauldron on a green fire, the still with its copper worm,
// shelves of bottles (one jar looks back), her crystal ball; a stuffed
// crocodile, a slate with a magic circle and what she dries on a rod; a
// crooked fence for a railing, copper pipes across the wall, bottles on the
// window sills. What rides on the chain is a hoop of glowing flasks; the
// room's spring is a small cauldron whose brew has risen into one great
// bubble.
//
// The room's light is the brew's green, with violet and blue in the glass
// beside it; no flame in here is orange but the still's little burner, and
// nothing is red. What stands at the back wall steps back into it
// (interior.js recede), what he stands on stays bright.

const BREW = { hi: '#eaffc8', lit: '#b6f08a', base: '#7fd65a', shade: '#3f9a3a', dark: '#256a34' };
const VIOLET = { hi: '#e3d6ff', base: '#b9a0ff', dark: '#7c569c' };
const BLUE = { hi: '#bfe6ff', base: '#5f9fe0', dark: C.tunic };
const AMBER = { hi: C.sun1, base: C.sun2, dark: C.sun3 };
const LIQUIDS = [BREW, VIOLET, BLUE, AMBER];
const GLASS = { hi: '#e6f4ff', base: '#a9c2d4', shade: '#7896ae' };
const POT = { hi: '#8c8ca0', lit: '#5c5c70', base: '#3a3a48', dark: '#24242e' };      // the cauldrons' iron: it has to show on the wall
const COPPER = { hi: '#ffc892', base: '#d98a4c', shade: '#a85f33', dark: '#6e3c24' };
const VERDIGRIS = { hi: '#9fe0c8', base: '#5fb39a', dark: '#3d7f6e' };                 // what years of steam do to copper
const PAPER = { hi: C.white, base: K.candle, shade: '#d8c9a0', ink: '#8a7a5a' };
const BACK = '#221e30';
export const POTIONS_LOOK = { brewLight: BREW.lit, orbLight: '#9fd0ff', circleLight: VIOLET.base };

// A bottle standing on row `base`, its left side at x: `shape` 0 a round
// flask with a neck, 1 a tall bottle, 2 a squat jar with a lid.
function bottle(t, x, base, shape, L, cork = true) {
  const { p, disc } = t;
  if (shape === 0) {
    disc(x + 2, base - 3, 2, GLASS.base); p(x + 1, base - 3, 4, 3, L.base); p(x + 1, base - 3, 1, 2, L.hi); p(x + 4, base - 2, 1, 2, L.dark); p(x, base - 1, 1, 1, GLASS.base);
    p(x + 2, base - 7, 1, 2, GLASS.base); p(x + 1, base - 5, 1, 1, GLASS.hi); if (cork) p(x + 2, base - 8, 1, 1, C.plank);
    return 5;
  }
  if (shape === 1) {
    p(x, base - 6, 3, 6, GLASS.base); p(x, base - 4, 3, 4, L.base); p(x, base - 4, 1, 4, L.hi); p(x + 2, base - 3, 1, 3, L.dark); p(x, base - 6, 1, 2, GLASS.hi);
    p(x + 1, base - 8, 1, 2, GLASS.base); if (cork) p(x + 1, base - 9, 1, 1, C.plank);
    return 3;
  }
  p(x, base - 5, 5, 5, GLASS.base); p(x + 1, base - 3, 3, 3, L.base); p(x + 1, base - 3, 1, 3, L.hi); p(x, base - 5, 1, 5, GLASS.hi); p(x + 4, base - 4, 1, 4, GLASS.shade);
  p(x, base - 6, 5, 1, C.plank); p(x + 1, base - 7, 3, 1, C.plankDark);
  return 5;
}

// --- on the walkway ------------------------------------------------------------
// The cauldron, 38 x 46 art px, from its top middle: a great iron pot on
// three legs over a green fire, the brew up to its rim, a ladle in it, a
// run of it down the side. The painter adds the glow and the bubbles.
function drawCauldron(t) {
  const { p, line } = t;
  // the fire under it: witch's fire, green
  for (const [x, h] of [[11, 4], [14, 7], [17, 5], [20, 8], [23, 6], [26, 4]]) { p(x, 44 - h, 3, h, BREW.shade); p(x + 1, 44 - h + 1, 1, h - 1, BREW.base); }
  for (const [x, h] of [[15, 3], [20, 4], [24, 2]]) p(x, 44 - h, 1, h, BREW.hi);
  p(9, 44, 21, 2, C.barkDeep); p(10, 43, 6, 1, C.barkMid); p(21, 43, 7, 1, C.barkDark);
  // the legs
  for (const x of [5, 30]) { p(x, 32, 3, 13, POT.base); p(x, 32, 1, 13, POT.lit); p(x - 1, 44, 5, 2, POT.dark); }
  // the pot: a rim, a belly
  const rows = [[5, 32], [4, 33], [3, 34], [3, 34], [2, 35], [2, 35], [2, 35], [2, 35], [2, 35], [3, 34], [3, 34], [4, 33], [5, 32], [6, 31], [8, 29], [10, 27], [13, 24]];
  rows.forEach(([x0, x1], i) => {
    const y = 18 + i;
    p(x0, y, x1 - x0 + 1, 1, POT.base); p(x0, y, 3, 1, POT.lit); p(x0 + 3, y, 3, 1, i < 9 ? POT.lit : POT.base); p(x1 - 4, y, 5, 1, POT.dark);
  });
  p(6, 20, 2, 7, POT.hi); p(8, 19, 3, 1, POT.hi);
  p(3, 15, 32, 3, POT.base); p(3, 15, 32, 1, POT.hi); p(3, 17, 32, 1, POT.dark); p(2, 16, 1, 2, POT.lit); p(35, 16, 1, 2, POT.dark);
  for (const x of [1, 34]) { p(x, 21, 3, 1, POT.lit); p(x, 22, 1, 4, POT.lit); p(x + 2, 22, 1, 4, POT.dark); p(x, 26, 3, 1, POT.dark); }      // ring handles
  // the brew, domed over the rim, two bubbles on it
  p(5, 13, 28, 2, BREW.base); p(7, 12, 24, 1, BREW.base); p(7, 12, 12, 1, BREW.lit); p(5, 14, 28, 1, BREW.shade);
  p(10, 10, 5, 2, BREW.lit); p(11, 9, 3, 1, BREW.hi); p(11, 10, 1, 1, C.white); p(22, 11, 3, 1, BREW.lit); p(23, 10, 1, 1, BREW.hi);
  // a run of it down the side
  p(26, 15, 2, 8, BREW.base); p(26, 15, 1, 7, BREW.lit); p(26, 23, 2, 2, BREW.shade); p(27, 26, 1, 1, BREW.base);
  // the ladle
  line(29, 12, 34, 2, C.plank, 1); p(34, 1, 2, 2, C.plankHi);
}
// A bubble of the brew, 7 x 7 and 5 x 5 art px, the anchor its middle.
function drawBubble(t, big) {
  const { p, ring } = t;
  const r = big ? 3 : 2;
  ring(r, r, r, BREW.lit); p(r - 1, 1, 1, 1, C.white); if (big) p(1, 2, 1, 2, BREW.hi);
}
// The still, 40 x 46 art px, from its top middle: on a bench a retort over
// a burner, its copper worm coiling down into a bottle, a rack of tubes, a
// mortar, a book left open.
function drawStill(t) {
  const { p, line, disc, ring } = t;
  p(0, 28, 40, 3, C.plank); p(0, 28, 40, 1, C.plankHi); p(0, 30, 40, 1, C.plankDark);
  for (const x of [2, 35]) { p(x, 31, 3, 15, C.plankDark); p(x, 31, 1, 15, C.plank); }
  p(5, 38, 30, 2, C.plank); p(5, 38, 30, 1, C.plankHi);
  // the burner and the retort over it
  p(5, 25, 5, 3, POT.base); p(5, 25, 5, 1, POT.hi); p(7, 22, 1, 3, C.flame2); p(7, 23, 1, 1, C.flame1); p(6, 23, 1, 2, C.flame3);
  p(3, 20, 9, 1, POT.lit); p(3, 21, 1, 7, POT.base); p(11, 21, 1, 7, POT.dark);                          // a stand
  disc(7, 14, 5, GLASS.base); disc(7, 15, 4, VIOLET.base); p(4, 13, 2, 4, VIOLET.hi); p(9, 16, 2, 3, VIOLET.dark); p(4, 10, 3, 1, GLASS.hi); p(3, 12, 1, 3, GLASS.hi);
  p(7, 5, 2, 5, GLASS.base); p(7, 5, 1, 4, GLASS.hi); line(9, 5, 16, 8, GLASS.base); p(8, 4, 2, 1, GLASS.shade);
  // the worm: copper, coiling down
  for (let i = 0; i < 4; i++) { const y = 8 + i * 4; p(18, y + 2, 5, 1, COPPER.dark); p(16, y, 9, 2, COPPER.base); p(16, y, 9, 1, COPPER.hi); p(25, y + 1, 1, 2, COPPER.shade); p(15, y + 1, 1, 3, COPPER.shade); }
  p(20, 24, 2, 2, COPPER.base); p(21, 26, 1, 1, COPPER.dark);
  // the bottle it drips into
  p(19, 23, 5, 5, GLASS.base); p(19, 23, 1, 5, GLASS.hi); p(20, 26, 3, 2, BLUE.base); p(20, 26, 1, 2, BLUE.hi); p(23, 24, 1, 4, GLASS.shade);
  // tubes in a rack
  p(27, 18, 10, 2, C.plank); p(27, 18, 10, 1, C.plankHi); p(27, 26, 10, 2, C.plankDark); p(27, 20, 1, 6, C.plankDark); p(36, 20, 1, 6, C.plankDark);
  [[29, BREW], [32, AMBER], [34, VIOLET]].forEach(([x, L], i) => { p(x, 15, 2, 12, GLASS.base); p(x, 15, 1, 12, GLASS.hi); p(x, 21 - i, 2, 6 + i, L.base); p(x, 21 - i, 1, 6 + i, L.hi); });
  // under the bench: the mortar, a book
  p(7, 33, 7, 5, K.frame); p(7, 33, 7, 1, K.frameHi); p(12, 34, 2, 4, K.frameDark); p(8, 37, 5, 1, K.frameDark); line(11, 32, 15, 27, C.plank);
  p(20, 35, 12, 3, PAPER.base); p(20, 35, 6, 1, PAPER.hi); p(26, 35, 1, 3, PAPER.shade); p(19, 37, 14, 1, VIOLET.dark); p(21, 36, 4, 1, PAPER.ink); p(28, 36, 3, 1, PAPER.ink);
  ring(36, 35, 2, POT.lit);
}
// The shelves, 34 x 58 art px, from its top middle: four boards of bottles
// and jars. In the big jar an eye floats (its white; the painter puts the
// pupil in, turned toward the prince: EYE says where); in another a newt.
export const EYE = { x: 23, y: 23 };            // the eye's middle column and its row, art px from the sprite's top left
function drawShelves(t) {
  const { p, disc } = t;
  const r = new RNG(5520);
  p(0, 2, 34, 56, C.plankDark); p(0, 2, 1, 56, C.plank); p(2, 4, 30, 52, BACK);
  p(0, 0, 34, 3, C.plank); p(0, 0, 34, 1, C.plankHi);
  for (let s = 0; s < 4; s++) {
    const base = 15 + s * 13;
    let x = 3;
    while (x < 29) {
      if (s === 1 && x >= 15) {
        // the eye's jar
        p(19, base - 10, 9, 10, GLASS.base); p(20, base - 8, 7, 8, BREW.shade); p(19, base - 10, 1, 10, GLASS.hi); p(27, base - 9, 1, 9, GLASS.shade); p(19, base - 11, 9, 1, C.plank); p(20, base - 12, 7, 1, C.plankDark);
        disc(EYE.x, EYE.y, 2, C.eyeWhite); p(EYE.x - 1, EYE.y + 3, 1, 2, C.cheek); p(EYE.x, EYE.y + 4, 1, 1, C.cheek);
        x = 29; continue;
      }
      if (s === 2 && x >= 8 && x < 14) {
        // the newt's jar
        p(x, base - 9, 8, 9, GLASS.base); p(x + 1, base - 7, 6, 7, BLUE.base); p(x, base - 9, 1, 9, GLASS.hi); p(x + 7, base - 8, 1, 8, GLASS.shade); p(x, base - 10, 8, 1, C.plank);
        p(x + 2, base - 5, 4, 2, C.moss); p(x + 5, base - 6, 2, 2, C.moss); p(x + 6, base - 6, 1, 1, C.black); p(x + 1, base - 3, 2, 1, C.moss); p(x + 2, base - 3, 1, 2, C.grassDark); p(x + 4, base - 3, 1, 2, C.grassDark);
        x += 10; continue;
      }
      x += bottle(t, x, base, r.int(0, 2), r.pick(LIQUIDS)) + r.int(1, 2);
    }
    p(1, base, 32, 2, C.plank); p(1, base, 32, 1, C.plankHi);
  }
  p(0, 56, 34, 2, C.plankDark); p(32, 3, 2, 54, C.plankDark);
}
// Her crystal ball, 24 x 40 art px, from its top middle: on a round table
// under a cloth with stars on it. The painter makes it glow.
function drawOrb(t) {
  const { p, disc } = t;
  // the table's foot and its cloth
  p(10, 30, 4, 8, C.plankDark); p(10, 30, 1, 8, C.plank); p(6, 38, 12, 2, C.plankDark); p(6, 38, 12, 1, C.plank);
  p(1, 16, 22, 3, VIOLET.dark); p(1, 16, 22, 1, VIOLET.base);
  for (let y = 19; y < 31; y++) { const w = 22 - Math.floor((y - 19) / 4) * 2; p(12 - w / 2, y, w, 1, y % 4 === 3 ? C.witchDressHi : VIOLET.dark); p(12 - w / 2, y, 2, 1, VIOLET.base); }
  for (const [x, y] of [[5, 21], [14, 20], [18, 24], [8, 26], [13, 28]]) p(x, y, 1, 1, C.gold);
  for (let x = 2; x < 22; x += 2) p(x, 31, 1, 2, C.goldDark);
  // the stand's claws and the ball
  p(8, 13, 8, 3, C.goldDark); p(8, 13, 8, 1, C.gold); p(7, 14, 1, 2, C.goldDark); p(16, 14, 1, 2, C.goldDark);
  disc(12, 7, 6, '#9fd0ff'); disc(13, 8, 4, '#7ab4ee'); disc(11, 6, 3, '#bfe6ff'); p(8, 4, 3, 2, C.white); p(9, 3, 2, 1, C.white); p(15, 10, 2, 2, '#5f9fe0');
}

// --- high on the wall ------------------------------------------------------------
// The stuffed crocodile, 42 x 18 art px, from the middle of its two cords
// (it sways): every such room has one.
function drawCroc(t) {
  const { p } = t;
  const G = { hi: '#a9c26a', base: '#7a9a45', shade: '#55702f', dark: '#3a4f24', belly: '#d8cf9a' };
  for (const x of [11, 30]) p(x, 0, 1, 7, C.ropeDark);
  // the tail, the body, the long head
  p(31, 8, 6, 3, G.base); p(36, 7, 4, 2, G.base); p(39, 6, 3, 1, G.shade); p(31, 8, 6, 1, G.hi);
  p(8, 7, 24, 5, G.base); p(8, 7, 24, 1, G.hi); p(9, 11, 22, 2, G.belly); p(9, 12, 22, 1, G.shade);
  p(0, 8, 9, 3, G.base); p(0, 8, 9, 1, G.hi); p(0, 11, 8, 1, G.belly); p(6, 6, 3, 2, G.base); p(7, 6, 1, 1, C.eyeWhite); p(8, 6, 1, 1, C.black); p(0, 7, 2, 1, G.shade);
  for (let x = 1; x < 8; x += 2) p(x, 10, 1, 1, C.white);                                   // teeth, a grin of them
  for (let x = 10; x < 36; x += 3) p(x, 6, 2, 1, G.shade);                                  // the ridge of its back
  for (const x of [11, 26]) { p(x, 12, 2, 4, G.shade); p(x - 1, 16, 4, 1, G.dark); }       // its legs, hanging
  for (let x = 12; x < 30; x += 4) p(x, 9, 2, 1, G.shade);
}
// A slate with a magic circle chalked on it, 30 x 36 art px, from its top
// middle. The painter makes the circle glow now and then.
export const CIRCLE = { x: 15, y: 16 };
function drawSlate(t) {
  const { p, ring, line } = t;
  p(14, 0, 2, 2, K.iron);
  p(0, 2, 30, 32, C.plank); p(0, 2, 30, 1, C.plankHi); p(0, 2, 1, 32, C.plankHi); p(29, 3, 1, 31, C.plankDark); p(1, 33, 29, 1, C.plankDark);
  p(2, 4, 26, 28, '#2a3340'); p(2, 4, 26, 1, '#3a4656');
  ring(CIRCLE.x, CIRCLE.y, 9, VIOLET.hi); ring(CIRCLE.x, CIRCLE.y, 6, VIOLET.base);
  for (const [a, b] of [[0, 2], [2, 4], [4, 1], [1, 3], [3, 0]]) {                          // a five-pointed star in it
    const q = (i) => [CIRCLE.x + Math.sin(i * 2 * Math.PI / 5) * 6, CIRCLE.y - Math.cos(i * 2 * Math.PI / 5) * 6];
    line(...q(a), ...q(b), PAPER.base);
  }
  for (const [x, y, w] of [[4, 28, 5], [11, 28, 3], [16, 28, 7], [5, 30, 8], [16, 30, 4]]) p(x, y, w, 1, PAPER.shade);
  p(24, 6, 2, 3, PAPER.base); p(23, 9, 4, 3, PAPER.base); p(24, 10, 2, 1, BREW.base);       // a flask, noted in the corner
  p(3, 34, 8, 2, C.plank); p(4, 33, 3, 1, PAPER.hi);                                         // the chalk on its ledge
}
// What she dries on a rod, 32 x 30 art px, from its top middle: a mandrake
// (it has a face), mushrooms on a thread, the bones of a fish, a bunch of
// feathers.
function drawDried(t) {
  const { p } = t;
  p(0, 0, 32, 2, C.plank); p(0, 0, 32, 1, C.plankHi); for (const x of [4, 12, 20, 28]) p(x, 2, 1, 2, C.ropeDark);
  // the mandrake: leaves up, a root with arms and legs
  p(2, 4, 5, 3, C.leaf); p(2, 4, 2, 1, C.grassLight); p(5, 5, 2, 1, C.grassDark);
  p(2, 7, 5, 8, C.dryLight); p(2, 7, 1, 8, PAPER.base); p(6, 8, 1, 7, C.dry); p(0, 9, 2, 1, C.dryLight); p(7, 10, 2, 1, C.dry); p(2, 15, 2, 5, C.dryLight); p(5, 15, 2, 4, C.dry); p(3, 20, 1, 2, C.dry);
  p(3, 9, 1, 1, C.black); p(5, 9, 1, 1, C.black); p(3, 11, 3, 1, C.dryDark);
  // mushrooms
  for (let i = 0; i < 5; i++) { const y = 4 + i * 4; p(12, y, 1, 4, C.rope); p(10 + (i % 2), y + 1, 4, 2, i % 2 ? C.fur : C.furHi); p(11 + (i % 2), y + 3, 2, 1, C.belly); }
  // the fish
  p(20, 4, 1, 16, PAPER.base); for (let y = 6; y < 17; y += 2) { const w = y < 10 ? 2 : y < 14 ? 3 : 2; p(20 - w, y, w * 2 + 1, 1, PAPER.hi); }
  p(18, 17, 5, 3, PAPER.base); p(19, 20, 3, 1, PAPER.shade); p(19, 18, 1, 1, C.black); p(19, 3, 3, 1, PAPER.shade); p(18, 2, 1, 1, PAPER.shade); p(22, 2, 1, 1, PAPER.shade);
  // feathers
  for (const [x, len, c] of [[26, 14, BLUE.base], [28, 17, VIOLET.base], [30, 12, PAPER.base]]) { p(x, 4, 1, len, c); p(x - 1, 6, 1, len - 5, c); p(x, 4, 1, 3, C.rope); }
}

// --- small things -----------------------------------------------------------------
// A round flask on an iron ring, 9 x 14 art px, from its top middle: full
// of the brew and glowing (0), or of something violet (1).
function drawFlask(t, look) {
  const { p, disc } = t;
  const L = look ? VIOLET : BREW;
  p(4, 0, 1, 4, GLASS.base); p(4, 0, 1, 1, C.plank); p(3, 3, 3, 1, GLASS.hi);
  disc(4, 8, 4, GLASS.base); disc(4, 9, 3, L.base); p(2, 7, 2, 3, L.hi); p(6, 9, 2, 3, L.dark || L.shade); p(1, 6, 1, 3, GLASS.hi);
  p(0, 12, 9, 1, POT.lit); p(0, 13, 1, 1, POT.base); p(8, 13, 1, 1, POT.base);
}
// An hourglass on a bracket, 8 x 13 art px, from its top middle.
function drawHourglass(t) {
  const { p } = t;
  p(0, 0, 8, 2, C.goldDark); p(0, 0, 8, 1, C.gold); p(0, 9, 8, 2, C.goldDark); p(0, 9, 8, 1, C.gold);
  p(1, 2, 6, 2, GLASS.base); p(2, 4, 4, 1, GLASS.base); p(3, 5, 2, 1, GLASS.base); p(2, 6, 4, 1, GLASS.base); p(1, 7, 6, 2, GLASS.base); p(1, 2, 1, 2, GLASS.hi);
  p(2, 3, 4, 1, AMBER.base); p(3, 4, 2, 1, AMBER.base); p(3, 5, 1, 2, AMBER.dark); p(2, 8, 4, 1, AMBER.base); p(3, 7, 2, 1, AMBER.base);
  p(1, 11, 6, 1, C.plank); p(3, 12, 2, 1, C.plankDark);
}

// --- at the windows ----------------------------------------------------------------
// Bottles on a window sill, 30 x 12 art px, the anchor their bottom
// middle: coloured glass with the light behind it.
function drawSillBottles(t) {
  let x = 1;
  [[1, BREW], [0, VIOLET], [2, AMBER], [1, BLUE], [0, BREW], [2, VIOLET], [1, AMBER]].forEach(([shape, L], i) => { x += bottle(t, x, 12, shape, L, i % 2 === 0) + (i === 2 || i === 4 ? 2 : 1); });
}

// --- the walkway, and the pipes above it ----------------------------------------------
// The potion room's walkway, 142 x 30 art px, the anchor the middle of its
// floor line (row 14) as the other floors' are: old boards on beam ends, and
// for a railing a crooked fence of pointed pales, no two alike; small
// bottles hang on strings from its edge. In shade, and no lit top to it.
function drawWalkway(t) {
  const { p } = t;
  const r = new RNG(5530);
  for (let x = 6; x < 142; x += 21) { p(x, 17, 4, 4, SHADE.dark); p(x, 17, 4, 1, SHADE.base); p(x + 1, 21, 2, 6, SHADE.deep); }
  p(0, 14, 142, 3, SHADE.base); p(0, 14, 142, 1, SHADE.hi); p(0, 16, 142, 1, SHADE.deep);
  for (let x = 5; x < 142; x += r.int(7, 12)) p(x, 15, 1, 2, SHADE.dark);
  p(0, 9, 142, 1, SHADE.dark); p(0, 5, 142, 1, SHADE.dark);                                       // two rails behind the pales
  for (let x = 1; x < 140; x += 5) {
    const top = r.int(0, 4), lean = r.int(-1, 1), wide = r.chance(0.3) ? 3 : 2;
    for (let y = top + 1; y < 14; y++) { const xx = x + (y < 6 ? lean : 0); p(xx, y, wide, 1, SHADE.base); p(xx, y, 1, 1, SHADE.hi); }
    p(x + lean + (wide === 3 ? 1 : 0), top, 1, 1, SHADE.hi);
    if (r.chance(0.12)) p(x, 8, wide, 1, SHADE.deep);
  }
  for (const [x, L] of [[17, BREW], [49, VIOLET], [83, BLUE], [118, BREW]]) { p(x + 1, 17, 1, 4, C.ropeDark); p(x, 21, 3, 4, L.base); p(x, 21, 1, 3, L.hi); p(x + 1, 20, 1, 1, GLASS.base); }
}
// The pipes across the wall of every storey (rooms.js `band`), 142 x 16
// art px, from its top middle: a copper main with its flanges, a thinner
// pipe that dips under it and comes back, a valve wheel, a gauge, a spout.
function drawPipes(t) {
  const { p, ring, disc } = t;
  p(0, 2, 142, 4, COPPER.base); p(0, 2, 142, 1, COPPER.hi); p(0, 5, 142, 1, COPPER.dark); p(0, 4, 142, 1, COPPER.shade);
  for (let x = 9; x < 142; x += 27) { p(x, 1, 3, 6, COPPER.shade); p(x, 1, 1, 6, COPPER.hi); p(x + 2, 1, 1, 6, COPPER.dark); }
  // the thin pipe: along, down, along, up
  const thin = (x, y, w, h) => { p(x, y, w, h, COPPER.shade); if (w > h) p(x, y, w, 1, COPPER.base); else p(x, y, 1, h, COPPER.base); };
  thin(0, 9, 30, 2); thin(29, 9, 2, 6); thin(29, 13, 24, 2); thin(52, 9, 2, 6); thin(52, 9, 46, 2); thin(97, 6, 2, 5); thin(112, 6, 2, 7); thin(112, 12, 30, 2);
  // a valve wheel, a gauge
  ring(70, 9, 3, POT.hi); p(70, 6, 1, 7, POT.lit); p(67, 9, 7, 1, POT.lit); p(70, 9, 1, 1, POT.hi);
  disc(124, 4, 3, PAPER.base); ring(124, 4, 3, COPPER.dark); p(124, 2, 1, 3, POT.base); p(125, 4, 1, 1, POT.base);
  // a spout, and what has run from it
  p(40, 15, 2, 1, COPPER.dark); p(88, 11, 2, 2, COPPER.shade); p(88, 13, 1, 2, BREW.base); p(14, 6, 1, 3, BREW.shade);
  // old copper: verdigris round the flanges and run down under them, tarnish along the main, a dent or two
  const r = new RNG(5560);
  for (let x = 9; x < 142; x += 27) { p(x + r.int(0, 2), 6, r.int(1, 3), 1, VERDIGRIS.base); p(x + r.int(0, 2), 1, 1, 1, VERDIGRIS.hi); if (r.chance(0.6)) p(x + 1, 7, 1, r.int(1, 3), VERDIGRIS.dark); }
  for (let x = r.int(0, 6); x < 140; x += r.int(6, 14)) p(x, r.int(3, 4), r.int(2, 6), 1, r.chance(0.5) ? COPPER.shade : VERDIGRIS.dark);
  for (let i = 6; i > 0; i--) { const x = r.int(0, 139); p(x, r.chance(0.5) ? 3 : 10, 1, 1, r.chance(0.5) ? VERDIGRIS.base : COPPER.dark); }
}

// --- on the chain ----------------------------------------------------------------------
// The flask hoop, 30 x 26 art px (the chandelier's slot: its top is row 9,
// the anchor the middle of that row): an iron hoop on three chains with
// three round flasks stood in it, the brew in them alight; charms on
// strings under it. Frames 0 and 1: the brew stirs; 2: dark.
function drawFlaskHoop(t, frame) {
  const { p, line, disc } = t;
  line(15, 1, 3, 8, K.chainDark); line(15, 1, 27, 8, K.chainDark); p(14, 1, 2, 8, K.chain); p(14, 0, 2, 2, K.chainHi);
  // what hangs under it: a key, a bunch of herbs, a small bottle, a star
  p(5, 12, 1, 4, C.ropeDark); p(4, 16, 3, 3, C.goldDark); p(5, 17, 1, 1, K.wallMortar); p(5, 19, 1, 4, C.goldDark); p(6, 21, 1, 1, C.goldDark);
  p(12, 12, 1, 2, C.ropeDark); p(11, 14, 3, 6, C.leaf); p(11, 14, 1, 5, C.moss); p(12, 20, 1, 2, C.grassDark);
  p(19, 12, 1, 3, C.ropeDark); p(18, 15, 3, 4, VIOLET.base); p(18, 15, 1, 3, VIOLET.hi); p(19, 14, 1, 1, GLASS.base);
  p(25, 12, 1, 5, C.ropeDark); p(24, 18, 3, 1, C.gold); p(25, 17, 1, 3, C.gold);
  p(1, 9, 28, 3, K.chain); p(0, 9, 30, 1, K.chainHi); p(1, 11, 28, 1, K.chainDark); p(2, 12, 26, 1, K.iron); for (const x of [8, 15, 21]) p(x, 10, 1, 1, K.chainHi);      // (pewter, as the chandeliers: what he lands on is bright)
  [3, 13, 23].forEach((x, i) => {
    const lit = frame !== 2, L = lit ? BREW : { hi: '#5f7388', base: '#4a5a70', shade: '#3a465a' };
    disc(x + 2, 6, 2, lit ? GLASS.hi : GLASS.shade); p(x + 1, 5, 3, 4, L.base); p(x + 1, 5, 1, 3, L.hi); p(x + 3, 7, 1, 2, L.shade); p(x + 2, 2, 1, 2, lit ? GLASS.base : GLASS.shade);
    if (lit) p(x + 1 + (frame + i) % 2 * 2, 5 + (frame + i) % 2, 1, 1, C.white);
  });
}
// The small cauldron, 26 x 26 art px (the bell's slot: he lands on row 1,
// the anchor the middle of that row): its brew has risen into one great
// bubble, and that is what he lands on. Frame 1: the bubble pressed flat,
// drops flying.
function drawSpringPot(t, frame) {
  const { p } = t;
  const rows = frame
    ? [[5, 20], [3, 22], [3, 22]]
    : [[9, 16], [7, 18], [6, 19], [5, 20], [4, 21], [4, 21], [3, 22], [3, 22]];
  const top = frame ? 6 : 1;
  rows.forEach(([x0, x1], i) => { const y = top + i, w = x1 - x0 + 1; p(x0, y, w, 1, BREW.base); p(x0, y, Math.round(w * 0.3), 1, BREW.lit); p(x1 - 2, y, 3, 1, BREW.shade); });
  if (frame) { for (const [x, y] of [[1, 3], [4, 1], [21, 2], [24, 4], [12, 3]]) p(x, y, 1, 2, BREW.lit); }
  else { p(10, 1, 4, 1, BREW.hi); p(7, 3, 3, 2, BREW.hi); p(8, 3, 1, 1, C.white); p(6, 5, 1, 2, BREW.hi); }
  // (the pot in a lighter iron than the room's great cauldron: it hangs before the wall and has to show on it)
  const I = { hi: K.chainHi, lit: K.chain, base: K.chainDark, dark: K.pilDeep };
  p(1, 9, 24, 2, I.lit); p(1, 9, 24, 1, I.hi); p(1, 10, 24, 1, I.base);
  const belly = [[2, 23], [1, 24], [1, 24], [1, 24], [1, 24], [2, 23], [3, 22], [4, 21], [6, 19], [8, 17]];
  belly.forEach(([x0, x1], i) => { const y = 11 + i; p(x0, y, x1 - x0 + 1, 1, I.base); p(x0, y, 6, 1, I.lit); p(x1 - 3, y, 4, 1, I.dark); });
  p(3, 12, 2, 5, I.hi); p(18, 11, 2, 5, BREW.base); p(18, 11, 1, 4, BREW.lit); p(19, 16, 1, 2, BREW.shade);
  for (const x of [5, 18]) { p(x, 21, 3, 3, I.base); p(x, 21, 1, 3, I.lit); }
  p(0, 12, 1, 4, I.lit); p(25, 12, 1, 4, I.dark);
}
// What hangs under a ledge in here (world.js; the anchor the slab's
// underside): a small bottle on a string, 5 x 13 art px.
function drawUnder(t) {
  const { p } = t;
  p(2, 0, 1, 6, C.ropeDark); p(2, 6, 1, 2, GLASS.base); p(1, 8, 3, 4, BREW.base); p(1, 8, 1, 3, BREW.hi); p(3, 9, 1, 3, BREW.shade); p(0, 9, 1, 2, GLASS.base); p(4, 9, 1, 2, GLASS.shade); p(1, 12, 3, 1, BREW.shade);
}

const RECEDE = { cauldron: 0.22, still: 0.36, shelves: 0.4, orb: 0.3, croc: 0.36, slate: 0.36, dried: 0.38, flask: 0.2, hourglass: 0.36, sillBottles: 0.16, walkway: 0.46, band: 0.44 };

export function buildPotions() {
  const top = { ax: 0.5, ay: 0 };
  const art = {
    cauldron: makeSprite(38, 46, drawCauldron, top),
    bubble: [true, false].map((big) => makeSprite(big ? 7 : 5, big ? 7 : 5, (t) => drawBubble(t, big), { ax: 0.5, ay: 0.5 })),
    still: makeSprite(40, 46, drawStill, top),
    shelves: makeSprite(34, 58, drawShelves, top),
    orb: makeSprite(24, 40, drawOrb, top),
    croc: makeSprite(42, 18, drawCroc, top),
    slate: makeSprite(30, 36, drawSlate, top),
    dried: makeSprite(32, 30, drawDried, top),
    flask: [0, 1].map((k) => makeSprite(9, 14, (t) => drawFlask(t, k), top)),
    hourglass: makeSprite(8, 13, drawHourglass, top),
    sillBottles: makeSprite(30, 12, drawSillBottles, { ax: 0.5, ay: 1 }),
    walkway: makeSprite(142, 30, drawWalkway, undefined, { axPx: 71 * 4, ayPx: 14 * 4 }),
    band: makeSprite(142, 16, drawPipes, top),
    lamp: [0, 1, 2].map((f) => makeSprite(30, 26, (t) => drawFlaskHoop(t, f), undefined, { axPx: 15 * 4, ayPx: 9 * 4 })),
    spring: [0, 1].map((f) => makeSprite(26, 26, (t) => drawSpringPot(t, f), undefined, { axPx: 13 * 4, ayPx: 1 * 4 })),
    under: makeSprite(5, 13, drawUnder, top),
  };
  for (const [key, k] of Object.entries(RECEDE)) for (const sp of [].concat(art[key])) recede(sp, k);
  return art;
}
