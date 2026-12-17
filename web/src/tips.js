import { GRAVITY, BOOST_VY } from './config.js';
import { approach, sign } from './util.js';

// A first climb's hints: what there is to know, said in the round as it
// comes. Nothing is laid by hand for them and the picture climbs as it
// always does (the first tower's lessons keep it still until a thing is
// done, lessons.js: Simon found that it looks as if the game were so). A
// hint is a card that pops up under the HUD's top (hud.js drawTip), a word
// and how this player does it, with the lessons' pictures (drawHint: the
// arrowheads by him, the hand at the screen's edge or on the flame's
// button, rings about a creature). Each comes when what it teaches is the
// thing to do, and goes when it has been done:
//
//   steer   from GO on, while he bounces on the lawn: to the side the
//           nearest thing in a bounce's reach is at. Done when he has
//           steered and has landed on something that is not the lawn.
//   boost   at the top of a bounce, with nothing over him: time stands
//           still until he boosts (the good fairy's dusk, world.js
//           updateHeld), and his press is the boost.
//   punch   a creature the boost would take him through: time stands
//           still, rings about it, and his press is the boost through it.
//   pogo    he is coming down on a creature: time stands still for a
//           moment, rings about it, and a tap lets him land on it.
//   fall    he is falling with a charge to spend and nothing under him
//           in the picture to land on: time stands still while he is
//           still well inside it, and his press is the boost that
//           saves him (Simon, 2026-12-15: the beginner's bot lost its
//           lives with two or three charges in hand, and no card said
//           that a boost saves a fall). Not before BOOST is passed;
//           a boost of his own in a fall is it.
//
// What he does by himself before its hint has come is not asked for any
// more: the card says so once ("That's it!") and it is done. What is done
// is kept on the device (main.js `taught`), so a second round goes on
// where the first one ended, and a device that has passed them all is
// never told again. Only where somebody is taught (world.js `taught`):
// nothing here runs in the simulator, in a check or for a player who
// knows, and nothing is rolled on the round's streams.
//
// `hold`: time stands still for that hint until it is done (false: it is
// said in passing, as `steer` is). `wait`: seconds after GO before the
// first card. `gap`: seconds between a hint's end and the next one that
// stops time. `ready`: a press counts this long after time has stopped (a
// thumb that was already coming down is not it). `cheer`: how long the
// card stays to say that was it. `after`: how long a card waits for the
// deed once time goes on, before it gives up (it comes again, `tries`
// times in all). `hush`: how dark the tower that stands still is made.
export const TIPS = {
  kinds: ['steer', 'boost', 'fall', 'punch', 'pogo'],
  wait: 0.5, gap: 2.2, ready: 0.35, cheer: 1.3, after: 0.9, tries: 3, hush: 0.42,
  steer: { hold: false, held: 0.4, reach: 580, clear: 12 },      // s he has steered; px a bounce reaches up; px beside a thing that count as not under it
  boost: { hold: true, landings: 1, top: [-260, 80], above: 760, beside: 130 },      // after so many landings off the lawn; vy at a bounce's top; how far up nobody may be (anywhere across: a crow flies), and nothing to bump his head on within `beside` of him
  punch: { hold: true, from: 0.06, within: 0.26, near: 80 },     // s on the boost's way in which he meets the creature, and px it is beside him at the most (further off, a promise is not sure: it moves, he steers)
  pogo: { hold: true, from: 0.12, within: 0.32, linger: 0.7 },   // s of his fall until he is on it; s before a tap lets go
  fall: { hold: true, vy: -500, low: 330, wide: 60 },            // px/s he falls at the least; px of the picture under his feet still (he is asked here, while he is well in it); px beside his body a thing to land on still counts as under him (he steers)
  who: { crow: 1, spider: 1, squirrel: 1 },                      // whose meeting is a lesson (the others have rules of their own, and a bat on its way is too quick to promise)
  // the creatures laid for them in a first climb (level.js layTip): one every `every` px while the card is due, up
  // to `top` px above where the boost is his, her first balcony, where the crow comes in (journey.js `from.boost`; the
  // squirrel for the bounce from the stretch the squirrels come in at, level.js layTip; Simon, 2026-12-15: a first climb tells all the cards; by a beginner's bot in 40 first climbs, as
  // the moments came by themselves, BOOST THROUGH ENEMIES was asked in 25 and BOUNCE ON ENEMIES in 12); `crow`: the
  // pace of the crow laid for the boost through, px/s (130 to 190 on the lawn)
  lay: { every: 450, top: 30000, crow: 150 },
};
const STEP = 0.02;      // s between two looks along his way

