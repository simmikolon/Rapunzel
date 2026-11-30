import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';

// A tower's finale (src/finale.js): what is at its top besides the opening
// story's roof and cornice (art/story.js). Rapunzel as a whole figure, the
// arched door of her room and her balcony, which is what he lands on.
// Everything here stands on one line, the balcony's floor: the door's
// threshold, the slab's top and her feet.

// The room behind her door: dark up in the arch, warm where the candles are.
const ROOM = { dark: '#3a2b4a', mid: '#5b3f55', warm: '#8a5a4e', glow: '#d99a58', flame: '#ffe9a8' };
// The roses that have climbed to her balcony, as on the wall below (art/tower.js: red briar).
const ROSE = { hi: '#ff93a8', base: '#e0354f', dark: '#8f1830' };

// Rapunzel, 26 x 50 art px, anchor her feet. The title sign's portrait
// (art/sign.js) with a body under it: a little shorter than the prince on
// his pogo stick, a pink dress with puffed sleeves, a golden sash, a pale
// panel down the skirt, and her plait down her side with a bow at its end.
// `pose` is how she holds her arms and her face: 'stand' (hands folded),
// 'cheer' (arms thrown up, laughing), 'fright' (hands at her cheeks) and
// 'call' (holding the rail, calling down).
function drawRapunzel(t, pose) {
  const { p, disc, ellipse } = t;
  const cx = 12;
  // the plait, behind everything: down her right side, strand over strand
  for (let y = 15, n = 0; y < 41; y += 3, n++) {
    const x = 20 + (n % 2);
    p(x, y, 3, 3, C.braid); p(x + (n % 2 ? 0 : 2), y, 1, 1, C.braidHi); p(x + (n % 2 ? 2 : 0), y + 1, 1, 2, C.braidShade); p(x + 1, y + 2, 1, 1, C.braidDark);
  }
  p(20, 41, 4, 3, C.bow); p(20, 41, 2, 1, C.bowHi); p(23, 42, 1, 2, C.bowDark); p(21, 44, 2, 4, C.braid); p(22, 45, 1, 3, C.braidShade);
  // the skirt: a bell, lit down its left, shaded down its right, a pale panel in front
  for (let y = 28; y <= 47; y++) {
    const hw = Math.round(5 + (y - 28) * 5 / 19);
    p(cx - hw, y, 2 * hw + 1, 1, C.ribbon);
    p(cx - hw, y, 2, 1, C.ribbonHi);
    p(cx + hw - 2, y, 3, 1, C.ribbonDark);
  }
  for (let y = 29; y <= 45; y++) { const hw = y < 34 ? 1 : y < 40 ? 2 : 3; p(cx - hw, y, 2 * hw + 1, 1, C.bowHi); p(cx + hw, y, 1, 1, C.ribbonHi); }
  p(7, 36, 1, 10, C.ribbonDark); p(17, 33, 1, 13, C.ribbonDark);                  // two folds
  for (let x = 2; x <= 22; x++) p(x, x % 3 === 0 ? 47 : 46, 1, x % 3 === 0 ? 1 : 2, C.white);      // the hem's lace
  p(8, 48, 3, 2, C.tightsDark); p(14, 48, 3, 2, C.tightsDark); p(8, 48, 3, 1, C.tights); p(14, 48, 3, 1, C.tights);      // her shoes
  // the bodice and the sash
  p(8, 18, 9, 9, C.ribbon); p(8, 18, 9, 1, C.ribbonHi); p(8, 19, 1, 7, C.ribbonHi); p(15, 19, 2, 8, C.ribbonDark);
  for (const y of [20, 22, 24]) p(cx, y, 1, 1, C.gold);
  p(8, 26, 9, 2, C.gold); p(15, 26, 2, 2, C.goldDark); p(8, 27, 9, 1, C.goldDark); p(9, 26, 3, 1, C.white);
  // her head: the portrait's
  disc(cx, 9, 8, C.braidShade);
  disc(cx, 8, 7, C.braid);
  p(4, 9, 3, 11, C.braidShade); p(5, 9, 2, 10, C.braid);
  p(17, 9, 3, 8, C.braidShade); p(17, 9, 2, 7, C.braid);
  p(11, 16, 3, 2, C.skinShade);                                                   // her neck
  ellipse(cx, 11, 5, 5, C.skin);
  ellipse(cx, 15, 3, 1, C.skinShade);
  p(7, 6, 11, 2, C.braid); p(8, 6, 3, 1, C.braidHi); p(14, 6, 3, 1, C.braidHi); p(12, 7, 1, 1, C.braidShade);
  p(6, 5, 1, 1, C.ribbonHi); p(5, 6, 1, 1, C.ribbonHi); p(7, 6, 1, 1, C.ribbonHi); p(6, 7, 1, 1, C.ribbonHi); p(6, 6, 1, 1, C.gold);      // the flower over her ear
  p(8, 12, 1, 1, C.cheek); p(16, 12, 1, 1, C.cheek);
  // her face
  if (pose === 'cheer') {
    p(9, 11, 1, 1, C.hair); p(10, 10, 1, 1, C.hair); p(11, 11, 1, 1, C.hair);      // eyes shut with laughing
    p(13, 11, 1, 1, C.hair); p(14, 10, 1, 1, C.hair); p(15, 11, 1, 1, C.hair);
    p(11, 13, 3, 2, C.heartDark); p(11, 13, 3, 1, C.white);
  } else if (pose === 'fright' || pose === 'call') {
    p(9, 9, 2, 3, C.eyeWhite); p(14, 9, 2, 3, C.eyeWhite); p(10, 10, 1, 1, C.black); p(14, 10, 1, 1, C.black);
    p(11, 13, 2, 2, C.heartDark);
  } else {
    p(10, 10, 1, 2, C.hair); p(14, 10, 1, 2, C.hair);
    p(11, 13, 1, 1, C.skinShade); p(13, 13, 1, 1, C.skinShade); p(12, 14, 1, 1, C.skinShade);
  }
  // her arms, and the puffed sleeves over their tops
  const arm = (pts) => { for (const [x, y, w, h] of pts) p(x, y, w, h, C.skin); };
  if (pose === 'cheer') {
    arm([[5, 15, 2, 4], [4, 11, 2, 5], [3, 7, 2, 5], [2, 4, 3, 3]]); p(2, 6, 3, 1, C.skinShade);
    arm([[18, 15, 2, 4], [19, 11, 2, 5], [20, 7, 2, 5], [20, 4, 3, 3]]); p(20, 6, 3, 1, C.skinShade);
  } else if (pose === 'fright') {
    arm([[6, 20, 2, 3], [5, 15, 2, 6], [6, 12, 2, 4]]); p(6, 15, 2, 1, C.skinShade);
    arm([[17, 20, 2, 3], [18, 15, 2, 6], [17, 12, 2, 4]]); p(17, 15, 2, 1, C.skinShade);
  } else if (pose === 'call') {
    arm([[5, 21, 2, 13], [4, 33, 3, 3]]); p(4, 35, 3, 1, C.skinShade);
    arm([[18, 21, 2, 13], [18, 33, 3, 3]]); p(18, 35, 3, 1, C.skinShade);
  } else {
    arm([[6, 21, 2, 4], [7, 23, 3, 2], [15, 23, 3, 2], [17, 21, 2, 4], [10, 23, 5, 2]]); p(10, 24, 5, 1, C.skinShade);
  }
  p(5, 18, 4, 4, C.ribbonHi); p(5, 21, 4, 1, C.ribbon); p(5, 18, 1, 1, C.ribbon);
  p(16, 18, 4, 4, C.ribbon); p(18, 19, 2, 3, C.ribbonDark); p(16, 18, 4, 1, C.ribbonHi); p(19, 18, 1, 1, C.ribbonDark);
}

