import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The broom (enemies.js Broom): the potion room's own, the one the witch's
// apprentice bewitched to fetch water and could not stop again. 22 x 28
// art px, standing on the bottom middle, drawn walking to the right. A
// stick with a carved knob for a head (two dot eyes, a mouth that is a
// knot in the wood), a red binding, and a skirt of straw that parts into
// two feet it waddles on. Two short arms, and in each hand a wooden pail
// brim-full of water: that is its own, the pails swing against its step
// and slop over.
// Frames: 0 and 1 the walk (the feet and the pails in turn), 2 the sweep
// (it leans back and kicks its straw forward, the pails fly up behind
// it). `down` is the broom knocked over, 30 x 12: on its back along the
// ledge, eyes two crosses, the pails tipped and a puddle between them.
const B = {
  wood: C.plank, woodHi: C.plankHi, woodDark: C.plankDark,
  straw: '#d9a84a', strawHi: '#f6dc8a', strawShade: '#a8742a', strawDark: '#7a5220',
  band: C.ribbon, bandDark: '#a02848',
  pail: '#8a6a4a', pailHi: '#b8946a', pailDark: '#5a422e', hoop: '#aab0c0', hoopDark: '#6a7084',
  water: '#7ad0f0', waterHi: '#e6f8ff', waterDark: '#3f8fc0',
};
export const BROOM_LOOK = { water: [B.water, B.waterHi, B.waterDark] };

const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

// A pail hanging from a hand at (x, y): its bail, its staves, two hoops, the water to the brim.
function pail(p, x, y, slop) {
  p(x - 2, y + 1, 1, 2, B.hoop); p(x + 2, y + 1, 1, 2, B.hoopDark); p(x - 1, y, 3, 1, B.hoop);      // the bail
  p(x - 2, y + 3, 5, 5, B.pail); p(x - 2, y + 3, 1, 5, B.pailHi); p(x + 2, y + 3, 1, 5, B.pailDark); p(x - 1, y + 8, 3, 1, B.pailDark);
  p(x - 2, y + 4, 5, 1, B.hoop); p(x + 2, y + 4, 1, 1, B.hoopDark); p(x - 2, y + 7, 5, 1, B.hoopDark);
  p(x - 2, y + 3, 5, 1, B.water); p(x - 1, y + 3, 2, 1, B.waterHi);
  if (slop) { p(x + slop * 3, y + 2, 1, 1, B.water); p(x + slop * 4, y + 4, 1, 1, B.waterDark); }
}

