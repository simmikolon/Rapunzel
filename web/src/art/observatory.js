import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';
import { RNG } from '../util.js';
import { STONEWORK as K, SHADE, recede } from './interior.js';

// The observatory, the highest of the witch's own rooms (rooms.js): a
// great telescope on its tripod, an armillary sphere, a globe of the
// heavens, a desk of charts; a star chart, a mobile of sun, moon and
// planets, the moon's phases on a board, an astrolabe; a brass railing, a
// painted band of the zodiac across the wall, a pelmet of stars over every
// window and a spyglass on the sill. What rides on the chain is a brass
// hoop with two star lamps on it and the planets hung under it; the room's
// spring is the moon, asleep.
//
// Brass is the room's metal and night blue its cloth; its lights are pale,
// starlight and not a flame's. Nothing is red. What stands at the back wall
// steps back into it (interior.js recede), what he stands on stays bright.

const BRASS = { hi: K.bellHi, base: K.bell, shade: K.bellShade, dark: K.bellDark };
const NIGHT = { hi: '#6f8fdc', lit: '#4a66b0', base: '#34497a', dark: '#232f55' };
const MOON = { hi: C.white, base: K.candle, shade: '#d8c9a0', dark: '#b9a982' };
const PAPER = { hi: C.white, base: K.candle, shade: '#d8c9a0', ink: '#8a7a5a' };
const GLASS = { hi: '#e6f4ff', base: '#a9c2d4', shade: '#7896ae' };
export const OBSERVATORY_LOOK = { starLight: '#e6ecff', lampLight: '#ffe9a0' };

// A star: a plus of gold, `big` with a white heart.
function star(p, x, y, big) { p(x, y, 1, 1, C.gold); if (big) { p(x - 1, y, 3, 1, C.gold); p(x, y - 1, 1, 3, C.gold); p(x, y, 1, 1, C.white); } }
// The outline of an ellipse, point by point.
function hoop(p, cx, cy, rx, ry, color, from = 0, to = Math.PI * 2) {
  const n = Math.ceil((rx + ry) * 4);
  for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n; p(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1, color); }
}

