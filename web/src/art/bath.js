import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';
import { RNG } from '../util.js';
import { STONEWORK as K, SHADE, recede, buildCladding } from './interior.js';

// The bath, one of the witch's own rooms above the belfry (rooms.js), and
// one of the two light ones: its wall is tiled. A copper tub full of foam
// with a duck on it, a washstand with a jug and a looking glass, the
// boiler, a folding screen with her dress thrown over it and her hat on
// its post; towels on a rail, the brushes, a shelf of bath salts; a band
// of blue and white tiles round the room, a white iron railing, a lace
// half curtain in every window. What rides on the chain is a brass hoop
// with three lamps of milk glass; the room's spring is a great rubber
// duck in a basin, which squeaks (it looks it, at least).
//
// The tiles are light but not white: a step under the pale stone he
// stands on, and cool where that is warm, so that a ledge is still the
// brightest thing before them. Copper and brass are the room's metals;
// nothing is red. What stands at the wall steps back toward the tiles,
// not toward the tower's stone (interior.js recede).

export const TILE = { hi: '#bcd8de', base: '#8fb3bf', shade: '#7ea3b0', grout: '#6a909d', blue: '#3f6fb0', blueHi: '#79a6e0' };
const COPPER = { hi: '#ffc892', base: '#d98a4c', shade: '#a85f33', dark: '#6e3c24' };
const ENAMEL = { hi: C.white, base: '#eef2f0', shade: '#c9d6d8', dark: '#9fb2b8' };
const BRASS = { hi: K.bellHi, base: K.bell, shade: K.bellShade, dark: K.bellDark };
const TOWEL = { hi: C.white, base: '#f1ede4', shade: '#d3ccc0', stripe: C.tunicHi, lilac: '#c9a8e6', lilacDark: '#a57fc4' };
const DUCK = { hi: C.sun1, base: C.sun2, shade: C.braidShade, beak: C.sun3, beakDark: '#d9701a' };
const GLASS = { hi: '#e6f4ff', base: '#a9c2d4', shade: '#7896ae' };
const IRON = { hi: '#e9f0f2', base: '#c6d4d8', dark: '#93a8b0' };      // the railing: iron painted white
export const BATH_LOOK = { lampLight: '#fff2cf', fireLight: '#ffac5c', water: '#bfe6ff', steam: '#ffffff' };

// --- the tiles -----------------------------------------------------------------------
// Square tiles, 12 art px, in three tones by a seed, a glint along the top
// of each, and one in nine with a small blue picture on it.
const MOTIFS = [
  ['..x..', '.xxx.', 'xxoxx', '.xxx.', '..x..'],
  ['.....', 'x.xx.', 'xxxxo', 'x.xx.', '.....'],
  ['..x..', '..xx.', '..x..', 'xxxxx', '.xxx.'],
  ['x...x', '.x.x.', '..o..', '.x.x.', 'x...x'],
];
function paintTiles(t, w, h, x0, y0, seed) {
  const { p } = t;
  const r = new RNG(5700 + seed * 13);
  p(0, 0, w, h, TILE.grout);
  for (let cy = Math.floor(y0 / 12) * 12; cy < y0 + h; cy += 12) {
    for (let cx = Math.floor((x0 + 3) / 12) * 12 - 3; cx < x0 + w; cx += 12) {
      const s = r.next(), x = cx - x0, y = cy - y0, last = x0 > 0 && cx + 12 >= x0 + w;      // (the window's column ends in a tile, not in grout)
      const fw = last ? 12 : 11;
      p(x, y, fw, 11, s < 0.2 ? TILE.shade : TILE.base); p(x, y, fw, 1, TILE.hi);
      if (s > 0.86) { p(x, y, 2, 3, TILE.hi); p(x + 2, y + 1, 1, 1, TILE.hi); }                  // the glaze catching the light
      if (s > 0.4 && s < 0.51) MOTIFS[Math.floor(s * 1000) % MOTIFS.length].forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] !== '.') p(x + 3 + i, y + 3 + j, 1, 1, row[i] === 'o' ? TILE.blueHi : TILE.blue); });
    }
  }
}

