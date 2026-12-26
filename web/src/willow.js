// The willow rod (Simon, 2026-12-26; the third of the forest's new ways to move, after the toadstool and the liana): a
// young red willow shoot out of an old trunk, silver catkins on it, long and thin. It is a branch like any other to
// come down on, but it gives: it bends deep under him, he goes down with it, and it whips him up and across to the
// other tree. How high is where on it he lands: by the trunk it is stiff and he bounces as from a branch, toward its
// tip it bends deepest and throws him twice as high. So the golden line (flow.js `momentum`), which lies on the middle
// of everything else, lies near its tip: that is where to come down, and past it there is nothing. While it has him he
// can lean: it throws him further that way, or straighter up. A robin sits at its very end, holds on with big eyes
// while it bends, and is thrown too.
//
// It is a platform (platforms.js KIND.willowL, willowR; its box is a branch's), so everything that asks what one can
// stand on knows it. In the endless tower a branch of a row becomes one now and then (level.js bendWillow), the same
// box at the same height, so the rows stay as they can be climbed; and it has a figure of its own (figures.js).
import { clamp, lerp } from './util.js';

export const WILLOW = {
  gold: 0.76,               // where on it the golden line's middle lies (0 at the trunk, 1 at its tip)
  bend: 0.34, low: 0.58,    // so long it has him (s), and by that share of it it is at its lowest
  deep: 128, curve: 1.6,    // how far down its tip goes with him on it (px), and how it curves (1: a straight line)
  throw: [1650, 2330],      // how fast up (px/s): by the trunk (a branch's bounce, 6.5 m), and from the golden line on (13 m)
  from: [0.2, 0.62],        // ... and between these two places it goes from the one to the other
  across: 172, lean: 130,   // how fast to the other side (left alone he comes down on that side's golden line, ten metres up), and so much more or less by where he leans
  hold: 0.1,                // so long nobody steers against it (s)
  stiff: 420, damp: 5.5,    // how it swings itself still afterwards
  bird: { up: 250, time: 1.5 },   // the robin: so high it is thrown (px), and so long until it sits again (s)
};

// How far out on it `x` is, 0 at the trunk to 1 at its tip.
export const outOn = (p, x) => clamp((x - p.def.root) * p.def.dir / p.w, 0, 1);
const strong = (u) => { const [a, b] = WILLOW.from, k = clamp((u - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
// How fast it throws whoever comes down on it at `x`.
export const throwAt = (p, x) => lerp(WILLOW.throw[0], WILLOW.throw[1], strong(outOn(p, x)));
// How far down a place on it is when its tip is down by `bend`.
export const dipAt = (u, bend) => bend * Math.pow(u, WILLOW.curve);
// With him on it at `u`: how far down its tip is `t` s after he landed: down, slower and slower, and up, faster and faster.
export function tipDown(u, t) {
  const k = clamp(t / WILLOW.bend, 0, 1), deep = WILLOW.deep * (0.4 + 0.6 * strong(u));
  if (k < WILLOW.low) return deep * Math.sin(k / WILLOW.low * Math.PI / 2);
  const v = (k - WILLOW.low) / (1 - WILLOW.low);
  return deep * (1 - v * v);
}
// How fast it throws him to the side: across, and as he leans (`axis`, -1 to 1); by the trunk hardly.
export const acrossAt = (p, x, axis) => (p.def.dir * WILLOW.across + axis * WILLOW.lean) * strong(outOn(p, x));

// Its own swinging (platforms.js update), while he is not on it.
export function swingWillow(p, dt) {
  if (p.rider) { if (p.rider.landedOn === p && p.rider.state === 'bouncing') return; p.rider = null; }      // (he has boosted off it)
  p.bendV += (-WILLOW.stiff * p.bend - WILLOW.damp * p.bendV) * dt;
  p.bend += p.bendV * dt;
}

const N = 6;
// It is drawn in pieces, each turned as it lies there; `p.bend` is how far its tip is down.
export function drawWillow(g, cam, p, time, art) {
  const A = art.willow, d = p.def.dir, L = p.w + 6, x0 = p.def.root - d * 8, flip = d < 0;
  const b = p.bend + 3 * Math.sin(time * 1.3 + p.id), at = (v) => [cam.sx(x0 + d * (L + 8) * (v - 0.13 * (Math.abs(b) / WILLOW.deep) * v * v)), cam.sy(p.y - dipAt(v, b))];
  let [ax, ay] = at(0);
  for (let i = 0; i < N; i++) {
    const [bx, by] = at((i + 1) / N), len = Math.hypot(bx - ax, by - ay);
    g.blit(A.rod[i], ax, ay, { rot: Math.atan2(by - ay, Math.abs(bx - ax)) * d, sx: len / (8 * 4) * 1.04, flip });
    ax = bx; ay = by;
  }
  g.blit(A.root, cam.sx(p.def.root), cam.sy(p.y), { flip });
  // the robin at its end: asleep to the world, holding on, or in the air
  const B = WILLOW.bird, k = (time - p.flungAt) / B.time;
  if (k >= 0 && k < 1) {
    const up = k < 0.35 ? Math.sin(k / 0.35 * Math.PI / 2) : 1 - Math.pow((k - 0.35) / 0.65, 2);
    g.blit(A.robin[2 + Math.floor(time * 14) % 2], ax + d * 16 * Math.sin(k * 9), ay - 4 - up * B.up, { flip });
  } else g.blit(A.robin[p.rider ? 1 : 0], ax - d * 4, ay + 1 - (p.rider ? 0 : Math.max(0, Math.sin(time * 2.1 + p.id) - 0.9) * 40), { flip });
}
