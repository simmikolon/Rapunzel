import { W, H, GRAVITY, PARALLAX_TOWER } from './config.js';
import { TAU, clamp, RNG } from './util.js';
import { Platform } from './platforms.js';
import { PAL as C } from './palette.js';
import { WINDOW_FIRST, WINDOW_STOREY } from './windows.js';
import { GARGOYLE } from './art/hung.js';
import { GARGOYLE_EYE } from './art/gargoyle.js';
import { CUCKOO_LOOK } from './art/cuckoo.js';
import { STARSPRITE_LOOK } from './art/starsprite.js';
import { FLOW, crowTurn } from './flow.js';
import { speech } from './speech.js';

// What a guard says as he levels his weapon in the endless tower (flow.js `say`): a word in a speech bubble where
// the "!" was. `sayOf` is called in his update with whether he is winding up: it takes the next word when he
// begins, lets the bubble pop up while he does and fade once he thrusts or stands down. The words take turns by
// where he stands (no roll: the level's streams and the simulator know nothing of it). `drawSay` draws it over
// him, the tail toward his head, kept inside the picture.
function sayOf(e, list, winding, dt) {
  const s = FLOW.say;
  if (!s) { e.say = null; return; }
  if (winding) {
    if (!e.saying) { e.saying = true; e.said = (e.said || 0) + 1; e.say = list[(Math.abs(Math.round(e.sayKey || 0)) + e.said) % list.length]; e.sayK = 0; }
    e.sayK = Math.min(1, e.sayK + dt / s.pop); e.sayOut = 1;
  } else {
    e.saying = false;
    if (e.sayOut > 0) e.sayOut = Math.max(0, e.sayOut - dt / s.fade);
  }
}
function drawSay(g, e, hx, hy, dir) {
  if (!e.say || !(e.sayOut > 0)) return false;
  const w = 26 * e.say.length + 44;
  speech(g, e.say, clamp(hx + dir * 44, w / 2 + 12, W - w / 2 - 12), hy - 56, hx + dir * 10, hy - 2, e.sayK, e.sayOut);
  return true;
}

// Enemies that fit the fairy tale: crows patrol the air between the trees,
// spiders dangle from branches on a thread, and the witch sweeps in on her
// broom. Crows and spiders can be stomped from above (pogo!), the witch must
// be dodged.
//
// Every random value that can touch a collision (flight phase, thread phase,
// a squirrel's moods) comes from the RNG handed in, so a seeded round replays
// exactly and the simulator is reproducible; Math.random is only used for
// particles.
//
// What an enemy does about the prince hangs on `player.seen`: under the
// cloak of invisibility nobody homes in, lunges, dashes or thrusts, and
// those who would have stand puzzled with a "?" (PUZZLED) instead of a "!".
const PUZZLED = '#b9c8ff';

let nextId = 1;

class Enemy {
  constructor(x, y) { this.id = nextId++; this.x = x; this.y = y; this.alive = true; this.t = 0; this.dead = false; this.hurtful = true; }
  get rect() { return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h }; }
  get top() { return this.y + this.h / 2; }
  get stompable() { return true; }
}

export class Crow extends Enemy {
  // `track` (0..1) makes the crow drift toward the prince's height when he is
  // near; 0 at low altitude (pure patrol), 1 near the top of the tower.
  constructor(x, y, dir, speed, track = 0, rng = new RNG()) {
    super(x, y);
    this.kind = 'crow';
    this.dir = dir; this.speed = speed; this.track = track;
    this.baseY = y;
    this.w = 62; this.h = 40;
    this.phase = rng.range(0, TAU);
    this.vy = 0; this.spin = 0;
    this.flap = 0;
    this.alert = 0;
    this.called = false;          // it has been heard (once, as it comes into the picture)
    this.keep = null;             // (figures.js: { x, span }: it keeps its place, and only swings a little to and fro)
  }
  update(dt, world) {
    this.t += dt;
    if (this.dead) {
      this.vy -= GRAVITY * 0.8 * dt;
      this.y += this.vy * dt;
      this.x += this.dir * 80 * dt;
      this.spin += dt * 9;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    const p = world.player;
    if (this.hover) return this.keepOver(dt, world);
    if (this.keep) return this.keepPlace(dt, world);
    if (world.flow) return this.patrol(dt, world);
    let dx = p.x - this.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
    const near = this.track > 0 && p.seen && Math.abs(dx) < 360 && Math.abs(p.y + 100 - this.y) < 700;
    this.alert = near ? Math.min(1, this.alert + dt * 3) : Math.max(0, this.alert - dt);
    if (this.alert > 0) {
      // Home in on the prince's body height, faster with altitude.
      const want = p.y + 110;
      const rate = this.track * 150 * this.alert;
      this.baseY += Math.max(-rate * dt, Math.min(rate * dt, want - this.baseY));
    }
    this.x += this.dir * this.speed * (1 + this.alert * 0.35) * dt;
    const margin = 70;
    if (this.x > W / 2 + margin) this.x = -W / 2 - margin;
    else if (this.x < -W / 2 - margin) this.x = W / 2 + margin;
    this.y = this.baseY + Math.sin(this.t * 4 + this.phase) * 16;
    this.flap = Math.floor(this.t * (9 + this.alert * 6)) % 2;
    if (!this.called && world.started && Math.abs(this.x) < W / 2 - 40 && this.y > world.cam.y + 80 && this.y < world.cam.top - 80) { this.called = true; world.audio.caw(); }
  }
  // In the endless tower (flow.js): to and fro between the trunks at its own height. It never leaves the picture
  // to come back by the other edge and never makes for him, so it is seen for as long as its height is in the
  // picture, and where it will be can be told.
  patrol(dt, world) {
    const turn = crowTurn();
    this.x += this.dir * Math.min(this.speed, FLOW.crow.most) * dt;
    if (this.x > turn) { this.x = turn; this.dir = -1; } else if (this.x < -turn) { this.x = -turn; this.dir = 1; }
    this.y = this.baseY + Math.sin(this.t * 4 + this.phase) * 16;
    this.flap = Math.floor(this.t * 9) % 2;
    if (!this.called && world.started && this.y > world.cam.y + 80 && this.y < world.cam.top - 80) { this.called = true; world.audio.caw(); }
  }
  // One of the crow stairs (figures.js): a step to come down on, so it stays where it was laid, and looks to the
  // middle, where he comes from.
  keepPlace(dt, world) {
    const K = this.keep;
    this.x = K.x + K.span * Math.sin(this.t * 1.5 + this.phase);
    this.y = this.baseY + Math.sin(this.t * 3 + this.phase) * 8;
    this.dir = K.x > 0 ? -1 : 1;
    this.flap = Math.floor(this.t * 9) % 2;
    if (!this.called && world.started && this.y > world.cam.y + 80 && this.y < world.cam.top - 80) { this.called = true; world.audio.caw(); }
  }
  // The first tower's lesson in the boost through an enemy (lessons.js; `hover`: { speed, from }): it stays at
  // its height, out of a bounce's reach, and once he is on the floor under it (at `from` or above) it keeps over
  // him, the short way round the picture's edge as he goes, so that his boost up from there leads through it.
  keepOver(dt, world) {
    const p = world.player, h = this.hover;
    if (p.alive && p.y >= h.from) {
      let dx = p.x - this.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
      this.x += clamp(dx, -h.speed * dt, h.speed * dt);
      if (Math.abs(dx) > 24) this.dir = dx > 0 ? 1 : -1;
      if (this.x > W / 2) this.x -= W; else if (this.x < -W / 2) this.x += W;
    }
    this.y = this.baseY + Math.sin(this.t * 4 + this.phase) * 16;
    this.flap = Math.floor(this.t * 9) % 2;
    if (!this.called && world.started && this.y > world.cam.y + 80 && this.y < world.cam.top - 80) { this.called = true; world.audio.caw(); }
  }
  stomped(world) {
    this.dead = true; this.hurtful = false;
    this.vy = -150; this.dir = -this.dir;
    world.particles.feathers(this.x, this.y);
  }
  draw(g, cam, art) {
    const set = this.dir > 0 ? art.creatures.crowR : art.creatures.crowL;
    const s = this.dead ? set[2] : set[this.flap];
    g.blit(s, cam.sx(this.x), cam.sy(this.y), { rot: this.dead ? this.spin : 0 });
  }
}

export class Spider extends Enemy {
  // Bobs on its thread; with `lunge` > 0 it drops at the prince when he
  // passes underneath, then slowly climbs back up.
  constructor(x, anchorY, minLen, maxLen, speed, lunge = 0, rng = new RNG()) {
    super(x, anchorY - minLen);
    this.kind = 'spider';
    this.anchorY = anchorY;       // underside of the branch it hangs from
    this.minLen = minLen; this.maxLen = maxLen; this.speed = speed; this.lunge = lunge;
    this.w = 52; this.h = 40;
    this.phase = rng.range(0, TAU);
    this.squish = 0;
    this.frame = 0;
    this.extra = 0;               // extra thread length during a lunge
    this.lungeT = -1;             // <0 idle, else time since the lunge began
    this.from = null;             // the ribbon it hangs from, if it is no branch (figures.js)
    this.cooldown = 0;
  }
  get len() { const m = (this.minLen + this.maxLen) / 2, a = (this.maxLen - this.minLen) / 2; return m + a * Math.sin(this.t * this.speed + this.phase) + this.extra; }
  update(dt, world) {
    this.t += dt;
    if (this.dead) {
      this.squish += dt;
      if (this.squish > 0.5) this.alive = false;
      return;
    }
    const p = world.player;
    if (this.from) { this.x = this.from.x; this.anchorY = this.from.y - 34; if (!this.from.alive) { this.alive = false; return; } }      // (it hangs from a ribbon on the braid and sways with it, figures.js)
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.lungeT < 0 && this.lunge > 0 && this.cooldown <= 0 && p.seen) {
      const below = this.y - this.h / 2 - p.headY;
      if (Math.abs(p.x - this.x) < 110 && below > 0 && below < 260 + this.lunge * 200) { this.lungeT = 0; this.frame = 0; world.audio.spiderDrop(); }
    }
    if (this.lungeT >= 0) {
      this.lungeT += dt;
      const reach = 170 + this.lunge * 160;
      if (this.lungeT < 0.3) this.extra = reach * (this.lungeT / 0.3) * (2 - this.lungeT / 0.3);
      else if (this.lungeT < 1.6) this.extra = reach * (1 - (this.lungeT - 0.3) / 1.3);
      else { this.extra = 0; this.lungeT = -1; this.cooldown = 2.2; }
    }
    this.y = this.anchorY - this.len - this.h / 2;
    this.frame = this.lungeT >= 0 && this.lungeT < 0.3 ? 1 : Math.floor(this.t * 6) % 2;
  }
  stomped(world) {
    this.dead = true; this.hurtful = false;
    world.particles.sparkles(this.x, this.y, 8, '#b48ad6');
  }
  draw(g, cam, art) {
    const sx = cam.sx(this.x), top = cam.sy(this.y + this.h / 2);
    // thread
    g.line(sx, cam.sy(this.anchorY), sx, top, 'rgba(240,240,250,0.8)', 2);
    const sq = this.dead ? clamp(1 - this.squish * 2, 0.15, 1) : 1;
    g.blit(art.creatures.spider[this.frame], sx, top, { sy: sq, sx: 1 + (1 - sq) * 0.6, alpha: this.dead ? clamp(1 - this.squish * 1.5, 0, 1) : 1 });
  }
}

// Squirrel: lives on a healthy branch. Sits nibbling an acorn, patrols the
// branch, and dashes at the prince when he comes within reach. Landing on it
// from above stomps it; it bites if it reaches him while he is crouched on
// the branch or passing through it. Falls with the branch if that crumbles.
export class Squirrel extends Enemy {
  constructor(platform, offset, speed, alertness = 1, rng = new RNG()) {
    super(platform.x + offset, platform.y);
    this.kind = 'squirrel';
    this.platform = platform;
    this.speed = speed; this.alertness = alertness;
    this.rng = rng;
    this.w = 52; this.h = 40;
    this.dir = rng.sign();
    this.state = 'sit';            // sit | run | dash | falling
    this.stateT = rng.range(0, 1.5);
    this.sitFor = rng.range(1.2, 2.7);   // how long the current sit / run lasts
    this.runFor = rng.range(1.4, 3.4);
    this.frame = 0;
    this.vy = 0; this.spin = 0;
    this.chirpCooldown = 0;
  }
  get left() { return this.platform.left + 18; }
  get right() { return this.platform.right - 18; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    if (this.chirpCooldown > 0) this.chirpCooldown -= dt;
    const pf = this.platform;
    if (this.state === 'falling' || this.dead) {
      this.vy -= GRAVITY * 0.9 * dt;
      this.y += this.vy * dt; this.x += this.dir * 60 * dt;
      this.spin += dt * 7;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    if (!pf.landable) { this.state = 'falling'; this.hurtful = false; this.vy = 120; return; }
    const p = world.player;
    const dx = p.x - this.x;
    const within = Math.abs(dx) < 240 && p.y >= pf.y - 60 && p.y < pf.y + 420;
    const reach = p.seen && within;
    this.puzzled = p.hidden && within;
    if (reach && this.alertness > 0) {
      if (this.state !== 'dash') { this.state = 'dash'; this.stateT = 0; if (this.chirpCooldown <= 0) { world.audio.chirp(); this.chirpCooldown = 2.5; } }
      if (Math.abs(dx) > 6) this.dir = dx > 0 ? 1 : -1;
      // dash: quick, but slow enough that a prince landing on the far end of
      // the branch can bounce away before it arrives
      this.x += this.dir * this.speed * (1.3 + 0.6 * this.alertness) * dt;
    } else if (this.state === 'dash') {
      this.state = 'run'; this.stateT = 0; this.runFor = this.rng.range(1.4, 3.4);
    } else if (this.state === 'sit') {
      if (this.stateT > this.sitFor) { this.state = 'run'; this.stateT = 0; this.runFor = this.rng.range(1.4, 3.4); }
    } else {
      this.x += this.dir * this.speed * dt;
      if (this.stateT > this.runFor) { this.state = 'sit'; this.stateT = 0; this.sitFor = this.rng.range(1.2, 2.7); }
    }
    // stay on the branch, turn at the ends
    if (this.x < this.left) { this.x = this.left; this.dir = 1; }
    else if (this.x > this.right) { this.x = this.right; this.dir = -1; }
    this.y = pf.y + this.h / 2;
    const rate = this.state === 'dash' ? 14 : 8;
    this.frame = this.state === 'sit' ? 0 : 1 + (Math.floor(this.t * rate) % 2);
  }
  stomped(world) {
    this.dead = true; this.hurtful = false;
    this.state = 'falling'; this.vy = 260; this.dir = -this.dir || 1;
    world.particles.leaves(this.x, this.y, 4);
    world.particles.sparkles(this.x, this.y, 6, '#e8a65e');
  }
  draw(g, cam, art) {
    const set = this.dir > 0 ? art.creatures.squirrelR : art.creatures.squirrelL;
    const s = this.dead || this.state === 'falling' ? set[3] : set[this.frame];
    const sy = cam.sy(this.y - this.h / 2);
    g.blit(s, cam.sx(this.x), this.dead ? cam.sy(this.y) : sy, this.dead ? { rot: this.spin * this.dir } : undefined);
    if (this.state === 'dash') g.text('!', cam.sx(this.x), sy - 70, 22, '#ffe9a0', 'center', true);
    else if (this.puzzled && !this.dead && this.state !== 'falling') g.text('?', cam.sx(this.x), sy - 70, 22, PUZZLED, 'center', true);
  }
}

export class Witch extends Enemy {
  // phases: warn (off-screen, exclamation at the edge) -> cross (flies over the
  // player) -> dive (straight at where the player was) -> leave.
  constructor(player, side, dives = 1) {
    const y = player.y + 640;
    super(side * (W / 2 + 140), y);
    this.kind = 'witch';
    this.side = side;             // -1 enters from the left
    this.dir = -side;             // flight direction
    this.w = 96; this.h = 70;
    this.phase = 'warn';
    this.phaseT = 0;
    this.vx = 0; this.vy = 0;
    this.frame = 0;
    this.warnTime = 1.3;
    this.divesLeft = dives;
  }
  get stompable() { return false; }
  // In the endless tower (flow.js `pogo`) a pogo on her from above does what the boost does.
  get pogo() { return this.phase === 'cross' || this.phase === 'aim' || this.phase === 'dive'; }
  pogoed(world) { this.deflect(world); world.particles.stars(this.x, this.y + this.h / 2); }
  // Boosted into: she is thrown off her broom's course and leaves.
  deflect(world) {
    const p = world.player;
    this.phase = 'leave'; this.phaseT = 0;
    this.hurtful = false; this.deflected = true;
    this.dir = this.x >= p.x ? 1 : -1;
    this.vx = this.dir * 1000; this.vy = 450;
    this.spin = 0;
    world.audio.witchSwoosh();
  }
  // The dive: straight at where he will be in a moment, at `sp` px/s. (flow.js `witch`: at the height he is at,
  // and not there sooner than after `least` seconds.)
  plunge(world, sp, f = null) {
    const p = world.player;
    this.phase = 'dive'; this.phaseT = 0;
    const tx = p.x + p.vx * (f ? f.lead : 0.25), ty = p.y + 110 + (f ? 0 : p.vy * 0.2);
    const dx = tx - this.x, dy = ty - this.y;
    const len = Math.hypot(dx, dy) || 1;
    if (f) sp = Math.min(sp, len / f.least);
    this.vx = (dx / len) * sp; this.vy = (dy / len) * sp;
    if (Math.sign(this.vx) !== this.dir && this.vx !== 0) this.dir = Math.sign(this.vx);
    world.audio.witchSwoosh();
  }
  update(dt, world) {
    this.t += dt; this.phaseT += dt;
    const p = world.player;
    const flow = world.flow ? FLOW.witch : null;
    // A stretch's rest and its quiet beginning are not hers (flow.js `wave`): if he is that far before she has
    // dived, she flies on as when she has lost him, and she does not come back for a second pass.
    const off = !!flow && !!FLOW.wave && this.phase !== 'leave' && this.phase !== 'dive' && world.quietAt(p.maxY);
    this.frame = Math.floor(this.t * 7) % 2;
    if (this.phase === 'leave') {
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (!this.lost) { this.vy -= 600 * dt; this.spin += dt * 8; }   // thrown off her course; when she only lost him she flies on
      if (Math.random() < 0.6) world.particles.witchTrail(this.x, this.y);
      if (this.x > W / 2 + 220 || this.x < -W / 2 - 220 || this.y < world.cam.y - 300 || this.y > world.cam.top + 400) this.alive = false;
      return;
    }
    if (this.phase === 'warn') {
      // Keep level with the player while waiting so the warning is honest.
      this.y = Math.max(this.y, p.y + 640);
      if (this.phaseT > this.warnTime) { this.phase = 'cross'; this.phaseT = 0; this.vx = this.dir * 430; world.audio.witchSwoosh(); }
    } else if (this.phase === 'cross') {
      this.x += this.vx * dt;
      this.y += Math.sin(this.t * 5) * 30 * dt;
      // In the endless tower (flow.js `witch`) she keeps above his reach while she crosses: she flew at the height
      // she came in at, and he climbed into her.
      if (flow) { const want = p.y + flow.keep; if (want > this.y) this.y += (want - this.y) * Math.min(1, flow.follow * dt); }
      if (world.particles.items.length < 400 && Math.random() < 0.5) world.particles.witchTrail(this.x - this.dir * 40, this.y - 10);
      if (((this.dir > 0 && this.x > W / 2 - 110) || (this.dir < 0 && this.x < -W / 2 + 110)) && (!p.seen || off)) {
        // nobody there to dive at: she flies on, puzzled, and is gone
        this.phase = 'leave'; this.phaseT = 0; this.lost = true; this.hurtful = false;
        this.vx = this.dir * 430; this.vy = 140; this.spin = 0;
      } else if ((this.dir > 0 && this.x > W / 2 - 110) || (this.dir < 0 && this.x < -W / 2 + 110)) {
        // turn around and dive at the player (in the endless tower she hovers first, and is seen to take aim)
        this.dir = -this.dir;
        if (flow) { this.phase = 'aim'; this.phaseT = 0; this.vx = 0; this.vy = 0; world.audio.witchAim(); }
        else this.plunge(world, 860);
      }
    } else if (this.phase === 'aim') {
      // She hovers at the edge, above his reach still, and her broom's nose follows him (draw); then the dive.
      const want = p.y + flow.keep;
      if (want > this.y) this.y += (want - this.y) * Math.min(1, flow.followAim * dt);
      this.y += Math.sin(this.t * 9) * 16 * dt;
      this.aimX = p.x - this.x; this.aimY = p.y + 110 - this.y;
      if (!p.seen || off) { this.phase = 'leave'; this.phaseT = 0; this.lost = true; this.hurtful = false; this.vx = this.dir * 430; this.vy = 140; this.spin = 0; }
      else if (this.phaseT > flow.windup) this.plunge(world, flow.dive[0] + (flow.dive[1] - flow.dive[0]) * clamp((p.maxY - FLOW.witchFrom) / (flow.diveTop - FLOW.witchFrom), 0, 1), flow);
    } else if (this.phase === 'dive') {
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (Math.random() < 0.7) world.particles.witchTrail(this.x - this.dir * 40, this.y);
      if (this.x > W / 2 + 200 || this.x < -W / 2 - 200 || this.y < world.cam.y - 200 || this.y > world.cam.top + 400) {
        this.divesLeft--;
        if (this.divesLeft > 0 && p.alive && !(flow && FLOW.wave && world.quietAt(p.maxY))) {
          // Come back for another pass from the side she left on.
          this.side = this.x > 0 ? 1 : -1;
          this.dir = -this.side;
          this.x = this.side * (W / 2 + 140);
          this.y = p.y + 640;
          this.phase = 'warn'; this.phaseT = 0; this.warnTime = 0.8;
          world.audio.witchWarn();
        } else this.alive = false;
      }
    }
  }
  draw(g, cam, art) {
    if (this.phase === 'warn') {
      // exclamation marker at the screen edge where she will appear
      const sx = this.side < 0 ? 40 : W - 40, sy = clamp(cam.sy(this.y), 60, H - 60);
      const blink = Math.floor(this.phaseT * 8) % 2 === 0;
      g.text('!', sx, sy, 56, blink ? '#ff3b3b' : '#ffd1d1', 'center', true, { family: 'system-ui, sans-serif', weight: 'bold', glow: 0.6 });
      return;
    }
    const set = this.dir > 0 ? art.creatures.witchR : art.creatures.witchL;
    if (this.phase === 'leave') {
      g.blit(set[this.frame], cam.sx(this.x), cam.sy(this.y), { rot: this.spin * this.dir });
      if (this.lost) g.text('?', cam.sx(this.x), cam.sy(this.y) - 80, 26, PUZZLED, 'center', true);
      return;
    }
    if (this.phase === 'aim') {
      // she rears back, the broom's nose coming round to him, and trembles: a "!" as the others have
      const k = Math.min(1, this.phaseT / (FLOW.witch.windup * 0.6)), e = k * (2 - k);
      const to = Math.atan2(-(this.aimY || 0), Math.abs(this.aimX || 1)) * 0.5 * e;
      const sx = cam.sx(this.x) - this.dir * 18 * e + Math.sin(this.t * 46) * 2 * e, sy = cam.sy(this.y);
      g.blit(set[this.frame], sx, sy, { rot: this.dir > 0 ? to : -to });
      g.text('!', sx, sy - 84, 22, '#ffe9a0', 'center', true);
      return;
    }
    const rot = this.phase === 'dive' ? Math.atan2(-this.vy, this.vx) * (this.dir > 0 ? 1 : -1) * 0.5 : 0;
    g.blit(set[this.frame], cam.sx(this.x), cam.sy(this.y), { rot: this.dir > 0 ? rot : -rot });
  }
}

// Lightning lives under a storm cloud. The cloud is safe on top; the bolt
// strikes straight down from its middle in a narrow column. Phases: calm
// (2.5 to 4.5 s, rain streaks mark the column) -> charge (1 s, the cloud
// flickers and rumbles) -> strike (0.25 s, hurtful). Never stompable; the
// boost shield simply protects.
export class Lightning extends Enemy {
  constructor(platform, rng = new RNG()) {
    super(platform.x, platform.y - 20);
    this.kind = 'lightning';
    this.platform = platform;
    this.rng = rng;              // its timing rolls on a seeded stream like every enemy's
    this.w = 70; this.h = 420;
    this.phase = 'calm'; this.phaseT = 0;
    this.wait = rng.range(1.5, 4);
    this.hurtful = false;
    this.seed = rng.range(0, 100);
    this.zig = [];
  }
  get stompable() { return false; }
  get rect() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; }
  get top() { return this.y; }
  update(dt, world) {
    this.t += dt; this.phaseT += dt;
    const pf = this.platform;
    if (!pf.alive) { this.alive = false; return; }
    this.x = pf.x; this.y = pf.y - 20;
    const near = Math.abs(this.y - world.player.y) < 1400;
    if (this.phase === 'calm' && this.phaseT > this.wait) {
      this.phase = 'charge'; this.phaseT = 0;
      if (near) world.audio.thunderWarn();
    } else if (this.phase === 'charge' && this.phaseT > 1.0) {
      this.phase = 'strike'; this.phaseT = 0; this.hurtful = true;
      this.zig = []; let x = 0; for (let i = 0; i <= 8; i++) { this.zig.push([x, i / 8]); x += this.rng.range(-18, 18); }
      if (near) { world.audio.thunderCrack(); world.cam.shake(5, 0.25); }
    } else if (this.phase === 'strike' && this.phaseT > 0.25) {
      this.phase = 'calm'; this.phaseT = 0; this.hurtful = false;
      this.wait = this.rng.range(2.5, 4.5);
    }
  }
  stomped() {}   // the shield only protects
  draw(g, cam) {
    const sx = cam.sx(this.x), top = cam.sy(this.y), bottom = cam.sy(this.y - this.h);
    // rain streaks in the column, always
    for (let i = 0; i < 9; i++) {
      const f = ((this.t * 1.7 + i * 0.37 + this.seed) % 1);
      const x = sx - 30 + (i * 7.5) % 60 + Math.sin(i * 2.3 + this.seed) * 3;
      const y = top + f * (bottom - top);
      g.line(x, y, x - 3, y + 30, '#c9dcf2', 3, 0.42 + 0.3 * (1 - f));
    }
    if (this.phase === 'charge') {
      // flicker inside the cloud
      const fl = Math.random() < 0.35 ? 1 : 0.35;
      g.halo(sx, top + 10, 110 + fl * 30, '#f4f0ff', 0.3 * fl, { glow: 1 });
    } else if (this.phase === 'strike') {
      const k = 1 - this.phaseT / 0.25;
      g.halo(sx, top + 10, 180, '#ffffff', 0.5 * k, { glow: 1 });
      let px = sx, py = top;
      for (const [zx, f] of this.zig) {
        const x = sx + zx, y = top + f * (bottom - top);
        if (f > 0) {
          g.line(px, py, x, y, '#9ec5ff', 14, 0.35 * k);
          g.line(px, py, x, y, '#ffffff', 6, k);
          g.halo((px + x) / 2, (py + y) / 2, 40, '#cfe2ff', 0.35 * k, { glow: 1 });   // bloom along the bolt
        }
        px = x; py = y;
      }
      g.halo(px, py, 90, '#ffffff', 0.45 * k, { glow: 1 });
    }
  }
}

