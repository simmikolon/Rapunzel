import { W, H, SAFE, GRAVITY, PLAYER_H } from './config.js';
import { TILE_H, TOWER_W } from './art/tiles.js';
import { World } from './world.js';
import { audio } from './audio.js';
import { clamp, lerp, approach, easeOutBack, easeOutCubic, easeInOutCubic, TAU, RNG } from './util.js';
import { STAGES, towerHeight } from './stages.js';
import { toLayer, toWorld, rosesToTheTop, speech } from './story.js';
import { drawRibbon, drawPlankTag, paint, TAIL } from './sign.js';
import { drawWord, wordWidth } from './art/logo.js';
import { BALCONY, RAPUNZEL_H } from './art/finale.js';
import { FIGURES } from './player.js';
import { PAL as C } from './palette.js';

// A tower's finale (docs/plans/towers.md), told in the game's own world as
// the opening story is (story.js), and ending where that one ends.
// He has climbed the tower and lands on Rapunzel's balcony under the roof;
// she runs out to him. Then the witch comes: she puts him in a soap bubble
// and makes the tower grow, up out of the ground and out of the picture,
// Rapunzel on her balcony with it. On the lawn the bubble sets him down, a
// board says which tower is next, the braid comes down again and he
// answers as he did the first time: "On my way!"
// In a round (`live`) the top is the round's own world, taken over where he
// landed: he waits there, and the scene's own figure hops over the rail in
// his place. When the picture is shut the world is told that the tower has
// grown (World.nextTower), so the lawn it opens on is the next tower's, and
// its countdown follows. Shown by itself (?scene=finale), the top is a
// world of its own that nobody plays in (`show`: the tower outside with a
// roof on it, as in the story) and the lawn is the title's.
export const FINALE = {
  wall: 2826,            // shown by itself: the tower's wall up there (towerwall.js TowerPlan, by this seed: the story's)
  floorAt: 0.72,         // where that floor is in the picture, as a share of its height from the top
  fadeIn: 0.45,          // the picture comes up out of black
  // --- reached
  from: 520, over: 110,  // he comes up from this far under the floor (px; in a round: from the floor, where he landed) and clears it by this much: over the rail
  hop: 560,              // his hops for joy (px/s)
  out: [0.5, 1.0],       // Rapunzel comes out of her door, from .. to (s)
  hero: [1.45, 3.8],     // "My hero!"
  ribbon: [2.0, 4.7],    // the ribbon that says which tower he has climbed
  lanterns: 1.1,         // the sky's lanterns begin to rise
  // --- the witch
  witch: 5.0,            // her cackle; the light turns
  path: [[5.1, 640, 860], [6.0, -310, 650], [6.9, 150, 352]],      // her way round the roof and down before the wall, over Rapunzel: [s, px from the tower's middle, px above the balcony's floor]
  notSoFast: [7.0, 8.3], // "Not so fast!"
  zap: 8.5,              // her spell: he is in a bubble
  drift: [8.7, 10.0],    // it lifts him off the balcony, from .. to (s) ...
  hang: [-236, 200],     // ... to here (px from the tower's middle, his feet above the floor)
  growSay: [9.3, 10.5],  // "Grow, tower, grow!"
  grow: 9.9,             // the tower begins to rise,
  accel: 860,            // faster by this much every second (px/s^2)
  call: 10.6,            // "Rescue me!", from the balcony on its way up
  after: 10.9,           // the witch flies up after it
  sink: 11.1,            // his bubble begins to sink
  cut: 12.7,             // the picture closes ...
  black: 0.35,           // ... in so long, and opens on the lawn as quickly
  // --- the lawn again (seconds after it has opened)
  down: [0.0, 1.9],      // the bubble sets him down, from .. to
  pop: 150,              // it bursts with his feet this far above the lawn (px)
  board: [0.7, 5.0],     // the board that says which tower is next
  braid: [2.4, 3.5],     // the braid comes down again
  answer: 3.8,           // "On my way!"
  settle: 5.3,           // then the title (later: the next tower's countdown)
  skipFade: 0.25,
  veil: ['#2a0f4a', 0.26],      // the witch's light: a colour laid over the picture, and how strongly
  magic: ['#c9a0ff', '#ff9ad8', '#ffffff'],
};
const QUIET = new Proxy({}, { get: () => () => {} });      // the top's world makes no sound
const NOBODY = new Set();

