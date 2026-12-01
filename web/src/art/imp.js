import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The imp (enemies.js Imp): the witch's kobold, 20 x 22 art px, sitting,
// facing RIGHT, anchor at his seat (the bottom middle of his body: his
// legs dangle over what he sits on). Her kin, so the witch's pale green
// skin; a head that is half of him, ears that stand out to both sides, a
// grin with one fang, and a red pointed cap whose tip flops behind him
// with a bobble on it: red is what one sees first, against the forest's
// greens and the night alike, and what says "mind this one". A purple
// waistcoat, bare feet, a thin tail with a barb. What he has of his own is
// in his hands: one of the witch's potion flasks, green and stoppered.
// Frames: 0 and 1 sitting (he swings his legs, the flask in his lap), 2
// wound up (the flask held high over his head: the telegraph), 3 thrown
// (the arm flung forward, the hand empty), 4 knocked off his seat (on his
// back, crosses for eyes, the cap come off).
const I = { skin: C.witchSkin, skinShade: '#a9c98f', skinDeep: '#86a970', cap: '#c9403a', capHi: '#ee6b55', capDark: '#8e2727', vest: C.witchDressHi, vestDark: C.witchDress, glass: '#bff3e2', potion: '#5fd66b', potionDark: '#2f9a4a', cork: C.plank };

const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

// A potion flask, 6 x 8 art px, upright: a cork, a short neck, a round belly half full of something green.
export function drawFlask(p, x, y) {
  p(x + 2, y, 2, 1, I.cork);
  p(x + 2, y + 1, 2, 2, I.glass);
  rows(p, [[y + 3, x + 1, x + 4], [y + 4, x, x + 5]], I.glass);
  rows(p, [[y + 5, x, x + 5], [y + 6, x, x + 5], [y + 7, x + 1, x + 4]], I.potion);
  p(x + 4, y + 6, 2, 1, I.potionDark); p(x + 3, y + 7, 2, 1, I.potionDark);
  p(x + 1, y + 4, 1, 2, C.white);
}

function drawImp(t, frame) {
  const { p, disc } = t;
  if (frame === 4) {
    // knocked off: on his back, feet in the air, the cap beside him
    rows(p, [[15, 5, 13], [16, 4, 14], [17, 4, 14], [18, 5, 13]], I.vest); rows(p, [[18, 5, 13]], I.vestDark);
    disc(14, 13, 4, I.skin); rows(p, [[16, 12, 16]], I.skinShade);
    p(18, 12, 2, 1, I.skin); p(9, 12, 2, 1, I.skin);                                            // ears
    p(12, 11, 1, 1, C.black); p(13, 12, 1, 1, C.black); p(12, 13, 1, 1, C.black); p(17, 11, 1, 1, C.black); p(16, 12, 1, 1, C.black); p(17, 13, 1, 1, C.black);      // eyes screwed shut
    p(14, 15, 2, 1, C.ribbonDark);
    p(5, 11, 2, 4, I.skin); p(8, 10, 2, 5, I.skin); p(4, 10, 3, 1, I.skinShade); p(8, 9, 3, 1, I.skinShade);      // feet up
    rows(p, [[19, 0, 4], [20, 0, 6], [21, 1, 7]], I.cap); rows(p, [[19, 0, 3]], I.capHi); p(7, 20, 2, 2, C.white);  // the cap
    return;
  }
  const swing = frame === 1 ? 1 : 0;
  // the tail, a thin curl behind him with a barb
  p(2, 16, 4, 1, I.skinDeep); p(1, 14, 1, 2, I.skinDeep); p(0, 12, 3, 2, I.skinDeep); p(1, 11, 1, 1, I.skinDeep);
  // legs dangling, bare feet
  p(8, 18, 2, 2 + swing, I.skin); p(12, 18, 2, 3 - swing, I.skin);
  p(8, 20 + swing, 3, 1, I.skinShade); p(12, 21 - swing, 3, 1, I.skinShade);
  // the body in its waistcoat
  rows(p, [[12, 7, 13], [13, 6, 14], [14, 6, 14], [15, 6, 14], [16, 6, 14], [17, 7, 13]], I.vest);
  rows(p, [[12, 7, 8], [13, 6, 7], [14, 6, 6]], '#5d4487'); rows(p, [[17, 7, 13]], I.vestDark);
  p(10, 13, 1, 4, I.skin); p(10, 14, 1, 1, C.gold); p(10, 16, 1, 1, C.gold);                        // his belly showing, two buttons
  // the head: big, round, with ears that stand out
  disc(11, 7, 5, I.skin);
  rows(p, [[11, 8, 14], [12, 9, 13]], I.skinShade);
  rows(p, [[5, 3, 5], [6, 2, 5], [7, 3, 5]], I.skin); p(3, 6, 2, 1, I.skinShade);                    // the near ear
  rows(p, [[5, 16, 18], [6, 16, 19], [7, 16, 18]], I.skin); p(17, 6, 2, 1, I.skinShade);             // the far one
  // the face: two eyes with a glint, cheeks, a grin with one fang
  p(9, 6, 2, 2, C.black); p(13, 6, 2, 2, C.black); p(9, 6, 1, 1, C.white); p(13, 6, 1, 1, C.white);
  p(7, 8, 2, 1, C.cheek); p(15, 8, 2, 1, C.cheek);
  rows(p, [[9, 9, 14]], C.ribbonDark); p(8, 8, 1, 1, C.ribbonDark); p(15, 8, 1, 1, C.ribbonDark); p(13, 9, 1, 2, C.white);
  p(16, 7, 1, 1, I.skinShade);                                                                    // a snub nose
  // the red cap: a band over his brow, a point that flops back, a bobble
  rows(p, [[3, 7, 15], [2, 7, 14], [1, 6, 12], [0, 4, 9]], I.cap);
  rows(p, [[1, 2, 5], [2, 1, 3]], I.cap);
  rows(p, [[3, 7, 15]], I.capDark); rows(p, [[1, 7, 11], [0, 5, 8]], I.capHi);
  p(0, 3, 2, 2, C.white); p(0, 3, 1, 1, C.stoneLight);
  // his arms, and the flask
  if (frame === 2) {
    // wound up: the flask high over his head
    p(14, 9, 2, 4, I.skin); p(15, 5, 2, 5, I.skin); p(15, 4, 3, 2, I.skin);
    drawFlask(p, 14, -4);
  } else if (frame === 3) {
    // thrown: the arm flung out before him
    p(14, 12, 4, 2, I.skin); p(17, 11, 3, 2, I.skin); p(19, 10, 1, 1, I.skinShade);
  } else {
    // sitting: both hands round the flask in his lap
    p(13, 13, 3, 2, I.skin); p(7, 14, 2, 2, I.skin);
    drawFlask(p, 14, 9 + swing);
    p(13, 15, 2, 1, I.skinShade);
  }
}

export function buildImp() {
  // (four art px of room over his head for the flask held high; he sits on row 18)
  const R = [0, 1, 2, 3, 4].map((f) => makeSprite(20, 26, (t) => drawImp(t, f), undefined, { shift: [0, 4], axPx: 10 * 4, ayPx: 22 * 4 }));
  return {
    R, L: R.map(flipH),
    flask: makeSprite(6, 8, (t) => drawFlask(t.p, 0, 0), { ax: 0.5, ay: 0.5 }),
  };
}