// A guard on a balcony: patrols inside the railing like the squirrel on its
// branch, and lunges with his halberd when the prince comes near (a wind-up
// with a "!", then a thrust that reaches past the railing). A pogo on the
// helmet dazes him and he sinks back through the door.
//
// In the endless tower (flow.js `guard`; world.js meetGuard) he is no wall to run
// into: his body hurts nobody, only the halberd does, in the thrust. He sees
// the prince coming from further below, steps back and levels the halberd at
// him ("!"), and holds it levelled for as long as the prince is about, turning
// with him. The thrust comes when the prince is before it at its height, and
// no sooner than `windup` after the "!": it costs a heart from below (up
// through the floor in front of him) and from the side. From above he wins,
// here too: on the helmet the guard is beaten as ever, and the halberd,
// levelled or thrust, can be come down on like a window guard's pike (a
// clank, and he has to gather himself). The boost knocks him out whatever he
// is doing.
const HALBERD = 80;            // its tip before his middle as the thrust is drawn, px
export class Guard extends Enemy {
  constructor(platform, rng = new RNG()) {
    super(platform.x + rng.range(-16, 16), platform.y);
    this.kind = 'guard';
    this.platform = platform;
    this.rng = rng;
    this.w = 80; this.h = 192;
    this.dir = platform.side === 'L' ? 1 : -1;      // faces the open side
    this.state = 'stand';          // stand | walk | windup | thrust | dazed
    this.stateT = 0;
    this.standFor = rng.range(1, 2.5); this.walkFor = rng.range(0.8, 1.8);
    this.cooldown = 0;
    this.frame = 0;
    this.sink = 0;
    this.soft = false;             // the endless tower's guard (flow.js), set by his first update
    this.lost = 0;                 // (soft) for how long he has not seen the prince, the halberd levelled
    this.step = 0;                 // (soft) how far he has stepped back (-1) or forward into the thrust (1)
    this.say = null; this.sayK = 0; this.sayOut = 0; this.sayKey = platform.y / 100;      // (soft) what he says in a bubble as he levels it (sayOf)
  }
  get left() { return this.platform.left + 44; }
  get right() { return this.platform.right - 44; }
  get rect() {
    const r = this.body;
    const o = this.soft ? (this.levelled ? this.out : 0) : this.state === 'thrust' ? 90 : 0;   // the halberd's reach
    if (o) { r.w += o; if (this.dir < 0) r.x -= o; }
    return r;
  }
  // The endless tower's guard: himself, ...
  get body() { return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h }; }
  // ... and his halberd while it is levelled or thrust: how far its tip is past his body just now (as he is
  // drawn: stepped back, or forward into the thrust), the height he holds it at, ...
  get levelled() { return this.state === 'windup' || this.state === 'thrust'; }
  get out() { return Math.max(0, HALBERD - this.w / 2 + this.step * FLOW.guard.step); }
  get shaftY() { return this.platform.y + 84; }
  // ... and whether it meets a rectangle: before him, from his middle to the tip (`full`: to where the thrust
  // will reach), at the blade's height.
  halberd(r, full = false) {
    const o = this.w / 2 + (full ? HALBERD - this.w / 2 + FLOW.guard.step : this.out);
    const x0 = this.dir > 0 ? this.x - 6 : this.x - o, x1 = this.dir > 0 ? this.x + o : this.x + 6;
    return r.x + r.w > x0 && r.x < x1 && r.y + r.h > this.platform.y + 50 && r.y < this.platform.y + 120;
  }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    const pf = this.platform;
    if (this.dead) {
      this.sink += dt;
      if (this.sink > 0.9) this.alive = false;
      this.y = pf.y + this.h / 2 - this.sink * 120;
      return;
    }
    if (!pf.landable) { this.dead = true; this.hurtful = false; return; }   // the balcony went
    if (this.cooldown > 0) this.cooldown -= dt;
    const p = world.player;
    const dx = p.x - this.x;
    const f = world.flow ? FLOW.guard : null;      // the endless tower's guard (above)
    this.soft = !!f;
    const within = Math.abs(dx) < 230 && p.y >= pf.y - (f ? f.below : 100) && p.y < pf.y + 420;
    const near = p.seen && within;
    this.puzzled = p.hidden && within;
    if (this.state === 'windup') {
      if (f) {
        // The halberd levelled at him: he turns with the prince; out of sight for a while, he stands down. He
        // thrusts when the prince is before it at its height, or is about to come down on it (then it is out
        // when he arrives: the prince's win, world.js meetGuard).
        if (near) { this.lost = 0; if (Math.abs(dx) > 24) this.dir = dx > 0 ? 1 : -1; } else this.lost += dt;
        if (this.lost > f.lose) { this.state = 'stand'; this.stateT = 0; this.standFor = this.rng.range(0.8, 1.6); }
        else if (this.stateT > f.windup && near) {
          const r = p.rect;
          if (this.halberd(r, true) || (p.vy < 0 && (r.y += p.vy * 0.12, this.halberd(r, true)))) { this.state = 'thrust'; this.stateT = 0; world.audio.thrust(); }
        }
      } else if (this.stateT > 0.35) { this.state = 'thrust'; this.stateT = 0; world.audio.thrust(); }
    } else if (this.state === 'thrust') {
      if (this.stateT > 0.45) { this.state = 'stand'; this.stateT = 0; this.cooldown = 1.2; this.standFor = this.rng.range(0.8, 1.6); }
    } else if (near && this.cooldown <= 0) {
      this.state = 'windup'; this.stateT = 0; this.lost = 0;
      this.dir = dx > 0 ? 1 : -1;
      world.audio.grunt();
    } else if (this.state === 'stand') {
      if (near) this.dir = dx > 0 ? 1 : -1;
      if (this.stateT > this.standFor) { this.state = 'walk'; this.stateT = 0; this.walkFor = this.rng.range(0.8, 1.8); this.dir = this.rng.sign(); }
    } else {
      this.x += this.dir * 45 * dt;
      if (this.stateT > this.walkFor) { this.state = 'stand'; this.stateT = 0; this.standFor = this.rng.range(1, 2.5); }
    }
    if (this.x < this.left) { this.x = this.left; this.dir = 1; }
    else if (this.x > this.right) { this.x = this.right; this.dir = -1; }
    this.y = pf.y + this.h / 2;
    this.frame = this.state === 'walk' ? 1 + (Math.floor(this.t * 6) % 2) : this.state === 'thrust' || (f && this.state === 'windup') ? 3 : 0;
    if (f) {
      // only the thrust hurts (the simulator's bots read `hurtful`); and he steps back as he levels the halberd, forward into the thrust
      this.hurtful = this.state === 'thrust';
      const to = this.state === 'windup' ? -1 : this.state === 'thrust' && this.stateT < 0.3 ? 1 : 0, rate = dt * (to > 0 ? 30 : 7);
      this.step += clamp(to - this.step, -rate, rate);
      sayOf(this, FLOW.say ? FLOW.say.guard : null, this.state === 'windup', dt);
    } else this.say = null;
  }
  stomped(world) {
    this.dead = true; this.hurtful = false; this.state = 'dazed';
    world.audio.clank();
    world.particles.stars(this.x, this.y + this.h / 2);
  }
  // (soft) The halberd come down on: a clank, it is knocked out of his aim and he has to gather himself.
  parried(world) {
    world.audio.clank();
    world.particles.stars(this.x + this.dir * (this.w / 2 + this.out), this.shaftY);
    this.state = 'stand'; this.stateT = 0; this.standFor = this.rng.range(0.8, 1.6); this.cooldown = FLOW.guard.parried;
  }
  draw(g, cam, art) {
    const set = this.dir > 0 ? art.creatures.guardR : art.creatures.guardL;
    const s = this.dead ? set[4] : set[this.frame];
    const sy = cam.sy(this.y - this.h / 2);
    const sx = cam.sx(this.x) + (this.soft && !this.dead ? this.dir * this.step * FLOW.guard.step : 0);
    g.blit(s, sx, sy, this.dead ? { alpha: Math.max(0, 1 - this.sink / 0.9) } : undefined);
    if (!this.dead && drawSay(g, this, sx, sy - this.h, this.dir)) return;      // (the endless tower's guard says it in a bubble)
    if (this.state === 'windup') g.text('!', sx, sy - this.h - 26, 22, '#ffe9a0', 'center', true);
    else if (this.puzzled && !this.dead && this.state !== 'thrust') g.text('?', cam.sx(this.x), sy - this.h - 26, 22, PUZZLED, 'center', true);
  }
}

// A flowerpot on a balcony's railing. When the prince is below it, it
// wobbles with a rattle, then falls; hurtful only while falling; shatters
// on him, on a platform or below the view. One shot.
export class Flowerpot extends Enemy {
  constructor(platform, rng = new RNG()) {
    super(platform.x + (platform.side === 'L' ? -1 : 1) * 40, platform.y + 72 + 26);   // on the railing's top
    this.kind = 'pot';
    this.platform = platform;
    this.rng = rng;
    this.w = 48; this.h = 52;
    this.state = 'sit';            // sit | wobble | fall
    this.stateT = 0;
    this.hurtful = false;
    this.vy = 0; this.rot = 0;
    this.flower = rng.int(0, 2);
  }
  get stompable() { return false; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    const pf = this.platform, p = world.player;
    if (this.dead) { this.alive = false; return; }
    if (this.state === 'sit') {
      if (!pf.alive) { this.alive = false; return; }
      this.y = pf.y + 72 + this.h / 2;
      const dy = this.y - (p.y + 110);
      if (p.seen && Math.abs(p.x - this.x) < 90 && dy > 120 && dy < 620) { this.state = 'wobble'; this.stateT = 0; world.audio.rattle(); }
    } else if (this.state === 'wobble') {
      this.rot = Math.sin(this.stateT * 38) * 0.22;
      if (this.stateT > 0.7) { this.state = 'fall'; this.stateT = 0; this.hurtful = true; this.vy = 0; }
    } else {
      const prevY = this.y;
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      this.rot += dt * 3;
      // shatters on the first platform it crosses, or below the view
      for (const q of world.platforms) {
        if (q === pf || !q.landable || q.kind === 'ground') continue;
        if (prevY - this.h / 2 >= q.y && this.y - this.h / 2 <= q.y && Math.abs(this.x - q.x) < q.w / 2 + 10) { this.shatter(world); return; }
      }
      if (this.y < world.cam.y - 100) this.alive = false;
    }
  }
  shatter(world) {
    this.dead = true; this.hurtful = false; this.alive = false;
    world.audio.shatter();
    world.particles.shards(this.x, this.y);
  }
  onHit(world) { this.shatter(world); }
  stomped(world) { this.shatter(world); }     // the shield smashes it
  get pogo() { return true; }                 // (flow.js `pogo`) and so does a pogo, on the railing or in the air
  pogoed(world) { this.shatter(world); }
  draw(g, cam, art) {
    const s = art.creatures.pots[this.flower];
    g.blit(s, cam.sx(this.x), cam.sy(this.y - this.h / 2), this.rot ? { rot: this.rot } : undefined);
    if (this.state === 'wobble') g.text('!', cam.sx(this.x), cam.sy(this.y + this.h / 2) - 26, 22, '#ffe9a0', 'center', true);
  }
}

// The window's opening starts 16 px above the sill height; the guard's bust
// rises from there and his pike leaves from his hands.
const ARM_ABOVE_SILL = 40;
const PIKE_UP = Math.PI / 2;        // the pike's rest angle: upright beside him (from the inward horizontal, world y up)
const PIKE_AIM = 0.35;              // how far he can aim a thrust above or below level, in rad

