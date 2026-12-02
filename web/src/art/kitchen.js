import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';
import { RNG } from '../util.js';
import { STONEWORK as K, SHADE, recede } from './interior.js';

// The kitchen, one of the witch's own rooms above the belfry (rooms.js): a
// stone oven with a fire in it, a dresser of blue and white crockery, the
// stores, a table with the day's baking, copper on every hook, and curtains
// at the windows with a pie cooling on the sill. What rides on the chain is
// a pot rack with candles on it; the room's spring is a jelly on a plate.
//
// Copper is the room's metal and blue and white its crockery; nothing is
// red (red is what bites): the ham and the sausages are smoked brown, the
// jelly is woodruff green. What stands at the back wall steps back into it
// (interior.js recede), what he stands on stays bright.

const COPPER = { hi: '#ffc892', base: '#d98a4c', shade: '#a85f33', dark: '#6e3c24' };
const CROCK = { hi: C.white, base: K.candle, shade: '#d8c9a0', blue: C.tunic, blueHi: C.tunicHi };
const STONE = { hi: K.frameHi, base: K.frame, dark: K.frameDark, soot: '#221e30' };
const CRUST = { hi: C.furHi, base: C.fur, dark: C.furDark };
const JELLY = { hi: '#d2ffc8', lit: '#8cf08e', base: C.grassLight, shade: '#2fae4c', dark: C.grass };
const BACK = '#2a2233';
export const KITCHEN_LOOK = { fireLight: '#ffac5c', steam: '#f4f0ff' };

// A copper pan seen flat, hung by its handle from (x, y): the handle `len` long, the pan `r` in radius.
function pan(t, x, y, len, r) {
  const { p, disc } = t;
  p(x, y, 1, len, K.iron); p(x, y, 1, 1, K.ironHi);
  disc(x, y + len + r, r, COPPER.base); disc(x, y + len + r, r - 1, COPPER.shade); disc(x - 1, y + len + r - 1, Math.max(1, r - 2), COPPER.base);
  p(x - r + 1, y + len + 1, r, 1, COPPER.hi); p(x - r + 1, y + len + 2, 1, r - 1, COPPER.hi);
}
// A plate stood on edge, its middle at (x, y).
function plate(t, x, y, k) {
  const { p, disc } = t;
  disc(x, y, 3, CROCK.base); p(x - 2, y - 3, 3, 1, CROCK.hi); p(x - 3, y - 1, 1, 2, CROCK.hi); p(x + 3, y, 1, 2, CROCK.shade);
  if (k % 3 === 0) { p(x - 1, y - 1, 3, 3, CROCK.blue); p(x, y, 1, 1, CROCK.base); }
  else if (k % 3 === 1) { p(x - 2, y, 5, 1, CROCK.blueHi); p(x, y - 2, 1, 5, CROCK.blueHi); }
  else { p(x - 1, y - 2, 2, 1, CROCK.blue); p(x + 1, y + 1, 1, 1, CROCK.blue); p(x - 2, y + 1, 1, 1, CROCK.blue); }
}

