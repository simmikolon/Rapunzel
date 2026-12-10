// The squirrel's hollow tree (the witch's spell `squirrel`, spells.js; docs/plans/transformations.md): her word
// turns the prince into an acorn, a squirrel snatches him ("Mine!") and carries him up its tree, from the inside.
// The trunk is a narrow shaft, as the chimney's is (chimney.js: the same width, and the world's walls as there).
// The squirrel runs up a wall by itself (player.js updateRunner) and a tap is its leap to the other wall. What is
// in its way sits on the walls: stag beetles, a woodpecker whose hole is seen from afar and whose beak comes through
// it, resin that holds, and at the top the owl. Acorns hang across the middle and are taken in a leap. It cannot
// fall: a hit is a heart and throws it across to the other wall. At the trunk's broken top it comes out into the
// day, on Rapunzel's balcony, where she trades it a real nut for him (finale.js `rescue`).
//
// `Hollow` is the round's live state while that spell is on (world.js beginSpell): what is on the walls and what
// hangs in the shaft, built from the level's plan (level.js planHollow), what meets the squirrel, and the painter of
// the tree's inside. While `inside`, the world draws nothing of the tower (world.js drawHollow) and nothing of it
// can be met: the tree is a place of its own, as high as the stretch of tower it stands beside.
import { W, H, MAX_HEARTS } from './config.js';
import { clamp, lerp, RNG } from './util.js';
import { hash } from './altitude.js';
import { Chase } from './spells.js';
import { HOLLOW_LOOK } from './art/hollow.js';

const TILE = 128;      // a wall tile and a tile of the back are so high (px: 32 art px, art/hollow.js)
const WALL = 192;      // a wall is so wide in the picture (48 art px)
const FLIP = { flip: true }, LIT = { glow: 0.5 }, FLIP_LIT = { flip: true, glow: 0.5 }, SHINE = { glow: 0.4 };

// What is on the walls' faces and on the back of the hollow, for the eye only (art/hollow.js `bits`, `far`): a
// small piece laid over a tile, one to a tile at the most and none twice running. The tree is somebody's home low
// down (a door, a pantry, the washing, a bunting), the trunk's own further up (fungi, ivy, moss, knotholes), the
// owls' at the top (their feathers, cracks with the day behind them). `x`: where a piece's left edge may be, in
// art px from the picture's edge on the left wall (clear of the wall's lip, where the woodpecker's hole and the
// resin are) and from the back's left edge; `h` its height in art px; `light`: what it shines with [which of
// HOLLOW_LOOK, radius, alpha, where from its upper left in art px]; `lit`: drawn with a glow; `rare`: once in a
// picture at the most.
const WALL_BITS = {
  hole: { x: [11, 15], h: 16, light: ['light', 90, 0.22, 11, 8] }, pane: { x: [10, 19], h: 18, light: ['light', 84, 0.2, 7, 8] },
  fungi: { x: [10, 13], h: 23 }, shrooms: { x: [11, 21], h: 12, rare: true, lit: true, light: ['glow', 56, 0.2, 7, 4] },
  pantry: { x: [10, 11], h: 19, rare: true }, door: { x: [10, 17], h: 24, rare: true, light: ['lamp', 46, 0.3, 15, 5] },
  portrait: { x: [11, 22], h: 15, rare: true }, peek: { x: [11, 19], h: 14, rare: true }, heart: { x: [12, 24], h: 10, rare: true },
  ivy: { x: [3, 4], h: 27 }, moss: { x: [5, 8], h: 7 }, wash: { x: [9, 9], h: 10, rare: true }, lamp: { x: [13, 25], h: 12, rare: true, light: ['lamp', 60, 0.26, 4, 8] },
};
const FAR_BITS = {
  den: { x: [14, 62], h: 14, rare: true }, burl: { x: [12, 62], h: 18 }, roots: { x: [12, 66], h: 23 }, slit: { x: [16, 74], h: 21, light: ['light', 64, 0.16, 2, 10] },
  claws: { x: [14, 68], h: 18 }, chalk: { x: [12, 54], h: 16, rare: true }, doodle: { x: [12, 60], h: 19, rare: true }, feather: { x: [14, 72], h: 16 },
  bunting: { x: [26, 26], h: 10, rare: true }, glow: { x: [12, 70], h: 12, rare: true, light: ['glow', 46, 0.12, 7, 4] },
};
const GAP = 5, GAP_RARE = 12;      // so many tiles up before a piece comes again, and one that is `rare`: more than a picture is high
// Which pieces come how often, low down, in the middle and at the top of the tree; `none` tiles in each stay bare.
const some = (names, none) => names.concat(new Array(none).fill(null));
const WALL_ZONES = [
  some(['door', 'pantry', 'wash', 'portrait', 'lamp', 'pane', 'pane', 'peek', 'hole', 'moss', 'heart'], 8),
  some(['hole', 'hole', 'fungi', 'fungi', 'shrooms', 'ivy', 'ivy', 'moss', 'heart', 'peek', 'pane', 'lamp'], 9),
  some(['hole', 'hole', 'pane', 'fungi', 'ivy', 'ivy', 'moss', 'shrooms', 'heart', 'peek'], 8),
];
const FAR_ZONES = [
  some(['bunting', 'chalk', 'doodle', 'den', 'burl', 'claws'], 6),
  some(['burl', 'den', 'roots', 'glow', 'claws', 'slit', 'doodle'], 8),
  some(['slit', 'slit', 'feather', 'feather', 'claws', 'roots', 'burl', 'den'], 8),
];
// Lay the pieces over `n` tiles of each of `lanes` (the two walls, or the back), once for a tree: every part of the
// tree has a bag of them that is shuffled and dealt tile by tile and filled again when it is empty, and a piece
// waits in its bag until the last one of its kind is far enough below (GAP), so that the door or the washing is
// not seen twice in one picture. For the eye only: by a stream of its own, not the round's.
function layBits(zones, bits, n, lanes, seed) {
  const rng = new RNG(seed), out = [], seen = {};
  for (let l = 0; l < lanes; l++) out.push(new Array(Math.max(0, n)).fill(null));
  let bag = [], zone = -1;
  for (let j = 1; j < n - 1; j++) for (let l = 0; l < lanes; l++) {
    const z = j < n * 0.3 ? 0 : j < n * 0.72 ? 1 : 2;
    if (z !== zone || !bag.length) { zone = z; bag = zones[z].slice(); for (let i = bag.length - 1; i > 0; i--) { const k = rng.int(0, i), q = bag[i]; bag[i] = bag[k]; bag[k] = q; } }
    let at = bag.length - 1;
    while (at >= 0 && bag[at] && seen[bag[at]] != null && j - seen[bag[at]] < (bits[bag[at]].rare ? GAP_RARE : GAP)) at--;
    if (at < 0) continue;      // (all that is left in the bag has been seen just now: this tile stays bare)
    const name = bag.splice(at, 1)[0];
    if (!name) continue;
    const B = bits[name];
    out[l][j] = { name, B, x: rng.int(B.x[0], B.x[1]) * 4, y: (((32 - B.h) >> 1) + rng.int(-2, 2)) * 4 };
    seen[name] = j;
  }
  return out;
}