// --- on the walkway ------------------------------------------------------------
// The tub, 42 x 36 art px, from its top middle: copper, on brass claws,
// foam heaped over its rim, a tap at its foot end, a towel over its head
// end, her slippers before it. The duck on the foam is drawn apart (`duckling`).
function drawTub(t) {
  const { p, disc } = t;
  // the tap
  p(37, 3, 2, 10, BRASS.shade); p(37, 3, 1, 10, BRASS.hi); p(33, 4, 5, 2, BRASS.base); p(33, 4, 5, 1, BRASS.hi); p(33, 6, 2, 2, BRASS.shade); p(36, 1, 4, 2, BRASS.base); p(36, 1, 4, 1, BRASS.hi);
  // foam: heaped, lit on top
  for (const [x, y, r] of [[9, 9, 4], [15, 7, 4], [21, 8, 5], [28, 9, 4], [33, 10, 3], [12, 11, 3], [25, 11, 4], [18, 11, 3]]) disc(x, y, r, ENAMEL.shade);
  for (const [x, y, r] of [[9, 8, 3], [15, 6, 3], [21, 7, 4], [28, 8, 3], [33, 10, 2], [12, 10, 2], [25, 10, 3]]) disc(x, y, r, ENAMEL.base);
  for (const [x, y] of [[8, 6], [14, 4], [20, 4], [27, 6], [22, 6]]) p(x, y, 2, 1, ENAMEL.hi);
  // the tub: higher at the head end
  const rows = [[2, 39], [2, 39], [3, 39], [3, 38], [3, 38], [4, 38], [4, 37], [5, 37], [5, 36], [6, 36], [7, 35], [8, 34], [10, 32], [12, 30]];
  rows.forEach(([x0, x1], i) => { const y = 14 + i; p(x0, y, x1 - x0 + 1, 1, COPPER.base); p(x0, y, 3, 1, COPPER.hi); p(x1 - 4, y, 5, 1, COPPER.shade); });
  p(1, 12, 40, 2, COPPER.base); p(1, 12, 40, 1, COPPER.hi); p(39, 13, 2, 1, COPPER.shade); p(1, 10, 3, 2, COPPER.base); p(1, 10, 3, 1, COPPER.hi);
  p(8, 16, 14, 1, COPPER.hi); p(7, 17, 2, 5, COPPER.hi); p(12, 27, 19, 1, COPPER.dark);
  // the claws
  for (const x of [7, 31]) { p(x, 28, 4, 4, BRASS.base); p(x, 28, 1, 4, BRASS.hi); p(x - 1, 32, 6, 2, BRASS.shade); p(x - 1, 32, 2, 1, BRASS.hi); }
  // the towel over the head end
  p(0, 11, 6, 13, TOWEL.base); p(0, 11, 6, 1, TOWEL.hi); p(0, 11, 1, 13, TOWEL.hi); p(5, 12, 1, 12, TOWEL.shade); p(0, 20, 6, 1, TOWEL.stripe); p(0, 22, 6, 1, TOWEL.stripe); for (const x of [0, 2, 4]) p(x, 24, 1, 2, TOWEL.shade);
  // her slippers
  for (const x of [16, 22]) { p(x, 33, 5, 2, C.tights); p(x, 33, 5, 1, TOWEL.lilac); p(x + 3, 32, 2, 1, C.tights); p(x + 4, 32, 1, 1, C.gold); }
}
// The duck that rides the foam, 7 x 6 art px, the anchor its bottom middle: it faces right.
function drawDuckling(t) {
  const { p } = t;
  p(0, 3, 6, 3, DUCK.base); p(1, 2, 3, 1, DUCK.base); p(0, 3, 3, 1, DUCK.hi); p(4, 5, 2, 1, DUCK.shade); p(0, 2, 1, 1, DUCK.shade);
  p(3, 0, 3, 3, DUCK.base); p(3, 0, 2, 1, DUCK.hi); p(5, 1, 1, 1, C.black); p(6, 2, 1, 1, DUCK.beak);
}
// The washstand, 30 x 48 art px, from its top middle: a looking glass on
// its post, a jug in its bowl, the soap; a cupboard under a marble slab,
// a towel on the bar at its side.
function drawWashstand(t) {
  const { p, disc, ring } = t;
  disc(16, 8, 7, BRASS.shade); ring(16, 8, 7, BRASS.base); disc(16, 8, 5, GLASS.base); disc(15, 7, 3, GLASS.hi); p(18, 10, 2, 2, GLASS.shade); p(13, 5, 3, 1, C.white); p(12, 6, 1, 2, C.white);
  p(15, 15, 2, 5, BRASS.shade); p(15, 15, 1, 5, BRASS.hi);
  // the jug in its bowl
  p(2, 16, 11, 3, ENAMEL.base); p(2, 16, 11, 1, ENAMEL.hi); p(3, 19, 9, 1, ENAMEL.shade); p(3, 17, 9, 1, TILE.blue);
  p(5, 8, 5, 8, ENAMEL.base); p(5, 8, 1, 8, ENAMEL.hi); p(9, 9, 1, 7, ENAMEL.shade); p(6, 7, 3, 1, ENAMEL.base); p(4, 7, 1, 1, ENAMEL.base); p(10, 9, 1, 1, ENAMEL.shade); p(11, 10, 1, 3, ENAMEL.shade); p(10, 13, 1, 1, ENAMEL.shade); p(6, 11, 3, 2, TILE.blue);
  // the soap in its dish, a tooth glass
  p(21, 18, 6, 2, ENAMEL.shade); p(21, 18, 6, 1, ENAMEL.base); p(22, 16, 4, 2, TOWEL.lilac); p(22, 16, 4, 1, C.white);
  p(27, 14, 2, 6, GLASS.base); p(27, 14, 1, 6, GLASS.hi); p(28, 11, 1, 4, C.plank);
  // the slab, the cupboard
  p(0, 20, 30, 3, ENAMEL.base); p(0, 20, 30, 1, ENAMEL.hi); p(0, 22, 30, 1, ENAMEL.dark); p(8, 21, 5, 1, ENAMEL.shade); p(18, 21, 7, 1, ENAMEL.shade);
  p(1, 23, 24, 22, C.plank); p(1, 23, 1, 22, C.plankHi); p(23, 23, 2, 22, C.plankDark); p(1, 44, 24, 1, C.plankDark);
  for (const x of [3, 14]) { p(x, 26, 9, 16, C.plankDark); p(x + 1, 27, 7, 14, C.plank); p(x + 1, 27, 7, 1, C.plankHi); p(x === 3 ? x + 7 : x + 1, 33, 1, 2, BRASS.hi); }
  p(2, 45, 2, 3, C.plankDark); p(21, 45, 2, 3, C.plankDark);
  // the towel on its bar
  p(25, 25, 5, 1, BRASS.base); p(26, 26, 4, 15, TOWEL.base); p(26, 26, 1, 15, TOWEL.hi); p(29, 27, 1, 14, TOWEL.shade); p(26, 36, 4, 1, TOWEL.stripe); p(26, 38, 4, 1, TOWEL.stripe);
}
// The boiler, 28 x 52 art px, from its top middle: a copper drum on an
// iron stove, its pipe up the wall, a gauge, a tap. The painter lights
// the fire behind its door (BOILER_FIRE) and lets it steam.
export const BOILER_FIRE = { x: 14, y: 44 };
function drawBoiler(t) {
  const { p, disc, ring } = t;
  p(12, 0, 4, 13, COPPER.shade); p(12, 0, 1, 13, COPPER.hi); p(15, 0, 1, 13, COPPER.dark); p(11, 5, 6, 1, COPPER.dark);
  [[9, 18], [7, 20], [6, 21], [5, 22]].forEach(([x0, x1], i) => { p(x0, 13 + i, x1 - x0 + 1, 1, COPPER.base); p(x0, 13 + i, 3, 1, COPPER.hi); p(x1 - 2, 13 + i, 3, 1, COPPER.shade); });
  p(5, 17, 18, 21, COPPER.base); p(5, 17, 2, 21, COPPER.shade); p(7, 17, 3, 21, COPPER.hi); p(19, 17, 4, 21, COPPER.shade); p(22, 17, 1, 21, COPPER.dark);
  for (const y of [19, 28, 36]) { p(5, y, 18, 1, COPPER.dark); for (const x of [8, 12, 16, 20]) p(x, y, 1, 1, COPPER.hi); }
  disc(15, 24, 3, ENAMEL.base); ring(15, 24, 3, BRASS.shade); p(15, 22, 1, 3, K.iron); p(16, 24, 1, 1, K.iron);                 // the gauge
  p(23, 31, 4, 2, BRASS.base); p(23, 31, 4, 1, BRASS.hi); p(26, 33, 2, 3, BRASS.shade); p(25, 29, 2, 2, BRASS.hi);             // the tap
  // the stove under it
  p(3, 38, 22, 11, K.iron); p(3, 38, 22, 1, K.ironHi); p(3, 38, 1, 11, K.ironHi); p(23, 39, 2, 10, K.wallMortar);
  p(9, 40, 11, 8, K.frameDark); disc(14, 41, 4, K.frameDark); p(10, 41, 9, 6, '#221e30'); p(11, 43, 7, 4, C.flame3); p(12, 44, 5, 3, C.flame2); p(13, 45, 2, 2, C.flame1);
  for (const x of [10, 14, 18]) p(x, 41, 1, 6, K.iron);                                                                         // the bars of its door
  p(2, 49, 24, 1, K.ironHi); p(4, 50, 3, 2, K.iron); p(21, 50, 3, 2, K.iron);
}
// The screen, 36 x 54 art px, from its top middle: three leaves with
// herons and reeds painted on them, her dress thrown over one, her striped
// stockings over another, her hat on the post.
function drawScreen(t) {
  const { p, line } = t;
  [[1, 6], [13, 4], [25, 6]].forEach(([x, top], i) => {
    p(x, top, 11, 46 - (top - 4), C.plank); p(x, top, 11, 1, C.plankHi); p(x, top, 1, 46, C.plankHi); p(x + 10, top + 1, 1, 45, C.plankDark);
    p(x + 1, top + 2, 9, 42, K.candle); p(x + 1, top + 2, 9, 1, C.white); p(x + 9, top + 3, 1, 41, '#d8c9a0');
    // reeds, water, a heron on the middle leaf
    for (const [rx, h] of [[2, 12], [4, 8], [7, 14]]) { p(x + rx, top + 44 - h, 1, h - 3, C.leaf); p(x + rx, top + 43 - h, 1, 2, C.barkMid); }
    p(x + 1, top + 41, 9, 1, TILE.blueHi); p(x + 2, top + 42, 7, 1, TILE.blue); p(x + 1, top + 43, 9, 1, TILE.blueHi);
    if (i === 1) { p(x + 4, top + 22, 3, 5, C.white); p(x + 6, top + 18, 1, 5, C.white); p(x + 6, top + 17, 2, 1, C.white); p(x + 8, top + 17, 1, 1, C.beak); p(x + 4, top + 27, 1, 6, C.barkMid); p(x + 6, top + 27, 1, 6, C.barkMid); p(x + 3, top + 23, 1, 3, TILE.shade); }
    else p(x + 3 + i, top + 8, 3, 2, i ? TILE.blueHi : C.sun2);                                     // the sun on one, a cloud on the other
    p(x + 1, 50, 2, 3, C.plankDark); p(x + 8, 50, 2, 3, C.plankDark);
  });
  // her dress over the first leaf
  p(0, 4, 13, 4, C.witchDress); p(0, 4, 13, 1, C.witchDressHi); p(1, 8, 9, 16, C.witchDress); p(1, 8, 2, 16, C.witchDressHi); p(8, 9, 2, 15, C.witchHat); p(2, 24, 3, 2, C.witchDress); p(6, 24, 3, 3, C.witchDress); p(4, 12, 2, 1, C.gold);
  // her stockings over the third
  for (const [x, len] of [[27, 15], [31, 12]]) { for (let i = 0; i < len; i++) p(x, 5 + i, 2, 1, i % 4 < 2 ? TOWEL.lilacDark : TOWEL.hi); p(x, 5 + len, 3, 2, TOWEL.lilacDark); }
  // her hat on the post
  p(21, 3, 9, 2, C.witchHat); p(21, 3, 9, 1, C.witchDressHi); line(23, 2, 25, -1, C.witchHat, 2); p(23, 2, 5, 1, C.goldDark); p(25, 2, 1, 1, C.gold); p(26, 0, 2, 1, C.witchHat);
}