export class Finale {
  // `tower`: the number of the tower he has climbed (1 the first); `live`: in a round, he has just landed on its
  // balcony in the game's world; `at`: shown by itself, how high the balcony is (m; the tower's own height by
  // default); `hint`: "tap to skip" is offered (from the second one on).
  constructor(game, { tower = 1, at = 0, hint = true, live = false } = {}) {
    this.game = game;
    this.real = game.world;
    this.live = live && !!this.real.bg.top;
    this.tower = Math.max(1, tower | 0);
    const route = this.real.route || STAGES;
    this.at = at > 0 ? at : towerHeight(route, this.tower - 1);
    this.next = towerHeight(route, this.tower);                 // how high the witch makes it
    this.t = 0;
    this.done = false;
    this.skipT = null;
    this.hint = hint && !!game.seenFinale;                      // "tap to skip" is offered to whoever has seen one before
    game.seenFinale = true;
    this.said = {};
    this.rng = new RNG(77);
    this.fig = FIGURES[game.who] || FIGURES.prince;
    // his way up onto the balcony: thrown from `from` px under its floor, over its rail, down behind it
    const F = FINALE;
    this.from = this.live ? 0 : F.from;
    this.x0 = this.live ? clamp(this.real.player.x, -BALCONY.w / 2 + 40, BALCONY.w / 2 - 40) : -BALCONY.stand + 40;
    this.v0 = Math.sqrt(2 * GRAVITY * (this.from + F.over));
    this.landT = this.v0 / GRAVITY + Math.sqrt(2 * F.over / GRAVITY);
    this.hopT = 2 * F.hop / GRAVITY + 0.1;                      // a hop for joy and the moment on the floor between two
    this.prince = { x: this.x0, u: -this.from, vy: this.v0, pose: 'jumpUp', behind: false, sq: 0, bubble: 0, gone: false };
    this.rap = { x: 0, dy: 0, pose: 'stand', seen: true };      // (she stands in her door and waits)
    this.witch = { x: 0, u: 0, left: true, seen: false };
    this.hearts = [];                                           // rising between them: { x, u, t, life, s }
    // (two of the big ones he stands on in the sky, out at the sides, and a dozen small ones)
    this.lanterns = Array.from({ length: 15 }, (_, i) => ({ big: i < 2, look: i % 2, x: i < 2 ? [-322, 326][i] : this.rng.range(-W / 2 + 30, W / 2 - 30), y: H + 60 + (i < 2 ? 100 + i * 420 : this.rng.range(0, 560)), vy: i < 2 ? 112 - i * 16 : this.rng.range(90, 170), ph: this.rng.range(0, TAU), s: this.rng.range(0.7, 1.2) }));
    this.sparks = [];                                           // the witch's magic: { x, y, vx, vy, t, life, c }
    this.rise = 0;
    this.lawn = false;                                          // the picture is the lawn's
    this.lawnT = 0;
    this.popped = false;
    this.build();
  }

  // The tower's top. In a round it is there: the round's world, with him on her balcony. He waits out of sight
  // (the scene's own figure takes his place), nobody else is about, and what hangs on the tower is taken down:
  // it would not go up with it. Shown by itself: the wall up to its roof, roses below it, branches where there
  // are trees.
  build() {
    const game = this.game, real = this.real;
    this.camTo = null;
    if (this.live) {
      const T = real.bg.top, pl = real.player;
      this.show = real;
      this.topLy = T.ly; this.floorLy = T.sill;
      T.on = (g, x, fy) => this.drawOn(g, x, fy);
      real.platforms = real.platforms.filter((p) => p.layer === 1);
      real.enemies.length = 0; real.fields.length = 0;
      pl.y = -1e6; pl.prevY = -1e6;
      this.camTo = toWorld(this.floorLy - H * (1 - FINALE.floorAt));      // the scene's own look at it: the camera comes to rest there
      return;
    }
    if (real.started || real.over) game.resetWorld();          // the lawn the scene ends on
    const show = this.show = new World({ art: game.art, input: game.input, round: { place: 'outside' } });
    show.audio = QUIET;
    show.forceWeather = 'clear';
    show.reset(4711, 'outside');
    show.bg.rollWall(FINALE.wall);
    show.bg.setWood(null);
    const topTile = Math.round((toLayer(this.at * 100) + STAGES.topBelow) / TILE_H);
    this.topLy = topTile * TILE_H;
    this.floorLy = this.topLy - STAGES.topBelow;
    const floorY = toWorld(this.floorLy);
    show.level.generateUpTo(floorY - 600);
    show.platforms = show.platforms.filter((p) => p.kind === 'ground' || ((p.kind === 'branchL' || p.kind === 'branchR') && p.y < floorY - 700));
    show.enemies.length = 0; show.pickups.length = 0; show.fields.length = 0;
    show.player.y = -1e6; show.player.prevY = -1e6;            // nobody is in it: he is the scene's own figure up here
    show.bg.top = { ly: this.topLy, sill: this.floorLy, balcony: true, on: (g, x, fy) => this.drawOn(g, x, fy) };
    rosesToTheTop(show.bg, topTile);
    show.cam.jumpTo(toWorld(this.floorLy - H * (1 - FINALE.floorAt)));
  }

