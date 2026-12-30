import { WILLOW, outOn, throwAt, dipAt, tipDown, acrossAt } from './willow.js';
import {
  W, GRAVITY, JUMP_VY, BOOST_VY, MAX_FALL_SPEED, BONK_VY, HURT_VY,
  MOVE_SPEED, MOVE_ACCEL, MOVE_DECEL, TILT_SPEED,
  PLAYER_W, PLAYER_H, PLAYER_BODY_W, LORD_H, LORD_BODY_W, LORD_W, KID_JUMP, ROCKET_ACCEL, ROCKET_MAX_VY, ROCKET_BURN, ROCKET_TAP, ROCKET_SHIELD, BOOST_CHARGES, BOOST_REFILL_PER_LANDING, BOOST_COOLDOWN, BOOST_SHIELD_TIME,
  MAX_HEARTS, INVULNERABLE_TIME, STOMP_VY, PX,
  POWER_TIME, POWER_WARN, POWER_GRACE, SUPER_JUMP_MUL, SUPER_BOOST_VY, SUPER_MAX_VY, SALTO_TIME,
  FEATHER_GRAVITY, FEATHER_MAX_FALL, CARRY_ABOVE, CARRY_VY, CARRY_VX,
} from './config.js';
import { approach, clamp, lerp, moveToward, sign, easeInOutCubic, TAU } from './util.js';
import { rainbow, POWER_FX, SWING_FX } from './powerups.js';
import { FLOW, refillAt } from './flow.js';


// Who is played. The prince and Lord Springalot climb the same tower with
// the same jump; what differs is the master ability: the prince's boost is
// a tap that takes a charge, the lord's is a rocket that burns for as long
// as the boost is held (`rocket`, updateRocket below). `kid` is whoever is
// played in the chimney (chimney.js; drawn as the lord for now): smaller
// hops, a boost like the prince's.
//   art     whose sprites (art/index.js): right, rightSil, and left, leftSil or `flip`
//   h, bodyW, w   his height, the width of what can be hit, his sprite's width (px)
//   jump    scales what pushes him up (a platform's bounce, a boost)
//   halo, wingX, wingY   the boost shield's radius, where the feather's wings sit
//   backX    how far his back is behind the pole (px; he stands behind it, his hobby horse or pony in front)
//   nozzleY, nozzleX  where his rocket's nozzle is over his feet while it burns, and how far behind the pole
//            (art/lord.js: its row in the burning pose, its column)
//   rocket  null, or his rocket's numbers (config.js ROCKET_*): accel, maxVy, burn, tap, shield
//   neigh   how high the mount under him neighs (audio.js neigh, whinny: the hobby horse 1, the pony higher; 0: none,
//            he croaks)
//   crouch  how long he sits on what he has landed on before he pushes off (s; the pogo's moment unless said)
//   tongue  null, or his tongue's numbers (TONGUE, updateTongue below)
// `frog` is the prince under the witch's spell that does not wear off (spells.js): he leaps by himself as the pogo
// bounces, lower, and sits a beat on every landing; his boost is his tongue, which pulls him up to the next thing
// that will hold him. The sub-stage he climbs is laid for that (level.js makeSpellRow).
//   reach   how far from his mouth it gets (px), `min`: what it sticks to is at least so far above his feet
//   out, pull   how fast its tip flies out, and how fast it pulls him (px/s)
//   over    it lets go of him so far over the thing (px): he drops onto it
//   miss    with nothing in reach it flicks at the air and is back in so long (s), at no cost
//   shield  while it pulls, and so long after, he knocks away what he touches (the boost's shield)
//   mouth   where it comes out of him: px from his feet, to the side he faces and up (art/frog.js, the gaping pose)
//   lick    it takes the suns within so far of it (px; world.js lick)
//   side    what it sticks to is no further to his side than this (px): he has to be steered under it; `end`: and so far in from that thing's end
// `sleeper` is the prince under the witch's spell `fairy` (spells.js): asleep on his pogo stick. He bounces on as
// ever and nobody steers him (the steering moves the good fairy's cushion under him, spells.js Catch).
//   adrift  nobody steers him: what he has of a sideways speed he keeps, in the air and on what he lands on; `edge` px
//           from the picture's edge he is turned back (no going out at one side and in at the other: she would have to
//           follow), at `back` of his speed and `least` px/s at the least
//   wand    his boost is her wand (the HUD's word for it)
// `squirrel` is who carries him under the witch's spell of that name (spells.js; hollow.js): he is an acorn in its
// mouth, and it runs up the inside of its tree. It has no jump and no boost: it runs up a wall of the shaft by
// itself, and a press is its leap to the other wall (updateRunner; the numbers are the spell's, SPELLS.squirrel.hollow).
//   runner  it is one who runs up a wall (the HUD's word for the boost: leap)
export const TONGUE = { reach: 380, min: 110, out: 3000, pull: 1700, over: 8, miss: 0.28, shield: 0.25, mouth: [12, 88], lick: 34, side: 170, end: 50 };
const ROCKET = { accel: ROCKET_ACCEL, maxVy: ROCKET_MAX_VY, burn: ROCKET_BURN, tap: ROCKET_TAP, shield: ROCKET_SHIELD };
export const FIGURES = {
  prince: { art: 'prince', h: PLAYER_H, bodyW: PLAYER_BODY_W, w: PLAYER_W, jump: 1, rocket: null, halo: 150, wingX: 16, wingY: 138, backX: 8, neigh: 1 },
  lord: { art: 'lord', h: LORD_H, bodyW: LORD_BODY_W, w: LORD_W, jump: 1, rocket: ROCKET, halo: 126, wingX: 13, wingY: 114, backX: 8, nozzleY: 112, nozzleX: 34, neigh: 1.3 },
  frog: { art: 'frog', h: 112, bodyW: 48, w: 136, jump: 0.82, rocket: null, tongue: TONGUE, crouch: 0.24, halo: 120, wingX: 18, wingY: 78, backX: 8, neigh: 0 },
  sleeper: { art: 'sleeper', h: PLAYER_H, bodyW: PLAYER_BODY_W, w: PLAYER_W, jump: 1, rocket: null, crouch: 0.1, adrift: { edge: 64, back: 0.85, least: 130 }, wand: true, halo: 150, wingX: 16, wingY: 138, backX: 8, neigh: 0 },
  squirrel: { art: 'hollow', h: 96, bodyW: 44, w: 136, jump: 1, rocket: null, runner: true, halo: 100, wingX: 12, wingY: 60, backX: 0, neigh: 0 },
  kid: { art: 'lord', h: LORD_H, bodyW: LORD_BODY_W, w: LORD_W, jump: KID_JUMP, rocket: null, halo: 126, wingX: 13, wingY: 114, backX: 8, nozzleY: 112, nozzleX: 34, neigh: 1.3 },
};

// Those of them who climb the tower: the title's switch chooses between them.
export const CLIMBERS = ['prince', 'lord'];

// The prince. Position (x, y) is the tip of the pogo stick (feet), world
// coordinates with y up. The state machine mirrors the original
// RPPlayer*State classes: standing, jumping, falling, bouncing (down/up),
// boost, bottom collision (bonk) plus the new hurt and dead states.
export class Player {
  constructor(world) {
    this.world = world;
    this.be('prince');
    this.reset(0, 0);
  }

  // Who he is from now on (FIGURES): the world says so at a room's door.
  be(who) {
    this.who = who; this.fig = FIGURES[who]; this.h = this.fig.h; this.bodyW = this.fig.bodyW; this.tongue = null; this.thrusting = false;
    this.endSwing();      // (whoever climbs from here begins without momentum, one of the witch's games behind him or before him)
    // (one who runs up a wall: which wall, its leap across { x0, x1, to, t, dur, arc, hurt }, the resin that holds it,
    // how far over its line it is in a leap, whether a press is waiting for its landing, whether a side is held)
    this.run = this.fig.runner ? { side: 1, leap: null, stuck: null, lift: 0, queued: false, held: true, t: 0 } : null;
  }