// What of a wall a thing takes up: from the wall `side` so far into the shaft, from y0 to y1.
const box = [0, 0, 0, 0];
function wallBox(side, half, reach, y0, y1) {
  box[0] = side < 0 ? -half : half - reach; box[1] = side < 0 ? -half + reach : half; box[2] = y0; box[3] = y1;
  return box;
}

// Something on a wall of the shaft (a row of the plan): `side` its wall, `lo` to `hi` what of the wall it takes
// up, `safe` the wall to pass it on (0: not known beforehand).
class Thing {
  constructor(row) { this.kind = row.form; this.side = row.side; this.y = row.y; this.lo = row.lo; this.hi = row.hi; this.safe = row.safe; this.t = 0; }
  update(dt) { this.t += dt; }
  box() { return null; }        // what of it hurts just now: [x0, x1, y0, y1], or null
  touch(pl, hollow, world) { hollow.bite(pl, world, this, this.side); }
  get wall() { return this.side; }      // the wall it is on just now
}

// A stag beetle: it walks up its stretch of the wall and down again (the first ones sit still).
class Beetle extends Thing {
  constructor(row) { super(row); this.y0 = row.y; this.roam = row.roam; this.pace = row.pace; this.u = row.roam ? row.phase : 0; this.dir = 1; }
  update(dt) {
    this.t += dt;
    if (!this.roam) return;
    this.u += this.dir * this.pace / this.roam * dt;
    if (this.u >= 1) { this.u = 1; this.dir = -1; } else if (this.u <= 0) { this.u = 0; this.dir = 1; }
    this.y = this.y0 + this.u * this.roam;
  }
  box(K, half) { const B = K.beetle; return wallBox(this.side, half, B.w, this.y - B.h / 2 + 6, this.y + B.h / 2 - 6); }
  draw(g, cam, A, hollow) {
    const f = this.roam ? Math.floor(this.t * 9) % 2 : Math.floor(this.t * 1.6 + this.y0) % 2;
    g.blit(A.beetle[f], cam.sx(this.side * hollow.half), cam.sy(this.y), this.side > 0 ? FLIP : undefined);
  }
}

