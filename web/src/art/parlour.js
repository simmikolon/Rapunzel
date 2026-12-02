import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';
import { RNG } from '../util.js';
import { STONEWORK as K, SHADE, recede, buildCladding } from './interior.js';

// The parlour, one of the witch's own rooms above the belfry (rooms.js),
// and the light one among them: its wall is panelled in wood. A green
// tiled stove with her socks drying on it, a wing chair with her knitting
// and a cup of tea beside it, a long case clock, a spinning wheel that
// turns by itself; a cuckoo clock, a sampler, a lute; a gallery of carved
// boards with hearts cut out of them, a band of painted flowers round the
// room, long curtains at the windows and a pot plant on the sill. What
// rides on the chain is a wagon wheel with candles on it; the room's
// spring is a fat velvet cushion.
//
// The panelling is a warm brown a step under the planks he lands on (a
// gallery, a board), so those still stand off it; the stove is green, the
// cloth blue, and nothing is red. What stands at the wall steps back
// toward the panelling, not toward the tower's stone (interior.js recede).

export const PANEL = { hi: '#b08a68', base: '#93704f', field: '#86633f', shade: '#735238', groove: '#553a2e' };
const GLAZE = { hi: '#b4eec0', lit: '#6fcf8c', base: '#3a9f62', shade: '#277848', dark: '#17502f' };      // the stove's tiles
const VELVET = { hi: C.tunicHi, base: C.tunic, dark: C.tunicDark };
const SAGE = { hi: '#a9c080', base: '#77965c', dark: '#4f6e44' };                                        // the curtains
const CREAM = { hi: C.white, base: K.candle, shade: '#d8c9a0', ink: '#8a7a5a' };
const BRASS = { hi: K.bellHi, base: K.bell, shade: K.bellShade, dark: K.bellDark };
const WALNUT = { hi: C.barkMid, base: C.barkDark, dark: C.barkDeep };                                    // the spinning wheel: dark, so that it shows on the panelling
const CARVED = { hi: SHADE.base, base: SHADE.dark, dark: SHADE.deep };                                   // the gallery: darker than the wall behind it
export const PARLOUR_LOOK = { fireLight: '#ffac5c', mote: '#fff1c4' };

// --- the panelling -------------------------------------------------------------------
// Frames and fields: a rail across the top of every wall tile, stiles
// every 18 art px, the fields between them set back (a shadow under the
// rail, a lit edge at the foot), a little grain in them by a seed.
function paintPanels(t, w, h, x0, y0, seed) {
  const { p } = t;
  const r = new RNG(5800 + seed * 17);
  const SIDE = 57;
  // is this column of the wall a stile? (the side: stiles at its window end and every 18 from there; the window's own column: one down its middle)
  const stile = (X) => (X < SIDE ? (SIDE - 1 - X) % 18 < 3 : X >= SIDE + 16 && X < SIDE + 20);
  for (let y = 0; y < h; y++) {
    const Y = y0 + y, rail = Y < 6;
    for (let x = 0; x < w; x++) {
      const X = x0 + x;
      if (rail) p(x, y, 1, 1, Y === 0 ? PANEL.hi : Y === 5 ? PANEL.shade : PANEL.base);
      else if (stile(X)) p(x, y, 1, 1, PANEL.base);
      else p(x, y, 1, 1, Y === 6 ? PANEL.groove : Y === 47 ? PANEL.hi : PANEL.field);
    }
  }
  // the fields' sides: dark where the stile shades them, lit on the other
  for (let x = 0; x < w; x++) {
    const X = x0 + x;
    if (stile(X) || y0 + h <= 6) continue;
    const top = Math.max(0, 7 - y0);
    if (stile(X - 1)) p(x, top, 1, h - top, PANEL.groove);
    else if (stile(X + 1)) p(x, top, 1, h - top, PANEL.hi);
  }
  // old wood (a stream of its own, so the grain below stays where it was): the grain wanders down the fields and the
  // stiles, a knot with its ring round it, the rail's lit edge worn through in places, dents and scuffs, a split
  const wr = new RNG(5900 + seed * 31);
  for (let i = Math.round(w * h / 60); i > 0; i--) {
    let x = wr.int(0, w - 1); const y = wr.int(0, h - 2), X = x0 + x;
    if (y0 + y < 7) continue;
    const st = stile(X), len = wr.int(5, 14), col = st ? PANEL.shade : wr.chance(0.6) ? PANEL.shade : PANEL.base;
    for (let k = 0; k < len && y + k < h; k++) { if (k && wr.chance(0.18)) { const nx = x + wr.sign(); if (nx >= 0 && nx < w && stile(x0 + nx) === st) x = nx; } p(x, y + k, 1, 1, col); }
  }
  for (let i = Math.round(w * h / 700); i > 0; i--) { const x = wr.int(1, w - 3), y = wr.int(9, Math.max(9, h - 4)); if (y0 + y < 9 || stile(x0 + x) || stile(x0 + x + 1)) continue; p(x, y, 2, 2, PANEL.shade); p(x, y, 1, 1, PANEL.groove); p(x - 1, y + 1, 1, 1, PANEL.base); p(x + 2, y, 1, 1, PANEL.base); }
  for (let x = 0; x < w; x++) if (y0 === 0 && wr.chance(0.1)) p(x, 0, wr.int(1, 3), 1, PANEL.base);
  for (let i = Math.round(w * h / 400); i > 0; i--) { const x = wr.int(0, w - 2), y = wr.int(8, Math.max(8, h - 2)); if (y0 + y >= 7) p(x, y, wr.int(1, 2), 1, wr.chance(0.5) ? PANEL.groove : PANEL.hi); }
  if (wr.chance(0.3)) { const x = wr.int(2, w - 3); if (!stile(x0 + x)) for (let y = Math.max(8 - y0, 0) + wr.int(0, 10), n = wr.int(6, 14); n > 0 && y < h; n--, y++) p(x, y, 1, 1, PANEL.groove); }
  // grain and a knot or two
  for (let i = 0; i < Math.round(w * h / 90); i++) {
    const x = r.int(0, w - 1), y = r.int(0, h - 1), len = r.int(4, 11);
    if (y0 + y < 8 || stile(x0 + x) || stile(x0 + x - 1) || stile(x0 + x + 1)) continue;
    p(x, y, 1, Math.min(len, h - y - 1), r.chance(0.7) ? PANEL.shade : PANEL.base);
    if (r.chance(0.12)) { p(x, y, 2, 2, PANEL.groove); p(x, y, 1, 1, PANEL.shade); }
  }
}