// --- high on the wall ------------------------------------------------------------
// Towels on a brass rail, 34 x 28 art px, from its top middle.
function drawTowelRail(t) {
  const { p } = t;
  p(0, 1, 34, 2, BRASS.base); p(0, 1, 34, 1, BRASS.hi); p(0, 0, 2, 4, BRASS.shade); p(32, 0, 2, 4, BRASS.shade);
  // white with blue stripes; lilac; a waffle one
  p(3, 2, 9, 20, TOWEL.base); p(3, 2, 9, 1, TOWEL.hi); p(3, 2, 2, 20, TOWEL.hi); p(10, 3, 2, 19, TOWEL.shade); for (const y of [15, 17, 19]) p(3, y, 9, 1, TOWEL.stripe); for (let x = 3; x < 12; x += 2) p(x, 22, 1, 2, TOWEL.shade);
  p(14, 2, 7, 15, TOWEL.lilac); p(14, 2, 7, 1, C.white); p(14, 2, 1, 15, '#e3d6ff'); p(19, 3, 2, 14, TOWEL.lilacDark); p(14, 14, 7, 1, C.white);
  p(23, 2, 9, 23, TOWEL.base); p(23, 2, 2, 23, TOWEL.hi); p(30, 3, 2, 22, TOWEL.shade); for (let y = 5; y < 24; y += 3) for (let x = 25; x < 30; x += 3) p(x, y, 1, 1, TOWEL.shade); p(23, 25, 9, 1, TOWEL.shade); p(23, 22, 9, 1, TILE.blue);
}
// The brushes, 30 x 32 art px, from its top middle: a board with a long
// back brush, a sponge on its cord, a wooden dipper and her bath cap.
function drawBrushes(t) {
  const { p, disc } = t;
  p(0, 0, 30, 4, C.plank); p(0, 0, 30, 1, C.plankHi); p(0, 3, 30, 1, C.plankDark); for (const x of [4, 12, 19, 26]) { p(x, 2, 2, 2, BRASS.base); p(x, 2, 1, 1, BRASS.hi); }
  p(4, 4, 2, 16, C.plank); p(4, 4, 1, 16, C.plankHi); p(2, 20, 6, 9, C.plankHi); p(2, 20, 1, 9, C.white); p(7, 21, 1, 8, C.plank); for (let y = 21; y < 29; y += 2) p(0, y, 2, 1, C.dryLight);       // the back brush, its bristles
  p(12, 4, 1, 5, C.rope); disc(13, 13, 4, DUCK.base); disc(12, 12, 2, DUCK.hi); for (const [x, y] of [[11, 14], [14, 11], [15, 14], [13, 16]]) p(x, y, 1, 1, DUCK.shade);                              // the sponge
  p(19, 4, 2, 12, C.plank); p(19, 4, 1, 12, C.plankHi); p(17, 16, 7, 6, C.plank); p(17, 16, 7, 1, C.plankHi); p(22, 17, 2, 5, C.plankDark); p(18, 17, 4, 1, '#221e30');                                 // the dipper
  p(24, 5, 6, 5, TOWEL.lilac); p(24, 5, 6, 1, C.white); p(23, 9, 8, 2, TOWEL.lilac); for (let x = 23; x < 31; x += 2) p(x, 11, 1, 1, TOWEL.lilacDark); p(29, 6, 1, 4, TOWEL.lilacDark);              // the cap, frilled
}
// The shelf of bath salts, 32 x 22 art px, from its top middle: jars and
// bottles, a pile of soaps, a fern in a pot.
function drawSalts(t) {
  const { p, disc } = t;
  const jar = (x, w, h, c, hi) => { p(x, 15 - h, w, h, GLASS.base); p(x + 1, 17 - h, w - 2, h - 2, c); p(x, 15 - h, 1, h, GLASS.hi); p(x + 1, 17 - h, 1, h - 3, hi); p(x, 14 - h, w, 1, C.plank); };
  jar(2, 5, 8, TILE.blue, TILE.blueHi); jar(8, 4, 11, TOWEL.lilacDark, TOWEL.lilac); jar(13, 5, 7, C.sun2, C.sun1);
  [[19, 13, TOWEL.lilac], [20, 11, ENAMEL.base], [19, 9, '#bfe6ff']].forEach(([x, y, c]) => { p(x, y, 5, 2, c); p(x, y, 5, 1, C.white); });                                                             // soaps
  p(26, 11, 5, 4, ENAMEL.base); p(26, 11, 5, 1, ENAMEL.hi); p(26, 13, 5, 1, TILE.blue); disc(28, 7, 3, C.leaf); p(26, 5, 2, 2, C.moss); p(29, 4, 2, 3, C.grass); p(27, 6, 1, 1, C.grassLight); p(25, 9, 1, 3, C.grassDark); p(31, 8, 1, 3, C.leaf);
  p(0, 15, 32, 2, GLASS.base); p(0, 15, 32, 1, GLASS.hi); p(3, 17, 2, 4, BRASS.shade); p(27, 17, 2, 4, BRASS.shade); p(3, 17, 1, 3, BRASS.hi); p(27, 17, 1, 3, BRASS.hi);
}

