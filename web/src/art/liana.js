import { PX } from '../config.js';
import { PAL as C } from '../palette.js';
import { makeSprite } from './sprite.js';

// The liana he swings on (liana.js): a bindweed's shoot, two stems wound round each other, with heart-shaped leaves and
// a small white flower here and there, in a lighter and warmer green than anything that grows on the wall, so that it
// reads in front of ivy. At its end a big trumpet of a flower, which he holds: a bud, open, and gold when a tap throws
// him. In its knot at the branch a dormouse sleeps, its tail over its nose; when he swings it opens its eyes.
const VINE = { hi: '#e9f28e', stem: '#b9cf58', shade: '#7d9a3a', dark: '#4c6a2c' };
const LEAF = { hi: '#c6f06a', base: '#7ccb3f', shade: '#4b9a34', dark: '#2d6a32' };
const BELL = { hi: '#ffffff', base: '#ffe9f3', shade: '#f7b3d2', dark: '#d9739f', core: '#ffe27a', coreShade: '#e6b23c' };
const GOLD = { hi: '#fffbd6', base: '#ffe27a', shade: '#f6b93a', dark: '#c67f1e', core: '#ffffff', coreShade: '#ffe9a0' };
const DORM = { hi: '#e8b27c', base: '#c08450', shade: '#925c38', dark: '#5f3a28', belly: '#f6dcb8', ear: '#e79a8c' };