// --- on the walkway ------------------------------------------------------------
// The stove, 36 x 56 art px, from its top middle: green glazed tiles, each
// with a dish in it, an iron door (the painter lights the fire behind it:
// STOVE_FIRE), a cornice; her socks hung to dry on a line at its side.
export const STOVE_FIRE = { x: 16, y: 44 };
function drawStove(t) {
  const { p } = t;
  const tile = (x, y, w, h) => { p(x, y, w, h, GLAZE.base); p(x, y, w, 1, GLAZE.lit); p(x, y, 1, h, GLAZE.lit); p(x + w - 1, y + 1, 1, h - 1, GLAZE.shade); p(x + 1, y + h - 1, w - 1, 1, GLAZE.shade); p(x + 2, y + 2, w - 4, h - 4, GLAZE.shade); p(x + 2, y + 2, 1, 1, GLAZE.hi); p(x + w - 3, y + h - 3, 1, 1, GLAZE.dark); };
  p(4, 0, 24, 2, GLAZE.lit); p(4, 0, 24, 1, GLAZE.hi); p(2, 2, 28, 2, GLAZE.base); p(2, 2, 28, 1, GLAZE.lit); p(2, 3, 28, 1, GLAZE.dark);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) tile(4 + i * 6, 4 + j * 6, 6, 6);
  p(1, 28, 30, 3, GLAZE.lit); p(1, 28, 30, 1, GLAZE.hi); p(1, 30, 30, 1, GLAZE.dark);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) tile(1 + i * 6, 31 + j * 6, 6, 6);
  // the door
  p(10, 36, 13, 12, K.iron); p(10, 36, 13, 1, K.ironHi); p(10, 36, 1, 12, K.ironHi); p(12, 39, 9, 7, '#221e30'); p(13, 41, 7, 5, C.flame3); p(14, 42, 5, 4, C.flame2); p(15, 43, 3, 3, C.flame1);
  p(12, 42, 9, 1, K.iron); p(16, 39, 1, 7, K.iron); p(21, 41, 1, 2, BRASS.hi);
  p(0, 49, 32, 3, K.frame); p(0, 49, 32, 1, K.frameHi); p(0, 51, 32, 1, K.frameDark); p(2, 52, 4, 4, K.frameDark); p(26, 52, 4, 4, K.frameDark);
  // the line and her socks
  p(28, 7, 8, 1, C.rope); p(35, 6, 1, 3, K.iron);
  for (const [x, a, b] of [[30, C.tights, CREAM.base], [33, CREAM.base, C.tights]]) { for (let i = 0; i < 9; i++) p(x, 8 + i, 2, 1, i % 4 < 2 ? a : b); p(x, 17, 3, 2, a); p(x, 8, 2, 1, C.plank); }
}
// The wing chair, 40 x 42 art px, from its top middle: blue velvet, her
// knitting left on the seat, and beside it a small table with a cup of
// tea (the painter lets it steam: TEA) and a candle.
export const TEA = { x: 34, y: 17 };
function drawArmchair(t) {
  const { p, disc, line } = t;
  // the back and its wings
  p(5, 2, 20, 22, VELVET.base); p(6, 1, 18, 1, VELVET.base); p(5, 2, 20, 1, VELVET.hi); p(5, 2, 3, 20, VELVET.hi); p(21, 3, 4, 21, VELVET.dark);
  p(2, 5, 4, 16, VELVET.base); p(2, 5, 4, 1, VELVET.hi); p(2, 5, 1, 16, VELVET.hi); p(24, 5, 4, 16, VELVET.dark); p(24, 5, 4, 1, VELVET.base);
  for (const [x, y] of [[11, 8], [18, 8], [14, 14]]) { p(x, y, 1, 1, C.gold); p(x, y + 1, 1, 1, VELVET.dark); }
  // the arms, the seat, the skirt
  p(1, 19, 7, 12, VELVET.base); p(1, 19, 7, 2, VELVET.hi); p(1, 19, 1, 12, VELVET.hi); p(22, 19, 7, 12, VELVET.dark); p(22, 19, 7, 2, VELVET.base);
  p(8, 23, 14, 5, VELVET.base); p(8, 23, 14, 1, VELVET.hi); p(8, 27, 14, 1, VELVET.dark);
  p(2, 31, 26, 7, VELVET.base); p(2, 31, 26, 1, VELVET.dark); p(24, 32, 4, 6, VELVET.dark); p(2, 37, 26, 1, C.goldDark); for (let x = 3; x < 28; x += 2) p(x, 38, 1, 1, C.gold);
  p(3, 39, 2, 3, C.plankDark); p(25, 39, 2, 3, C.plankDark);
  // her knitting: the ball, the needles, what there is of the scarf
  disc(12, 21, 2, CREAM.base); p(11, 20, 2, 1, CREAM.hi); p(13, 22, 1, 1, CREAM.shade); line(14, 17, 19, 22, C.plankHi); line(16, 17, 14, 23, C.plank);
  for (let i = 0; i < 11; i++) p(16, 23 + i, 4, 1, i % 4 < 2 ? SAGE.base : CREAM.base); p(16, 34, 4, 1, SAGE.dark);
  // the table: tea and a candle
  p(30, 21, 10, 2, C.plank); p(30, 21, 10, 1, C.plankHi); p(34, 23, 2, 16, C.plankDark); p(34, 23, 1, 16, C.plank); p(31, 39, 8, 2, C.plankDark); p(31, 39, 8, 1, C.plank);
  p(31, 18, 5, 3, CREAM.base); p(31, 18, 5, 1, CREAM.hi); p(36, 19, 1, 1, CREAM.shade); p(31, 19, 4, 1, VELVET.hi); p(30, 21, 7, 1, CREAM.shade);
  p(38, 15, 1, 6, CREAM.base); p(38, 13, 1, 2, C.flame2); p(38, 14, 1, 1, C.flame1); p(37, 20, 3, 1, BRASS.base);
}
// The long case clock, 22 x 60 art px, from its top middle: an arched
// hood, a dial, a door of glass with the pendulum behind it (`pendulum`,
// drawn apart: it swings), a plinth. PENDULUM says where it hangs from.
export const PENDULUM = { x: 11, y: 24 };
function drawClock(t) {
  const { p, disc, ring } = t;
  for (let y = 0; y < 4; y++) { const hw = 4 + y * 2; p(11 - hw, y, hw * 2, 1, C.plank); p(11 - hw, y, 2, 1, C.plankHi); }
  p(2, 4, 18, 16, C.plank); p(2, 4, 18, 1, C.plankHi); p(2, 4, 2, 16, C.plankHi); p(17, 5, 3, 15, C.plankDark); p(1, 19, 20, 2, C.plankDark); p(1, 19, 20, 1, C.plank);
  disc(11, 11, 6, CREAM.base); ring(11, 11, 6, BRASS.shade); disc(10, 10, 3, CREAM.hi); for (const [x, y] of [[11, 6], [16, 11], [11, 16], [6, 11]]) p(x, y, 1, 1, K.iron);
  p(11, 8, 1, 4, K.iron); p(11, 11, 3, 1, K.iron); p(11, 11, 1, 1, BRASS.hi); p(10, 1, 2, 2, BRASS.base);
  // the trunk and its door
  p(4, 21, 14, 27, C.plank); p(4, 21, 2, 27, C.plankHi); p(15, 21, 3, 27, C.plankDark); p(3, 21, 1, 27, WALNUT.dark); p(18, 21, 1, 27, WALNUT.dark);
  p(7, 23, 8, 22, C.plankDark); p(8, 24, 6, 20, '#2a2233'); p(8, 24, 1, 20, '#3a3050');
  // the plinth
  p(2, 48, 18, 10, C.plank); p(2, 48, 18, 1, C.plankHi); p(2, 48, 2, 10, C.plankHi); p(17, 49, 3, 9, C.plankDark); p(6, 51, 10, 5, C.plankDark); p(7, 52, 8, 3, C.plank); p(1, 58, 20, 2, C.plankDark); p(1, 58, 20, 1, C.plank);
}
function drawPendulum(t) { const { p, disc } = t; p(2, 0, 1, 13, BRASS.shade); disc(2, 15, 2, BRASS.base); p(1, 14, 2, 1, BRASS.hi); }
// The spinning wheel, 38 x 40 art px, from its top middle: the bench on
// three legs, the uprights that hold the wheel, the flyer and its bobbin,
// the distaff with its tuft of flax, a treadle. The wheel itself (`wheel`,
// 22 x 22, the anchor its middle) is drawn apart and turns: WHEEL says where its axle is.
export const WHEEL = { x: 12, y: 17 };
function drawSpinning(t) {
  const { p, line, disc } = t;
  // the distaff and its flax
  p(31, 6, 1, 20, WALNUT.base); disc(31, 6, 3, CREAM.base); p(29, 4, 3, 2, CREAM.hi); p(30, 9, 3, 3, CREAM.shade); p(31, 12, 1, 2, CREAM.shade); p(30, 2, 2, 1, SAGE.base);
  // the flyer, the bobbin, the thread up to the flax
  p(24, 19, 6, 3, WALNUT.dark); p(25, 20, 4, 2, CREAM.base); p(25, 20, 4, 1, CREAM.hi); p(23, 18, 1, 5, WALNUT.base); p(30, 18, 1, 5, WALNUT.base); line(29, 19, 31, 10, CREAM.hi);
  // the bench, slanting, on its legs
  line(4, 29, 34, 24, WALNUT.base, 3); line(4, 29, 34, 24, WALNUT.hi, 1); p(4, 31, 30, 1, WALNUT.dark);
  line(7, 31, 3, 39, WALNUT.dark, 2); line(30, 27, 34, 39, WALNUT.dark, 2); line(19, 29, 19, 39, WALNUT.dark, 2);
  // the uprights, the axle between them
  p(8, 14, 2, 15, WALNUT.base); p(8, 14, 1, 15, WALNUT.hi); p(15, 14, 2, 14, WALNUT.dark); p(15, 14, 1, 14, WALNUT.base); p(8, 12, 2, 2, WALNUT.hi); p(15, 12, 2, 2, WALNUT.base);
  // the treadle and its rod
  p(8, 37, 16, 2, WALNUT.base); p(8, 37, 16, 1, WALNUT.hi); line(13, 19, 15, 37, WALNUT.dark);
}
function drawWheel(t) {
  const { p, ring, line, disc } = t;
  ring(11, 11, 10, WALNUT.base); ring(11, 11, 9, WALNUT.dark); ring(11, 11, 10, WALNUT.base);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(11, 11, 11 + Math.cos(a) * 9, 11 + Math.sin(a) * 9, i % 2 ? WALNUT.dark : WALNUT.base); }
  for (let i = 0; i < 20; i++) { const a = Math.PI * 1.05 + i * 0.045; p(Math.round(11 + Math.cos(a) * 10), Math.round(11 + Math.sin(a) * 10), 1, 1, WALNUT.hi); }
  disc(11, 11, 2, WALNUT.dark); p(10, 10, 1, 1, BRASS.hi);
}