// --- on the walkway ------------------------------------------------------------
// The telescope, 42 x 50 art px, from its top middle: a long brass tube on
// a wooden tripod, pointed up and to the RIGHT (the painter turns it toward
// the window).
function drawTelescope(t) {
  const { p, line } = t;
  // the tripod: two legs to the front, one behind
  line(21, 28, 20, 49, C.plankDark, 2); line(20, 28, 8, 49, C.plank, 2); line(22, 28, 33, 49, C.plank, 2); line(20, 28, 8, 49, C.plankHi, 1);
  p(6, 48, 5, 2, C.plankDark); p(31, 48, 5, 2, C.plankDark); p(13, 40, 16, 1, C.plankDark);
  p(18, 24, 6, 5, BRASS.shade); p(18, 24, 6, 1, BRASS.hi); p(19, 22, 4, 2, BRASS.dark);                      // the mount
  // the tube: three draws, each a little wider, the widest at the sky's end
  const seg = (x0, y0, x1, y1, w) => { line(x0, y0, x1, y1, BRASS.shade, w); line(x0, y0, x1, y1, BRASS.base, w - 1); line(x0, y0, x1, y1, BRASS.hi, 1); };
  seg(3, 29, 12, 22, 3); seg(11, 21, 25, 10, 4); seg(24, 8, 36, 0, 5);
  line(12, 21, 14, 24, BRASS.dark, 1); line(25, 9, 28, 13, BRASS.dark, 1);                                     // where the draws join
  p(37, 0, 4, 5, BRASS.dark); p(38, 1, 3, 3, GLASS.base); p(38, 1, 2, 1, GLASS.hi);                            // the lens
  p(1, 30, 3, 3, BRASS.dark); p(0, 31, 2, 2, C.plankDark);                                                    // the eyepiece
}
// The armillary sphere, 30 x 48 art px, from its top middle: brass hoops
// round a small earth, on a turned stand. The painter sends a planet round it.
export const SPHERE = { x: 15, y: 15, rx: 13, ry: 4 };       // its middle and the hoop a planet rides, art px from the sprite's top left
function drawArmillary(t) {
  const { p, disc, ring, line } = t;
  p(8, 44, 14, 4, C.plankDark); p(8, 44, 14, 1, C.plank); p(10, 42, 10, 2, C.plank); p(10, 42, 10, 1, C.plankHi);
  p(13, 31, 4, 11, C.plank); p(13, 31, 1, 11, C.plankHi); p(16, 31, 1, 11, C.plankDark); p(12, 35, 6, 2, C.plankHi); p(12, 37, 6, 1, C.plankDark);
  p(11, 28, 8, 3, BRASS.shade); p(11, 28, 8, 1, BRASS.hi);
  hoop(p, SPHERE.x, SPHERE.y, SPHERE.rx, SPHERE.ry, BRASS.dark, Math.PI, Math.PI * 2);                         // the far half of the level hoop
  line(5, 26, 25, 4, BRASS.dark, 1);                                                                         // the axis
  disc(15, 15, 3, C.tunicHi); p(13, 13, 3, 2, '#bfe6ff'); p(15, 15, 2, 2, C.grass); p(16, 17, 2, 1, C.tunicDark);
  ring(15, 15, 13, BRASS.base); hoop(p, 15, 15, 13, 13, BRASS.hi, Math.PI * 0.9, Math.PI * 1.6);
  hoop(p, 15, 15, 5, 13, BRASS.shade); hoop(p, 15, 15, 5, 13, BRASS.hi, Math.PI * 0.6, Math.PI * 1.4);
  hoop(p, SPHERE.x, SPHERE.y, SPHERE.rx, SPHERE.ry, BRASS.base, 0, Math.PI);                                   // the near half
  p(4, 26, 2, 2, BRASS.hi); p(25, 3, 2, 2, BRASS.hi); p(14, 1, 2, 2, BRASS.hi);
}
// The globe of the heavens, 28 x 42 art px, from its top middle: night
// blue with its stars, in a brass meridian, in a wooden cradle on four legs.
function drawGlobe(t) {
  const { p, disc, ring } = t;
  for (const x of [5, 21]) { p(x, 22, 2, 18, C.plank); p(x, 22, 1, 18, C.plankHi); p(x - 1, 39, 4, 3, C.plankDark); p(x - 1, 28, 4, 2, C.plankHi); }
  p(6, 33, 16, 2, C.plankDark); p(6, 33, 16, 1, C.plank);
  disc(14, 12, 10, NIGHT.base); disc(12, 10, 7, NIGHT.lit); disc(11, 8, 3, NIGHT.hi); disc(17, 16, 5, NIGHT.dark); disc(15, 13, 5, NIGHT.base);
  for (const [x, y, big] of [[9, 7, 1], [15, 6, 0], [18, 10, 1], [12, 13, 0], [8, 15, 0], [16, 17, 0], [20, 15, 0], [13, 19, 1]]) star(p, x, y, big);
  p(10, 8, 5, 1, NIGHT.hi); p(15, 7, 3, 3, NIGHT.lit);
  ring(14, 12, 11, BRASS.base); hoop(p, 14, 12, 11, 11, BRASS.hi, Math.PI * 0.9, Math.PI * 1.6);
  p(2, 20, 24, 3, C.plank); p(2, 20, 24, 1, C.plankHi); p(2, 22, 24, 1, C.plankDark);                          // the horizon ring it rests in
  p(13, 0, 2, 2, BRASS.hi); p(13, 23, 2, 3, BRASS.shade);
  // books at its foot
  [[9, 39, 10, C.tunic], [10, 37, 9, NIGHT.lit], [9, 35, 8, C.tights]].forEach(([x, y, w, c]) => { p(x, y, w, 2, c); p(x, y, w, 1, PAPER.base); p(x, y, 1, 2, C.gold); });
}
// The desk, 38 x 36 art px, from its top middle: a chart half unrolled
// over its edge, the dividers, an inkwell and its quill, a candle (the
// painter lights it), a basket of rolled charts under it.
export const DESK_CANDLE = { x: 33, y: 5 };
function drawDesk(t) {
  const { p, line } = t;
  p(0, 14, 38, 3, C.plank); p(0, 14, 38, 1, C.plankHi); p(0, 16, 38, 1, C.plankDark);
  p(2, 17, 34, 5, C.plank); p(2, 21, 34, 1, C.plankDark); p(14, 18, 10, 3, C.plankDark); p(15, 19, 8, 1, C.plank); p(18, 19, 2, 1, BRASS.hi);
  for (const x of [3, 33]) { p(x, 22, 2, 14, C.plankDark); p(x, 22, 1, 14, C.plank); }
  // the chart: night blue, hanging over the front
  p(4, 11, 16, 3, NIGHT.base); p(4, 11, 16, 1, NIGHT.lit); p(6, 14, 14, 9, NIGHT.base); p(6, 14, 1, 9, NIGHT.lit); p(19, 14, 1, 9, NIGHT.dark); p(6, 23, 14, 2, PAPER.shade); p(6, 23, 14, 1, PAPER.base);
  p(3, 10, 2, 4, PAPER.base); p(3, 10, 1, 4, PAPER.hi);
  for (const [x, y, big] of [[9, 16, 1], [13, 15, 0], [16, 18, 0], [11, 20, 0], [17, 21, 1], [8, 12, 0], [15, 12, 0]]) star(p, x, y, big);
  line(9, 16, 13, 15, PAPER.shade); line(13, 15, 16, 18, PAPER.shade); star(p, 9, 16, 1);
  // dividers, the inkwell and quill, the candle
  line(22, 13, 24, 7, BRASS.base); line(26, 13, 24, 7, BRASS.hi); p(24, 6, 1, 2, BRASS.dark);
  p(28, 11, 3, 3, K.iron); p(28, 11, 3, 1, K.ironHi); line(29, 10, 31, 4, PAPER.hi); p(31, 3, 2, 2, PAPER.hi); p(32, 2, 1, 1, PAPER.base);
  p(DESK_CANDLE.x, DESK_CANDLE.y + 3, 2, 6, PAPER.base); p(DESK_CANDLE.x, DESK_CANDLE.y + 3, 1, 6, PAPER.hi); p(DESK_CANDLE.x - 1, 12, 4, 2, BRASS.base); p(DESK_CANDLE.x - 1, 12, 4, 1, BRASS.hi);
  p(DESK_CANDLE.x, DESK_CANDLE.y, 2, 3, C.flame2); p(DESK_CANDLE.x, DESK_CANDLE.y + 1, 1, 2, C.flame1); p(DESK_CANDLE.x + 1, DESK_CANDLE.y - 1, 1, 1, C.flame3);
  // the basket of charts
  p(8, 28, 12, 8, C.broomStraw); p(8, 28, 12, 1, C.lanternHi); p(18, 29, 2, 7, C.lanternFrame); for (const x of [11, 14]) p(x, 29, 1, 7, C.lanternFrame);
  for (const [x, top, c] of [[9, 23, C.tunic], [12, 21, C.tights], [15, 24, NIGHT.lit], [17, 22, C.tunic]]) { p(x, top, 2, 28 - top, PAPER.base); p(x, top, 1, 28 - top, PAPER.hi); p(x, top + 2, 2, 1, c); }
}