// The door of her room, 44 x 72 art px, anchor the middle of its threshold:
// an arch of dressed stone as round her window in the opening story, the
// room lit behind it, a curtain drawn back to either side, a candle sconce.
function drawDoor(t) {
  const { p, disc } = t;
  // the surround: lit on its left and on top
  disc(21.5, 21, 21, C.stone); p(1, 21, 42, 51, C.stone);
  p(1, 21, 2, 51, C.stoneLight); p(41, 21, 2, 51, C.stoneDark);
  for (const [x, y] of [[6, 8], [11, 4], [16, 2], [27, 1], [33, 4], [37, 8]]) p(x, y, 3, 1, C.stoneLight);
  p(20, 0, 4, 4, C.stoneHi); p(20, 4, 4, 1, C.stoneDark);                              // the keystone
  for (const y of [28, 39, 50, 61]) { p(1, y, 4, 1, C.stoneDark); p(39, y + 3, 4, 1, C.stoneShade); }
  // the opening and the room
  disc(21.5, 22, 16, ROOM.dark); p(5, 22, 34, 50, ROOM.dark);
  p(5, 36, 34, 36, ROOM.mid); p(8, 48, 28, 24, ROOM.warm); p(12, 58, 20, 14, ROOM.glow);
  // a sconce on the back wall with two candles
  p(18, 30, 8, 1, C.goldDark); p(21, 31, 2, 3, C.goldDark); p(18, 27, 1, 3, C.white); p(25, 27, 1, 3, C.white); p(18, 25, 1, 2, ROOM.flame); p(25, 25, 1, 2, ROOM.flame);
  // the curtains, drawn back and tied
  p(5, 10, 7, 46, C.ribbonDark); p(6, 12, 4, 40, C.ribbon); p(6, 12, 1, 36, C.ribbonHi); p(5, 44, 8, 2, C.braidShade); p(5, 46, 5, 26, C.ribbonDark); p(6, 46, 2, 26, C.ribbon);
  p(32, 10, 7, 46, C.ribbonDark); p(34, 12, 4, 40, C.ribbon); p(34, 12, 1, 36, C.ribbonHi); p(31, 44, 8, 2, C.braidShade); p(34, 46, 5, 26, C.ribbonDark); p(36, 46, 2, 26, C.ribbon);
  p(9, 7, 26, 2, C.ribbonDark); p(12, 6, 20, 1, C.ribbon);                             // the pelmet
}

