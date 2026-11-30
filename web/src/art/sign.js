import { PX } from '../config.js';
import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';
import { SLATE } from './story.js';

// Trimmings for the wooden menu sign. src/sign.js draws the boards, the
// frame and the ropes with rectangles so a sign can be any size; these are
// the pieces with a shape: a vine curling over the top-left corner, its
// mirror image hanging off the bottom-right, and the bow tied into the
// right rope. Art pixels; each anchor is the point that sits on the sign.

// Stems as pixel runs, leaves as small ellipses with a lit tip, one flower.
const STEM_TOP = [[10, 9], [11, 9], [12, 9], [13, 8], [14, 8], [15, 8], [16, 8], [17, 9], [18, 9], [19, 9], [20, 9], [21, 8], [22, 8], [23, 8]];
const STEM_LEFT = [[9, 10], [9, 11], [8, 12], [8, 13], [8, 14], [8, 15], [9, 16], [9, 17], [9, 18], [8, 19], [8, 20], [8, 21]];
const LEAVES = [[14, 6, 1], [19, 11, -1], [22, 6, 1], [5, 13, -1], [11, 15, 1], [5, 18, -1], [11, 20, 1]];
const VINE_W = 24, VINE_H = 22;

// `m` mirrors the drawing through both axes for the bottom-right corner.
function drawVine(t, m) {
  const { p } = t;
  const X = (x) => (m ? VINE_W - 1 - x : x), Y = (y) => (m ? VINE_H - 1 - y : y);
  const q = (x, y, c) => p(X(x), Y(y), 1, 1, c);
  for (const [x, y] of STEM_TOP) q(x, y, C.leafDark);
  for (const [x, y] of STEM_LEFT) q(x, y, C.leafDark);
  for (const [x, y, side] of LEAVES) {
    // a leaf: 5 x 3 with pointed ends, darker edge, a bright tip
    for (let dx = -2; dx <= 2; dx++) q(x + dx, y, Math.abs(dx) === 2 ? C.leafDark : C.leaf);
    q(x, y - 1, C.leaf); q(x, y + 1, C.leafDark);
    q(x + 2 * side, y, C.grassLight);
  }
  // the bunch at the corner: a round leaf cluster, a pink flower on top
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 5) q(9 + dx, 8 + dy, dx + dy < -1 ? C.grassLight : dx + dy > 2 ? C.leafDark : C.leaf);
  q(5, 6, C.ribbonHi); q(7, 6, C.ribbonHi); q(6, 5, C.ribbonHi); q(6, 7, C.ribbonHi); q(6, 6, C.gold);
  q(16, 11, C.gold); q(17, 11, C.gold); q(16, 12, C.gold); q(17, 12, C.gold); q(17, 11, C.sun1);
}

const BOW = [
  '..aaa....aaa..',
  '.acbba..abbca.',
  '.abbbaaaabbba.',
  '.abbbaccabbba.',
  '..abbbccbbba..',
  '...aabccbaa...',
  '....ab..ba....',
  '...abb..bba...',
  '...ab....ba...',
  '....a....a....',
];
const BOW_COL = { a: C.bowDark, b: C.bow, c: C.bowHi };