// The woodpecker, outside: its hole is in the wall from the start. It knocks when the squirrel is near under it,
// then its beak is through, then it draws back, and so on while the squirrel is about.
class Pecker extends Thing {
  constructor(row) { super(row); this.state = 'idle'; this.knocks = 0; }
  set(s) { this.state = s; this.t = 0; this.knocks = 0; }
  update(dt, hollow, pl, world) {
    const P = hollow.K.pecker;
    this.t += dt;
    const near = pl.alive && !pl.carried && pl.y + pl.h > this.y - P.near && pl.y < this.y + 120;
    if (this.state === 'idle') { if (near) this.set('knock'); }
    else if (this.state === 'knock') {
      const n = Math.min(3, Math.floor(this.t / (P.knock / 3)) + 1);
      if (n > this.knocks) { this.knocks = n; world.audio.peck(n - 1); hollow.chips(world, this.side, this.y, 3); }
      if (this.t >= P.knock) { this.set('out'); world.audio.peckOut(); hollow.chips(world, this.side, this.y, 9); }
    } else if (this.state === 'out') { if (this.t >= P.out) this.set('back'); }
    else if (this.t >= P.back) this.set(near ? 'knock' : 'idle');
  }
  box(K, half) { const P = K.pecker; return this.state === 'out' ? wallBox(this.side, half, P.reach, this.y - P.h / 2, this.y + P.h / 2) : null; }
  draw(g, cam, A, hollow) {
    const x = cam.sx(this.side * hollow.half), y = cam.sy(this.y), o = this.side > 0 ? FLIP : undefined;
    // the hole, on the wall; it shakes with every knock
    const shake = this.state === 'knock' && this.t % (hollow.K.pecker.knock / 3) < 0.07 ? this.side * 4 : 0;
    g.blit(A.bore, x + shake, y, o);
    if (this.state === 'out') g.blit(A.beak[this.t < 0.05 ? 1 : 0], x, y + (this.t < 0.3 ? Math.sin(this.t * 60) * 2 : 0), o);
    else if (this.state === 'back' && this.t < 0.1) g.blit(A.beak[1], x, y, o);
  }
}

// Resin that has run down a wall: it holds whoever runs into it. Taps tear it free (tug); the woodpecker hears
// the struggle and knocks at that place, and after a while its beak is through the wall there.
class Resin extends Thing {
  constructor(row) { super(row); this.spent = false; this.holds = false; this.tugs = 0; this.knocks = 0; this.beak = 0; this.at = row.y; this.pull = 0; }
  box(K, half) { const R = K.resin; return this.spent || this.holds ? null : wallBox(this.side, half, R.reach, this.lo + 8, this.hi - 8); }
  touch(pl, hollow, world) {
    if (pl.run.leap) return;      // (it holds what runs on the wall; a leap that begins under it gets away)
    pl.run.stuck = this;
    pl.sx = 1.2; pl.sy = 0.84;
    this.holds = true; this.t = 0; this.tugs = 0; this.knocks = 0; this.at = pl.y + pl.h * 0.5;
    world.audio.resin();
    hollow.drops(world, this.side, this.at, 5);
    hollow.stuck(pl, world, this);
  }
  tug(pl, hollow, world) {
    const R = hollow.K.resin;
    this.tugs++; this.pull = 1;
    pl.sx = 0.86; pl.sy = 1.16;
    hollow.drops(world, this.side, this.at, 3);
    if (this.tugs < R.taps) { world.audio.resinTug(this.tugs); return; }
    this.spent = true; this.holds = false;
    pl.run.stuck = null;
    world.audio.resinTear();
    hollow.drops(world, this.side, this.at, 10);
    hollow.freed(pl, world, this);
  }
  update(dt, hollow, pl, world) {
    this.t += dt;
    if (this.beak > 0) this.beak -= dt;
    this.pull = Math.max(0, this.pull - dt * 5);
    if (!this.holds) return;
    if (pl.run.stuck !== this) { this.holds = false; return; }      // (the good fairy has taken it out of there)
    const R = hollow.K.resin, n = Math.floor(this.t / (R.hold / 4));
    if (n > this.knocks && n < 4) { this.knocks = n; world.audio.peck(n - 1); hollow.chips(world, this.side, this.at, 3); }
    if (this.t >= R.hold) {
      // the beak, through the wall where it struggles: a heart (unless it has just lost one), and it is out of the resin
      this.holds = false; this.beak = 0.45;
      world.audio.peckOut();
      hollow.chips(world, this.side, this.at, 9);
      pl.run.stuck = null;
      if (!hollow.bite(pl, world, this, this.side)) pl.leapTo(-this.side, true);
    }
  }
  draw(g, cam, A, hollow) {
    const x = cam.sx(this.side * hollow.half), o = this.side > 0 ? FLIP : undefined;
    g.blit(A.resin[this.spent ? 1 : 0], x, cam.sy(this.y), this.pull > 0 && !this.spent ? { flip: this.side > 0, sx: 1 + 0.12 * this.pull, sy: 1 - 0.05 * this.pull } : o);
    if (this.holds && this.t % (hollow.K.resin.hold / 4) < 0.07 && this.t > 0.2) g.blit(A.bore, x + this.side * 4, cam.sy(this.at), { flip: this.side > 0, alpha: 0.7 });
    if (this.beak > 0) { g.blit(A.bore, x, cam.sy(this.at), o); g.blit(A.beak[this.beak > 0.1 ? 0 : 1], x, cam.sy(this.at), o); }
  }
}