// --- high on the wall ------------------------------------------------------------
// The cuckoo clock, 22 x 38 art px, from its top middle: a carved little
// house, a dial, two fir cones on their chains. The cuckoo (`cuckoo`, 7 x
// 6, the anchor its bottom middle) is drawn apart: CUCKOO_DOOR is its door's sill.
export const CUCKOO_DOOR = { x: 11, y: 13 };
function drawCuckooClock(t) {
  const { p, disc, ring } = t;
  for (let y = 0; y < 8; y++) { const hw = 2 + y; p(11 - hw, y, hw * 2, 1, C.plankDark); p(11 - hw, y, 2, 1, C.plank); }
  p(1, 8, 20, 1, C.plankHi); p(9, 0, 4, 2, SAGE.base); p(10, 0, 2, 1, SAGE.hi); p(5, 5, 2, 2, SAGE.base); p(15, 5, 2, 2, SAGE.dark);      // carved leaves
  p(3, 9, 16, 17, C.plank); p(3, 9, 2, 17, C.plankHi); p(16, 9, 3, 17, C.plankDark); p(2, 25, 18, 2, C.plankDark); p(2, 25, 18, 1, C.plank);
  p(8, 9, 6, 5, '#221e30'); p(8, 9, 6, 1, C.plankDark); p(7, 9, 1, 5, C.plankHi); p(14, 9, 1, 5, C.plankDark);                              // its door, open
  disc(11, 19, 4, CREAM.base); ring(11, 19, 4, C.plankDark); p(11, 16, 1, 4, K.iron); p(11, 19, 2, 1, K.iron); p(9, 17, 2, 1, CREAM.hi);
  for (const [x, len] of [[7, 7], [14, 10]]) { for (let i = 0; i < len; i++) p(x, 27 + i, 1, 1, i % 2 ? K.chainDark : K.chain); p(x - 1, 27 + len, 3, 4, C.barkMid); p(x - 1, 27 + len, 1, 3, C.barkLight); p(x, 27 + len + 4, 1, 1, C.barkDeep); }
}
function drawCuckoo(t) {
  const { p } = t;
  p(1, 1, 4, 5, VELVET.hi); p(1, 1, 2, 2, '#bfe6ff'); p(4, 3, 1, 3, VELVET.base); p(2, 4, 2, 2, CREAM.base); p(3, 2, 1, 1, C.black); p(5, 2, 2, 1, C.beak); p(2, 0, 2, 1, VELVET.base);
}
// A sampler in a frame, 28 x 24 art px, from its top middle: a house, two
// trees, a row of letters, a border of crosses.
function drawSampler(t) {
  const { p } = t;
  p(0, 0, 28, 24, C.plank); p(0, 0, 28, 1, C.plankHi); p(0, 0, 1, 24, C.plankHi); p(27, 1, 1, 23, C.plankDark); p(1, 23, 27, 1, C.plankDark);
  p(2, 2, 24, 20, CREAM.base); p(2, 2, 24, 1, CREAM.hi);
  for (let x = 3; x < 25; x += 2) { p(x, 3, 1, 1, VELVET.hi); p(x, 20, 1, 1, VELVET.hi); } for (let y = 5; y < 20; y += 2) { p(3, y, 1, 1, VELVET.hi); p(24, y, 1, 1, VELVET.hi); }
  for (const x of [6, 9, 12, 15, 18, 21]) { p(x, 5, 1, 3, CREAM.ink); p(x + 1, x % 2 ? 5 : 6, 1, 1, CREAM.ink); }                           // letters
  p(11, 13, 6, 5, VELVET.base); p(10, 12, 8, 1, C.tights); p(11, 11, 6, 1, C.tights); p(12, 10, 4, 1, C.tights); p(13, 15, 2, 3, CREAM.hi); p(15, 9, 1, 2, CREAM.ink);   // the house
  for (const x of [6, 20]) { p(x, 14, 1, 4, C.barkMid); p(x - 1, 11, 3, 3, C.leaf); p(x - 1, 11, 2, 1, C.grassLight); }
  p(5, 18, 18, 1, C.grass);
}
// A lute on a ribbon, 14 x 36 art px, from its top middle.
function drawLute(t) {
  const { p, ellipse, disc } = t;
  p(6, 0, 2, 3, VELVET.base); p(5, 3, 4, 1, VELVET.hi);
  p(8, 3, 3, 4, C.plankDark); p(9, 2, 3, 2, C.plankDark); for (const y of [3, 5]) p(11, y, 2, 1, C.plankHi);                                  // the pegbox, bent back
  p(6, 6, 2, 13, C.plankDark); p(6, 6, 1, 13, C.plank);
  ellipse(7, 26, 6, 8, C.plankHi); ellipse(6, 25, 4, 6, C.dryLight); ellipse(9, 28, 3, 5, C.plankHi); p(11, 22, 2, 9, C.plank); p(4, 33, 6, 1, C.plank);
  disc(7, 24, 2, C.plankDark); p(6, 23, 1, 1, C.plank); p(4, 31, 6, 1, C.plankDark); p(7, 7, 1, 24, CREAM.hi);
}

