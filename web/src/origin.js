import { W, H, SAFE, GRAVITY, CAMERA_START_Y, PLAYER_H, LORD_H } from './config.js';
import { TILE_H, TOWER_W } from './art/tiles.js';
import { World } from './world.js';
import { audio } from './audio.js';
import { clamp, lerp, easeOutBack, easeOutCubic, easeInOutCubic, TAU, RNG } from './util.js';
import { toLayer, speech } from './story.js';
import { drawPlankTag, paint } from './sign.js';
import { PAL as C } from './palette.js';

// How it began: the story behind the game, told in the game's own world as
// the opening story and a tower's finale are (story.js, finale.js). It is a
// true one. A lawn in the forest, and no tower on it yet. Emma, who is
// five, runs to her dad with a drawing: Rapunzel in her tower and the
// prince who comes to save her. "You're the prince!" They make a game of
// it: the drawing goes into the lawn and the tower's top comes up out of
// it, its roof and its window with nobody at it, and no further. Life gets
// busy; ten years go by over the little tower, a winter among them. Then
// they come back, and her brother Mats with them, who wants to play too,
// and so does mum, who comes over the lawn to them. And each is who the
// game has them be: dad the prince on his hobby horse, Mats Lord
// Springalot, mum the good fairy Lady Sparkalot, and Emma Rapunzel, at the
// tower's window. The fairy raises her wand, the tower shoots up out of
// the lawn to its height and takes Rapunzel with it, the braid comes down,
// and the game begins. Whom it is for is written over the last picture.
// The lawn is a world of its own that nobody plays in (`show`); the family
// are the scene's own figures (art/origin.js). ?scene=origin shows it.
export const ORIGIN = {
  topTile: 22,           // the tower that comes up: its wall ends at the upper edge of this tile,
  sillBelow: 432,        // Rapunzel's sill this far below it (layer px, as in the opening story),
  roof: 360,             // and its roof is this high over it (all of it is under the lawn at first)
  peek: 72,              // the little tower: her sill this far above the lawn
  fadeIn: 0.6,
  // --- the drawing
  dadX: -100, emmaX: 62,
  ago: [0.5, 3.8],       // the board: "Over ten years ago ..."
  emmaIn: [1.0, 3.0],    // she runs in from the right
  look: [3.2, 4.9],      // "Daddy, look!"
  paper: 4.5,            // the drawing rises from her hand and is seen big
  prince: [5.7, 8.0],    // "You're the prince!"
  heart: 6.8,            // what that does to him
  game: [8.4, 10.6],     // "Let's make it a game!"
  plant: 10.8,           // the drawing goes into the lawn,
  // --- the little tower
  proto: [11.4, 13.4],   // and the tower's top comes up out of it
  build: [11.6, 14.8],   // the board: "We began to build it ..."
  busy: [15.2, 18.6],    // "... but life got busy."
  leave: [15.6, 18.2],   // they go, he to the left and she to the right
  // --- ten years
  years: [19.0, 23.2],   // the board counts them,
  snow: [18.4, 21.2],    // a winter comes and goes
  forgot: [23.6, 26.4],  // "We never forgot it."
  // --- now
  back: [23.8, 25.6],    // they come back, and Mats with them
  mats: [26.0, 27.8],    // "Can I play too?"
  mumX: -292,            // mum: she comes over the lawn from the left, behind dad,
  mumIn: [26.7, 28.2],
  mum: [28.3, 30.2],     // "I want to play too!"
  finish: [30.5, 32.3],  // "Let's finish it!"
  poof: 32.5,            // dad is the prince, Mats is Lord Springalot, mum is the good fairy Lady Sparkalot,
  window: 33.0,          // and Emma, gone from the lawn, is Rapunzel at the tower's window
  fairyUp: 34,           // (how high the fairy hovers over the lawn, px)
  grow: [33.9, 36.7],    // the fairy raises her wand, and the tower shoots up
  braid: [37.1, 38.2],   // the braid comes down
  call: [37.6, 39.3],    // "Rescue me!"
  answer: [38.9, 40.6],  // "On my way!"
  card: 40.4,            // whom it is for, over the picture,
  cardT: 4.2,            // for so long;
  black: 0.5,            // then the picture closes, and the title follows
  hop: 420,              // a hop for joy (px/s)
  skipFade: 0.25,
};
const QUIET = new Proxy({}, { get: () => () => {} });      // the scene's world makes no sound of its own
const NOBODY = new Set();
const FLIP = { flip: true }, GLOW = { glow: 0.3 };
const GOLD = ['#ffe9a0', '#ffffff', '#ffd43a'];
const WALK = ['walkA', 'stand', 'walkB', 'stand'];