const SURE = 14;        // px he must be over the creature by, sideways, for a meeting that is promised (one that only grazes is none)

// Whether his body `a` and the creature's `b` (their rectangles now) touch `t` seconds on, he on his way with
// `vy0` now and the creature as it moves; `sure`: by so much sideways.
function meets(a, b, pl, e, t, vy0, sure = 0) {
  const dx = (pl.vx - (e.goesX || 0)) * t, dy = vy0 * t - 0.5 * GRAVITY * t * t - (e.goesY || 0) * t;
  return a.x + dx < b.x + b.w - sure && a.x + dx + a.w > b.x + sure && a.y + dy < b.y + b.h && a.y + dy + a.h > b.y;
}

export class Tips {
  constructor() { this.reset(null); }
  // `done`: the game's own record of what has been passed (kind: 1), or null where nobody is taught.
  reset(done) {
    this.done = done || null; this.on = !!done;
    this.now = null;            // the hint that is up: { kind, state: 'ask' | 'wait' | 'cheer', t, e, dir }
    this.holding = false;       // time stands still for it
    this.dim = 0;               // how far the dusk has come (0 to 1)
    this.t = 0; this.rest = 0; this.steered = 0; this.landings = 0; this.base = null; this.aimT = 0; this.dir = 1;
    this.boostWas = null; this.vyWas = 0; this.asked = { steer: 0, boost: 0, fall: 0, punch: 0, pogo: 0 };
  }
  get left() { if (!this.done) return 0; let n = 0; for (const k of TIPS.kinds) if (!this.done[k]) n++; return n; }
  // What the picture is to say (hud.js drawHint), and whom its rings are about.
  get hint() { const n = this.now; return !n || n.state !== 'ask' ? null : n.kind === 'steer' ? (n.dir < 0 ? 'left' : 'right') : n.kind === 'pogo' ? 'stomp' : n.kind === 'fall' ? 'boost' : n.kind; }
  get target() { const n = this.now; return n && n.state === 'ask' ? n.e : null; }
  // A tap lets go of the one hint that asks for nothing (the card says so then).
  get tapGoes() { const n = this.now; return this.holding && n.kind === 'pogo' && n.t >= TIPS.pogo.linger; }

  ask(kind, w, e = null) {
    this.asked[kind]++;
    this.now = { kind, state: 'ask', t: 0, e, dir: this.dir };
    if (TIPS[kind].hold) { this.holding = true; w.held = true; }
    w.audio.plop(2, 5);
  }
  // He has done it (or it has been asked often enough): it is not asked for again, on this device.
  did(kind, w, quiet = false) {
    if (!this.on || this.done[kind]) return;
    this.done[kind] = 1;
    if (this.holding) { this.holding = false; w.held = false; }
    if (quiet) { if (this.now && this.now.kind === kind) { this.now = null; this.rest = TIPS.gap; } }
    else { this.now = { kind, state: 'cheer', t: 0, e: null, dir: this.dir }; w.audio.chime(2); w.audio.chime(4); }
    w.onTip(kind, this.left);
  }
  // He has landed on something (world.js onPlayerLand).
  landed(p, w) {
    this.base = p.y; this.aimT = 0;
    if (!w.started || p.kind === 'ground') return;
    if (this.done.steer) this.landings++;
    else if (this.steered >= TIPS.steer.held) this.did('steer', w);
  }

