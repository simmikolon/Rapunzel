import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The magpie (enemies.js Magpie): a thief, not a biter. 26 x 16 art px,
// facing RIGHT, anchor in the middle (she flies). Black and white as a
// magpie is: a black head, chest and back, a creamy belly, wings whose
// feathers flash white when they are spread, and a long tail with a green
// gloss held out behind. The dark of her needs a lighter plane (docs/ART.md):
// a blue sheen on the crown, the wing's root and the back. What she has of
// her own is not drawn here: the sun she carries in her beak (`loot`, the
// game puts it there and lets it glow).
// Frames: 0 wings up, 1 wings down, 2 knocked out (wings out, an X of an
// eye), 3 perched (wings folded, the tail down: she sits on her nest; its
// anchor is her feet).
const MAGPIE = { black: '#1a1a26', sheen: '#34508f', gloss: '#2a8f84', white: '#f6f1e6', shade: '#cdc3cc' };

// Row spans [y, x0, x1], as the stork is drawn: every edge stays on the grid.
const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

function drawMagpie(t, frame) {
  const { p, disc, ellipse } = t;
  const M = MAGPIE;
  if (frame === 3) {
    // perched: upright, the tail hanging down behind, the wing folded with its white shoulder
    rows(p, [[11, 5, 8], [12, 3, 7], [13, 2, 5], [14, 1, 4], [15, 0, 2]], M.black);
    rows(p, [[11, 5, 7], [12, 3, 5], [13, 2, 3]], M.gloss);
    ellipse(12, 9, 4, 4, M.black);
    rows(p, [[8, 13, 15], [9, 13, 16], [10, 13, 16], [11, 13, 15], [12, 12, 14]], M.white);
    rows(p, [[12, 12, 14]], M.shade); p(16, 10, 1, 1, M.shade);
    rows(p, [[6, 9, 12], [7, 8, 11]], M.white);                 // the shoulder
    rows(p, [[9, 8, 11]], M.sheen);                               // the folded wing's edge
    disc(16, 4, 3, M.black);
    rows(p, [[1, 15, 16]], M.sheen);
    p(17, 3, 2, 1, C.eyeWhite); p(18, 3, 1, 1, C.black);
    p(20, 4, 2, 1, C.beak); p(20, 5, 1, 1, C.goldDark);
    p(12, 14, 1, 2, C.beak); p(14, 14, 1, 2, C.beak);
    return;
  }
  const out = frame === 2;
  // the tail: long and wedge-shaped, held out behind, glossed green on top
  rows(p, [[6, 3, 7], [7, 0, 8], [8, 0, 8], [9, 2, 8], [10, 5, 8]], M.black);
  rows(p, [[6, 3, 6], [7, 1, 6]], M.gloss); p(1, 8, 2, 1, M.gloss);
  // body: black back and chest, creamy belly shaded underneath
  ellipse(13, 9, 5, 3, M.black);
  rows(p, [[10, 10, 16], [11, 10, 15], [12, 11, 14]], M.white);
  rows(p, [[12, 11, 14]], M.shade); p(10, 11, 1, 1, M.shade);
  rows(p, [[6, 11, 15]], M.sheen);                               // light along the back
  // head: a round black head, a white of an eye, a short beak
  disc(19, 5, 3, M.black);
  rows(p, [[2, 18, 19]], M.sheen);
  if (out) { p(19, 3, 1, 1, C.eyeRed); p(21, 3, 1, 1, C.eyeRed); p(20, 4, 1, 1, C.eyeRed); p(19, 5, 1, 1, C.eyeRed); p(21, 5, 1, 1, C.eyeRed); }
  else { p(20, 4, 2, 1, C.eyeWhite); p(21, 4, 1, 1, C.black); }
  p(23, 5, 2, 1, C.beak); p(23, 6, 1, 1, C.goldDark);
  // feet, tucked up in flight
  p(12, 13, 1, 1, C.beak); p(15, 13, 1, 1, C.beak);
  // the near wing: black at its root with the sheen, white flight feathers, black tips
  const wing = (up) => {
    const y = (i) => (up ? 6 - i : 9 + i);
    rows(p, [[y(0), 9, 15], [y(1), 9, 14], [y(2), 8, 13], [y(3), 8, 12], [y(4), 8, 11], [y(5), 8, 10], [y(6), 8, 9]], M.black);
    rows(p, [[y(2), 9, 12], [y(3), 9, 11], [y(4), 9, 10]], M.white);
    rows(p, [[y(1), 10, 13]], M.sheen);
    p(12, y(2), 1, 1, M.shade); p(11, y(3), 1, 1, M.shade);     // the feathers' shaded edge
  };
  if (frame === 0) wing(true);
  else if (frame === 1) wing(false);
  else {
    // knocked out: one wing thrown up and back, one down and forward
    rows(p, [[6, 9, 14], [5, 8, 12], [4, 6, 10], [3, 5, 8], [2, 4, 6]], M.black); rows(p, [[4, 7, 9], [3, 6, 7]], M.white);
    rows(p, [[11, 12, 17], [12, 14, 18], [13, 15, 19], [14, 17, 19]], M.black); rows(p, [[12, 15, 17], [13, 16, 18]], M.white);
  }
}