// --- on the walkway ------------------------------------------------------------
// The oven, 38 x 52 art px, from its top middle: a stone body with an
// arched mouth (the painter puts the fire in it, `fire`), a mantel beam with
// the kettle and the salt on it, the chimney breast narrowing above.
function drawOven(t) {
  const { p, disc } = t;
  for (let y = 0; y < 22; y++) { const hw = 6 + Math.round(y * 0.32); p(19 - hw, y, hw * 2, 1, STONE.base); p(19 - hw, y, 2, 1, STONE.hi); p(19 + hw - 2, y, 2, 1, STONE.dark); }
  for (const y of [4, 10, 16]) { const hw = 4 + Math.round(y * 0.32); p(19 - hw, y, hw * 2, 1, STONE.dark); }
  p(16, 6, 1, 4, STONE.dark); p(22, 12, 1, 4, STONE.dark); p(13, 12, 1, 4, STONE.dark); p(18, 17, 1, 4, STONE.dark);
  p(1, 22, 36, 3, C.plank); p(1, 22, 36, 1, C.plankHi); p(1, 24, 36, 1, C.plankDark);
  p(2, 25, 34, 24, STONE.base); p(2, 25, 2, 24, STONE.hi); p(33, 25, 3, 24, STONE.dark);
  for (const y of [30, 37, 44]) p(4, y, 29, 1, STONE.dark);
  for (const [x, y] of [[8, 26], [28, 26], [6, 31], [31, 31], [7, 38], [30, 38], [5, 45], [32, 45]]) p(x, y, 1, 4, STONE.dark);
  disc(19, 37, 9, STONE.hi); p(10, 37, 19, 12, STONE.hi); disc(19, 38, 8, STONE.dark); p(11, 38, 17, 11, STONE.dark);
  disc(19, 39, 6, STONE.soot); p(13, 39, 13, 10, STONE.soot);
  p(14, 46, 11, 2, C.barkDeep); p(15, 45, 5, 1, C.barkMid); p(20, 45, 4, 1, C.barkDeep); p(16, 47, 7, 1, C.flame3); p(18, 46, 3, 1, C.flame2);
  p(0, 49, 38, 3, STONE.base); p(0, 49, 38, 1, STONE.hi); p(0, 51, 38, 1, STONE.dark);
  // the kettle, on the mantel
  p(1, 16, 7, 6, COPPER.base); p(1, 16, 2, 5, COPPER.hi); p(6, 17, 2, 5, COPPER.shade); p(2, 15, 5, 1, COPPER.hi); p(4, 14, 1, 1, COPPER.dark);
  p(8, 18, 1, 2, COPPER.base); p(9, 17, 1, 2, COPPER.base); p(2, 12, 5, 1, K.iron); p(1, 13, 1, 2, K.iron); p(7, 13, 1, 2, K.iron);
  // the salt box and a crock
  p(30, 17, 3, 5, CROCK.base); p(30, 17, 1, 5, CROCK.hi); p(30, 19, 3, 1, CROCK.blue);
  p(34, 15, 4, 7, CROCK.base); p(34, 15, 1, 7, CROCK.hi); p(34, 14, 4, 1, C.plank); p(35, 17, 2, 2, CROCK.blue);
}
// The fire in the oven's mouth, 12 x 9 art px, the anchor its bottom middle: two frames.
function drawFire(t, frame) {
  const { p } = t;
  const o = frame ? 1 : 0;
  p(2, 4, 8, 5, C.flame3); p(1 + o, 6, 2, 3, C.flame3); p(9 - o, 5, 2, 4, C.flame3);
  p(3 + o, 1, 2, 3, C.flame3); p(7 - o, 2, 2, 2, C.flame3); p(5, 0 + o, 1, 2, C.flame3);
  p(3, 5, 6, 4, C.flame2); p(4 + o, 3, 2, 2, C.flame2); p(7 - o, 4, 1, 1, C.flame2);
  p(5, 6, 2, 3, C.flame1); p(4 + o, 7, 1, 2, C.flame1);
}
// The dresser, 34 x 58 art px, from its top middle: plates stood in a
// rack, crocks and a jug, mugs on their hooks; a cupboard under it.
function drawDresser(t) {
  const { p } = t;
  p(1, 2, 32, 31, BACK); p(1, 2, 2, 31, C.plank); p(31, 2, 2, 31, C.plankDark);
  p(0, 0, 34, 2, C.plank); p(0, 0, 34, 1, C.plankHi); p(14, 0, 6, 1, C.gold);
  for (const y of [11, 21, 31]) { p(1, y, 32, 2, C.plank); p(1, y, 32, 1, C.plankHi); }
  [6, 13, 20, 27].forEach((x, i) => plate(t, x, 7, i));
  // crocks, a jug
  [[4, 6, 4], [11, 5, 3], [16, 7, 5]].forEach(([x, h, w], i) => { p(x, 21 - h, w, h, CROCK.base); p(x, 21 - h, 1, h, CROCK.hi); p(x + w - 1, 21 - h + 1, 1, h - 1, CROCK.shade); p(x, 21 - h + 2, w, 1, i === 1 ? COPPER.base : CROCK.blue); p(x, 20 - h, w, 1, C.plank); });
  p(23, 14, 5, 7, CROCK.base); p(23, 14, 1, 7, CROCK.hi); p(27, 15, 1, 6, CROCK.shade); p(24, 13, 3, 1, CROCK.base); p(22, 13, 1, 1, CROCK.base); p(28, 15, 1, 1, CROCK.shade); p(29, 16, 1, 3, CROCK.shade); p(28, 19, 1, 1, CROCK.shade); p(24, 17, 3, 2, CROCK.blue);
  // mugs hung by their ears, a stack of bowls
  [5, 10, 15].forEach((x, i) => { p(x + 1, 23, 1, 1, K.iron); p(x, 24, 3, 4, i === 1 ? CROCK.blueHi : CROCK.base); p(x, 24, 1, 4, CROCK.hi); p(x + 3, 25, 1, 2, CROCK.shade); });
  for (let i = 0; i < 3; i++) { p(21 + i, 28 - i * 2, 8 - i * 2 + i, 2, CROCK.base); p(21 + i, 28 - i * 2, 8 - i * 2 + i, 1, CROCK.hi); }
  p(21, 30, 8, 1, CROCK.blue);
  // the cupboard: a counter, two drawers, two doors
  p(0, 33, 34, 25, C.plank); p(0, 33, 34, 1, C.plankHi); p(0, 34, 34, 1, C.plankDark); p(32, 35, 2, 23, C.plankDark); p(0, 56, 34, 2, C.plankDark);
  for (const x of [3, 18]) {
    p(x, 36, 13, 5, C.plankDark); p(x + 1, 37, 11, 3, C.plank); p(x + 1, 37, 11, 1, C.plankHi); p(x + 6, 38, 1, 1, COPPER.hi);
    p(x, 43, 13, 12, C.plankDark); p(x + 1, 44, 11, 10, C.plank); p(x + 1, 44, 11, 1, C.plankHi); p(x + 3, 46, 7, 6, C.plankDark); p(x + 4, 47, 5, 4, C.plank);
    p(x === 3 ? x + 11 : x + 1, 48, 1, 2, COPPER.hi);
  }
}
// The stores, 36 x 36 art px, from its top middle: a barrel with a tap and
// a cheese on it, a sack of flour, a crate of roots and greens.
function drawStores(t) {
  const { p, disc } = t;
  p(1, 12, 15, 24, C.plank); p(1, 12, 2, 24, C.plankHi); p(13, 12, 3, 24, C.plankDark); for (const x of [5, 9]) p(x, 12, 1, 24, C.plankDark);
  p(0, 17, 17, 14, C.plank); p(0, 17, 1, 14, C.plankHi); p(15, 17, 2, 14, C.plankDark); for (const x of [5, 9]) p(x, 17, 1, 14, C.plankDark);
  for (const y of [14, 31]) { p(0, y, 17, 2, K.iron); p(0, y, 17, 1, K.ironHi); }
  p(7, 24, 3, 2, COPPER.base); p(8, 26, 1, 2, COPPER.shade); p(6, 23, 5, 1, COPPER.hi);                 // the tap
  p(3, 7, 11, 5, C.sun2); p(3, 7, 11, 1, C.sun1); p(12, 8, 2, 4, C.sun3); p(6, 9, 1, 1, C.sun3); p(9, 10, 2, 1, C.sun3); p(4, 10, 1, 1, C.sun3); p(8, 7, 3, 2, BACK); p(8, 9, 2, 1, C.sun3);     // a cheese, a wedge cut out
  // the sack: tied at the neck, a mark on it
  disc(23, 27, 6, CROCK.base); p(18, 27, 12, 9, CROCK.base); p(18, 24, 2, 12, CROCK.hi); p(27, 26, 3, 10, CROCK.shade); p(18, 35, 12, 1, CROCK.shade);
  p(21, 18, 5, 3, CROCK.base); p(20, 17, 2, 2, CROCK.hi); p(25, 17, 2, 2, CROCK.shade); p(21, 20, 5, 1, C.ropeDark);
  p(21, 27, 5, 1, CROCK.blue); p(23, 25, 1, 5, CROCK.blue);
  // the crate
  p(26, 28, 10, 8, C.plankDark); p(26, 28, 10, 1, C.plank); for (const y of [30, 33]) p(26, y, 10, 2, C.plank); p(26, 28, 1, 8, C.plankHi); p(35, 28, 1, 8, C.plankDark);
  disc(29, 25, 2, C.grassLight); p(28, 24, 2, 1, '#c8ffc0'); p(30, 26, 2, 2, C.grass);                 // a cabbage
  for (const x of [32, 34]) { p(x, 25, 1, 3, C.sun3); p(x, 22, 1, 3, C.grass); p(x + 1, 23, 1, 1, C.grassLight); }      // carrots, tops up
}
// The table, 36 x 32 art px, from its top middle: a loaf, a pie, the
// rolling pin and a bowl on a trestle table; a basket of pears under it.
// The mouse that crosses under it is drawn apart (`mouse`, two frames).
function drawTable(t) {
  const { p, line, disc } = t;
  p(0, 16, 36, 3, C.plank); p(0, 16, 36, 1, C.plankHi); p(0, 18, 36, 1, C.plankDark);
  line(4, 19, 2, 31, C.plankDark, 2); line(8, 19, 10, 31, C.plankDark, 2); line(27, 19, 25, 31, C.plankDark, 2); line(31, 19, 33, 31, C.plankDark, 2);
  p(4, 25, 28, 1, C.plankDark);
  // the loaf
  disc(7, 12, 4, CRUST.base); p(3, 12, 9, 4, CRUST.base); p(4, 8, 6, 1, CRUST.hi); p(3, 10, 2, 3, CRUST.hi); p(10, 12, 2, 4, CRUST.dark); p(3, 15, 9, 1, CRUST.dark);
  for (const x of [5, 7, 9]) { p(x, 10, 1, 1, CROCK.base); p(x + 1, 11, 1, 1, CROCK.base); }
  // the pie
  p(14, 12, 9, 2, CRUST.hi); p(15, 11, 7, 1, CRUST.hi); p(14, 14, 9, 2, COPPER.shade); p(14, 14, 9, 1, COPPER.base); p(17, 11, 1, 1, CRUST.dark); p(20, 12, 1, 1, CRUST.dark); p(22, 12, 1, 2, CRUST.base);
  // the rolling pin, a bowl with a spoon in it
  p(24, 14, 8, 2, C.plankHi); p(24, 15, 8, 1, C.plank); p(23, 14, 1, 1, C.plankDark); p(32, 15, 1, 1, C.plankDark);
  p(27, 10, 7, 3, CROCK.base); p(27, 10, 7, 1, CROCK.hi); p(28, 13, 5, 1, CROCK.shade); p(28, 11, 5, 1, CROCK.blue); line(31, 9, 34, 5, C.plank);
  // the basket under it
  p(13, 26, 10, 5, C.broomStraw); p(13, 26, 10, 1, C.lanternHi); p(21, 27, 2, 4, C.lanternFrame); for (const x of [15, 18]) p(x, 27, 1, 4, C.lanternFrame);
  for (const [x, y] of [[14, 24], [17, 23], [20, 24]]) { p(x, y, 2, 2, C.moss); p(x, y, 1, 1, '#c8e06a'); p(x + 1, y - 1, 1, 1, C.barkDeep); }
}
function drawMouse(t, frame) {
  const { p } = t;
  const fur = { hi: '#cfc6d6', base: '#a79db0', dark: '#776d86' };
  p(2, 1, 5, 3, fur.base); p(3, 1, 3, 1, fur.hi); p(6, 2, 2, 2, fur.base); p(8, 3, 1, 1, C.cheek); p(6, 0, 2, 2, fur.hi); p(7, 2, 1, 1, C.black);
  p(0, frame ? 2 : 3, 2, 1, C.cheek);
  if (frame) { p(2, 4, 1, 1, fur.dark); p(6, 4, 1, 1, fur.dark); } else { p(3, 4, 1, 1, fur.dark); p(5, 4, 1, 1, fur.dark); }
}