// The owl, on a stub out of a wall. Asleep it stays there. Awake, it sees the squirrel coming and hoots; when the
// squirrel is `swoops` under it, it makes for the wall the squirrel is on (across the shaft, if that is the other
// one) and waits there with its wings out: the leap away from it comes after that.
class Owl extends Thing {
  constructor(row) { super(row); this.awake = row.awake; this.state = 'sit'; this.at = row.side; this.to = row.side; this.hooted = false; this.woke = 0; this.stays = false; }
  get wall() { return this.state === 'fly' || this.state === 'wait' ? this.to : this.side; }
  update(dt, hollow, pl, world) {
    const O = hollow.K.owl;
    this.t += dt;
    if (this.woke > 0) this.woke -= dt;
    if (!this.awake || this.stays || !pl.alive || pl.carried) return;
    const under = this.y - pl.y;
    if (this.state === 'sit') {
      if (!this.hooted && under < O.sees) { this.hooted = true; world.audio.hoot(); }
      if (under < O.swoops) {
        this.to = pl.run.leap ? pl.run.leap.to : pl.run.side;
        this.safe = -this.to;
        this.state = this.to === this.side ? 'wait' : 'fly'; this.t = 0;
        world.audio.swoop();
      }
    } else if (this.state === 'fly') { if (this.t >= O.fly) { this.state = 'wait'; this.t = 0; } }
    else if (this.state === 'wait' && pl.y > this.y + O.h + 140) { this.state = 'after'; this.t = 0; }
  }
  // Its middle, in the shaft.
  spot(hollow) {
    const O = hollow.K.owl, half = hollow.half, own = this.side * (half - 46), y = this.y + 50;
    if (this.state === 'fly') { const k = clamp(this.t / O.fly, 0, 1), e = k * k * (3 - 2 * k); return [lerp(own, this.to * (half - 70), e), y + 24 - Math.sin(k * Math.PI) * 46]; }
    if (this.state === 'wait' || this.state === 'after') return [this.to * (half - 70), y + 24 + Math.sin(this.t * 9) * 5];
    return [own, y];
  }
  box(K, half) {
    const O = K.owl;
    if (this.state === 'sit') return wallBox(this.side, half, O.w, this.y + 6, this.y + O.h - 10);
    if (this.state === 'after') return null;      // (it has been passed: it looks after it, and that is all)
    const [x, y] = this.spot({ K, half });
    box[0] = x - 52; box[1] = x + 52; box[2] = y - 34; box[3] = y + 34;
    return box;
  }
  touch(pl, hollow, world) {
    if (!this.awake) { this.awake = true; this.hooted = true; this.stays = true; this.state = 'sit'; this.woke = 0.8; world.audio.hoot(); }      // (woken: it stays on its stub, cross)
    hollow.bite(pl, world, this, this.wall);
  }
  draw(g, cam, A, hollow) {
    const x = cam.sx(this.side * hollow.half), y = cam.sy(this.y), o = this.side > 0 ? FLIP : undefined, L = HOLLOW_LOOK;
    if (this.state === 'sit') {
      const bob = this.awake ? 0 : Math.round(Math.sin(this.t * 1.6) * 2);
      if (this.awake) g.halo(x - this.side * 44, y - 56, 46, L.eyes, 0.16 + 0.05 * Math.sin(this.t * 5), { glow: 0.5 });
      g.blit(A.owl[this.awake ? 0 : 1], x, y + bob, o);
      if (!this.awake) {
        // asleep: z's rise from it
        const Z = hollow.zs, k = (this.t * 0.55) % 1;
        if (Z) g.blit(k < 0.5 ? Z.z : Z.zBig, x - this.side * (70 + k * 26), y - 96 - k * 60, { alpha: clamp(1.6 - k * 1.6, 0, 1) * clamp(k * 6, 0, 1) });
      } else if (this.hooted && this.t < 9) {
        // it has seen it: a "!" over it
        const k = clamp(1 - (this.y - hollow.world.player.y - hollow.K.owl.swoops) / (hollow.K.owl.sees - hollow.K.owl.swoops), 0, 1);
        g.text('!', x - this.side * 44, y - 150 - Math.sin(this.t * 10) * 4, 22 + 10 * k, L.eyes, 'center', true);
      }
      return;
    }
    // off its stub: across the shaft, or at the wall with its wings out
    g.blit(A.stub, x, y, o);
    const [ox, oy] = this.spot(hollow), sx = cam.sx(ox), sy = cam.sy(oy);
    g.halo(sx, sy - 12, 60, L.eyes, 0.2, { glow: 0.5 });
    g.blit(A.owlFly[Math.floor(this.t * (this.state === 'after' ? 5 : 11)) % 2], sx, sy);
  }
}

