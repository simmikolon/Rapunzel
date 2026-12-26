import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';

// Hair ribbon tied around the braid. 34 x 20 art px. Surface at y = 2.
function drawRibbon(t, big = false, squash = 0) {
  const { p, poly, disc, ellipse } = t;
  const col = big ? C.bow : C.ribbon;
  const hi = big ? C.bowHi : C.ribbonHi;
  const dk = big ? C.bowDark : C.ribbonDark;
  const cx = t.w / 2;
  const top = 2 + squash;
  const loopRy = (big ? 6 : 5) - squash;
  const loopRx = big ? 9 : 7;
  // loops
  ellipse(cx - loopRx - 1, top + loopRy, loopRx, loopRy, col);
  ellipse(cx + loopRx + 1, top + loopRy, loopRx, loopRy, col);
  ellipse(cx - loopRx - 1, top + loopRy, loopRx - 3, loopRy - 2, dk);
  ellipse(cx + loopRx + 1, top + loopRy, loopRx - 3, loopRy - 2, dk);
  p(cx - loopRx - 4, top + 1, 4, 1, hi); p(cx + loopRx - 1, top + 1, 4, 1, hi);
  // knot
  p(cx - 2, top + loopRy - 2, 5, 5, col); p(cx - 2, top + loopRy - 2, 5, 1, hi); p(cx - 2, top + loopRy + 2, 5, 1, dk);
  // tails
  poly([[cx - 2, top + loopRy + 2], [cx - 7, t.h - 1], [cx - 3, t.h - 1], [cx, top + loopRy + 3]], col);
  poly([[cx + 1, top + loopRy + 3], [cx + 3, t.h - 1], [cx + 7, t.h - 1], [cx + 3, top + loopRy + 2]], col);
  p(cx - 5, t.h - 3, 1, 2, dk); p(cx + 4, t.h - 3, 1, 2, dk);
  if (big) {
    // sparkle on a bow spring
    p(cx - loopRx - 2, top - 1, 1, 1, C.white); p(cx + loopRx + 4, top + 1, 1, 1, C.white); p(cx, top - 2, 1, 1, C.white);
  }
}

// Plank swing hung on ropes between the trees. 56 x 11 art px. Solid from
// below (bonk). The ropes are drawn at runtime up to the top of the screen.
function drawPlank(t) {
  const { p, line } = t;
  p(0, 3, 56, 8, C.plank);
  p(0, 3, 56, 1, C.plankHi);
  p(0, 9, 56, 2, C.plankDark);
  line(8, 6, 22, 6, C.plankDark); line(30, 5, 46, 5, C.plankDark);
  line(12, 8, 26, 8, C.plankHi); line(36, 7, 50, 7, C.plankHi);
  p(17, 4, 1, 1, C.plankDark); p(38, 9, 1, 1, C.plankDark);
  // rope ends knotted through the plank
  p(3, 0, 3, 11, C.rope); p(50, 0, 3, 11, C.rope);
  p(2, 2, 5, 2, C.ropeDark); p(49, 2, 5, 2, C.ropeDark);
  p(3, 6, 3, 1, C.ropeDark); p(50, 6, 3, 1, C.ropeDark);
}