// A four-point sparkle (the effects button), a tilted phone (the tilt
// button, its screen lit when tilt is on) and a star (stomps on game over).
function drawSparkle(t) {
  const { p } = t;
  for (let i = 0; i < 9; i++) { p(4, i, 1, 1, C.braidDark); p(i, 4, 1, 1, C.braidDark); }
  for (let i = 1; i < 8; i++) { p(4, i, 1, 1, C.braid); p(i, 4, 1, 1, C.braid); }
  p(3, 3, 3, 3, C.braidHi); p(4, 4, 1, 1, C.white);
  for (const [x, y] of [[2, 2], [6, 2], [2, 6], [6, 6]]) p(x, y, 1, 1, C.braidShade);
}
function drawPhone(t, on) {
  const { p } = t;
  // leaning right: every two rows the body shifts one pixel
  for (let y = 0; y < 12; y++) {
    const x0 = 5 - Math.floor(y / 2);
    p(x0, y, 6, 1, C.uiDark);
    if (y > 0 && y < 10) p(x0 + 1, y, 4, 1, on ? C.gold : C.stoneLight);
  }
  p(1, 10, 2, 1, C.stone); p(2, 1, 2, 1, C.white);
}
function drawStar(t) {
  const { p } = t;
  for (let i = 0; i < 9; i++) { p(4, i, 1, 1, C.braidDark); p(i, 4, 1, 1, C.braidDark); }
  for (let i = 1; i < 8; i++) { p(4, i, 1, 1, C.sun2); p(i, 4, 1, 1, C.sun2); }
  for (const [x, y] of [[2, 2], [6, 2], [2, 6], [6, 6]]) p(x, y, 1, 1, C.sun3);
  p(3, 3, 3, 3, C.sun1); p(5, 5, 1, 1, C.sun3);
}
// A little tower for the height row of the summary: 9 x 12 art px.
function drawTower(t) {
  const { p } = t;
  for (const x of [0, 3, 6]) p(x, 0, 2, 2, C.brickLight);
  p(0, 2, 9, 10, C.brickMid); p(0, 2, 1, 10, C.brickLight); p(8, 2, 1, 10, C.brickDark);
  p(0, 5, 9, 1, C.mortar); p(0, 8, 9, 1, C.mortar); p(4, 2, 1, 3, C.mortar); p(2, 9, 1, 3, C.mortar); p(6, 9, 1, 3, C.mortar);
  p(3, 6, 3, 2, C.uiDark); p(4, 6, 1, 1, C.lanternGlow);
}

// The two places on the title's selector, 9 x 11 art px each: a tree for the
// outside, an arched door for the inside of the tower.
function drawTreeIcon(t) {
  const { p, disc } = t;
  p(4, 6, 2, 5, C.barkMid); p(4, 6, 1, 5, C.barkLight); p(3, 10, 4, 1, C.barkDark);
  disc(4, 3, 3, C.leaf); disc(3, 2, 2, C.grass); p(2, 1, 2, 1, C.grassLight); p(6, 5, 2, 1, C.leafDark);
}
function drawDoorIcon(t) {
  const { p } = t;
  p(1, 2, 7, 9, C.stoneDark); p(2, 1, 5, 1, C.stoneDark); p(1, 2, 1, 9, C.stoneLight); p(2, 1, 2, 1, C.stoneLight);
  p(2, 3, 5, 8, C.plank); p(3, 2, 3, 1, C.plank); p(2, 3, 1, 8, C.plankHi); p(4, 3, 1, 8, C.plankDark);
  p(2, 6, 5, 1, C.plankDark); p(5, 7, 1, 1, C.gold);
}

// Rapunzel peeking over the sign's top edge: her head and shoulders (drawn
// behind the sign, so the frame hides the rest) and her hands on the edge
// (drawn over it). 18 x 20 art px, anchored at the bottom centre.
function drawRapunzel(t, blink) {
  const { p, disc, ellipse } = t;
  // hair: a golden mass with a shaded rim and a lock down each side
  disc(9, 8, 8, C.braidShade);
  disc(9, 7, 7, C.braid);
  p(1, 8, 3, 12, C.braidShade); p(2, 8, 2, 11, C.braid);
  p(14, 8, 3, 12, C.braidShade); p(14, 8, 2, 11, C.braid);
  // face
  ellipse(9, 10, 5, 5, C.skin);
  ellipse(9, 14, 3, 1, C.skinShade);
  // fringe with lit strands
  p(4, 5, 11, 2, C.braid); p(5, 5, 3, 1, C.braidHi); p(11, 5, 3, 1, C.braidHi); p(9, 6, 1, 1, C.braidShade);
  // eyes, cheeks, a smile
  if (blink) { p(7, 10, 1, 1, C.hair); p(11, 10, 1, 1, C.hair); }
  else { p(7, 9, 1, 2, C.hair); p(11, 9, 1, 2, C.hair); }
  p(5, 11, 1, 1, C.cheek); p(13, 11, 1, 1, C.cheek);
  p(8, 12, 1, 1, C.skinShade); p(10, 12, 1, 1, C.skinShade); p(9, 13, 1, 1, C.skinShade);
  // a flower over her ear
  p(3, 4, 1, 1, C.ribbonHi); p(2, 5, 1, 1, C.ribbonHi); p(4, 5, 1, 1, C.ribbonHi); p(3, 6, 1, 1, C.ribbonHi); p(3, 5, 1, 1, C.gold);
  // neck and the dress, mostly behind the sign
  p(8, 15, 3, 2, C.skinShade);
  p(4, 17, 11, 3, C.ribbon); p(4, 17, 11, 1, C.ribbonHi);
}
function drawHands(t) {
  const { p } = t;
  p(1, 0, 4, 2, C.skin); p(13, 0, 4, 2, C.skin);
  p(2, 1, 1, 1, C.skinShade); p(4, 1, 1, 1, C.skinShade); p(14, 1, 1, 1, C.skinShade); p(16, 1, 1, 1, C.skinShade);
  p(1, 2, 4, 1, C.skinShade); p(13, 2, 4, 1, C.skinShade);
}