// Her balcony, 80 art px wide, in two pieces with whoever stands on it between them.
// `slab` (80 x 15, anchor the middle of its top): lit on top, on the corbels
// that carry it. `rail` (80 x 14, anchor the middle of its foot): the
// balustrade, which hides their feet, with roses over its ends.
function drawSlab(t) {
  const { p } = t;
  p(0, 0, 80, 1, C.stoneHi); p(0, 1, 80, 3, C.stoneLight); p(54, 1, 26, 3, C.stone); p(0, 4, 80, 1, C.stoneDark);
  for (const x of [9, 22, 31, 46, 58, 71]) p(x, 1, 1, 3, C.stoneDark);
  p(3, 5, 74, 1, C.stoneShade);
  for (const [x, w] of [[5, 7], [24, 6], [49, 6], [68, 7]]) {
    const far = x > 40;
    p(x, 5, w, 4, far ? C.stoneDark : C.stone); p(x, 5, w, 1, far ? C.stone : C.stoneLight);
    p(x + 1, 9, w - 2, 3, far ? C.stoneShade : C.stoneDark); p(x + 2, 12, w - 4, 2, C.stoneShade);
  }
}
function drawRail(t) {
  const { p } = t;
  // balusters: a stem with a belly, lit on the left
  for (let x = 7; x < 73; x += 6) {
    if (x > 34 && x < 44) continue;
    p(x + 1, 4, 1, 8, C.stoneLight); p(x, 6, 3, 4, C.stone); p(x, 6, 1, 4, C.stoneLight); p(x + 2, 7, 1, 3, C.stoneDark);
  }
  // posts at the ends and in the middle, where the braid goes over
  for (const [x, w] of [[0, 5], [37, 6], [75, 5]]) { p(x, 3, w, 11, C.stone); p(x, 3, 1, 11, C.stoneLight); p(x + w - 1, 3, 1, 11, C.stoneDark); p(x + 1, 6, w - 2, 1, C.stoneDark); }
  // the rails
  p(0, 0, 80, 1, C.stoneHi); p(0, 1, 80, 2, C.stoneLight); p(56, 1, 24, 2, C.stone); p(0, 3, 80, 1, C.stoneDark);
  p(0, 12, 80, 2, C.stone); p(0, 12, 80, 1, C.stoneLight); p(56, 12, 24, 1, C.stone);
  // roses over the left end, a spray at the right
  const leaf = (x, y) => { p(x, y, 3, 2, C.leaf); p(x, y, 1, 1, C.grassLight); p(x + 2, y + 1, 1, 1, C.leafDark); };
  const rose = (x, y) => { p(x, y, 3, 3, ROSE.base); p(x, y, 2, 1, ROSE.hi); p(x + 1, y + 1, 1, 1, ROSE.dark); p(x + 2, y + 2, 1, 1, ROSE.dark); };
  for (const [x, y] of [[1, 11], [4, 8], [0, 5], [6, 3], [11, 1], [9, 10], [14, 5], [72, 2], [76, 6], [70, 9], [77, 11]]) leaf(x, y);
  for (const [x, y] of [[2, 1], [8, 6], [3, 9], [74, 4], [76, 8]]) rose(x, y);
}