// --- small things -----------------------------------------------------------------
// A plate on the wall, 9 x 9 art px, from its top middle.
function drawPlate(t) {
  const { p, disc, ring } = t;
  disc(4, 4, 4, CREAM.base); ring(4, 4, 4, VELVET.hi); disc(4, 4, 2, CREAM.hi); p(3, 3, 3, 3, VELVET.base); p(4, 4, 1, 1, CREAM.hi); p(2, 1, 2, 1, C.white);
}
// A likeness cut in black paper, 8 x 11 art px, from its top middle: the witch, by her hat.
function drawSilhouette(t) {
  const { p, ellipse } = t;
  ellipse(4, 5, 4, 5, BRASS.base); ellipse(4, 5, 3, 4, CREAM.base); p(1, 1, 3, 1, BRASS.hi);
  p(3, 5, 3, 3, C.black); p(2, 4, 5, 1, C.black); p(3, 3, 2, 1, C.black); p(4, 2, 1, 1, C.black); p(6, 6, 1, 1, C.black); p(3, 8, 3, 1, C.black);
}

// --- at the windows ----------------------------------------------------------------
// Curtains to the sill, 40 x 62 art px, the anchor the middle of their
// pole (the painter hangs it where the arch begins): sage cloth on wooden
// rings, drawn back and tied at the jambs, a fringe at the hem.
function drawDrapes(t) {
  const { p } = t;
  p(0, 0, 40, 2, C.plank); p(0, 0, 40, 1, C.plankHi); p(0, 0, 1, 3, C.plankDark); p(39, 0, 1, 3, C.plankDark);
  for (const x of [3, 6, 9, 30, 33, 36]) p(x, 1, 2, 2, BRASS.base);
  for (const side of [0, 1]) {
    for (let y = 3; y < 60; y++) {
      const w = y < 38 ? 9 - Math.floor((y - 3) / 7) : y < 41 ? 4 : 5 + Math.min(3, Math.floor((y - 41) / 5));
      const x = side ? 39 - w : 1;
      p(x, y, w, 1, SAGE.base); p(side ? x + w - 1 : x, y, 1, 1, side ? SAGE.dark : SAGE.hi); if (w > 4) p(x + (side ? 1 : w - 2), y, 1, 1, SAGE.dark); if (w > 6) p(x + (side ? w - 3 : 2), y, 1, 1, SAGE.hi);
    }
    const x = side ? 34 : 1;
    p(x, 38, 5, 2, C.gold); p(x, 38, 5, 1, C.sun1); p(side ? x : x + 4, 40, 1, 3, C.goldDark);
    for (let i = 0; i < 8; i += 2) p((side ? 31 : 1) + i, 60, 1, 2, C.goldDark);
  }
}
// A plant in a glazed pot for a sill, 12 x 14 art px, the anchor its bottom middle.
function drawPlant(t) {
  const { p, disc } = t;
  disc(6, 5, 4, C.leaf); disc(4, 4, 2, C.moss); disc(8, 6, 2, C.grassDark); p(3, 2, 2, 1, C.grassLight); p(7, 1, 2, 2, C.grass);
  for (const [x, y] of [[2, 3], [6, 1], [9, 4], [5, 6]]) { p(x, y, 2, 2, '#a57fc4'); p(x, y, 1, 1, '#d9c8ff'); }
  p(2, 9, 8, 5, CREAM.base); p(2, 9, 8, 1, CREAM.hi); p(2, 9, 1, 5, CREAM.hi); p(9, 10, 1, 4, CREAM.shade); p(2, 11, 8, 1, VELVET.hi); p(3, 13, 6, 1, CREAM.shade);
}