  // Time stands still for a hint (world.js updateHeld): nothing of the round moves. A press of the boost lets go
  // and is the boost; where nothing is asked for, a tap lets go and is no boost.
  hold(dt, w) {
    const n = this.now, pl = w.player, input = w.input;
    this.dim = approach(this.dim, 1, 7, dt);
    for (const t of w.toasts) t.life -= dt;
    w.toasts = w.toasts.filter((t) => t.life > 0);
    n.t += dt;
    const press = input.consumeBoost(), tap = input.consumeTap ? input.consumeTap() : false;
    if (n.t < TIPS.ready) return;
    if (n.kind === 'pogo') { if ((press || tap) && n.t >= TIPS.pogo.linger) this.letGo(w); return; }
    if (!press && !(pl.fig.rocket && input.boostHeld)) return;
    this.letGo(w);
    if (!pl.fig.rocket) pl.tryBoost();
  }
  letGo(w) { this.holding = false; w.held = false; this.now.state = 'wait'; this.now.t = 0; }

  // A step of the round (world.js update, at its end).
  update(dt, w) {
    const pl = w.player, n = this.now, T = TIPS;
    this.dim = approach(this.dim, 0, 5, dt);
    // (what he did by himself: a charge of the boost is gone)
    if (this.boostWas != null && pl.boost < this.boostWas - 0.004 && w.started) {
      if (!this.done.boost) this.did('boost', w);
      else if (!this.done.fall && this.vyWas < TIPS.fall.vy) this.did('fall', w);      // (a boost in a fall: it saves him)
    }
    this.boostWas = pl.boost; this.vyWas = pl.vy;
    if (n && n.state === 'cheer') { n.t += dt; if (n.t >= T.cheer) { this.now = null; this.rest = T.gap; } return; }
    if (n && n.state === 'wait') {
      // (time goes on again: the deed is his; a card whose deed does not come gives up, and comes again another time)
      n.t += dt;
      if (n.t >= T.after) { this.now = null; this.rest = T.gap; if (this.asked[n.kind] >= T.tries) this.did(n.kind, w, true); }
      return;
    }
    if (!w.started || w.over || !pl.alive || pl.carried || pl.frozen || pl.heldBy || w.passage || w.vault || w.topReached) return;
    this.t += dt;
    if (this.rest > 0) this.rest -= dt;
    for (const e of w.enemies) {
      // (how each creature moves, for the looks along his way: where it was a step ago)
      if (e.movedX != null && dt > 0) { e.goesX = (e.x - e.movedX) / dt; e.goesY = (e.y - e.movedY) / dt; }
      e.movedX = e.x; e.movedY = e.y;
    }
    if (!this.done.steer) {
      if (Math.abs(w.input.axis || 0) > 0.3) this.steered += dt;
      if (!n && this.t >= T.wait) this.ask('steer', w);
      if (this.now) { this.now.t += dt; this.now.dir = this.aim(dt, w); }
      return;
    }
    if (n) return;
    // (a fall does not wait for the last card's gap: it would be over by then)
    if (this.done.boost && !this.done.fall && !w.spell && this.falling(w)) return this.ask('fall', w);
    if (this.rest > 0) return;
    if (!this.done.boost) { if (this.landings >= T.boost.landings && this.free(w)) this.ask('boost', w); return; }
    const e = (!this.done.punch && this.through(w)) || null;
    if (e) return this.ask('punch', w, e);
    const u = (!this.done.pogo && this.under(w)) || null;
    if (u) this.ask('pogo', w, u);
  }