// The title's chart of the towers (src/title.js draws their walls with
// rectangles, as high as each is): a tower's roof, 13 x 11 art px with its
// finial, anchor the middle of its foot, in the story's slates; the bow on
// the roof of a tower he has climbed, 7 x 5, anchor centre; the arrow over
// the tower PLAY will climb, 7 x 4 pointing down, anchor its tip; and
// Rapunzel's head at a window, 5 x 5, anchor centre.
function drawChartRoof(t) {
  const { p } = t;
  p(6, 0, 1, 2, C.braid); p(6, 0, 1, 1, C.braidHi);
  [1, 1, 3, 5, 7, 9, 11, 13].forEach((w, i) => {
    const x = 6 - (w - 1) / 2, y = i + 2;
    p(x, y, w, 1, SLATE.base);
    if (w > 2) { const hi = Math.max(1, Math.floor(w * 0.3)), sh = Math.max(1, Math.floor(w * 0.28)); p(x + hi, y, hi, 1, SLATE.hi); p(x + w - sh, y, sh, 1, SLATE.shade); }
  });
  p(0, 10, 13, 1, SLATE.eave);
}
const CHART_BOW = ['.a...a.', 'abb.bba', 'abbcbba', 'abb.bba', '.a...a.'];
function drawChartArrow(t) {
  const { p } = t;
  p(0, 0, 7, 1, C.gold); p(1, 1, 5, 1, C.gold); p(2, 2, 3, 1, C.sun2); p(3, 3, 1, 1, C.sun3);
  p(0, 0, 7, 1, C.sun1); p(5, 1, 1, 1, C.sun2);
}
// Three bars, each higher than the one before: the stats' board. 9 x 9 art px.
function drawTally(t) {
  const { p } = t;
  for (const [x, h] of [[0, 3], [3, 5], [6, 8]]) { p(x, 8 - h, 3, h, C.sun2); p(x, 8 - h, 1, h, C.sun1); p(x + 2, 8 - h, 1, h, C.sun3); p(x, 8 - h, 2, 1, C.sun1); }
  p(0, 8, 9, 1, C.braidDark);
}
// The signs of the endless climb's choices (the towers' screen, title.js): the weather it is climbed in, drawn
// as maps (a letter a colour), 11 x 11 art px each; a padlock for what is not open yet; and the lying eight.
const MAP_COL = { y: C.sun2, Y: C.sun1, o: C.sun3, c: C.stoneHi, g: C.stone, d: C.stoneDark, D: C.stoneShade, b: C.tunicHi, B: C.tunic, z: C.sun1, Z: C.sun3, s: C.white, S: C.horseShade, w: C.stoneHi, k: C.braidDark, K: C.barkShadow, e: C.braidShade };
const mapSprite = (rows) => makeSprite(rows[0].length, rows.length, ({ p }) => rows.forEach((row, y) => row.split('').forEach((ch, x) => p(x, y, 1, 1, MAP_COL[ch]))), { ax: 0.5, ay: 0.5 });
const WEATHER_MAPS = {
  // as it comes: the sun half behind a cloud
  auto: ['....o......', '.o..y...o..', '..yYYYy....', '..YYYYYy...', 'oyYYYYccc..', '..YYYccccc.', '..yYccccccc', '...cccccccc', '...gggggggg', '...........', '...........'],
  clear: ['.....o.....', '.o...y...o.', '..y.....y..', '...yYYYy...', '...YYYYY...', 'oy.YYYYY.yo', '...YYYYo...', '...yYYoy...', '..y.....y..', '.o...y...o.', '.....o.....'],
  rain: ['...........', '...ccc.....', '..ccccccc..', '.ccccccccc.', '.ccccccccc.', '.ggggggggg.', '...........', '..b..b..b..', '.B..B..B...', '...........', '...b..b..b.'],
  storm: ['...ddd.....', '..ddddddd..', '.ddddddddd.', '.ddddddddd.', '.DDDDDDDDD.', '.....zz....', '....zz.....', '...zzzz....', '.....zZ....', '....zZ.....', '....Z......'],
  snow: ['.....s.....', '..s..s..s..', '...s.s.s...', '....sSs....', '.sssSsSsss.', '....sSs....', '...s.s.s...', '..s..s..s..', '.....s.....', '...........', '...........'],
  blizzard: ['...........', 'ww.....s...', '.....s.s.s.', 'www...sSs..', '....ssSsSss', 'ww....sSs..', '.....s.s.s.', 'www....s...', '...........', '.ww..ww....', '...........'],
  // the golden hour: a low sun on the horizon
  golden: ['...........', '.....o.....', '.o...o...o.', '..o.....o..', '....yyy....', '...yYYYy...', 'o.yYYYYYy.o', '..yYYYYYo..', 'ooooooooooo', '...........', '..o.ooo.o..'],
};
const LOCK_MAP = ['..ddd..', '.d...d.', '.d...d.', 'kkkkkkk', 'keeeeek', 'keeKeek', 'keeKeek', 'kkkkkkk'];
const EIGHT_MAP = ['.kk...kk.', 'k..k.k..k', 'k...k...k', 'k..k.k..k', '.kk...kk.'];
function drawChartHead(t) {
  const { p } = t;
  p(0, 0, 5, 2, C.braid); p(1, 0, 3, 1, C.braidHi); p(0, 2, 1, 3, C.braid); p(4, 2, 1, 3, C.braidShade);
  p(1, 2, 3, 3, C.skin); p(1, 3, 1, 1, C.hair); p(3, 3, 1, 1, C.hair); p(1, 4, 3, 1, C.skinShade);
}