// --- high on the wall ------------------------------------------------------------
// A chart of the stars, 36 x 34 art px, from the middle of its rod: the
// Plough, a crown, a small bear.
function drawStarChart(t) {
  const { p, line } = t;
  p(0, 0, 36, 2, C.plank); p(0, 0, 36, 1, C.plankHi); p(0, 0, 1, 3, C.plankDark); p(35, 0, 1, 3, C.plankDark);
  p(2, 2, 32, 29, NIGHT.base); p(2, 2, 32, 1, NIGHT.lit); p(2, 3, 2, 28, NIGHT.lit); p(31, 3, 3, 28, NIGHT.dark);
  p(4, 4, 28, 1, C.goldDark); p(4, 28, 28, 1, C.goldDark); p(4, 4, 1, 25, C.goldDark); p(31, 4, 1, 25, C.goldDark);
  const draw = (pts, close) => { for (let i = 0; i + 1 < pts.length; i++) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], NIGHT.hi); if (close) line(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[close - 1][0], pts[close - 1][1], NIGHT.hi); pts.forEach(([x, y], i) => star(p, x, y, i % 3 === 0)); };
  draw([[7, 9], [11, 8], [15, 10], [19, 11], [20, 15], [26, 15], [26, 11]], 4);       // the Plough: its shaft, its box
  draw([[8, 24], [10, 20], [13, 22], [16, 19], [18, 24]]);                          // a crown
  draw([[23, 21], [26, 23], [28, 20], [29, 25]]);
  for (const [x, y] of [[6, 15], [14, 15], [22, 7], [29, 8], [21, 26], [12, 26]]) p(x, y, 1, 1, MOON.shade);
  p(2, 31, 32, 2, PAPER.shade); p(2, 31, 32, 1, PAPER.base); p(0, 31, 2, 3, C.plank); p(34, 31, 2, 3, C.plankDark);
}
// A mobile, 36 x 36 art px, from its hook (it turns a little): the sun, a
// sickle moon, a ringed planet, a star and a small blue world on threads.
function drawMobile(t) {
  const { p, disc, line } = t;
  p(17, 0, 2, 2, K.iron); p(18, 2, 1, 3, C.ropeDark);
  line(2, 7, 34, 5, C.plankDark); line(2, 6, 34, 4, C.plank);
  const thread = (x, y0, y1) => p(x, y0, 1, y1 - y0, C.rope);
  // the sun
  thread(18, 5, 12); disc(18, 16, 4, C.sun2); disc(17, 15, 2, C.sun1); for (const [dx, dy] of [[0, -6], [0, 6], [-6, 0], [6, 0], [-4, -4], [4, -4], [-4, 4], [4, 4]]) p(18 + dx, 16 + dy, 1, 1, C.sun3);
  // the moon
  thread(4, 7, 14);
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 18 && (x - 3) * (x - 3) + (y + 1) * (y + 1) > 11) p(5 + x, 18 + y, 1, 1, x < -2 ? MOON.hi : MOON.base);
  // the ringed planet
  thread(27, 5, 20); disc(27, 24, 3, C.broomStraw); p(25, 22, 3, 2, C.lanternHi); p(22, 24, 11, 1, BRASS.hi); p(23, 25, 9, 1, BRASS.shade); p(26, 24, 3, 1, C.broomStraw);
  // a star, a small blue world
  thread(11, 7, 26); star(p, 11, 28, 1); p(10, 27, 1, 1, C.gold); p(12, 29, 1, 1, C.gold); p(12, 27, 1, 1, C.gold); p(10, 29, 1, 1, C.gold);
  thread(33, 5, 11); disc(33, 13, 2, C.tunicHi); p(32, 12, 2, 1, '#bfe6ff'); p(33, 14, 2, 1, C.grass);
}
// The moon's phases on a board, 42 x 13 art px, from its top middle.
function drawPhases(t) {
  const { p, disc } = t;
  p(0, 0, 42, 13, C.plankDark); p(0, 0, 42, 1, C.plankHi); p(0, 0, 1, 13, C.plank); p(1, 1, 40, 11, NIGHT.dark); p(1, 1, 40, 1, NIGHT.base);
  [5, 13, 21, 29, 37].forEach((x, i) => {
    disc(x, 6, 3, NIGHT.base);
    if (i === 2) { disc(x, 6, 3, MOON.base); p(x - 2, 4, 2, 2, MOON.hi); p(x + 1, 7, 1, 1, MOON.dark); }
    else if (i === 1 || i === 3) { for (let y = -3; y <= 3; y++) for (let dx = 0; dx <= 3; dx++) if (dx * dx + y * y <= 10) p(i === 1 ? x + dx : x - dx, 6 + y, 1, 1, MOON.base); }
    else { for (let y = -3; y <= 3; y++) for (let dx = 2; dx <= 3; dx++) if (dx * dx + y * y <= 10) p(i === 0 ? x + dx : x - dx, 6 + y, 1, 1, MOON.shade); }
  });
}
// An astrolabe, 22 x 30 art px, from its ring: a brass plate, its fretted
// net, the rule across it.
function drawAstrolabe(t) {
  const { p, disc, ring, line } = t;
  ring(11, 3, 2, BRASS.base); p(10, 5, 3, 3, BRASS.shade); p(10, 5, 1, 3, BRASS.hi);
  disc(11, 18, 10, BRASS.shade); disc(11, 18, 9, BRASS.base); disc(10, 17, 7, BRASS.hi); disc(11, 18, 7, NIGHT.dark);
  ring(11, 18, 5, BRASS.base); ring(12, 16, 3, BRASS.hi); line(5, 21, 17, 15, BRASS.base); p(4, 14, 1, 4, BRASS.hi); p(6, 11, 4, 1, K.bellHi);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; p(Math.round(11 + Math.cos(a) * 8), Math.round(18 + Math.sin(a) * 8), 1, 1, BRASS.dark); }
  line(3, 24, 19, 12, BRASS.dark, 2); line(3, 24, 19, 12, K.bellHi, 1); p(10, 17, 3, 3, BRASS.dark); p(11, 18, 1, 1, BRASS.hi);
}