export class Origin {
  constructor(game) {
    this.game = game;
    this.t = 0;
    this.done = false;
    this.skipT = null;
    this.said = {};
    this.first = !game.seenOrigin;                       // told for the first time on this device: the picture stays free of "tap to skip" (a tap skips it all the same)
    this.rng = new RNG(2014);
    this.topLy = ORIGIN.topTile * TILE_H;
    this.sillLy = this.topLy - ORIGIN.sillBelow;
    this.sunk = this.topLy + ORIGIN.roof;                // how far the tower is let down for nothing of it to show,
    this.little = this.sillLy - ORIGIN.peek;             // and for its top to stand on the lawn
    this.hearts = [];
    this.hopT = 2 * ORIGIN.hop / GRAVITY + 0.12;
    this.total = ORIGIN.card + ORIGIN.cardT + ORIGIN.black;
    this.build();
  }

  // The lawn, with nobody and nothing on it: the trees, the grass, and the tower let down under it.
  build() {
    const game = this.game;
    const show = this.show = new World({ art: game.art, input: game.input, round: { place: 'outside' } });
    show.audio = QUIET;
    show.forceWeather = 'clear';
    show.season = 'summer';
    show.plain = true;
    show.reset(2014, 'outside');
    show.bg.setWood(null);
    show.platforms = show.platforms.filter((p) => p.kind === 'ground');
    show.enemies.length = 0; show.pickups.length = 0; show.fields.length = 0;
    show.player.y = -1e6; show.player.prevY = -1e6;
    this.look = { dy: 0 };
    show.bg.top = { ly: this.topLy, sill: this.sillLy, look: this.look, nobody: true };      // (nobody at its window until Emma is Rapunzel)
    show.braidCut = { ly: 1e7, pieces: [], loose: true, top: this.sillLy };
    show.cam.jumpTo(CAMERA_START_Y);
    show.cam.rise = -this.sunk;
  }

  // A tap skips to the end.
  skip() { if (this.skipT == null && this.t < this.total - ORIGIN.black - 0.1) this.skipT = 0; }
  say(name, at, f) { if (!this.said[name] && this.t >= at) { this.said[name] = true; if (this.skipT == null) f(); } }

  // How far the tower is let down into the lawn at time t (layer px).
  down(t) {
    const O = ORIGIN;
    if (t < O.proto[0]) return this.sunk;
    if (t < O.proto[1]) return lerp(this.sunk, this.little, easeOutCubic((t - O.proto[0]) / (O.proto[1] - O.proto[0])));
    if (t < O.grow[0]) return this.little;
    return lerp(this.little, 0, easeInOutCubic(clamp((t - O.grow[0]) / (O.grow[1] - O.grow[0]), 0, 1)));
  }
  // A hop for joy begun at t0: how high he is now, and whether he is on the lawn between two.
  hopAt(t, t0) {
    const k = (t - t0) % this.hopT, air = k - 0.12;
    return air < 0 ? { u: 0, down: k < 0.06 } : { u: ORIGIN.hop * air - 0.5 * GRAVITY * air * air, down: false, vy: ORIGIN.hop - GRAVITY * air };
  }
  // A walk from a to b in the span T: where, and which step.
  walk(t, T, a, b) { const k = clamp((t - T[0]) / (T[1] - T[0]), 0, 1); return { x: lerp(a, b, k), going: k > 0 && k < 1, step: Math.floor(t * 8) % 4 }; }