  get total() { return FINALE.cut + FINALE.black + FINALE.settle; }
  // A tap skips to the lawn, where the braid is about to come down (not while the picture is closing anyway).
  skip() { if (this.skipT == null && this.t < FINALE.cut - 0.1) this.skipT = 0; }

  say(name, at, f) { if (!this.said[name] && this.t >= at) { this.said[name] = true; if (this.skipT == null) f(); } }

  update(dt) {
    if (this.done) return;
    const F = FINALE;
    if (this.skipT != null) {
      const before = this.skipT;
      this.skipT += dt;
      if (before < F.skipFade && this.skipT >= F.skipFade) { this.t = F.cut + F.black + F.down[1] - 0.05; this.toLawn(); }
      if (this.skipT >= 2 * F.skipFade) this.skipT = null;
    }
    this.t += dt;
    const t = this.t;
    if (!this.lawn && t >= F.cut + F.black) this.toLawn();
    if (this.lawn) this.updateLawn(dt); else this.updateTop(dt);
    if (t >= this.total) { this.real.braidCut = { ly: -Infinity, pieces: [] }; this.done = true; }
  }

  // --- the top ----------------------------------------------------------------
  updateTop(dt) {
    const F = FINALE, t = this.t, P = this.prince, R = this.rap, Wt = this.witch, show = this.show;
    // he: up over the rail, hops for joy, stands still when she comes, then the bubble has him
    if (t < this.landT) {
      P.u = -this.from + this.v0 * t - 0.5 * GRAVITY * t * t; P.vy = this.v0 - GRAVITY * t;
      P.x = lerp(this.x0, -BALCONY.stand, t / this.landT);
      P.behind = P.vy <= 0;
      P.pose = P.vy > 350 ? 'jumpUp' : P.vy < -250 ? 'falling' : 'standing';
    } else if (t < F.witch) {
      const k = (t - this.landT) % this.hopT, air = k - 0.1;
      P.behind = true; P.x = -BALCONY.stand;
      if (air < 0) { P.u = 0; P.pose = k < 0.05 ? 'bounceDown' : 'bounceUp'; P.sq = k < 0.05 ? 1 : 0.4; }
      else { P.u = F.hop * air - 0.5 * GRAVITY * air * air; P.sq = 0; const vy = F.hop - GRAVITY * air; P.pose = vy > 350 ? 'jumpUp' : 'standing'; }
    } else if (t < F.zap) { P.u = Math.max(0, P.u - 600 * dt); P.pose = 'standing'; P.sq = 0; }
    else {
      const k = clamp((t - F.drift[0]) / (F.drift[1] - F.drift[0]), 0, 1), e = easeInOutCubic(k);
      const down = t > F.sink ? 0.5 * 520 * (t - F.sink) * (t - F.sink) : 0;
      P.bubble = clamp((t - F.zap) / 0.3, 0, 1);
      P.x = lerp(-BALCONY.stand, F.hang[0], e) + Math.sin(t * 1.3) * 8;
      P.u = lerp(0, F.hang[1], e) + Math.sin(t * 2.1) * 6 - down;
      P.behind = P.u < BALCONY.rail + 8 && k < 0.5;
      P.pose = 'falling';
    }
    // Rapunzel: out of her door, cheering, frightened, calling down from the rail
    const o = clamp((t - F.out[0]) / (F.out[1] - F.out[0]), 0, 1);
    R.x = BALCONY.stand * easeOutCubic(o) - (t >= F.witch && t < F.grow ? Math.min(14, (t - F.witch) * 40) : 0);
    if (t < this.landT) { R.pose = 'stand'; R.dy = Math.abs(Math.sin(o * Math.PI * 2)) * 12; }
    else if (t < F.witch - 0.9) { R.pose = 'cheer'; R.dy = Math.abs(Math.sin((t - this.landT) / this.hopT * Math.PI)) * 22; }
    else if (t < F.witch) { R.pose = 'stand'; R.dy = 0; }
    else if (t < F.call - 0.15) { R.pose = 'fright'; R.dy = 0; R.x += Math.round(Math.sin(t * 38)) * 2; }
    else { R.pose = 'call'; R.dy = 0; }
    // hearts between them while they are glad
    if (t > this.landT + 0.1 && t < F.witch - 0.3) {
      this.heartT = (this.heartT || 0) - dt;
      if (this.heartT <= 0) { this.heartT = 0.2; this.hearts.push({ x: this.rng.range(-70, 70), u: 150 + this.rng.range(0, 60), t: 0, life: this.rng.range(1.1, 1.6), s: this.rng.range(0.7, 1.15), ph: this.rng.range(0, TAU) }); }
    }
    for (const h of this.hearts) { h.t += dt; h.u += (130 + 60 * h.s) * dt; }
    this.hearts = this.hearts.filter((h) => h.t < h.life);
    // the sky's lanterns
    if (t > F.lanterns) for (const l of this.lanterns) l.y -= l.vy * dt;
    // the witch: in round the roof, a halt beside it, and up after the tower
    Wt.seen = t >= F.path[0][0];
    if (Wt.seen) {
      const Q = F.path;
      let i = 0; while (i < Q.length - 2 && t > Q[i + 1][0]) i++;
      const k = clamp((t - Q[i][0]) / (Q[i + 1][0] - Q[i][0]), 0, 1), e = k * k * (3 - 2 * k);
      Wt.x = lerp(Q[i][1], Q[i + 1][1], e); Wt.u = lerp(Q[i][2], Q[i + 1][2], e) + Math.sin(k * Math.PI) * (i ? -40 : 60);
      Wt.left = t >= Q[Q.length - 1][0] ? true : Q[i + 1][1] < Q[i][1];
      if (t >= Q[Q.length - 1][0]) Wt.u += Math.sin(t * 3.1) * 9;
      if (t > F.after) { const a = t - F.after; Wt.u += 0.5 * 1500 * a * a; Wt.x -= 120 * a; }
    }
    // her spell: sparks from her hand to him, then round the tower while it grows
    if (t >= F.zap && t < F.zap + 0.3) for (let n = 0; n < 3; n++) { const k = this.rng.range(0, 1); this.spark(lerp(Wt.x - 50, P.x, k), lerp(Wt.u - 10, P.u + this.fig.h * 0.5, k), 90, 0.45); }
    if (t >= F.zap && t < F.sink + 1.2 && this.rng.range(0, 1) < dt * 14) this.spark(P.x + this.rng.range(-130, 130), P.u + this.fig.h * 0.5 + this.rng.range(-130, 130), 30, 0.6);
    if (t >= F.growSay[0] && t < F.after + 0.4 && this.rng.range(0, 1) < dt * 30) this.spark(Wt.x - 56, Wt.u + 6, 160, 0.5);
    this.rise = t > F.grow ? 0.5 * F.accel * (t - F.grow) * (t - F.grow) : 0;
    if (t > F.grow) for (let n = 0; n < 2; n++) if (this.rng.range(0, 1) < dt * 40) this.spark((this.rng.range(0, 1) < 0.5 ? -1 : 1) * (TOWER_W / 2 + this.rng.range(-10, 26)), this.rng.range(-H * 0.4, H * 0.7), 60, 0.7, 260);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
    // what is heard
    if (!this.live) this.say('up', 0, () => audio.whoosh());
    this.say('land', this.landT, () => { audio.bounce(2); audio.heart(); });
    this.say('glad', this.landT + 0.35, () => audio.milestone());
    this.say('cheer', F.ribbon[0], () => audio.start());
    this.say('witch', F.witch, () => { audio.witchWarn(); audio.witchSwoosh(); });
    this.say('zap', F.zap, () => { audio.thunderCrack(); audio.bubble(); });
    this.say('grow', F.grow, () => audio.thunder());
    this.say('grow2', F.grow + 1.2, () => { audio.thunder(); audio.witchWarn(); });
    // the top's world: time passes in it, and the tower is pushed up through it
    const cam = show.cam;
    if (this.camTo != null) cam.y = approach(cam.y, this.camTo, 5, dt);
    cam.rise = this.rise;
    const shake = t > F.grow ? Math.min(5, 2 + (t - F.grow) * 2) : t >= F.zap && t < F.zap + 0.25 ? 6 : 0;
    cam.ox = shake ? Math.round((Math.random() * 2 - 1) * shake) : 0; cam.oy = shake ? Math.round((Math.random() * 2 - 1) * shake) : 0;
    show.tick(dt, NOBODY);
  }
  spark(x, u, speed, life, up = 0) {
    if (this.sparks.length > 90) return;
    const a = this.rng.range(0, TAU), M = FINALE.magic;
    this.sparks.push({ x, y: u, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed + up, t: 0, life, c: M[this.sparks.length % M.length], s: this.rng.range(0, 1) < 0.3 ? 12 : 8 });
  }

