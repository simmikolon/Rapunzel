// The liana (Simon, 2026-12-26; the second of the forest's new ways to move, after the toadstool): a bindweed's
// long shoot that hangs from a branch two rows up. Whoever flies by it takes hold of it by himself, it swings with
// him, and a tap lets go. In the second half of a swing out, the flower in his hand wide open and golden, it throws
// him as high as a boost and more, with a somersault, and he has a step more of his momentum; at any other moment he
// goes up as from a branch. So there is no wrong time, only a better one. Whoever does not tap is let go after two
// swings. While he hangs there he is out of everybody's reach: what he swings into is kicked aside (player.js shielded).
//
// It is optional everywhere: the rows stand as if it were not there (level.js hangLiana). In the forest a dormouse
// sleeps in its knot, and opens an eye.
//
// It is one of the world's fields (as an updraft is: update, draw, `alive`), and what holds him while he hangs in it
// (player.js heldBy, `swings`), as a spider's web does.
import { GRAVITY } from './config.js';
import { clamp, sign } from './util.js';

// What it is, px and s. `hand`: how far over his feet he holds it, `body`: how far under his hand his middle is, and
// `back`: how far behind his middle (he looks one way all the time he hangs there, the vine at his back).
export const LIANA = {
  hand: 240, body: 124, half: 116, back: 26,
  reach: [58, 60, 210],     // he takes hold: his hand so near beside it, so far under its end and over it (he slides down it then)
  settle: 0.12, slide: 1500, // so long until he hangs at its end, and so much longer the further he slides (px/s)
  period: 1.9,              // a swing there and back
  angle: 0.7, side: 345,    // how far out it swings, and never further than this from the picture's middle
  ripe: [0.58, 1.83],       // when a tap throws him: from here to here in a half swing (its phase; 1.57 is the turning point)
  early: 0.33,              // a tap sooner than that by so much waits for it
  deaf: 0.07,               // one in his first moment on it counts for nothing (it was meant for a boost)
  throw: [1600, 2050],      // how fast up: at any time, and at the right one (px/s)
  aside: 110, lands: 230,   // how far to the side it throws him on the way up, and never further out than that
  swings: 2,                // so many swings, and it lets him go
  rest: 0.7,                // so long after that it lets him alone
  knot: 22,                 // it is tied so far under the branch's top
};
const TILE = 48;

export class Liana {
  // From `branch`, at `x`, `len` px long; `to`: where a good throw takes him (px; null: a little further on).
  constructor(branch, x, len, { to = null, phase = 0, look = 0 } = {}) {
    this.kind = 'liana';
    this.branch = branch; this.ax = x; this.y = branch.y; this.len = len; this.to = to; this.look = look;
    this.ph = phase;
    this.alive = true;
    this.swings = true;        // (as what holds him: player.js heldBy)
    this.rider = null; this.t = 0; this.dir = 1; this.rest = 0;
    this.phi = 0;              // how far it is out (rad, to the right positive)
    this.asked = false; this.off = [0, 0]; this.settling = LIANA.settle; this.turns = 0; this.wasRipe = false;
    this.glow = 0; this.awake = 0;
    this.vel = 0; this.holds = 0;
  }
  get ay() { return this.branch.y - LIANA.knot; }
  // Its end, which he holds, and his feet when he hangs there at rest.
  get endX() { return this.ax + Math.sin(this.phi) * this.len; }
  get endY() { return this.ay - Math.cos(this.phi) * this.len; }
  get x() { return this.endX; }
  get bottom() { return this.ay - this.len - LIANA.hand - LIANA.reach[1]; }      // (where his feet are when he can take hold: what the bots ask, as they do of a whirl)
  get top() { return this.ay - this.len - LIANA.hand + LIANA.reach[2]; }
  // Where in its half swing it is, 0 to pi: out until the half of it, then back.
  get phase() { return (this.t * Math.PI * 2 / LIANA.period) % Math.PI; }
  get half() { return Math.floor(this.t * 2 / LIANA.period); }
  get way() { return this.half % 2 ? -this.dir : this.dir; }      // the side it is on
  get ripe() { const p = this.phase; return !!this.rider && p >= LIANA.ripe[0] && p <= LIANA.ripe[1]; }
  // How far out it goes on a side: as far as he stays in the picture.
  reachOf(side) { return Math.min(LIANA.angle, Math.asin(clamp((LIANA.side - side * this.ax) / (this.len + LIANA.body), 0, 1))); }