  // --- who is where, and how ----------------------------------------------------------
  // Dad: he stands on the lawn, is told who he is, goes, comes back, and is the prince.
  dad(t) {
    const O = ORIGIN, f = { x: O.dadX, u: 0, pose: 'stand', flip: false, form: 'dad' };
    if (t >= O.poof) { f.form = 'prince'; f.x = -176; return f; }
    if (t >= O.back[0]) {
      const w = this.walk(t, [O.back[0], O.back[1] - 0.2], -470, -176);
      f.x = w.x; f.pose = w.going ? WALK[w.step] : t >= O.finish[0] ? 'cheer' : 'stand';
      if (t >= O.finish[0] && t < O.poof) f.u = this.hopAt(t, O.finish[0]).u * 0.5;
      f.flip = t >= O.mumIn[0] + 0.5 && t < O.mum[1] + 0.1;      // he turns to mum as she comes
      return f;
    }
    if (t >= O.leave[0]) { const w = this.walk(t, [O.leave[0], O.leave[1] - 0.2], O.dadX, -470); f.x = w.x; f.flip = true; f.pose = w.going ? WALK[w.step] : 'stand'; return f; }
    if (t >= O.proto[0]) { f.pose = t < O.proto[1] ? 'awe' : t < O.build[1] ? 'cheer' : 'stand'; if (f.pose === 'cheer') f.u = this.hopAt(t, O.proto[1]).u * 0.5; return f; }
    if (t >= O.game[0]) { f.pose = 'cheer'; f.u = this.hopAt(t, O.game[0]).u * 0.5; return f; }
    if (t >= O.heart) { f.pose = 'touched'; return f; }
    if (t >= O.prince[0] + 0.2) f.pose = 'awe';
    return f;
  }
  // Emma at five: she runs in with her drawing, shows it, cheers, and runs off.
  emma(t) {
    const O = ORIGIN, f = { x: O.emmaX, u: 0, pose: 'show', flip: true, seen: t < O.leave[1] + 0.4 };
    if (t < O.emmaIn[1]) {
      const k = clamp((t - O.emmaIn[0]) / (O.emmaIn[1] - O.emmaIn[0]), 0, 1);
      f.x = lerp(500, O.emmaX, easeOutCubic(k)); f.pose = Math.floor(t * 10) % 2 ? 'runA' : 'runB'; f.u = Math.abs(Math.sin(t * 10 * Math.PI / 2)) * 14;
      return f;
    }
    if (t >= O.leave[0] + 0.3) { const k = clamp((t - O.leave[0] - 0.3) / (O.leave[1] - O.leave[0] - 0.3), 0, 1); f.x = lerp(O.emmaX, 500, k * k); f.flip = false; f.pose = Math.floor(t * 10) % 2 ? 'runA' : 'runB'; f.u = Math.abs(Math.sin(t * 10 * Math.PI / 2)) * 12; return f; }
    if (t >= O.game[0]) { f.pose = t < O.build[1] ? 'cheer' : 'stand'; if (f.pose === 'cheer') f.u = this.hopAt(t + 0.2, O.game[0]).u * 0.6; return f; }
    if (t >= O.plant) f.pose = 'stand';
    return f;
  }
  // Ten years on: Emma walks in from the right, and Mats runs ahead of her.
  teen(t) {
    const O = ORIGIN, w = this.walk(t, [O.back[0] + 0.3, O.back[1]], 500, 222);
    const f = { x: w.x, u: 0, pose: w.going ? WALK[w.step] : 'stand', flip: true, seen: t >= O.back[0] && t < O.poof };      // (from then on she is Rapunzel, at the window)
    if (t >= O.finish[0]) { f.pose = 'cheer'; f.u = this.hopAt(t + 0.1, O.finish[0]).u * 0.6; }
    return f;
  }
  mats(t) {
    const O = ORIGIN, k = clamp((t - O.back[0]) / (O.back[1] - O.back[0] - 0.4), 0, 1);
    const f = { x: lerp(500, 96, easeOutCubic(k)), u: 0, pose: 'stand', flip: true, seen: t >= O.back[0], form: t >= O.poof ? 'lord' : 'mats' };
    if (k < 1) { f.pose = Math.floor(t * 10) % 2 ? 'walkA' : 'walkB'; f.u = Math.abs(Math.sin(t * 10 * Math.PI / 2)) * 10; }
    else if (t >= O.mats[0] && t < O.mats[1]) { f.pose = 'cheer'; f.u = this.hopAt(t, O.mats[0]).u * 0.5; }
    else if (t >= O.finish[0] && t < O.poof) { f.pose = 'cheer'; f.u = this.hopAt(t + 0.15, O.finish[0]).u * 0.5; }
    if (t >= O.poof) f.x = 120;
    return f;
  }
  // Mum: she comes over the lawn from the left and wants to play too; and then she is the good fairy, Lady
  // Sparkalot, who hovers on her wings and raises her wand for the tower to grow.
  mum(t) {
    const O = ORIGIN, w = this.walk(t, O.mumIn, -480, O.mumX);
    const f = { x: w.x, u: 0, pose: w.going ? WALK[w.step] : 'stand', flip: false, seen: t >= O.mumIn[0], form: 'mum' };
    if (t >= O.poof) {
      const beat = Math.floor(t * 9) % 2 ? 'A' : 'B', casts = t >= O.grow[0] - 0.5 && t < O.grow[1] + 0.2;
      f.form = 'fairy'; f.pose = (casts ? 'cast' : 'fly') + beat;
      f.u = Math.round(O.fairyUp * easeOutBack(clamp((t - O.poof) / 0.5, 0, 1)) + Math.sin(t * 3.1) * 6);
    }
    else if (t >= O.finish[0]) { f.pose = 'cheer'; f.u = this.hopAt(t + 0.3, O.finish[0]).u * 0.5; }
    else if (t >= O.mum[0] && t < O.mum[1]) { f.pose = 'wave'; f.u = this.hopAt(t, O.mum[0]).u * 0.35; }
    return f;
  }
  // Where the fairy's wand ends, raised (the lawn's px): sparks fall from it.
  wand(t) { const f = this.mum(t); return { x: f.x + 46, u: f.u + 154 }; }
  // The drawing: in her hand, then big over the two of them, then into the lawn. null: it is not there.
  drawing(t) {
    const O = ORIGIN, E = this.emma(t), hand = { x: E.x - 30, u: E.u + 50 }, big = { x: -12, u: 486 };
    if (t < O.paper) return { small: true, ...hand };
    if (t < O.plant) { const k = easeOutBack(clamp((t - O.paper) / 0.5, 0, 1), 1.2); return { x: lerp(hand.x, big.x, k), u: lerp(hand.u, big.u, k) + Math.round(Math.sin(t * 1.7) * 1.5) * 4, s: lerp(0.25, 1, k), rot: 0 }; }      // (upright, and bobbing by whole art pixels: turned a little, its pencil lines crawl)
    const k = clamp((t - O.plant) / 0.55, 0, 1);
    return k < 1 ? { x: lerp(big.x, 0, k), u: lerp(big.u, 0, k * k), s: lerp(1, 0.15, k), rot: -k * TAU } : null;
  }

