import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The hedgehog (enemies.js Hedgehog): the first one not to be landed on.
// 20 x 16 art px, facing RIGHT, standing on the bottom middle. A dome of
// dark spines whose tips are light and stand out of its outline at uneven
// heights, set by hand: what reads at a glance is "pointed", from above
// most of all. In front a small cream face with a long snout, a black
// nose, one eye and a blush. What he has of his own: the apple he carries
// home on his spines, as the hedgehog of the picture books does.
// Frames: 0 and 1 walking (the feet, a nod of the snout), 2 rolled up
// (a ball of spines all round, only his eyes looking out: he bristles
// when somebody is over him), 3 and 4 on his back (the boost threw him
// over): the belly up, broad, round and light, which is what reads as
// soft, the four feet in the air (they wriggle), dizzy eyes, the apple
// beside him.
const HOG = { spine: '#4a3528', mid: '#6e5038', lit: '#96724c', tip: '#f0dcae', face: C.belly, faceShade: '#d9b78a', foot: '#7a5236', apple: C.heart, appleHi: C.heartHi, appleDark: C.heartDark };

const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

function apple(p, x, y) {
  rows(p, [[y, x + 1, x + 2], [y + 1, x, x + 3], [y + 2, x, x + 3], [y + 3, x + 1, x + 2]], HOG.apple);
  p(x + 1, y + 1, 1, 1, HOG.appleHi); p(x + 3, y + 2, 1, 1, HOG.appleDark); p(x + 2, y + 3, 1, 1, HOG.appleDark);
  p(x + 2, y - 1, 1, 1, C.acornCap); p(x + 3, y - 1, 1, 1, C.grassLight);
}

function drawHedgehog(t, frame) {
  const { p } = t;
  const H = HOG;
  if (frame === 3 || frame === 4) {
    // on his back: the spines are a bowl under him, the belly a light mound over them
    rows(p, [[11, 2, 15], [12, 2, 16], [13, 3, 15], [14, 4, 14], [15, 6, 12]], H.spine);
    rows(p, [[13, 4, 14], [14, 6, 12]], H.mid);
    for (const [x, y] of [[1, 11], [1, 13], [2, 14], [4, 15], [8, 15], [13, 15], [15, 14], [16, 13], [17, 11]]) p(x, y, 1, 1, H.tip);
    rows(p, [[7, 5, 12], [8, 3, 14], [9, 2, 15], [10, 2, 16], [11, 3, 15]], H.face);
    rows(p, [[7, 6, 11], [8, 4, 9]], C.white);                       // the light on the belly
    rows(p, [[11, 4, 14]], H.faceShade);
    // the head, upside down at the right: the snout up in the air, dizzy eyes
    rows(p, [[7, 16, 18], [8, 15, 19], [9, 15, 19], [10, 16, 19], [11, 16, 18]], H.face);
    rows(p, [[8, 15, 15], [9, 15, 15], [10, 16, 16]], H.faceShade);    // where the chin meets the belly
    p(19, 7, 1, 1, C.black);                                          // nose, up in the air
    p(16, 10, 1, 1, C.black); p(17, 9, 1, 1, C.black); p(18, 10, 1, 1, C.black);      // an eye shut tight
    p(17, 11, 1, 1, C.cheek);
    // four feet in the air, wriggling
    const w = frame === 3 ? 0 : 1;
    p(4 + w, 5, 1, 2, H.foot); p(7 - w, 4, 1, 3, H.foot); p(10 + w, 4, 1, 3, H.foot); p(13 - w, 5, 1, 2, H.foot);
    p(4 + w, 4, 2, 1, H.face); p(7 - w, 3, 2, 1, H.face); p(10 + w, 3, 2, 1, H.face); p(13 - w, 4, 2, 1, H.face);
    return;
  }
  if (frame === 2) {
    // rolled up: a ball, spines out all round, the eyes looking out of it
    rows(p, [[5, 6, 12], [6, 4, 14], [7, 3, 15], [8, 2, 16], [9, 2, 16], [10, 2, 16], [11, 2, 16], [12, 3, 15], [13, 4, 14], [14, 6, 12]], H.spine);
    rows(p, [[6, 6, 11], [7, 5, 9]], H.lit); rows(p, [[9, 4, 8], [11, 6, 10], [8, 10, 13]], H.mid);
    // spikes: the long ones on top (a dark shaft, a light tip), short ones round the sides and underneath
    for (const [x, y] of [[6, 2], [9, 1], [12, 2]]) { p(x, y + 1, 1, 3, H.spine); p(x, y, 1, 1, H.tip); }
    for (const [x, y] of [[4, 4], [14, 4], [2, 6], [16, 6], [1, 8], [17, 9], [1, 11], [17, 12], [3, 13], [15, 14], [7, 15], [11, 15]]) p(x, y, 1, 1, H.tip);
    rows(p, [[9, 11, 15], [10, 11, 15]], H.face);                     // what shows of his face
    p(12, 9, 1, 2, C.black); p(14, 9, 1, 2, C.black); p(12, 9, 1, 1, C.white); p(14, 9, 1, 1, C.white);
    return;
  }
  const nod = frame === 1 ? 1 : 0;
  // the dome of spines: dark, lit along the top, the tips standing out of it
  rows(p, [[5, 5, 11], [6, 3, 13], [7, 2, 14], [8, 1, 15], [9, 1, 15], [10, 1, 15], [11, 1, 14], [12, 2, 13]], H.spine);
  rows(p, [[6, 5, 10], [7, 4, 8]], H.lit); rows(p, [[8, 3, 6], [9, 8, 11], [10, 4, 7], [8, 11, 13]], H.mid);
  for (const [x, y] of [[3, 3], [11, 2], [13, 4]]) { p(x, y + 1, 1, 3, H.spine); p(x, y, 1, 1, H.tip); }      // the long ones on top
  for (const [x, y] of [[5, 4], [9, 4], [1, 5], [0, 7], [0, 10], [15, 6], [2, 12]]) p(x, y, 1, 1, H.tip);
  // the face: a long snout, low, in front
  rows(p, [[9 + nod, 14, 17], [10 + nod, 14, 18], [11 + nod, 14, 18], [12 + nod, 13, 16]], H.face);
  rows(p, [[12 + nod, 13, 16]], H.faceShade);
  p(19, 10 + nod, 1, 1, C.black); p(18, 10 + nod, 1, 1, H.face);   // nose at the snout's tip
  p(15, 9 + nod, 1, 2, C.black); p(15, 9 + nod, 1, 1, C.white);     // eye
  p(14, 11 + nod, 1, 1, C.cheek);
  p(13, 7, 2, 2, H.mid); p(13, 7, 1, 1, H.lit);                     // ear
  // feet
  if (frame === 0) { p(3, 13, 3, 2, H.foot); p(11, 13, 3, 2, H.foot); p(3, 15, 3, 1, H.spine); p(11, 15, 3, 1, H.spine); }
  else { p(5, 13, 3, 2, H.foot); p(9, 13, 3, 2, H.foot); p(5, 15, 3, 1, H.spine); p(9, 15, 3, 1, H.spine); }
  // the apple he carries home
  apple(p, 6, frame === 1 ? 0 : 1);
}

export function buildHedgehog() {
  const R = [0, 1, 2, 3, 4].map((f) => makeSprite(20, 16, (t) => drawHedgehog(t, f)));
  return {
    R, L: R.map(flipH),
    apple: makeSprite(5, 6, (t) => apple(t.p, 0, 2)),      // lying beside him while he is on his back
  };
}