// --- high on the wall ------------------------------------------------------------
// Copper on a rail, 36 x 30 art px, from its top middle: two pans, a pot, a
// ladle and a skimmer.
function drawPans(t) {
  const { p, disc } = t;
  p(0, 1, 36, 2, K.iron); p(0, 1, 36, 1, K.ironHi); p(1, 0, 2, 2, K.iron); p(33, 0, 2, 2, K.iron);
  pan(t, 6, 3, 7, 5);
  pan(t, 30, 3, 4, 4);
  // the pot, by one ear
  p(14, 3, 1, 4, K.iron); p(12, 7, 8, 8, COPPER.base); p(12, 7, 2, 7, COPPER.hi); p(18, 8, 2, 7, COPPER.shade); p(11, 7, 10, 1, COPPER.hi); p(12, 15, 8, 1, COPPER.dark); p(20, 9, 1, 2, COPPER.dark); p(11, 9, 1, 2, COPPER.base);
  // the ladle
  p(23, 3, 1, 15, K.chain); p(23, 3, 1, 3, K.chainHi); disc(23, 20, 2, K.chain); p(22, 19, 2, 1, K.chainHi); p(22, 21, 3, 1, K.chainDark);
  // the skimmer
  p(26, 3, 1, 9, C.plank); p(25, 12, 3, 4, K.chain); p(25, 12, 1, 4, K.chainHi); p(26, 13, 1, 1, K.chainDark); p(26, 15, 1, 1, K.chainDark);
}
// What is hung up to keep, 30 x 38 art px, from its top middle: a string
// of onions, a plait of garlic, a smoked ham in its net, sausages.
function drawStrings(t) {
  const { p, disc } = t;
  p(0, 0, 30, 2, C.plank); p(0, 0, 30, 1, C.plankHi); for (const x of [3, 10, 18, 26]) p(x, 2, 1, 2, K.iron);
  // onions
  for (let i = 0; i < 6; i++) { const x = 2 + (i % 2) * 2, y = 5 + i * 4; p(x, y, 3, 3, C.broomStraw); p(x, y, 1, 2, C.lanternHi); p(x + 2, y + 1, 1, 2, C.lanternFrame); p(x + 1, y - 1, 1, 1, C.ropeDark); }
  // garlic
  for (let i = 0; i < 7; i++) { const x = 9 + (i % 2) * 2, y = 4 + i * 3; p(x, y, 2, 2, CROCK.hi); p(x + 1, y + 1, 1, 1, CROCK.shade); } p(10, 25, 1, 4, C.rope);
  // the ham
  p(18, 4, 1, 3, C.ropeDark); disc(18, 14, 5, CRUST.base); p(15, 7, 6, 4, CRUST.base); p(16, 6, 4, 1, CRUST.dark); disc(17, 13, 3, CRUST.hi); p(21, 12, 2, 6, CRUST.dark); p(15, 19, 6, 1, CRUST.dark);
  for (const y of [10, 14, 17]) p(14, y, 9, 1, C.rope);
  // sausages, in a loop
  for (const [x, y, h] of [[25, 4, 9], [28, 5, 9]]) { p(x, y, 2, h, CRUST.dark); p(x, y, 1, h, CRUST.base); p(x, y + 4, 2, 1, C.rope); }
  p(25, 13, 5, 2, CRUST.dark); p(26, 14, 3, 2, CRUST.base); p(26, 16, 3, 1, CRUST.dark);
}
// A plate rack, 34 x 22 art px, from its top middle: five plates stood in
// it, two cups hung under it.
function drawPlateRack(t) {
  const { p } = t;
  p(0, 0, 34, 12, BACK); p(0, 0, 34, 2, C.plank); p(0, 0, 34, 1, C.plankHi); p(0, 0, 2, 13, C.plank); p(32, 0, 2, 13, C.plankDark);
  [5, 11, 17, 23, 29].forEach((x, i) => plate(t, x, 7, i + 1));
  p(0, 11, 34, 2, C.plank); p(0, 11, 34, 1, C.plankHi); p(0, 5, 34, 1, C.plankDark);
  [7, 20].forEach((x, i) => { p(x + 1, 13, 1, 2, K.iron); p(x, 15, 4, 4, i ? CROCK.blueHi : CROCK.base); p(x, 15, 1, 4, CROCK.hi); p(x + 4, 16, 1, 2, CROCK.shade); p(x, 17, 4, 1, i ? CROCK.base : CROCK.blue); });
}