// A guard in a tower window. He stays hidden until the prince is inward of
// his window and about level with it, then his bust rises behind the sill
// with his pike upright ("!"), he leans out and the pike sweeps down into a
// thrust aimed at the prince, holds there a moment and comes back up. The
// window sits on the tower layer, so his height follows it every frame like
// a ribbon's. The pike costs a heart on contact; the boost shield knocks it
// back and he keeps his head down for a while; there is nothing to stomp,
// he stands behind the plane.
export class Grabber extends Enemy {
  // `camY` is the view bottom at spawn time: the height starts in the
  // prince's plane (the cull runs before the first update would convert it).
  constructor(win, rng = new RNG(), reach = 130, camY = 0) {
    super(win.x, Platform.layerToWorld(win.ly, win.f || PARALLAX_TOWER, camY) + ARM_ABOVE_SILL);
    this.kind = 'grabber';
    this.win = win;                 // { i, side, ly, x } from windows.js, or a pillar's hatch inside the tower (pillars.js, with its layer `f`)
    this.f = win.f || PARALLAX_TOWER;
    this.ly = win.ly;               // the sill, in layer coordinates
    this.dir = win.side === 'L' ? 1 : -1;   // the thrust goes inward
    this.rng = rng;
    this.reach = reach;             // the pike's length, hands to tip
    this.state = 'hidden';          // hidden | peek | grab | retract
    this.stateT = 0;
    this.cooldown = rng.range(0, 1.5);
    this.punishT = 0;               // a longer cooldown after a punch
    this.ext = 0;                   // how far into the thrust 0..1
    this.head = 0;                  // how far the bust is up 0..1
    this.lean = 0;                  // how far he leans out 0..1
    this.ang = PIKE_UP;             // the pike's angle now
    this.aim = 0;                   // the angle of the current thrust
    this.hurtful = false;
    this.w = 44; this.h = 44;
    this.sillY = this.y; this.armY = this.y;
    this.say = null; this.sayK = 0; this.sayOut = 0; this.sayKey = win.ly / 100;      // what he says in a bubble as he levels the pike, in the endless tower (sayOf)
  }
  get stompable() { return false; }
  // His hands, where the pike leaves the window, and the pike's tip.
  get gripX() { return this.win.x + this.dir * 22; }
  get gripY() { return this.armY + 8; }
  get tipX() { return this.gripX + this.dir * this.reach * Math.cos(this.ang); }
  get tipY() { return this.gripY + this.reach * Math.sin(this.ang); }
  // The pike: a box around the shaft from the hands to the tip, for the
  // coarse test; `hits` then checks the shaft itself, so a slanted pike
  // does not hit with the empty corners of its box.
  get rect() {
    const x0 = this.gripX, y0 = this.gripY, x1 = this.tipX, y1 = this.tipY, pad = 10;
    return { x: Math.min(x0, x1) - pad, y: Math.min(y0, y1) - pad, w: Math.abs(x1 - x0) + 2 * pad, h: Math.abs(y1 - y0) + 2 * pad };
  }
  hits(r) {
    const x0 = this.gripX, y0 = this.gripY, dx = this.tipX - x0, dy = this.tipY - y0, pad = 10;
    for (let i = 0; i <= 12; i++) {
      const x = x0 + dx * i / 12, y = y0 + dy * i / 12;
      if (x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad) return true;
    }
    return false;
  }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    const p = world.player;
    this.sillY = Platform.layerToWorld(this.ly, this.f, world.cam.y);
    this.armY = this.sillY + ARM_ABOVE_SILL;
    this.y = this.armY;
    if (this.cooldown > 0) this.cooldown -= dt;
    const inward = (p.x - this.win.x) * this.dir;
    const near = p.seen && inward > -30 && inward < this.reach + 40 && Math.abs(p.y + 110 - this.armY) < 120;
    // In the endless tower (flow.js) he is not hidden: he stands at his window, his pike upright, for as long
    // as it is in the picture, and before a thrust he levels the pike at the prince for `windup` (part of the
    // way down, and harmless yet), so that the thrust is seen coming and where it will go.
    const flow = world.flow, level = flow ? FLOW.grabber.level : 0;
    const aimNow = () => clamp(Math.atan2(p.y + 110 - this.gripY, Math.max(40, inward)), -PIKE_AIM, PIKE_AIM);
    if (this.state === 'hidden') {
      this.head = flow ? Math.min(1, this.head + dt * 3) : Math.max(0, this.head - dt * 3); this.ang = PIKE_UP; this.lean = 0;
      if (near && this.cooldown <= 0) { this.state = 'peek'; this.stateT = 0; world.audio.creak(); }
    } else if (this.state === 'peek') {
      const windup = flow ? FLOW.grabber.windup : 0.5;
      this.head = flow ? Math.min(1, this.head + dt * 3) : Math.min(1, this.stateT / 0.35);
      if (flow) this.ang = PIKE_UP + (aimNow() - PIKE_UP) * level * Math.min(1, this.stateT / (windup * 0.7));
      if (this.stateT > windup) {
        // aim the thrust at the prince's body, within reason
        this.aim = aimNow();
        this.state = 'grab'; this.stateT = 0; world.audio.grab();
      }
    } else if (this.state === 'grab') {
      const k = Math.min(1, this.stateT / 0.15);
      this.ext = k * (2 - k);
      this.hurtful = this.ext > 0.6;          // the sweep down is harmless, the thrust is not
      if (this.stateT > 0.55) { this.state = 'retract'; this.stateT = 0; this.hurtful = false; }
    } else {
      this.ext = Math.max(0, 1 - this.stateT / 0.35);
      if (this.stateT > 0.35) { this.state = 'hidden'; this.stateT = 0; this.ext = 0; this.cooldown = this.punishT || this.rng.range(2, 3.5); this.punishT = 0; }
    }
    if (this.state === 'grab' || this.state === 'retract') { const lv = this.state === 'grab' ? level : 0; this.ang = PIKE_UP + (this.aim - PIKE_UP) * (lv + (1 - lv) * this.ext); this.lean = this.ext; }
    if (flow) sayOf(this, FLOW.say ? FLOW.say.grabber : null, this.state === 'peek', dt); else this.say = null;      // (what he says as he levels it: a bubble, flow.js `say`)
    // the shaft's middle, so a hit pushes the prince away from the window
    this.x = (this.gripX + this.tipX) / 2;
  }
  // The shield met the pike: a clank, he pulls it in and keeps his head down.
  stomped(world) {
    this.hurtful = false;
    this.state = 'retract'; this.stateT = 0.1; this.punishT = 5;
    world.audio.clank();
    world.particles.stars(this.tipX, this.tipY);
  }
  // (flow.js `pogo`) A pogo on the pike while it is levelled or thrust does the same; levelled, it was not out yet
  // and goes straight back up.
  get pogo() { return this.state === 'peek' || this.state === 'grab'; }
  pogoed(world) {
    if (this.state === 'grab') { this.stomped(world); return; }
    world.audio.clank();
    world.particles.stars(this.tipX, this.tipY);
    this.state = 'hidden'; this.stateT = 0; this.ext = 0; this.hurtful = false; this.cooldown = 5;
  }
  draw(g, cam, art) {
    const sx = cam.sx(this.win.x), sill = cam.sy(this.sillY) - 16;   // the opening's bottom edge
    const busts = this.dir > 0 ? art.creatures.guardHeadR : art.creatures.guardHeadL;
    if (this.head > 0) {
      // the bust leans out with the thrust
      g.blit(busts[this.state === 'peek' || this.state === 'grab' ? 1 : 0], sx + this.dir * 14 * this.lean, sill, { sy: this.head, rot: this.dir * 0.14 * this.lean });
      // the pike: a wooden shaft from his hands to a steel head with a red
      // collar, his fists on the shaft (screen space, y down)
      const gx = cam.sx(this.gripX), gy = cam.sy(this.gripY), tx = cam.sx(this.tipX), ty = cam.sy(this.tipY);
      const ux = (tx - gx) / this.reach, uy = (ty - gy) / this.reach;
      const rot = Math.atan2(uy, ux);
      g.line(gx, gy, tx - ux * 20, ty - uy * 20, C.plankDark, 7);
      g.line(gx, gy, tx - ux * 20, ty - uy * 20, C.plank, 3);
      g.box(tx - ux * 26, ty - uy * 26, 12, 14, C.cape, 1, { rot });
      g.path((pth) => {
        pth.moveTo(tx + ux * 6, ty + uy * 6);
        pth.lineTo(tx - ux * 20 - uy * 7, ty - uy * 20 + ux * 7);
        pth.lineTo(tx - ux * 24, ty - uy * 24);
        pth.lineTo(tx - ux * 20 + uy * 7, ty - uy * 20 - ux * 7);
        pth.closePath();
      }, { fill: C.poleHi, stroke: C.pole, width: 2 });
      const fist = art.creatures.gauntletR[1];
      g.blit(fist, gx + ux * 4, gy + uy * 4, { rot });
      g.blit(fist, gx + ux * 30, gy + uy * 30, { rot });
    }
    if (drawSay(g, this, sx, sill - 86, -this.dir)) return;      // (over his head and behind him, off the pike's way)
    if (this.state === 'peek') g.text('!', sx - this.dir * 30, sill - 92, 22, '#ffe9a0', 'center', true);
  }
}

// The witch with scissors (in the tale she is the one who cuts the braid).
// She rides SCISSORS_ABOVE px above the prince's highest point, inside the
// stretch the generator planned (hFrom .. hTo), stops beside the braid,
// snips it there and leaves; the braid below the cut falls with its
// ribbons and bows (world.cutBraid). Phases: warn (edge marker with the
// scissors, cackle) -> approach (level flight to the braid) -> snip ->
// leave. Hurtful on the way in and while snipping; the boost shield throws
// her off before the snip (deflect), which saves the braid.
const SCISSORS_ABOVE = 640;
export class Scissors extends Enemy {
  constructor(side, hFrom, hTo, player) {
    super(side * (W / 2 + 100), clamp(player.maxY + SCISSORS_ABOVE, hFrom, hTo));
    this.kind = 'scissors';
    this.side = side; this.dir = -side;
    this.hFrom = hFrom; this.hTo = hTo;   // the planned stretch, in the prince's plane
    this.ly = 0;                    // her height on the tower layer, fixed once the snipping starts
    this.lyFixed = null;
    this.w = 96; this.h = 70;
    this.phase = 'warn'; this.phaseT = 0;
    this.warnTime = 1.0;
    this.vx = 0; this.vy = 0; this.spin = 0;
    this.frame = 0; this.blade = 0;  // scissors open (0) or closed (1)
    this.hurtful = false;
    this.cut = false; this.aborted = false; this.deflected = false;
  }
  get stompable() { return false; }
  // In the endless tower (flow.js `pogo`) a pogo on her from above does what the boost does.
  get pogo() { return this.phase === 'approach' || this.phase === 'snip'; }
  pogoed(world) { this.deflect(world); world.particles.stars(this.x, this.y + this.h / 2); }
  // Boosted into: thrown off her broom's course. Before the snip that saves the braid.
  deflect(world) {
    this.phase = 'leave'; this.phaseT = 0;
    this.hurtful = false; this.deflected = true;
    this.dir = this.x >= world.player.x ? 1 : -1;
    this.vx = this.dir * 1000; this.vy = 450;
    world.audio.witchSwoosh();
    if (!this.cut) { this.aborted = true; world.onCutAborted(this); }
  }
  update(dt, world) {
    this.t += dt; this.phaseT += dt;
    this.frame = Math.floor(this.t * 7) % 2;
    if (this.phase === 'leave') {
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (this.deflected) { this.vy -= 600 * dt; this.spin += dt * 8; }
      if (Math.random() < 0.6) world.particles.witchTrail(this.x, this.y);
      if (this.x > W / 2 + 220 || this.x < -W / 2 - 220 || this.y < world.cam.y - 300 || this.y > world.cam.top + 400) this.alive = false;
      return;
    }
    // Above the prince's highest point until the snipping starts; from then
    // on glued to that point of the braid (a layer height) like a ribbon.
    const p = world.player;
    if (this.lyFixed == null) {
      this.y = clamp(p.maxY + SCISSORS_ABOVE, this.hFrom, this.hTo);
      this.ly = Platform.worldToLayer(this.y, PARALLAX_TOWER, world.cam.y);
    } else {
      this.ly = this.lyFixed;
      this.y = Platform.layerToWorld(this.ly, PARALLAX_TOWER, world.cam.y);
    }
    const braidX = world.bg.braidX(this.ly, world.time);
    const targetX = braidX + this.side * 70;            // she stops on her side of the braid
    if (this.phase === 'warn') {
      if (this.phaseT > this.warnTime) { this.phase = 'approach'; this.phaseT = 0; this.hurtful = true; world.audio.witchSwoosh(); }
    } else if (this.phase === 'approach') {
      const dx = targetX - this.x, step = 850 * dt;
      if (Math.abs(dx) <= step) { this.x = targetX; this.phase = 'snip'; this.phaseT = 0; this.lyFixed = this.ly; world.audio.snip(); }
      else this.x += Math.sign(dx) * step;
      if (world.particles.items.length < 400 && Math.random() < 0.5) world.particles.witchTrail(this.x - this.dir * 40, this.y - 10);
    } else if (this.phase === 'snip') {
      this.x = targetX;                                 // the braid sways: stay beside it
      this.blade = Math.floor(this.phaseT * 6) % 2;
      if (!this.cut && this.phaseT > 0.35) { this.cut = true; world.cutBraid(this.ly, braidX, this.y); }
      if (this.cut) this.blade = 1;
      if (this.phaseT > 0.7) {
        this.phase = 'leave'; this.phaseT = 0; this.hurtful = false;
        this.dir = this.side; this.vx = this.side * 600; this.vy = 520;
        world.audio.witchWarn();
      }
    }
  }
  draw(g, cam, art) {
    if (this.phase === 'warn') {
      // the marker at the edge where she will come in, with her scissors snapping
      const sx = this.side < 0 ? 40 : W - 40, sy = clamp(cam.sy(this.y), 60, H - 60);
      const blink = Math.floor(this.phaseT * 8) % 2 === 0;
      g.text('!', sx, sy, 56, blink ? '#ff3b3b' : '#ffd1d1', 'center', true, { family: 'system-ui, sans-serif', weight: 'bold', glow: 0.6 });
      g.blit(art.creatures.scissors[blink ? 0 : 1], sx - this.side * 52, sy, { flip: this.side > 0, glow: 0.3 });
      return;
    }
    const set = this.dir > 0 ? art.creatures.witchR : art.creatures.witchL;
    const sx = cam.sx(this.x), sy = cam.sy(this.y);
    g.blit(set[this.frame], sx, sy, { rot: this.deflected ? this.spin * this.dir : 0 });
    // the scissors in her outstretched hand, toward the braid
    if (!this.deflected) g.blit(art.creatures.scissors[this.blade], sx + this.dir * 56, sy + 4 + this.frame * 2, { flip: this.dir < 0 });
  }
}