  update(dt) {
    if (this.done) return;
    const O = ORIGIN, show = this.show, cam = show.cam;
    if (this.skipT != null) {
      const before = this.skipT;
      this.skipT += dt;
      if (before < O.skipFade && this.skipT >= O.skipFade) this.t = this.total;
    }
    this.t += dt;
    const t = this.t;
    if (t >= this.total) { this.done = true; return; }
    // the tower: under the lawn, its top on it, and all of it; the lawn shakes while it comes
    const down = this.down(t), speed = Math.abs(down - this.down(t - 0.02)) / 0.02;
    cam.rise = -down;
    const shake = speed > 20 ? clamp(2 + speed / 500, 2, 8) : this.jolt > 0 ? this.jolt : 0;
    if (this.jolt > 0) this.jolt -= dt * 24;
    cam.ox = shake ? Math.round((Math.random() * 2 - 1) * shake) : 0; cam.oy = shake ? Math.round((Math.random() * 2 - 1) * shake) : 0;
    if (speed > 20 && this.rng.range(0, 1) < dt * 26) show.particles.landingDust(this.rng.range(-TOWER_W / 2, TOWER_W / 2), 0, this.rng.range(0.8, 1.8));
    if (speed > 1200 && this.skipT == null) audio.rush((speed - 1200) / 4000);
    // the weather of ten years: a winter among them
    show.forceWeather = t >= O.snow[0] && t < O.snow[1] ? 'snow' : 'clear';
    // the braid: not there, on its way down, down
    const B = O.braid;
    if (t < B[0]) show.braidCut = { ly: 1e7, pieces: [], loose: true, top: this.sillLy };
    else if (t < B[1]) { const k = (t - B[0]) / (B[1] - B[0]); show.braidCut = { ly: lerp(toLayer(cam.y) + H + 80, toLayer(-300), k * k * (3 - 2 * k)), pieces: [], loose: true, top: this.sillLy }; }
    else show.braidCut = { ly: -Infinity, pieces: [], top: this.sillLy };
    // Rapunzel's window: nobody at it until Emma is her; then she bobs up over its sill
    show.bg.top.nobody = t < O.window;
    this.look.dy = 16 * (1 - easeOutBack(clamp((t - O.window) / 0.4, 0, 1)));
    // sparks from the fairy's wand while the tower comes
    if (t >= O.grow[0] - 0.4 && t < O.grow[1] && this.skipT == null) {
      this.sparkT = (this.sparkT || 0) - dt;
      if (this.sparkT <= 0) { this.sparkT = 0.09; const q = this.wand(t); show.particles.sparkles(q.x, q.u, 2, GOLD[Math.floor(this.rng.range(0, 3))]); }
    }
    // hearts over dad, once he knows who he is
    if (t >= O.heart && t < O.game[0]) {
      this.heartT = (this.heartT || 0) - dt;
      if (this.heartT <= 0) { this.heartT = 0.32; this.hearts.push({ x: O.dadX + this.rng.range(-26, 30), u: 170, t: 0, life: this.rng.range(1.0, 1.5), s: this.rng.range(0.7, 1.1), ph: this.rng.range(0, TAU) }); }
    }
    for (const h of this.hearts) { h.t += dt; h.u += (110 + 50 * h.s) * dt; }
    this.hearts = this.hearts.filter((h) => h.t < h.life);
    // what is heard
    const P = show.particles;
    for (let n = 0, at = O.emmaIn[0] + 0.1; at < O.emmaIn[1]; n++, at += 0.2) this.say('step' + n, at, () => audio.hop());
    this.say('ago', O.ago[0], () => audio.sign());
    this.say('look', O.look[0], () => audio.voice('emma', 'Daddy, look!'));
    this.say('paper', O.paper, () => audio.paper());
    this.say('prince', O.prince[0], () => audio.voice('emma', "You're the prince!"));
    this.say('heart', O.heart, () => audio.heart());
    this.say('game', O.game[0], () => { audio.voice('prince', "Let's make it a game!"); audio.milestone(); });
    this.say('plant', O.plant + 0.5, () => { audio.spell(); P.sparkles(0, 20, 18, GOLD[0]); P.landingDust(0, 0, 2); });
    this.say('proto', O.proto[0], () => audio.towerGrow(O.proto[1] - O.proto[0]));
    this.say('protoUp', O.proto[1], () => { audio.towerStop(); this.jolt = 6; });
    this.say('build', O.build[0], () => audio.sign());
    this.say('busy', O.busy[0], () => audio.sign());
    const Y = O.years, each = (Y[1] - Y[0]) / 10;
    for (let n = 1; n <= 10; n++) this.say('year' + n, Y[0] + (n - 1) * each, () => audio.tick());
    this.say('forgot', O.forgot[0], () => audio.sign());
    this.say('mats', O.mats[0], () => audio.voice('lord', 'Can I play too?'));
    for (let n = 0, at = O.mumIn[0] + 0.15; at < O.mumIn[1]; n++, at += 0.25) this.say('mumStep' + n, at, () => audio.hop());
    this.say('mum', O.mum[0], () => audio.voice('mum', 'I want to play too!'));
    this.say('finish', O.finish[0], () => audio.voice('prince', "Let's finish it!"));
    this.say('poof', O.poof, () => {
      audio.poof(); audio.spell();
      for (const [x, h] of [[-176, PLAYER_H], [120, LORD_H], [O.mumX, 150], [222, 140]]) { P.cloudPuff(x, h * 0.4, 150, 14); P.sparkles(x, h * 0.5, 16, GOLD[0]); }      // dad, Mats, mum, and Emma, who is gone from the lawn
    });
    this.say('window', O.window, () => { audio.chime(1); P.cloudPuff(-10, O.peek + 56, 90, 8); P.sparkles(-10, O.peek + 70, 14, GOLD[0]); });      // and is Rapunzel, at the window
    this.say('wand', O.grow[0] - 0.45, () => audio.spell());
    this.say('neigh', O.poof + 0.35, () => audio.neigh(1, 0));
    this.say('grow', O.grow[0], () => audio.towerGrow(O.grow[1] - O.grow[0]));
    this.say('stands', O.grow[1] - 0.05, () => { audio.towerStop(); this.jolt = 8; });
    this.say('throw', B[0], () => audio.whoosh());
    this.say('braid', B[1] - 0.12, () => audio.poof(true));
    this.say('call', O.call[0], () => audio.voice('rapunzel', 'Rescue me!'));
    this.say('answer', O.answer[0], () => { audio.chime(2); audio.voice('prince', 'On my way!'); });
    this.say('card', O.card + 0.3, () => audio.flourish());
    show.tick(dt, NOBODY);
  }