const THINGS = { beetle: Beetle, pecker: Pecker, resin: Resin, owl: Owl };

//   plan   the sub-stage's plan (level.js planSpell: from, to, rows)
export class Hollow extends Chase {
  constructor(kind, rng, world, plan) {
    super(kind, null, rng);
    const K = this.K = this.S.hollow, pl = world.player;
    this.world = world;
    this.floorY = plan.from;            // the hollow's floor: as high as the floor the spell was cast on
    this.exitY = plan.to - K.top;       // the way out
    this.rimY = this.exitY + K.rise;    // the trunk's broken top
    this.half = K.half;
    this.inside = true;                 // false once it is out, on Rapunzel's balcony
    this.veil = 1; this.veilColor = HOLLOW_LOOK.dark;      // the picture comes up out of the dark the scene left it in
    this.leaving = -1;                  // the way out: seconds since it began (-1: not yet)
    this.bower = null;                  // Rapunzel's balcony, where it comes out (roof)
    this.cam0 = world.cam.y;            // where the picture stood as it began: the back of the hollow lines up with the walls there
    this.zs = null;                     // (the z's over a sleeping owl: the sleeper's, draw)
    this.things = []; this.acorns = [];
    const A = K.acorns;
    for (const row of plan.rows) {
      if (THINGS[row.form]) this.things.push(new THINGS[row.form](row));
      else if (row.form === 'acorns') for (let i = 0; i < row.n; i++) this.acorns.push({ x: (i - (row.n - 1) / 2) * A.dx, y: row.y, phase: rng.range(0, 6.28), heart: !!row.heart && i === (row.n - 1) >> 1 ? null : false, taken: false });
    }
    this.leaps = 0; this.hits = 0; this.nuts = 0; this.stucks = 0; this.hints = 0;
    // it begins at the foot of the wall the first thing is not on
    const first = plan.rows.find((r) => r.safe);
    pl.run.side = first ? first.safe : 1; pl.run.leap = null; pl.run.stuck = null; pl.run.lift = 0; pl.run.held = true;
    pl.x = pl.run.side * K.at; pl.y = this.floorY + K.foot; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0; pl.facing = pl.run.side;
    pl.landedOn = null; pl.invuln = 0;
    pl.setState('jumping');
  }
  // Rapunzel's balcony stands, outside the tree and over its last floor: that is where the way out leads.
  roof(bower) { this.bower = bower; }
  // How fast it runs up the wall at a height (px/s): a little faster toward the top, and from a standstill at the foot.
  speedAt(y) {
    const K = this.K;
    return lerp(K.speed[0], K.speed[1], clamp((y - this.floorY) / (this.exitY - this.floorY), 0, 1)) * clamp(this.t / K.start, 0.15, 1);
  }
  // The next thing in its way from a height on (null: none): what a bot looks at, and the good fairy's bubble.
  next(y) { for (const th of this.things) if (th.hi > y) return th; return null; }
  // The wall with nothing on it from a height up (`over` px of it): where it is set down again.
  freeSide(y, over = 420) {
    let side = this.world.player.run.side;
    for (const th of this.things) { if (th.hi < y - 60) continue; if (th.lo > y + over) break; side = -th.wall; break; }
    return side;
  }
  // Where the good fairy's bubble waits with it (world.js fairySpot): in the middle of the shaft, well up in the picture.
  air(bottom, under) { return { kind: 'air', x: 0, y: bottom + this.K.offset + 240 + under, w: 0, boxW: 0, landable: false, def: {} }; }
  // ... and it is let go (player.js kick): a leap to the wall that is free.
  kicked(pl) { pl.leapTo(this.freeSide(pl.y), false, true); }