export function buildSign() {
  return {
    chartRoof: makeSprite(13, 11, drawChartRoof, { ax: 0.5, ay: 1 }),
    chartBow: makeSprite(7, 5, ({ p }) => CHART_BOW.forEach((row, y) => row.split('').forEach((ch, x) => p(x, y, 1, 1, BOW_COL[ch]))), { ax: 0.5, ay: 0.5 }),
    chartArrow: makeSprite(7, 4, drawChartArrow, { ax: 0.5, ay: 1 }),
    chartHead: makeSprite(5, 5, drawChartHead, { ax: 0.5, ay: 0.5 }),
    rapunzel: makeSprite(18, 20, (t) => drawRapunzel(t, false), { ax: 0.5, ay: 1 }),
    rapunzelBlink: makeSprite(18, 20, (t) => drawRapunzel(t, true), { ax: 0.5, ay: 1 }),
    hands: makeSprite(18, 3, drawHands, { ax: 0.5, ay: 1 }),
    sparkle: makeSprite(9, 9, drawSparkle, { ax: 0.5, ay: 0.5 }),
    tally: makeSprite(9, 9, drawTally, { ax: 0.5, ay: 0.5 }),
    weather: Object.fromEntries(Object.entries(WEATHER_MAPS).map(([kind, rows]) => [kind, mapSprite(rows)])),
    lock: mapSprite(LOCK_MAP),
    eight: mapSprite(EIGHT_MAP),
    phone: makeSprite(11, 12, (t) => drawPhone(t, false), { ax: 0.5, ay: 0.5 }),
    phoneOn: makeSprite(11, 12, (t) => drawPhone(t, true), { ax: 0.5, ay: 0.5 }),
    star: makeSprite(9, 9, drawStar, { ax: 0.5, ay: 0.5 }),
    tower: makeSprite(9, 12, drawTower, { ax: 0.5, ay: 0.5 }),
    tree: makeSprite(9, 11, drawTreeIcon, { ax: 0.5, ay: 0.5 }),
    door: makeSprite(9, 11, drawDoorIcon, { ax: 0.5, ay: 0.5 }),
    vineTL: makeSprite(VINE_W, VINE_H, (t) => drawVine(t, false), undefined, { axPx: 9 * PX, ayPx: 9 * PX }),
    vineBR: makeSprite(VINE_W, VINE_H, (t) => drawVine(t, true), undefined, { axPx: (VINE_W - 10) * PX, ayPx: (VINE_H - 10) * PX }),
    bow: makeSprite(14, 10, ({ p }) => BOW.forEach((row, y) => row.split('').forEach((ch, x) => p(x, y, 1, 1, BOW_COL[ch]))), undefined, { axPx: 7 * PX, ayPx: 4 * PX }),
  };
}