  reset(x, y) {
    this.x = x; this.y = y; this.prevY = y;
    this.vx = 0; this.vy = 0;
    this.facing = 1;
    this.state = 'standing';
    this.stateT = 0;
    this.invuln = 0;
    this.shoved = 0;               // swept aside: no steering for this long (shove)
    this.tossed = false;           // thrown across (a toadstool, toss): what he flies sideways he keeps until he steers or comes down
    this.shield = 0;               // boost shield time left
    this.hearts = MAX_HEARTS;
    this.boost = BOOST_CHARGES;
    this.boostCooldown = 0;
    this.boostDenied = 0;          // a tap with no boost to give: the HUD shakes what is empty for this long
    this.combo = 0;
    this.chain = 0;                // creatures come down on or boosted through since the last landing (flow.js `chain`; World.chained)
    this.momentum = 0;             // how much swing he has, in steps (flow.js `momentum`; swing)
    this.swungOn = null; this.swungY = -Infinity;      // what he landed on last, and how high that was
    this.sx = 1; this.sy = 1;      // squash / stretch
    this.spin = 0;
    this.landedOn = null;
    this.maxY = 0;
    this.deathCause = null;
    this.deathPower = null;
    this.gentle = false;           // the bonk in progress is a flock's turning back
    this.idleT = 0;
    this.flip = 0;                 // rotation of a show-off hop on the title or of a somersault (radians)
    this.power = null;             // the power-up that runs (a key of POWERS), one at a time
    this.powerT = 0;               // seconds left
    this.powerMax = 0;
    this.salto = null;             // { t, dur, dir } while a golden-spring somersault turns
    this.sway = false;             // the feather rocks him as he comes down
    this.ghosts = [];              // the golden spring's after-images, and his momentum's (`a`: how plain)
    this.ghostT = 0;
    this.fxT = 0;                  // paces the power's particles
    this.frozen = false;           // going through a gate: he waits where he is (World.enterGate)
    this.carried = null;           // { platform, t }: in the bubble that carries him back up (the treasury, World.rescue)
    this.heldBy = null;            // the spider's web he hangs in (enemies.js Web)
    this.wriggle = 0;              // 1 right after a tug, fading
    this.leans = 0;                // on a willow rod: the way he leans (updateBend)
    this.thrusting = false;        // the rocket burns (a figure with one, updateRocket)
    this.burn = 0;                 // seconds of burn a tap has asked for
    this.wasHeld = false;          // the boost was held in the step before
    this.sinceBurn = 9;            // seconds since it last burned
    this.trailT = 0;               // paces its sparks
    this.tongue = null;            // the frog's tongue while it is out: { state: 'out' | 'pull' | 'miss', t, on, dx, len } (updateTongue)
  }

  get feetY() { return this.y; }
  get headY() { return this.y + this.h; }
  get bodyLeft() { return this.x - this.bodyW / 2; }
  get bodyRight() { return this.x + this.bodyW / 2; }
  get rect() { return { x: this.bodyLeft, y: this.y + 8, w: this.bodyW, h: this.h - 24 }; }
  get alive() { return this.state !== 'dead'; }
  // Knocks away what he touches: for a moment after a boost, and all through the star.
  // (And while he swings on a liana, liana.js.)
  // (Nor does anybody touch him while a willow rod has him, willow.js: he cannot get out of the way.)
  get shielded() { return (this.shield > 0 || this.power === 'star' || this.hanging || this.bending) && this.state !== 'dead'; }
  get bending() { return this.state === 'bouncing' && !!this.landedOn && !!this.landedOn.def.willow; }
  get hanging() { return !!this.heldBy && !!this.heldBy.swings; }
  // Under the cloak nothing with eyes notices him, and he passes through it.
  get hidden() { return this.power === 'cloak' && this.state !== 'dead'; }
  get seen() { return this.state !== 'dead' && this.power !== 'cloak'; }
  get airborne() { return this.state === 'jumping' || this.state === 'falling' || this.state === 'boosting' || this.state === 'hurt' || this.state === 'bonk'; }

  setState(s) {
    if (this.state === 'dead') return;
    this.state = s;
    this.stateT = 0;
  }

  // Push off the ground: the round's start at JUMP_VY, or a smaller hop on
  // the title's lawn.
  launch(vy = JUMP_VY) {
    this.setState('bouncing');
    this.landedOn = null;
    this.bounceVy = vy;
  }

  update(dt, input) {
    this.stateT += dt;
    this.idleT += dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.shield > 0) this.shield -= dt;
    if (this.boostCooldown > 0) this.boostCooldown -= dt;
    if (this.boostDenied > 0) this.boostDenied -= dt;
    // In the treasury the power-up he brought waits (there is nothing to use it on); the magnet he finds there runs.
    if (this.power && !(this.world.vault && this.power !== 'magnet') && !this.world.held) this.updatePower(dt);      // (nor while the good fairy has him: time stands still)
    this.prevY = this.y;
    if (this.heldBy) { this.updateHeld(dt, input); return; }
    if (this.carried) { this.updateCarried(dt); return; }
    if (this.frozen) { this.vx = 0; this.vy = 0; if (this.landedOn) this.y = this.landedOn.y; this.sx = approach(this.sx, 1, 14, dt); this.sy = approach(this.sy, 1, 14, dt); return; }
    if (this.running) { this.updateRunner(dt, input); return; }      // (the squirrel in its tree: no jump, no fall)

    // --- Horizontal control -------------------------------------------------
    const sits = this.fig.crouch && this.state === 'bouncing';      // (the frog on what he has landed on: he sits there, and only turns)
    const adrift = this.fig.adrift;                                 // (asleep, spells.js `fairy`: nobody steers him)
    const axis = this.state === 'standing' || this.state === 'dead' || sits || adrift ? 0 : input.axis;
    const top = input.usingTilt ? TILT_SPEED : MOVE_SPEED;
    const targetVx = axis * top;
    if (this.shoved > 0) {
      this.shoved -= dt;             // swept aside: it carries him (shove)
    } else if (this.state === 'dead') {
      this.vx = approach(this.vx, 0, 1.5, dt);
    } else if (axis !== 0) {
      this.vx = moveToward(this.vx, targetVx, MOVE_ACCEL * dt); this.tossed = false;
    } else if (!adrift && !this.tossed) {
      this.vx = moveToward(this.vx, 0, MOVE_DECEL * dt);
    }
    if (Math.abs(this.vx) > 40) this.facing = sign(this.vx);
    if (sits && input.axis && !adrift) this.facing = sign(input.axis);

    // --- Boost (tap), or the rocket (held) -------------------------------------
    if (this.fig.rocket) this.updateRocket(dt, input);
    else if (this.fig.tongue) this.updateTongue(dt, input);
    else if (this.state !== 'standing' && this.state !== 'dead' && this.state !== 'bonk' && input.consumeBoost()) {
      this.tryBoost();
    }

    // --- State updates --------------------------------------------------------
    switch (this.state) {
      case 'standing':
        this.vy = 0; this.vx = 0;
        break;
      case 'bouncing':
        // Landing squash: sit on the platform for a moment, then push off.
        this.vy = 0;
        if (this.landedOn) {
          // Ride a swaying ribbon while crouched on it.
          this.y = this.landedOn.y;
          this.x += this.landedOn.x - this.landedOn.prevX;
          this.landedOn.prevX = this.landedOn.x;
          if (this.bending) this.updateBend(input);
        }
        if (this.stateT >= (this.bending ? WILLOW.bend : this.fig.crouch || 0.075)) {
          this.vy = this.pushVy;
          this.setState('jumping');
          this.sx = 0.78; this.sy = 1.28;
          if (this.power === 'spring' || this.fullSwing) this.startSalto(SALTO_TIME);
          this.world.onPlayerJump(this, this.landedOn);
          this.landedOn = null;
        }
        break;
      case 'jumping':
        if (this.vy < 0) this.setState('falling');
        break;
      case 'boosting':
        if (this.stateT > 0.32) this.setState(this.vy > 0 ? 'jumping' : 'falling');
        else if (this.stateT < 0.25) this.world.particles.boostTrail(this.x, this.y);
        break;
      case 'falling':
        break;
      case 'hurt':
        if (this.stateT > 0.35) this.setState(this.vy > 0 ? 'jumping' : 'falling');
        break;
      case 'bonk':
        if (this.stateT > 0.2) this.setState('falling');
        break;
      case 'dead':
        this.spin += dt * 6;
        break;
    }

