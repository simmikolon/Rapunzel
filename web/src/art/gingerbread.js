import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The gingerbread man (enemies.js Gingerbread): the kitchen's own, 16 x 20
// art px, standing on the bottom middle, facing RIGHT when he runs. A
// biscuit cut with a cutter: a round head, arms out, short legs, all of one
// warm brown, lit along its top and left edges and baked darker underneath.
// What is piped on him in white icing is what makes him one: a smile, a
// zigzag at each wrist and ankle; two raisins for eyes, two gumdrop buttons
// (one pink, one green), and a blush.
// Frames: 0 and 1 standing (he waves: an arm up, an arm down), 2 and 3
// running (he leans, legs apart, legs together), 4 startled (both arms
// up, his mouth an O), 5 caught (in three pieces, crosses for eyes).
const G = { base: '#c98a4b', hi: '#e6b06e', shade: '#9a6230', icing: '#fff8ea', raisin: '#3a2416', pink: C.ribbon, green: '#5fd66b' };

const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

function drawGingerbread(t, frame) {
  const { p, disc } = t;
  if (frame === 5) {
    // broken: his head, his middle and a leg, lying where they fell
    disc(4, 15, 3, G.base); rows(p, [[12, 3, 5]], G.hi);
    p(3, 14, 1, 1, G.raisin); p(5, 14, 1, 1, G.raisin); p(4, 15, 1, 1, G.raisin); p(3, 16, 1, 1, G.raisin); p(5, 16, 1, 1, G.raisin);
    rows(p, [[14, 8, 12], [15, 8, 13], [16, 8, 13], [17, 9, 12]], G.base); p(10, 15, 1, 1, G.pink); rows(p, [[17, 9, 12]], G.shade);
    rows(p, [[18, 12, 15], [19, 13, 15]], G.base); p(14, 18, 2, 1, G.icing);
    p(7, 19, 1, 1, G.shade); p(1, 19, 1, 1, G.base); p(11, 19, 1, 1, G.hi);
    return;
  }
  const run = frame === 2 || frame === 3, lean = run ? 1 : 0, bob = frame === 3 ? 1 : 0;
  // legs
  if (run && frame === 2) { rows(p, [[14, 4, 6], [15, 3, 5], [16, 2, 4], [17, 1, 3]], G.base); rows(p, [[14, 10, 12], [15, 11, 13], [16, 12, 14], [17, 13, 15]], G.base); p(1, 17, 3, 1, G.icing); p(13, 17, 3, 1, G.icing); }
  else { rows(p, [[14 + bob, 5, 7], [15 + bob, 5, 7], [16 + bob, 5, 7], [17 + bob, 4, 7]], G.base); rows(p, [[14 + bob, 9, 11], [15 + bob, 9, 11], [16 + bob, 9, 11], [17 + bob, 9, 12]], G.base); rows(p, [[16 + bob, 5, 7], [16 + bob, 9, 11]], G.icing); rows(p, [[17 + bob, 4, 7], [17 + bob, 9, 12]], G.shade); }
  // the body, two gumdrops down its front
  rows(p, [[9 + bob, 5 + lean, 11 + lean], [10 + bob, 5 + lean, 11 + lean], [11 + bob, 5 + lean, 11 + lean], [12 + bob, 5 + lean, 11 + lean], [13 + bob, 5 + lean, 11 + lean]], G.base);
  rows(p, [[9 + bob, 5 + lean, 6 + lean]], G.hi); p(5 + lean, 10 + bob, 1, 3, G.hi); rows(p, [[13 + bob, 6 + lean, 11 + lean]], G.shade);
  p(8 + lean, 10 + bob, 1, 1, G.pink); p(8 + lean, 12 + bob, 1, 1, G.green);
  // arms: out; one up to wave, or both up in fright, or pumping as he runs
  const up = (x0, x1, top) => { rows(p, [[top + 2, x0, x1], [top + 1, x0, x1]], G.base); p(x0 < 6 ? x0 : x1, top, 1, 1, G.base); p(x0 < 6 ? x0 : x1, top + 1, 1, 1, G.icing); };
  const out = (x0, x1, y) => { rows(p, [[y, x0, x1], [y + 1, x0, x1]], G.base); p(x0 < 6 ? x0 : x1, y, 1, 2, G.icing); };
  if (frame === 4) { up(2 + lean, 4 + lean, 6); up(12 + lean, 14 + lean, 6); }
  else if (frame === 0) { out(2, 4, 10); up(12, 14, 6); }
  else if (frame === 1) { out(2, 4, 10); out(12, 14, 10); }
  else { out(2 + lean, 4 + lean, 9 + bob * 2); out(12 + lean, 14 + lean, 11 - bob * 2); }
  // the head: round, lit on top, raisin eyes, a blush, a piped smile
  const hx = 8 + lean, hy = 4 + bob;
  disc(hx, hy, 4, G.base);
  rows(p, [[hy - 4, hx - 1, hx + 1], [hy - 3, hx - 3, hx - 1]], G.hi); rows(p, [[hy + 4, hx - 1, hx + 1]], G.shade);
  p(hx - 2, hy - 1, 1, 1, G.raisin); p(hx + 2, hy - 1, 1, 1, G.raisin);
  p(hx - 3, hy + 1, 1, 1, C.cheek); p(hx + 3, hy + 1, 1, 1, C.cheek);
  if (frame === 4) { p(hx, hy + 1, 1, 2, G.raisin); }
  else { p(hx - 2, hy + 1, 1, 1, G.icing); rows(p, [[hy + 2, hx - 1, hx + 1]], G.icing); p(hx + 2, hy + 1, 1, 1, G.icing); }
}

export function buildGingerbread() {
  const R = [0, 1, 2, 3, 4, 5].map((f) => makeSprite(16, 20, (t) => drawGingerbread(t, f)));
  return { R, L: R.map(flipH) };
}