// --- small things -----------------------------------------------------------------
// A pierced tin lantern, 8 x 15 art px, from its top middle: stars cut in
// it (lit: the light in them; out: dark).
function drawStarLamp(t, lit) {
  const { p } = t;
  const cut = lit ? C.sun1 : K.wallMortar;
  p(3, 0, 2, 2, K.iron); p(2, 2, 4, 1, BRASS.shade); p(1, 3, 6, 1, BRASS.base); p(1, 4, 6, 9, BRASS.shade); p(1, 4, 2, 9, BRASS.base); p(1, 4, 1, 8, BRASS.hi); p(6, 5, 1, 8, BRASS.dark);
  p(0, 13, 8, 1, BRASS.base); p(1, 14, 6, 1, BRASS.dark);
  p(3, 6, 1, 3, cut); p(2, 7, 3, 1, cut); p(5, 10, 1, 1, cut); p(3, 11, 1, 1, cut); p(5, 5, 1, 1, cut);
}
// Charts rolled up in a rack, 14 x 12 art px, from its top middle.
function drawCharts(t) {
  const { p, disc } = t;
  p(0, 0, 14, 12, C.plankDark); p(0, 0, 14, 1, C.plankHi); p(1, 1, 12, 10, '#221e30'); p(1, 5, 12, 1, C.plank); p(7, 1, 1, 10, C.plank);
  [[3, 3], [5, 4], [10, 3], [3, 8], [10, 9], [12, 8], [5, 9]].forEach(([x, y], i) => { disc(x, y, 1, PAPER.base); p(x, y, 1, 1, i % 2 ? NIGHT.lit : C.plank); p(x - 1, y - 1, 1, 1, PAPER.hi); });
}