// --- small things -----------------------------------------------------------------
// A sponge on a cord, 8 x 13 art px, from its top middle.
function drawSponge(t) {
  const { p, disc } = t;
  p(3, 0, 2, 1, BRASS.base); p(4, 1, 1, 4, C.rope);
  disc(4, 8, 3, DUCK.base); p(1, 6, 6, 5, DUCK.base); p(1, 6, 3, 2, DUCK.hi); p(5, 9, 2, 3, DUCK.shade); for (const [x, y] of [[2, 9], [4, 7], [5, 10], [3, 11]]) p(x, y, 1, 1, DUCK.shade);
}
// The soap in a dish on a bracket, 10 x 9 art px, from its top middle: a bubble or two on it.
function drawSoap(t) {
  const { p } = t;
  p(2, 3, 6, 3, TOWEL.lilac); p(2, 3, 6, 1, C.white); p(7, 4, 1, 2, TOWEL.lilacDark); p(3, 1, 2, 2, ENAMEL.hi); p(6, 2, 1, 1, ENAMEL.hi);
  p(0, 6, 10, 2, ENAMEL.base); p(0, 6, 10, 1, ENAMEL.hi); p(1, 8, 8, 1, ENAMEL.dark); p(4, 8, 2, 1, BRASS.shade);
}