// A bat sleeps under a healthy branch, hanging by its feet, wrapped in its
// wings. When the prince comes within its hearing it wakes (eyes open, a
// squeak, a "!"), lets go and swoops: one U-shaped pass through where he
// was, across to the other side, then back to its roost, where it needs a
// rest before it can be woken again. Harmless while it hangs; in flight it
// bites on contact, and a pogo from above or the boost shield knocks it
// out. `keen` (0..1, by altitude) widens its hearing and quickens the pass.
//
// In the endless tower (flow.js `bat`) it does not bite in the moment it lets
// go (it did: he was at its roost then, at the top of his jump on the way onto
// its ledge). It drops clear first, down and to the side away from him, and
// swoops from there, so the pass is seen coming; and it bites only once it
// has been clear of him. Dropping or swooping it can be come down on, and the
// boost knocks it out.
export class Bat extends Enemy {
  constructor(platform, offset, keen = 0, rng = new RNG()) {
    super(platform.x + offset, platform.y - 28 - 26);
    this.kind = 'bat';
    this.platform = platform; this.offset = offset; this.keen = keen; this.rng = rng;
    this.w = 56; this.h = 36;
    this.state = 'hang';           // hang | wake | drop | swoop | back | away
    this.stateT = 0;
    this.soft = false;             // the endless tower's bat (flow.js), set by its update
    this.side = 1;                 // (soft) the side it drops to
    this.rest = rng.range(0, 1.2);  // not to be woken while this runs
    this.hurtful = false;
    this.from = null; this.ctrl = null; this.to = null;   // the pass: start, control point, end
    this.dur = 1;
    this.vx = 0; this.vy = 0; this.spin = 0;
  }
  get stompable() { return this.state === 'swoop' || this.state === 'back' || this.state === 'drop'; }
  get prey() { return this.soft && !this.hurtful && this.stompable; }      // (in the air and not yet biting: the boost knocks it out all the same)
  get roostX() { return this.platform.x + this.offset; }
  get roostY() { return this.platform.y - 28 - 26; }       // its middle, hanging from the branch's underside
  get hearing() { return 215 + 60 * this.keen; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    if (this.dead) {
      this.vy -= GRAVITY * 0.8 * dt;
      this.y += this.vy * dt; this.x += this.vx * dt; this.spin += dt * 9;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    const p = world.player, pf = this.platform;
    const f = world.flow ? FLOW.bat : null;      // the endless tower's bat (above)
    this.soft = !!f;
    if (this.state === 'away') {
      this.x += this.vx * dt; this.y += this.vy * dt + Math.sin(this.t * 14) * 60 * dt;
      if (Math.abs(this.x) > W / 2 + 120 || this.y > world.cam.top + 200) this.alive = false;
      return;
    }
    if (!pf.landable) {
      // its branch is gone: it flutters off for good
      this.state = 'away'; this.hurtful = false;
      this.vx = (this.x < 0 ? 1 : -1) * 220; this.vy = 260;
      return;
    }
    if (this.state === 'hang') {
      this.x = this.roostX; this.y = this.roostY;
      if (this.rest > 0) this.rest -= dt;
      else if (world.started && p.seen && Math.hypot(p.x - this.x, p.y + 110 - this.y) < this.hearing) {
        this.state = 'wake'; this.stateT = 0; world.audio.squeak();
      }
    } else if (this.state === 'wake') {
      this.x = this.roostX; this.y = this.roostY;
      if (this.stateT > 0.45) {
        world.audio.batFlap();
        if (f) { this.state = 'drop'; this.stateT = 0; this.side = p.x >= this.x ? -1 : 1; if (Math.abs(this.roostX + this.side * f.back) > 330) this.side = -this.side; }
        else this.dive(p);
      }
    } else if (this.state === 'drop') {
      // it lets go and drops clear of its roost, biting nobody; the pass begins where the drop ends
      const u = Math.min(1, this.stateT / f.drop);
      this.x = this.roostX + this.side * f.back * u; this.y = this.roostY - f.fall * u * u;
      this.dirX = this.side;
      if (u >= 1) { this.dive(p, [this.x, this.y]); this.hurtful = false; }
    } else if (this.state === 'swoop') {
      const u = Math.min(1, this.stateT / this.dur), v = 1 - u;
      const x = v * v * this.from[0] + 2 * u * v * this.ctrl[0] + u * u * this.to[0];
      this.dirX = x >= this.x ? 1 : -1;
      this.x = x;
      this.y = v * v * this.from[1] + 2 * u * v * this.ctrl[1] + u * u * this.to[1];
      if (u >= 1) { this.state = 'back'; this.stateT = 0; }
      if (f && !this.hurtful) this.hurtful = this.clearOf(p);
    } else {
      // back to the roost in a shallow arc
      if (f && !this.hurtful) this.hurtful = this.clearOf(p);
      const u = Math.min(1, this.stateT / 0.9), e = u * u * (3 - 2 * u);
      this.x = this.to[0] + (this.roostX - this.to[0]) * e;
      this.y = this.to[1] + (this.roostY - this.to[1]) * e + Math.sin(Math.PI * e) * 40;
      if (u >= 1) { this.state = 'hang'; this.stateT = 0; this.hurtful = false; this.rest = this.rng.range(2.5, 4); }
    }
  }
  // Let go and swoop: a curve from the roost through where the prince is
  // (a little ahead of him), ending as far on the other side.
  dive(p, from = null) {      // (`from`: where the pass begins, if not at the roost: the endless tower's bat has dropped first)
    const x0 = this.roostX, y0 = this.roostY;
    const tx = clamp(p.x + p.vx * 0.2, -300, 300);
    const ty = clamp(p.y + 110 + p.vy * 0.12, y0 - 420, y0 + 160);
    let side = tx >= x0 ? 1 : -1;
    let x2 = x0 + side * Math.max(170, 2 * Math.abs(tx - x0));
    if (Math.abs(x2) > 320) { x2 = clamp(x2, -320, 320); if (Math.abs(x2 - x0) < 120) { side = -side; x2 = clamp(x0 + side * 240, -320, 320); } }
    this.from = from || [x0, y0]; this.to = [x2, y0 - 6];
    this.ctrl = [2 * tx - (this.from[0] + x2) / 2, 2 * ty - (this.from[1] + this.to[1]) / 2];   // so the curve's middle is the target
    this.dur = 1.2 - 0.25 * this.keen;
    this.state = 'swoop'; this.stateT = 0; this.hurtful = true;
  }
  // (soft) Apart from him, with a little room: only then does its pass bite.
  clearOf(p) {
    const r = p.rect, m = 14;
    return this.x + this.w / 2 + m < r.x || this.x - this.w / 2 - m > r.x + r.w || this.y + this.h / 2 + m < r.y || this.y - this.h / 2 - m > r.y + r.h;
  }
  stomped(world) {
    this.dead = true; this.hurtful = false;
    this.vy = -120; this.vx = (this.dirX || 1) * -90;
    world.particles.sparkles(this.x, this.y, 8, '#a595cc');
  }
  draw(g, cam, art) {
    const A = art.creatures;
    if (this.dead) { g.blit(A.bat[2], cam.sx(this.x), cam.sy(this.y), { rot: this.spin }); return; }
    if (this.state === 'hang' || this.state === 'wake') {
      const sx = cam.sx(this.x), top = cam.sy(this.y + 26);
      const awake = this.state === 'wake' || this.rest > 0;       // after a pass it hangs with its eyes open for a while
      // asleep it breathes, waking it shakes itself
      const o = this.state === 'wake' ? { rot: Math.sin(this.stateT * 40) * 0.12 } : { sx: 1 + Math.sin(this.t * 2.2) * 0.04 };
      g.blit(A.batHang[awake ? 1 : 0], sx, top, o);
      if (this.state === 'wake') g.text('!', sx + 34, top + 30, 22, '#ffe9a0', 'center', true);
      else if (!awake && Math.floor(this.t * 0.7) % 2 === 0) g.text('z', sx + 26, top + 44 - ((this.t * 0.7) % 1) * 14, 12, '#cfe8e3', 'center', true, { alpha: 0.8 });
      return;
    }
    g.blit(A.bat[Math.floor(this.t * 11) % 2], cam.sx(this.x), cam.sy(this.y), { rot: this.state === 'away' ? 0 : (this.dirX || 1) * 0.12 });
  }
}

// A flock of starlings: a stream of birds from one edge of the screen to
// the other, three lanes deep, in the gap between two rows the generator
// built as floors (level.js, the flock plan). There is no way around it and
// no way through it without a boost: a prince who flies into it is turned
// back down, no heart lost; the boost shield (or the star) bursts through
// and scatters the birds for a moment; coming down on it from above is a
// pogo on a bird's back. Phases: warn (a marker with birds at the edge they
// come from, their calls) -> stream (until he stands above it) -> leave (the
// last birds fly out). It never hurts, so `hurtful` stays false and the
// world handles the meeting (World.meetFlock).
const FLOCK_H = 130;
const FLOCK_SPEED = 560, FLOCK_BIRDS = 26, BIRD_W = 56, BIRD_H = 36, LANE = 42;
export class Flock extends Enemy {
  // `bats`: inside the tower the same gate is a swarm of bats.
  constructor(y, dir, rng = new RNG(), span = 284, bats = false) {
    super(0, y);
    this.kind = 'flock';
    this.bats = bats;
    this.span = span;               // how far the floor below reaches to each side (see Player.shoo)
    this.dir = dir;                 // 1: they fly to the right
    this.w = W + 160; this.h = FLOCK_H;
    this.hurtful = false;
    this.phase = 'warn'; this.phaseT = 0;
    this.warnTime = 1.3;
    this.passT = 0;                 // while this runs he is in the hole he made: no second meeting
    this.done = false;
    this.L = W + 160;               // the track's length, edge to edge with room to come in and go out
    // staggered behind one another, lane by lane, so that somewhere in the band's depth there is always a bird
    // (`hole`: its place is empty until it comes round again, see scatter)
    this.birds = Array.from({ length: FLOCK_BIRDS }, (_, i) => ({ s: -(i + rng.range(0, 0.5)) * (this.L / FLOCK_BIRDS), lane: (i % 3) - 1, ph: rng.range(0, TAU), flap: rng.range(0, 2), hole: false }));
    this.fallen = [];               // birds knocked out of the stream, tumbling away (looks only)
    this.hitBottom = y - FLOCK_H / 2;
  }
  get stompable() { return this.phase !== 'warn'; }
  get blocking() { return this.phase === 'stream'; }
  get top() { return this.y + this.h / 2; }
  get bottom() { return this.y - this.h / 2; }
  get rect() { return { x: -this.w / 2, y: this.bottom, w: this.w, h: this.h }; }
  birdX(b) { return this.dir > 0 ? -this.L / 2 + b.s : this.L / 2 - b.s; }
  birdY(b) { return this.y + b.lane * LANE + Math.sin(this.t * 5 + b.ph) * 7; }
  // Is there a bird where the prince's body is? Notes the lowest one's underside.
  hits(r) {
    if (this.phase === 'warn' || this.passT > 0) return false;
    let low = Infinity;
    for (const b of this.birds) {
      if (b.hole || b.s < 0) continue;
      const x = this.birdX(b), y = this.birdY(b);
      if (x + BIRD_W / 2 > r.x && x - BIRD_W / 2 < r.x + r.w && y + BIRD_H / 2 > r.y && y - BIRD_H / 2 < r.y + r.h) low = Math.min(low, y - BIRD_H / 2);
    }
    if (low === Infinity) return false;
    this.hitBottom = low;
    return true;
  }
  update(dt, world) {
    this.t += dt; this.phaseT += dt;
    if (this.passT > 0) this.passT -= dt;
    const p = world.player;
    if (this.y < world.cam.y - 300) return this.finish(world);          // left behind below the view
    if (this.phase === 'warn') {
      if (this.phaseT > this.warnTime) { this.phase = 'stream'; this.phaseT = 0; world.audio.flockWings(); }
      return;
    }
    for (const f of this.fallen) { f.vy -= GRAVITY * 0.6 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += dt * 11; }
    this.fallen = this.fallen.filter((f) => f.y > world.cam.y - 80);
    for (const b of this.birds) {
      b.s += FLOCK_SPEED * dt;
      // round again: another bird takes an empty place, so the stream stays whole
      if (b.s > this.L) { if (this.phase === 'leave') b.gone = true; else { b.s -= this.L; b.hole = false; } }
    }
    this.birds = this.birds.filter((b) => !b.gone);
    // while he passes, the birds that reach him scatter: he ploughs a hole
    if (this.passT > 0 && p.alive) this.scatter(world, 70, p);
    if (this.phase === 'stream') {
      // he stands above it: the rest fly out
      if (p.alive && p.state === 'bouncing' && p.y > this.top) { this.phase = 'leave'; this.phaseT = 0; }
    } else if (!this.birds.length && !this.fallen.length) this.finish(world);
  }
  finish(world) {
    this.alive = false;
    if (!this.done) { this.done = true; world.level.flockDone(); }
  }
  // Knock the birds within `reach` px of the prince out of the stream: they
  // tumble away, and their places stay empty for the rest of the lap.
  scatter(world, reach, p = world.player) {
    for (const b of this.birds) {
      if (b.hole || b.s < 0) continue;
      const x = this.birdX(b), y = this.birdY(b);
      if (Math.abs(x - p.x) > reach || Math.abs(y - (p.y + 110)) > 190) continue;
      b.hole = true;
      this.fallen.push({ x, y, vx: (x < p.x ? -1 : 1) * (120 + Math.random() * 200) + this.dir * 160, vy: 180 + Math.random() * 260, rot: 0 });
      if (this.bats) world.particles.sparkles(x, y, 2, '#a595cc'); else world.particles.feathers(x, y, false, 2);
    }
  }
  burst(world) { this.scatter(world, 120); this.passT = 0.7; }          // the boost shield went through
  stomped(world) { this.scatter(world, 90); this.passT = 0.3; }         // a pogo from above
  turnedBack(world) { this.passT = 0.25; }                              // he flew into it without a boost
  draw(g, cam, art) {
    const A = art.creatures;
    if (this.phase === 'warn') {
      // the marker at the edge they will come from, two birds beside it
      const side = -this.dir, sx = side < 0 ? 40 : W - 40, sy = clamp(cam.sy(this.y), 60, H - 60);
      const blink = Math.floor(this.phaseT * 8) % 2 === 0;
      g.text('!', sx, sy, 56, blink ? '#ffd04a' : '#fff2c0', 'center', true, { family: 'system-ui, sans-serif', weight: 'bold', glow: 0.6 });
      const set = this.bats ? A.bat : this.dir > 0 ? A.starlingR : A.starlingL;
      for (let i = 0; i < 2; i++) g.blit(set[(Math.floor(this.phaseT * 10) + i) % 2], sx - side * (52 + i * 44), sy - 14 + i * 26);
      return;
    }
    const set = this.bats ? A.bat : this.dir > 0 ? A.starlingR : A.starlingL;
    for (const b of this.birds) {
      if (b.hole || b.s < 0) continue;
      g.blit(set[Math.floor(this.t * 11 + b.flap) % 2], cam.sx(this.birdX(b)), cam.sy(this.birdY(b)));
    }
    for (const f of this.fallen) g.blit(set[this.bats ? 2 : 0], cam.sx(f.x), cam.sy(f.y), { rot: f.rot });
  }
}

// The spider's web (inside the tower): a quarter web in the corner under a
// ledge at its pillar, with its spider in the hub. It is a thing, not a
// creature: it does not hurt, it holds. A prince who flies into it hangs
// there by the shoulders with the pogo dangling; every tap is a tug that
// tears it further (WEB_TUGS free him, no boost is spent), and the spider
// comes down from the hub for him, slowly at first: after WEB_BITE seconds
// in the web it bites (a heart) and the web lets go of him all the same.
// Freed either way he is tossed up through the ledge the web hangs under
// and comes down on it, so a web is never a fall and never for ever. The
// boost shield and the star tear straight through and knock the spider out
// (the usual three suns). Under the cloak the web still holds (it has no
// eyes) but the spider does not come. The world handles the meeting
// (World.meetWeb); nothing here is stompable.
export const WEB_W = 120, WEB_H = 136, WEB_TUGS = 3, WEB_BITE = 2.2;
const LEDGE_THICK = 28;
export class Web extends Enemy {
  constructor(platform, rng = new RNG()) {
    const dir = platform.def.dir, face = platform.def.root;
    super(face + dir * WEB_W / 2, platform.y - LEDGE_THICK - WEB_H / 2);
    this.kind = 'web';
    this.platform = platform;
    this.dir = dir;                          // inward, away from the pillar
    this.face = face;                        // the pillar's face
    this.topY = platform.y - LEDGE_THICK;    // the ledge's underside
    this.w = WEB_W; this.h = WEB_H;
    this.hurtful = false;
    this.tugs = 0;
    this.torn = false;
    this.prey = null;                        // the prince while he hangs in it
    this.comeT = 0;                          // how long the spider has been on its way
    this.shake = 0;
    this.puzzled = false;
    this.spider = 'wait';                    // wait | come | back | sulk | out | gone
    this.spX = this.hubX; this.spY = this.hubY; this.spVy = 0; this.spSpin = 0;
    this.phase = rng.range(0, TAU);
  }
  get stompable() { return false; }
  get hubX() { return this.face + this.dir * 28; }
  get hubY() { return this.topY - 32; }
  // Where the prince hangs: his head just under the ledge, the web about his shoulders.
  get holdX() { return this.face + this.dir * 62; }
  get holdY() { return this.topY - 236; }
  // The toss that frees him: up through the ledge with room to spare.
  get tossVy() { return Math.sqrt(2 * GRAVITY * (this.platform.y - this.holdY + 60)); }
  inside(x, y) {
    const dx = (x - this.face) * this.dir, dy = this.topY - y;
    return dx > -12 && dy > 0 && (dx / WEB_W) ** 2 + (dy / WEB_H) ** 2 < 1;
  }
  // His head or his chest in the threads; the pogo below him does not catch.
  hits(r) { const x = r.x + r.w / 2; return !this.torn && (this.inside(x, r.y + r.h - 24) || this.inside(x, r.y + r.h * 0.62)); }
  update(dt, world) {
    this.t += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);
    const p = world.player;
    if (!this.platform.alive) { if (p.heldBy === this) p.release(this.tossVy); this.alive = false; return; }
    const held = this.prey && p.heldBy === this;
    if (this.prey && !held) { this.prey = null; if (this.spider === 'come') this.spider = 'back'; }   // something else knocked him out of it
    this.puzzled = !!held && !p.seen;
    if (held && p.seen) {
      if (this.spider === 'wait' || this.spider === 'back') { this.spider = 'come'; world.audio.skitter(); }
      if (this.spider === 'come') {
        this.comeT += dt;
        const k = clamp(this.comeT / WEB_BITE, 0, 1), e = k * k;      // slow at first: time to see it coming
        this.spX = this.hubX + (p.x - this.dir * 8 - this.hubX) * e;
        this.spY = this.hubY + (p.y + 176 - this.hubY) * e;
        if (this.comeT >= WEB_BITE) this.bite(world);
      }
    } else if (this.spider === 'back' || this.spider === 'come') {
      // home to the hub, where it sulks if the web is in tatters
      const dx = this.hubX - this.spX, dy = this.hubY - this.spY, d = Math.hypot(dx, dy), step = 170 * dt;
      if (d <= step) { this.spX = this.hubX; this.spY = this.hubY; this.spider = this.torn ? 'sulk' : 'wait'; this.comeT = 0; }
      else { this.spX += dx / d * step; this.spY += dy / d * step; this.spider = 'back'; }
    } else if (this.spider === 'out') {
      this.spVy -= GRAVITY * 0.8 * dt; this.spY += this.spVy * dt; this.spX += this.dir * 80 * dt; this.spSpin += dt * 10;
      if (this.spY < world.cam.y - 120) this.spider = 'gone';
    }
  }
  caught(world) { this.prey = world.player; this.comeT = 0; this.shake = 1; world.onWebCatch(world.player, this); }
  // A tap while he hangs in it.
  tug(world) {
    if (this.torn) return;
    this.tugs++; this.shake = 1;
    world.onWebTug(world.player, this);
    if (this.tugs >= WEB_TUGS) this.tear(world, false);
  }
  // Torn for good: by his tugs, or `punched` through with the shield.
  tear(world, punched) {
    const p = world.player, held = p.heldBy === this;
    this.torn = true; this.tugs = WEB_TUGS; this.prey = null;
    if (punched && this.spider !== 'gone') { this.spider = 'out'; this.spVy = 300; }
    else if (this.spider === 'wait' || this.spider === 'come') this.spider = 'back';
    if (held) p.release(this.tossVy);
    world.onWebTear(p, this, punched);
  }
  bite(world) {
    const p = world.player;
    p.heldBy = null;
    p.hit(this);
    this.torn = true; this.tugs = WEB_TUGS; this.prey = null; this.spider = 'back';
    if (p.state === 'held') p.release(this.tossVy);           // he could not be hurt just now: let go all the same
    else if (p.alive) { p.vx = 0; p.vy = this.tossVy; }        // the hurt hop, but straight up, onto the ledge
    world.onWebBite(p, this);
  }
  // A few threads across him while he hangs in it (the player draws himself, then this).
  drawFront(g, cam, p) {
    const hx = cam.sx(p.x), hy = cam.sy(p.y + 176), j = Math.sin(this.t * 40) * 4 * this.shake;
    const c = 'rgba(246,243,255,0.85)';
    g.line(cam.sx(this.hubX), cam.sy(this.hubY), hx - this.dir * 26 + j, hy + 40, c, 2);
    g.line(cam.sx(this.face + this.dir * 110), cam.sy(this.topY - 6), hx + this.dir * 22 - j, hy + 66, c, 2);
    g.line(hx - this.dir * 30, hy + 8 + j, hx + this.dir * 30, hy + 26 - j, c, 2);
  }
  draw(g, cam, art) {
    const A = art.interior.web[this.dir > 0 ? 'L' : 'R'];
    const cx = cam.sx(this.face), cy = cam.sy(this.topY);
    g.blit(A[this.torn ? 3 : this.tugs], cx, cy, this.shake > 0 ? { rot: Math.sin(this.t * 55) * 0.06 * this.shake * -this.dir } : undefined);
    if (!this.torn) {
      // dew catching the light now and then
      for (const [ax, ay, ph] of [[88, 76, 0], [58, 108, 2.1], [40, 44, 4.2]]) {
        const tw = Math.sin(this.t * 1.7 + this.phase + ph);
        if (tw > 0.86) g.rect(cx + this.dir * ax - 4, cy + ay - 4, 8, 8, '#ffffff', (tw - 0.86) * 6, { glow: 0.5 });
      }
    }
    if (this.spider === 'gone') return;
    const S = art.creatures.spider, sx = cam.sx(this.spX), sy = cam.sy(this.spY);
    if (this.spider === 'out') { g.blit(S[0], sx, sy - 24, { rot: this.spSpin }); return; }
    const walking = this.spider === 'come' || this.spider === 'back';
    g.blit(S[walking ? Math.floor(this.t * 12) % 2 : Math.floor(this.t * 1.5 + this.phase) % 2], sx, sy - 24, this.spider === 'sulk' ? { sy: 0.85 } : undefined);
    if (this.spider === 'come') g.text('!', sx + this.dir * 34, sy - 40, 22, '#ffe9a0', 'center', true);
    else if (this.puzzled) g.text('?', sx + this.dir * 34, sy - 40, 22, PUZZLED, 'center', true);
  }
}