    // --- Physics ----------------------------------------------------------------
    if (this.state !== 'standing' && this.state !== 'bouncing') {
      // the feather: he comes down slowly (the way up is untouched)
      const floaty = this.power === 'feather' && this.vy < 0 && this.state !== 'dead';
      // (the witch's spell, spells.js: in the son's flight he sinks with the flame out, he does not drop)
      const glide = this.fig.rocket && this.vy < 0 && this.state !== 'dead' && this.world.spell ? this.world.spell.S.flight : null;
      this.vy -= GRAVITY * (floaty ? FEATHER_GRAVITY : glide ? glide.fall : 1) * dt;
      if (glide && !floaty && this.vy < -glide.sink) this.vy = moveToward(this.vy, -glide.sink, 6000 * dt);
      if (floaty && this.vy < -FEATHER_MAX_FALL) this.vy = moveToward(this.vy, -FEATHER_MAX_FALL, 6000 * dt);   // caught in a fall: braked, not stopped dead
      if (this.vy < -MAX_FALL_SPEED) this.vy = -MAX_FALL_SPEED;
      this.y += this.vy * dt;
    }
    this.x += this.vx * dt;
    // A storm's gust carries him along while it blows (weather.js; world.js windPush says how fast, 0 without gusts).
    const wind = this.world.windPush ? this.world.windPush() : 0;
    if (wind && this.state !== 'dead' && this.state !== 'standing') this.x += wind * dt;
    // Screen wrap-around like the original (checkIfPlayerIsOutOfScreen); a room with walls (the chimney) stops him at them.
    const wall = this.world.walls;
    if (wall) { const lim = wall - this.bodyW / 2; if (this.x < -lim) { this.x = -lim; if (this.vx < 0) this.vx = 0; } else if (this.x > lim) { this.x = lim; if (this.vx > 0) this.vx = 0; } }
    else if (adrift) {      // (asleep: turned back before the picture's edge)
      const lim = W / 2 - adrift.edge;
      if (Math.abs(this.x) > lim && this.state !== 'dead') { const side = sign(this.x); this.x = side * lim; if (this.vx * side > 0) { this.vx = -side * Math.max(adrift.least, Math.abs(this.vx) * adrift.back); this.world.onDriftTurn(this, side); } }
    }
    else if (this.x < -W / 2) this.x += W;
    else if (this.x > W / 2) this.x -= W;

    if (this.y > this.maxY) this.maxY = this.y;

    // Spring the squash/stretch back to 1.
    this.sx = approach(this.sx, 1, 14, dt);
    this.sy = approach(this.sy, 1, 14, dt);