  // Which side to steer to: where the nearest thing is that a bounce reaches and that he is not under already.
  aim(dt, w) {
    const pl = w.player, S = TIPS.steer;
    if ((this.aimT -= dt) > 0) return this.dir;
    this.aimT = 0.35;
    const base = this.base != null ? this.base : pl.y - 300;
    let best = null, gap = Infinity;
    for (const p of w.platforms) {
      if (!p.landable || p.kind === 'ground' || p.y < base + 50 || p.y > base + S.reach) continue;
      const d = Math.max(p.left - pl.x, pl.x - p.right);
      if (d > S.clear && d < gap) { gap = d; best = p; }
    }
    if (best) this.dir = sign(best.x - pl.x) || this.dir;
    return this.dir;
  }
  // The top of a bounce with a charge to spend and nothing over him: nobody who bites, nothing to bump his head on.
  free(w) {
    const pl = w.player, B = TIPS.boost;
    if (pl.boost < 1 || pl.boostCooldown > 0 || (pl.state !== 'jumping' && pl.state !== 'falling') || pl.vy < B.top[0] || pl.vy > B.top[1]) return false;
    const top = pl.y + pl.h + B.above;
    for (const e of w.enemies) if (e.alive && !e.dead && e.y > pl.y - 120 && e.y < top) return false;
    for (const p of w.platforms) if (p.solidBelow && p.landable && p.bottom > pl.y && p.bottom < top && pl.x + B.beside > p.left && pl.x - B.beside < p.right) return false;
    return true;
  }
  // Falling with a charge to spend, his feet `low` over the picture's lower edge, and nothing under him in the picture
  // to land on (within `wide` of his body to either side): without the boost he falls out of it.
  falling(w) {
    const pl = w.player, F = TIPS.fall, floor = w.cam.y;
    if (pl.boost < 1 || pl.boostCooldown > 0 || pl.state !== 'falling' || pl.vy > F.vy || pl.carried || pl.heldBy || pl.hidden) return false;
    if (pl.y > floor + F.low) return false;
    for (const p of w.platforms) if (p.landable && p.y <= pl.y && p.y > floor - 24 && p.right > pl.x - F.wide - 20 && p.left < pl.x + F.wide + 20) return false;
    for (const e of w.enemies) if (e.alive && !e.dead && (e.stompable || (e.pogo && w.pogo)) && e.y <= pl.y && e.y > floor && Math.abs(e.x - pl.x) < F.wide + 40) return false;
    return true;
  }
  fits(e, w) { return e.alive && !e.dead && TIPS.who[e.kind] && e.y > w.cam.y + 80 && e.y < w.cam.top - 60; }
  // A creature the boost would take him through: over his middle, not touching him yet, met on the boost's way.
  through(w) {
    const pl = w.player, P = TIPS.punch;
    if (pl.boost < 1 || pl.boostCooldown > 0 || pl.shielded || pl.hidden || (pl.state !== 'jumping' && pl.state !== 'falling')) return null;
    const v0 = Math.max(pl.vy, 0) * 0.45 + BOOST_VY * pl.fig.jump, a = pl.rect;
    for (const e of w.enemies) {
      if (!this.fits(e, w) || !e.hurtful || Math.abs(e.x - pl.x) > P.near) continue;
      const b = e.rect;
      if (b.y < pl.y + pl.h * 0.4 || meets(a, b, pl, e, 0, 0)) continue;
      for (let t = P.from; t <= P.within; t += STEP) if (meets(a, b, pl, e, t, v0, SURE)) return e;
    }
    return null;
  }
  // A creature he is coming down on: the first he touches on his way as it is, his feet over it then.
  under(w) {
    const pl = w.player, P = TIPS.pogo;
    if (pl.vy > -120 || pl.shielded || pl.state !== 'falling') return null;
    const a = pl.rect;
    for (const e of w.enemies) {
      if (!this.fits(e, w) || !(e.stompable || (e.pogo && w.pogo)) || Math.abs(e.x - pl.x) > 300 || e.y > pl.y) continue;
      const b = e.rect;
      for (let t = STEP; t <= P.within; t += STEP) {
        if (!meets(a, b, pl, e, t, pl.vy)) continue;
        if (t >= P.from && meets(a, b, pl, e, t, pl.vy, SURE) && pl.y + pl.vy * t - 0.5 * GRAVITY * t * t > e.y + (e.goesY || 0) * t - 10) return e;
        break;
      }
    }
    return null;
  }
}