// The frog the witch turns him into (one of her tricks, finale.js), 14 x 12
// art px, looking right, anchor its feet: sitting, and stretched in a leap.
// It has kept his crown.
const FROG = { hi: '#8fe37a', base: '#4ab94a', shade: '#2c7d3a', belly: '#d8f2b0' };
function drawFrog(t, leap) {
  const { p, ellipse } = t;
  const y = leap ? -1 : 0;
  if (leap) {
    ellipse(6, 7, 5, 2, FROG.base); p(4, 8, 6, 1, FROG.belly); p(3, 5, 4, 1, FROG.hi);
    p(0, 9, 3, 1, FROG.shade); p(0, 10, 2, 1, FROG.base); p(1, 8, 2, 1, FROG.base);      // the hind legs, stretched
    p(11, 8, 2, 1, FROG.base); p(12, 9, 2, 1, FROG.shade);                               // a hand ahead
  } else {
    ellipse(6, 8, 5, 3, FROG.base); ellipse(7, 9, 3, 2, FROG.belly); p(3, 6, 3, 1, FROG.hi);
    p(1, 9, 4, 2, FROG.shade); p(0, 11, 5, 1, FROG.base);                                // the hind leg, folded
    p(10, 10, 2, 2, FROG.base); p(10, 11, 3, 1, FROG.shade);
  }
  // the head: two eyes that stand up, a wide mouth
  ellipse(9, 6 + y, 4, 2, FROG.base); p(7, 3 + y, 3, 3, FROG.base); p(10, 3 + y, 3, 3, FROG.base);
  p(7, 3 + y, 2, 1, FROG.hi); p(8, 4 + y, 1, 1, C.white); p(11, 4 + y, 1, 1, C.white); p(9, 4 + y, 1, 1, C.black); p(12, 4 + y, 1, 1, C.black);
  p(8, 7 + y, 5, 1, FROG.shade);
  // his crown
  p(8, 2 + y, 4, 1, C.gold); p(8, 1 + y, 1, 1, C.gold); p(10, 1 + y, 1, 1, C.gold); p(11, 1 + y, 1, 1, C.goldDark); p(9, 2 + y, 1, 1, C.gem);
}

// Its width and its rail's height (px), and how far from its middle the two of them stand on it.
export const BALCONY = { w: 80 * 4, rail: 14 * 4, stand: 76 };
export const RAPUNZEL_H = 50 * 4;
export function buildFinale() {
  const feet = { ax: 0.5, ay: 1 };
  const rapunzel = {};
  for (const pose of ['stand', 'cheer', 'fright', 'call']) rapunzel[pose] = makeSprite(26, 50, (t) => drawRapunzel(t, pose), undefined, { axPx: 12.5 * 4, ayPx: 50 * 4 });
  return {
    rapunzel,
    door: makeSprite(44, 72, drawDoor, feet),
    slab: makeSprite(80, 15, drawSlab, { ax: 0.5, ay: 0 }),
    rail: makeSprite(80, 14, drawRail, feet),
    frog: [false, true].map((leap) => makeSprite(14, 12, (t) => drawFrog(t, leap), feet)),
  };
}