// --- small things -----------------------------------------------------------------
// Wooden spoons on a little rack, 10 x 17 art px, from its top middle.
function drawSpoons(t) {
  const { p } = t;
  p(0, 0, 10, 3, C.plank); p(0, 0, 10, 1, C.plankHi); p(0, 2, 10, 1, C.plankDark);
  [[1, 12], [4, 14], [7, 11]].forEach(([x, len], i) => { p(x, 2, 1, len - 3, i === 1 ? C.plankHi : C.plank); p(x - (i === 2 ? 0 : 0), len - 1, 2, 3, i === 1 ? C.plankHi : C.plank); p(x + 1, len, 1, 2, C.plankDark); });
}
// A plait of garlic on a nail, 6 x 16 art px, from its top middle.
function drawGarlic(t) {
  const { p } = t;
  p(2, 0, 2, 1, K.iron); p(2, 1, 2, 2, C.rope);
  for (let i = 0; i < 4; i++) { const x = (i % 2) * 2 + 1; p(x, 3 + i * 3, 3, 3, CROCK.hi); p(x + 2, 4 + i * 3, 1, 2, CROCK.shade); p(x + 1, 3 + i * 3, 1, 1, CROCK.base); }
  p(2, 15, 2, 1, C.rope);
}

// --- at the windows ----------------------------------------------------------------
// Curtains for a window, 34 x 34 art px, the anchor the middle of their rod
// (the painter hangs it where the arch begins): a valance and two short
// curtains tied back to the jambs, blue and white check.
function drawCurtains(t) {
  const { p } = t;
  const check = (x, y, w, h) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) p(xx, yy, 1, 1, (Math.floor(xx / 2) + Math.floor(yy / 2)) % 2 ? CROCK.blue : (Math.floor(xx / 2) % 2 ? CROCK.blueHi : CROCK.hi)); };
  p(0, 0, 34, 2, C.plank); p(0, 0, 34, 1, C.plankHi); p(0, 0, 1, 3, C.plankDark); p(33, 0, 1, 3, C.plankDark);
  check(2, 2, 30, 5); for (let x = 2; x < 32; x += 6) { check(x, 7, 4, 1); check(x + 1, 8, 2, 1); }
  for (const [x0, dir] of [[2, 1], [31, -1]]) {
    for (let y = 7; y < 34; y++) { const w = y < 20 ? 7 - Math.floor((y - 7) / 4) : 3 + Math.floor((y - 20) / 4); check(dir > 0 ? x0 : x0 - w + 1, y, w, 1); }
    p(dir > 0 ? x0 : x0 - 3, 20, 4, 1, C.gold);
    for (let y = 7; y < 34; y++) p(dir > 0 ? x0 : x0, y, 1, 1, dir > 0 ? CROCK.hi : CROCK.blue);
  }
}
// A pie cooling on a sill, 14 x 7 art px, the anchor its bottom middle.
function drawPie(t) {
  const { p } = t;
  p(1, 4, 12, 3, COPPER.shade); p(1, 4, 12, 1, COPPER.base); p(0, 3, 14, 1, CRUST.base);
  p(2, 1, 10, 2, CRUST.hi); p(3, 0, 8, 1, CRUST.hi); p(1, 2, 12, 1, CRUST.base); p(5, 1, 1, 1, CRUST.dark); p(8, 0, 1, 2, CRUST.dark); p(10, 1, 1, 1, CRUST.dark);
}