// --- at the windows ----------------------------------------------------------------
// A half curtain of lace, 30 x 30 art px, the anchor its bottom middle (the
// sill): on a brass rod across the window, a scalloped hem, holes worked
// into it in rows (what is behind shows through them).
function drawLace(t) {
  const { p, ctx } = t;
  const S = ctx.canvas.width / 30;
  p(0, 0, 30, 2, BRASS.base); p(0, 0, 30, 1, BRASS.hi);
  for (let x = 0; x < 30; x++) { const u = (x % 6) / 5, len = 25 + Math.round(Math.sin(u * Math.PI) * 2); p(x, 2, 1, len, x % 6 === 0 ? ENAMEL.shade : ENAMEL.base); p(x, 2 + len, 1, 1, ENAMEL.dark); }
  p(0, 2, 30, 1, ENAMEL.hi);
  for (let y = 5; y < 24; y += 4) for (let x = (y % 8 === 5 ? 2 : 5); x < 29; x += 6) { ctx.clearRect(x * S, y * S, S, 2 * S); ctx.clearRect((x - 1) * S, (y + 1) * S, 3 * S, S); }
  for (let x = 3; x < 30; x += 6) ctx.clearRect(x * S, 25 * S, S, S);
}

// --- the walkway, and the band above it ----------------------------------------------
// The bath's walkway, 142 x 30 art px, the anchor the middle of its floor
// line (row 14) as the other floors' are: a duckboard on iron brackets, and
// a railing of iron painted white, a curl in every bay and a ball on every
// post. The boards are in shade and there is no lit top to it.
function drawWalkway(t) {
  const { p, ring } = t;
  for (let x = 6; x < 142; x += 24) { p(x, 17, 2, 10, IRON.dark); for (let i = 0; i < 8; i++) p(x + 2 + i, 25 - i, 1, 2, IRON.dark); p(x + 5, 21, 2, 2, IRON.base); }
  p(0, 14, 142, 3, SHADE.base); p(0, 14, 142, 1, SHADE.hi); p(0, 16, 142, 1, SHADE.deep);
  for (let x = 4; x < 142; x += 6) p(x, 14, 1, 3, SHADE.deep);
  for (let x = 3; x < 142; x += 17) {
    if (x + 17 < 142) { ring(x + 6, 6, 3, IRON.base); ring(x + 12, 10, 3, IRON.base); p(x + 9, 7, 1, 3, IRON.base); }
    p(x, 2, 2, 12, IRON.base); p(x, 2, 1, 12, IRON.hi); p(x, 0, 2, 2, IRON.hi); p(x - 1, 1, 4, 1, IRON.base);
  }
  p(0, 3, 142, 1, IRON.hi); p(0, 4, 142, 1, IRON.dark); p(0, 13, 142, 1, IRON.dark);
}
// The frieze round the room (rooms.js `band`), 142 x 16 art px, from its
// top middle: white tiles with a wave running through them in blue between
// two blue lines, a fish leaping here and there, brass hooks under it.
function drawFrieze(t) {
  const { p } = t;
  p(0, 0, 142, 13, ENAMEL.base); p(0, 0, 142, 1, ENAMEL.hi); p(0, 1, 142, 2, TILE.blue); p(0, 1, 142, 1, TILE.blueHi); p(0, 11, 142, 2, TILE.blue); p(0, 13, 142, 1, TILE.grout);
  for (let x = 0; x < 142; x += 12) p(x + 11, 3, 1, 8, ENAMEL.shade);
  for (let x = 0; x < 142; x++) { const y = 7 + Math.round(Math.sin(x / 12 * Math.PI * 2) * 2); p(x, y, 1, 1, TILE.blue); if (x % 12 === 3) p(x, y - 1, 2, 1, TILE.blueHi); }
  for (const x of [29, 77, 113]) { p(x, 4, 4, 2, TILE.blue); p(x - 1, 3, 1, 1, TILE.blue); p(x - 1, 6, 1, 1, TILE.blue); p(x + 4, 4, 1, 1, TILE.blueHi); p(x + 3, 4, 1, 1, ENAMEL.hi); }
  for (let x = 10; x < 142; x += 20) { p(x, 13, 2, 2, BRASS.base); p(x, 13, 1, 1, BRASS.hi); p(x + 1, 15, 1, 1, BRASS.shade); }
}