function drawBroom(t, frame) {
  const { p } = t;
  const sweep = frame === 2, lean = sweep ? -2 : 0, step = frame === 1 ? 1 : 0;
  // the straw skirt, parting into two feet
  const k = sweep ? 3 : 0;      // kicked forward
  rows(p, [[19, 8 + k, 13 + k], [20, 7 + k, 14 + k], [21, 6 + k, 15 + k], [22, 6 + k, 16 + k], [23, 5 + k, 16 + k], [24, 5 + k, 17 + k]], B.straw);
  rows(p, [[19, 8 + k, 9 + k], [20, 7 + k, 8 + k], [21, 6 + k, 7 + k], [22, 6 + k, 6 + k]], B.strawHi);
  rows(p, [[22, 15 + k, 16 + k], [23, 14 + k, 16 + k], [24, 14 + k, 17 + k]], B.strawShade);
  for (const x of [9, 12, 14]) p(x + k, 21, 1, 4, B.strawShade);
  p(10 + k, 20, 1, 3, B.strawHi);
  if (sweep) {
    rows(p, [[25, 9, 20], [26, 11, 21], [27, 14, 21]], B.straw); rows(p, [[25, 9, 11], [26, 11, 12]], B.strawHi); rows(p, [[27, 17, 21]], B.strawShade); p(20, 26, 2, 1, B.strawDark);
  } else {
    // two feet, one after the other
    const a = step, b = 1 - step;
    rows(p, [[25, 4, 9], [26 - a, 3, 9]], B.straw); rows(p, [[27 - a, 3, 8]], B.strawShade); p(3, 26 - a, 2, 1, B.strawHi);
    rows(p, [[25, 12, 18], [26 - b, 12, 18]], B.straw); rows(p, [[27 - b, 13, 18]], B.strawShade); p(17, 26 - b, 2, 1, B.strawDark);
    p(10, 25, 2, 3, null);
  }
  // the binding
  p(8 + (sweep ? 1 : 0), 17, 6, 2, B.band); p(8 + (sweep ? 1 : 0), 18, 6, 1, B.bandDark); p(13 + (sweep ? 1 : 0), 16, 2, 2, B.band);
  // the stick, and its knob of a head
  for (let y = 6; y < 17; y++) { const x = 10 + Math.round(lean * (17 - y) / 12); p(x, y, 2, 1, B.wood); p(x, y, 1, 1, B.woodHi); }
  const hx = 8 + lean;
  rows(p, [[0, hx + 1, hx + 4], [1, hx, hx + 5], [2, hx, hx + 5], [3, hx, hx + 5], [4, hx, hx + 5], [5, hx + 1, hx + 4]], B.wood);
  rows(p, [[0, hx + 1, hx + 3], [1, hx, hx + 1], [2, hx, hx]], B.woodHi); p(hx + 5, 3, 1, 2, B.woodDark); rows(p, [[5, hx + 2, hx + 4]], B.woodDark);
  p(hx + 2, 2, 1, 2, C.black); p(hx + 4, 2, 1, 2, C.black); p(hx + 2, 2, 1, 1, C.white); p(hx + 4, 2, 1, 1, C.white);
  p(hx + 3, 4, 2, 1, B.woodDark);
  // the arms and the pails: they swing against the step, and fly up behind it when it sweeps
  const ay = 9, sx = 10 + Math.round(lean * 0.6);
  if (sweep) {
    p(sx - 5, ay - 2, 5, 2, B.wood); p(sx - 5, ay - 2, 5, 1, B.woodHi); pail(p, sx - 6, ay - 4, -1);
    p(sx + 2, ay, 5, 2, B.wood); p(sx + 2, ay, 5, 1, B.woodHi); pail(p, sx + 7, ay, 1);
  } else {
    const l = step ? 1 : 0, r = step ? 0 : 1;
    p(sx - 3, ay, 3, 2, B.wood); p(sx - 3, ay, 3, 1, B.woodHi); p(sx - 6, ay + 1 + l, 3, 2, B.wood); p(sx - 6, ay + 1 + l, 3, 1, B.woodHi); pail(p, sx - 6, ay + 2 + l, l ? -1 : 0);
    p(sx + 2, ay, 3, 2, B.wood); p(sx + 2, ay, 3, 1, B.woodHi); p(sx + 5, ay + 1 + r, 3, 2, B.wood); p(sx + 5, ay + 1 + r, 3, 1, B.woodHi); pail(p, sx + 7, ay + 2 + r, r ? 1 : 0);
  }
}

// Knocked over, 30 x 12: on its back along the ledge, head to the right.
function drawDown(t) {
  const { p } = t;
  // the straw, to the left
  rows(p, [[5, 0, 7], [6, 0, 8], [7, 0, 8], [8, 0, 8], [9, 0, 7], [10, 1, 6]], B.straw); rows(p, [[5, 0, 6], [6, 0, 3]], B.strawHi); rows(p, [[9, 0, 7], [10, 1, 6]], B.strawShade); p(3, 7, 4, 1, B.strawShade);
  p(8, 6, 2, 4, B.band); p(8, 9, 2, 1, B.bandDark);
  // the stick and the head
  p(10, 7, 13, 2, B.wood); p(10, 7, 13, 1, B.woodHi);
  rows(p, [[4, 24, 27], [5, 23, 28], [6, 23, 28], [7, 23, 28], [8, 23, 28], [9, 24, 27]], B.wood); p(24, 4, 3, 1, B.woodHi); p(23, 5, 2, 1, B.woodHi); p(24, 9, 4, 1, B.woodDark);
  for (const [x, y] of [[24, 5], [26, 5], [25, 6], [24, 7], [26, 7]]) p(x, y, 1, 1, C.black); p(27, 8, 1, 1, B.woodDark);
  // the pails, tipped, and what was in them
  p(12, 2, 5, 5, B.pail); p(12, 2, 5, 1, B.pailHi); p(13, 2, 1, 5, B.hoop); p(16, 2, 1, 5, B.hoopDark); p(12, 6, 5, 1, B.pailDark); p(11, 3, 1, 3, B.water);
  p(17, 9, 5, 3, B.pail); p(17, 9, 1, 3, B.pailHi); p(21, 9, 1, 3, B.pailDark); p(17, 10, 5, 1, B.hoop);
  rows(p, [[11, 5, 16]], B.water); p(7, 11, 3, 1, B.waterHi); p(10, 10, 1, 1, B.water); p(22, 11, 3, 1, B.water);
}

export function buildBroom() {
  const R = { walk: [0, 1].map((f) => makeSprite(22, 28, (t) => drawBroom(t, f))), sweep: makeSprite(22, 28, (t) => drawBroom(t, 2)), down: makeSprite(30, 12, drawDown) };
  return { R, L: { walk: R.walk.map(flipH), sweep: flipH(R.sweep), down: flipH(R.down) } };
}