// --- at the windows ----------------------------------------------------------------
// A pelmet over a window, 34 x 13 art px, the anchor its top middle (the
// painter hangs it where the arch begins): night blue, scalloped, stars
// and a sickle moon on it, a gold fringe.
function drawPelmet(t) {
  const { p } = t;
  p(0, 0, 34, 2, BRASS.shade); p(0, 0, 34, 1, BRASS.hi); p(0, 0, 1, 3, BRASS.dark); p(33, 0, 1, 3, BRASS.dark);
  for (let x = 1; x < 33; x++) { const u = ((x - 1) % 8) / 7, h = 5 + Math.round(Math.sin(u * Math.PI) * 4); p(x, 2, 1, h, x < 4 ? NIGHT.lit : x > 29 ? NIGHT.dark : NIGHT.base); p(x, 2 + h, 1, 1, C.goldDark); if (x % 2) p(x, 3 + h, 1, 1, C.gold); }
  p(1, 2, 32, 1, NIGHT.lit);
  for (const [x, y, big] of [[5, 5, 1], [12, 4, 0], [21, 5, 1], [28, 4, 0], [9, 7, 0], [25, 7, 0]]) star(p, x, y, big);
  p(15, 4, 3, 4, MOON.base); p(16, 4, 2, 3, NIGHT.base); p(15, 4, 1, 4, MOON.hi);
}
// A spyglass on a sill, 20 x 11 art px, the anchor its bottom middle: on a
// little stand, looking out and up.
function drawSpyglass(t) {
  const { p, line } = t;
  p(7, 9, 7, 2, C.plankDark); p(7, 9, 7, 1, C.plank); p(10, 5, 2, 4, BRASS.shade); p(10, 5, 1, 4, BRASS.hi);
  line(2, 7, 17, 1, BRASS.shade, 3); line(2, 7, 17, 1, BRASS.base, 2); line(2, 7, 17, 1, BRASS.hi, 1);
  p(17, 0, 3, 4, BRASS.dark); p(18, 1, 2, 2, GLASS.hi); p(0, 7, 3, 3, BRASS.dark); line(9, 4, 10, 6, BRASS.dark);
}