  // --- the lawn -----------------------------------------------------------------
  // The picture is shut: from here on it is the game's own world, the lawn at the tower's foot. He comes down in
  // his bubble (held where the scene puts him until it bursts), then he is the world's again and hops as on the title.
  toLawn() {
    if (this.lawn) return;
    this.lawn = true;
    const real = this.real, pl = real.player;
    if (this.live) real.nextTower();      // the tower has grown: the lawn is the next one's
    this.lawnT = Math.max(0, this.t - FINALE.cut - FINALE.black);
    pl.frozen = true; pl.landedOn = null; pl.vx = 0; pl.vy = 0; pl.flip = 0; pl.facing = 1;
    pl.setState('held');
    this.placeBubble();
  }
  // Where his feet are on the way down (world px): from above the picture to where the bubble bursts.
  bubbleAt(k) { const from = this.real.cam.top + 140; return { x: -150 + Math.sin(k * 5) * 22 * (1 - k), y: lerp(from, FINALE.pop, easeOutCubic(k)) }; }
  placeBubble() {
    const D = FINALE.down, pl = this.real.player, q = this.bubbleAt(clamp((this.lawnT - D[0]) / (D[1] - D[0]), 0, 1));
    pl.x = q.x; pl.y = q.y; pl.prevY = q.y; pl.vy = 0;
  }
  updateLawn(dt) {
    const F = FINALE, real = this.real, pl = real.player;
    this.lawnT += dt;
    const t = this.lawnT;
    if (!this.popped) {
      real.tick(dt, NOBODY);
      pl.idleT += dt;
      this.placeBubble();
      if (t >= F.down[1]) {
        // the bubble bursts: he is the world's again and drops onto the lawn
        this.popped = true;
        pl.frozen = false; pl.setState('falling');
        if (this.skipT == null) audio.bubblePop();
        real.particles.sparkles(pl.x, pl.y + pl.h * 0.5, 14, FINALE.magic[0]);
      }
    } else this.game.stepWorld(dt);
    // the braid comes down again, from above the picture to the lawn
    const B = F.braid, camF = toLayer(real.cam.y);
    if (t < B[0]) real.braidCut = { ly: 1e7, pieces: [], loose: true };
    else if (t < B[1]) { const k = (t - B[0]) / (B[1] - B[0]); real.braidCut = { ly: lerp(camF + H + 80, toLayer(-300), k * k * (3 - 2 * k)), pieces: [], loose: true }; }
    else real.braidCut = { ly: -Infinity, pieces: [] };
    this.say('lawn', F.cut + F.black + 0.05, () => audio.thunder());
    this.say('throw', F.cut + F.black + B[0], () => audio.whoosh());
    this.say('braid', F.cut + F.black + B[1] - 0.12, () => audio.poof(true));
    this.say('answer', F.cut + F.black + F.answer, () => audio.chime(2));
  }

