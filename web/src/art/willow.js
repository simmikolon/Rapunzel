import { PX } from '../config.js';
import { PAL as C } from '../palette.js';
import { makeSprite } from './sprite.js';

// The willow rod (willow.js): six pieces from the trunk to the tip, thinner and thinner, in the red of a young willow's
// bark, so that among brown boughs it is seen at a glance to be something else; silver catkins and a few narrow leaves
// on it. And the robin that sits at its end. All drawn for the rod of the left tree, which grows to the right.
const ROD = { hi: '#ffb685', base: '#e0713f', shade: '#a94a33', dark: '#6c2f2e' };
const CATKIN = { hi: '#f6f8fc', base: '#cbd3e2', shade: '#8e99b4', cup: '#7b4634' };
const LEAF = { hi: '#cdef7c', base: '#86c74b', shade: '#4f8f3b' };
const ROBIN = { back: '#8f6b4a', backHi: '#b58d62', wing: '#6b4c38', breast: '#ff7a3c', breastHi: '#ffa463', belly: '#f7ead6', beak: '#f2b23a', leg: '#5a3b30' };

const THICK = [5, 5, 4, 4, 3, 2];
// A catkin: a fat round silver bud in its brown cup. It stands on the rod, or lies along under it (hanging straight
// down, a row of them was a row of teeth).
function catkin(p, x, y, up) {
  if (up) { p(x, y - 1, 2, 1, CATKIN.cup); p(x, y - 4, 3, 3, CATKIN.base); p(x, y - 5, 2, 1, CATKIN.base); p(x, y - 4, 1, 2, CATKIN.hi); p(x + 2, y - 3, 1, 2, CATKIN.shade); }
  else { p(x, y, 1, 2, CATKIN.cup); p(x + 1, y, 3, 2, CATKIN.base); p(x + 1, y, 2, 1, CATKIN.hi); p(x + 2, y + 1, 2, 1, CATKIN.shade); }
}
function leaf(p, x, y, dir) {      // (narrow, hanging outward)
  p(x, y, 1, 1, LEAF.shade); p(x + dir, y + 1, 1, 2, LEAF.base); p(x + 2 * dir, y + 2, 1, 3, LEAF.base); p(x + dir, y + 1, 1, 1, LEAF.hi); p(x + 2 * dir, y + 5, 1, 1, LEAF.shade);
}
// What sits on the pieces, by which it is: [x, up] of the catkins, [x, dir] of the leaves.
const ON = [{ c: [], l: [[6, 1]] }, { c: [[1, true]], l: [] }, { c: [[4, false]], l: [[1, -1]] }, { c: [[2, true]], l: [[6, 1]] }, { c: [[4, false]], l: [[2, -1]] }, { c: [[0, true]], l: [[4, 1]] }];
const TOP = 5;      // (the rod's upper edge in its tile)
function drawRod(t, i) {
  const { p } = t, h = THICK[i], n = THICK[i + 1] || 1;
  for (const [x, d] of ON[i].l) leaf(p, x, TOP + h - 1, d);
  for (const [x, up] of ON[i].c) if (!up) catkin(p, x, TOP + h - 1, false);
  for (let x = 0; x < 9; x++) {
    const k = x < 5 ? h : n;      // (thinner toward the next piece)
    p(x, TOP, 1, 1, ROD.hi); if (k > 1) p(x, TOP + 1, 1, k - 1, ROD.base);
    if (k > 2) p(x, TOP + k - 1, 1, 1, ROD.shade); if (k > 3) p(x, TOP + k - 2, 1, 1, x % 4 === 1 ? ROD.base : ROD.shade);
  }
  p(2, TOP, 1, 1, ROD.base); p(7, TOP + 1, 1, 1, ROD.dark); if (h > 3) p(4, TOP + 2, 1, 1, ROD.dark);
  for (const [x, up] of ON[i].c) if (up) catkin(p, x, TOP, true);
}
// Where it grows out of the old trunk: a knob of its bark, moss on it.
function drawRoot(t) {
  const { p } = t;
  p(2, 2, 5, 9, ROD.shade); p(1, 3, 7, 6, ROD.base); p(2, 2, 4, 2, ROD.hi); p(6, 5, 2, 4, ROD.shade); p(3, 7, 2, 2, ROD.dark); p(3, 10, 3, 2, ROD.dark);
  p(0, 1, 5, 2, C.moss); p(1, 0, 3, 1, LEAF.base); p(0, 3, 2, 2, C.mossDark);
}
// The robin, looking out over the end: sitting; holding on, all eyes; and flung up, its wings up and down.
function drawRobin(t, f) {
  const { p } = t, y = f === 1 ? 1 : 0, K = ROBIN;
  if (f > 1) {
    const up = f === 2;
    p(3, 5, 6, 4, K.back); p(5, 6, 4, 4, K.breast); p(4, 9, 4, 1, K.belly); p(1, 6, 2, 1, K.wing); p(0, 7, 2, 1, K.wing);
    p(6, 3, 5, 4, K.back); p(8, 5, 3, 3, K.breast); p(6, 3, 3, 1, K.backHi); p(11, 5, 2, 1, K.beak); p(8, 4, 2, 2, C.white); p(9, 4, 1, 1, C.black);
    if (up) { p(3, 0, 3, 5, K.wing); p(2, 1, 2, 3, K.back); p(4, 0, 1, 4, K.backHi); } else { p(3, 8, 4, 3, K.wing); p(2, 10, 3, 2, K.back); p(4, 8, 2, 1, K.backHi); }
    p(5, 10, 1, 2, K.leg); p(7, 10, 1, 2, K.leg);
    return;
  }
  // a round ball of a bird: its tail out behind it
  p(0, 5 + y, 3, 1, K.wing); p(1, 6 + y, 3, 1, K.wing);
  p(3, 3 + y, 7, 6, K.back); p(4, 2 + y, 5, 1, K.back); p(4, 2 + y, 4, 1, K.backHi); p(3, 4 + y, 2, 1, K.backHi);
  p(3, 6 + y, 4, 2, K.wing); p(7, 4 + y, 4, 4, K.breast); p(7, 4 + y, 3, 1, K.breastHi); p(5, 8 + y, 5, 2, K.belly); p(10, 8 + y, 1, 1, K.breast);
  p(11, 4 + y, 2, 1, K.beak);
  if (f === 1) { p(7, 2 + y, 3, 3, C.white); p(8, 3 + y, 2, 2, C.black); } else p(8, 3 + y, 1, 2, C.black);
  p(5, 10 + y, 1, 2 - y, K.leg); p(8, 10 + y, 1, 2 - y, K.leg);
}
export function buildWillow() {
  return {
    rod: THICK.map((_, i) => makeSprite(10, 16, (t) => drawRod(t, i), undefined, { axPx: 0.5 * PX, ayPx: TOP * PX })),
    root: makeSprite(9, 12, drawRoot, undefined, { axPx: 3 * PX, ayPx: 4 * PX }),
    robin: [0, 1, 2, 3].map((f) => makeSprite(13, 12, (t) => drawRobin(t, f), undefined, { axPx: 7 * PX, ayPx: 12 * PX })),
  };
}