  // --- drawing --------------------------------------------------------------------------
  // The prince, or his son, hopping for joy on the lawn: the game's own sprites.
  drawRider(g, set, x, t, t0, flip) {
    const cam = this.show.cam, q = this.hopAt(t, t0);
    const pose = q.u > 0 ? (q.vy > 200 ? 'jumpUp' : 'standing') : q.down ? 'bounceDown' : 'bounceUp';
    g.blit(set.right[pose] || set.right.standing, cam.sx(x), cam.sy(q.u), flip ? FLIP : undefined);
  }
  // The board that tells it, let down on its ropes: one line, for the span T.
  board(g, text, T, size = 20) {
    const t = this.t;
    if (t <= T[0] || t >= T[1] + 0.3) return;
    const k = clamp((t - T[0]) / 0.4, 0, 1), out = clamp((t - T[1]) / 0.3, 0, 1), w = 656, h = 96;
    const y = Math.round((SAFE.top + 96 - 320 * (1 - easeOutBack(k, 1.0)) - 320 * out * out) / 4) * 4, x = (W - w) / 2;
    for (const rx of [x + 72, x + w - 80]) { g.rect(rx, 0, 8, y + 8, C.ropeDark); g.rect(rx, 0, 4, y + 8, C.rope); }
    drawPlankTag(g, x, y, w, h, { on: true });
    paint(g, text, W / 2, y + h / 2 + size / 2 - 2, size);
  }