// --- the walkway, and the band above it ----------------------------------------------
// The observatory's gallery, 142 x 30 art px, the anchor the middle of its
// floor line (row 14) as the other floors' are: dark boards on curved
// brackets, a brass railing of slim bars with a hoop in every bay and a
// ball on every post. In shade, and no lit top to it.
function drawWalkway(t) {
  const { p, ring } = t;
  for (let x = 7; x < 142; x += 24) { for (let i = 0; i < 9; i++) p(x + Math.round(8 * (1 - Math.sqrt(1 - (i / 9) ** 2))), 26 - i, 2, 1, SHADE.dark); p(x, 17, 2, 10, SHADE.dark); p(x + 8, 17, 2, 2, SHADE.deep); }
  p(0, 14, 142, 3, SHADE.dark); p(0, 14, 142, 1, SHADE.base); p(0, 16, 142, 1, SHADE.deep);
  for (let x = 8; x < 142; x += 10) p(x, 15, 1, 2, SHADE.deep);
  for (let x = 2; x < 142; x += 18) {
    if (x + 18 < 142) { ring(x + 9, 8, 4, BRASS.shade); p(x + 6, 5, 3, 1, BRASS.base); for (const dx of [4, 14]) p(x + dx, 3, 1, 11, BRASS.shade); }
    p(x, 2, 2, 12, BRASS.base); p(x, 2, 1, 12, BRASS.hi); p(x - 1, 0, 4, 2, BRASS.base); p(x - 1, 0, 2, 1, BRASS.hi);
  }
  p(0, 2, 142, 2, BRASS.base); p(0, 2, 142, 1, BRASS.hi); p(0, 12, 142, 1, BRASS.shade);
}
// The zodiac across the wall of every storey (rooms.js `band`), 142 x 16
// art px, from its top middle: a painted band of night between two gold
// lines, stars on it, and the sun, the moon, a comet and a ringed planet
// in their places.
function drawZodiac(t) {
  const { p, disc, line } = t;
  const r = new RNG(5610);
  p(0, 1, 142, 13, NIGHT.base); p(0, 1, 142, 2, NIGHT.lit); p(0, 12, 142, 2, NIGHT.dark);
  p(0, 0, 142, 1, C.gold); p(0, 14, 142, 1, C.goldDark); p(0, 15, 142, 1, K.wallMortar);
  for (let x = 3; x < 140; x += r.int(3, 7)) star(p, x, r.int(3, 11), r.chance(0.18));
  disc(20, 7, 4, NIGHT.base); disc(20, 7, 3, C.sun2); p(19, 6, 2, 2, C.sun1); for (const [dx, dy] of [[0, -5], [0, 5], [-5, 0], [5, 0]]) p(20 + dx, 7 + dy, 1, 1, C.sun3);
  disc(58, 7, 4, NIGHT.base); disc(58, 7, 3, MOON.base); disc(60, 6, 3, NIGHT.base); p(55, 6, 1, 3, MOON.hi);
  disc(95, 7, 5, NIGHT.base); line(88, 4, 94, 7, MOON.shade); line(89, 3, 95, 6, MOON.base); p(95, 6, 2, 2, C.white); p(94, 7, 1, 1, C.gold);      // a comet
  disc(125, 7, 5, NIGHT.base); disc(125, 7, 2, C.broomStraw); p(121, 7, 9, 1, BRASS.hi); p(124, 6, 2, 1, C.lanternHi);
  for (const x of [39, 77, 110]) { p(x, 2, 1, 11, C.goldDark); p(x - 1, 7, 3, 1, C.goldDark); }
  // old paint: flaked off in small places to the dark under it, the gold lines worn through, a hairline crack
  for (let i = 18; i > 0; i--) { const x = r.int(0, 140), y = r.int(2, 12); p(x, y, r.int(1, 2), 1, r.chance(0.6) ? NIGHT.dark : NIGHT.lit); }
  for (let i = 7; i > 0; i--) p(r.int(0, 140), r.chance(0.5) ? 0 : 14, r.int(1, 3), 1, r.chance(0.5) ? C.goldDark : NIGHT.dark);
  { let x = r.int(30, 110); for (let y = 1; y < 14; y++) { p(x, y, 1, 1, NIGHT.dark); if (r.chance(0.4)) x += r.sign(); } }
}