  // --- drawing ------------------------------------------------------------------
  // He, as the scene's own figure at the top: his feet `u` px above the balcony's floor at screen height `fy`.
  drawPrince(g, x, fy) {
    const P = this.prince, A = this.game.art[this.fig.art], s = A.right[P.pose] || A.right.standing;
    const px = x + P.x, py = fy - P.u;
    g.blit(s, px, py, P.sq ? { sx: 1 + 0.12 * P.sq, sy: 1 - 0.14 * P.sq } : undefined);
    if (P.bubble > 0) {
      // the witch's bubble: the treasury's, at his size, in her colour
      const V = this.game.art.vault, by = py - this.fig.h * 0.5, sc = this.fig.h / PLAYER_H * easeOutBack(P.bubble), wob = Math.sin(this.t * 5) * 0.03;
      g.halo(px, by, 190 * sc, FINALE.magic[0], 0.28, { glow: 0.4 });
      g.blit(V.bubbleFill, px, by, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.2, tint: FINALE.magic[0] });
      g.blit(V.bubble, px, by, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.95, tint: '#e6d2ff', glow: 0.2 });
    }
  }
  // Who stands on the balcony, between its slab and its rail (background.js drawTowerTop calls this).
  drawOn(g, x, fy) {
    const R = this.rap, A = this.game.art.finale;
    if (R.seen) g.blit(A.rapunzel[R.pose], x + R.x, fy - R.dy);
    if (this.prince.behind) this.drawPrince(g, x, fy);
  }

  draw(g) {
    const F = FINALE, t = this.t;
    if (this.lawn) this.drawLawn(g); else this.drawTop(g);
    // out of black at the start (shown by itself), through black to the lawn, and through black when the rest is skipped
    let black = this.lawn ? 1 - clamp(this.lawnT / F.black, 0, 1) : Math.max(this.live ? 0 : 1 - clamp(t / F.fadeIn, 0, 1), clamp((t - F.cut) / F.black, 0, 1));
    if (this.skipT != null) black = Math.max(black, this.skipT < F.skipFade ? this.skipT / F.skipFade : 1 - clamp((this.skipT - F.skipFade) / F.skipFade, 0, 1));
    if (black > 0) { g.layer('hud'); g.rect(0, 0, W, H, '#0b0a12', black); }
  }

  drawTop(g) {
    const F = FINALE, t = this.t, show = this.show, cam = show.cam, art = this.game.art;
    show.draw(g);
    const cx = W / 2 + cam.ox, fy0 = H - (this.floorLy - toLayer(cam.y)) + cam.oy, fy = fy0 - this.rise;      // the balcony's floor in the picture, before the tower rose and now
    g.layer('world');
    // the sky's lanterns, rising round the tower
    for (const l of this.lanterns) {
      if (l.y < -200 || l.y > H + 80) continue;
      const lx = W / 2 + l.x + Math.sin(t * 0.6 + l.ph) * 16;
      if (l.big) { g.halo(lx, l.y + 90, 150, '#ffbe50', 0.3, { glow: 0.8 }); g.blit(art.lanterns.big[l.look], lx, l.y, { glow: 0.5 }); continue; }
      g.halo(lx, l.y, 30 * l.s, '#ffbe50', 0.4, { glow: 1 });
      g.blit(art.lanterns.far, lx, l.y, { sx: l.s, sy: l.s, glow: 0.8 });
    }
    // he, on his way up or in his bubble (on the balcony he is drawn with her, behind its rail); what he does not rise with
    if (!this.prince.behind) this.drawPrince(g, cx, fy0);
    // hearts
    for (const h of this.hearts) {
      const k = h.t / h.life, s = h.s * (k < 0.15 ? k / 0.15 : 1);
      g.blit(art.creatures.heart, cx + h.x + Math.sin(h.t * 4 + h.ph) * 10, fy - h.u, { sx: s, sy: s, alpha: clamp((1 - k) * 3, 0, 1), glow: 0.5 });
    }
    // the witch on her broom
    const Wt = this.witch;
    if (Wt.seen) {
      const wy = fy0 - Wt.u;
      if (wy > -200) g.blit((Wt.left ? art.creatures.witchL : art.creatures.witchR)[Math.floor(t * 7) % 2], cx + Wt.x, wy);
    }
    // her magic
    for (const s of this.sparks) { const k = 1 - s.t / s.life, z = Math.max(4, Math.round(s.s * k / 4) * 4); g.rect(Math.round(cx + s.x - z / 2), Math.round(fy0 - s.y - z / 2), z, z, s.c, Math.min(1, k * 2), { glow: 1 }); }
    g.layer('hud');
    // her light over the picture, and the flash of her spell
    const veil = clamp((t - F.witch) / 0.6, 0, 1);
    if (veil > 0) g.rect(0, 0, W, H, F.veil[0], F.veil[1] * veil);
    if (t >= F.zap && t < F.zap + 0.3) g.rect(0, 0, W, H, '#ffffff', 0.7 * (1 - (t - F.zap) / 0.3));
    // the ribbon: which tower he has climbed
    const Rb = F.ribbon;
    if (t > Rb[0] && t < Rb[1] + 0.3) {
      const set = art.logo.gold2, word = `TOWER ${this.tower}`, w = Math.ceil((wordWidth(set, word) + 2 * TAIL + 72) / 8) * 8, h = 80;
      const k = clamp((t - Rb[0]) / 0.35, 0, 1), out = clamp((t - Rb[1]) / 0.3, 0, 1);
      const y = Math.round((SAFE.top + 48 - 300 * (1 - easeOutBack(k, 1.1)) - 300 * out * out) / 4) * 4, x = Math.round((W - w) / 8) * 4;
      drawRibbon(g, x, y, w, h, { t });
      drawWord(g, set, word, W / 2, y + h / 2 + set.body / 2 - 2, { glow: 0.3 });
      g.text('climbed!', W / 2, y + h + 34, 24, C.gold, 'center', true, { alpha: clamp((t - Rb[0] - 0.3) / 0.2, 0, 1) * (1 - out) });
    }
    // what is said
    const say = (text, T, x, y, tx, ty) => { if (t > T[0] && t < T[1]) { const w = 26 * text.length + 44; speech(g, text, clamp(x, w / 2 + 12, W - w / 2 - 12), y, tx, ty, clamp((t - T[0]) / 0.22, 0, 1), clamp((T[1] - t) / 0.2, 0, 1)); } };
    const rx = cx + this.rap.x, head = fy - RAPUNZEL_H;
    say('My hero!', F.hero, rx + 150, head - 96, rx + 30, head - 6);
    say('Not so fast!', F.notSoFast, cx + Wt.x + 40, fy0 - Wt.u - 150, cx + Wt.x - 10, fy0 - Wt.u - 60);
    say('Grow, tower, grow!', F.growSay, cx + Wt.x - 60, fy0 - Wt.u - 150, cx + Wt.x - 10, fy0 - Wt.u - 60);
    if (head > -260) say('Rescue me!', [F.call, F.cut], rx + 130, Math.max(70, head - 96), rx + 30, head - 6);
    if (this.hint && t > 1.6 && t < F.cut - 0.4 && this.skipT == null) g.text('tap to skip', W / 2, H - 44 - SAFE.bottom, 14, '#ffffff', 'center', true, { alpha: 0.75 });
  }

  drawLawn(g) {
    const F = FINALE, t = this.lawnT, real = this.real, art = this.game.art, pl = real.player, cam = real.cam;
    real.draw(g);
    if (!this.popped) {
      g.layer('world');
      const V = art.vault, bx = cam.sx(pl.x), by = cam.sy(pl.y + pl.h * 0.5), sc = pl.h / PLAYER_H, wob = Math.sin(this.t * 5) * 0.03;
      g.halo(bx, by, 190 * sc, F.magic[0], 0.28, { glow: 0.4 });
      g.blit(V.bubbleFill, bx, by, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.2, tint: F.magic[0] });
      g.blit(V.bubble, bx, by, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.95, tint: '#e6d2ff', glow: 0.2 });
    }
    g.layer('hud');
    // the board: which tower is next, and how high the witch has made it
    const B = F.board;
    if (t > B[0] && t < B[1] + 0.3) {
      const k = clamp((t - B[0]) / 0.4, 0, 1), out = clamp((t - B[1]) / 0.3, 0, 1), w = 432, h = 148;
      const y = Math.round((SAFE.top + 150 - 420 * (1 - easeOutBack(k, 1.0)) - 420 * out * out) / 4) * 4, x = (W - w) / 2;
      for (const rx of [x + 60, x + w - 68]) { g.rect(rx, 0, 8, y + 8, C.ropeDark); g.rect(rx, 0, 4, y + 8, C.rope); }
      drawPlankTag(g, x, y, w, h, { on: true });
      paint(g, `TOWER ${this.tower + 1}`, W / 2, y + 62, 40);
      paint(g, `now ${this.next} m high`, W / 2, y + 112, 18);
    }
    const ans = t - F.answer;
    if (ans > 0 && t < F.settle) {
      const px = cam.sx(pl.x), py = cam.sy(pl.y + pl.h);
      speech(g, 'On my way!', clamp(px + 150, 150, W - 150), py - 96, px + 30, py - 10, clamp(ans / 0.22, 0, 1), clamp((F.settle - t) / 0.2, 0, 1));
    }
  }
}
