import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The witch's apprentice (enemies.js Apprentice): a little witch on a broom
// too big for her, 28 x 30 art px, flying RIGHT, anchor in the middle. She
// is the witch in small and in sweet: the same pale green skin, the same
// dark dress and hat, but a round head a third of her, a grin with a tooth
// missing, freckled cheeks, two orange pigtails that stream behind her,
// striped stockings on legs that dangle, and a hat so much too big that
// its brim sits over her eyes: she does not see where she is going, which
// is what she does in the game. The hat has a patch. A dark figure, so it
// carries light things all over (docs/ART.md): the hat's lit edge and gold
// band, the patch, the pigtails, the stockings, the straw.
// Frames: 0 and 1 flying (she bobs on the broom, the pigtails and the
// hat's tip go the other way), 2 bumped (the hat knocked up off her face,
// so that for once one sees her eyes, which are crosses; her mouth an O):
// dazed in the air after a trunk, and tumbling when a pogo has got her.
const A = { skin: C.witchSkin, skinShade: '#a9c98f', hair: '#e07a2e', hairHi: '#f5a352', hairDark: '#a8521c', sock: '#f2ece0', sockDark: C.witchDressHi, patch: C.ribbon, patchHi: C.ribbonHi };

const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

function drawApprentice(t, frame) {
  const { p, disc } = t;
  const bob = frame === 1 ? 1 : 0, bumped = frame === 2;
  // the broom: a long handle, a big bushel of straw behind, bound twice
  p(4, 22, 23, 2, C.broom); p(4, 22, 23, 1, C.plankHi); p(26, 22, 2, 2, C.plankDark);
  rows(p, [[19, 1, 5], [20, 0, 6], [21, 0, 7], [22, 0, 7], [23, 0, 7], [24, 0, 6], [25, 1, 6], [26, 2, 4]], C.broomStraw);
  rows(p, [[20, 0, 3], [21, 0, 1]], C.lanternHi); rows(p, [[24, 0, 5], [25, 1, 6], [26, 2, 4]], C.ropeDark);
  p(0, 18 + bob, 1, 1, C.broomStraw); p(3, 17 + bob, 1, 2, C.broomStraw); p(1, 27, 1, 1, C.ropeDark);      // loose straws
  p(7, 20, 1, 6, C.broom); p(6, 21, 1, 4, C.plankDark);
  // legs dangling in striped stockings, boots with a curl
  for (const lx of [13, 17]) {
    const sw = lx === 13 ? bob : -bob;
    p(lx + sw, 24, 2, 1, A.sock); p(lx + sw, 25, 2, 1, A.sockDark); p(lx + sw, 26, 2, 1, A.sock);
    p(lx + sw, 27, 3, 2, C.witchHat); p(lx + sw + 3, 27, 1, 1, C.witchHat); p(lx + sw, 27, 2, 1, C.witchDressHi);
  }
  // the dress, a little bell of it, sitting on the handle
  rows(p, [[15 + bob, 12, 18], [16 + bob, 11, 19], [17 + bob, 11, 19], [18 + bob, 10, 20], [19 + bob, 10, 20], [20 + bob, 10, 20], [21, 10, 20], [22, 10, 20], [23, 11, 19]], C.witchDress);
  rows(p, [[16 + bob, 12, 13], [17 + bob, 11, 12], [18 + bob, 11, 12], [19 + bob, 11, 11], [20 + bob, 11, 11]], C.witchDressHi);
  p(11, 23, 9, 1, C.ribbonDark);                                                         // the hem
  // arms out to the handle, small green hands
  p(18, 17 + bob, 4, 2, C.witchDress); p(21, 19 + bob, 2, 3, C.witchDress); p(21, 21, 3, 2, A.skin);
  // pigtails streaming behind, tied
  const py = 10 + bob - (frame === 1 ? 2 : 0);
  rows(p, [[py, 5, 9], [py + 1, 3, 9], [py + 2, 2, 7], [py + 3, 2, 4]], A.hair);
  rows(p, [[py, 6, 9], [py + 1, 4, 6]], A.hairHi); rows(p, [[py + 3, 2, 4]], A.hairDark);
  p(8, py, 2, 3, C.ribbon); p(8, py, 1, 1, C.ribbonHi);
  // the head: round, pale green, freckled, her hair coming out from under the hat on both sides
  const hy = 9 + bob;
  disc(15, hy, 5, A.skin);
  p(10, hy - 1, 1, 4, A.hair); p(9, hy, 1, 2, A.hairDark); p(20, hy - 1, 1, 2, A.hair);
  rows(p, [[hy + 4, 12, 18], [hy + 5, 13, 17]], A.skinShade);
  p(12, hy + 2, 2, 1, C.cheek); p(18, hy + 2, 2, 1, C.cheek); p(11, hy + 1, 1, 1, A.skinShade); p(19, hy + 3, 1, 1, A.skinShade);
  p(20, hy + 1, 2, 1, A.skin); p(21, hy + 2, 1, 1, A.skinShade);                          // a small pointed nose
  if (bumped) {
    // for once one sees her eyes: two crosses; and her mouth is an O
    for (const ex of [11, 17]) { p(ex, hy - 2, 1, 1, C.black); p(ex + 2, hy - 2, 1, 1, C.black); p(ex + 1, hy - 1, 1, 1, C.black); p(ex, hy, 1, 1, C.black); p(ex + 2, hy, 1, 1, C.black); }
    p(15, hy + 3, 2, 2, C.ribbonDark); p(15, hy + 3, 1, 1, C.black);
  } else {
    // a grin from ear to ear with a tooth missing
    rows(p, [[hy + 3, 14, 18]], C.ribbonDark); p(13, hy + 2, 1, 1, C.ribbonDark); p(19, hy + 2, 1, 1, C.ribbonDark);
    p(16, hy + 3, 1, 1, C.white);
  }
  // the hat: far too big. Its brim sits over her eyes (knocked up when she is bumped), its tip flops back.
  const by = bumped ? hy - 5 : hy - 2, tip = frame === 1 ? 1 : 0;
  rows(p, [[by, 8, 23], [by + 1, 9, 22]], C.witchHat);
  rows(p, [[by, 8, 22]], C.witchDressHi);                                                // the brim's lit edge
  rows(p, [[by - 1, 10, 20], [by - 2, 10, 19], [by - 3, 10, 18], [by - 4, 9, 16], [by - 5, 8, 14], [by - 6, 6, 12]], C.witchHat);
  rows(p, [[by - 7 + tip, 4, 9], [by - 6 + tip, 3, 5]], C.witchHat);
  rows(p, [[by - 2, 10, 11], [by - 3, 10, 11], [by - 4, 9, 10], [by - 5, 8, 9], [by - 6, 6, 8]], C.witchDressHi);      // lit along its back
  rows(p, [[by - 1, 10, 20]], C.gold); p(14, by - 1, 2, 1, C.goldDark);                    // the band and its buckle
  p(15, by - 4, 2, 2, A.patch); p(15, by - 4, 1, 1, A.patchHi); p(17, by - 3, 1, 1, C.witchDressHi); p(14, by - 5, 1, 1, C.witchDressHi);   // the patch, stitched
}

export function buildApprentice() {
  const R = [0, 1, 2].map((f) => makeSprite(28, 30, (t) => drawApprentice(t, f), { ax: 0.5, ay: 0.55 }));
  return { R, L: R.map(flipH) };
}