// --- the walkway, and the band above it ----------------------------------------------
// The parlour's gallery, 142 x 30 art px, the anchor the middle of its
// floor line (row 14) as the other floors' are: carved boards for a
// railing, a heart cut out of every one (the wall shows through), shaped
// brackets under the floor. Darker than the panelling behind it, and no lit top to it.
function drawWalkway(t) {
  const { p, ctx } = t;
  const S = ctx.canvas.width / 142, cut = (x, y, w, h) => ctx.clearRect(x * S, y * S, w * S, h * S);
  for (let x = 6; x < 142; x += 26) { p(x, 17, 3, 11, CARVED.base); p(x + 3, 17, 6, 3, CARVED.base); p(x + 3, 20, 4, 2, CARVED.dark); p(x + 3, 22, 2, 2, CARVED.dark); p(x, 17, 9, 1, CARVED.hi); }
  p(0, 14, 142, 3, CARVED.base); p(0, 14, 142, 1, CARVED.hi); p(0, 16, 142, 1, CARVED.dark);
  p(0, 3, 142, 11, CARVED.base);
  for (let x = 0; x < 142; x += 10) {
    p(x + 9, 3, 1, 11, CARVED.dark); p(x, 3, 1, 11, CARVED.hi);
    cut(x + 2, 6, 2, 2); cut(x + 5, 6, 2, 2); cut(x + 2, 8, 5, 1); cut(x + 3, 9, 3, 1); cut(x + 4, 10, 1, 1);      // a heart
    cut(x + 4, 12, 1, 1); cut(x, 3, 1, 1); cut(x + 9, 3, 1, 1);
  }
  p(0, 1, 142, 2, CARVED.base); p(0, 1, 142, 1, SHADE.hi);
  for (let x = 0; x < 142; x += 40) { p(x, 0, 3, 14, CARVED.base); p(x, 0, 1, 14, CARVED.hi); p(x - 1, 0, 5, 1, SHADE.hi); }
}
// The painted band round the room (rooms.js `band`), 142 x 16 art px, from
// its top middle: a board with flowers and leaves painted along it between
// two lines of dots, wooden pegs under it.
function drawPainted(t) {
  const { p } = t;
  p(0, 1, 142, 12, C.plank); p(0, 1, 142, 1, C.plankHi); p(0, 12, 142, 1, C.plankDark); p(0, 0, 142, 1, C.plankDark);
  for (let x = 2; x < 142; x += 3) { p(x, 2, 1, 1, CREAM.base); p(x, 11, 1, 1, CREAM.base); }
  for (let x = 9; x < 142; x += 18) {
    const blue = (x / 18 | 0) % 2 === 0;
    p(x - 1, 5, 3, 3, blue ? VELVET.hi : CREAM.base); p(x, 4, 1, 5, blue ? VELVET.hi : CREAM.base); p(x, 6, 1, 1, C.sun2);       // a flower
    p(x - 4, 7, 3, 1, SAGE.base); p(x - 5, 6, 2, 1, SAGE.hi); p(x + 2, 7, 3, 1, SAGE.base); p(x + 4, 6, 2, 1, SAGE.hi);          // its leaves
    p(x + 8, 5, 1, 1, VELVET.base); p(x + 10, 5, 1, 1, VELVET.base); p(x + 8, 6, 3, 1, VELVET.base); p(x + 9, 7, 1, 1, VELVET.base);   // a heart between
  }
  for (let x = 8; x < 142; x += 18) { p(x, 13, 2, 3, C.plankDark); p(x, 13, 1, 2, C.plank); }
  // worn: the board's grain showing through, the paint rubbed off a petal or a dot here and there, the edges chipped
  const r = new RNG(5980);
  for (let x = r.int(0, 4); x < 140; x += r.int(4, 9)) p(x, r.int(3, 10), r.int(2, 5), 1, r.chance(0.5) ? C.plankDark : C.plankHi);
  for (let i = 9; i > 0; i--) { const x = 9 + 18 * r.int(0, 7) + r.int(-4, 4); p(x, r.int(4, 8), 1, 1, C.plank); }
  for (let i = 8; i > 0; i--) p(r.int(0, 140), r.chance(0.5) ? 1 : 12, r.int(1, 2), 1, r.chance(0.5) ? C.plankDark : C.plank);
}