// --- on the chain ----------------------------------------------------------------------
// The planet hoop, 30 x 26 art px (the chandelier's slot: its top is row 9,
// the anchor the middle of that row): a brass hoop on three chains, a star
// lamp at each end and one in the middle, and the planets hung under it.
// Frames 0 and 1: the stars twinkle; 2: out.
function drawPlanetHoop(t, frame) {
  const { p, line, disc } = t;
  line(15, 1, 3, 8, K.chainDark); line(15, 1, 27, 8, K.chainDark); p(14, 1, 2, 8, K.chain); p(14, 0, 2, 2, K.chainHi);
  // the planets
  p(4, 12, 1, 4, C.rope); disc(4, 18, 2, C.tunicHi); p(3, 17, 2, 1, '#bfe6ff'); p(4, 19, 2, 1, C.grass);
  p(11, 12, 1, 8, C.rope); disc(11, 22, 2, C.broomStraw); p(8, 22, 7, 1, BRASS.hi); p(10, 21, 2, 1, C.lanternHi);
  p(19, 12, 1, 3, C.rope); disc(19, 17, 2, MOON.base); p(18, 16, 1, 2, MOON.hi); p(20, 18, 1, 1, MOON.dark);
  p(25, 12, 1, 6, C.rope); disc(25, 20, 2, '#b9a0ff'); p(24, 19, 2, 1, '#e3d6ff'); p(26, 21, 1, 1, C.tights);
  p(1, 9, 28, 3, BRASS.base); p(0, 9, 30, 1, BRASS.hi); p(1, 11, 28, 1, BRASS.dark); for (const x of [7, 15, 22]) p(x, 10, 1, 1, BRASS.dark);
  [3, 14, 25].forEach((x, i) => {
    p(x, 7, 2, 2, BRASS.shade);
    if (frame === 2) { p(x - 1, 4, 4, 2, K.chainDark); p(x, 3, 2, 4, K.chainDark); return; }
    const tw = (frame + i) % 2;
    p(x - 1, 4, 4, 2, C.sun1); p(x, 3, 2, 4, C.sun1); p(x, 4, 2, 2, C.white);
    if (tw) { p(x - 2, 4 + (i % 2), 1, 1, C.gold); p(x + 3, 5 - (i % 2), 1, 1, C.gold); p(x, 2, 1, 1, C.gold); } else { p(x + 1, 2, 1, 1, C.gold); p(x - 2, 5, 1, 1, C.gold); }
  });
}
// The moon, 26 x 26 art px (the bell's slot: he lands on row 1, the anchor
// the middle of that row): full, hung on the chain by a ring in its back,
// asleep. Frame 1: landed on, flattened a little and wide awake.
function drawMoon(t, frame) {
  const { p, ellipse } = t;
  const cy = frame ? 14 : 12, ry = frame ? 9 : 11, rx = frame ? 13 : 11, cx = 13;
  ellipse(cx, cy, rx, ry, MOON.shade); ellipse(cx - 1, cy - 1, rx - 1, ry - 1, MOON.base); ellipse(cx - 3, cy - 3, rx - 5, ry - 5, MOON.hi); ellipse(cx - 1, cy, rx - 4, ry - 3, MOON.base);
  for (const [x, y, r] of [[19, cy - 5, 2], [6, cy + 5, 1], [20, cy + 4, 1]]) { ellipse(x, y, r, r, MOON.shade); p(x - r, y - r, r, 1, MOON.dark); }
  if (frame) {
    for (const x of [8, 15]) { p(x, cy - 3, 3, 3, C.eyeWhite); p(x + 1, cy - 2, 1, 2, C.black); }
    p(11, cy + 2, 3, 3, MOON.dark); p(12, cy + 3, 1, 1, C.black);
  } else {
    for (const x of [8, 15]) { p(x, cy - 1, 3, 1, MOON.dark); p(x - 1, cy - 2, 1, 1, MOON.dark); p(x + 3, cy - 2, 1, 1, MOON.dark); }      // eyes shut
    p(11, cy + 3, 4, 1, MOON.dark); p(10, cy + 2, 1, 1, MOON.dark); p(15, cy + 2, 1, 1, MOON.dark);                                   // a smile
  }
  p(6, cy + 1, 2, 1, C.cheek); p(18, cy + 1, 2, 1, C.cheek);
  p(11, 23, 4, 2, K.chain); p(11, 23, 2, 1, K.chainHi);
}
// A mote of starlight for the room's air, 3 x 3 art px.
function drawMote(t) { const { p } = t; p(1, 0, 1, 3, '#cfe0ff'); p(0, 1, 3, 1, '#cfe0ff'); p(1, 1, 1, 1, C.white); }
// The planet the painter sends round the armillary sphere, 3 x 3 art px.
function drawPlanet(t) { const { p } = t; p(0, 0, 3, 3, C.sun2); p(0, 0, 2, 1, C.sun1); p(2, 2, 1, 1, C.sun3); }
// What hangs under a ledge in here (world.js; the anchor the slab's
// underside): a star on a thread, 5 x 12 art px.
function drawUnder(t) { const { p } = t; p(2, 0, 1, 6, C.rope); star(p, 2, 8, 1); p(1, 7, 1, 1, C.goldDark); p(3, 9, 1, 1, C.goldDark); p(3, 7, 1, 1, C.goldDark); p(1, 9, 1, 1, C.goldDark); p(2, 10, 1, 1, C.gold); p(2, 6, 1, 1, C.gold); }