  update(dt, world) {
    const pl = world.player;
    if (!this.branch.alive || this.y < world.cam.y - 200) { this.alive = false; if (this.rider && pl.heldBy === this) this.letGo(pl, world, false); return; }
    if (this.rest > 0) this.rest -= dt;
    if (this.rider && pl.heldBy !== this) { this.rider = null; this.rest = LIANA.rest; }      // (something else has him: a bubble)
    this.glow = clamp(this.glow + (this.ripe ? 9 : -5) * dt, 0, 1);
    this.awake = this.rider ? 1.4 : Math.max(0, this.awake - dt);
    if (this.rider) return;
    // hanging: it sways, and comes to rest again
    const to = 0.045 * Math.sin(world.time * 1.15 + this.ph);
    this.vel += ((to - this.phi) * 16 - this.vel * 1.6) * dt;
    this.phi += this.vel * dt;
    if (this.takes(pl, world)) this.hold(pl, world);
  }
  // Is he where he can take hold of it? (Not in a boost, which goes past, and nobody but who climbs by bouncing.)
  takes(pl, world) {
    const F = pl.fig, R = LIANA.reach;
    if (this.rest > 0 || !world.started || pl.heldBy || pl.carried || pl.frozen || !(pl.state === 'jumping' || pl.state === 'falling' || pl.state === 'hurt')) return false;
    if (F.rocket || F.tongue || F.runner || F.adrift) return false;
    const hand = pl.y + LIANA.hand, y = this.endY;
    return Math.abs(pl.x - this.endX) < R[0] && hand > y - R[1] && hand < y + R[2] && !world.unseen(pl.y - 60);
  }
  hold(pl, world) {
    const lean = world.input ? world.input.axis : 0;
    this.dir = lean ? sign(lean) : Math.abs(pl.vx) > 80 ? sign(pl.vx) : this.ax > 0 ? -1 : 1;
    this.rider = pl; this.holds++; this.t = 0; this.asked = false; this.turns = 0; this.wasRipe = false;
    pl.hang(this);
    const [x, y] = this.at();
    this.off = [pl.x - x, pl.y - y]; this.settling = LIANA.settle + Math.max(0, this.off[1]) / LIANA.slide;
    world.onLianaHold(pl, this);
  }
  // Where his feet are (his box stays upright; he is drawn turned about his middle, player.js draw).
  at() {
    const r = this.len + LIANA.body, s = Math.sin(this.phi), c = Math.cos(this.phi), b = LIANA.back * this.dir;
    return [this.ax + s * r + c * b, this.ay - c * r + s * b - LIANA.half];
  }
  // A step of it with him on it (player.js updateHeld).
  ride(dt, pl, input, world) {
    const L = LIANA;
    this.t += dt;
    const p = this.phase, way = this.way;
    this.phi = way * this.reachOf(way) * Math.sin(p);
    const [x, y] = this.at(), k = 1 - clamp(this.t / this.settling, 0, 1), e = k * k;
    pl.x = x + this.off[0] * e; pl.y = y + this.off[1] * e;
    pl.vx = 0; pl.vy = 0;
    pl.flip = -this.phi;
    pl.facing = this.dir;
    const ripe = this.ripe, turn = Math.floor(this.t * 2 / L.period + 0.5);
    if (turn > this.turns) { this.turns = turn; world.onLianaTurn(pl, this); }
    if (ripe && !this.wasRipe) world.onLianaRipe(pl, this);
    this.wasRipe = ripe;
    if (input.consumeBoost() && this.t > L.deaf) {
      if (!ripe && (p < L.ripe[0] ? L.ripe[0] - p : Math.PI + L.ripe[0] - p) <= L.early) this.asked = true;      // (a hair too soon: it is let go when the flower opens)
      else return this.letGo(pl, world, ripe);
    }
    if (this.asked && ripe) return this.letGo(pl, world, true);
    if (this.t >= (L.swings + 0.25) * L.period) this.letGo(pl, world, false);
  }
  letGo(pl, world, good) {
    const L = LIANA, way = this.phase < Math.PI / 2 || good ? this.way : -this.way, vy = L.throw[good ? 1 : 0] * pl.fig.jump;
    this.rider = null; this.rest = L.rest; this.vel = way * 1.4;
    // (as far to the side as he gets on the way up)
    const to = good && this.to != null ? this.to : clamp(pl.x + way * L.aside, -L.lands, L.lands);
    pl.letGo(vy, (to - pl.x) / (vy / GRAVITY), good);
    world.onLianaLet(pl, this, good);
  }

  // His arm, over him: up to where he holds it (player.js draw).
  drawFront(g, cam, pl) {
    g.blit(pl.world.art.liana.arm, cam.sx(this.endX), cam.sy(this.endY), { rot: -this.phi, flip: pl.facing < 0 });
  }
  draw(g, cam, time, art) {
    const A = art.liana, x0 = cam.sx(this.ax), y0 = cam.sy(this.ay);
    if (y0 < -this.len - 100 || y0 > cam.sy(cam.y) + 60) return;
    const n = Math.max(2, Math.round(this.len / TILE)), seg = this.len / n, bend = this.rider ? 0.05 * Math.cos(this.phase) * this.way : 0.1 * Math.sin(time * 1.15 + this.ph + 0.9);
    let x = x0, y = y0;
    // (all of it lights up with the flower, which may hang in front of the braid, gold on gold)
    for (let i = 0; i < n; i++) {
      const a = this.phi + bend * (0.5 - (i + 0.5) / n) * 2;
      g.blit(A.bits[(i * 7 + this.look * 3) % A.bits.length], x, y, { rot: -a, sy: seg / TILE * 1.03, flip: (i + this.look) % 2 === 1, glow: 0.7 * this.glow });
      x += Math.sin(a) * seg; y += Math.cos(a) * seg;
    }
    // its end: a bud, open when he hangs there, gold when a tap would throw him
    // (it leans out behind him, clear of his head)
    const s = this.glow > 0.4 ? A.flower.gold : this.rider ? A.flower.open : A.flower.bud, k = this.rider ? 1.1 + 0.3 * this.glow : 1 + 0.05 * Math.sin(time * 2.4 + this.ph);
    const lean = this.rider ? this.dir * 0.75 : 0, a = this.phi - lean;
    if (this.glow > 0.02) g.halo(x + Math.sin(a) * 34, y + Math.cos(a) * 34, 120, '#ffd45e', 0.95 * this.glow, { glow: 1 });
    g.blit(s, x, y, { rot: -a, sx: k, sy: k, glow: 0.8 * this.glow });
    // the knot, and who sleeps in it
    const open = this.awake > 0;
    g.blit(A.knot, x0, y0 - 4, { flip: this.look === 1 });
    g.blit(A.mouse[open ? 1 : 0], x0 + (this.look ? -1 : 1) * 30, y0 - LIANA.knot + 24 + (open ? Math.sin(time * 9) * 1.5 : Math.sin(time * 1.6 + this.ph) * 1), { flip: this.look === 1 });
  }
}