// The ghost (inside the tower, in the crow's place): drifts to and fro
// between the pillars with a candle. It comes and goes: fading in (GHOST_IN,
// harmless, its candle flaring: the telegraph), there for a while (it
// bites, and a pogo on its head sends it off), fading out, gone but for the
// candle, which never fades, so one always knows where it is. With `track`
// > 0 it drifts toward the prince's height while it is there and sees him.
// Under the cloak it notices nothing and he passes through it, like through
// anything with eyes.
const GHOST_IN = 0.8, GHOST_OUT = 0.5, GHOST_FAINT = 0.13;
export class Ghost extends Enemy {
  constructor(x, y, dir, speed, track = 0, rng = new RNG()) {
    super(x, y);
    this.kind = 'ghost';
    this.baseY = y; this.dir = dir; this.speed = speed; this.track = track; this.rng = rng;
    this.w = 56; this.h = 64;
    this.phase = rng.range(0, TAU);
    this.state = rng.chance(0.5) ? 'gone' : 'solid';   // gone | in | solid | out
    this.stateT = 0;
    this.stateFor = this.state === 'gone' ? rng.range(0.4, 2) : rng.range(1.2, 2.8);
    this.hurtful = this.state === 'solid';
    this.vis = this.hurtful ? 1 : GHOST_FAINT;   // how much of it shows
    this.boo = 0;
    this.sink = 0;
    this.room = null;                             // the room's painter, for the candle's light
  }
  get stompable() { return this.state === 'solid'; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    this.room = world.bg.interior;
    if (this.dead) { this.sink += dt; this.y += 90 * dt; this.vis = Math.max(0, 1 - this.sink / 0.6); if (this.sink > 0.6) this.alive = false; return; }
    const p = world.player;
    if (this.state === 'gone') {
      this.vis = GHOST_FAINT;
      if (this.stateT > this.stateFor) { this.state = 'in'; this.stateT = 0; if (Math.abs(this.y - world.cam.y - H / 2) < H / 2 + 60) world.audio.ghostIn(); }
    } else if (this.state === 'in') {
      this.vis = GHOST_FAINT + (1 - GHOST_FAINT) * (this.stateT / GHOST_IN) ** 2;
      if (this.stateT > GHOST_IN) { this.state = 'solid'; this.stateT = 0; this.stateFor = this.rng.range(2, 3.2); }
    } else if (this.state === 'solid') {
      this.vis = 1;
      if (this.stateT > this.stateFor) { this.state = 'out'; this.stateT = 0; }
    } else {
      this.vis = 1 - (1 - GHOST_FAINT) * (this.stateT / GHOST_OUT);
      if (this.stateT > GHOST_OUT) { this.state = 'gone'; this.stateT = 0; this.stateFor = this.rng.range(1.4, 2.4); }
    }
    this.hurtful = this.state === 'solid';
    this.x += this.dir * this.speed * dt;
    if (this.x > 236) { this.x = 236; this.dir = -1; } else if (this.x < -236) { this.x = -236; this.dir = 1; }
    const near = p.seen && this.state === 'solid' && Math.hypot(p.x - this.x, p.y + 110 - this.y) < 230;
    if (this.track > 0 && this.state === 'solid' && p.seen) {
      const want = clamp(p.y + 110, this.baseY - 260, this.baseY + 260);
      this.baseY += clamp(want - this.baseY, -1, 1) * 46 * this.track * dt;
    }
    this.boo = near ? Math.min(1, this.boo + dt * 6) : Math.max(0, this.boo - dt * 3);
    this.y = this.baseY + Math.sin(this.t * 1.9 + this.phase) * 14;
  }
  stomped(world) {
    this.dead = true; this.hurtful = false;
    world.audio.ghostPop();
    world.particles.cloudPuff(this.x, this.y, 60, 8);
  }
  draw(g, cam, art) {
    const A = art.interior, set = this.dir > 0 ? A.ghost.R : A.ghost.L;
    const sx = cam.sx(this.x), sy = cam.sy(this.y);
    const frame = this.dead ? 3 : this.boo > 0.5 ? 2 : Math.floor(this.t * 3 + this.phase) % 2;
    // fading in it shimmers
    const a = this.state === 'in' ? this.vis * (0.75 + 0.25 * Math.sin(this.t * 38)) : this.vis;
    g.blit(set[frame], sx, sy, { alpha: a, glow: 0.2 * this.vis });
    if (this.dead) return;
    // the candle in its hand (above its head for a boo): always there
    const hx = sx + this.dir * 34, hy = sy + (frame === 2 ? -22 : 14);
    const flare = this.state === 'in' ? 1 + 0.8 * Math.sin(Math.min(1, this.stateT / GHOST_IN) * Math.PI) : 1;
    const fl = (0.85 + 0.15 * Math.sin(this.t * 10 + this.phase)) * flare;
    g.halo(hx, hy - 22, 46 * flare, '#ffd596', 0.5 * fl, { glow: 0.5 });
    g.blit(A.ghostCandle[Math.floor(this.t * 8) % 2], hx, hy, { glow: 0.5 });
    if (this.room) this.room.glow(hx, hy - 20, 170 * flare, '#ffd596', 0.16 * fl);
    if (this.state === 'in') g.text('!', sx, sy - 58, 22, '#ffe9a0', 'center', true, { alpha: Math.min(1, this.stateT / 0.25) });
  }
}