// --- on the chain ----------------------------------------------------------------------
// The wagon wheel, 30 x 26 art px (the chandelier's slot: its top is row 9,
// the anchor the middle of that row): a wooden rim in iron bands on three
// chains, four candles on it, its hub and spokes under it, and hung from
// it a bunch of lavender and a heart of gingerbread. Frames 0 and 1: the
// flames; 2: out.
function drawWheelLamp(t, frame) {
  const { p, line } = t;
  line(15, 1, 3, 8, K.chainDark); line(15, 1, 27, 8, K.chainDark); p(14, 1, 2, 8, K.chain); p(14, 0, 2, 2, K.chainHi);
  line(3, 12, 13, 16, C.plankDark); line(26, 12, 16, 16, C.plankDark); p(12, 15, 6, 3, C.plank); p(12, 15, 6, 1, C.plankHi); p(13, 18, 4, 1, C.plankDark); p(14, 16, 2, 1, K.iron);
  p(6, 13, 1, 3, C.rope); p(5, 16, 3, 5, '#a57fc4'); p(5, 16, 1, 4, '#d9c8ff'); p(6, 21, 1, 2, C.leaf);
  p(23, 13, 1, 4, C.rope); p(21, 17, 2, 2, C.fur); p(24, 17, 2, 2, C.fur); p(21, 18, 5, 2, C.fur); p(22, 20, 3, 1, C.fur); p(23, 21, 1, 1, C.furDark); p(21, 17, 1, 1, C.furHi); p(22, 19, 3, 1, CREAM.hi);
  p(1, 9, 28, 4, C.plank); p(0, 9, 30, 1, C.plankHi); p(1, 12, 28, 1, C.plankDark); for (const x of [6, 14, 22]) { p(x, 9, 2, 4, K.chain); p(x, 9, 2, 1, K.chainHi); }
  [3, 10, 18, 25].forEach((x, i) => {
    p(x, 6, 2, 3, K.candle); p(x, 6, 1, 3, C.white);
    if (frame === 2) { p(x, 5, 1, 1, K.iron); return; }
    const up = (frame + i) % 2;
    p(x, 4 - up, 2, 2 + up, C.flame2); p(x + (up ? 1 : 0), 3 - up, 1, 1, C.flame3); p(x, 5, 1, 1, C.flame1);
  });
}
// The cushion, 26 x 26 art px (the bell's slot: he lands on row 1, the
// anchor the middle of that row): fat, of blue velvet, gold cord round it
// and a tassel at each corner, on a small wooden seat on the chain. Frame
// 1: pressed flat, its tassels flung up.
function drawCushion(t, frame) {
  const { p } = t;
  const rows = frame
    ? [[2, 23], [0, 25], [0, 25], [1, 24]]
    : [[6, 19], [3, 22], [2, 23], [1, 24], [0, 25], [0, 25], [0, 25], [1, 24], [2, 23]];
  const top = frame ? 6 : 1;
  rows.forEach(([x0, x1], i) => {
    const y = top + i, w = x1 - x0 + 1;
    p(x0, y, w, 1, VELVET.base); p(x0, y, Math.round(w * 0.3), 1, VELVET.hi); p(x1 - Math.round(w * 0.22) + 1, y, Math.round(w * 0.22), 1, VELVET.dark);
  });
  const mid = top + Math.floor(rows.length / 2);
  p(1, mid, 24, 1, C.gold); p(1, mid, 8, 1, C.sun1); p(12, mid - (frame ? 1 : 2), 2, 2, C.gold); p(12, mid - (frame ? 1 : 2), 1, 1, C.sun1);      // the cord, a button
  if (!frame) { p(8, 2, 5, 1, '#8fb4f0'); p(5, 3, 3, 1, '#8fb4f0'); }
  for (const x of [0, 24]) { const y = frame ? top - 4 : top + rows.length - 2; p(x, y, 2, 4, C.gold); p(x, y, 1, 4, C.sun1); p(x, y + (frame ? 0 : 3), 2, 1, C.goldDark); }
  p(0, 10, 26, 3, C.plank); p(0, 10, 26, 1, C.plankHi); p(0, 12, 26, 1, C.plankDark); p(11, 13, 4, 3, C.plankDark); p(11, 13, 2, 1, C.plank); p(12, 16, 2, 2, K.chain);
}
// What hangs under a ledge in here (world.js; the anchor the slab's
// underside): a ball of wool on its thread, 6 x 12 art px.
function drawUnder(t) {
  const { p, disc } = t;
  p(3, 0, 1, 6, CREAM.base); disc(3, 8, 2, VELVET.hi); p(2, 7, 2, 1, '#bfe6ff'); p(4, 9, 1, 1, VELVET.base); p(1, 8, 4, 1, VELVET.base); p(5, 10, 1, 2, CREAM.base);
}