  update(dt, world) {
    super.update(dt, world);      // (the card)
    if (!this.inside) return;
    const K = this.K, pl = world.player, cam = world.cam;
    for (const th of this.things) if (th.hi > cam.y - 400 && th.lo < cam.top + 400) th.update(dt, this, pl, world);
    if (pl.alive && !pl.carried) { this.meet(pl, world); this.gather(pl, world); }
    // hearts for whoever is missing one: said as the row comes into the picture
    for (const a of this.acorns) if (a.heart === null && a.y < cam.top + 40) a.heart = pl.hearts < MAX_HEARTS;
    // the way out, into the day: the picture goes over into its light, and then it is on Rapunzel's balcony
    if (this.leaving < 0) {
      this.veil = Math.max(0, this.veil - dt / K.out);
      if (pl.alive && !pl.carried && pl.y >= this.exitY) {
        if (!this.bower) world.level.generateUpTo(this.exitY + K.top + 1400);      // (her balcony is built as its floor comes into reach: it stands by now)
        if (this.bower) { this.leaving = 0; this.veilColor = HOLLOW_LOOK.fade; world.audio.treeOut(); }
      }
    } else {
      this.leaving += dt;
      this.veil = clamp(this.leaving / K.out, 0, 1);
      if (this.leaving >= K.out) this.leave(world);
    }
  }
  // What is on the walls and the squirrel: where they overlap, the thing says what happens.
  meet(pl, world) {
    const K = this.K, cx = pl.x, cy = pl.y + pl.run.lift + pl.h / 2, hw = pl.bodyW / 2, hh = pl.h / 2 - 12;
    for (const th of this.things) {
      if (th.hi < pl.y - 260) continue;
      if (th.lo > pl.y + 400) break;
      const b = th.box(K, this.half);
      if (!b || cx + hw < b[0] || cx - hw > b[1] || cy + hh < b[2] || cy - hh > b[3]) continue;
      th.touch(pl, this, world);
      if (!pl.alive) return;
    }
  }
  // An acorn within its reach is taken: suns, or a heart.
  gather(pl, world) {
    const A = this.K.acorns, cx = pl.x, cy = pl.y + pl.run.lift + pl.h / 2;
    for (const a of this.acorns) {
      if (a.taken || a.y < cy - 200) continue;
      if (a.y > cy + 200) break;
      const dx = a.x - cx, dy = a.y - cy;
      if (dx * dx + dy * dy > A.r * A.r) continue;
      a.taken = true;
      if (a.heart) { world.collect({ kind: 'heart', x: a.x, y: a.y }); continue; }
      this.nuts++;
      world.suns += A.suns;
      world.audio.acorn(this.nuts);
      world.particles.sparkles(a.x, a.y, 6, HOLLOW_LOOK.nut);
      world.onAcorn(pl, a);
    }
  }
  // Something has got it (`side`: on that wall): a heart, unless it has just lost one, and it is thrown across to
  // the other wall. False: it cost none.
  bite(pl, world, th, side) {
    if (!pl.prick({ kind: th.kind, x: side * this.half, y: pl.y })) return false;
    this.hits++;
    if (!pl.alive) return true;      // (its last heart: it tumbles, and the good fairy comes)
    pl.run.stuck = null;
    pl.leapTo(-side, true);
    world.say(this.K.ouch[this.hits % this.K.ouch.length], 0.9);
    return true;
  }
  // It has leapt (player.js leapTo): dust where it pushed off, a word now and then.
  leapt(pl, world) {
    const K = this.K;
    this.leaps++;
    this.card.burn++;
    world.audio.leap(); world.audio.leapSqueak(this.leaps);
    this.dust(world, pl.run.side, pl.y + 30, 3);
    if (this.leaps % K.every === 0 && !world.said) world.say(K.lines[(this.said++) % K.lines.length], 1.1);
    world.onLeap(pl, this);
  }
  // ... and has landed on a wall.
  landed(pl, world) { world.audio.clawLand(); this.dust(world, pl.run.side, pl.y + 40, 2); }
  // It sticks in resin: what to do is said the first times.
  stuck(pl, world, resin) { this.stucks++; if (this.hints < 2) { this.hints++; world.toast('Tap to tear free!', HOLLOW_LOOK.resinHi, 1.8); } world.onStuck(pl, resin); }
  freed(pl, world) { pl.sx = 0.8; pl.sy = 1.25; }
  // Out of the tree: it sits on Rapunzel's balcony, and the round's world is the tower's again (the scene follows:
  // world.js reachTop, finale.js `rescue`).
  leave(world) {
    const pl = world.player, b = this.bower, cam = world.cam;
    this.inside = false;
    this.veil = 0;
    cam.offset = null;
    pl.run.leap = null; pl.run.stuck = null; pl.run.lift = 0;
    pl.x = b.x; pl.y = b.y; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0; pl.facing = 1;
    pl.landedOn = b; pl.maxY = Math.max(pl.maxY, pl.y);
    pl.setState('standing');
    cam.jumpTo(cam.cap != null ? cam.cap : pl.y - 520);
    world.reachTop(b);
  }
  end() { this.inside = false; }

