import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The snapping plant (enemies.js Snapper): the greenhouse's own, 20 x 26
// art px, standing on the bottom middle. A clay pot, a thick stem with two
// leaves, and on it a bud as big as the pot: plum-coloured, striped lighter
// from its tip down, with green sepals under it. Shut, it is round and
// plump and reads as something to bounce on, which it is. Open, it is two
// jaws wide apart, a dark mouth, a row of small cream teeth on each and a
// tongue: it reads as what bites, which it does. In between it stirs: the
// seam parts a little and a tooth shows. Two small eyes on its upper half:
// dots when it is shut, wide when it is open.
// Frames: 0 shut, 1 stirring, 2 open, 3 dazed (shut and drooping to one
// side, the boost has knocked it silly).
const S = { pot: '#c8683a', potHi: '#e08a5a', potDark: '#8a4a28', rim: '#d8784a', stem: '#3f9a4a', stemHi: '#6fcf6a', stemDark: '#256a34', bud: '#8a3f8f', budHi: '#c070c4', budDark: '#5a2462', mouth: '#3a1238', tooth: '#fff4d8', tongue: C.ribbon };

const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

function drawSnapper(t, frame) {
  const { p } = t;
  // the pot
  rows(p, [[19, 4, 15]], S.rim); rows(p, [[20, 5, 14], [21, 5, 14], [22, 5, 14], [23, 6, 13], [24, 6, 13], [25, 7, 12]], S.pot);
  p(5, 20, 1, 3, S.potHi); p(6, 23, 1, 2, S.potHi); rows(p, [[25, 7, 12]], S.potDark); p(14, 20, 1, 3, S.potDark); p(13, 23, 1, 2, S.potDark);
  rows(p, [[19, 5, 8]], S.potHi);
  // the stem and its two leaves
  const droop = frame === 3 ? 2 : 0;
  p(9, 14, 2, 5, S.stem); p(9, 14, 1, 5, S.stemHi);
  rows(p, [[16, 4, 8], [17, 3, 7], [18, 4, 6]], S.stem); rows(p, [[16, 5, 8]], S.stemHi); p(3, 17, 1, 1, S.stemDark);
  rows(p, [[15, 11, 15], [16, 12, 16], [17, 13, 15]], S.stem); rows(p, [[15, 11, 14]], S.stemHi); p(16, 16, 1, 1, S.stemDark);
  const bx = droop, by = droop;
  // sepals under the bud
  rows(p, [[13 + by, 6 + bx, 13 + bx]], S.stemDark); p(5 + bx, 12 + by, 2, 1, S.stem); p(13 + bx, 12 + by, 2, 1, S.stem);
  if (frame === 2) {
    // open: the upper jaw thrown back, the lower one out, teeth on both, the tongue between
    rows(p, [[0, 6, 12], [1, 4, 14], [2, 3, 15], [3, 3, 16], [4, 3, 16]], S.bud);
    rows(p, [[0, 7, 10], [1, 5, 8]], S.budHi); p(15, 3, 1, 2, S.budDark);
    rows(p, [[5, 4, 16], [6, 4, 15], [7, 4, 15], [8, 4, 15]], S.mouth);
    for (const x of [4, 7, 10, 13, 16]) p(x, 5, 1, 1, S.tooth);
    for (const x of [5, 8, 11, 14]) p(x, 8, 1, 1, S.tooth);
    rows(p, [[7, 8, 12]], S.tongue); p(12, 6, 2, 1, S.tongue);
    rows(p, [[9, 3, 16], [10, 3, 16], [11, 4, 15], [12, 5, 14]], S.bud);
    rows(p, [[9, 4, 7], [10, 4, 5]], S.budHi); rows(p, [[12, 6, 14]], S.budDark); p(16, 9, 1, 2, S.budDark);
    p(6, 2, 2, 2, C.white); p(7, 3, 1, 1, C.black); p(12, 2, 2, 2, C.white); p(13, 3, 1, 1, C.black);      // its eyes, wide
    return;
  }
  // shut: a plump round bud, striped lighter from its tip
  rows(p, [[2 + by, 8 + bx, 11 + bx], [3 + by, 6 + bx, 13 + bx], [4 + by, 5 + bx, 14 + bx], [5 + by, 4 + bx, 15 + bx], [6 + by, 3 + bx, 16 + bx], [7 + by, 3 + bx, 16 + bx], [8 + by, 3 + bx, 16 + bx], [9 + by, 3 + bx, 16 + bx], [10 + by, 4 + bx, 15 + bx], [11 + by, 5 + bx, 14 + bx], [12 + by, 7 + bx, 12 + bx]], S.bud);
  rows(p, [[2 + by, 8 + bx, 10 + bx], [3 + by, 6 + bx, 9 + bx], [4 + by, 5 + bx, 7 + bx], [5 + by, 4 + bx, 6 + bx], [6 + by, 4 + bx, 5 + bx]], S.budHi);
  p(11 + bx, 4 + by, 1, 4, S.budHi); p(8 + bx, 5 + by, 1, 3, S.budHi);
  rows(p, [[11 + by, 6 + bx, 14 + bx], [12 + by, 7 + bx, 12 + bx]], S.budDark); p(16 + bx, 7 + by, 1, 3, S.budDark);
  // two small eyes on its upper half (shut tight when it is dazed)
  if (frame === 3) { p(6 + bx, 6 + by, 2, 1, S.budDark); p(12 + bx, 6 + by, 2, 1, S.budDark); }
  else { p(6 + bx, 5 + by, 1, 2, C.black); p(13 + bx, 5 + by, 1, 2, C.black); p(6 + bx, 5 + by, 1, 1, frame === 1 ? C.white : C.black); p(13 + bx, 5 + by, 1, 1, frame === 1 ? C.white : C.black); }
  if (frame === 1) {
    // it stirs: the seam parts, a tooth or two show
    rows(p, [[8 + by, 4, 15]], S.mouth); p(6, 8, 1, 1, S.tooth); p(10, 8, 1, 1, S.tooth); p(13, 8, 1, 1, S.tooth);
  } else {
    // the seam, shut tight (dazed: a wobbly one)
    for (let x = 4; x <= 15; x++) p(x + bx, 8 + by + (frame === 3 ? x % 2 : x % 4 === 0 ? 1 : 0), 1, 1, S.budDark);
  }
}

export function buildSnapper() {
  const R = [0, 1, 2, 3].map((f) => makeSprite(20, 26, (t) => drawSnapper(t, f)));
  return { R, L: R.map(flipH) };
}