// The witch's cat (inside the tower, in the squirrel's place on the
// ledges). It does not patrol: it sits where it sits, swishes its tail and
// keeps its eyes on the prince. When he is on its ledge or just over it and
// within CAT_SEES, it crouches and wiggles its rear (CAT_WIGGLE seconds: the
// telegraph, with a meow), then pounces at where he is, a short flat hop
// along the ledge, and sits again. Touching it is a scratch; a pogo on it
// from above sends it off, puffed up and offended (a cat is not knocked
// out). If he leaves during the wiggle it sits back down. Under the cloak
// it sees nothing and looks puzzled. `keen` (0 to 1, with altitude) makes
// the wiggle shorter and the rest between pounces too.
const CAT_SEES = 210, CAT_WIGGLE = 0.55, CAT_POUNCE = 0.3, CAT_REACH = 150;
export class Cat extends Enemy {
  constructor(platform, offset, keen = 0, rng = new RNG()) {
    super(platform.x + offset, platform.y);
    this.kind = 'cat';
    this.platform = platform; this.keen = keen; this.rng = rng;
    this.w = 60; this.h = 56;
    this.dir = platform.def.dir || 1;        // it faces the room
    this.state = 'sit';                      // sit | wiggle | pounce | off
    this.stateT = 0;
    this.rest = rng.range(0.2, 1.2);         // no pounce while this runs
    this.from = this.x; this.to = this.x; this.hop = 0;
    this.phase = rng.range(0, TAU);
    this.vy = 0;
    this.puzzled = false;
  }
  get left() { return this.platform.left + 26; }
  get right() { return this.platform.right - 26; }
  get rect() {
    const r = { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
    if (this.state === 'pounce') { r.w += 22; if (this.dir < 0) r.x -= 22; }      // its paws ahead of it
    return r;
  }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    const pf = this.platform;
    if (this.dead) {
      // off in an arc, the way it was sent
      this.vy -= GRAVITY * 0.9 * dt;
      this.y += this.vy * dt; this.x += this.dir * 250 * dt;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    if (!pf.landable) { this.dead = true; this.hurtful = false; this.state = 'off'; this.vy = 200; return; }   // its ledge went
    const p = world.player;
    const dx = p.x - this.x;
    const within = Math.abs(dx) < CAT_SEES && p.y >= pf.y - 40 && p.y < pf.y + 300;
    const sees = p.seen && within;
    this.puzzled = p.hidden && within;
    if (this.rest > 0) this.rest -= dt;
    this.hop = 0;
    if (this.state === 'sit') {
      if (sees && Math.abs(dx) > 8) this.dir = dx > 0 ? 1 : -1;
      if (sees && this.rest <= 0) { this.state = 'wiggle'; this.stateT = 0; world.audio.meow(); }
    } else if (this.state === 'wiggle') {
      if (Math.abs(dx) > 8) this.dir = dx > 0 ? 1 : -1;
      if (!sees) { this.state = 'sit'; this.stateT = 0; this.rest = 0.5; }
      else if (this.stateT > CAT_WIGGLE - 0.15 * this.keen) {
        this.state = 'pounce'; this.stateT = 0;
        this.from = this.x; this.to = clamp(this.x + clamp(dx, -CAT_REACH, CAT_REACH), this.left, this.right);
        world.audio.hiss();
      }
    } else {
      const u = Math.min(1, this.stateT / CAT_POUNCE);
      this.x = this.from + (this.to - this.from) * u * (2 - u);
      this.hop = Math.sin(u * Math.PI) * 34;
      if (u >= 1) { this.state = 'sit'; this.stateT = 0; this.rest = 1.7 - 0.5 * this.keen; }
    }
    this.x = clamp(this.x, this.left, this.right);
    this.y = pf.y + this.h / 2 + this.hop;
  }
  stomped(world) {
    this.dead = true; this.hurtful = false; this.state = 'off';
    this.vy = 560; this.dir = this.x < world.player.x ? -1 : 1;
    world.audio.yowl();
    world.particles.sparkles(this.x, this.y, 8, '#8683b8');
  }
  draw(g, cam, art) {
    const set = this.dir > 0 ? art.cat.R : art.cat.L;
    const sx = cam.sx(this.x), sy = cam.sy(this.y - this.h / 2);
    if (this.dead) { g.blit(set[4], sx, sy); return; }
    if (this.state === 'wiggle') g.blit(set[2], sx + Math.sin(this.stateT * 42) * 3, sy);       // the rear wiggles
    else if (this.state === 'pounce') g.blit(set[3], sx, sy);
    else g.blit(set[Math.floor(this.t * 1.2 + this.phase) % 2], sx, sy);                          // the tail swishes
    if (this.state === 'wiggle') g.text('!', sx, sy - 96, 22, '#ffe9a0', 'center', true);
    else if (this.puzzled) g.text('?', sx, sy - 96, 22, PUZZLED, 'center', true);
  }
}

// The magpie: a thief, not a biter, and the first one who costs no heart.
// She is after an arc of suns (level.js plans her for it). When the arc has
// come into view she chatters at the picture's edge (MAGPIE.call seconds:
// the time to get there first), flies in along the arc and takes every sun
// that is still there, the last one glittering in her beak. Then she
// flaunts it: to and fro across the picture at the arc's height, where a
// bounce from the row below comes down on her, for MAGPIE.flaunt seconds or
// until he has left her MAGPIE.passed below. A pogo on her back, or the
// boost through her, knocks her out and what she took comes back doubled
// (the world lets it fly to him). If nobody catches her she carries it up
// to a branch above the picture and builds her hoard there (`nestFor`): she
// sits on her nest, the suns lie over it with a stone of her own, his to
// take when he lands there, and she flutters off when he comes within
// MAGPIE.shy. She flees fast (MAGPIE.flee: faster than he climbs, so she
// overtakes one who has left her below, and can still be caught as she
// passes). Where no branch is above (the sky) she is gone with it.
// Touching her from below or from the side is nothing at all.
export const MAGPIE = { call: 0.6, speed: 340, flaunt: 5.5, cruise: 190, span: 250, passed: 560, flee: 900, shy: 210, w: 64, h: 40 };
export class Magpie extends Enemy {
  // `suns`: the arc's pickups; `side`: the edge she comes from (-1 the left one).
  constructor(suns, side, rng = new RNG()) {
    const arcY = suns.reduce((a, s) => a + s.baseY, 0) / suns.length;
    super(side * (W / 2 + 90), arcY);
    this.kind = 'magpie';
    this.suns = suns.slice().sort((a, b) => (a.x - b.x) * -side);      // from her edge inward
    this.arcY = arcY; this.baseY = arcY;
    this.side = side; this.dir = -side; this.rng = rng;
    this.hurtful = false; this.prey = true;      // nothing to fear, something to catch (world.js collide)
    this.w = MAGPIE.w; this.h = MAGPIE.h;
    this.state = 'wait';                         // wait | call | sweep | flaunt | flee | roost | off
    this.stateT = 0;
    this.loot = 0;                               // the suns she has
    this.nest = null;                            // the branch she flees to, and sits on
    this.phase = rng.range(0, TAU);
    this.vy = 0; this.spin = 0; this.flap = 0;
  }
  // While she is in the air with the picture's eyes on her she can be caught; waiting, and on her nest, not.
  get catchable() { return this.state === 'call' || this.state === 'sweep' || this.state === 'flaunt' || this.state === 'flee'; }
  get stompable() { return this.catchable; }
  hits() { return this.catchable; }
  left() { return this.suns.filter((s) => s.alive && !s.pulled); }      // (a sun the magnet has is his already)
  flyTo(tx, ty, speed, dt) {
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
    const step = Math.min(d, speed * dt);
    if (d > 0.01) { this.x += (dx / d) * step; this.y += (dy / d) * step; }
    if (Math.abs(dx) > 6) this.dir = dx > 0 ? 1 : -1;
    return d - step;
  }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    if (this.dead) {
      this.vy -= GRAVITY * 0.8 * dt;
      this.y += this.vy * dt; this.x += this.dir * 80 * dt;
      this.spin += dt * 9;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    const p = world.player, cam = world.cam;
    this.flap = Math.floor(this.t * 10) % 2;
    if (this.state === 'wait') {
      // the arc has come into view: she calls, unless he has taken it all already
      if (!world.started || this.arcY > cam.top - 150) return;
      if (!this.left().length) { this.alive = false; return; }
      this.state = 'call'; this.stateT = 0;
      world.onMagpieCall(this);
    } else if (this.state === 'call') {
      // she shows herself at the edge, chattering
      this.x += (this.side * (W / 2 - 40) - this.x) * Math.min(1, dt * 7);
      this.y = this.arcY + Math.sin(this.t * 9) * 6;
      if (this.stateT > MAGPIE.call) { this.state = 'sweep'; this.stateT = 0; }
    } else if (this.state === 'sweep') {
      const next = this.left()[0];
      if (!next) {
        // the arc is empty: off with it, or off without anything
        this.state = this.loot ? 'flaunt' : 'off'; this.stateT = 0; this.baseY = this.y;
        if (!this.loot) world.onMagpieGone(this, 0);
      } else if (this.flyTo(next.x - this.dir * 20, next.y + 6, MAGPIE.speed, dt) < 16) {
        next.alive = false; this.loot++;
        world.onMagpieSteal(this, next);
      }
    } else if (this.state === 'flaunt') {
      this.x += this.dir * MAGPIE.cruise * dt;
      if (this.x > MAGPIE.span) { this.x = MAGPIE.span; this.dir = -1; } else if (this.x < -MAGPIE.span) { this.x = -MAGPIE.span; this.dir = 1; }
      this.baseY += (this.arcY - this.baseY) * Math.min(1, dt * 2.5);
      this.y = this.baseY + Math.sin(this.t * 3 + this.phase) * 20;
      if (this.stateT > MAGPIE.flaunt || p.y > this.y + MAGPIE.passed) {
        this.state = 'flee'; this.stateT = 0;
        this.nest = nestFor(world);
        world.onMagpieFlee(this);
      }
    } else if (this.state === 'flee') {
      // up and out of the picture, toward her branch if she has one
      const b = this.nest;
      this.flyTo(b ? nestX(b) : this.x + this.dir * 220, cam.top + 200, MAGPIE.flee, dt);
      if (this.y > cam.top + 80) {
        if (b && b.landable && b.nest == null) {
          b.nest = nestX(b);
          this.x = b.nest; this.y = b.y + NEST_RIM + this.h / 2; this.dir = b.def.dir;
          this.state = 'roost'; this.stateT = 0;
          world.onMagpieNest(this, b, this.loot);
        } else { world.onMagpieGone(this, this.loot); this.alive = false; }
        this.loot = 0;
      }
    } else if (this.state === 'roost') {
      // on her nest until he comes, or until the branch goes
      const b = this.nest;
      if (!b.landable || Math.hypot(p.x - this.x, p.y + 110 - this.y) < MAGPIE.shy) { this.state = 'off'; this.stateT = 0; this.dir = -b.def.dir; world.onMagpieOff(this); }
    } else {
      // off: away over the trees
      this.x += this.dir * 300 * dt; this.y += 240 * dt;
      if (this.y > cam.top + 120 || Math.abs(this.x) > W / 2 + 120) this.alive = false;
    }
  }
  stomped(world) {
    const loot = this.loot;
    this.dead = true; this.loot = 0;
    this.vy = -150; this.dir = -this.dir;
    world.particles.feathers(this.x, this.y, true, 5);
    world.particles.feathers(this.x, this.y, false, 5);
    world.onMagpieCaught(this, loot);
  }
  draw(g, cam, art) {
    if (this.state === 'wait') return;
    const A = art.magpie, set = this.dir > 0 ? A.R : A.L;
    const sx = cam.sx(this.x), sy = cam.sy(this.y);
    if (this.state === 'call') g.text('!', clamp(sx, 30, W - 30), sy - 56, 22, '#ffe9a0', 'center', true);
    if (this.dead) { g.blit(set[2], sx, sy, { rot: this.spin }); return; }
    if (this.state === 'roost') { g.blit(set[3], sx, cam.sy(this.y - this.h / 2)); return; }
    g.blit(set[this.flap], sx, sy);
    // what she took, the last of it in her beak
    if (this.loot) g.blit(A.loot[Math.floor(this.t * 6) % 2], sx + this.dir * 54, sy - 10, { glow: 0.9 });
  }
}
// Where a magpie's nest sits on a branch: by the trunk, where the bough is thick (the branch's box begins at its root).
const NEST_IN = 46, NEST_RIM = 30;      // px in from the box's root end; how high her feet are over the branch
export const nestX = (b) => b.x - b.def.dir * (b.boxW / 2 - NEST_IN);
// The branch a fleeing magpie makes for: the lowest healthy one above the picture that is long enough to land
// beside a nest, with nobody on it and no nest yet, and not one of a flock's floors. None in the sky: null.
function nestFor(world) {
  const top = world.cam.top + 40, fp = world.level.flockPlan;
  let best = null;
  for (const b of world.platforms) {
    if ((b.kind !== 'branchL' && b.kind !== 'branchR') || b.dry || !b.landable || b.nest != null || (b.len !== 'normal' && b.len !== 'long') || b.y < top) continue;
    if (fp && b.y > fp.from - 20 && b.y < fp.to + 20) continue;
    if (best && b.y >= best.y) continue;
    if (world.enemies.some((e) => e.platform === b)) continue;
    best = b;
  }
  return best;
}

// The hedgehog (outside, on the branches of the deep forest and of the
// windows' band): the first one not to be landed on. He trundles along a
// healthy branch, slowly, and stops for a sniff. He never comes for the
// prince: when somebody is within HOG.sees of him, over his branch or under
// it, he rolls up (a "!", his spines out all round) and stays where he is
// until HOG.calm after they have gone, so he is never where he was not a
// moment ago; and on a branch that is not a long one he keeps to the half
// by the trunk. Rolled up or not, his spines prick whoever touches him, from
// above too: no pogo. The boost (or the star) throws him on his back, a
// punch like any other, and for HOG.over seconds he lies there with his
// feet in the air, harmless, his belly up: coming down on it is a
// trampoline (HOG.spring), as often as one likes. The last HOG.rock seconds
// he rocks (the warning), then he is on his feet and trundles on. Under the
// cloak he notices nothing and pricks nobody. He falls with his branch.
export const HOG = { sees: 170, above: 460, below: 320, calm: 0.9, over: 4.5, rock: 0.8, spring: 2350, w: 56, h: 40 };
export class Hedgehog extends Enemy {
  constructor(platform, offset, speed, rng = new RNG()) {
    super(platform.x + offset, platform.y);
    this.kind = 'hedgehog';
    this.platform = platform; this.speed = speed; this.rng = rng;
    this.w = HOG.w; this.h = HOG.h;
    this.dir = rng.sign();
    this.state = 'walk';                     // walk | sniff | ball | over | falling
    this.stateT = 0;
    this.walkFor = rng.range(1.6, 3.6); this.sniffFor = rng.range(0.7, 1.5);
    this.calm = 0;
    this.squash = 0;                         // just thrown over, or bounced on: it gives
    this.vy = 0; this.spin = 0;
    this.puzzled = false;
  }
  // How far he goes: all of a long branch; of a shorter one only the half by the trunk, so that the half toward
  // the braid, where one lands, is always free of him.
  get left() { const b = this.platform; return b.len !== 'long' && b.def.dir < 0 ? b.x + 8 : b.left + 24; }
  get right() { const b = this.platform; return b.len !== 'long' && b.def.dir > 0 ? b.x - 8 : b.right - 24; }
  get stompable() { return false; }          // (what a touch is the world asks him: world.js meetHedgehog)
  get over() { return this.state === 'over'; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 4);
    const pf = this.platform;
    if (this.state === 'falling') {
      this.vy -= GRAVITY * 0.9 * dt;
      this.y += this.vy * dt; this.x += this.dir * 50 * dt;
      this.spin += dt * 7;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    if (!pf.landable) { this.state = 'falling'; this.hurtful = false; this.vy = 120; return; }
    this.y = pf.y + this.h / 2;
    if (this.state === 'over') {
      if (this.stateT > HOG.over) { this.state = 'walk'; this.stateT = 0; this.hurtful = true; this.walkFor = this.rng.range(1.6, 3.6); world.onHedgehogUp(this); }
      return;
    }
    const p = world.player;
    const near = Math.abs(p.x - this.x) < HOG.sees && p.y >= pf.y - HOG.below && p.y < pf.y + HOG.above;
    this.puzzled = p.hidden && near;
    if (p.seen && near) {
      if (this.state !== 'ball') { this.state = 'ball'; this.stateT = 0; world.onHedgehogBristle(this); }
      this.calm = HOG.calm;
      return;
    }
    if (this.state === 'ball') {
      this.calm -= dt;
      if (this.calm > 0) return;
      this.state = 'walk'; this.stateT = 0; this.walkFor = this.rng.range(1.6, 3.6);
    }
    if (this.state === 'sniff') {
      if (this.stateT > this.sniffFor) { this.state = 'walk'; this.stateT = 0; this.walkFor = this.rng.range(1.6, 3.6); if (this.rng.chance(0.35)) this.dir = -this.dir; }
      return;
    }
    this.x += this.dir * this.speed * dt;
    if (this.x < this.left) { this.x = this.left; this.dir = 1; } else if (this.x > this.right) { this.x = this.right; this.dir = -1; }
    if (this.stateT > this.walkFor) { this.state = 'sniff'; this.stateT = 0; this.sniffFor = this.rng.range(0.7, 1.5); }
  }
  // The boost threw him over (the world's boostPunch asks every enemy this way).
  stomped(world) {
    this.state = 'over'; this.stateT = 0; this.hurtful = false; this.squash = 1; this.puzzled = false;
    world.particles.leaves(this.x, this.y, 3);
    world.onHedgehogFlip(this);
  }
  bounced() { this.squash = 1; }             // somebody came down on his belly
  draw(g, cam, art) {
    const A = art.hedgehog, set = this.dir > 0 ? A.R : A.L;
    const sx = cam.sx(this.x), sy = cam.sy(this.y - this.h / 2);
    if (this.state === 'falling') { g.blit(set[2], sx, cam.sy(this.y), { rot: this.spin * this.dir }); return; }
    if (this.state === 'over') {
      // on his back, his feet wriggling; rocking before he is up again; the apple lies beside him
      const left = HOG.over - this.stateT, rock = left < HOG.rock ? Math.sin(this.stateT * 26) * 0.16 : 0;
      const k = this.squash;
      g.blit(A.apple, sx - this.dir * 46, sy);
      g.blit(set[3 + (Math.floor(this.t * (left < HOG.rock ? 12 : 5)) % 2)], sx, sy, { rot: rock, sy: 1 - 0.3 * k, sx: 1 + 0.18 * k });
      return;
    }
    if (this.state === 'ball') {
      g.blit(set[2], sx + (this.stateT < 0.25 ? Math.sin(this.stateT * 60) * 2 : 0), sy);      // he bristles
      g.text('!', sx, sy - 76, 22, '#ffe9a0', 'center', true);
      return;
    }
    g.blit(set[this.state === 'sniff' ? (Math.floor(this.t * 3) % 2) : Math.floor(this.t * 6) % 2], sx, sy);
    if (this.puzzled) g.text('?', sx, sy - 76, 22, PUZZLED, 'center', true);
  }
}

// The gargoyle (outside, from the windows' band up, most above the trees and
// more by night): the wall's ornament come alive. He sits where the wall's
// own gargoyles sit, at the end of a storey's string course on the tower's
// layer, among them and the same stone (the background draws him there:
// background.js drawEdge), but the hollow of his eye glows, slowly. When
// the prince is level with him or up to GARG.sees below him, the eyes flare
// and stone grinds (a "!", GARG.wake seconds: the telegraph), and he leaps
// off: he glides across the tower in the prince's plane to the other end of
// his course, dipping through where the prince was when he leapt (GARG.glide
// seconds). There he clings, stone again with his eyes out, for GARG.rest
// seconds; then they glow and he can wake once more. Only in flight does he
// cost a heart; a pogo on his back or the boost turns him back to stone for
// good, and he drops like the stone he is. On the wall he is the wall:
// nothing to touch, nothing to land on. Under the cloak he sees nobody.
// `keen` (0 to 1, with altitude) makes him wake and glide a little faster.
export const GARG = { sees: 560, over: 140, wake: 0.7, glide: 1.5, rest: [2.6, 4], dip: [70, 430], out: 244, hang: 20, w: 80, h: 44 };
export class Gargoyle extends Enemy {
  // `i`: the storey whose string course he sits on (windows.js); `side`: the edge, -1 the left one. `camY` is the
  // view's bottom at spawn time: his height starts in the prince's plane (the cull runs before the first update).
  constructor(i, side, keen = 0, rng = new RNG(), camY = 0) {
    const ly = WINDOW_FIRST + i * WINDOW_STOREY;
    super(side * GARG.out, Platform.layerToWorld(ly, PARALLAX_TOWER, camY) - GARG.hang);
    this.kind = 'gargoyle';
    this.i = i; this.side = side; this.ly = ly; this.keen = keen; this.rng = rng;
    this.w = GARG.w; this.h = GARG.h;
    this.hurtful = false;
    this.state = 'asleep';                   // asleep | wake | glide | rest
    this.stateT = 0; this.restFor = 0;
    this.eye = 0.5; this.shake = 0;          // (what the background draws of him on the wall)
    this.dir = -side;                        // the way he flies
    this.x0 = this.x; this.y0 = this.y; this.dip = 0;
    this.phase = rng.range(0, TAU);
    this.vy = 0; this.spin = 0; this.flap = 0;
    this.puzzled = false;
  }
  get perched() { return !this.dead && this.state !== 'glide'; }
  get stompable() { return this.state === 'glide'; }
  hits() { return this.state === 'glide'; }  // on the wall he is the wall
  perchY(world) { return Platform.layerToWorld(this.ly, PARALLAX_TOWER, world.cam.y) - GARG.hang; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    if (this.dead) {
      this.vy -= GRAVITY * 1.1 * dt;
      this.y += this.vy * dt; this.x += this.dir * 40 * dt;
      this.spin += dt * 3;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    const cam = world.cam, p = world.player;
    if (this.state !== 'glide') { this.x = this.side * GARG.out; this.y = this.perchY(world); }      // he goes with the tower's layer, as a window does
    if (this.state === 'asleep') {
      this.eye = 0.5 + 0.25 * Math.sin(this.t * 2.2 + this.phase);
      const dy = this.y - (p.y + 110);
      const near = world.started && dy < GARG.sees && dy > -GARG.over && this.y < cam.top - 40 && this.y > cam.y + 80;
      this.puzzled = p.hidden && near;
      if (p.seen && near) { this.state = 'wake'; this.stateT = 0; world.onGargoyleWake(this); }
    } else if (this.state === 'wake') {
      this.eye = 1; this.shake = Math.sin(this.stateT * 55) * 3;
      if (this.stateT >= GARG.wake - 0.15 * this.keen) {
        // he leaps: to the other end of his course, dipping through where the prince is now
        this.state = 'glide'; this.stateT = 0; this.shake = 0; this.hurtful = true;
        this.x0 = this.x; this.y0 = this.y; this.dir = -this.side;
        this.dip = clamp(this.y - (p.y + 110), GARG.dip[0], GARG.dip[1]);
        world.onGargoyleLeap(this);
      }
    } else if (this.state === 'glide') {
      const u = Math.min(1, this.stateT / (GARG.glide - 0.25 * this.keen)), e = u * u * (3 - 2 * u);
      this.x = this.x0 * (1 - 2 * e);
      this.y = this.y0 + (this.perchY(world) - this.y0) * e - this.dip * Math.sin(Math.PI * u);
      this.flap = Math.floor(this.t * 5) % 2;
      if (u >= 1) {
        this.state = 'rest'; this.stateT = 0; this.side = -this.side; this.hurtful = false; this.eye = 0;
        this.restFor = this.rng.range(GARG.rest[0], GARG.rest[1]);
        world.onGargoyleLand(this);
      }
    } else {
      // stone again, his eyes out; they come back before he can wake
      this.eye = clamp((this.stateT - (this.restFor - 0.8)) / 0.8, 0, 1) * 0.5;
      if (this.stateT > this.restFor) { this.state = 'asleep'; this.stateT = 0; }
    }
  }
  stomped(world) {
    this.dead = true; this.hurtful = false; this.vy = 80; this.eye = 0;
    world.onGargoyleBreak(this);
  }
  draw(g, cam, art) {
    const sx = cam.sx(this.x), sy = cam.sy(this.y);
    if (this.perched) {
      // (the background draws him where he sits)
      if (this.state === 'wake') g.text('!', sx + this.side * 20, sy - 46, 22, '#ffe9a0', 'center', true);
      else if (this.puzzled) g.text('?', sx + this.side * 20, sy - 46, 22, PUZZLED, 'center', true);
      return;
    }
    const A = art.gargoyle, set = this.dir > 0 ? A.R : A.L;
    if (this.dead) { g.blit(set[2], sx, sy, { rot: this.spin * this.dir }); return; }
    g.blit(set[this.flap], sx, sy);
    // the glow in the hollow of his eye
    const E = GARGOYLE_EYE, ex = this.dir > 0 ? sx + E.fly[0] : sx - E.fly[0] - E.w, ey = sy + E.fly[1];
    g.rect(ex, ey, E.w, 4, GARGOYLE.glow, 1, { glow: 1 });
    g.halo(ex + E.w / 2, ey + 2, 30, GARGOYLE.glow, 0.5, { glow: 0.6 });
  }
}

// The witch's apprentice (outside): a little witch on a broom too big for
// her, her hat over her eyes. She does not come for the prince, she cannot
// see him: she crosses the picture once at her own height, the broom
// bucking under her (a slow sway of APPRENTICE.wobble and a quick jitter on
// it), so that where she will be is a guess. She is planned like an event
// (level.js): when the prince comes up to her height she peeks in at the
// picture's edge and giggles (a "!", APPRENTICE.peek seconds), then sets
// off. Where there are trees she flies straight into the far trunk: a
// thunk, stars, and for APPRENTICE.dazed seconds she hangs there dazed, her
// hat knocked off her eyes; then she has had enough and is off, up and
// away. Above the trees she crosses and is gone. Crossing she costs a
// heart; dazed and leaving she hurts nobody. A pogo on her hat or the boost
// sends her tumbling, whatever she is doing. The witch is learnt before the
// witch.
export const APPRENTICE = { peek: 0.7, speed: 170, wobble: 48, sway: 3.6, jitter: 12, bonkAt: 262, dazed: 1.3, sees: [620, 260], w: 60, h: 72 };
export class Apprentice extends Enemy {
  // `y`: the height she crosses at; `side`: the edge she comes from (-1 the left one); `trunks`: there are trees to fly into.
  constructor(y, side, trunks, rng = new RNG()) {
    super(side * (W / 2 + 90), y);
    this.kind = 'apprentice';
    this.baseY = y; this.side = side; this.dir = -side; this.trunks = trunks; this.rng = rng;
    this.w = APPRENTICE.w; this.h = APPRENTICE.h;
    this.hurtful = false;
    this.state = 'wait';                     // wait | peek | fly | dazed | leave
    this.stateT = 0;
    this.phase = rng.range(0, TAU);
    this.tilt = 0; this.vy = 0; this.spin = 0;
  }
  get stompable() { return this.state === 'fly' || this.state === 'dazed' || this.state === 'leave'; }
  hits() { return this.stompable; }           // waiting and peeking she is not in the picture yet
  get prey() { return !this.hurtful; }      // dazed and leaving she hurts nobody, and the boost sends her tumbling all the same (world.js collide)
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    if (this.dead) {
      this.vy -= GRAVITY * 0.8 * dt;
      this.y += this.vy * dt; this.x += this.dir * 90 * dt;
      this.spin += dt * 8;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    const p = world.player, cam = world.cam, A = APPRENTICE;
    if (this.state === 'wait') {
      // the prince has come up to her height and it is in the picture: she peeks in
      const dy = this.baseY - (p.y + 110);
      if (!world.started || dy > A.sees[0] || dy < -A.sees[1] || this.baseY > cam.top - 110 || this.baseY < cam.y + 110) return;
      this.state = 'peek'; this.stateT = 0;
      world.onApprenticeCome(this);
    } else if (this.state === 'peek') {
      this.x += (this.side * (W / 2 - 34) - this.x) * Math.min(1, dt * 7);
      this.y = this.baseY + Math.sin(this.t * 8) * 5;
      if (this.stateT > A.peek) { this.state = 'fly'; this.stateT = 0; this.hurtful = true; }
    } else if (this.state === 'fly') {
      this.x += this.dir * A.speed * dt;
      const a = this.t * A.sway + this.phase;
      this.y = this.baseY + Math.sin(a) * A.wobble + Math.sin(this.t * 7.9 + this.phase * 2) * A.jitter;
      this.tilt = Math.cos(a) * 0.16;
      if (this.trunks && this.x * this.dir >= A.bonkAt) {
        // straight into the trunk
        this.x = this.dir * A.bonkAt; this.state = 'dazed'; this.stateT = 0; this.hurtful = false;
        world.onApprenticeBonk(this);
      } else if (!this.trunks && this.x * this.dir > W / 2 + 110) this.alive = false;      // (no trees up here: across, and gone)
    } else if (this.state === 'dazed') {
      this.y -= 26 * dt;                      // she sinks a little
      this.tilt = Math.sin(this.stateT * 9) * 0.22;
      if (this.stateT > A.dazed) { this.dir = -this.dir; this.stateT = 0; this.state = 'leave'; }
    } else {
      // enough: off over the trees, the way she came, and nobody's danger any more
      this.x += this.dir * A.speed * 1.2 * dt; this.y += 300 * dt; this.tilt = -0.25;
      if (this.y > cam.top + 120 || Math.abs(this.x) > W / 2 + 120) this.alive = false;
    }
  }
  stomped(world) {
    this.dead = true; this.hurtful = false; this.vy = 200; this.dir = -this.dir;
    world.particles.sparkles(this.x, this.y, 10, '#b48ad6');
    world.onApprenticeDown(this);
  }
  draw(g, cam, art) {
    if (this.state === 'wait') return;
    const set = this.dir > 0 ? art.apprentice.R : art.apprentice.L;
    const sx = cam.sx(this.x), sy = cam.sy(this.y);
    if (this.dead) { g.blit(set[2], sx, sy, { rot: this.spin * this.dir }); return; }
    if (this.state === 'dazed') { g.blit(set[2], sx, sy, { rot: this.tilt }); return; }
    g.blit(set[Math.floor(this.t * 4) % 2], sx, sy, { rot: this.tilt * this.dir });
    if (this.state === 'peek') g.text('!', clamp(sx, 30, W - 30), sy - 84, 22, '#ffe9a0', 'center', true);
  }
}

// The will-o'-the-wisp: a small flame with a face, and the first one that
// follows him. It hangs in the air where it was put and dozes, small and
// dim: so it is nothing to touch. When the prince comes within WISP.sees it
// wakes (a "!", it flares up, WISP.notice seconds: the telegraph) and is
// after him: it steers for his middle at WISP.speed, a good deal slower
// than he moves, for WISP.chase seconds, and while it is big and bright it
// burns (a heart, and it has had its fun). Then it is tired: small again
// and harmless, it drifts back to where it hung, and after WISP.rest
// seconds it can wake once more. So it is big or small, and only big it
// burns. A pogo from above or the boost puts it out for good, big or
// small. It is a light: inside the tower it lights the wall around it and
// is seen in the dark, where it lives. Under the cloak it sees nobody, and
// loses one it was after. `keen` (0 to 1, with altitude) makes it a little
// faster.
export const WISP = { sees: 280, notice: 0.5, speed: 190, turn: 4, chase: 4.5, rest: 3.2, far: 900, drift: 70, w: 40, h: 48, color: '#8ff5dc' };
export class Wisp extends Enemy {
  constructor(x, y, keen = 0, rng = new RNG()) {
    super(x, y);
    this.kind = 'wisp';
    this.homeX = x; this.homeY = y; this.keen = keen; this.rng = rng;
    this.w = WISP.w; this.h = WISP.h;
    this.hurtful = false;
    this.state = 'doze';                     // doze | notice | chase | tired
    this.stateT = 0;
    this.phase = rng.range(0, TAU);
    this.vx = 0; this.vy = 0;
    this.big = 0;                            // 0 small and dim .. 1 big and bright
    this.out = 0;                            // put out: how long ago
    this.room = null;                        // the room's painter, for its light (inside)
    this.puzzled = false;
  }
  get prey() { return !this.hurtful; }       // small it burns nobody, and the boost puts it out all the same (world.js collide)
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    this.room = world.place.inside ? world.bg.interior : null;
    if (this.dead) { this.out += dt; this.y += 60 * dt; if (this.out > 0.7) this.alive = false; return; }
    const p = world.player, cam = world.cam, K = WISP;
    const dx = p.x - this.x, dy = p.y + 110 - this.y, d = Math.hypot(dx, dy);
    const grow = (to) => { this.big += clamp(to - this.big, -dt * 4, dt * 4); };
    if (this.state === 'doze') {
      grow(0);
      this.x = this.homeX + Math.sin(this.t * 0.9 + this.phase) * 24; this.y = this.homeY + Math.sin(this.t * 1.7 + this.phase) * 12;
      const near = world.started && d < K.sees && this.y < cam.top - 30 && this.y > cam.y + 30;
      this.puzzled = p.hidden && near;
      if (p.seen && near) { this.state = 'notice'; this.stateT = 0; world.onWispWake(this); }
    } else if (this.state === 'notice') {
      grow(1);
      if (this.stateT > K.notice) { this.state = 'chase'; this.stateT = 0; this.hurtful = true; this.vx = 0; this.vy = 0; }
    } else if (this.state === 'chase') {
      grow(1);
      // it steers for his middle, and never quite straight
      const sp = K.speed + 50 * this.keen, k = Math.min(1, K.turn * dt), n = d || 1;
      this.vx += ((dx / n) * sp - this.vx) * k; this.vy += ((dy / n) * sp - this.vy) * k;
      this.x += this.vx * dt + Math.sin(this.t * 6 + this.phase) * 18 * dt; this.y += this.vy * dt;
      if (this.stateT > K.chase || !p.seen || Math.abs(dy) > K.far) this.tire();
    } else {
      grow(0);
      // back to where it hung, slowly
      const hx = this.homeX - this.x, hy = this.homeY - this.y, hd = Math.hypot(hx, hy);
      if (hd > 4) { this.x += (hx / hd) * K.drift * dt; this.y += (hy / hd) * K.drift * dt; }
      if (this.stateT > K.rest) { this.state = 'doze'; this.stateT = 0; this.homeX = this.x - Math.sin(this.t * 0.9 + this.phase) * 24; this.homeY = this.y - Math.sin(this.t * 1.7 + this.phase) * 12; }
    }
  }
  tire() { this.state = 'tired'; this.stateT = 0; this.hurtful = false; }
  onHit(world) { this.tire(); world.onWispBurn(this); }      // it has burnt him: it has had its fun
  stomped(world) {
    this.dead = true; this.hurtful = false; this.out = 0;
    world.onWispOut(this);
  }
  draw(g, cam, art) {
    const sx = cam.sx(this.x), sy = cam.sy(this.y);
    if (this.dead) { g.blit(art.wisp[4], sx, sy, { alpha: clamp(1 - this.out / 0.7, 0, 1), sx: 1 + this.out, sy: 1 + this.out }); return; }
    const b = this.big, fl = 0.9 + 0.1 * Math.sin(this.t * 13 + this.phase), s = (0.62 + 0.5 * b) * (1 + 0.04 * Math.sin(this.t * 9));
    const frame = (b > 0.5 ? 2 : 0) + (Math.floor(this.t * (b > 0.5 ? 9 : 4)) % 2);
    g.halo(sx, sy, 40 + 70 * b, WISP.color, (0.22 + 0.33 * b) * fl, { glow: 0.5 });
    g.blit(art.wisp[frame], sx, sy, { sx: s, sy: s, alpha: 0.78 + 0.22 * b, glow: 0.4 + 0.5 * b });
    if (this.room) this.room.glow(sx, sy, 120 + 110 * b, WISP.color, (0.1 + 0.1 * b) * fl);      // it lights the wall, and the dark
    if (this.state === 'notice') g.text('!', sx, sy - 56, 22, '#ffe9a0', 'center', true);
    else if (this.puzzled) g.text('?', sx, sy - 44, 22, PUZZLED, 'center', true);
  }
}

// The imp: the witch's kobold with the red cap, and the first one who
// throws. He sits where he was put (the trunk's end of a healthy branch, or
// a balcony) and does not move from it. When the prince is in his sight
// (IMP.sees to either side, IMP.below under him to IMP.above over him, and
// in the picture) he winds up, one of the witch's potion flasks held high
// (a "!", IMP.wind seconds: the telegraph), and lobs it in a high arc to
// where the prince is at that moment (IMP.flight seconds in the air:
// `Flask`). Then he has to get the next one out: IMP.rest seconds, shorter
// with `keen` (0 to 1, with altitude). So one flask at a time, and one who
// keeps moving is never where it comes down. At one who is right by him
// (within IMP.near) he does not throw: he hugs his flask and waits. The
// flask is all his danger:
// he himself is nothing to touch. A pogo on his cap or the boost knocks him
// off his seat for good. Under the cloak he sees nobody. He goes with what
// he sits on.
export const IMP = { sees: 360, below: 260, above: 420, near: 150, wind: 0.55, flight: 1.15, rest: [3.4, 4.6], gravity: 1600, armed: 0.6, in: 34, rail: [52, 72], w: 44, h: 52 };
export class Imp extends Enemy {
  constructor(platform, keen = 0, rng = new RNG()) {
    // on a branch at the trunk's end of it; on a balcony on the outer end of its rail, where a flowerpot stands elsewhere
    const branch = platform.def.root != null;
    const x = branch ? platform.x - platform.def.dir * (platform.boxW / 2 - IMP.in) : platform.x + (platform.side === 'L' ? -1 : 1) * IMP.rail[0];
    super(x, platform.y);
    this.kind = 'imp';
    this.platform = platform; this.keen = keen; this.rng = rng;
    this.seat = branch ? 0 : IMP.rail[1];      // how high over the platform's surface he sits
    this.w = IMP.w; this.h = IMP.h;
    this.dir = branch ? platform.def.dir : platform.side === 'L' ? 1 : -1;      // he faces the room
    this.state = 'sit';                      // sit | wind | thrown | falling
    this.stateT = 0;
    this.rest = rng.range(0.3, 1.2);         // no throw while this runs
    this.vy = 0; this.spin = 0;
    this.puzzled = false;
    this.hurtful = false; this.prey = true;  // nothing to touch, and the boost knocks him off all the same (world.js collide)
  }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    const pf = this.platform;
    if (this.dead || this.state === 'falling') {
      this.vy -= GRAVITY * 0.9 * dt;
      this.y += this.vy * dt; this.x -= this.dir * 70 * dt;
      this.spin += dt * 7;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    if (!pf.landable) { this.state = 'falling'; this.prey = false; this.vy = 120; return; }
    const seatY = pf.y + this.seat;
    this.y = seatY + this.h / 2;
    const p = world.player, cam = world.cam;
    const dx = p.x - this.x, dy = p.y + 110 - (seatY + 40);
    const near = Math.hypot(dx, dy) < IMP.near;      // too near to throw at: the flask would be on him as it left the hand
    const within = Math.abs(dx) < IMP.sees && dy > -IMP.below && dy < IMP.above && this.y < cam.top - 20 && this.y > cam.y + 20 && world.started;
    this.puzzled = p.hidden && within;
    if (this.rest > 0) this.rest -= dt;
    if (this.state === 'sit') {
      if (p.seen && within && !near && this.rest <= 0) { this.state = 'wind'; this.stateT = 0; world.onImpWind(this); }
    } else if (this.state === 'wind') {
      if (!p.seen || near) { this.state = 'sit'; this.stateT = 0; this.rest = 0.7; }      // he lost him, or he is right here: the flask comes down again
      else if (this.stateT > IMP.wind) {
        // the flask leaves his hand over his head, for where the prince is now
        const fx = this.x + this.dir * 20, fy = seatY + 96, T = IMP.flight;
        const tx = p.x - fx, ty = p.y + 110 - fy;
        world.enemies.push(new Flask(fx, fy, tx / T, ty / T + IMP.gravity * T / 2, p.y - 40));
        this.state = 'thrown'; this.stateT = 0;
        world.onImpThrow(this);
      }
    } else if (this.stateT > 0.4) { this.state = 'sit'; this.stateT = 0; this.rest = this.rng.range(IMP.rest[0], IMP.rest[1]) - 0.5 * this.keen; }
  }
  get stompable() { return this.state !== 'falling'; }
  stomped(world) {
    this.dead = true; this.prey = false; this.vy = 300;
    world.particles.sparkles(this.x, this.y, 8, '#c9e2b0');
    world.onImpDown(this);
  }
  draw(g, cam, art) {
    const set = this.dir > 0 ? art.imp.R : art.imp.L;
    const sx = cam.sx(this.x), sy = cam.sy(this.y - this.h / 2);
    if (this.dead || this.state === 'falling') { g.blit(set[4], sx, cam.sy(this.y), { rot: -this.spin * this.dir }); return; }
    const frame = this.state === 'wind' ? 2 : this.state === 'thrown' ? 3 : Math.floor(this.t * 2.5) % 2;
    g.blit(set[frame], sx + (this.state === 'wind' ? Math.sin(this.stateT * 40) * 2 : 0), sy);
    if (this.state === 'wind') g.text('!', sx, sy - 104, 22, '#ffe9a0', 'center', true);
    else if (this.puzzled) g.text('?', sx, sy - 84, 22, PUZZLED, 'center', true);
  }
}

// One of the witch's potion flasks, thrown by an imp: it turns over in the
// air along its arc and bursts in a puff where it comes down (`floor`: the
// height it is gone at, a little under where it was aimed) or on whom it
// meets, once it is on its way down (IMP.armed seconds: a throw at a prince
// under the imp is at the top of its arc at about half a second). On its way
// up it is harmless, and dull; it glows once it can hit. Until 2026-12-15 it
// was armed at 0.18 s, and 27 % of the flasks thrown at the good bots hit,
// nearly all of them as he bounced up into one passing over him half a
// second after the throw, not where it came down: now 16 %, as the
// gargoyle's (docs/DESIGN.md, 2026-12-15).
// It costs a heart; the boost's shield bursts it for nothing (no
// suns: an imp has as many as he likes). Under the cloak it goes through
// him. Nothing to land on.
export class Flask extends Enemy {
  constructor(x, y, vx, vy, floor) {
    super(x, y);
    this.kind = 'flask';
    this.vx = vx; this.vy = vy; this.floor = floor;
    this.w = 24; this.h = 28;
    this.spin = 0;
  }
  get stompable() { return false; }
  hits() { return this.t > IMP.armed; }
  update(dt, world) {
    this.t += dt;
    this.vy -= IMP.gravity * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.spin += dt * 9 * Math.sign(this.vx || 1);
    if ((this.vy < 0 && this.y < this.floor) || this.t > 2.4) this.burst(world);
  }
  burst(world) {
    if (!this.alive) return;
    this.alive = false; this.hurtful = false;
    world.onFlaskBurst(this);
  }
  stomped(world) { this.burst(world); }
  onHit(world) { this.burst(world); }
  draw(g, cam, art) { g.blit(art.imp.flask, cam.sx(this.x), cam.sy(this.y), { rot: this.spin, glow: this.t > IMP.armed ? 0.4 : 0 }); }
}

// The gingerbread man (inside, in the kitchen): he runs away, as the one in
// the tale does, and he costs no heart. He stands on a ledge and waves.
// When the prince comes down toward his ledge (within GINGER.sees over it
// and GINGER.near to either side) he takes fright (a "!", GINGER.start
// seconds, both arms up), then runs for the ledge's free end at
// GINGER.speed and leaps off it into the room, laughing, and is gone. A
// pogo on his head before he is away makes crumbs of him, and GINGER.suns
// suns that fly to the prince; so does the boost. Touching him otherwise
// is nothing. Under the cloak he sees nobody and goes on waving. He falls
// with his ledge.
export const GINGER = { sees: 320, near: 280, start: 0.3, speed: 250, suns: 5, w: 44, h: 64 };
export class Gingerbread extends Enemy {
  constructor(platform, offset, rng = new RNG()) {
    super(platform.x + offset, platform.y);
    this.kind = 'gingerbread';
    this.platform = platform; this.rng = rng;
    this.w = GINGER.w; this.h = GINGER.h;
    this.dir = platform.def.dir || 1;        // the ledge's free end is that way
    this.hurtful = false; this.prey = true;  // nothing to fear, something to catch (world.js collide)
    this.state = 'wave';                     // wave | fright | run | leap
    this.stateT = 0;
    this.phase = rng.range(0, TAU);
    this.vy = 0; this.spin = 0;
  }
  get stompable() { return true; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    const pf = this.platform;
    if (this.dead || this.state === 'leap') {
      this.vy -= GRAVITY * 0.9 * dt;
      this.y += this.vy * dt; this.x += this.dir * (this.dead ? 60 : 230) * dt;
      if (this.dead) this.spin += dt * 6;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    if (!pf.landable) { this.state = 'leap'; this.prey = false; this.vy = 100; return; }
    this.y = pf.y + this.h / 2;
    const p = world.player;
    if (this.state === 'wave') {
      const coming = world.started && p.seen && Math.abs(p.x - this.x) < GINGER.near && p.y >= pf.y - 40 && p.y < pf.y + GINGER.sees;
      if (coming) { this.state = 'fright'; this.stateT = 0; world.onGingerFright(this); }
    } else if (this.state === 'fright') {
      if (this.stateT > GINGER.start) { this.state = 'run'; this.stateT = 0; }
    } else {
      this.x += this.dir * GINGER.speed * dt;
      // off the ledge's free end: a leap into the room, and away
      if ((this.x - (pf.x + this.dir * pf.boxW / 2)) * this.dir > 6) { this.state = 'leap'; this.vy = 430; this.prey = false; world.onGingerAway(this); }
    }
  }
  stomped(world) {
    this.dead = true; this.prey = false; this.vy = 220;
    world.onGingerCaught(this);
  }
  draw(g, cam, art) {
    const set = this.dir > 0 ? art.gingerbread.R : art.gingerbread.L;
    const sx = cam.sx(this.x), sy = cam.sy(this.y - this.h / 2);
    if (this.dead) { g.blit(set[5], sx, cam.sy(this.y), { rot: this.spin * this.dir }); return; }
    if (this.state === 'leap') { g.blit(set[2], sx, sy, { rot: this.dir * 0.3 }); return; }
    if (this.state === 'fright') { g.blit(set[4], sx, sy - Math.sin(Math.min(1, this.stateT / GINGER.start) * Math.PI) * 14); g.text('!', sx, sy - 96, 22, '#ffe9a0', 'center', true); return; }
    if (this.state === 'run') { g.blit(set[2 + (Math.floor(this.t * 12) % 2)], sx, sy); return; }
    g.blit(set[Math.floor(this.t * 2 + this.phase) % 2], sx, sy);
  }
}

// The snapping plant (inside, in the greenhouse): a bud in a pot on a
// ledge, as big as its pot, that opens and shuts on a steady beat. Shut
// (SNAP.shut seconds) it is plump and harmless, and coming down on it is a
// spring (SNAP.spring); the first one to do so is burped a sun. Then it
// stirs (SNAP.stir seconds: the seam parts, a "!", the telegraph; still a
// spring), and then it is open for SNAP.open seconds: two jaws wide apart,
// and whoever touches it then is bitten, from above too. Then it snaps
// shut and the beat begins again. The boost into an open one knocks it
// silly: it is shut and drooping for SNAP.dazed seconds (a punch like any
// other), harmless and still a spring. Under the cloak nobody is bitten.
// On a ledge that is not a long one it stands in the half by the pillar. It
// falls with its ledge.
export const SNAP = { shut: 1.7, stir: 0.4, open: 1.2, dazed: 4, spring: 2300, w: 56, h: 96 };
export class Snapper extends Enemy {
  constructor(platform, offset, rng = new RNG()) {
    super(platform.x + offset, platform.y);
    this.kind = 'snapper';
    this.platform = platform; this.rng = rng;
    this.w = SNAP.w; this.h = SNAP.h;
    this.dir = platform.def.dir || 1;
    this.hurtful = false;
    this.state = 'shut';                     // shut | stir | open | dazed | falling
    this.stateT = rng.range(0, SNAP.shut);   // (they are not all on the same beat)
    this.squash = 0; this.fed = false;
    this.vy = 0; this.spin = 0;
  }
  get stompable() { return false; }          // (what a touch is the world asks it: world.js meetSnapper)
  get open() { return this.state === 'open'; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 4);
    const pf = this.platform;
    if (this.state === 'falling') {
      this.vy -= GRAVITY * 0.9 * dt; this.y += this.vy * dt; this.spin += dt * 5;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    if (!pf.landable) { this.state = 'falling'; this.hurtful = false; this.vy = 100; return; }
    this.y = pf.y + this.h / 2;
    const to = (state) => { this.state = state; this.stateT = 0; this.hurtful = state === 'open'; };
    if (this.state === 'shut') { if (this.stateT > SNAP.shut) to('stir'); }
    else if (this.state === 'stir') { if (this.stateT > SNAP.stir) { to('open'); world.onSnapperOpen(this); } }
    else if (this.state === 'open') { if (this.stateT > SNAP.open) { to('shut'); world.onSnapperShut(this); } }
    else if (this.stateT > SNAP.dazed) to('shut');
  }
  // The boost knocked it silly (the world's boostPunch asks every enemy this way).
  stomped(world) { this.state = 'dazed'; this.stateT = 0; this.hurtful = false; this.squash = 1; world.onSnapperDazed(this); }
  bounced() { this.squash = 1; }             // somebody came down on it, shut
  draw(g, cam, art) {
    const set = this.dir > 0 ? art.snapper.R : art.snapper.L;
    const sx = cam.sx(this.x), sy = cam.sy(this.y - this.h / 2);
    if (this.state === 'falling') { g.blit(set[0], sx, cam.sy(this.y), { rot: this.spin }); return; }
    const k = this.squash, o = k > 0 ? { sy: 1 - 0.22 * k, sx: 1 + 0.12 * k } : undefined;
    if (this.state === 'open') { g.blit(set[2], sx, sy); return; }
    if (this.state === 'stir') { g.blit(set[1], sx + Math.sin(this.stateT * 50) * 2, sy, o); g.text('!', sx, sy - 116, 22, '#ffe9a0', 'center', true); return; }
    g.blit(set[this.state === 'dazed' ? 3 : 0], sx, sy, o);
  }
}

// The cuckoo (art/cuckoo.js): the parlour's own. A cuckoo clock hangs on the
// pillar over a ledge, its door toward the room, and it keeps time: shut for
// `shut` seconds, then it ticks twice, the door open and the beak showing
// (`tick`, the warning), then the cuckoo shoots out over the ledge on its
// lazy tongs, calls, and is drawn back in (`out`). It reaches `reach` px
// from the pillar and never the ledge's last `keep` px: the ledge's free end
// is always a place to land. Out, the bird and its tongs are a bar across
// the way, `up` px over the ledge: who comes up through it or runs into it
// is pecked, a heart; who comes down on it is thrown up as off a spring
// (`spring`: world.js meetCuckoo), and the bird, startled, is back in its
// clock at once. The boost knocks it silly for good: it hangs out of its
// door on a limp spring, and the clock is only a clock.
// Its box is that bar, from the pillar to the bird's beak, and nothing while
// the bird is in the clock; its x is the bird's.
export const CUCKOO = { shut: 1.8, tick: 0.6, out: 0.7, shoot: 0.08, back: 0.2, reach: 150, keep: 72, up: 96, spring: 2300, h: 40 };
export class Cuckoo extends Enemy {
  constructor(platform, rng = new RNG()) {
    const dir = platform.def.dir || 1, root = platform.x - dir * platform.boxW / 2;
    super(root, platform.y + CUCKOO.up);
    this.kind = 'cuckoo';
    this.platform = platform; this.dir = dir; this.root = root;
    this.reach = Math.min(CUCKOO.reach, platform.boxW - CUCKOO.keep);
    this.h = CUCKOO.h; this.len = 0;
    this.hurtful = false;
    this.state = 'shut';                       // shut | tick | out | back | broken
    this.stateT = rng.range(0, CUCKOO.shut);   // (they do not all strike at once)
    this.squash = 0;
  }
  get w() { return this.len; }
  get rect() { return { x: this.dir > 0 ? this.root : this.root - this.len, y: this.y - this.h / 2, w: this.len, h: this.h }; }
  get stompable() { return false; }            // (what a touch is the world asks it: world.js meetCuckoo)
  get out() { return this.hurtful; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 5);
    const pf = this.platform, K = CUCKOO;
    this.root = pf.x - this.dir * pf.boxW / 2; this.y = pf.y + K.up;
    const to = (state) => { this.state = state; this.stateT = 0; this.hurtful = state === 'out'; };
    if (this.state === 'shut') { this.len = 0; if (this.stateT > K.shut) { to('tick'); world.onCuckooTick(this); } }
    else if (this.state === 'tick') { if (this.stateT > K.tick) { to('out'); world.onCuckooOut(this); } }
    else if (this.state === 'out') { this.len = this.reach * Math.min(1, this.stateT / K.shoot); if (this.stateT > K.out) to('back'); }
    else if (this.state === 'back') { this.len = Math.max(0, this.len - this.reach * dt / K.back); if (this.len <= 0) to('shut'); }
    else this.len = 0;
    this.x = this.root + this.dir * Math.max(0, this.len - 30);
  }
  // Somebody came down on it: it gives, and is gone into its clock.
  bounced() { this.squash = 1; this.state = 'back'; this.stateT = 0; this.hurtful = false; }
  // The boost knocked it silly (the world's boostPunch asks every enemy this way): for good.
  stomped(world) { this.state = 'broken'; this.stateT = 0; this.hurtful = false; this.len = 0; world.onCuckooBroken(this); }
  draw(g, cam, art) {
    const A = this.dir > 0 ? art.cuckoo.R : art.cuckoo.L, d = this.dir;
    const rx = cam.sx(this.root), sy = cam.sy(this.y);
    const cx = rx - d * 28, top = sy - 52;
    if (this.state === 'broken') {
      // it hangs out of its door on its spring, and swings
      const sw = Math.sin(this.t * 2.2) * 5, hx = rx + d * 16;
      g.blit(A.clock[1], cx, top);
      for (let i = 0; i < 7; i++) g.rect(Math.round((hx + sw * i / 7) / 4) * 4 + (i % 2 ? -4 : -12), sy + 4 + i * 8, 16, 4, i % 2 ? CUCKOO_LOOK.spring : CUCKOO_LOOK.springDark);
      g.blit(A.bird[1], hx + sw, sy + 80, { rot: d * 1.35 + sw * 0.03 });
      return;
    }
    if (this.state === 'tick') {
      // the clock shakes with each tick, the door is open and the beak shows
      const j = Math.round(Math.sin(this.stateT * 55)) * 2;
      g.blit(A.bird[0], rx - d * 14 + d * Math.min(1, this.stateT / 0.12) * 10, sy);
      g.blit(A.clock[1], cx + j, top);
      return;
    }
    g.blit(A.clock[this.state === 'shut' ? 0 : 1], cx, top);
    if (this.len <= 0) return;
    const n = Math.max(1, Math.round(this.len / 28)), span = Math.max(0, this.len - 52);
    for (let i = 0; i < n; i++) g.blit(A.link, rx + d * (10 + span * (i + 0.5) / n), sy + 6);
    const k = this.squash;
    g.blit(A.bird[0], rx + d * (this.len - 30), sy + k * 8, k > 0 ? { sy: 1 - 0.3 * k, sx: 1 + 0.15 * k } : undefined);
  }
}

// The broom (art/broom.js): the potion room's own, the one that was bewitched
// to fetch water and cannot be stopped. It walks its ledge from end to end
// with a pail in each hand. It takes no heart: it sweeps. When the prince is
// at its ledge's height and within `sees` px it stops, leans back with a "!"
// (`wind`, the warning) and sweeps along the ledge toward him at `sweep`
// px/s for `sweepFor` seconds, then walks on and leaves him be for `rest`.
// Whom it touches, walking or sweeping, it sweeps aside (world.js meetBroom:
// player.shove, `shove` px/s sideways with a hop of `hop`, and for `hold`
// seconds no steering against it): off the ledge, if he stood near its end.
// A pogo on its head knocks it over, and so does the boost: the pails
// spill, it lies on its back for `down` seconds, and then it gets up again,
// as it does in the tale. Lying there it is nothing. Under the cloak it
// sees nobody and sweeps nobody.
export const BROOM = { walk: 70, sees: 190, wind: 0.35, sweep: 300, sweepFor: 0.45, rest: 1.2, down: 3.5, rise: 0.4, shove: 620, hop: 700, hold: 0.28, cool: 0.9, w: 52, h: 100 };
export class Broom extends Enemy {
  constructor(platform, offset, rng = new RNG()) {
    super(platform.x + offset, platform.y + BROOM.h / 2);
    this.kind = 'broom';
    this.platform = platform; this.rng = rng;
    this.w = BROOM.w; this.h = BROOM.h;
    this.dir = rng.chance(0.5) ? 1 : -1;
    this.state = 'walk';                       // walk | wind | sweep | down | rise | falling
    this.stateT = 0; this.cool = 0; this.frame = 0;
    this.vy = 0; this.spin = 0;
  }
  get up() { return this.state === 'walk' || this.state === 'wind' || this.state === 'sweep'; }
  get stompable() { return this.up; }
  get left() { return this.platform.left + 30; }
  get right() { return this.platform.right - 30; }
  to(state) { this.state = state; this.stateT = 0; this.hurtful = this.up; }
  update(dt, world) {
    this.t += dt; this.stateT += dt;
    if (this.cool > 0) this.cool -= dt;
    const pf = this.platform, K = BROOM;
    if (this.state === 'falling') {
      this.vy -= GRAVITY * 0.9 * dt; this.y += this.vy * dt; this.spin += dt * 6;
      if (this.y < world.cam.y - 200) this.alive = false;
      return;
    }
    if (!pf.landable) { this.to('falling'); this.vy = 120; return; }
    this.y = pf.y + this.h / 2;
    const p = world.player, dx = p.x - this.x;
    const near = this.up && p.y > pf.y - 40 && p.y < pf.y + 260 && Math.abs(dx) < K.sees;
    this.puzzled = p.hidden && near;
    if (this.state === 'walk') {
      this.x += this.dir * K.walk * dt; this.frame = Math.floor(this.t * 6) % 2;
      if (this.x > this.right) { this.x = this.right; this.dir = -1; } else if (this.x < this.left) { this.x = this.left; this.dir = 1; }
      if (near && p.seen && this.cool <= 0 && Math.abs(dx) > 8) { this.dir = dx > 0 ? 1 : -1; this.to('wind'); world.onBroomWind(this); }
    } else if (this.state === 'wind') {
      if (this.stateT > K.wind) { this.to('sweep'); world.onBroomSweep(this); }
    } else if (this.state === 'sweep') {
      this.x = clamp(this.x + this.dir * K.sweep * dt, this.left, this.right);
      if (this.stateT > K.sweepFor) { this.to('walk'); this.cool = K.rest; }
    } else if (this.state === 'down') {
      if (this.stateT > K.down) this.to('rise');
    } else if (this.stateT > K.rise) { this.to('walk'); this.cool = 0.6; world.onBroomUp(this); }
  }
  // It has swept somebody aside: it walks on, and leaves him be for a moment.
  swept() { this.to('walk'); this.cool = BROOM.cool; }
  // A pogo on its head, or the boost (the world's boostPunch asks every enemy this way): it is knocked over.
  stomped(world) { this.to('down'); world.onBroomDown(this); }
  draw(g, cam, art) {
    const A = this.dir > 0 ? art.broom.R : art.broom.L;
    const sx = cam.sx(this.x), sy = cam.sy(this.y - this.h / 2);
    if (this.state === 'falling') { g.blit(A.walk[0], sx, cam.sy(this.y), { rot: this.spin }); return; }
    if (this.state === 'down') { g.blit(A.down, sx, sy); return; }
    if (this.state === 'rise') { const k = Math.min(1, this.stateT / BROOM.rise); g.blit(A.walk[0], sx, sy, { sy: 0.4 + 0.6 * k, sx: 1.2 - 0.2 * k }); return; }
    if (this.state === 'wind') { g.blit(A.sweep, sx - this.dir * 4 + Math.round(Math.sin(this.stateT * 50)) * 2, sy); g.text('!', sx, sy - 128, 22, '#ffe9a0', 'center', true); return; }
    if (this.state === 'sweep') { g.blit(A.sweep, sx, sy); return; }
    g.blit(A.walk[this.frame], sx, sy - (this.frame ? 4 : 0));
    if (this.puzzled) g.text('?', sx, sy - 128, 22, PUZZLED, 'center', true);
  }
}

// The star sprite (art/starsprite.js): the observatory's own, a small star
// in a nightcap that rides round the hoop of planets on the chain (the
// room's chandelier), once in `period` seconds, on a level ring `rx` px
// wide that is seen from a little above: `ry` px high, its middle `up` px
// over where one stands on the hoop. On the near half of its ring it comes
// across before the hoop, bright, over its lamps and at the height of his
// middle when he stands on it: there it
// stings whoever comes up through it or stands in its way, a heart, and
// whoever comes down on it bursts it into stardust (a pogo like any other,
// and `dust` suns that fly to him). On the far half it goes round behind
// the hoop, small and dim, and is nothing: that is the gap to land in. The
// boost bursts it too. Under the cloak he passes through it.
// It is the hoop's: where the chain sways, it sways along.
export const STARSPRITE = { rx: 104, ry: 26, up: 92, period: 3, near: 0.15, w: 44, h: 44, dust: 3 };
export class StarSprite extends Enemy {
  constructor(platform, rng = new RNG()) {
    super(platform.x, platform.y + STARSPRITE.up);
    this.kind = 'starsprite';
    this.platform = platform; this.rng = rng;
    this.w = STARSPRITE.w; this.h = STARSPRITE.h;
    this.a = rng.range(0, TAU);                // where on its ring: sin > 0 is the near half
    this.sense = rng.chance(0.5) ? 1 : -1;
    this.blink = rng.range(0, 3);
    this.dir = 1; this.depth = 0;
    this.place();
  }
  place() {
    const pf = this.platform, K = STARSPRITE, s = Math.sin(this.a);
    this.x = pf.x + Math.cos(this.a) * K.rx; this.y = pf.y + K.up - s * K.ry;
    this.depth = s;                            // 1 nearest, -1 farthest
    this.hurtful = s > K.near;
    this.dir = -s * this.sense >= 0 ? 1 : -1;  // the way it flies, by the cap's tip
  }
  get near() { return this.hurtful; }
  get stompable() { return this.hurtful; }
  update(dt, world) {
    this.t += dt;
    if (this.dead) { this.out += dt; if (this.out > 0.5) this.alive = false; return; }
    if (!this.platform.landable) { this.alive = false; return; }
    this.a += this.sense * TAU / STARSPRITE.period * dt;
    this.place();
    this.room = world.place.inside ? world.bg.interior : null;
  }
  // A pogo, or the boost (the world's boostPunch asks every enemy this way): it bursts into stardust.
  stomped(world) { this.dead = true; this.out = 0; this.hurtful = false; world.onStarDust(this); }
  draw(g, cam, art) {
    const sx = cam.sx(this.x), sy = cam.sy(this.y);
    if (this.dead) { g.halo(sx, sy, 60 + this.out * 160, STARSPRITE_LOOK.light, 0.5 * clamp(1 - this.out / 0.5, 0, 1), { glow: 0.6 }); return; }
    const A = this.dir > 0 ? art.starsprite.R : art.starsprite.L;
    const frame = (this.t + this.blink) % 3 < 0.14 ? 1 : 0;
    if (!this.hurtful) {
      // behind the hoop: small and dim
      const k = clamp((STARSPRITE.near - this.depth) / 0.4, 0, 1);
      g.blit(A[frame], sx, sy, { sx: 1 - 0.3 * k, sy: 1 - 0.3 * k, alpha: 1 - 0.55 * k });
      return;
    }
    const fl = 0.85 + 0.15 * Math.sin(this.t * 11);
    g.halo(sx, sy, 58, STARSPRITE_LOOK.light, 0.4 * fl, { glow: 0.5 });
    g.blit(A[frame], sx, sy, { glow: 0.5 });
    if (this.room) this.room.glow(sx, sy, 150, STARSPRITE_LOOK.light, 0.12 * fl);      // it lights the wall, and the dark
  }
}

// A great web between the trees (spells.js: the son's flight; art/interior.js drawGreatWeb): a whole orb as wide
// as a bough is long, hung on long threads from the two trunks. Whoever flies into it hangs in it as in the web
// under a ledge (Web, above; world.js meetWeb): taps tear it, GREAT_WEB.tugs of them free him, and the spider
// comes down from its seat at the rim for him, slowly at first: after `bite` s it bites, a heart, and he is tossed
// free. His rocket's flame is no help in it (its shield tears the small ones, this one has too many threads;
// only the star goes through). Torn, it lets everybody through. It is flown around: a way is open beside it.
export const GREAT_WEB = {
  r: 104,              // as drawn, from its middle (px)
  holds: 84,           // ... and what catches: his head or his chest so near its middle
  tugs: 3, bite: 2.4,
  toss: 620,           // torn, it lets him go upward so fast (px/s)
  seat: [0.3, 0.7],    // where the spider sits: so far beside its middle and so far over it, of `r`
  threads: [[0.93, 0.36, 1, 150], [0.82, -0.57, 1, -70], [-0.92, 0.4, -1, 110], [-0.8, -0.6, -1, -130]],      // the threads it hangs on: from the rim at
                       // (x, y of `r`) to the trunk on that side, so much higher there (px)
};
const SILK_THREAD = 'rgba(246,243,255,0.8)';
export class GreatWeb extends Enemy {
  constructor(x, y, rng = new RNG()) {
    super(x, y);
    this.kind = 'web'; this.great = true;
    this.w = this.h = 2 * GREAT_WEB.r;
    this.hurtful = false;
    this.tugs = 0; this.torn = false;
    this.prey = null; this.comeT = 0; this.shake = 0; this.puzzled = false;
    this.spider = 'wait';                    // wait | come | back | sulk | out | gone
    this.turned = rng.chance(0.5);           // drawn the other way round
    this.holdX = x; this.holdY = y;          // where he hangs (his feet), set as he is caught
    this.spX = this.hubX; this.spY = this.hubY; this.spVy = 0; this.spSpin = 0;
    this.phase = rng.range(0, TAU);
  }
  get stompable() { return false; }
  get hubX() { return this.x + (this.turned ? -1 : 1) * GREAT_WEB.seat[0] * GREAT_WEB.r; }
  get hubY() { return this.y + GREAT_WEB.seat[1] * GREAT_WEB.r; }
  get tossVy() { return GREAT_WEB.toss; }
  inside(x, y) { return Math.hypot(x - this.x, y - this.y) < GREAT_WEB.holds; }
  // His head or his chest in the threads.
  hits(r) { const x = r.x + r.w / 2; return !this.torn && (this.inside(x, r.y + r.h - 24) || this.inside(x, r.y + r.h * 0.62)); }
  update(dt, world) {
    this.t += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);
    const p = world.player;
    const held = this.prey && p.heldBy === this;
    if (this.prey && !held) { this.prey = null; if (this.spider === 'come') this.spider = 'back'; }   // something else took him out of it
    this.puzzled = !!held && !p.seen;
    if (held && p.seen) {
      if (this.spider === 'wait' || this.spider === 'back') { this.spider = 'come'; world.audio.skitter(); }
      if (this.spider === 'come') {
        this.comeT += dt;
        const k = clamp(this.comeT / GREAT_WEB.bite, 0, 1), e = k * k;      // slow at first: time to see it coming
        this.spX = this.hubX + (p.x - this.hubX) * e;
        this.spY = this.hubY + (p.y + p.h * 0.8 - this.hubY) * e;
        if (this.comeT >= GREAT_WEB.bite) this.bite(world);
      }
    } else if (this.spider === 'back' || this.spider === 'come') {
      const dx = this.hubX - this.spX, dy = this.hubY - this.spY, d = Math.hypot(dx, dy), step = 170 * dt;
      if (d <= step) { this.spX = this.hubX; this.spY = this.hubY; this.spider = this.torn ? 'sulk' : 'wait'; this.comeT = 0; }
      else { this.spX += dx / d * step; this.spY += dy / d * step; this.spider = 'back'; }
    } else if (this.spider === 'out') {
      this.spVy -= GRAVITY * 0.8 * dt; this.spY += this.spVy * dt; this.spX += (this.turned ? -1 : 1) * 80 * dt; this.spSpin += dt * 10;
      if (this.spY < world.cam.y - 120) this.spider = 'gone';
    }
  }
  // He hangs where he flew into it, drawn a little toward its middle.
  caught(world) {
    const p = world.player, G = GREAT_WEB, chest = p.h * 0.62;
    this.holdX = this.x + clamp(p.x - this.x, -0.45 * G.r, 0.45 * G.r);
    this.holdY = this.y + clamp(p.y + chest - this.y, -0.4 * G.r, 0.3 * G.r) - chest;
    this.prey = p; this.comeT = 0; this.shake = 1;
    world.onWebCatch(p, this);
  }
  tug(world) {
    if (this.torn) return;
    this.tugs++; this.shake = 1;
    world.onWebTug(world.player, this);
    if (this.tugs >= GREAT_WEB.tugs) this.tear(world, false);
  }
  tear(world, punched) {
    const p = world.player, held = p.heldBy === this;
    this.torn = true; this.tugs = GREAT_WEB.tugs; this.prey = null;
    if (punched && this.spider !== 'gone') { this.spider = 'out'; this.spVy = 300; }
    else if (this.spider === 'wait' || this.spider === 'come') this.spider = 'back';
    if (held) p.release(this.tossVy);
    world.onWebTear(p, this, punched);
  }
  bite(world) {
    const p = world.player;
    p.heldBy = null;
    p.hit(this);
    this.torn = true; this.tugs = GREAT_WEB.tugs; this.prey = null; this.spider = 'back';
    if (p.state === 'held') p.release(this.tossVy);           // he could not be hurt just now: let go all the same
    else if (p.alive) { p.vx = 0; p.vy = this.tossVy; }
    world.onWebBite(p, this);
  }
  // A few threads across him while he hangs in it (the player draws himself, then this).
  drawFront(g, cam, p) {
    const hx = cam.sx(p.x), hy = cam.sy(p.y + p.h * 0.96), j = Math.sin(this.t * 40) * 4 * this.shake;
    g.line(hx - 70, hy + 30 - j, hx + 34, hy + 62 + j, SILK_THREAD, 2);
    g.line(hx + 66, hy + 22 + j, hx - 30, hy + 84 - j, SILK_THREAD, 2);
    g.line(hx - 36, hy + 108 + j, hx + 40, hy + 96 - j, SILK_THREAD, 2);
  }
  draw(g, cam, art) {
    const G = GREAT_WEB, cx = cam.sx(this.x), cy = cam.sy(this.y), k = this.turned ? -1 : 1;
    // the threads to the trunks first: they are what holds it (two are left when it hangs in tatters)
    for (let i = 0; i < G.threads.length; i++) {
      const [fx, fy, side, up] = G.threads[i];
      if (this.torn && i % 2 === (this.turned ? 0 : 1)) continue;
      g.line(cx + fx * G.r, cy - fy * G.r, W / 2 + side * 296, cy - fy * G.r - up, SILK_THREAD, 2, 0.7);
    }
    g.blit(art.interior.greatWeb[this.torn ? 3 : this.tugs], cx, cy, { flip: this.turned, rot: this.shake > 0 ? Math.sin(this.t * 55) * 0.05 * this.shake : 0 });
    if (!this.torn) {
      // dew catching the light now and then
      for (const [ax, ay, ph] of [[52, -40, 0], [-60, 28, 2.1], [-18, -72, 4.2], [30, 66, 1.3]]) {
        const tw = Math.sin(this.t * 1.7 + this.phase + ph);
        if (tw > 0.86) g.rect(cx + k * ax - 4, cy + ay - 4, 8, 8, '#ffffff', (tw - 0.86) * 6, { glow: 0.5 });
      }
    }
    if (this.spider === 'gone') return;
    const S = art.creatures.spider, sx = cam.sx(this.spX), sy = cam.sy(this.spY);
    if (this.spider === 'out') { g.blit(S[0], sx, sy - 24, { rot: this.spSpin }); return; }
    const walking = this.spider === 'come' || this.spider === 'back';
    g.blit(S[walking ? Math.floor(this.t * 12) % 2 : Math.floor(this.t * 1.5 + this.phase) % 2], sx, sy - 24, this.spider === 'sulk' ? { sy: 0.85 } : undefined);
    if (this.spider === 'come') g.text('!', sx + k * 34, sy - 40, 22, '#ffe9a0', 'center', true);
    else if (this.puzzled) g.text('?', sx + k * 34, sy - 40, 22, PUZZLED, 'center', true);
  }
}