// --- on the chain ----------------------------------------------------------------------
// The lamp, 30 x 26 art px (the chandelier's slot: its top is row 9, the
// anchor the middle of that row): a brass hoop on three chains with three
// lamps of milk glass, and under it a sponge, a brush and a small duck on
// their strings. Frames 0 and 1: the lamps' light breathes; 2: out.
function drawLamp(t, frame) {
  const { p, line, disc } = t;
  line(15, 1, 3, 8, K.chainDark); line(15, 1, 27, 8, K.chainDark); p(14, 1, 2, 8, K.chain); p(14, 0, 2, 2, K.chainHi);
  p(5, 12, 1, 3, C.rope); disc(5, 17, 2, DUCK.base); p(4, 16, 2, 1, DUCK.hi); p(6, 18, 1, 1, DUCK.shade);                                    // a sponge
  p(12, 12, 1, 2, C.rope); p(11, 14, 3, 7, C.plankHi); p(11, 14, 1, 7, C.white); p(13, 15, 1, 6, C.plank); p(10, 16, 1, 1, C.dryLight); p(10, 18, 1, 1, C.dryLight);   // a brush
  p(19, 12, 1, 5, C.rope); p(17, 18, 5, 3, DUCK.base); p(17, 18, 2, 1, DUCK.hi); p(20, 16, 2, 2, DUCK.base); p(21, 16, 1, 1, C.black); p(22, 17, 1, 1, DUCK.beak);   // a duck
  p(25, 12, 1, 2, C.rope); p(24, 14, 3, 6, TOWEL.base); p(24, 14, 1, 6, TOWEL.hi); p(24, 18, 3, 1, TOWEL.stripe);                            // a flannel
  p(1, 9, 28, 3, BRASS.base); p(0, 9, 30, 1, BRASS.hi); p(1, 11, 28, 1, BRASS.dark); for (const x of [7, 15, 22]) p(x, 10, 1, 1, BRASS.dark);
  [3, 13, 23].forEach((x, i) => {
    p(x + 1, 7, 2, 2, BRASS.shade);
    if (frame === 2) { disc(x + 2, 4, 2, GLASS.shade); p(x + 1, 3, 1, 1, GLASS.base); return; }
    disc(x + 2, 4, 2, C.sun1); p(x + 1, 3, 2, 2, C.white); if ((frame + i) % 2) p(x + 3, 5, 1, 1, C.sun2);
  });
}
// The duck, 26 x 26 art px (the bell's slot: he lands on row 1, the anchor
// the middle of that row): a great rubber duck, mostly head, up to its neck
// in the foam of a copper basin on the chain. Frame 1: pressed flat, its
// eyes wide and its beak open (it squeaks).
function drawDuck(t, frame) {
  const { p, ellipse, disc } = t;
  const cy = frame ? 10 : 8, ry = frame ? 5 : 7, rx = frame ? 12 : 10;
  ellipse(13, cy, rx, ry, DUCK.shade); ellipse(12, cy - 1, rx - 1, ry - 1, DUCK.base); ellipse(10, cy - 2, rx - 5, Math.max(1, ry - 4), DUCK.hi);
  if (frame) {
    for (const x of [7, 16]) { p(x, cy - 3, 3, 3, C.eyeWhite); p(x + 1, cy - 2, 1, 2, C.black); }
    p(10, cy, 6, 2, DUCK.beak); p(10, cy, 6, 1, C.sun1); p(11, cy + 2, 4, 2, DUCK.beakDark); p(10, cy + 4, 6, 1, DUCK.beak);
  } else {
    for (const x of [8, 16]) { p(x, cy - 2, 2, 3, C.black); p(x, cy - 2, 1, 1, C.eyeWhite); }
    p(10, cy + 1, 6, 2, DUCK.beak); p(10, cy + 1, 6, 1, C.sun1); p(11, cy + 3, 4, 1, DUCK.beakDark);
    p(12, 0, 2, 1, DUCK.base); p(13, -0, 1, 1, DUCK.hi);                                                                                     // a tuft
  }
  p(6, cy + 2, 2, 1, C.cheek); p(18, cy + 2, 2, 1, C.cheek);
  // the foam round its neck, the basin
  for (const [x, y, r] of [[2, 15, 2], [6, 14, 3], [11, 15, 2], [15, 14, 3], [20, 15, 2], [23, 14, 2]]) { disc(x, y + 1, r, ENAMEL.shade); disc(x, y, r, ENAMEL.base); p(x - 1, y - r + 1, 2, 1, ENAMEL.hi); }
  p(1, 16, 24, 1, ENAMEL.shade);
  p(0, 17, 26, 2, COPPER.base); p(0, 17, 26, 1, COPPER.hi);
  [[1, 24], [2, 23], [3, 22], [5, 20], [7, 18]].forEach(([x0, x1], i) => { p(x0, 19 + i, x1 - x0 + 1, 1, COPPER.base); p(x0, 19 + i, 3, 1, COPPER.hi); p(x1 - 3, 19 + i, 4, 1, COPPER.shade); });
  p(11, 24, 4, 2, K.chain); p(11, 24, 2, 1, K.chainHi);
}
// A drop from the pipes, 1 x 3 art px, for the room's air.
function drawDrop(t) { const { p } = t; p(0, 0, 1, 2, '#bfe6ff'); p(0, 2, 1, 1, C.white); }
// (What hangs under a ledge in here, world.js, is the sponge on its cord again: `under`.)