// A piece of it, 12 art px long: the two stems cross once in it, so the pieces join.
function drawBit(t, leaves, bloom) {
  const { p } = t, X = 7;
  const a = [0, 1, 1, 2, 2, 1, 1, 0, 0, 0, 0, 0], b = [2, 1, 1, 0, 0, 0, 1, 1, 2, 2, 2, 2];
  for (let y = 0; y < 12; y++) {
    p(X + b[y], y, 2, 1, VINE.shade); p(X + b[y] + 1, y, 1, 1, VINE.dark);
    p(X + a[y], y, 2, 1, VINE.stem); if (y % 4 !== 3) p(X + a[y], y, 1, 1, VINE.hi);
  }
  // a heart on a stalk: its tip hangs down
  for (const [y, side] of leaves) {
    const m = (x, w) => (side > 0 ? X + 4 + x : X - 1 - x - (w - 1));      // (mirrored at the stem)
    p(m(0, 1), y, 1, 1, VINE.shade);
    p(m(1, 2), y - 1, 2, 1, LEAF.hi); p(m(4, 1), y - 1, 1, 1, LEAF.base);
    p(m(1, 5), y, 5, 1, LEAF.base); p(m(1, 2), y, 2, 1, LEAF.hi);
    p(m(1, 5), y + 1, 5, 1, LEAF.base); p(m(5, 1), y + 1, 1, 1, LEAF.shade);
    p(m(2, 3), y + 2, 3, 1, LEAF.shade); p(m(3, 1), y + 3, 1, 1, LEAF.dark);
    p(m(3, 1), y, 1, 2, LEAF.shade);
  }
  if (bloom) {
    const [y, side] = bloom, x = side > 0 ? X + 4 : X - 5;
    p(x + 1, y, 2, 1, BELL.hi); p(x, y + 1, 4, 2, BELL.hi); p(x + 1, y + 3, 2, 1, BELL.shade); p(x + 1, y + 1, 1, 1, BELL.core); p(x + 3, y + 2, 1, 1, BELL.shade);
  }
}
// The flower at its end, its throat down. `open` 0: a bud, 1: wide.
function drawFlower(t, K, open) {
  const { p } = t, X = 8;
  // its green cup
  p(X, 0, 2, 2, VINE.stem); p(X, 0, 1, 2, VINE.hi); p(X - 1, 2, 4, 1, LEAF.base); p(X - 1, 3, 1, 1, LEAF.shade); p(X + 2, 3, 1, 1, LEAF.shade);
  if (!open) {
    p(X - 1, 3, 4, 2, K.base); p(X - 2, 5, 6, 3, K.base); p(X - 1, 8, 4, 2, K.shade); p(X, 10, 2, 2, K.dark);
    p(X - 1, 4, 1, 4, K.hi); p(X + 2, 5, 2, 3, K.shade); p(X + 1, 7, 1, 3, K.dark);
    return;
  }
  p(X - 1, 3, 4, 2, K.base); p(X - 2, 5, 6, 1, K.base); p(X - 3, 6, 8, 1, K.base); p(X + 2, 4, 1, 3, K.shade);
  // the rim: five lobes, the light on the left ones
  p(X - 6, 7, 14, 2, K.base); p(X - 7, 8, 16, 3, K.base); p(X - 6, 11, 14, 1, K.shade); p(X - 4, 12, 3, 1, K.dark); p(X + 2, 12, 4, 1, K.dark);
  p(X - 6, 7, 6, 1, K.hi); p(X - 7, 8, 4, 2, K.hi); p(X + 5, 9, 4, 2, K.shade); p(X + 8, 8, 1, 1, K.shade);
  // its throat, a star in it
  p(X - 3, 9, 8, 2, K.shade); p(X - 2, 9, 6, 1, K.dark); p(X - 1, 9, 4, 2, K.core); p(X, 11, 2, 1, K.coreShade); p(X + 2, 10, 1, 1, K.coreShade);
}
function drawKnot(t) {
  const { p } = t;
  p(2, 1, 11, 3, VINE.shade); p(1, 2, 13, 3, VINE.stem); p(3, 5, 9, 2, VINE.shade); p(5, 7, 4, 1, VINE.dark);
  p(2, 2, 5, 1, VINE.hi); p(8, 3, 4, 1, VINE.hi); p(4, 4, 3, 1, VINE.dark); p(10, 5, 2, 1, VINE.dark); p(6, 1, 1, 5, VINE.dark);
  p(13, 1, 3, 2, LEAF.base); p(13, 1, 2, 1, LEAF.hi); p(15, 3, 1, 1, LEAF.dark);
}
// The dormouse in the knot, curled up: a ball with round ears, big black eyes and a bushy tail; `awake`: its head is up
// and its eyes are wide.
function drawMouse(t, awake) {
  const { p } = t, y = awake ? 0 : 2, K = DORM;
  // the tail, up behind it and over its back
  p(12, 3, 3, 2, K.shade); p(13, 5, 3, 4, K.shade); p(12, 2, 2, 1, K.base); p(13, 3, 1, 3, K.base); p(15, 6, 1, 3, K.dark);
  // its body, a ball
  p(4, 6, 9, 1, K.hi); p(3, 7, 11, 3, K.base); p(4, 10, 10, 1, K.shade); p(11, 7, 3, 3, K.shade); p(3, 9, 5, 2, K.belly);
  // its head, wider than it is high, and the ears on it
  p(1, 1 + y, 3, 2, K.shade); p(8, 1 + y, 3, 2, K.shade); p(2, y, 1, 1, K.shade); p(9, y, 1, 1, K.shade); p(2, 1 + y, 1, 2, K.ear); p(9, 1 + y, 1, 2, K.ear);
  p(3, 2 + y, 6, 1, K.hi); p(1, 3 + y, 10, 3, K.base); p(2, 6 + y, 8, 1, K.base); p(2, 3 + y, 4, 1, K.hi);
  p(4, 5 + y, 4, 2, K.belly);
  if (awake) { p(2, 3 + y, 2, 3, C.black); p(8, 3 + y, 2, 3, C.black); p(2, 3 + y, 1, 1, C.white); p(8, 3 + y, 1, 1, C.white); }
  else { p(2, 5 + y, 2, 1, K.dark); p(8, 5 + y, 2, 1, K.dark); }
  p(5, 5 + y, 2, 1, K.ear);
}
// His arm, stretched up to hold on: the hand at the top, the shoulder under it and behind (drawn for one who looks right).
function drawArm(t, len, coat, coatDark, cuff) {
  const { p } = t;
  for (let i = 0; i < len; i++) { const x = 5 - Math.round(i * 4 / len); p(x, 4 + i, 3, 1, coat); p(x, 4 + i, 1, 1, coatDark); }
  p(5, 4, 3, 1, cuff);
  p(4, 0, 5, 4, C.skin); p(4, 3, 5, 1, C.skinShade); p(8, 1, 1, 2, C.skinShade); p(5, 1, 1, 2, C.skinShade);
}
export function buildLiana() {
  const bit = (leaves, bloom) => makeSprite(18, 12, (t) => drawBit(t, leaves, bloom), undefined, { axPx: 9 * PX, ayPx: 0 });
  const flower = (K, open) => makeSprite(18, 13, (t) => drawFlower(t, K, open), undefined, { axPx: 9 * PX, ayPx: 1 * PX });
  return {
    bits: [bit([[2, 1], [7, -1]]), bit([[4, -1]], [5, 1]), bit([[6, 1]]), bit([[3, 1], [8, -1]])],
    flower: { bud: flower(BELL, 0), open: flower(BELL, 1), gold: flower(GOLD, 1) },
    knot: makeSprite(17, 8, drawKnot, { ax: 0.42, ay: 0.4 }),
    mouse: [makeSprite(17, 11, (t) => drawMouse(t, false)), makeSprite(17, 11, (t) => drawMouse(t, true))],
    arm: makeSprite(10, 24, (t) => drawArm(t, 20, C.tunic, C.tunicDark, C.gold), undefined, { axPx: 6.5 * PX, ayPx: 2 * PX }),
  };
}