  // --- what flies about in there ---
  // Splinters out of a wall, into the shaft.
  chips(world, side, y, n) {
    const P = world.particles, C = HOLLOW_LOOK.chips, x = side * (this.half - 6);
    for (let i = 0; i < n; i++) P.spawn({ x, y: y + (Math.random() - 0.5) * 30, vx: -side * (60 + Math.random() * 260), vy: 40 + Math.random() * 220, life: 0.5 + Math.random() * 0.4, size: 5 + Math.random() * 6, color: C[i % C.length], g: 0.8, drag: 0.6, spin: (Math.random() - 0.5) * 12, shape: 'leaf', shrink: false });
  }
  // Bark dust where its claws were.
  dust(world, side, y, n) {
    const P = world.particles, x = side * (this.half - 10);
    for (let i = 0; i < n; i++) P.spawn({ x, y: y + Math.random() * 40, vx: -side * (20 + Math.random() * 90), vy: -20 - Math.random() * 60, life: 0.35 + Math.random() * 0.25, size: 5 + Math.random() * 4, color: HOLLOW_LOOK.dust, g: 0.15, drag: 2 });
  }
  // Drops of resin.
  drops(world, side, y, n) {
    const P = world.particles, x = side * (this.half - 24);
    for (let i = 0; i < n; i++) P.spawn({ x, y: y + (Math.random() - 0.5) * 60, vx: -side * (30 + Math.random() * 160), vy: 30 + Math.random() * 180, life: 0.45 + Math.random() * 0.3, size: 5 + Math.random() * 5, color: i % 3 ? HOLLOW_LOOK.resin : HOLLOW_LOOK.resinHi, g: 0.9, drag: 0.8, glow: 0.3 });
  }

