import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The star sprite (enemies.js StarSprite): the observatory's own, a small
// star that should be in bed and rides round the hoop of planets instead.
// 18 x 16 art px, from its middle, drawn flying to the right: a plump
// five-pointed star of pale gold, lit on its upper left, two dark eyes and
// a small mouth, a warm cheek on each side; and on its top point a
// nightcap, blue as the night with a white brim, its tip and bobble
// streaming out behind. That is its own: by the cap one sees which way it
// flies. Frame 0 awake, 1 it blinks.
const S = { hi: '#fffbe0', base: '#ffe27a', shade: '#f0b040', dark: '#c98222', cheek: '#ff9a6a', cap: C.tunic, capHi: C.tunicHi, capDark: C.tunicDark, brim: '#f4f6fb', brimShade: '#b9c4e0' };
export const STARSPRITE_LOOK = { light: '#ffe9a0', dust: [S.hi, S.base, '#ffffff'] };

const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

function drawStar(t, frame) {
  const { p } = t;
  const ox = 4, oy = 3;      // the star's own 13 x 13, set in from the cap's tail and under its tip
  const at = (spans) => spans.map(([y, a, b]) => [y + oy, a + ox, b + ox]);
  // the star, plump
  rows(p, at([[0, 6, 6], [1, 5, 7], [2, 5, 7], [3, 4, 8], [4, 0, 12], [5, 0, 12], [6, 1, 11], [7, 2, 10], [8, 3, 9], [9, 2, 10], [10, 2, 10], [11, 1, 4], [11, 8, 11], [12, 1, 3], [12, 9, 11]]), S.base);
  rows(p, at([[1, 5, 5], [2, 5, 5], [3, 4, 5], [4, 0, 5], [5, 0, 3], [6, 1, 2], [9, 2, 3], [11, 1, 2]]), S.hi);
  rows(p, at([[5, 11, 12], [6, 10, 11], [7, 9, 10], [10, 6, 10], [11, 9, 11], [12, 10, 11], [12, 2, 3]]), S.shade);
  p(ox + 11, oy + 12, 1, 1, S.dark); p(ox + 6, oy + 10, 1, 1, S.dark);
  // its face
  if (frame === 1) { p(ox + 4, oy + 6, 2, 1, S.dark); p(ox + 8, oy + 6, 2, 1, S.dark); }
  else { p(ox + 4, oy + 5, 1, 2, C.black); p(ox + 8, oy + 5, 1, 2, C.black); p(ox + 4, oy + 5, 1, 1, '#4a3a2a'); p(ox + 8, oy + 5, 1, 1, '#4a3a2a'); }
  p(ox + 6, oy + 8, 1, 1, S.dark); p(ox + 3, oy + 7, 1, 1, S.cheek); p(ox + 9, oy + 7, 1, 1, S.cheek);
  // the nightcap on its top point, its tip streaming out behind
  rows(p, [[2, 9, 11], [1, 7, 11], [0, 5, 9]], S.cap); rows(p, [[1, 7, 8], [0, 5, 6]], S.capHi); p(11, 2, 1, 1, S.capDark);
  rows(p, [[1, 3, 6], [2, 1, 4]], S.cap); p(3, 1, 2, 1, S.capHi); p(2, 2, 2, 1, S.capDark);
  rows(p, [[3, 8, 12]], S.brim); p(11, 3, 2, 1, S.brimShade);
  p(0, 3, 2, 2, S.brim); p(1, 4, 1, 1, S.brimShade);
}

export function buildStarSprite() {
  const mid = { ax: 0.5, ay: 0.5 };
  const R = [0, 1].map((f) => makeSprite(18, 16, (t) => drawStar(t, f), mid));
  return { R, L: R.map(flipH) };
}