// --- the walkway, and the rail above it ----------------------------------------------
// The kitchen's gallery, 142 x 30 art px, the anchor the middle of its floor
// line (row 14) as the other floors' are: stout boards on shaped brackets,
// turned balusters, cloths over the rail. In shade, and no lit top to it.
function drawWalkway(t) {
  const { p } = t;
  for (let x = 5; x < 142; x += 23) { p(x, 17, 3, 11, SHADE.dark); p(x + 3, 17, 5, 3, SHADE.dark); p(x + 3, 20, 3, 3, SHADE.deep); p(x + 3, 23, 1, 2, SHADE.deep); }
  p(0, 14, 142, 3, SHADE.base); p(0, 14, 142, 1, SHADE.hi); p(0, 16, 142, 1, SHADE.deep);
  for (let x = 9; x < 142; x += 12) p(x, 15, 1, 2, SHADE.dark);
  for (let x = 3; x < 142; x += 7) { p(x, 3, 1, 11, SHADE.dark); p(x - 1, 6, 3, 4, SHADE.base); p(x - 1, 6, 1, 4, SHADE.hi); p(x - 1, 12, 3, 1, SHADE.base); }
  for (let x = 0; x < 142; x += 35) { p(x, 0, 3, 14, SHADE.base); p(x, 0, 1, 14, SHADE.hi); p(x - 1, 0, 5, 1, SHADE.hi); }
  p(0, 1, 142, 2, SHADE.base); p(0, 1, 142, 1, SHADE.hi);
  // cloths over the rail
  const cloth = (x, w, h, a, b) => { for (let yy = 1; yy < 1 + h; yy++) for (let xx = x; xx < x + w; xx++) p(xx, yy, 1, 1, (Math.floor(xx / 2) + Math.floor(yy / 2)) % 2 ? a : b); p(x, 1, w, 1, CROCK.hi); };
  cloth(14, 8, 8, CROCK.blue, CROCK.base); cloth(58, 6, 6, CROCK.shade, CROCK.base); cloth(101, 9, 9, CROCK.blue, CROCK.blueHi); cloth(126, 5, 7, CROCK.shade, CROCK.hi);
}
// The rail across the wall of every storey (rooms.js `band`), 142 x 16 art
// px, from its top middle: a beam on iron brackets with hooks along it,
// and here and there a mug, a bunch of herbs, a little pan.
function drawRail(t) {
  const { p } = t;
  const r = new RNG(5410);
  p(0, 2, 142, 3, SHADE.base); p(0, 2, 142, 1, SHADE.hi); p(0, 4, 142, 1, SHADE.deep);
  { const g = new RNG(5420);                                                                                 // (old wood: its grain, a knot, its edge worn)
    for (let x = g.int(0, 4); x < 139; x += g.int(4, 9)) p(x, 3, g.int(2, 5), 1, SHADE.dark);
    for (let x = g.int(8, 20); x < 138; x += g.int(20, 34)) { p(x, 3, 2, 1, SHADE.deep); p(x + 2, 2, 1, 1, SHADE.base); }
    for (let x = g.int(2, 10); x < 140; x += g.int(10, 22)) p(x, 2, g.int(1, 3), 1, SHADE.base); }
  for (let x = 6; x < 142; x += 26) { p(x, 0, 2, 8, K.iron); p(x, 0, 1, 1, K.ironHi); p(x + 2, 6, 2, 1, K.iron); }
  for (let x = 12; x < 136; x += 9) {
    p(x, 5, 1, 2, K.iron);
    const what = r.int(0, 5);
    if (what === 0) { p(x - 1, 7, 3, 4, CROCK.base); p(x - 1, 7, 1, 4, CROCK.hi); p(x + 2, 8, 1, 2, CROCK.shade); p(x - 1, 9, 3, 1, CROCK.blue); }
    else if (what === 1) { p(x - 1, 7, 3, 6, C.leaf); p(x - 1, 7, 1, 5, C.moss); p(x, 13, 1, 2, C.grassDark); p(x, 7, 1, 1, C.rope); }
    else if (what === 2) { p(x, 7, 1, 3, K.iron); p(x - 2, 10, 5, 4, COPPER.base); p(x - 2, 10, 2, 3, COPPER.hi); p(x + 1, 11, 2, 3, COPPER.shade); }
  }
}