  draw(g) {
    const O = ORIGIN, t = this.t, show = this.show, cam = show.cam, A = this.game.art, F = A.origin;
    show.draw(g);
    g.layer('world');
    const at = (f) => [cam.sx(f.x), cam.sy(f.u)];
    // the drawing on its way into the lawn goes behind them
    const D = this.drawing(t);
    if (D && !D.small && t >= O.plant) g.blit(F.drawing, cam.sx(D.x), cam.sy(D.u), { sx: D.s, sy: D.s, rot: D.rot });
    // mum
    const mum = this.mum(t);
    if (mum.seen) g.blit(mum.form === 'fairy' ? F.fairy[mum.pose] : F.mum[mum.pose], ...at(mum), mum.form === 'fairy' ? GLOW : mum.flip ? FLIP : undefined);
    // dad, or the prince he is
    const dad = this.dad(t);
    if (dad.form === 'prince') this.drawRider(g, A.prince, dad.x, t, O.poof + 0.3, false);
    else g.blit(F.dad[dad.pose], ...at(dad), dad.flip ? FLIP : undefined);
    // Emma at five, her drawing in her hand
    const emma = this.emma(t);
    if (emma.seen) g.blit(F.emma[emma.pose], ...at(emma), emma.flip ? FLIP : undefined);
    if (D && D.small) g.blit(F.sheet, cam.sx(D.x), cam.sy(D.u));
    // ten years on: Emma, and Mats, or Lord Springalot he is
    const teen = this.teen(t), mats = this.mats(t);
    if (teen.seen) g.blit(F.teen[teen.pose], ...at(teen), teen.flip ? FLIP : undefined);
    if (mats.seen) {
      if (mats.form === 'lord') this.drawRider(g, A.lord, mats.x, t + 0.25, O.poof + 0.3, true);
      else g.blit(F.mats[mats.pose], ...at(mats), mats.flip ? FLIP : undefined);
    }
    // the drawing, big
    if (D && !D.small && t < O.plant) g.blit(F.drawing, cam.sx(D.x), cam.sy(D.u), { sx: D.s, sy: D.s, rot: D.rot });
    for (const h of this.hearts) {
      const k = h.t / h.life, s = h.s * (k < 0.15 ? k / 0.15 : 1);
      g.blit(A.creatures.heart, cam.sx(h.x + Math.sin(h.t * 4 + h.ph) * 8), cam.sy(h.u), { sx: s, sy: s, alpha: clamp((1 - k) * 3, 0, 1), glow: 0.5 });
    }
    g.layer('hud');
    // the board
    this.board(g, 'Over ten years ago ...', O.ago);
    this.board(g, 'We began to build it ...', O.build);
    this.board(g, '... but life got busy.', O.busy);
    const Y = O.years, n = clamp(Math.floor((t - Y[0]) / ((Y[1] - Y[0]) / 10)) + 1, 1, 10);
    this.board(g, n === 1 ? '1 year later' : `${n} years later`, [Y[0], Y[1] + 0.2]);
    this.board(g, 'We never forgot it.', O.forgot);
    // what is said
    const say = (text, T, x, y, tx, ty) => { if (t > T[0] && t < T[1]) { const w = 26 * text.length + 44; speech(g, text, clamp(x, w / 2 + 12, W - w / 2 - 12), y, tx, ty, clamp((t - T[0]) / 0.22, 0, 1), clamp((T[1] - t) / 0.2, 0, 1)); } };
    const [ex, ey] = at(emma), [dx, dy] = at(dad), [mx, my] = at(mats), [ux, uy] = at(mum);
    say('Daddy, look!', O.look, ex + 120, ey - 190, ex + 10, ey - 104);
    say("You're the prince!", O.prince, ex + 60, ey - 190, ex + 10, ey - 104);
    say("Let's make it a game!", O.game, dx + 60, dy - 250, dx + 10, dy - 160);
    say('Can I play too?', O.mats, mx + 60, my - 220, mx, my - 136);
    say('I want to play too!', O.mum, ux + 200, uy - 244, ux + 14, uy - 158);
    say("Let's finish it!", O.finish, dx + 40, dy - 250, dx + 10, dy - 160);
    say('Rescue me!', O.call, W / 2 + 150, SAFE.top + 150, W / 2 + 60, SAFE.top + 20);
    say('On my way!', O.answer, cam.sx(-176) + 150, cam.sy(PLAYER_H) - 96, cam.sx(-176) + 30, cam.sy(PLAYER_H) - 10);
    // whom it is for
    const c = t - O.card;
    if (c > 0) {
      const a = clamp(c / 0.6, 0, 1), mid = H * 0.4;
      g.rect(0, 0, W, H, '#0b0a12', 0.72 * a);
      const line = (text, y, size, color, from) => { const k = clamp((c - from) / 0.5, 0, 1); if (k > 0) g.text(text, W / 2, y, size, color, 'center', true, { alpha: k, glow: 0.3 }); };
      line("This one's for you,", mid - 70, 26, '#ffffff', 0.4);
      line('Emma and Mats.', mid, 40, C.gold, 1.0);
      line('Love, Dad', mid + 96, 26, '#ffffff', 1.9);
      const k = clamp((c - 2.2) / 0.4, 0, 1);
      if (k > 0) { const s = 2 * easeOutBack(k) * (1 + 0.06 * Math.sin(t * 6)); g.blit(A.creatures.heart, W / 2, mid + 178, { sx: s, sy: s, glow: 0.6 }); }
    }
    if (!this.first && t > 1.6 && t < O.card && this.skipT == null) g.text('tap to skip', W / 2, H - 44 - SAFE.bottom, 14, '#ffffff', 'center', true, { alpha: 0.75 });
    // out of black at the start, into black at the end, and through black when the rest is skipped
    let black = Math.max(1 - clamp(t / O.fadeIn, 0, 1), clamp((t - (this.total - O.black)) / (O.black - 0.1), 0, 1));
    if (this.skipT != null) black = Math.max(black, clamp(this.skipT / O.skipFade, 0, 1));
    if (black > 0) g.rect(0, 0, W, H, '#0b0a12', black);
  }
}