// What she steals, small in her beak: a sun of 5 x 5 art px, two frames (it glints).
function drawLoot(t, frame) {
  const { p } = t;
  p(1, 0, 3, 5, C.sun2); p(0, 1, 5, 3, C.sun2);
  p(1, 1, 2, 2, C.sun1); p(3, 3, 1, 1, C.sun3); p(2, 4, 2, 1, C.sun3); p(4, 2, 1, 2, C.sun3);
  if (frame) { p(1, 1, 1, 1, C.white); p(2, 0, 1, 1, C.sun1); }
}

// Her nest, 24 x 13 art px, standing on a branch (anchor at the bottom
// middle): a bowl of twigs, lit along its rim, with straws sticking out of
// it, and in it what a magpie keeps: a silver spoon and a ring with a red
// stone. The suns she brought lie over it as things to take (the game's).
function drawNest(t) {
  const { p } = t;
  // the hoard that never leaves: a spoon standing in it, a ring on the rim
  p(15, 0, 3, 2, C.springHi); p(16, 0, 1, 1, C.white); p(16, 2, 1, 3, C.poleHi);
  p(6, 2, 3, 1, C.gold); p(6, 3, 1, 1, C.gold); p(8, 3, 1, 1, C.goldDark); p(7, 1, 1, 1, C.gem);
  // the bowl
  rows(p, [[4, 3, 20], [5, 2, 21], [6, 2, 21], [7, 3, 20], [8, 4, 19], [9, 5, 18], [10, 7, 16], [11, 9, 14]], C.barkMid);
  rows(p, [[4, 4, 19], [5, 3, 8], [5, 12, 17]], C.barkLight);
  rows(p, [[8, 5, 18], [9, 6, 17]], C.barkDark); rows(p, [[10, 7, 16], [11, 9, 14]], C.barkDeep);
  // twigs laid across each other, by hand
  for (const [x, y, w] of [[5, 6, 3], [10, 6, 4], [16, 6, 3], [7, 7, 4], [13, 7, 3], [9, 8, 3], [15, 8, 2]]) p(x, y, w, 1, C.dryLight);
  for (const [x, y, w] of [[3, 6, 2], [8, 7, 2], [18, 7, 2], [6, 9, 3], [12, 9, 2]]) p(x, y, w, 1, C.barkDeep);
  // straws that stand out of the rim
  p(1, 4, 2, 1, C.broomStraw); p(0, 3, 1, 1, C.broomStraw); p(21, 4, 2, 1, C.broomStraw); p(23, 3, 1, 1, C.broomStraw);
  p(11, 3, 1, 1, C.broomStraw); p(12, 2, 1, 1, C.broomStraw); p(4, 3, 1, 1, C.dryLight); p(19, 3, 1, 1, C.dryLight);
}

export function buildMagpie() {
  const fly = [0, 1, 2].map((f) => makeSprite(26, 16, (t) => drawMagpie(t, f), { ax: 0.5, ay: 0.5 }));
  const perched = makeSprite(26, 16, (t) => drawMagpie(t, 3), { ax: 0.5, ay: 1 });
  const R = [...fly, perched];
  return {
    R, L: R.map(flipH),
    loot: [0, 1].map((f) => makeSprite(5, 5, (t) => drawLoot(t, f), { ax: 0.5, ay: 0.5 })),
    nest: makeSprite(24, 13, drawNest, { ax: 0.5, ay: 1 }),
  };
}