// --- on the chain ----------------------------------------------------------------------
// The pot rack, 30 x 26 art px (the chandelier's slot: its top is row 9, the
// anchor the middle of that row): an iron hoop on three chains, three
// candles on it, and copper hung under it: a pan, two pots, a ladle.
// Frames 0 and 1: the flames; 2: out.
function drawPotRack(t, frame) {
  const { p, line, disc } = t;
  line(15, 1, 3, 8, K.chainDark); line(15, 1, 27, 8, K.chainDark); p(14, 1, 2, 8, K.chain); p(14, 0, 2, 2, K.chainHi);
  // what hangs under the hoop
  p(5, 13, 1, 2, K.iron); disc(5, 18, 3, COPPER.base); disc(5, 18, 2, COPPER.shade); p(3, 16, 3, 1, COPPER.hi); p(2, 17, 1, 2, COPPER.hi);
  p(12, 12, 1, 2, K.iron); p(10, 14, 6, 6, COPPER.base); p(10, 14, 2, 5, COPPER.hi); p(14, 15, 2, 5, COPPER.shade); p(9, 14, 8, 1, COPPER.hi); p(10, 20, 6, 1, COPPER.dark);
  p(19, 12, 1, 9, K.chain); p(18, 21, 3, 3, K.chain); p(18, 21, 1, 2, K.chainHi); p(19, 23, 2, 1, K.chainDark);
  p(24, 12, 1, 3, K.iron); p(22, 15, 5, 5, COPPER.base); p(22, 15, 2, 4, COPPER.hi); p(25, 16, 2, 4, COPPER.shade); p(22, 20, 5, 1, COPPER.dark);
  // the hoop
  p(1, 9, 28, 3, K.chain); p(0, 9, 30, 1, K.chainHi); p(1, 11, 28, 1, K.chainDark); p(2, 12, 26, 1, K.iron); for (const x of [7, 15, 22]) p(x, 10, 1, 1, K.chainHi);      // (pewter, as the chandeliers: what he lands on is bright)
  [4, 14, 25].forEach((x, i) => {
    p(x, 6, 2, 3, K.candle); p(x, 6, 1, 3, C.white);
    if (frame === 2) { p(x, 5, 1, 1, K.iron); return; }
    const up = (frame + i) % 2;
    p(x, 4 - up, 2, 2 + up, C.flame2); p(x + (up ? 1 : 0), 3 - up, 1, 1, C.flame3); p(x, 5, 1, 1, C.flame1);
  });
}
// The jelly, 26 x 26 art px (the bell's slot: he lands on row 1, the anchor
// the middle of that row): a fluted green jelly on a plate on the chain.
// Frame 1: squashed flat by a landing.
function drawJelly(t, frame) {
  const { p } = t;
  const rows = frame
    ? [[4, 21], [2, 23], [1, 24], [1, 24], [0, 25], [0, 25]]
    : [[8, 17], [6, 19], [5, 20], [5, 20], [4, 21], [4, 21], [3, 22], [3, 22], [3, 22], [2, 23], [2, 23], [2, 23]];
  const top = frame ? 7 : 1;
  rows.forEach(([x0, x1], i) => {
    const y = top + i, w = x1 - x0 + 1;
    p(x0, y, w, 1, JELLY.base); p(x0, y, Math.round(w * 0.22), 1, JELLY.lit); p(x1 - Math.round(w * 0.2) + 1, y, Math.round(w * 0.2), 1, JELLY.shade);
  });
  const [a0, a1] = rows[0]; p(a0 + 1, top, a1 - a0 - 3, 1, JELLY.hi);
  // the flutes of the mould, and the light in it
  for (const f of [0.3, 0.52, 0.72]) for (let i = 2; i < rows.length; i++) { const [x0, x1] = rows[i]; p(Math.round(x0 + (x1 - x0) * f), top + i, 1, 1, f > 0.6 ? JELLY.dark : JELLY.shade); }
  for (let i = 1; i < Math.min(rows.length - 1, 6); i++) p(rows[i][0] + 2, top + i, 2, 1, JELLY.hi);
  p(0, 13, 26, 2, CROCK.base); p(0, 13, 26, 1, CROCK.hi); p(2, 15, 22, 1, CROCK.shade); p(4, 14, 18, 1, CROCK.blue); p(8, 16, 10, 1, CROCK.shade);
  p(11, 17, 4, 3, K.iron); p(11, 17, 2, 1, K.ironHi);
}
// What hangs under a ledge in here (world.js; the anchor the slab's
// underside): a little copper pan on its hook, 9 x 14 art px.
function drawUnder(t) { t.p(4, 0, 1, 2, K.iron); pan(t, 4, 2, 4, 4); }