const RECEDE = { telescope: 0.3, armillary: 0.32, globe: 0.34, desk: 0.4, starChart: 0.34, mobile: 0.3, phases: 0.36, astrolabe: 0.34, starLamp: 0.24, charts: 0.38, pelmet: 0.3, spyglass: 0.3, walkway: 0.46, band: 0.42 };

export function buildObservatory() {
  const top = { ax: 0.5, ay: 0 };
  const art = {
    telescope: makeSprite(42, 50, drawTelescope, top),
    armillary: makeSprite(30, 48, drawArmillary, top),
    planet: makeSprite(3, 3, drawPlanet, { ax: 0.5, ay: 0.5 }),
    globe: makeSprite(28, 42, drawGlobe, top),
    desk: makeSprite(38, 36, drawDesk, top),
    starChart: makeSprite(36, 34, drawStarChart, top),
    mobile: makeSprite(36, 36, drawMobile, top),
    phases: makeSprite(42, 13, drawPhases, top),
    astrolabe: makeSprite(22, 30, drawAstrolabe, top),
    starLamp: [true, false].map((lit) => makeSprite(8, 15, (t) => drawStarLamp(t, lit), top)),
    charts: makeSprite(14, 12, drawCharts, top),
    pelmet: makeSprite(34, 13, drawPelmet, top),
    spyglass: makeSprite(20, 11, drawSpyglass, { ax: 0.5, ay: 1 }),
    walkway: makeSprite(142, 30, drawWalkway, undefined, { axPx: 71 * 4, ayPx: 14 * 4 }),
    band: makeSprite(142, 16, drawZodiac, top),
    lamp: [0, 1, 2].map((f) => makeSprite(30, 26, (t) => drawPlanetHoop(t, f), undefined, { axPx: 15 * 4, ayPx: 9 * 4 })),
    spring: [0, 1].map((f) => makeSprite(26, 26, (t) => drawMoon(t, f), undefined, { axPx: 13 * 4, ayPx: 1 * 4 })),
    mote: makeSprite(3, 3, drawMote, { ax: 0.5, ay: 0.5 }),
    under: makeSprite(5, 12, drawUnder, top),
  };
  for (const [key, k] of Object.entries(RECEDE)) for (const sp of [].concat(art[key])) recede(sp, k);
  return art;
}