    // The golden spring's somersault, or the feather's rocking on the way down.
    if (this.salto) {
      const s = this.salto;
      s.t += dt;
      const k = clamp(s.t / s.dur, 0, 1);
      this.flip = easeInOutCubic(k) * TAU * s.dir + (s.from ? s.from * (1 - k) : 0);      // (`from`: turned already, off a liana)
      if (k >= 1) { this.salto = null; this.flip = 0; }
    } else if (this.power === 'feather' && this.state === 'falling') {
      this.sway = true; this.flip = Math.sin(this.idleT * 4) * 0.09;
    } else if (this.sway) { this.sway = false; this.flip = 0; }
    this.updatePowerFx(dt);
  }

  // --- The treasury's bubble ----------------------------------------------------------
  // Taken where he fell out of the picture: nothing steers, nothing falls.
  // The bubble rises with him, quickly at first and gently at the end, to a
  // little above `platform`, drifting over its middle, and lets him go
  // there: he drops onto it and bounces on. (The good fairy's, `wait`, goes
  // to `above` its top, which is under it, and waits there: world.js
  // fairyRescue.)
  carry(platform, wait = false, above = CARRY_ABOVE) {
    this.carried = { platform, t: 0, wait, above, there: false, thereT: 0 };
    this.heldBy = null; this.wriggle = 0;      // (out of a web, if he hung in one: the bubble has him now)
    this.vx = 0; this.vy = 0;
    this.landedOn = null;
    this.salto = null; this.sway = false; this.flip = 0;
    this.setState('held');
  }
  updateCarried(dt) {
    const c = this.carried, p = c.platform;
    c.t += dt;
    const tx = p.x, ty = p.y + c.above;
    this.vx = 0; this.vy = 0;
    this.x += clamp(tx - this.x, -CARRY_VX * dt, CARRY_VX * dt);
    if (ty >= this.y) this.y = Math.min(ty, this.y + clamp((ty - this.y) * 3.2, CARRY_VY[0], CARRY_VY[1]) * dt);
    else this.y = Math.max(ty, this.y - clamp((this.y - ty) * 3.2, CARRY_VY[0], CARRY_VY[1]) * dt);      // (taken in the air over it, by the fairy's: it sinks to it)
    this.flip = Math.sin(this.idleT * 3.2) * 0.07;
    this.sx = approach(this.sx, 1, 14, dt);
    this.sy = approach(this.sy, 1, 14, dt);
    this.updatePowerFx(dt);
    const at = Math.abs(ty - this.y) < 2 && Math.abs(tx - this.x) < 10;
    // (the good fairy's waits there with him, for as long as it takes: the world lets him go, kick)
    if (c.wait) { if (at || c.t > 4) { if (!c.there) { c.there = true; this.world.onCarryThere(this); } c.thereT += dt; } return; }
    if (at || c.t > 4 || !p.landable) {
      this.carried = null; this.flip = 0;
      this.setState('falling');
      this.world.onCarryEnd(this);
    }
  }
  // Out of the fairy's bubble with a boost that is hers to give: up as a
  // boost throws him, its shield about him, and none of his charges spent
  // (Lord Springalot too: a kick, and his rocket is his to light after it).
  kick() {
    if (this.running) {      // (the squirrel in its tree: out of the bubble with a leap to a wall)
      this.carried = null; this.flip = 0;
      this.setState('jumping');
      this.world.spell.kicked(this);
      this.world.onPlayerBoost(this);
      return;
    }
    this.carried = null; this.flip = 0;
    this.vx = 0; this.vy = BOOST_VY * this.fig.jump;
    this.landedOn = null;
    this.shield = BOOST_SHIELD_TIME;
    this.boostCooldown = BOOST_COOLDOWN;
    this.setState(this.fig.rocket ? 'jumping' : 'boosting');
    this.sx = 0.72; this.sy = 1.36;
    this.world.onPlayerBoost(this);
  }

  // --- The squirrel in its tree (spells.js `squirrel`; hollow.js) -----------------------
  // It is in there, and not dead: nothing of the pogo's rules is its own.
  get running() { const sp = this.world.spell; return !!this.run && this.state !== 'dead' && !!sp && !!sp.inside; }
  // It runs up its wall by itself. A press is its leap to the other wall: the boost, or a side newly held (a finger
  // set down to steer, an arrow key; not the lean and not a sliding finger, which are there all the time). In a leap
  // it goes on up a little slower, and a press just before it lands is the next leap. In resin it stays where it is,
  // and a press is a tug at it (hollow.js Resin).
  updateRunner(dt, input) {
    const R = this.run, sp = this.world.spell, K = sp.K;
    const held = !input.usingTilt && Math.abs(input.axis) > K.steer;
    const press = input.consumeBoost() || (held && !R.held);
    R.held = held;
    R.t += dt;
    this.vx = 0; this.vy = 0;
    if (R.stuck) { if (press) R.stuck.tug(this, sp, this.world); }
    else if (R.leap) {
      const L = R.leap;
      L.t += dt;
      const k = clamp(L.t / L.dur, 0, 1);
      this.x = lerp(L.x0, L.x1, k);
      R.lift = Math.sin(k * Math.PI) * L.arc;
      this.y += sp.speedAt(this.y) * K.air * dt;
      if (press && !L.hurt && L.dur - L.t <= K.buffer) R.queued = true;
      if (k >= 1) {
        R.side = L.to; R.leap = null; R.lift = 0;
        this.x = R.side * K.at;
        this.sx = 1.2; this.sy = 0.82;
        sp.landed(this, this.world);
        if (R.queued) this.leapTo(-R.side);
      }
    } else {
      this.x = R.side * K.at;
      this.y += sp.speedAt(this.y) * dt;
      if (press) this.leapTo(-R.side);
    }
    if (this.y > this.maxY) this.maxY = this.y;
    this.sx = approach(this.sx, 1, 14, dt);
    this.sy = approach(this.sy, 1, 14, dt);
  }
  // Off to the wall `side`, from where it is: across the shaft in the leap's time, less from nearer. `hurt`: it has
  // been thrown there (no leap of its own: slower, and no press is kept); `quiet`: nor one that counts (out of the
  // good fairy's bubble).
  leapTo(side, hurt = false, quiet = false) {
    const R = this.run, sp = this.world.spell, K = sp.K, x1 = side * K.at, far = Math.abs(x1 - this.x) / (2 * K.at);
    R.leap = { x0: this.x, x1, to: side, t: 0, dur: Math.max(0.12, K.leap * far) * (hurt ? 1.4 : 1), arc: K.arc * Math.max(0.4, far), hurt };
    R.stuck = null; R.queued = false;
    this.facing = side;
    this.sx = 0.84; this.sy = 1.2;
    if (!hurt && !quiet) sp.leapt(this, this.world);
  }
  drawRunner(g, cam, art) {
    const A = art.hollow.squirrel, R = this.run, sp = this.world.spell, dead = this.state === 'dead';
    const blink = this.invuln > 0 && !dead && !this.carried && Math.floor(this.invuln * 14) % 2 === 0, alpha = blink ? 0.35 : 1;
    const x = cam.sx(this.x), y = cam.sy(this.y + R.lift), mid = y - this.h * 0.5;
    if (dead) g.blit(A.out, x, mid, { rot: this.spin, flip: this.facing < 0 });                              // its last heart: it tumbles
    else if (this.carried) g.blit(A.sit.prince, x, y + 8, { rot: this.flip, flip: this.facing < 0, sx: 0.9, sy: 0.9 });      // in the good fairy's bubble
    else if (!sp || !sp.inside) g.blit(A.sit.prince, x, y, { flip: this.facing < 0, alpha });                // out of its tree, on Rapunzel's balcony
    else if (R.leap) {
      // in the air: stretched out along its way
      const L = R.leap, way = L.x1 < L.x0 ? -1 : 1, k = clamp(L.t / L.dur, 0, 1);
      g.blit(L.hurt ? A.out : A.leap, x, mid, { flip: way < 0, rot: -way * (0.3 - 0.6 * k), sx: this.sx, sy: this.sy, alpha });
    } else {
      // on a wall, its paws on the bark: paw over paw, or held fast and tugging
      const s = R.stuck ? A.stuck : Math.floor(R.t * 13) % 2 ? A.runB : A.runA, wr = R.stuck ? Math.sin(this.idleT * 30) * 2 * R.stuck.pull : 0;
      g.blit(s, cam.sx(R.side * sp.half) + wr, y, { flip: R.side > 0, sx: this.sx, sy: this.sy, alpha });
    }
  }

  // --- The spider's web ------------------------------------------------------------
  // Caught: he hangs where the web holds him, nothing steers, nothing falls.
  catchIn(web) {
    this.heldBy = web;
    this.vx = 0; this.vy = 0;
    this.landedOn = null;
    this.salto = null; this.sway = false; this.flip = 0;
    this.wriggle = 1;
    this.setState('held');
    this.sx = 1.2; this.sy = 0.85;
  }
  // A tap is a tug at the threads (no boost is spent on it); the web says when it gives.
  updateHeld(dt, input) {
    const web = this.heldBy;
    if (web.swings) {      // (a liana: it moves him, and says when it lets go)
      this.sx = approach(this.sx, 1, 14, dt); this.sy = approach(this.sy, 1, 14, dt);
      this.updatePowerFx(dt);
      web.ride(dt, this, input, this.world);
      if (this.y > this.maxY) this.maxY = this.y;
      return;
    }
    this.vx = 0; this.vy = 0;
    this.x = approach(this.x, web.holdX, 12, dt);
    this.y = approach(this.y, web.holdY, 12, dt);
    this.wriggle = Math.max(0, this.wriggle - dt * 2.2);
    this.flip = Math.sin(this.idleT * 34) * 0.13 * this.wriggle + Math.sin(this.idleT * 4.5) * 0.035;
    this.sx = approach(this.sx, 1, 14, dt);
    this.sy = approach(this.sy, 1, 14, dt);
    this.updatePowerFx(dt);
    if (input.consumeBoost()) { this.wriggle = 1; this.sx = 1.18; this.sy = 0.86; web.tug(this.world); }
  }
  // --- The liana (liana.js) ----------------------------------------------------------
  // He has taken hold of it: it swings with him.
  hang(liana) {
    this.heldBy = liana;
    this.vx = 0; this.vy = 0;
    this.landedOn = null; this.tossed = false; this.shoved = 0;
    this.salto = null; this.sway = false;
    this.setState('held');
    this.sx = 0.86; this.sy = 1.16;
  }
  // ... and lets go: up at `vy`, to the side at `vx` until he steers, turned as he was: with a somersault if it was the
  // moment for it (`good`, and a step more of his momentum), else he only comes upright again.
  letGo(vy, vx, good) {
    const M = good ? this.world.momentum : null;
    if (M) this.momentum = Math.min(M.steps, this.momentum + 1);
    this.heldBy = null;
    this.vy = vy; this.vx = vx; this.tossed = true;
    if (this.state === 'dead') return;
    this.setState('jumping');
    this.salto = { t: 0, dur: good ? SALTO_TIME * 1.15 : 0.22, dir: good ? (this.flip > 0 ? -1 : 1) : 0, from: this.flip };
    this.sx = 0.78; this.sy = 1.28;
  }
  // --- The willow rod (willow.js) ------------------------------------------------------
  // It bends under him: he goes down with it and leans as it does; which way he steers says where it throws him.
  updateBend(input) {
    const p = this.landedOn, u = outOn(p, this.x);
    p.rider = this; p.bend = tipDown(u, this.stateT); p.bendV = 0;
    this.vx = 0; this.leans = input.axis; this.facing = Math.abs(this.leans) > 0.3 ? sign(this.leans) : p.def.dir;
    this.y = p.y - dipAt(u, p.bend);
    this.flip = p.def.dir * 0.3 * Math.atan(p.bend * WILLOW.curve * Math.pow(u, WILLOW.curve - 1) / p.w);
    this.sx = 1 + 0.16 * p.bend / WILLOW.deep; this.sy = 1 - 0.18 * p.bend / WILLOW.deep;
  }
  // ... and whips him up (world.js onPlayerJump): with a somersault if he came down where it bends most.
  fling(p, far) {
    p.rider = null; p.bend = 0; p.bendV = far ? 900 : 380;
    this.toss(acrossAt(p, this.x, this.leans), WILLOW.hold);
    this.salto = { t: 0, dur: far ? SALTO_TIME * 1.2 : 0.2, dir: far ? p.def.dir : 0, from: this.flip };
    if (far) { this.sx = 0.72; this.sy = 1.34; }
  }
  // Out of the web: tossed straight up.
  release(vy) {
    this.heldBy = null;
    this.wriggle = 0; this.flip = 0;
    this.vx = 0; this.vy = vy;
    if (this.state === 'dead') return;
    this.setState('jumping');
    this.sx = 0.78; this.sy = 1.28;
  }

  // --- Power-ups ----------------------------------------------------------------
  // One at a time: a new one ends the one that runs (World.givePower is the way in).
  givePower(kind) {
    this.power = kind;
    this.powerT = this.powerMax = POWER_TIME[kind];
    this.salto = null; this.sway = false; this.flip = 0;
  }
  updatePower(dt) {
    const before = this.powerT;
    this.powerT -= dt;
    // three blips count it out
    for (let i = 1; i <= 3; i++) { const th = POWER_WARN * i / 3; if (before > th && this.powerT <= th) this.world.onPowerWarn(this, this.power); }
    if (this.powerT <= 0) this.endPower();
  }
  endPower() {
    const kind = this.power;
    if (!kind) return;
    this.power = null; this.powerT = 0;
    // losing the star or the cloak inside an enemy would be a trap: a moment of grace
    if (kind === 'star' || kind === 'cloak') this.invuln = Math.max(this.invuln, POWER_GRACE);
    this.world.onPowerEnd(this, kind);
  }
  // The golden spring makes every push-off stronger (a bow spring only up to SUPER_MAX_VY), and so does his momentum
  // every bounce (flow.js `momentum`; a spring's throw is as it is): whichever of the two gives more.
  jumpVy(v) {
    v *= this.fig.jump;
    const M = this.momentum ? this.world.momentum : null, up = M && v <= M.upTo ? v * (1 + M.gain * this.momentum) : v;
    return this.power === 'spring' ? Math.max(up, Math.min(v * SUPER_JUMP_MUL, SUPER_MAX_VY)) : up;
  }
  // What the thing he sits on gives him: a willow rod its throw, or his bounce with all his momentum, whichever is more.
  get pushVy() { return this.bending ? Math.max(this.jumpVy(this.landedOn.bounceVy), this.bounceVy * this.fig.jump) : this.jumpVy(this.bounceVy); }
  // How high his feet get by the bounce he is in (from what he sits on: by the one that comes).
  get apexY() { const v = this.state === 'bouncing' ? this.pushVy : Math.max(0, this.vy); return this.y + v * v / (2 * GRAVITY); }
  get fullSwing() { const M = this.momentum ? this.world.momentum : null; return !!M && this.momentum >= M.steps; }
  // A landing, by the endless tower's rule (flow.js `momentum`): in the middle of something higher than the last thing
  // a step more, beside its middle a step less; on the same thing again none are left.
  swing(p) {
    const M = this.world.momentum;
    if (!M) return;
    const again = this.swungOn === p || p.kind === 'ground', up = p.y > this.swungY + M.rise;
    this.swungOn = p; this.swungY = p.y;
    if (again) { this.momentum = 0; return; }
    if (!up) return;
    const was = this.momentum, mid = Math.abs(this.x - p.sweet) <= middleOf(p, M);
    this.momentum = clamp(was + (mid ? 1 : -M.miss), 0, M.steps);
    this.world.onMomentum(this, p, mid, was);
  }
  endSwing() { this.momentum = 0; this.swungOn = null; this.swungY = -Infinity; }
  startSalto(dur) { this.salto = { t: 0, dur, dir: this.facing < 0 ? -1 : 1 }; }

  // What the power leaves in the air around him (looks only, so Math.random is fine).
  updatePowerFx(dt) {
    const ps = this.world.particles;
    for (const gh of this.ghosts) gh.life -= dt;
    if (this.ghosts.length && this.ghosts[0].life <= 0) this.ghosts.shift();
    if (this.state === 'dead' || (!this.power && !this.momentum)) return;
    this.fxT += dt;
    const every = (period) => { const n = Math.floor(this.fxT / period) - Math.floor((this.fxT - dt) / period); return n > 0; };
    // his momentum: the wind of it to both sides of him on the way up, more with every step, and from the second on he
    // leaves himself behind, plainer with each
    if (this.momentum && this.vy > 350 && this.power !== 'spring' && this.world.momentum) {
      const n = this.momentum;
      if (every(0.07 / n)) ps.wind(this.x + (Math.random() < 0.5 ? -1 : 1) * (36 + Math.random() * 54), this.y + Math.random() * 200, n);
      if (n > 1 && (this.ghostT -= dt) <= 0) { this.ghostT = 0.06; this.ghosts.push({ x: this.x, y: this.y, flip: this.flip, left: this.facing < 0, pose: this.pose(), life: 0.28, tint: SWING_FX.ghost, a: SWING_FX.behind * (n - 1) / (this.world.momentum.steps - 1) }); }
    }
    if (!this.power) return;
    const bx = this.x + (Math.random() - 0.5) * 70, by = this.y + 20 + Math.random() * 190;
    if (this.power === 'star') { if (every(0.03)) ps.rainbowSpark(bx, by, rainbow(this.idleT * 1.2 + Math.random() * 0.3)); }
    else if (this.power === 'cloak') { if (every(0.09)) ps.glint(bx, by, POWER_FX.cloakTint); }
    else if (this.power === 'spring') {
      if (this.vy > 500) {
        if (every(0.035)) ps.glint(bx, this.y + Math.random() * 60, POWER_FX.ghost);
        this.ghostT -= dt;
        if (this.ghostT <= 0) { this.ghostT = 0.05; this.ghosts.push({ x: this.x, y: this.y, flip: this.flip, left: this.facing < 0, pose: this.pose(), life: 0.28 }); }
      }
    } else if (this.power === 'feather') { if (this.vy < -80 && every(0.16)) ps.featherDrift(bx, this.y + 120 + Math.random() * 60); }
  }

  tryBoost() {
    if (this.boostCooldown > 0) return;
    if (this.boost < 1) { this.world.audio.boostEmpty(); this.boostDenied = 0.3; return; }
    this.boost -= 1;
    this.boostCooldown = BOOST_COOLDOWN;
    const spring = this.power === 'spring';
    this.vy = Math.max(this.vy, 0) * 0.45 + (spring ? SUPER_BOOST_VY : BOOST_VY) * this.fig.jump;
    this.landedOn = null;
    this.shield = BOOST_SHIELD_TIME;
    this.setState('boosting');
    this.sx = 0.72; this.sy = 1.36;
    if (spring) this.startSalto(SALTO_TIME * 0.7);
    this.world.onPlayerBoost(this);
  }

  // The rocket (Lord Springalot's): it burns for as long as the boost is held
  // (a tap is a short burn), on the boost's charges, one in `burn` seconds
  // (the figure's `rocket`). While it burns he is pushed up over and above
  // gravity, to `maxVy` at the most (faster than that, it only holds him
  // against gravity), and knocks away what he touches as under the boost's shield.
  // Not while he is crouched on a platform for the moment of a landing, and
  // not with his head just bumped.
  updateRocket(dt, input) {
    const R = this.fig.rocket;
    const can = this.state !== 'standing' && this.state !== 'dead' && this.state !== 'bonk' && this.state !== 'bouncing';
    const pressed = (can && input.consumeBoost()) || (input.boostHeld && !this.wasHeld);
    this.wasHeld = !!input.boostHeld;
    if (pressed && can) this.burn = Math.max(this.burn, R.tap);
    const want = can && (input.boostHeld || this.burn > 0);
    if (this.burn > 0) this.burn -= dt;
    this.sinceBurn += dt;
    if (!want || this.boost <= 0) {
      if (pressed && can && this.boost <= 0 && this.boostDenied <= 0) { this.world.audio.boostEmpty(); this.boostDenied = 0.3; }      // nothing in the tank: the HUD shakes what is empty
      this.thrusting = false;
      return;
    }
    const spring = this.power === 'spring' ? SUPER_BOOST_VY / BOOST_VY : 1;
    if (!this.thrusting) {
      this.thrusting = true; this.trailT = 0;
      if (this.sinceBurn > 0.25) { this.sx = 0.8; this.sy = 1.25; if (spring > 1) this.startSalto(SALTO_TIME * 0.7); this.world.onPlayerBoost(this); }      // lit: not said again for a flame that only stuttered
    }
    this.sinceBurn = 0;
    // (The witch's spell, spells.js: in the son's flight the tank does not run down, and the rocket is tamer: it
    // pushes him no faster than the flight's pace, and one who is faster, off a floor or out of the good fairy's
    // bubble, it lets slow down to it.)
    const F = this.world.spell ? this.world.spell.S.flight : null;
    if (!F) this.boost = Math.max(0, this.boost - dt / R.burn);
    const top = (F ? F.maxVy : R.maxVy) * spring;
    this.vy += GRAVITY * dt * (F && this.vy > top ? 1 - F.brake : 1);               // (the step below takes gravity off again: held against it)
    if (this.vy < top) this.vy = Math.min(top, this.vy + R.accel * spring * dt);
    if (this.state === 'falling' && this.vy > 0) this.setState('jumping');
    this.shield = Math.max(this.shield, R.shield);
    this.boostCooldown = Math.max(this.boostCooldown, 0.06);                        // (the HUD's button is pressed in while it burns)
    this.landedOn = null;
    this.trailT -= dt;
    if (this.trailT <= 0) { this.trailT = 1 / 40; this.world.particles.boostTrail(this.x - this.facing * this.fig.nozzleX, this.y + this.fig.nozzleY - 42); }
    this.world.audio.rocket(1);      // it is heard for as long as it burns (audio.js: it stops by itself when this does)
  }

  // The tongue (the frog's: the prince under the witch's spell, spells.js). A tap flicks it at the nearest thing
  // above him that will hold him, within reach of his mouth (world.js tongueTarget): it sticks there and pulls
  // him straight up onto it, for a charge of the boost, knocking away what is in his way as under the boost's
  // shield. With nothing in reach it flicks at the air and is back, at no cost. Not while he sits crouched on
  // what he has landed on, and not with his head just bumped.
  get mouth() { const m = this.fig.tongue.mouth; return [this.x + this.facing * m[0], this.y + m[1]]; }
  // It is seen: out of his mouth, as long as his mouth is under what it sticks to (the last of the way up he swings himself).
  get tongueOut() { const tg = this.tongue; return !!tg && (tg.state === 'miss' || this.tongueTip[1] > this.mouth[1] + 14); }
  // Where its tip is, in the world: on its way out, stuck, or licking the air.
  get tongueTip() {
    const tg = this.tongue, T = this.fig.tongue, [mx, my] = this.mouth;
    if (tg.state === 'miss') { const k = Math.sin(Math.PI * clamp(tg.t / T.miss, 0, 1)) * T.reach * 0.5; return [mx + this.facing * 0.35 * k, my + 0.94 * k]; }
    const gx = tg.on.x + tg.dx, gy = tg.on.y;
    if (tg.state === 'pull') return [gx, gy];
    const d = Math.hypot(gx - mx, gy - my) || 1, k = Math.min(1, tg.len / d);
    return [mx + (gx - mx) * k, my + (gy - my) * k];
  }
  updateTongue(dt, input) {
    const T = this.fig.tongue, w = this.world;
    let tg = this.tongue;
    const can = this.state !== 'standing' && this.state !== 'dead' && this.state !== 'bonk' && this.state !== 'bouncing' && this.state !== 'hurt';
    if (!tg) {
      if (!can || !input.consumeBoost() || this.boostCooldown > 0) return;
      const at = w.tongueTarget(this);
      if (at && this.boost < 1) { w.audio.boostEmpty(); this.boostDenied = 0.3; return; }
      this.boostCooldown = BOOST_COOLDOWN;
      if (!at) { this.tongue = { state: 'miss', t: 0, on: null, dx: 0, len: 0 }; w.onTongue(this, null); return; }
      this.boost -= 1;
      this.facing = sign(at.x - this.x) || this.facing;
      tg = this.tongue = { state: 'out', t: 0, on: at.on, dx: at.x - at.on.x, len: 0 };
      this.landedOn = null;
      w.onTongue(this, at.on);
    }
    tg.t += dt;
    if (tg.state === 'miss') { if (tg.t >= T.miss) this.tongue = null; return; }
    if (this.state === 'dead' || this.state === 'hurt' || !tg.on.landable) { this.tongue = null; return; }      // (let go: what it stuck to is gone, or he is)
    const gx = tg.on.x + tg.dx, gy = tg.on.y;
    this.boostCooldown = Math.max(this.boostCooldown, 0.06);      // (the HUD's button is pressed in while it is out)
    if (tg.state === 'out') {
      const [mx, my] = this.mouth;
      tg.len += T.out * dt;
      this.vy = Math.max(this.vy, GRAVITY * dt);                  // (he hangs in the air for the moment it flies: the step below takes gravity off again)
      if (tg.len < Math.hypot(gx - mx, gy - my)) return;
      tg.state = 'pull'; w.onTongueStuck(this, tg.on);
    }
    // pulled: straight to a place just over it, and dropped there
    const ty = gy + T.over, dx = gx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy), step = T.pull * dt;
    this.shield = Math.max(this.shield, T.shield);
    this.landedOn = null;
    if (this.state !== 'jumping') this.setState('jumping');
    this.vx = 0; this.vy = GRAVITY * dt;                          // (he is moved here: the step below adds nothing)
    if (d <= step) {
      this.x = gx; this.y = ty; this.vy = 0; this.tongue = null;
      this.setState('falling');
      this.sx = 1.2; this.sy = 0.82;
      return;
    }
    this.x += dx / d * step; this.y += dy / d * step;
    this.sx = 0.86; this.sy = 1.18;
  }

  // World detected the feet crossing a platform surface while falling.
  land(platform) {
    if (!platform.jumpedOn()) return;
    this.y = platform.y;
    this.vy = 0;
    this.tossed = false;
    this.landedOn = platform;
    if (this.salto) { this.salto = null; this.flip = 0; }
    this.tongue = null;
    platform.prevX = platform.x;
    this.bounceVy = platform.def.willow ? throwAt(platform, this.x) : platform.bounceVy;
    this.swing(platform);
    this.setState('bouncing');
    this.sx = 1.3; this.sy = 0.7;
    this.combo = platform.kind === 'ground' ? 0 : this.combo + 1;
    this.chain = 0;
    this.boost = clamp(this.boost + (this.world.spell ? this.world.spell.S.refill : this.world.flow && FLOW.refill != null ? (this.world.hasBoost ? refillAt(this.y) : 0) : BOOST_REFILL_PER_LANDING), 0, BOOST_CHARGES);      // (under the witch's spell as the spell says: the son's tank is full with every landing, spells.js; in the endless tower as flow.js says)
    this.world.onPlayerLand(this, platform);
  }

  // Head hit the underside of a plank swing.
  bonk(platform) {
    this.y = platform.bottom - this.h;
    this.vy = BONK_VY;
    this.gentle = false;
    this.setState('bonk');
    this.sx = 1.2; this.sy = 0.8;
    platform.hitFromBelow();
    this.world.onPlayerBonk(this, platform);
  }

  // A flock in the way and no boost: turned back down, nothing lost. `bottom`
  // is the underside of the bird he met; he is put under it unless the birds
  // came upon him from the side (then they only push him down). `span` is how
  // far the floor under the flock reaches to each side: out beyond it (in
  // front of a trunk, at the screen's edge) the birds sweep him back over it,
  // so being turned back is never a fall.
  shoo(bottom, span = 0) {
    const y = bottom - this.h;
    if (this.y - y < 70) this.y = Math.min(this.y, y);
    if (span && Math.abs(this.x) > span - 30) { this.x = Math.sign(this.x) * (span - 30); this.vx = 0; }
    this.vy = Math.min(this.vy, BONK_VY);
    if (this.salto) { this.salto = null; this.flip = 0; }
    this.setState('bonk');
    this.gentle = true;            // startled, not hurt: no red face (see pose)
    this.sx = 1.2; this.sy = 0.8;
  }

  // Off something soft that is no enemy beaten (a hedgehog on his back): up as off a spring, and no pogo counted.
  // A toadstool on a trunk (figures.js TOSS): up, and across to the other tree at `vx`; for `hold` nobody steers.
  toss(vx, hold) { this.vx = vx; this.shoved = hold; this.tossed = true; }
  spring(top, vy) {
    this.vy = this.jumpVy(vy);
    this.y = Math.max(this.y, top - 4);
    this.setState('jumping');
    this.sx = 0.75; this.sy = 1.3;
  }

  // Swept aside by something that takes no heart (the potion room's broom): carried sideways with a small hop to
  // recover from, and for `hold` seconds he cannot steer against it.
  shove(dir, speed, hop, hold) {
    if (this.state === 'dead') return false;
    this.heldBy = null; this.wriggle = 0;
    this.vx = dir * speed; this.vy = Math.max(this.vy, hop);
    this.shoved = hold; this.tossed = false;
    if (this.salto) { this.salto = null; this.flip = 0; }
    this.landedOn = null;
    this.setState(this.vy > 0 ? 'jumping' : 'falling');
    this.sx = 1.25; this.sy = 0.8;
    return true;
  }

  stomp(enemy, top = enemy.top) {      // (`top`: where he comes off it, if that is not its top: a guard's halberd)
    this.tossed = false;
    const link = this.world.chained(this, enemy, false);      // (the endless tower's chains, flow.js: which link this is, 0 where there are none)
    this.vy = this.jumpVy(link ? FLOW.chain.vy[Math.min(link, FLOW.chain.vy.length) - 1] : STOMP_VY);
    this.y = Math.max(this.y, top - 4);
    this.setState('jumping');
    this.sx = 0.8; this.sy = 1.25;
    this.combo++;
    this.world.onPlayerStomp(this, enemy);
  }

  hit(source) {
    if (this.invuln > 0 || this.shielded || this.state === 'dead') return false;
    this.hearts -= 1; this.tossed = false;
    this.heldBy = null; this.wriggle = 0;      // knocked out of a web, if he hung in one
    this.invuln = INVULNERABLE_TIME;
    // In the endless tower (flow.js) a hit costs a heart and not the jump as well: what he had of the way up he
    // keeps, and he is thrown aside less. Elsewhere it stops him in the air and gives him a small hop, as it did.
    const soft = this.world.flow ? FLOW.hurt : null;
    this.vy = soft ? Math.max(soft.hop, this.vy * soft.keep) : HURT_VY;
    this.vx = (this.x < source.x ? -1 : 1) * (soft ? soft.side : 380);
    this.combo = 0; this.chain = 0; this.endSwing();
    if (this.salto) { this.salto = null; this.flip = 0; }
    this.setState('hurt');
    this.sx = 1.25; this.sy = 0.8;
    this.world.onPlayerHurt(this, source);
    if (this.hearts <= 0) this.die('caught');
    return true;
  }

  // Pricked by what no shield is a help against (the thorns under a bough, spells.js: the rocket's least of all): a
  // heart, unless he has just lost one or the star is his. Where he is thrown is the world's to say (meetBough).
  // False: it cost none.
  prick(source) {
    if (this.invuln > 0 || this.power === 'star' || this.state === 'dead') return false;
    this.hearts -= 1; this.tossed = false;
    this.heldBy = null; this.wriggle = 0;
    this.invuln = INVULNERABLE_TIME;
    this.combo = 0; this.chain = 0; this.endSwing();
    this.world.onPlayerHurt(this, source);
    if (this.hearts <= 0) this.die('caught');
    return true;
  }
  // Turned back by something he cannot get through (a bough in his way): from under it down again, as under a plank
  // (`y`: where his feet are then); off its top, up; from its end, aside, and for `hold` s he cannot steer against it.
  // `hurt`: it pricked him (else he is only startled: no red face).
  turnBack(way, at, v, hurt, hold = 0) {
    if (this.state === 'dead') return;
    if (this.salto) { this.salto = null; this.flip = 0; }
    this.landedOn = null;
    if (way === 'down') { this.y = at; this.vy = Math.min(this.vy, v); this.setState('bonk'); this.gentle = !hurt; this.sx = 1.2; this.sy = 0.8; }
    else if (way === 'up') { this.y = at; this.vy = Math.max(this.vy, v); this.setState(hurt ? 'hurt' : 'jumping'); this.sx = 0.8; this.sy = 1.25; }
    else { this.x = at; this.vx = v; this.shoved = hold; this.setState(hurt ? 'hurt' : this.vy > 0 ? 'jumping' : 'falling'); this.sx = 1.2; this.sy = 0.85; }
  }

  die(cause) {
    if (this.state === 'dead') return;
    this.deathCause = cause;
    this.state = 'dead';
    this.stateT = 0;
    this.heldBy = null;
    this.salto = null; this.sway = false; this.flip = 0;
    this.deathPower = this.power;          // what ran when it ended (the simulator asks)
    this.power = null; this.powerT = 0;    // over without a sound
    this.carried = null;
    if (cause === 'caught') this.vy = 700;
    this.world.onPlayerDie(this, cause);
  }

  // A life more (the good fairy, World.fairyRescue): he is himself again where he is, with all his hearts and the
  // boost full, and whatever carries him on has him from here.
  revive() {
    this.state = 'falling'; this.stateT = 0; this.tongue = null;
    if (this.run) { this.run.leap = null; this.run.stuck = null; this.run.lift = 0; this.run.queued = false; }
    this.hearts = MAX_HEARTS; this.boost = BOOST_CHARGES; this.boostCooldown = 0;
    this.vx = 0; this.vy = 0; this.spin = 0; this.flip = 0; this.combo = 0; this.chain = 0; this.shoved = 0; this.tossed = false; this.endSwing();
    this.sx = 1; this.sy = 1;
  }

  // A heart restores all hearts: with a cap of three, one at a time was
  // too little to keep up with the attrition higher up.
  heal() { this.hearts = MAX_HEARTS; }

  // --- Rendering ----------------------------------------------------------------
  pose() {
    if (this.thrusting && this.state !== 'dead' && this.state !== 'hurt') return 'boosting';
    if (this.tongue && this.state !== 'dead' && this.state !== 'hurt') return this.tongueOut ? 'boosting' : 'jumpUp';      // (the frog with his mouth open)
    switch (this.state) {
      case 'bouncing': return this.stateT < (this.fig.crouch ? 0.09 : 0.04) ? 'bounceDown' : 'bounceUp';
      case 'jumping': return this.vy > 350 || this.fig.tongue ? 'jumpUp' : 'standing';      // (the frog is stretched out all the way up and spread out all the way down: 'standing' is him sitting)
      case 'falling': return this.vy < -250 || this.fig.tongue ? 'falling' : 'standing';
      case 'boosting': return 'boosting';
      case 'bonk': return this.gentle ? 'falling' : 'hurt';
      case 'held': return this.hanging ? 'jumpUp' : 'falling';
      case 'hurt': case 'dead': return 'hurt';
      default: return 'standing';
    }
  }

  // Where the sprite goes when it is turned by `flip`: it pivots at the feet,
  // so they are moved for the turn to go about the body's centre.
  flipOffset(flip) { const r = this.h * 0.5; return flip ? [-Math.sin(flip) * r, Math.cos(flip) * r - r] : [0, 0]; }

  draw(g, cam, art) {
    if (this.run) return this.drawRunner(g, cam, art);      // (the squirrel: drawn by where it is, a wall, the air, her balcony)
    // His sprites: a figure that is drawn one way round only is mirrored on the draw call (`flip`).
    const A = art[this.fig.art], F = this.fig, left = this.facing < 0;
    let pose = this.pose();
    if (pose === 'boosting' && A.right.boosting2 && Math.floor(this.idleT * 16) % 2) pose = 'boosting2';      // the rocket's flame, two lengths of it
    const s = (left && A.left ? A.left : A.right)[pose];
    // At Christmas the prince has a red cap on under his crown (art/xmas.js): a piece of its own for each pose,
    // anchored as he is, so it is drawn with his options and mirrored where he is.
    const cap = F.art === 'prince' && this.world.christmas ? art.xmas.caps[pose] : null, capFlip = left;
    const t = this.idleT;
    const blink = this.invuln > 0 && this.state !== 'dead' && !this.carried && Math.floor(this.invuln * 14) % 2 === 0;      // (not in the fairy's bubble: nothing can touch him there, and it shows)
    const alpha = blink ? 0.35 : 1;
    const bob = this.state === 'standing' ? Math.sin(this.idleT * 3) * 0.03 : 0;
    const opts = { sx: this.sx, sy: this.sy + bob, alpha, rot: this.state === 'dead' ? this.spin : this.flip, flip: left && !A.left };
    const fx0 = cam.sx(this.x), fy0 = cam.sy(this.y);          // the pogo's tip on screen
    const bx = fx0, by = fy0 - this.h * 0.5;                   // his middle
    const [ox, oy] = this.flipOffset(this.state === 'dead' ? 0 : this.flip);
    const sx = fx0 + ox, sy = fy0 + oy;
    // The power-up's look. In its last moments it flickers, so the end is no surprise.
    const power = this.state === 'dead' ? null : this.power;
    const fx = power && (this.powerT > POWER_WARN || Math.floor(this.powerT * 9) % 2 === 0) ? power : null;

    // the golden spring's after-images, or his momentum's, behind him
    for (const gh of this.ghosts) {
      const k = clamp(gh.life / 0.28, 0, 1), [gx, gy] = this.flipOffset(gh.flip);
      g.blit((gh.left && A.left ? A.left : A.right)[gh.pose], cam.sx(gh.x) + gx, cam.sy(gh.y) + gy, { rot: gh.flip, alpha: (gh.a || 0.4) * k, tint: gh.tint || POWER_FX.ghost, flip: gh.left && !A.left });
    }
    if (this.shield > 0 && this.state !== 'dead') {
      // boost shield: a warm aura around him that fades with the timer (the rocket's: there while it burns)
      const k = Math.min(1, this.shield / (F.rocket ? F.rocket.shield : BOOST_SHIELD_TIME));
      g.halo(bx, by, F.halo, '#ffc864', 0.5 * k, { glow: 1 });
    }

    if (this.thrusting && F.rocket && this.state !== 'dead') {
      // the rocket's flame, out of the nozzle on his back, and its glow
      const nx = sx - this.facing * F.nozzleX * this.sx, ny = sy - (F.nozzleY - 4) * this.sy;
      g.halo(nx, ny + 34, 76, '#ffb347', 0.55, { glow: 1 });
      g.blit(art.hud.flame[Math.floor(t * 18) % 2], nx, ny, { rot: Math.PI, sy: 1.25 + 0.2 * Math.sin(t * 40), alpha, glow: 1 });
    }

    // his shape in flat white, for the rims below
    const sil = (left && A.leftSil ? A.leftSil : A.rightSil)[pose];
    const rim = (x, d, a, colorAt, glow) => RIM.forEach(([rx, ry], i) => g.blit(sil, x + rx * d, sy + ry * d, { ...opts, alpha: alpha * a, tint: colorAt(i), glow }));
    const body = (dx) => {
      const x = sx + dx;
      if (fx === 'feather') {
        // two small wings on his back: spread and beating on the way down, folded on the way up
        const wing = art.powerups.wings[this.vy < 0 ? Math.floor(t * 7) % 2 : 1];
        const wy = fy0 - F.wingY * this.sy, wx = fx0 + dx - this.facing * F.backX * this.sx;
        g.blit(wing, wx + F.wingX, wy, { alpha });
        g.blit(wing, wx - F.wingX, wy, { alpha, flip: true });
      }
      if (fx === 'cloak') {
        // a glassy prince: a pale rim so the player still sees him, what is left of him inside it
        rim(x, PX, 0.3 + 0.08 * Math.sin(t * 6), () => POWER_FX.cloakGlow, 0.15);
        g.blit(s, x, sy, { ...opts, alpha: alpha * (0.42 + 0.08 * Math.sin(t * 7)), tint: POWER_FX.cloakTint });
        if (cap) g.blit(cap, x, sy, { ...opts, flip: capFlip, alpha: alpha * (0.42 + 0.08 * Math.sin(t * 7)), tint: POWER_FX.cloakTint });
        return;
      }
      if (fx === 'star') {
        // the rainbow: a rim two pixels wide around him, each side its own
        // hue, all of them running through the colours (no halo behind it:
        // the soft glow took away from the rim)
        rim(x, PX * 2, 0.5, (i) => rainbow(t * 1.2 + i / 4 + 0.12));
        rim(x, PX, 1, (i) => rainbow(t * 1.2 + i / 4), 0.15);
      }
      g.blit(s, x, sy, opts);
      if (cap) { capOpts.sx = opts.sx; capOpts.sy = opts.sy; capOpts.alpha = opts.alpha; capOpts.rot = opts.rot; capOpts.flip = capFlip; g.blit(cap, x, sy, capOpts); }
      if (fx === 'star') g.blit(sil, x, sy, { ...opts, alpha: 0.25, tint: rainbow(t * 1.2 + 0.5), blend: 'add' });   // and a wash of colour over him
    };
    body(0);
    if (F.tongue && this.tongueOut && this.state !== 'dead') {
      // the frog's tongue, out of his open mouth to where its tip is: two art pixels thick, a knob at its end
      const [mx, my] = this.mouth, [tx, ty] = this.tongueTip, x0 = cam.sx(mx), y0 = cam.sy(my), x1 = cam.sx(tx), y1 = cam.sy(ty);
      g.line(x0, y0, x1, y1, TONGUE_LOOK.shade, 12, alpha);
      g.line(x0, y0, x1, y1, TONGUE_LOOK.pink, 8, alpha);
      g.rect(x1 - 10, y1 - 10, 20, 20, TONGUE_LOOK.pink, alpha); g.rect(x1 - 6, y1 - 8, 8, 4, TONGUE_LOOK.hi, alpha);
    }
    if (this.heldBy) this.heldBy.drawFront(g, cam, this);     // the threads that hold him
    // Draw the wrap-around twin when near the screen edge (not in a room with walls, and not one who is turned back there).
    if (this.world.walls || F.adrift) return;
    if (this.x < -W / 2 + F.w) body(W);
    else if (this.x > W / 2 - F.w) body(-W);
  }
}

// How far to either side of the middle of something a landing is in its middle (px; flow.js `momentum`), on the art's
// grid: the golden line drawn there (world.js drawMiddles) is as wide.
export const middleOf = (p, M) => Math.round(clamp(p.w / 2 * M.mid, M.least, M.most) / PX) * PX;

// The frog's tongue as it is drawn out (the pink of his open mouth, art/frog.js).
const TONGUE_LOOK = { pink: '#ff8fa8', shade: '#d8607e', hi: '#ffc6d2' };
// The four sides a rim is drawn to.
const RIM = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// The cap's options on its draw call: his own, mirrored where he is.
const capOpts = { sx: 1, sy: 1, alpha: 1, rot: 0, flip: false };