const RECEDE = { tub: 0.2, duckling: 0.1, washstand: 0.3, boiler: 0.24, screen: 0.3, towelRail: 0.26, brushes: 0.34, salts: 0.3, sponge: 0.2, soap: 0.3, lace: 0.2, walkway: 0.3, band: 0.26 };

export function buildBath() {
  const top = { ax: 0.5, ay: 0 };
  const art = {
    cladding: buildCladding(paintTiles),
    tub: makeSprite(42, 36, drawTub, top),
    duckling: makeSprite(7, 6, drawDuckling, { ax: 0.5, ay: 1 }),
    washstand: makeSprite(30, 48, drawWashstand, top),
    boiler: makeSprite(28, 52, drawBoiler, top),
    screen: makeSprite(36, 54, drawScreen, top, { shift: [0, 1] }),
    towelRail: makeSprite(34, 28, drawTowelRail, top),
    brushes: makeSprite(30, 32, drawBrushes, top),
    salts: makeSprite(32, 22, drawSalts, top),
    sponge: makeSprite(8, 13, drawSponge, top),
    soap: makeSprite(10, 9, drawSoap, top),
    lace: makeSprite(30, 30, drawLace, { ax: 0.5, ay: 1 }),
    walkway: makeSprite(142, 30, drawWalkway, undefined, { axPx: 71 * 4, ayPx: 14 * 4 }),
    band: makeSprite(142, 16, drawFrieze, top),
    lamp: [0, 1, 2].map((f) => makeSprite(30, 26, (t) => drawLamp(t, f), undefined, { axPx: 15 * 4, ayPx: 9 * 4 })),
    spring: [0, 1].map((f) => makeSprite(26, 26, (t) => drawDuck(t, f), undefined, { axPx: 13 * 4, ayPx: 1 * 4 })),
    drop: makeSprite(1, 3, drawDrop, { ax: 0.5, ay: 0 }),
    under: makeSprite(8, 13, drawSponge, top),
  };
  for (const [key, k] of Object.entries(RECEDE)) for (const sp of [].concat(art[key])) recede(sp, k, TILE.base);
  return art;
}