const RECEDE = { oven: 0.3, dresser: 0.4, stores: 0.4, table: 0.4, mouse: 0.2, pans: 0.3, strings: 0.38, plateRack: 0.4, spoons: 0.36, garlic: 0.36, curtains: 0.34, pie: 0.2, walkway: 0.46, band: 0.4 };

export function buildKitchen() {
  const top = { ax: 0.5, ay: 0 };
  const art = {
    oven: makeSprite(38, 52, drawOven, top),
    fire: [0, 1].map((f) => makeSprite(12, 9, (t) => drawFire(t, f), { ax: 0.5, ay: 1 })),
    dresser: makeSprite(34, 58, drawDresser, top),
    stores: makeSprite(36, 36, drawStores, top),
    table: makeSprite(36, 32, drawTable, top),
    mouse: [0, 1].map((f) => makeSprite(9, 5, (t) => drawMouse(t, f), { ax: 0.5, ay: 1 })),
    pans: makeSprite(36, 30, drawPans, top),
    strings: makeSprite(30, 38, drawStrings, top),
    plateRack: makeSprite(34, 22, drawPlateRack, top),
    spoons: makeSprite(10, 17, drawSpoons, top),
    garlic: makeSprite(6, 16, drawGarlic, top),
    curtains: makeSprite(34, 34, drawCurtains, top),
    pie: makeSprite(14, 7, drawPie, { ax: 0.5, ay: 1 }),
    walkway: makeSprite(142, 30, drawWalkway, undefined, { axPx: 71 * 4, ayPx: 14 * 4 }),
    band: makeSprite(142, 16, drawRail, top),
    lamp: [0, 1, 2].map((f) => makeSprite(30, 26, (t) => drawPotRack(t, f), undefined, { axPx: 15 * 4, ayPx: 9 * 4 })),
    spring: [0, 1].map((f) => makeSprite(26, 26, (t) => drawJelly(t, f), undefined, { axPx: 13 * 4, ayPx: 1 * 4 })),
    under: makeSprite(9, 14, drawUnder, top),
  };
  for (const [key, k] of Object.entries(RECEDE)) for (const sp of [].concat(art[key])) recede(sp, k);
  return art;
}