// A great toadstool on an old trunk (figures.js: it throws him across to the other tree). 50 x 36 art px, drawn for
// the right tree and mirrored for the left one: the stem comes out of a cushion of moss on the bark and bends up under
// the cap. Surface at y = 3, the cap's middle at x = 20. `down`: the cap pressed flat, its spots spread, the skirt
// round the stem flown up. Look 0 has a bee on it that takes off when he lands, look 1 a young one at its root.
const TOAD = {
  hi: '#ff8a70', base: '#e2403c', shade: '#b32a3a', dark: '#74202f', spot: '#fff6e6', spotShade: '#e8cfc0',
  gill: '#f3dfbf', gillShade: '#bd9a74', stemHi: '#fff6e0', stem: '#efdcb9', stemShade: '#c4a680', stemDark: '#8f7355',
};
function drawToad(t, look, down) {
  const { p, disc } = t, K = TOAD, d = down ? 4 : 0;
  // the stem: slim under the cap, thick where it leaves the bark
  const bend = Array.from({ length: 22 }, (_, i) => { const u = i / 21, v = 1 - u; return [v * v * 20 + 2 * u * v * 19 + u * u * 46, v * v * (14 + d) + 2 * u * v * 30 + u * u * 28, 2.1 + 1.9 * u * u]; });
  for (const [x, y, r] of bend) disc(x + 0.6, y + 1.2, r, K.stemDark);
  for (const [x, y, r] of bend) disc(x + 0.4, y + 0.4, r, K.stemShade);
  for (const [x, y, r] of bend) disc(x - 0.4, y - 0.6, r - 0.7, K.stem);
  for (const [x, y, r] of bend.slice(3, 17)) p(x - 0.4, y - r - (x > 27 ? 0 : -1), 2, 1, K.stemHi);
  // the moss it sits in
  for (const [x, y, r] of [[47, 22, 2], [46, 25, 2], [48, 29, 4], [45, 31, 2], [47, 34, 2]]) disc(x, y, r, C.mossDark);
  for (const [x, y, w] of [[44, 21, 4], [46, 25, 3], [43, 30, 3], [47, 31, 2], [46, 27, 1]]) { p(x, y, w, 1, C.moss); p(x + 1, y - 1, w - 1, 1, C.moss); }
  p(45, 20, 1, 1, C.grassLight); p(43, 29, 1, 1, C.grassLight); p(47, 25, 1, 1, C.grassLight);
  // the skirt round it
  if (down) { p(13, 19, 3, 1, K.stemHi); p(24, 19, 3, 1, K.stemHi); p(14, 20, 12, 1, K.stemHi); p(16, 21, 8, 1, K.stemShade); }
  else { p(17, 18, 7, 1, K.stemHi); p(15, 19, 10, 1, K.stemHi); p(14, 20, 12, 1, K.stem); p(14, 21, 2, 1, K.stem); p(18, 21, 3, 1, K.stem); p(23, 21, 2, 1, K.stem); p(16, 21, 2, 1, K.stemShade); p(21, 21, 2, 1, K.stemShade); }
  // the cap: a dome a little higher at its left, its rim worn at one place
  const rows = down
    ? [[11, 27], [5, 33], [2, 37], [0, 39], [0, 40], [0, 40], [2, 38]]
    : [[14, 23], [10, 28], [7, 31], [5, 34], [4, 35], [3, 36], [2, 37], [1, 38], [1, 39], [1, 39], [1, 39], [3, 37]];
  const top = 1 + (down ? 5 : 0), n = rows.length;
  p(5, top + n, 31, 1, K.gill); p(8, top + n + 1, 25, 1, K.gill); p(13, top + n + 2, 15, 1, K.gillShade);
  for (let x = 6; x < 36; x += 3) p(x, top + n, 1, 2, K.gillShade);
  rows.forEach(([a, b], i) => {
    const y = top + i, w = b - a + 1, low = n - 1 - i;
    p(a, y, w, 1, low === 0 ? K.dark : low === 1 ? K.shade : K.base);
    if (low > 1) p(b - 2 - Math.round(i * 0.7), y, 3 + Math.round(i * 0.7), 1, K.shade);
    if (i < n * 0.55) p(a + (i ? 1 : 0), y, Math.round(w * (0.6 - i * 0.07)), 1, K.hi);
  });
  if (!down) p(1, top + 10, 2, 1, K.shade);
  // its spots, big and small, as they fell
  const spots = down
    ? [[6, 1, 5, 2], [16, 0, 6, 2], [28, 1, 4, 2], [11, 4, 4, 1], [22, 3, 4, 2], [34, 3, 3, 1], [2, 4, 3, 1]]
    : [[10, 2, 5, 3], [19, 0, 4, 2], [27, 3, 4, 3], [17, 5, 5, 4], [5, 6, 3, 3], [34, 7, 3, 2], [10, 8, 4, 2], [26, 8, 4, 2], [2, 10, 2, 1]];
  for (const [x, y, w, h] of spots) {
    p(x, top + y, w, h, K.spot);
    if (h > 2) { p(x, top + y + h - 1, 1, 1, y > 4 ? K.base : K.hi); p(x + w - 1, top + y, 1, 1, y > 4 ? K.base : K.hi); }
    if (h > 1) p(x + 1, top + y + h - 1, w - 1, 1, K.spotShade);
  }
  if (look === 0) {
    const x = down ? 35 : 31, y = down ? 1 : 1;
    if (down) { p(x - 1, y - 1, 2, 1, C.white); p(x + 3, y - 1, 2, 1, C.white); }
    p(x, y, 4, 1, C.gold); p(x, y + 1, 4, 1, C.goldDark); p(x + 1, y, 1, 1, C.black); p(x + 3, y + 1, 1, 1, C.black); p(x - 1, y + 1, 1, 1, C.black);
  } else {
    const y = 18 + (down ? 1 : 0);
    p(38, y + 2, 2, 6, K.stem); p(39, y + 2, 1, 6, K.stemShade); p(38, y + 3, 1, 2, K.stemHi);
    p(37, y - 2, 4, 1, K.hi); p(35, y - 1, 7, 1, K.base); p(35, y - 1, 3, 1, K.hi); p(34, y, 9, 1, K.base); p(34, y + 1, 9, 1, K.shade); p(40, y, 3, 1, K.shade);
    p(36, y, 2, 1, K.spot); p(39, y - 1, 1, 1, K.spot); p(41, y, 1, 1, K.spot);
  }
}

export function buildPlatforms() {
  const ribbon = makeSprite(34, 20, (t) => drawRibbon(t, false, 0), undefined, { axPx: 17 * 4, ayPx: 2 * 4 });
  const ribbonSquash = makeSprite(34, 20, (t) => drawRibbon(t, false, 2), undefined, { axPx: 17 * 4, ayPx: 2 * 4 });
  const bow = makeSprite(42, 24, (t) => drawRibbon(t, true, 0), undefined, { axPx: 21 * 4, ayPx: 2 * 4 });
  const bowSquash = makeSprite(42, 24, (t) => drawRibbon(t, true, 3), undefined, { axPx: 21 * 4, ayPx: 2 * 4 });
  const plank = makeSprite(56, 11, (t) => drawPlank(t), undefined, { axPx: 28 * 4, ayPx: 3 * 4 });
  const toad = [0, 1].map((look) => [0, 1].map((f) => makeSprite(50, 36, (t) => drawToad(t, look, f), undefined, { axPx: 20 * 4, ayPx: 3 * 4 })));
  return { ribbon, ribbonSquash, bow, bowSquash, plank, toad };
}