  // --- the painter ---
  // The tree's inside, behind everything: the dark, the day over the trunk's broken top, the back of the hollow a
  // little further away than the walls, the walls in the squirrel's plane, the floor with the squirrel's hoard.
  drawBack(g, cam, art, time) {
    const A = art.hollow, K = this.K, L = HOLLOW_LOOK, half = this.half, cx = cam.sx(0), lx = cam.sx(-half), rx = cam.sx(half);
    g.rect(0, 0, W, H, L.dark);
    // the day, over the top
    const ry = cam.sy(this.rimY);
    if (ry > -40) {
      g.rect(0, 0, W, Math.min(H, ry + 8), L.sky[0]);
      g.rect(0, Math.max(0, ry - 260), W, Math.min(H, ry + 8) - Math.max(0, ry - 260), L.sky[1], 0.55);
    }
    // the back: its tiles from the floor up to its splintered top, by a camera that climbs a little slower, and
    // what is on it
    const camB = this.cam0 + (cam.y - this.cam0) * K.depth, top = this.rimY - (this.exitY - K.offset - this.cam0) * (1 - K.depth) - 40;
    const sb = (y) => H - (y - camB) + cam.oy;
    const in1 = Math.ceil((top - this.floorY) / TILE) - 1, i0 = Math.max(-6, Math.floor((camB - this.floorY) / TILE) - 1), i1 = Math.min(Math.floor((camB + H - this.floorY) / TILE) + 1, in1);
    const jn1 = Math.ceil((this.rimY - this.floorY) / TILE) - 1;
    if (!this.decor) this.decor = { far: layBits(FAR_ZONES, FAR_BITS, in1 + 1, 1, 7)[0], wall: layBits(WALL_ZONES, WALL_BITS, jn1 + 1, 2, 3) };
    const D = this.decor;
    for (let i = i0; i <= i1; i++) {
      const h = hash(i * 7 + 3), y = sb(this.floorY + i * TILE), bit = i >= 0 ? D.far[i] : null;
      g.blit(A.back[h % 10 < 4 ? 0 : 1 + (h >>> 4) % 3], cx, y);
      if (!bit) continue;
      const B = bit.B, bx = cx - WALL + bit.x, by = y - TILE + bit.y;
      g.blit(A.far[bit.name], bx, by);
      if (B.light) g.halo(bx + B.light[3] * 4, by + B.light[4] * 4, B.light[1], L[B.light[0]], B.light[2] * (1 + 0.2 * Math.sin(time * 1.1 + i)), SHINE);
      if (bit.name === 'den') {
        // somebody is at home: a pair of eyes in the dark, now and then, and a blink
        const k = (time * 0.35 + i * 0.61) % 7;
        if (k < 2.2 && !(k > 0.9 && k < 1.02)) { g.rect(bx + 24, by + 24, 4, 8, L.eyes); g.rect(bx + 44, by + 24, 4, 8, L.eyes); }
      }
    }
    const sr = sb(this.floorY + (i1 + 1) * TILE);
    if (sr > -90 && sr < H + 90 && i1 >= i0) g.blit(A.rim, cx, sr + 2);
    // the day falls in from the top: a light down the shaft, and motes in it
    if (ry > -700) {
      const k = clamp((ry + 700) / 900, 0, 1);
      g.halo(cx, ry + 140, 460, L.light, 0.3 * k, { glow: 0.3 });
      g.halo(cx, ry + 520, 330, L.light, 0.14 * k);
    }
    // the walls: a tile of each at every 128 px, from under the floor up to their broken tops, and what is on them
    const j0 = Math.floor((cam.y - this.floorY) / TILE) - 1, j1 = Math.min(Math.floor((cam.top - this.floorY) / TILE) + 1, jn1);
    for (let j = j0; j <= j1; j++) {
      const y = cam.sy(this.floorY + j * TILE);
      for (const side of [-1, 1]) {
        const h = hash(j * 13 + (side > 0 ? 5 : 0)), wx = side < 0 ? lx : rx, bit = j >= 0 ? D.wall[side < 0 ? 0 : 1][j] : null;
        g.blit(A.wall[j < 1 ? 0 : wallTile(h)], wx, y, side > 0 ? FLIP : undefined);
        if (!bit) continue;
        const B = bit.B, bx = wx + side * (WALL - bit.x), by = y - TILE + bit.y;
        const s = bit.name === 'peek' ? A.bits.peek[(time * 0.8 + j * 1.3) % 4.5 < 0.14 ? 1 : 0] : A.bits[bit.name];      // (the young one blinks)
        g.blit(s, bx, by, side > 0 ? (B.lit ? FLIP_LIT : FLIP) : B.lit ? LIT : undefined);
        if (B.light) g.halo(bx - side * B.light[3] * 4, by + B.light[4] * 4, B.light[1], L[B.light[0]], B.light[2] * (1 + 0.16 * Math.sin(time * 1.3 + j)), SHINE);
      }
    }
    const ly = cam.sy(this.floorY + (j1 + 1) * TILE);
    if (ly > -80 && ly < H + 80 && j1 >= j0) {
      g.blit(A.lip, lx, ly + 2); g.blit(A.lip, rx, ly + 2, FLIP);
      g.blit(A.spray, lx + 30, ly - 60); g.blit(A.spray, rx - 44, ly - 84, FLIP);
    }
    // the floor: litter, and what the squirrel has put by
    const fy = cam.sy(this.floorY);
    if (fy < H + 40) { g.blit(A.floor, cx, fy); g.rect(lx, fy + 70, 2 * half, Math.max(0, H - fy - 70), L.dark); }
  }
  // What is in the shaft, before the walls and behind the squirrel: the acorns on their threads, and what sits on
  // the walls.
  draw(g, cam, art) {
    if (!this.inside) return;
    const A = art.hollow, L = HOLLOW_LOOK, t = this.t;
    this.zs = art.sleep;
    for (const a of this.acorns) {
      if (a.taken || a.y < cam.y - 60) continue;
      if (a.y > cam.top + 160) break;
      const x = cam.sx(a.x) + Math.sin(t * 1.7 + a.phase) * 3, y = cam.sy(a.y);
      g.rect(x - 1, y - 150, 2, 60, L.thread, 0.25); g.rect(x - 1, y - 90, 2, 72, L.thread, 0.6);
      if (a.heart) { const s = 1 + Math.sin(t * 6) * 0.08; g.blit(art.creatures.heart, x, y, { sx: s, sy: s, glow: 0.5 }); }
      else g.blit(A.acorn, x, y - 20, { rot: Math.sin(t * 1.7 + a.phase) * 0.06, glow: 0.12 });
    }
    for (const th of this.things) {
      if (th.hi < cam.y - 200) continue;
      if (th.lo > cam.top + 200) break;
      th.draw(g, cam, A, this);
    }
  }
  // Over everything of the round but the HUD: the dark it comes out of, the light it goes out into.
  drawOver(g) { if (this.veil > 0.005) g.rect(0, 0, W, H, this.veilColor, this.veil); }
}

// Which of a wall's tiles (art/hollow.js `wall`): plain; a knot the rings go round; a check; a small knot and moss.
function wallTile(h) { const r = h % 16; return r < 9 ? 0 : r < 11 ? 1 : r < 14 ? 2 : 3; }