const RECEDE = { stove: 0.24, armchair: 0.26, clock: 0.14, pendulum: 0.1, spinning: 0.12, wheel: 0.12, cuckooClock: 0.2, cuckoo: 0.1, sampler: 0.26, lute: 0.1, plate: 0.2, silhouette: 0.2, drapes: 0.24, plant: 0.2, walkway: 0.16, band: 0.3 };

export function buildParlour() {
  const top = { ax: 0.5, ay: 0 };
  const art = {
    cladding: buildCladding(paintPanels),
    stove: makeSprite(36, 56, drawStove, top),
    armchair: makeSprite(40, 42, drawArmchair, top),
    clock: makeSprite(22, 60, drawClock, top),
    pendulum: makeSprite(5, 18, drawPendulum, { ax: 0.5, ay: 0 }),
    spinning: makeSprite(38, 40, drawSpinning, top),
    wheel: makeSprite(23, 23, drawWheel, { ax: 0.5, ay: 0.5 }),
    cuckooClock: makeSprite(22, 42, drawCuckooClock, top),
    cuckoo: makeSprite(7, 6, drawCuckoo, { ax: 0.5, ay: 1 }),
    sampler: makeSprite(28, 24, drawSampler, top),
    lute: makeSprite(14, 36, drawLute, top),
    plate: makeSprite(9, 9, drawPlate, top),
    silhouette: makeSprite(9, 11, drawSilhouette, top),
    drapes: makeSprite(40, 62, drawDrapes, top),
    plant: makeSprite(12, 14, drawPlant, { ax: 0.5, ay: 1 }),
    walkway: makeSprite(142, 30, drawWalkway, undefined, { axPx: 71 * 4, ayPx: 14 * 4 }),
    band: makeSprite(142, 16, drawPainted, top),
    lamp: [0, 1, 2].map((f) => makeSprite(30, 26, (t) => drawWheelLamp(t, f), undefined, { axPx: 15 * 4, ayPx: 9 * 4 })),
    spring: [0, 1].map((f) => makeSprite(26, 26, (t) => drawCushion(t, f), undefined, { axPx: 13 * 4, ayPx: 1 * 4 })),
    under: makeSprite(6, 12, drawUnder, top),
  };
  for (const [key, k] of Object.entries(RECEDE)) for (const sp of [].concat(art[key])) recede(sp, k, PANEL.base);
  return art;
}
