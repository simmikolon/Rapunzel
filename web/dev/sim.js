// Headless gameplay simulator: runs World.update() in a tight loop with a
// scripted player and collects attrition statistics. No rendering.
import { buildAllArt } from '../src/art/index.js';
import { World } from '../src/world.js';
import { FIGURES } from '../src/player.js';
import { IMP } from '../src/enemies.js';
import { GRAVITY, JUMP_VY, W, PX_PER_METER, MAX_HEARTS, BOOST_CHARGES, FALL_LINE, PLAYER_H } from '../src/config.js';
import { RNG, clamp } from '../src/util.js';
import { startAt } from '../src/dev.js';
import { STAGES } from '../src/stages.js';
import { FAIRY } from '../src/fairy.js';
import { FLOW } from '../src/flow.js';
import { LIANA } from '../src/liana.js';
import { JOURNEY } from '../src/journey.js';
import { SPELLS, headed } from '../src/spells.js';

const STEP = 1 / 120;

// Skill presets: how fast the scripted player reacts and how often it
// hesitates. "kid" is a cautious five-year-old, "good" an adult who knows
// the game.
const SKILLS = {
  kid: { reaction: 0.22, hesitate: 0.25, dodgeRange: 110 },
  good: { reaction: 0.10, hesitate: 0.05, dodgeRange: 150 },
};

// How long Lord Springalot's rocket has to burn from now for him to get `need` px higher (player.js updateRocket:
// while it burns he is held against gravity, and pushed up to its top speed; then he coasts).
function burnFor(p, need) {
  const R = p.fig.rocket;
  for (let t = 0.05; t <= 1.5; t += 0.05) {
    const tUp = p.vy >= R.maxVy ? 0 : Math.min(t, (R.maxVy - p.vy) / R.accel), v = p.vy >= R.maxVy ? p.vy : p.vy + R.accel * tUp;
    if (p.vy * tUp + 0.5 * R.accel * tUp * tUp * (p.vy >= R.maxVy ? 0 : 1) + v * (t - tUp) + v * v / (2 * GRAVITY) >= need) return t;
  }
  return 1.5;
}

// The bot under the sleeper with the good fairy's cushion (Bot.catchHim; the witch's spell `fairy`): how long he is
// in the air from a throw to the next catch (s), how far above the cushion it looks for what is in his way and what
// there is to take (px), how fast to the side it throws him away from a crow (px/s), how near where it wants the
// cushion a kid and a good player let it stop (px), and how far from the cushion's end it stays when it aims (px).
const CATCHER = { air: 1.24, see: 900, dodge: 200, kid: 38, good: 12, end: 14 };
// The bot as the squirrel in its hollow tree (Bot.leapUp; the witch's spell `squirrel`): how far under what is on
// its wall it leaps away (px, its head to the thing's underside), how far off the height it meant its thumb is at
// the most (px: the input leaps at a height, so the timing is the thumb's and not the bot's clock), how much
// sooner a cautious one leaps, and how near an owl that has come to its wall it leaps away from it.
const LEAPER = { kid: { near: 200, slip: 90 }, good: { near: 240, slip: 30 }, cautious: 50, owl: 330 };

// The bot on a liana (liana.js): how likely it lets go in the first swing out, how far off the flower's gold its thumb
// is at the most (s, both ways: two rolls), and how far to the side it goes for one it sees on the way up (px; 0: it
// takes the ones it comes by).
const HANGER = { kid: { first: 0.45, slip: 0.34, goes: 0 }, good: { first: 0.9, slip: 0.16, goes: 210 } };

class BotInput {
  constructor() { this.axis = 0; this.usingTilt = false; this.boostQueued = 0; this.boostHeld = false; this.rocket = false; this.holdT = 0; this.catchX = null; this.catchBand = 12; this.leapAt = null; this.letAt = null; }
  consumeBoost() { const v = this.boostQueued > 0; this.boostQueued = 0; return v; }
  // Lord Springalot's rocket burns while the boost is held. Where the bot
  // means "boost now" it holds instead: for as long as it takes to be on
  // the way up at the rocket's top speed (longer the faster he falls), most
  // of a charge at the least. Caught in a web its taps are taps, as the prince's.
  tick(dt, p) {
    this.rocket = !!p.fig.rocket;      // (whoever is played just now: the witch's spell has the son climb for a stretch, spells.js)
    // (the witch's spell `fairy`, Bot.catchHim: the cushion on its way to where the bot wants it, let go once it is
    // there within `catchBand`: a thumb held and lifted, no decision each time, so the input does it)
    if (this.catchX != null) {
      const sp = p.world.spell, c = sp && sp.cushion;
      if (!c) this.catchX = null;
      else { const dx = this.catchX - c.x; this.axis = Math.abs(dx) < this.catchBand ? 0 : Math.sign(dx); }
    }
    // (the witch's spell `squirrel`, Bot.leapUp: the leap at the height the bot chose, once it has run up to it)
    if (this.leapAt != null) {
      const R = p.run, sp = p.world.spell;
      if (!R || !sp || !sp.inside || p.world.held) this.leapAt = null;
      else if (!R.leap && !R.stuck && p.y >= this.leapAt) { this.boostQueued = 1; this.leapAt = null; }
    }
    // (a liana, Bot.hangOn: let go at the moment the bot chose)
    if (this.letAt != null) {
      if (!p.hanging) this.letAt = null;
      else if (p.heldBy.t >= this.letAt) { this.boostQueued = 1; this.letAt = null; }
    }
    if (!this.rocket || p.heldBy || p.world.held) return;      // (nor in the good fairy's bubble: the boost she waits for is a tap)
    if (this.boostQueued > 0) { this.boostQueued = 0; this.holdT = Math.max(this.holdT, Math.min(1.4, Math.max(0.35, (1300 - p.vy) / 2100))); }
    this.boostHeld = this.holdT > 0 || (this.hover && p.world.spell && p.vy < -90);      // (the son's flight, Bot.fly: holding his height while he waits)
    if (!p.world.spell) this.hover = false;
    if (this.holdT > 0) this.holdT -= dt;
  }
}

// The scripted player: steers toward the next platform, dodges enemies in
// its path and uses boosts to save a fall or (policy 'bold') to punch
// through an enemy above. Power-ups: it goes for one it can reach on the
// way up; under the star it dodges nothing (and spends no boost on a
// punch), under the cloak nothing but lightning; the spring, the magnet and
// the feather change what its steering already does. A flock of starlings
// above: it boosts into it on the way up (the only way through), and with
// no charge it keeps bouncing on the floor below until it has one. A golden
// door in the row above: it goes for that side (who would not), and in the
// treasury it climbs as it climbs the tower, taking what hangs on its way
// (a player who looks around takes more: its suns are the least one gets).
// A magpie (she costs no heart) it does not go after: it lands on her when
// she crosses its way down, and takes what lies on her nest if its way
// leads over it. What a player gets back from her is more than this.
// A hedgehog on the branch it lands on: never a pogo. A bold player with a
// charge who comes up under him boosts and throws him over; anyone else
// lands on the far end of the branch. On his back he is no threat (and
// the bot does not seek the trampoline: it bounces on him when its way
// leads over him).
// An imp is nothing to it (he is nothing to touch): it comes down on him
// when its way leads over him. A flask in the air is something to step out
// from under; no boost is spent on one.
// A snapping plant on the ledge it lands on: open or about to open, it lands
// on the ledge's far end; shut, the plant is nothing to it (it bounces on
// it when its way leads there).
// The parlour's cuckoo over the ledge it lands on: out, or ticking and out in a moment, it lands on the ledge's
// far end, past the bird's reach; shut, the clock is nothing to it.
// The first tower's lessons (lessons.js): it steers and lands as ever, and on the floor a bounce does not lead on
// from it boosts at the top of a bounce, as one who was shown the flame.
// The potion room's broom on the ledge it lands on: as a squirrel there (a bold one comes down on its head, a
// cautious one lands on the far end); anywhere else it keeps clear of nothing, for the broom takes no heart.
// What it costs shows in the falls.
// A bot that takes every door of the endless tower it comes by (runSims `tune.doors`: 'all'), to measure the
// rooms behind them (flow.js `visit`); left to itself a bot goes through one only where its landing is the
// better thing to land on.
// The son's flight (spells.js `flight`; platforms.js boughs, enemies.js GreatWeb): his rocket is endless there, and
// what is in his way is flown around. The pilot looks at the next thing above his feet (and what stands close over
// it): where it leaves a way. He steers for the way that is nearest, burns while he is under it or still has the
// time to get under it, and else holds his height on short burns until he is. A bough without thorns he keeps
// clear of as of one with (a bump costs the way he had). A heart on a floor he is missing he flies through.
// `margin`: how much room he wants beside him (px), and `spare` how much time in hand (s), by who he is and how
// he plays.
const PILOT = { kid: { margin: 34, spare: 0.3 }, good: { margin: 22, spare: 0.12 }, cautious: 1.5, group: 340, see: 60, low: 300, crow: 180 };
let KEEN = false;
class Bot {
  constructor(world, input, skill, policy, rng) {
    this.world = world; this.input = input; this.s = SKILLS[skill]; this.skill = skill; this.policy = policy; this.rng = rng;
    this.timer = 0;
    this.home = null;      // what the good fairy's bubble waited under, until it has landed again
  }
  // False: nothing of the witch's is above him any more (the flight's end: he lands on Rapunzel's balcony as ever).
  fly(w, p) {
    const cam = w.cam, head = p.y + p.h, K = this.skill === 'kid' ? PILOT.kid : PILOT.good, wary = this.policy === 'bold' ? 1 : PILOT.cautious;
    const margin = K.margin * wary + p.bodyW / 2, hold = this.s.reaction * 1.3;
    // what is in his way, each a box: { lo, hi: its underside and its top, left, right }
    const all = [];
    for (const q of w.platforms) if (q.def.bough && q.landable && q.y > p.y) all.push({ lo: q.bottom, hi: q.y, left: q.left, right: q.right });
    for (const e of w.enemies) if (e.great && e.alive && !e.torn && e.y + e.h / 2 > p.y) all.push({ lo: e.y - e.h / 2, hi: e.y + e.h / 2, left: e.x - e.w / 2, right: e.x + e.w / 2 });
    if (!all.length) return false;
    const seen = all.filter((e) => e.lo < cam.top + PILOT.see).sort((a, b) => a.lo - b.lo);
    // the next thing he has not got his feet past, and what stands close over it (until then its way is the way)
    const first = seen[0], group = first ? seen.filter((e) => e.lo - first.lo < PILOT.group) : [];
    const v = Math.max(p.vy, 250);
    let target = p.x, ok = true, dist = Infinity;
    if (first) {
      dist = Math.max(0, first.lo - head);
      // what each of them shuts
      const shut = group.map((e) => [e.left - margin, e.right + margin]);
      shut.sort((a, b) => a[0] - b[0]);
      // the ways that are left, and the one nearest to him that he fits through
      let at = -W / 2 + p.bodyW / 2, best = null;
      const way = (lo, hi) => { if (hi - lo < 8) return; const x = clamp(p.x, lo, hi), mid = (lo + hi) / 2, to = x + clamp(mid - x, -40, 40); if (!best || Math.abs(to - p.x) < Math.abs(best - p.x)) best = to; };
      for (const [lo, hi] of shut) { if (lo > at) way(at, lo); at = Math.max(at, hi); }
      if (at < W / 2 - p.bodyW / 2) way(at, W / 2 - p.bodyW / 2);
      if (best != null) target = best;
      ok = best != null && shut.every(([lo, hi]) => p.x <= lo + 6 || p.x >= hi - 6);
    }
    // a heart on a floor he comes by, if he is missing one and nothing of hers is before it
    if (p.hearts < MAX_HEARTS) {
      const h = w.pickups.find((k) => k.alive && k.kind === 'heart' && k.y > p.y - 40 && k.y < head + Math.min(dist, 700));
      if (h) { target = h.x; }
    }
    const dx = target - p.x, need = Math.abs(dx) / 480 + K.spare * wary;
    let burn = ok || dist / v > need;
    if (p.y < cam.y + PILOT.low && ok) burn = true;      // (low in the picture: up, if nothing is over him)
    // a crow about and no flame: the flame is his shield
    if (!burn && w.enemies.some((e) => e.alive && !e.dead && e.hurtful && Math.abs(e.x - p.x) < PILOT.crow && Math.abs(e.y - (p.y + p.h / 2)) < PILOT.crow)) burn = true;
    this.input.axis = Math.abs(dx) > 10 ? Math.sign(dx) : 0;
    this.input.holdT = burn ? hold : 0;
    this.input.hover = !burn;      // (waiting, he keeps his height on short burns: a rhythm of the thumb, no decision each time, so the input does it)
    this.input.boostQueued = 0;
    return true;
  }
  // The witch's spell `squirrel` (hollow.js): the squirrel runs up its tree by itself, and a tap is its leap to the
  // other wall. The bot looks at the next thing above it. Is that on its wall (or an owl come to it), a leap is due
  // before it: where a row of acorns hangs before the thing, the leap that takes them (the plan hangs it where the
  // leap is safe, level.js planHollow); else `near` under the thing, and not before it is past what is on the other
  // wall. A row with no leap due (there and back) a bold one leaps for, if the other wall is free there; a cautious
  // one runs past it. In resin it taps. It leaps at a height (BotInput.leapAt), a thumb's `slip` off: so a leap
  // can come too soon and land on what it has not passed yet, or too late.
  leapUp(w, p) {
    const sp = w.spell, R = p.run, K = sp.K, L = this.skill === 'kid' ? LEAPER.kid : LEAPER.good, bold = this.policy === 'bold';
    this.input.axis = 0;
    if (R.stuck) { this.input.leapAt = null; this.input.boostQueued++; return; }
    if (R.leap) return;
    const head = p.y + p.h, climb = sp.speedAt(p.y) * K.air * K.leap, th = sp.next(p.y - 20);
    const under = climb / 2 + K.arc + K.tall / 2;      // (the leap that takes a row of acorns begins so far under it)
    const row = sp.acorns.find((a) => !a.taken && a.y - under > p.y - 30);
    // (the thumb: off by the same for as long as it means the same leap)
    const slip = (key) => { if (this.slipKey !== key) { this.slipKey = key; this.slipBy = (this.rng.next() + this.rng.next() - 1) * L.slip; } return this.slipBy; };
    // an owl off its stub: away from the wall it has come to
    if (th && th.kind === 'owl' && (th.state === 'fly' || th.state === 'wait')) { this.input.leapAt = th.wall === R.side && th.lo - head < LEAPER.owl ? p.y : null; return; }
    if (th && th.safe && th.safe !== R.side) {
      // a leap is due before it
      let at = th.lo - p.h - L.near - (bold ? 0 : LEAPER.cautious);
      for (const q of sp.things) { if (q.lo > at + climb + p.h) break; if (q !== th && q.wall === -R.side && q.hi > p.y - 60) at = Math.max(at, q.hi - climb + K.pad + 10); }      // (past what is on the other wall)
      if (row && row.y - under < th.lo - p.h - 30) at = row.y - under;
      this.input.leapAt = Math.max(p.y, at + slip(th.y));
      return;
    }
    // nothing due: a row of acorns, there and back
    this.input.leapAt = null;
    if (!row || !bold) return;
    const y0 = row.y - under, there = y0 + climb;
    if (sp.things.some((q) => (q.kind === 'owl' && q.awake && Math.abs(q.y - there) < 700) || (q.wall === -R.side && q.hi > there - 30 && q.lo < there + p.h + 90))) return;
    this.input.leapAt = Math.max(p.y, y0 + slip(row.y));
  }
  // The witch's spell `fairy` (spells.js Catch): the prince is asleep and bounces on by himself, and what is steered is
  // the good fairy's cushion under him. The bot looks where he will come down (the game shows it: her sparkle) and
  // has the cushion go there. He drifts on in his sleep, so it has to every time; under his middle he drifts on as he
  // was, and a little to one side he flies further, slower or back: away from a crow he would fly into, toward a
  // heart he is missing, and (the good ones) along the suns. A kid only keeps up with him and is less exact about
  // where the cushion stops. The wand (the boost): when the cushion will not be under him in time, and, bold,
  // through a crow straight above him on his way up.
  catchHim(w, p) {
    const sp = w.spell, c = sp.cushion, K = sp.K, kid = this.skill === 'kid', bold = this.policy === 'bold';
    const m = sp.mark, land = m ? m.x : p.x, half = K.w / 2;
    // where on the cushion he has to come down to be thrown on with `vx` to the side: so far from its middle (he drifts
    // on the way he is going, and where he comes down adds to that; not out to its very end)
    const way = headed(p, K), off = (vx) => clamp((vx - way * K.drift) / K.aim, -1, 1) * (half - CATCHER.end);
    const T = CATCHER.air;
    let vx = way * K.drift;      // (nothing to aim at: the cushion's middle, and he drifts on)
    // a crow over where he will be thrown: away from it (the nearer side, or the way he is going)
    const crow = w.enemies.find((e) => e.alive && !e.dead && e.hurtful && e.y > c.y + 120 && e.y < c.y + CATCHER.see && Math.abs(e.x + (e.vx || 0) * T * 0.5 - land) < this.s.dodgeRange * (bold ? 0.7 : 1.1));
    if (crow) vx = (land >= crow.x ? 1 : -1) * CATCHER.dodge;
    else {
      const heart = p.hearts < MAX_HEARTS ? w.pickups.find((k) => k.alive && k.kind === 'heart' && k.y > c.y + 100 && k.y < c.y + CATCHER.see) : null;
      const sun = kid ? null : w.pickups.filter((k) => k.alive && k.kind === 'sun' && k.y > c.y + 380 && k.y < c.y + 700).sort((a, b) => Math.abs(a.x - land) - Math.abs(b.x - land))[0];
      const to = heart || sun;
      if (to) vx = clamp((to.x - land) / T, -K.aim, K.aim);
    }
    this.input.catchX = clamp(land - off(vx), -K.lim, K.lim);
    this.input.catchBand = kid ? CATCHER.kid : CATCHER.good;
    this.input.boostQueued = 0;
    if (p.boost >= 1 && p.alive && !p.carried) {
      // the wand: he comes down and the cushion will not make it
      if (m && p.vy < -200 && Math.abs(land - c.x) - half + 30 > 560 * Math.max(0, m.t - this.s.reaction)) this.input.boostQueued = 1;
      // ... or, bold, a crow straight above him on his way up
      else if (bold && p.vy > 300 && w.enemies.some((e) => e.alive && !e.dead && e.hurtful && Math.abs(e.x - p.x) < 70 && e.y - (p.y + p.h) > 40 && e.y - (p.y + p.h) < 300)) this.input.boostQueued = 1;
    }
    return true;
  }
  // On a liana (liana.js): it waits for the flower to turn gold, in the first swing out or a later one, and its thumb is
  // off by as much as whose it is. (Once chosen, chosen.)
  hangOn(p) {
    const l = p.heldBy, K = this.skill === 'kid' ? HANGER.kid : HANGER.good, half = LIANA.period / 2, rad = LIANA.period / (2 * Math.PI);
    this.input.axis = 0; this.input.boostQueued = 0;
    if (this.hungOn === l && this.hungNth === l.holds) return;
    this.hungOn = l; this.hungNth = l.holds;
    const k = this.rng.next() < K.first ? 0 : this.rng.next() < 0.6 ? 1 : 2, mid = (LIANA.ripe[0] + LIANA.ripe[1]) / 2 * rad;
    this.input.letAt = Math.max(0.05, k * half + mid + (this.rng.next() + this.rng.next() - 1) * K.slip * 1.5);
  }
  // A passage laid by hand (figures.js): where he goes for the next thing of its way, which the suns lead to, or null
  // (then he climbs it as he climbs everything). A good player takes the way in all of them but the crow stairs,
  // which is for a bold one; a child takes what comes next, and the way with it where that is the way. What is alive
  // in it he sees where it is: on the way up he keeps beside it until his feet are over it.
  figureAim(w, p, apexLeft, sure, below) {
    const f = w.level.figureAt(p.y);
    if (!f || f.over || this.skill === 'kid' || (f.key === 'crows' && (this.policy !== 'bold' || f.quit))) return null;
    const beside = (h) => (Math.abs(p.x - h.x) > 96 ? p.x : clamp(h.x - Math.sign(h.x || 1) * 112, -230, 230));
    for (const u of w.fields) {
      if (u.fig !== f || p.y > u.top) continue;
      if (Math.abs(p.x - u.x) < 75 && p.y > u.bottom - 20) return { x: u.x, y: u.top, kind: 'side', w: 20 };      // (in it: he lets it carry him)
      if (!f.done.has(u.figWay) && u.bottom - p.y < apexLeft + 100) return { x: u.x, y: u.bottom, kind: 'side', w: 60 };
    }
    // (the next of its way: the highest one under him, or else the lowest one over him; never back to one he has passed)
    let best = null;
    const all = f.key === 'crows' ? w.enemies : w.platforms, last = f.done.size ? Math.max(...f.done) : -1, feet = p.y - (f.key === 'crows' ? 24 : 0), rises = p.vy > 0;
    for (const q of all) {
      if (q.fig !== f || q.figWay == null || q.figWay <= last || q.y < w.cam.y + 20 || !q.alive || q.dead) continue;
      const under = q.y < feet, b = best && best.y < feet;
      if (!best || (rises && q.def && under !== b ? !under && q.y - p.y < apexLeft + sure : under !== b ? under : Math.abs(q.y - best.y) < 60 ? Math.abs(q.x - p.x) < Math.abs(best.x - p.x) : under ? q.y > best.y : q.y < best.y)) best = q;
    }
    if (!best) return null;
    const over = p.y > best.y + (best.def ? 0 : 24);
    if (!best.def && !over && p.vy <= 0 && best.y - p.y < 900 && below && below.left < -20 && below.right > 20) return { x: 0, y: below.y, kind: 'side', w: 40, brave: true };      // (and he lands under the middle for it)
    if (!over && !(p.vy > 0 && best.y - p.y < apexLeft + (best.def ? sure : -50))) return null;
    if (!best.def) return { x: over ? best.x : 0, y: best.y, kind: 'side', w: 40, brave: true };      // (up the middle, between the two sides' crows)
    for (const h of w.enemies) {
      if (h.fig !== f || h.figWay != null || !h.alive || h.dead || p.y > h.y + 24 || (p.x - h.x) * (best.x - h.x) > 0) continue;
      // (it hangs between him and there, and he is not over it: across under it if he is past before his head is up there, else he waits beside it)
      const room = h.y - 40 - (p.y + 232), up = room <= 0 ? 0 : p.vy > 0 && apexLeft > room ? (p.vy - Math.sqrt(p.vy * p.vy - 2 * GRAVITY * room)) / GRAVITY : 9;
      if ((Math.abs(p.x - h.x) + 80) / 520 + this.s.reaction > up) return { x: beside(h), y: best.y, kind: 'side', w: 40, brave: true };
    }
    return { x: best.sweet != null ? best.sweet : best.x, y: best.y, vx: best.vx, kind: best.kind, w: best.w, brave: true };
  }
  step(dt) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = this.s.reaction;
    if (this.rng.next() < this.s.hesitate) return;   // hesitation: keep doing what we did
    const w = this.world, p = w.player, cam = w.cam;
    // The good fairy has him and time stands still: when her bubble waits, it boosts (as soon as it has seen so).
    // Thrown up out of it, it comes down on what the bubble waited under (`home`), as somebody who does nothing
    // would: left to itself it is off at once after something else, and as often as not past everything.
    if (w.held) { this.input.axis = 0; this.input.boostQueued = w.fairyWaits ? 1 : 0; return; }
    // The witch's spell `fairy`: it is the good fairy's cushion that is steered (spells.js Catch).
    if (w.spell && w.spell.cushion) { this.home = null; if (p.alive) this.catchHim(w, p); return; }
    this.input.catchX = null;
    // The witch's spell `squirrel`: the squirrel in its hollow tree, and a tap is its leap (hollow.js).
    if (w.spell && w.spell.inside) { this.home = null; if (p.alive) this.leapUp(w, p); return; }
    this.input.leapAt = null;
    if (this.home) {
      const h = this.home;
      if (!h.landable || p.y < h.y - 500) this.home = null;      // (a landing ends it too: runOne)
      else { const dx = h.x - p.x; this.input.axis = Math.abs(dx) < Math.max(14, h.w / 2 - 12) ? 0 : Math.sign(dx); return; }      // (it steers only when the thing has swayed out from under it)
    }
    if (!p.alive) { this.input.axis = 0; return; }
    // In a spider's web: tap to tear free, as fast as this player taps.
    if (p.hanging) return this.hangOn(p);
    if (p.heldBy) { this.input.axis = 0; this.input.boostQueued++; return; }
    // The witch's spell, the son's flight (spells.js `flight`): no rows to land on, boughs and great webs in his way.
    if (w.spell && w.spell.S.flight && p.fig.rocket && this.fly(w, p)) return;
    // A stork is only worth chasing while it will still be on screen and
    // within reach when we get there; otherwise it is scenery.
    const storkOk = (q) => {
      if (q.kind !== 'stork') return true;
      const dy = q.y - p.y, disc = p.vy * p.vy - 2 * GRAVITY * dy;
      const tl = disc >= 0 ? (p.vy + Math.sqrt(disc)) / GRAVITY : 0.6;
      const ax = q.x + q.vx * tl;
      return Math.abs(ax) < W / 2 - 60 && Math.abs(ax - p.x) < 320;
    };
    const plats = w.platforms.filter((q) => q.landable && q.kind !== 'ground' && q.y > cam.y - 50 && q.y < cam.top + 800 && storkOk(q));
    let above = null, below = null;
    for (const q of plats) {
      if (q.y > p.y + 10 && (!above || q.y < above.y)) above = q;
      if (q.y <= p.y + 10 && q.y > cam.y && (!below || q.y > below.y)) below = q;
    }
    // In a row with two platforms a player aims for the bigger one (a stub
    // next to a ribbon is the optional target, not the route).
    const golden = (q) => q.kind === 'gate' && !q.used && (q.gold === 'in' || (KEEN && !q.gold && !q.exit && !q.leave));      // (and, for a bot that is keen on doors, every door of the endless tower)
    const widest = (ref) => { let best = ref; for (const q of plats) if (Math.abs(q.y - ref.y) <= 40 && (golden(q) || (!golden(best) && q.w > best.w))) best = q; return best; };
    if (above) above = widest(above);
    if (below) below = widest(below);
    const apexLeft = p.vy > 0 ? (p.vy * p.vy) / (2 * GRAVITY) : 0;
    // (how much over the top of his bounce something may be that he still aims for: with a bounce that is always the
    // same it hardly matters; with his momentum, flow.js `momentum`, it changes, and he goes by the golden lines, which
    // are only on what he gets over)
    const sure = w.momentum ? -w.momentum.sure : 60;
    let target = p.vy > 0 ? (above && above.y - p.y < apexLeft + sure ? above : (below || above)) : (below || above);
    if (target && target.kind === 'swing' && target.y > p.y) target = { x: p.x < 0 ? -195 : 195, y: target.y, kind: 'side' };
    // The rest's floor (the endless tower's wave, flow.js `wave`): what lies on it is what a player goes for, a
    // heart he is missing or a lantern when a charge is gone. While the floor is the next thing under him or over
    // him, the bot comes down on it where its gift is, and goes on once it has it.
    // (And so on a floor of the witch's spell's sub-stage, spells.js: `pad`, the lantern that fills the rocket's tank.)
    const gifted = (q) => q.rest || q.pad;
    const floor = (below && gifted(below) && below) || (above && gifted(above) && above.y - p.y < apexLeft + sure && above) || null;
    if (floor) {
      const gift = w.pickups.find((k) => k.alive && gifted(k) && Math.abs(k.y - floor.y - 98) < 40);
      if (gift && (gift.kind === 'heart' ? p.hearts < MAX_HEARTS : p.boost < BOOST_CHARGES - 0.5)) target = { x: gift.x, y: floor.y, kind: 'gift', w: 60 };
    }
    const figure = FLOW.figures && w.flow && !(target && target.kind === 'gift') ? this.figureAim(w, p, apexLeft, sure, below) : null;
    if (figure) target = figure;
    // A liana he comes by on the way up (liana.js): a good player goes for one that is not far to the side.
    if (!figure && p.vy > 300 && this.skill !== 'kid' && !(target && target.kind === 'gift')) {
      const l = w.fields.find((u) => u.kind === 'liana' && u.alive && !u.fig && u.rest <= 0 && !u.rider && p.y < u.top - 30 && u.bottom + 40 - p.y < apexLeft && Math.abs(u.x - p.x) < HANGER.good.goes);
      if (l) target = { x: l.x, y: l.top, kind: 'side', w: 40 };
    }
    // The witch's spell (spells.js: the son's chase): the next row is a rocket's hop above and often at a side. On
    // the row below a pilot first gets under it, as far as that row reaches (`lineUp`: how far he is off), and
    // flies then.
    let lineUp = 0;
    if (w.spell && above && below && target === below && above.y - below.y > 700) {
      const ax = clamp(above.x, below.left + 30, below.right - 30);
      lineUp = Math.max(0, Math.abs(above.x - p.x) - above.w / 2);
      if (Math.abs(above.x - ax) < Math.abs(above.x - target.x)) target = { x: ax, y: below.y, kind: 'side', w: 60 };
    }
    // The witch's spell `frog` (spells.js): the next row is beyond his leap, and his tongue takes him up to it once
    // he is under it. On the way up a player steers under it; coming down without it he steers back as ever. He
    // flicks the tongue as soon as it would stick to something higher than what he leapt from.
    if (p.fig.tongue && w.spell && !p.tongue && p.state !== 'bouncing') {
      const at = w.tongueTarget(p);
      if (at && (!below || at.on.y > below.y + 40) && p.boost >= 1 && p.boostCooldown <= 0) this.input.boostQueued++;
      else if (above && p.vy > 0 && above.y - p.y > apexLeft + 20 && !(target && target.kind === 'gift')) {
        const ax = clamp(p.x, above.left + 70, above.right - 70);
        if (Math.abs(ax - p.x) > 20) target = { x: ax, y: above.y, kind: 'side', w: 40 };
      }
    }
    let axis = 0;
    if (target) {
      // a drifting cloud: aim where it will be when we come down on it
      let aimX = target.def && target.def.willow && this.skill !== 'kid' ? target.sweet : target.x;      // (a willow rod, willow.js: far out on it)
      if (target.vx) {
        const dy = target.y - p.y, disc = p.vy * p.vy - 2 * GRAVITY * dy;
        const tl = disc >= 0 ? (p.vy + Math.sqrt(disc)) / GRAVITY : 0.6;
        aimX = target.x + target.vx * tl;
      }
      let dx = aimX - p.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
      if (figure) dx -= Math.sign(p.vx) * p.vx * p.vx / 7600 + p.vx * 0.05;      // (he lets go in time to stop over it)
      if (Math.abs(dx) > 16) axis = dx > 0 ? 1 : -1;
    }
    // Under a plank swing (solid from below) on the way down or crouched:
    // step out from under it, as far as the platform below reaches. Without
    // this the bot could bounce into a plank's edge for ever.
    if (p.vy <= 0 && below) {
      const lid = plats.find((q) => q.kind === 'swing' && q.y > p.y + 150 && q.y - p.y < 700 && p.x + 34 > q.left && p.x - 34 < q.right);
      if (lid) {
        const dir = p.x < lid.x ? -1 : 1, out = dir < 0 ? lid.left - 40 : lid.right + 40;
        if (out > below.left + 14 && out < below.right - 14) axis = dir;
      }
    }
    // A power-up within reach on the way up: worth leaving the line for, as
    // long as there is time to get under it before its height is passed.
    if (p.vy > 200 && !figure) {
      for (const k of w.pickups) {
        if (!k.alive || k.kind !== 'power') continue;
        const dy = k.y - (p.y + 110);
        if (dy < -60 || dy > apexLeft) continue;
        let dx = k.x - p.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
        const tUp = dy <= 0 ? 0.1 : (p.vy - Math.sqrt(Math.max(0, p.vy * p.vy - 2 * GRAVITY * dy))) / GRAVITY;
        if (Math.abs(dx) > 30 + 480 * (tUp + 0.25)) continue;
        if (Math.abs(dx) > 16) axis = dx > 0 ? 1 : -1;
        break;
      }
    }
    // A flock streaming above: boost when the birds are just overhead.
    const flock = w.enemies.find((e) => e.kind === 'flock' && e.alive && e.blocking);
    if (flock && p.y + 216 < flock.top && p.vy > 250 && p.boost >= 1 && p.boostCooldown <= 0 && !p.shielded && !p.hidden) {   // under the cloak he slips through anyway
      const toBirds = flock.bottom - (p.y + 216);
      if (toBirds < 200 && toBirds > -40) this.input.boostQueued++;
    }
    // Enemies in the way: within dodgeRange horizontally and in the body's vertical path.
    let threat = null;
    const fearless = p.power === 'star', unseen = p.hidden;
    for (const e of w.enemies) {
      if (!e.alive || e.dead || fearless || (figure && figure.brave && e.fig)) continue;
      if (unseen && e.kind !== 'lightning') continue;
      if (e.kind === 'web') {
        // A web his head will pass through on the way up: a bold player with
        // a charge boosts through it (the punch below), anyone else steers
        // out from under it, toward the room, and lands on the ledge from above.
        if (e.torn || p.vy <= 0 || e.great) continue;      // (a great web between the trees is the pilot's, above)
        const head = p.y + 200, inward = (p.x - e.face) * e.dir;
        if (head > e.topY || e.topY - e.h - head > apexLeft || inward > e.w + 30 || inward < -40) continue;
        if (!threat) threat = { e, dx: -e.dir, dy: Math.max(1, e.y - (p.y + 110)) };
        continue;
      }
      let dx = e.x - p.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
      if (e.kind === 'lightning') {
        // keep out of the column while the storm cloud charges or strikes
        const body = p.y + 110, under = body < e.y && body > e.y - 480;
        if (e.phase !== 'calm' && under && Math.abs(dx) < 90) { if (!threat) threat = { e, dx: dx || 1, dy: e.y - body }; }
        continue;
      }
      if (e.kind === 'flask') {
        // A flask in the air: a player sees its arc, and where it will come down. If that is where we are, step
        // away from that spot in time (and if it is right on us, toward where it came from: it flies on the other way).
        const up = e.y - (p.y + 110), disc = e.vy * e.vy + 2 * IMP.gravity * up;
        if (up > -60 && disc >= 0) {
          const tl = (e.vy + Math.sqrt(disc)) / IMP.gravity, off = e.x + e.vx * tl - p.x;
          if (tl < 1.3 && Math.abs(off) < 90 && !threat) threat = { e, dx: Math.abs(off) > 8 ? off : e.vx || 1, dy: Math.max(1, up), noPunch: true };
        }
        continue;
      }
      if (e.kind === 'witch' && w.flow && (e.phase === 'aim' || e.phase === 'dive')) {
        // The endless tower's witch (flow.js) is seen to take aim, hovering at the edge, and dives in a straight
        // line. A player gets out from under her while she hovers; and of her dive he sees where it goes: if it
        // comes close to where he will be, he steers away from that spot (a bold one with a charge boosts into her).
        const up = e.y - (p.y + 110);
        if (e.phase === 'aim') { if (up > 0 && up < 900 && Math.abs(dx) < 300 && !threat) threat = { e, dx, dy: up, noPunch: true }; continue; }
        const vx = e.vx - p.vx, vy = e.vy - p.vy, v2 = vx * vx + vy * vy || 1;
        const tc = clamp(-(dx * vx + up * vy) / v2, 0, 0.9), cx = dx + vx * tc, cy = up + vy * tc;
        if (Math.hypot(cx, cy) < 150 && (!threat || Math.abs(up) < Math.abs(threat.dy))) threat = { e, dx: Math.abs(cx) > 8 ? cx : e.vx || 1, dy: up, noPunch: Math.abs(dx) > 150 };
        continue;
      }
      if (e.kind === 'pot') {
        // a falling pot above us within its column: step aside
        const body = p.y + 110, dy = e.y - body;
        if (e.state === 'fall' && Math.abs(dx) < 70 && dy > -120 && dy < 700) { if (!threat) threat = { e, dx: dx || 1, dy }; }
        continue;
      }
      if (e.kind === 'grabber') {
        // A guard peeking or grabbing from a window: once the helmet is up the
        // arm comes within half a second, so step away from the window, unless
        // we are about to land on a branch on that side (the landing counts
        // more than a heart). Punch only an arm that is really out.
        if (!((e.state === 'peek' && e.stateT > 0.1) || e.state === 'grab')) continue;
        const body = p.y + 110, dy = e.armY - body, inward = (p.x - e.win.x) * e.dir;
        if (Math.abs(dy) > 180 || inward < -60 || inward > e.reach + 80) continue;
        if (target && p.vy < 0 && target.kind === (e.win.side === 'L' ? 'branchL' : 'branchR') && Math.abs(target.y - e.armY) < 260) continue;
        let wx = e.win.x - p.x; if (wx > W / 2) wx -= W; else if (wx < -W / 2) wx += W;
        if (!threat) threat = { e, dx: wx || -e.dir, dy, noPunch: !e.hurtful };
        continue;
      }
      // a ghost fading in will be there in a moment: a player sees that and
      // keeps clear (and does not waste a boost on what is not there yet)
      if (e.kind === 'broom' && (!target || e.platform !== target)) continue;      // a broom takes no heart: nothing to keep clear of, unless it is on the ledge he lands on
      const levelled = e.kind === 'guard' && e.soft && e.state === 'windup';      // (the endless tower's guard, flow.js: his halberd levelled, he thrusts at whoever comes before it; the boost knocks him out as he stands)
      const dropping = e.kind === 'bat' && e.soft && (e.state === 'drop' || (e.state === 'swoop' && !e.hurtful));      // (the endless tower's bat has let go: its pass is coming)
      const coming = levelled || dropping || (e.kind === 'ghost' && e.state === 'in') || (e.kind === 'wisp' && e.state === 'notice') || (e.kind === 'snapper' && e.state === 'stir') || (e.kind === 'cuckoo' && e.state === 'tick');      // (a wisp that has seen him will be after him in a moment, a plant that stirs will be open, a clock that ticks has its bird out)
      if ((!e.hurtful && !coming) || e.phase === 'warn') continue;
      const dy = e.y - (p.y + 110);
      const ahead = p.vy > 0 ? (dy > -80 && dy < 360) : (dy < 80 && dy > -360);
      if (Math.abs(dx) < this.s.dodgeRange && ahead) { if (!threat || Math.abs(dy) < Math.abs(threat.dy)) threat = { e, dx, dy, noPunch: coming && !levelled }; }
    }
    if (threat) {
      const e = threat.e;
      // (where lanterns are scarce, flow.js `lantern`, he keeps his last charge for a fall and punches with a spare one)
      const spare = p.world.level.flow && FLOW.lantern && FLOW.lantern.rows === 0 ? 2 : 1;
      const canPunch = this.policy === 'bold' && !threat.noPunch && p.boost >= spare && p.vy > -200 && threat.dy > 0 && threat.dy < 300;
      const prickly = e.kind === 'hedgehog';
      const bites = e.kind === 'snapper';
      const pecks = e.kind === 'cuckoo';
      if ((e.kind === 'squirrel' || e.kind === 'guard' || e.kind === 'cat' || (prickly && !canPunch) || bites || pecks || e.kind === 'broom') && target && e.platform === target) {
        // A squirrel on the branch we are landing on: a bold player stomps it
        // (aim at it while falling from above), a cautious one lands on the
        // far end of the branch instead of fleeing the platform altogether.
        if (this.policy === 'bold' && !prickly && !bites && !pecks && p.vy < 0 && p.y > e.y + 10) axis = e.x > p.x + 8 ? 1 : e.x < p.x - 8 ? -1 : 0;
        else {
          const away = e.x > target.x ? target.left + 30 : target.right - 30;
          let dx = away - p.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
          axis = Math.abs(dx) > 12 ? (dx > 0 ? 1 : -1) : 0;
        }
      } else if (canPunch) this.input.boostQueued++;
      else axis = threat.dx > 0 ? -1 : 1;               // steer away
    }
    // Something to stand on below and the next thing above it out of the reach of what that gives (a bow throws
    // further than a branch): the first tower's lesson in the boost (lessons.js). A bounce will never do, so the
    // boost near the top of one.
    const reachOf = (q) => { const v = q.def.bounce || JUMP_VY; return v * v / (2 * GRAVITY); };
    const stuck = p.vy > 0 && p.vy < 500 && above && below && above.y - below.y > reachOf(below) + 40 && above.y - p.y > apexLeft + 40;
    if (this.input.rocket && w.spell) {
      // The witch's spell (spells.js: the son's chase, its rows a rocket's hop apart; a landing fills his tank).
      // A pilot lights the rocket on the way up from a row, once he is about under the next one, and holds it
      // for as long as the hop takes, and a little longer the slower he is: once from a landing, and a bold one
      // flies on past a row while that leaves him a charge to come down with. With nothing under him in the
      // picture he burns for the next row above, whatever is in the tank; coming down beside what he aims for
      // he burns to buy the time to get over it.
      const free = this.input.holdT <= 0 && p.boost > 0.05, slack = this.s.reaction * 1.2;
      if (p.landedOn) this.hopped = false;
      const far = above && above.y - p.y > apexLeft + 40, hop = far ? burnFor(p, above.y + 90 - p.y) + slack : 0;
      if (free && far && p.vy > 200 && !(target && target.kind === 'gift') && (!this.hopped ? lineUp < 260 : this.policy === 'bold' && p.boost - hop / p.fig.rocket.burn >= 1)) { this.input.holdT = hop; this.hopped = true; }
      else if (free && far && !below && p.vy < 500) this.input.holdT = hop;
      else if (free && !far && p.vy < -200 && below && target === below) {
        let dx = below.x - p.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
        const dy = p.y - below.y, tl = (p.vy + Math.sqrt(p.vy * p.vy + 2 * GRAVITY * dy)) / GRAVITY;
        if (Math.abs(dx) - below.w / 2 > 440 * Math.max(0, tl) + 10) this.input.holdT = 0.3;
      }
    } else if (this.input.rocket) {
      // With the lord's rocket (it is no sudden push: it has to be lit in time, and it can hold him in the air).
      // Save a fall: nothing landable below in view, and he has begun to come down.
      if (p.vy < -60 && p.boost >= 0.5 && !below && this.input.holdT <= 0) this.input.boostQueued++;
      // Coming down beside what he aims for, too far off to steer onto it in the time left: a burn buys the time.
      else if (p.vy < -200 && p.boost >= 0.5 && below && target === below && this.input.holdT <= 0) {
        let dx = below.x - p.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
        const dy = p.y - below.y, tl = (p.vy + Math.sqrt(p.vy * p.vy + 2 * GRAVITY * dy)) / GRAVITY;      // (vy is negative: the time until he is down at its height)
        if (Math.abs(dx) - below.w / 2 > 440 * Math.max(0, tl) + 10) this.input.boostQueued++;
      }
      // Reach a platform that is just out of bounce range.
      if (p.vy > 0 && p.vy < 500 && above && !below && above.y - p.y > apexLeft + 40 && p.boost >= 0.5 && this.input.holdT <= 0) this.input.boostQueued++;
      if (stuck && p.boost >= 0.5 && this.input.holdT <= 0) this.input.boostQueued++;
    } else {
      // Save a fall: nothing landable below in view.
      if (p.vy < -300 && p.boost >= 1 && !below && p.boostCooldown <= 0) this.input.boostQueued++;
      // Reach a platform that is just out of bounce range.
      if (p.vy > 0 && p.vy < 500 && above && !below && above.y - p.y > apexLeft + 40 && p.boost >= 1) this.input.boostQueued++;
      if (stuck && p.boost >= 1 && p.boostCooldown <= 0) this.input.boostQueued++;
    }
    this.input.axis = axis;
  }
}

function makeWorld(input) {
  const art = makeWorld.art || (makeWorld.art = buildAllArt());
  return new World({ art, input, best: 0 });
}

export function runOne({ seed = 1, skill = 'good', policy = 'bold', cap = 1500, maxTime = 900, startM = 0, place = 'outside', gates = true, vaults = true, stages = false, lives = null, who = 'prince', watch = null } = {}) {      // (`watch`: called after every step with the world, the run's numbers so far and its clock: for whoever looks into a run)
  const input = new BotInput();
  const world = makeWorld(input);
  world.who = who;                  // who climbs: 'prince', or 'lord' with his rocket (player.js FIGURES)
  input.rocket = who === 'lord';
  world.level.gates = gates;        // false: the tower without gates between outside and inside (the baseline)
  world.level.vaults = vaults;      // false: the tower without treasuries (the baseline before them)
  if (stages) world.route = { ...STAGES, lives: lives == null ? STAGES.lives : lives };   // the tower in stages (stages.js); `lives`: another number of them than the game's (Infinity: he goes on for ever)
  else world.endlessLives = lives == null ? 1 : lives;      // the endless tower is measured by one life (how far a life gets: the baselines); `lives`: so many, with the good fairy who brings him back (the game has FAIRY.lives)
  world.reset(seed, place);
  if (startM) startAt(world, startM);
  world.start();
  const bot = new Bot(world, input, skill, policy, new RNG(seed * 7919 + 13));
  const stats = { seed, startM, height: 0, climb: 0, cause: null, time: 0, hits: {}, hitsByBand: {}, hitsByBandKind: {}, hearts: 0, lanterns: 0, boosts: 0, stomps: 0, punches: 0, chains: 0, chains3: 0, chainMost: 0, edges: 0, unseenHeld: 0, unseenLip: 0, unseenDeep: 0, unseenPassed: 0, unseenSame: 0, hitsByPhase: [0, 0, 0, 0, 0, 0], hitsIntro: {}, hitsRest: {}, restHearts: 0, restLanterns: 0, restTaken: 0, rooms: 0, roomsLeft: 0, roomLen: 0, roomMin: Infinity, roomMax: 0, roomM: 0, roomHits: 0, roomKinds: {}, witches: 0, scissors: 0, cuts: 0, cutAt: [], fellAfterCut: 0, powers: {}, powerSpawns: 0, powerTime: 0, suns: 0, deathPower: null, flocks: 0, flockPass: 0, flockTurn: 0, fellAtFlock: 0, webCatch: 0, webFree: 0, webBite: 0, webPunch: 0, gates: 0, darks: 0, vaultDoors: 0, vaults: 0, vaultSuns: 0, vaultSunsOf: 0, vaultHearts: 0, vaultTime: 0, vaultMaxTime: 0, chests: 0, rescues: 0, magpies: 0, magpieTook: 0, magpieCaught: 0, magpieBack: 0, magpieNests: 0, magpieLost: 0, hogFlips: 0, hogSprings: 0, gargWakes: 0, gargBroken: 0, apprentices: 0, apprenticeDown: 0, wispWakes: 0, wispOut: 0, flasks: 0, impDown: 0, gingerFright: 0, gingerCaught: 0, snapSprings: 0, cuckooSprings: 0, broomShoves: 0, broomDowns: 0, fellAfterBroom: 0, lastBroom: -9, starDusts: 0 };
  const band = () => Math.floor(world.climbM / 100) * 100;      // (by what he has climbed: in stages that is not the height he is at)
  const origHurt = world.onPlayerHurt.bind(world);
  world.onPlayerHurt = (pl, src) => { const k = src.kind || 'unknown'; stats.hits[k] = (stats.hits[k] || 0) + 1; const b = band(); stats.hitsByBand[b] = (stats.hitsByBand[b] || 0) + 1; const bk = stats.hitsByBandKind[b] || (stats.hitsByBandKind[b] = {}); bk[k] = (bk[k] || 0) + 1; if (!(world.level.legs && world.level.spell)) { const ph = world.level.sixthAt(pl.y);      // (a room behind a door has its own stretches; in legs, flow.js, a game of the witch's is no stretch's: not counted here)
    stats.hitsByPhase[ph]++; if (ph === 0 || ph === 5) { const o = ph ? stats.hitsRest : stats.hitsIntro; o[k] = (o[k] || 0) + 1; } } if (world.level.visit) stats.roomHits++; origHurt(pl, src); };
  const origCollect = world.collect.bind(world);
  world.collect = (k) => { if (k.kind === 'heart') stats.hearts++; if (k.kind === 'lantern') stats.lanterns++; if (k.rest) stats.restTaken++; origCollect(k); };
  world.onRest = (k) => { if (k.kind === 'heart') stats.restHearts++; else stats.restLanterns++; };
  const origBoost = world.onPlayerBoost.bind(world);
  world.onPlayerBoost = (pl) => { stats.boosts++; origBoost(pl); };
  const origStomp = world.onPlayerStomp.bind(world);
  world.onPlayerStomp = (pl, e) => { stats.stomps++; origStomp(pl, e); };
  world.onChain = (pl, n) => { if (n === 2) stats.chains++; else if (n === 3) stats.chains3++; if (n > stats.chainMost) stats.chainMost = n; };      // (the endless tower's chains, flow.js: two in a row with no landing between, three, the longest)
  stats.swing = [0, 0, 0, 0, 0]; stats.swingMid = 0; stats.swingOf = 0;      // (his momentum, flow.js `momentum`: landings by the steps he had after them, those in a middle, all that counted)
  world.onMomentum = (pl, p, mid) => { stats.swing[pl.momentum]++; stats.swingOf++; if (mid) stats.swingMid++; };
  // the willow rods (willow.js): how often one threw him, and how often with all it has
  stats.willow = { n: 0, far: 0 };
  { const on = world.onWillow.bind(world); world.onWillow = (pl, p) => { stats.willow.n++; on(pl, p); if (pl.vy > 2100) stats.willow.far++; }; }
  // the lianas (liana.js): how often he took hold of one, was thrown by it, and the seconds on them
  stats.liana = { held: 0, thrown: 0, t: 0 };
  { const hold = world.onLianaHold.bind(world), go = world.onLianaLet.bind(world); world.onLianaHold = (pl, l) => { stats.liana.held++; hold(pl, l); }; world.onLianaLet = (pl, l, good) => { if (good) stats.liana.thrown++; stats.liana.t += l.t; go(pl, l, good); }; }
  // the passages laid by hand (figures.js): how often one was come to, got through, and taken in one go, the seconds and
  // hits in it, and lives lost in it
  stats.figs = {};
  const figAt = () => (world.level.figs.length ? world.level.figureAt(world.player.y) : null), figOf = (f) => stats.figs[f.key] || (stats.figs[f.key] = { met: 0, over: 0, clean: 0, t: 0, hits: 0, lost: 0 });
  { const land = world.onPlayerLand.bind(world); world.onPlayerLand = (pl, q) => { if (q.figNet && q.fig.key === 'crows') q.fig.quit = true; land(pl, q); }; }      // (off the crows: he goes on by the ribbons)
  world.onFigure = (f) => { const o = figOf(f); o.over++; if (f.clean) o.clean++; };
  { const hurt = world.onPlayerHurt; world.onPlayerHurt = (pl, src) => { const f = figAt(); if (f) figOf(f).hits++; hurt(pl, src); }; }
  { const die = world.onPlayerDie.bind(world); world.onPlayerDie = (pl, cause) => { const f = world.level.figs.find((q) => pl.maxY >= q.from && !q.over && pl.maxY <= q.to + 700); if (f && !world.level.place.inside) figOf(f).lost++; die(pl, cause); }; }
  world.onEdge = () => { stats.edges++; };      // (a landing an edge forgave, flow.js `edge`)
  // landings out of sight (config.js FALL_LINE): with the rule off, held under the picture's bottom edge (by how much); with it on, passed through
  let lastOn = null; const origLand = world.onPlayerLand.bind(world); world.onPlayerLand = (pl, p) => { lastOn = p; origLand(pl, p); };
  world.onUnseen = (pl, p, held) => { if (p === lastOn) stats.unseenSame++; if (!held) { stats.unseenPassed++; return; } const d = world.cam.y - p.y; stats.unseenHeld++; if (d > FALL_LINE.lip) stats.unseenLip++; if (d > PLAYER_H / 2) stats.unseenDeep++; };
  if (world.onBoostPunch) { const o = world.onBoostPunch.bind(world); world.onBoostPunch = (pl, e) => { stats.punches++; o(pl, e); }; }
  world.onPowerStart = (pl, kind) => { stats.powers[kind] = (stats.powers[kind] || 0) + 1; };
  const origPass = world.onFlockPass.bind(world), origTurn = world.onFlockTurn.bind(world);
  world.onFlockPass = (pl, e) => { stats.flockPass++; origPass(pl, e); };
  world.onFlockTurn = (pl, e) => { stats.flockTurn++; origTurn(pl, e); };
  const origWebCatch = world.onWebCatch.bind(world), origWebTear = world.onWebTear.bind(world), origWebBite = world.onWebBite.bind(world);
  world.onWebCatch = (pl, e) => { stats.webCatch++; origWebCatch(pl, e); };
  world.onWebTear = (pl, e, punched) => { if (punched) stats.webPunch++; else stats.webFree++; origWebTear(pl, e, punched); };
  world.onWebBite = (pl, e) => { stats.webBite++; origWebBite(pl, e); };
  world.onGatePass = () => { stats.gates++; };
  // the endless tower's rooms (flow.js `visit`): how many he went into, which, and how long each was
  world.onVisit = (pl, room) => { stats.rooms++; stats.roomKinds[room.key] = (stats.roomKinds[room.key] || 0) + 1; };
  world.onVisitLeft = (pl, room, len) => { stats.roomsLeft++; stats.roomLen += len; stats.roomM += len; stats.roomMin = Math.min(stats.roomMin, len); stats.roomMax = Math.max(stats.roomMax, len); };
  world.onDark = () => { stats.darks++; };
  world.onVaultEnter = (pl, room) => { stats.vaults++; stats.vaultSunsOf += room.suns; };
  world.onVaultLeave = (pl, got) => { stats.vaultSuns += got.suns; stats.vaultHearts += Math.max(0, got.hearts); stats.vaultTime += got.time; stats.vaultMaxTime = Math.max(stats.vaultMaxTime, got.time); };
  world.onChest = () => { stats.chests++; };
  world.onRescue = () => { stats.rescues++; };
  // the magpie: she came, what she took, how often she was caught and what came back, her nests, what she got away with
  const origCall = world.onMagpieCall.bind(world), origSteal = world.onMagpieSteal.bind(world), origCaught = world.onMagpieCaught.bind(world), origNest = world.onMagpieNest.bind(world);
  world.onMagpieCall = (e) => { stats.magpies++; origCall(e); };
  world.onMagpieSteal = (e, sun) => { stats.magpieTook++; origSteal(e, sun); };
  world.onMagpieCaught = (e, loot) => { stats.magpieCaught++; stats.magpieBack += 2 * loot; origCaught(e, loot); };
  world.onMagpieNest = (e, b, loot) => { stats.magpieNests++; origNest(e, b, loot); };
  world.onMagpieGone = (e, loot) => { stats.magpieLost += loot; };
  // the hedgehog: thrown on his back, bounced on
  const origFlip = world.onHedgehogFlip.bind(world), origSpring = world.onHedgehogSpring.bind(world);
  world.onHedgehogFlip = (e) => { stats.hogFlips++; origFlip(e); };
  world.onHedgehogSpring = (pl, e) => { stats.hogSprings++; origSpring(pl, e); };
  // the living gargoyle: how often one woke, and how often one was broken
  const origWake = world.onGargoyleWake.bind(world), origBreak = world.onGargoyleBreak.bind(world);
  world.onGargoyleWake = (e) => { stats.gargWakes++; origWake(e); };
  world.onGargoyleBreak = (e) => { stats.gargBroken++; origBreak(e); };
  // the witch's apprentice: how often she came, and how often she was sent tumbling
  const origCome = world.onApprenticeCome.bind(world), origDown = world.onApprenticeDown.bind(world);
  world.onApprenticeCome = (e) => { stats.apprentices++; origCome(e); };
  world.onApprenticeDown = (e) => { stats.apprenticeDown++; origDown(e); };
  // the will-o'-the-wisp: how often one woke, and how often one was put out
  const origWisp = world.onWispWake.bind(world), origWispOut = world.onWispOut.bind(world);
  world.onWispWake = (e) => { stats.wispWakes++; origWisp(e); };
  world.onWispOut = (e) => { stats.wispOut++; origWispOut(e); };
  // the imp: the flasks he threw, and how often one was knocked off his seat
  const origThrow = world.onImpThrow.bind(world), origImpDown = world.onImpDown.bind(world);
  world.onImpThrow = (e) => { stats.flasks++; origThrow(e); };
  world.onImpDown = (e) => { stats.impDown++; origImpDown(e); };
  // the gingerbread man: how often one took fright, and how often one was caught
  const origFright = world.onGingerFright.bind(world), origGinger = world.onGingerCaught.bind(world);
  world.onGingerFright = (e) => { stats.gingerFright++; origFright(e); };
  world.onGingerCaught = (e) => { stats.gingerCaught++; origGinger(e); };
  world.onSnapperSpring = () => { stats.snapSprings++; };      // the snapping plant: how often one was bounced on
  world.onCuckooSpring = () => { stats.cuckooSprings++; };      // the parlour's cuckoo: how often one was a springboard
  world.onBroomShove = () => { stats.broomShoves++; stats.lastBroom = world.time; };      // the potion room's broom: how often it swept him aside
  { const down = world.onBroomDown.bind(world); world.onBroomDown = (e) => { down(e); stats.broomDowns++; }; }
  { const dust = world.onStarDust.bind(world); world.onStarDust = (e) => { dust(e); stats.starDusts++; }; }      // the observatory's star sprite: how often one was burst
  const seenDoors = new Set();
  const seenPowers = new Set();
  const origCut = world.cutBraid.bind(world);
  world.cutBraid = (ly, bx, y) => { stats.cuts++; stats.cutAt.push(world.player.maxY); origCut(ly, bx, y); };
  let t = 0, witchSeen = 0, scissorsSeen = 0, flockSeen = 0;
  // stages: how far he got, how long each took, where and why he went on from a door
  stats.stage = stages ? 1 : 0; stats.stageTimes = {}; stats.retriesByStage = {}; stats.retryCauses = {}; stats.retries = 0;
  let stageT0 = 0;
  world.onStage = (pl, st) => { stats.stageTimes[st.n] = t - stageT0; stageT0 = t; stats.stage = st.n + 1; };
  world.onRetry = (pl, st, cause) => { const k = st.n + 1; stats.retries++; stats.retriesByStage[k] = (stats.retriesByStage[k] || 0) + 1; stats.retryCauses[cause] = (stats.retryCauses[cause] || 0) + 1; };
  // with lives: how often the good fairy brought him back, after what, at what height, over what her bubble
  // waited; and how often a life she had brought was lost again within 3 s of the bubble's bursting
  stats.fairy = 0; stats.fairyCauses = {}; stats.fairyAt = []; stats.fairyOn = {}; stats.fairyAgain = 0;
  let letGoAt = -9;
  world.onFairy = (pl, to, cause, free) => { bot.home = to; if (free) { stats.freeFalls = (stats.freeFalls || 0) + 1; return; } stats.fairy++; stats.fairyCauses[cause] = (stats.fairyCauses[cause] || 0) + 1; stats.fairyAt.push(world.climbM); stats.fairyOn[to.kind] = (stats.fairyOn[to.kind] || 0) + 1; };
  { const end = world.onCarryEnd.bind(world); world.onCarryEnd = (pl) => { if (world.fairy.busy) letGoAt = t; end(pl); }; }
  { const land = world.onPlayerLand.bind(world); world.onPlayerLand = (pl, q) => { bot.home = null; land(pl, q); }; }      // (down again after her bubble: it plays on)
  { const die = world.onPlayerDie.bind(world); world.onPlayerDie = (pl, cause) => { if (t - letGoAt < 3) stats.fairyAgain++; die(pl, cause); }; }
  // towers: he lands on Rapunzel's balcony, and (no scene here) is at the next tower's foot at once
  // (in the endless tower her balcony is a top on the way, flow.js `top`: the witch makes the tower higher at
  // once, and he is on the floor under it and climbs on; counted: at which heights, and what she gave)
  stats.towers = 0; stats.tops = []; stats.topLives = 0; stats.topHearts = 0; stats.topOnly = 0; stats.topSuns = 0;
  let topDue = false;
  world.onTop = () => { topDue = true; };
  world.onTopGift = (pl, gift) => { stats.tops.push(Math.round(gift.y / 100)); stats.topLives += gift.life; if (gift.hearts) stats.topHearts++; if (gift.only) stats.topOnly++; if (gift.suns) stats.topSuns++; };
  // the witch's spells (spells.js): how many were cast, how many of their sub-stages were climbed to the end, how long
  // one took, and what it cost: hits, lives the good fairy gave back, the runs that ended in one
  stats.spells = 0; stats.spellsDone = 0; stats.spellTime = 0; stats.spellHits = 0; stats.spellFairy = 0; stats.spellM = 0;
  let spellT0 = 0;
  stats.spellsFrog = 0; stats.spellsSon = 0; stats.spellsFairy = 0; stats.catches = 0; stats.misses = 0;
  stats.spellsSquirrel = 0; stats.leaps = 0; stats.acorns = 0; stats.stucks = 0;      // (the squirrel's: its leaps, the acorns it took, how often resin held it)
  world.onLeap = () => { stats.leaps++; }; world.onAcorn = () => { stats.acorns++; }; world.onStuck = () => { stats.stucks++; };
  world.onSpell = (pl, kind, plan) => { stats.spells++; stats[kind === 'frog' ? 'spellsFrog' : kind === 'fairy' ? 'spellsFairy' : kind === 'squirrel' ? 'spellsSquirrel' : 'spellsSon']++; spellT0 = t; stats.spellM += (plan.to - plan.from) / 100; };
  world.onCatch = () => { stats.catches++; };
  world.onMiss = () => { stats.misses++; };
  world.onSpellEnd = () => { stats.spellsDone++; stats.spellTime += t - spellT0; };
  { const hurt = world.onPlayerHurt; world.onPlayerHurt = (pl, src) => { if (world.spell) stats.spellHits++; hurt(pl, src); }; }
  { const fairy = world.onFairy; world.onFairy = (pl, to, cause, free) => { if (world.spell) stats.spellFairy++; fairy(pl, to, cause, free); }; }
  while (!world.over && t < maxTime && world.climbM < cap) {
    bot.step(STEP);
    input.tick(STEP, world.player);
    world.update(STEP);
    t += STEP;
    if (world.level.figs.length) { const f = figAt(); if (f && !f.over) { const o = figOf(f); if (!f.met) { f.met = true; o.met++; } o.t += STEP; } }
    if (watch) watch(world, stats, t);
    if (topDue) { topDue = false; if (world.route) { stats.towers++; world.nextTower(); world.start(); } else world.passTop(); }
    if (world.player.power) stats.powerTime += STEP;
    for (const k of world.pickups) if (k.kind === 'power' && !seenPowers.has(k.id)) { seenPowers.add(k.id); if (k.y <= world.player.maxY + 1400) stats.powerSpawns++; else seenPowers.delete(k.id); }
    for (const q of world.platforms) if (q.kind === 'gate' && q.gold === 'in' && !seenDoors.has(q.id) && q.y < world.player.maxY + 500) { seenDoors.add(q.id); stats.vaultDoors++; }
    const wc = world.enemies.filter((e) => e.kind === 'witch').length;
    if (wc > witchSeen) stats.witches++;
    witchSeen = wc;
    const fc = world.enemies.filter((e) => e.kind === 'flock').length;
    if (fc > flockSeen) stats.flocks++;
    flockSeen = fc;
    const sc = world.enemies.filter((e) => e.kind === 'scissors').length;
    if (sc > scissorsSeen) stats.scissors++;
    scissorsSeen = sc;
  }
  stats.height = world.climbM;
  if (world.level.visit) stats.roomM += Math.max(0, world.player.maxY - world.level.visit.from);      // (the room the run ended in)
  stats.climb = Math.max(0, world.climbM - startM);
  stats.time = t;
  stats.cause = world.over ? world.player.deathCause : (world.climbM >= cap ? 'cap' : 'timeout');
  stats.suns = world.suns;
  if (world.spell) stats[world.over ? 'endedInSpell' : 'cutInSpell'] = 1;      // (a run whose last life was lost in a spell's sub-stage, or one that came to its cap or its clock's end in one)
  if (world.vault) stats.endedInVault = 1;      // a run that ran out of time (or reached the cap) in a treasury
  if (world.over) stats.deathPower = world.player.deathPower || 'none';
  // a fall after he had reached a flock's lower floor, while the flock was there
  const fp = world.level.flockPlan;
  if (stats.cause === 'fell' && fp && fp.fired && world.player.maxY >= fp.from) stats.fellAtFlock = 1;
  if (stats.cause === 'fell') stats.fellBand = band();
  // a fall in the 15 m above a cut is the cut's doing (the stretch without ribbons)
  if (stats.cause === 'fell' && world.time - stats.lastBroom < 3) stats.fellAfterBroom = 1;
  if (stats.cause === 'fell' && stats.cutAt.some((c) => world.player.maxY >= c && world.player.maxY - c < 1500)) stats.fellAfterCut = 1;
  return stats;
}

// `tune` tries other numbers for the one who climbs, for these runs: { bodyW, h, ... } of his figure (player.js FIGURES)
// and `rocket: { accel, maxVy, burn, ... }` of his rocket; and `fairy: { towers: false, ... }` other numbers for the
// good fairy (fairy.js FAIRY: without her in the towers a life lost is the last door); `spells: { on: false }` the
// endless tower without the witch's spells, `spells: { force: 'son' }` (or 'frog', 'fairy', 'squirrel') that one at
// every balcony of Rapunzel's, `spells: { son: { row: 800 } }` other numbers for the son's chase, `spells: { frog: {
// row: 560 } }` for the frog's sub-stage, `spells: { squirrel: { hollow: { leap: 0.35 } } }` for the squirrel's
// tree (spells.js SPELLS). The report names them.
export function runSims({ runs = 30, skill = 'good', policy = 'bold', cap = 1500, seedBase = 1, startM = 0, place = 'outside', gates = true, vaults = true, stages = false, lives = null, who = 'prince', tune = null } = {}) {
  const fig = FIGURES[who], was = tune && { ...fig, rocket: fig.rocket && { ...fig.rocket } }, wasFairy = { ...FAIRY }, wasFall = { ...FALL_LINE }, wasFlow = { ...FLOW }, wasJourney = { ...JOURNEY }, wasSpells = { ...SPELLS, son: { ...SPELLS.son }, frog: { ...SPELLS.frog }, squirrel: { ...SPELLS.squirrel } };
  KEEN = !!tune && tune.doors === 'all';
  if (tune) { const { rocket, fairy, flow, journey, spells, doors, fall, ...rest } = tune; Object.assign(fig, rest); if (fall) Object.assign(FALL_LINE, fall); if (rocket && fig.rocket) Object.assign(fig.rocket, rocket); if (fairy) Object.assign(FAIRY, fairy); if (flow) Object.assign(FLOW, flow); if (journey) Object.assign(JOURNEY, journey); if (spells) { const { son, frog, squirrel, ...o } = spells; Object.assign(SPELLS, o); if (squirrel) { const { hollow, ...q } = squirrel, Hw = SPELLS.squirrel.hollow; Object.assign(SPELLS.squirrel, q); if (hollow) SPELLS.squirrel.hollow = { ...Hw, ...hollow }; } if (son) { const { flight, ...sr } = son, F = SPELLS.son.flight; Object.assign(SPELLS.son, sr); if (flight) SPELLS.son.flight = { ...F, ...flight, forms: { ...F.forms, ...flight.forms } }; } if (frog) Object.assign(SPELLS.frog, frog); } }
  const all = [];
  for (let i = 0; i < runs; i++) all.push(runOne({ seed: seedBase + i, skill, policy, cap, startM, place, gates, vaults, stages, lives, who }));
  // the place is named in the report only when it is not the outside, so the outside's reports read as they always did
  const cfg = place === 'outside' ? { runs, skill, policy, cap, startM } : { runs, skill, policy, cap, startM, place };
  if (!gates) cfg.gates = false;
  if (!vaults && (place !== 'outside' || gates)) cfg.vaults = false;      // (the outside without gates has none to switch off)
  if (stages) cfg.stages = `${lives == null ? STAGES.lives : lives} lives`;
  else if (lives != null && lives !== 1) cfg.lives = lives;      // (named only when it is not the one life the tower is measured by)
  if (who !== 'prince') cfg.who = who;      // (named only when it is not the prince, so his reports read as they always did)
  KEEN = false;
  if (tune) { cfg.tune = tune; const { rocket, ...rest } = was; Object.assign(fig, rest); if (rocket) Object.assign(fig.rocket, rocket); Object.assign(FAIRY, wasFairy); Object.assign(FALL_LINE, wasFall); Object.assign(FLOW, wasFlow); Object.assign(JOURNEY, wasJourney); Object.assign(SPELLS.son, wasSpells.son); Object.assign(SPELLS.frog, wasSpells.frog); Object.assign(SPELLS.squirrel, wasSpells.squirrel); Object.assign(SPELLS, { ...wasSpells, son: SPELLS.son, frog: SPELLS.frog, squirrel: SPELLS.squirrel }); }
  return summarize(all, cfg);
}

function summarize(all, cfg) {
  const heights = all.map((s) => s.height).sort((a, b) => a - b);
  const q = (p) => heights[Math.min(heights.length - 1, Math.floor(p * heights.length))];
  const total = (k) => all.reduce((a, s) => a + (s[k] || 0), 0);
  const hits = {};
  for (const s of all) for (const k of Object.keys(s.hits)) hits[k] = (hits[k] || 0) + s.hits[k];
  const bands = {}, bandKinds = {};
  for (const s of all) for (const b of Object.keys(s.hitsByBand)) bands[b] = (bands[b] || 0) + s.hitsByBand[b];
  for (const s of all) for (const b of Object.keys(s.hitsByBandKind)) { const o = bandKinds[b] || (bandKinds[b] = {}); for (const k of Object.keys(s.hitsByBandKind[b])) o[k] = (o[k] || 0) + s.hitsByBandKind[b][k]; }
  // metres climbed inside each 100 m band, summed over runs, for a rate
  const bandMetres = {};
  for (const s of all) { for (let b = Math.floor(s.startM / 100) * 100; b < s.height; b += 100) bandMetres[b] = (bandMetres[b] || 0) + Math.min(100, s.height - b) - Math.max(0, s.startM - b); }
  const causes = {};
  for (const s of all) causes[s.cause] = (causes[s.cause] || 0) + 1;
  const powers = {}, deathPower = {};
  for (const s of all) { for (const k of Object.keys(s.powers)) powers[k] = (powers[k] || 0) + s.powers[k]; if (s.deathPower) deathPower[s.deathPower] = (deathPower[s.deathPower] || 0) + 1; }
  const totalTime = all.reduce((a, s) => a + s.time, 0);
  const fallsByBand = {};
  for (const s of all) if (s.fellBand != null) fallsByBand[s.fellBand] = (fallsByBand[s.fellBand] || 0) + 1;
  const deaths = all.filter((s) => s.cause === 'fell' || s.cause === 'caught').length;
  const totalM = all.reduce((a, s) => a + s.climb, 0);
  return {
    cfg,
    runs: all.length,
    heightMedian: q(0.5), heightMean: Math.round(heights.reduce((a, b) => a + b, 0) / all.length), heightMax: heights[heights.length - 1], climbMean: Math.round(totalM / all.length),
    reach: { 100: all.filter((s) => s.height >= 100).length, 200: all.filter((s) => s.height >= 200).length, 300: all.filter((s) => s.height >= 300).length, 500: all.filter((s) => s.height >= 500).length, 800: all.filter((s) => s.height >= 800).length },
    causes, fallsByBand, fallShare: deaths ? +((causes.fell || 0) / deaths).toFixed(2) : 0,
    hits, hitsPer100m: totalM ? +(Object.values(hits).reduce((a, b) => a + b, 0) / totalM * 100).toFixed(2) : 0,
    hitsPer100mByBand: Object.fromEntries(Object.keys(bandMetres).sort((a, b) => a - b).map((b) => [b, +((bands[b] || 0) / bandMetres[b] * 100).toFixed(2)])),
    hitsByBandKind: bandKinds,
    hearts: total('hearts'), lanterns: total('lanterns'), boosts: total('boosts'), stomps: total('stomps'), punches: total('punches'), witches: total('witches'),
    scissors: total('scissors'), cuts: total('cuts'), fellAfterCut: total('fellAfterCut'),
    powers, powerSpawns: total('powerSpawns'), powerShare: totalTime ? +(total('powerTime') / totalTime).toFixed(2) : 0, deathPower,
    suns: total('suns'), speed: totalTime ? +(totalM / totalTime).toFixed(2) : 0,
    flocks: total('flocks'), flockPass: total('flockPass'), flockTurn: total('flockTurn'), fellAtFlock: total('fellAtFlock'),
    gates: total('gates'), darks: total('darks'),
    vaultDoors: total('vaultDoors'), vaults: total('vaults'), vaultSuns: total('vaultSuns'), vaultSunsOf: total('vaultSunsOf'), vaultHearts: total('vaultHearts'), chests: total('chests'), rescues: total('rescues'),
    cuckooSprings: total('cuckooSprings'),
    broomShoves: total('broomShoves'), broomDowns: total('broomDowns'), fellAfterBroom: total('fellAfterBroom'),
    starDusts: total('starDusts'),
    vaultTime: total('vaults') ? +(total('vaultTime') / total('vaults')).toFixed(1) : 0, vaultMaxTime: +Math.max(0, ...all.map((s) => s.vaultMaxTime)).toFixed(1), endedInVault: total('endedInVault'),
    webCatch: total('webCatch'), webFree: total('webFree'), webBite: total('webBite'), webPunch: total('webPunch'),
    swing: all.reduce((a, s) => a.map((v, i) => v + s.swing[i]), [0, 0, 0, 0, 0]), swingMid: total('swingMid'), swingOf: total('swingOf'),
    willow: all.reduce((o, s) => ({ n: o.n + s.willow.n, far: o.far + s.willow.far }), { n: 0, far: 0 }),
    liana: all.reduce((o, s) => ({ held: o.held + s.liana.held, thrown: o.thrown + s.liana.thrown, t: o.t + s.liana.t }), { held: 0, thrown: 0, t: 0 }),
    figs: all.reduce((o, s) => { for (const k of Object.keys(s.figs)) { const q = o[k] || (o[k] = { met: 0, over: 0, clean: 0, t: 0, hits: 0, lost: 0 }); for (const n of Object.keys(q)) q[n] += s.figs[k][n]; } return o; }, {}),
    edges: total('edges'), unseenHeld: total('unseenHeld'), unseenLip: total('unseenLip'), unseenDeep: total('unseenDeep'), unseenPassed: total('unseenPassed'), unseenSame: total('unseenSame'),
    hitsByPhase: [0, 1, 2, 3, 4, 5].map((i) => all.reduce((a, q) => a + q.hitsByPhase[i], 0)), wave: !!(FLOW.on && FLOW.wave && !cfg.stages),
    hitsIntro: all.reduce((o, q) => { for (const k of Object.keys(q.hitsIntro)) o[k] = (o[k] || 0) + q.hitsIntro[k]; return o; }, {}), hitsRest: all.reduce((o, q) => { for (const k of Object.keys(q.hitsRest)) o[k] = (o[k] || 0) + q.hitsRest[k]; return o; }, {}),
    restHearts: total('restHearts'), restLanterns: total('restLanterns'), restTaken: total('restTaken'),
    tops: all.map((q) => (q.tops || []).length), topAt: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => all.map((q) => (q.tops || [])[i]).filter((v) => v != null).sort((a, b) => a - b)).filter((a) => a.length).map((a) => a[Math.floor(a.length / 2)]),
    topLives: total('topLives'), topHearts: total('topHearts'), topOnly: total('topOnly'), topSuns: total('topSuns'),
    spells: total('spells'), spellsFrog: total('spellsFrog'), spellsSon: total('spellsSon'), spellsFairy: total('spellsFairy'), catches: total('catches'), misses: total('misses'), spellsSquirrel: total('spellsSquirrel'), leaps: total('leaps'), acorns: total('acorns'), stucks: total('stucks'), spellsDone: total('spellsDone'), spellTime: total('spellTime'), spellHits: total('spellHits'), spellFairy: total('spellFairy'), spellM: total('spellM'), endedInSpell: total('endedInSpell'), cutInSpell: total('cutInSpell'),
    rooms: total('rooms'), roomsLeft: total('roomsLeft'), roomLen: total('roomsLeft') ? Math.round(total('roomLen') / total('roomsLeft') / 100) : 0,
    roomMin: Math.round(Math.min(...all.map((q) => q.roomMin)) / 100), roomMax: Math.round(Math.max(0, ...all.map((q) => q.roomMax)) / 100),
    roomM: Math.round(total('roomM') / 100), roomHits: total('roomHits'), roomKinds: all.reduce((o, q) => { for (const k of Object.keys(q.roomKinds)) o[k] = (o[k] || 0) + q.roomKinds[k]; return o; }, {}),
    chains: total('chains'), chains3: total('chains3'), chainMost: Math.max(0, ...all.map((q) => q.chainMost || 0)),
    magpies: total('magpies'), magpieTook: total('magpieTook'), magpieCaught: total('magpieCaught'), magpieBack: total('magpieBack'), magpieNests: total('magpieNests'), magpieLost: total('magpieLost'),
    hogFlips: total('hogFlips'), hogSprings: total('hogSprings'),
    gargWakes: total('gargWakes'), gargBroken: total('gargBroken'),
    apprentices: total('apprentices'), apprenticeDown: total('apprenticeDown'),
    wispWakes: total('wispWakes'), wispOut: total('wispOut'),
    flasks: total('flasks'), impDown: total('impDown'),
    gingerFright: total('gingerFright'), gingerCaught: total('gingerCaught'),
    snapSprings: total('snapSprings'),
    fairy: total('fairy'), fairyAgain: total('fairyAgain'), fairyCauses: sumOf(all, 'fairyCauses'), fairyOn: sumOf(all, 'fairyOn'),
    fairyGain: fairyGain(all),
    ...stageSummary(all),
    runsDetail: all.map((s) => ({ seed: s.seed, h: s.height, cause: s.cause, t: Math.round(s.time) })),
  };
}

const sumOf = (all, key) => { const out = {}; for (const s of all) for (const k of Object.keys(s[key] || {})) out[k] = (out[k] || 0) + s[key][k]; return out; };
// The endless tower with lives: the median height at which the first life was lost (how far one life got, of the
// runs that lost one), to set beside the height of the whole run.
function fairyGain(all) {
  const first = all.filter((s) => s.fairyAt && s.fairyAt.length).map((s) => s.fairyAt[0]).sort((a, b) => a - b);
  return first.length ? first[Math.floor(first.length / 2)] : null;
}

// Stages: how many runs got into each, how often he went on from a door in each and why, and how long a stage took (the runs that finished it).
function stageSummary(all) {
  const top = Math.max(0, ...all.map((s) => s.stage || 0));
  if (!top) return {};
  const reach = {}, time = {}, again = {}, causes = {};
  for (let n = 1; n <= top; n++) {
    reach[n] = all.filter((s) => s.stage >= n).length;
    const done = all.filter((s) => s.stageTimes[n] != null);
    if (done.length) time[n] = Math.round(done.reduce((a, s) => a + s.stageTimes[n], 0) / done.length);
    const k = all.reduce((a, s) => a + (s.retriesByStage[n] || 0), 0);
    if (k) again[n] = k;
  }
  for (const s of all) for (const c of Object.keys(s.retryCauses)) causes[c] = (causes[c] || 0) + s.retryCauses[c];
  const stages = all.map((s) => s.stage).sort((a, b) => a - b);
  // towers: how many runs climbed each (landed on its balcony)
  const towers = all.map((s) => s.towers || 0).sort((a, b) => a - b), towerReach = {};
  for (let n = 1; n <= towers[towers.length - 1]; n++) towerReach[n] = all.filter((s) => (s.towers || 0) >= n).length;
  return { towerReach, towerMedian: towers[Math.floor(towers.length / 2)], stageReach: reach, stageTime: time, stageAgain: again, stageCauses: causes, stageMedian: stages[Math.floor(stages.length / 2)], retries: all.reduce((a, s) => a + s.retries, 0), timeMean: Math.round(all.reduce((a, s) => a + s.time, 0) / all.length) };
}

export function formatReport(r) {
  const n = r.runs;
  const pct = (v) => `${Math.round((v / n) * 100)}%`;
  const lines = [];
  lines.push(`config: ${JSON.stringify(r.cfg)}`);
  lines.push(`height: median ${r.heightMedian} m, mean ${r.heightMean} m, max ${r.heightMax} m${r.cfg.startM ? ` (from ${r.cfg.startM} m, mean climb ${r.climbMean} m)` : ''}`);
  lines.push(`reached: 100 m ${pct(r.reach[100])}, 200 m ${pct(r.reach[200])}, 300 m ${pct(r.reach[300])}, 500 m ${pct(r.reach[500])}, 800 m ${pct(r.reach[800])}`);
  lines.push(`deaths: ${JSON.stringify(r.causes)}  falls: ${Math.round(r.fallShare * 100)}% of deaths, by band ${JSON.stringify(r.fallsByBand)}`);
  lines.push(`hits per 100 m: ${r.hitsPer100m}  by enemy: ${JSON.stringify(r.hits)}`);
  lines.push(`hits per 100 m by band: ${JSON.stringify(r.hitsPer100mByBand)}`);
  lines.push(`hits by band and enemy: ${JSON.stringify(r.hitsByBandKind)}`);
  lines.push(`hearts ${r.hearts}, lanterns ${r.lanterns}, boosts ${r.boosts}, stomps ${r.stomps}, boost-punches ${r.punches}, witch events ${r.witches}`);
  lines.push(`scissors events ${r.scissors}, braid cuts ${r.cuts}, falls within 15 m above a cut ${r.fellAfterCut}`);
  lines.push(`power-ups: ${JSON.stringify(r.powers)} of ${r.powerSpawns} passed, active ${Math.round(r.powerShare * 100)}% of the time; deaths by running power-up ${JSON.stringify(r.deathPower)}`);
  lines.push(`suns ${r.suns}, climb speed ${r.speed} m/s`);
  lines.push(`flocks ${r.flocks}: burst through ${r.flockPass} times, turned back ${r.flockTurn} times, falls at a flock ${r.fellAtFlock}`);
  if (r.chains) lines.push(`chains: two in a row ${r.chains} times, three ${r.chains3} times, the longest ${r.chainMost}`);
  if (r.willow.n) lines.push(`willow rods: ${r.willow.n} throws (${(r.willow.n / r.runs).toFixed(1)} a climb), ${Math.round(100 * r.willow.far / r.willow.n)} % of them from far out`);
  if (r.liana.held) lines.push(`lianas: held ${r.liana.held} (${(r.liana.held / r.runs).toFixed(1)} a climb), thrown by ${Math.round(100 * r.liana.thrown / r.liana.held)} %, ${(r.liana.t / r.liana.held).toFixed(2)} s on one`);
  if (Object.keys(r.figs).length) lines.push('figures (met, got through, in one go, seconds, hits, lives lost): ' + Object.entries(r.figs).sort().map(([k, v]) => `${k} ${v.met}, ${v.over}, ${v.clean}, ${(v.t / Math.max(1, v.met)).toFixed(1)} s, ${v.hits}, ${v.lost}`).join('; '));
  if (r.swingOf) lines.push(`momentum: ${Math.round(100 * r.swingMid / r.swingOf)} % of the landings in the middle; with 0 to 4 steps after them ${r.swing.map((v) => `${Math.round(100 * v / r.swingOf)} %`).join(', ')}`);
  if (r.edges) lines.push(`landings an edge forgave: ${r.edges}`);
  if (r.unseenHeld || r.unseenPassed) lines.push(`out of sight (under the picture's bottom edge): ${r.unseenHeld} landings held him (${r.unseenLip} more than ${FALL_LINE.lip} px under it, ${r.unseenDeep} more than half his height), ${r.unseenPassed} platforms passed through; ${r.unseenSame} of them the one he had bounced off last`);
  if (r.wave) lines.push(`hits by where in a stretch (15 m each: the beginning, the rise, the rise, the peak, the tail, the rest): ${r.hitsByPhase.join(', ')}; in the beginning by ${JSON.stringify(r.hitsIntro)}, in the rest by ${JSON.stringify(r.hitsRest)}`);
  if (r.restHearts + r.restLanterns) lines.push(`rests: ${r.restHearts + r.restLanterns} floors, a heart on ${r.restHearts}, a lantern on ${r.restLanterns}; taken ${r.restTaken}`);
  if (r.magpies) lines.push(`magpies ${r.magpies}: took ${r.magpieTook} suns; caught ${r.magpieCaught} times (${r.magpieBack} suns back), ${r.magpieNests} nests, gone with ${r.magpieLost}`);
  if (r.hogFlips || r.hits.hedgehog) lines.push(`hedgehogs: pricked ${r.hits.hedgehog || 0} times, thrown on their backs ${r.hogFlips} times, bounced on ${r.hogSprings} times`);
  if (r.gargWakes) lines.push(`gargoyles: woke ${r.gargWakes} times, hit ${r.hits.gargoyle || 0} times, broken ${r.gargBroken}`);
  if (r.apprentices) lines.push(`the witch's apprentice: came ${r.apprentices} times, hit ${r.hits.apprentice || 0} times, sent tumbling ${r.apprenticeDown}`);
  if (r.wispWakes) lines.push(`wisps: woke ${r.wispWakes} times, burnt him ${r.hits.wisp || 0} times, put out ${r.wispOut}`);
  if (r.flasks) lines.push(`imps: threw ${r.flasks} flasks, ${r.hits.flask || 0} of them hit; knocked off their seats ${r.impDown}`);
  if (r.gingerFright) lines.push(`gingerbread men: took fright ${r.gingerFright} times, caught ${r.gingerCaught}`);
  if (r.snapSprings || r.hits.snapper) lines.push(`snappers: bit him ${r.hits.snapper || 0} times, bounced on ${r.snapSprings} times`);
  if (r.gates) lines.push(`gates: gone through ${r.gates} times`);
  if (r.rooms) {
    const allHits = Object.values(r.hits).reduce((a, b) => a + b, 0), allM = r.climbMean * n, outM = Math.max(1, allM - r.roomM);
    lines.push(`rooms behind the doors: ${r.rooms} entered (${(r.rooms / n).toFixed(1)} a run), ${r.roomsLeft} left by their door; ${r.roomLen} m long on average (${r.roomMin} to ${r.roomMax} m); ${Math.round(100 * r.roomM / Math.max(1, allM))} % of the climb in them; hits per 100 m in them ${(r.roomHits / Math.max(1, r.roomM) * 100).toFixed(2)}, outside ${((allHits - r.roomHits) / outM * 100).toFixed(2)}; which ${JSON.stringify(r.roomKinds)}`);
  }
  if (r.tops.some((v) => v > 0)) {
    const most = Math.max(...r.tops), each = {};
    for (let k = 1; k <= most; k++) each[k] = pct(r.tops.filter((v) => v >= k).length);
    if (r.spells) lines.push(`the witch's spells: ${r.spells} cast (${(r.spells / n).toFixed(1)} a run; the frog ${r.spellsFrog}, the son ${r.spellsSon}${r.spellsFairy ? `, the fairy ${r.spellsFairy}: ${(r.catches / r.spellsFairy).toFixed(0)} catches and ${(r.misses / r.spellsFairy).toFixed(1)} misses each` : ''}${r.spellsSquirrel ? `, the squirrel ${r.spellsSquirrel}: ${(r.leaps / r.spellsSquirrel).toFixed(0)} leaps, ${(r.acorns / r.spellsSquirrel).toFixed(0)} acorns and ${(r.stucks / r.spellsSquirrel).toFixed(1)} times in resin each` : ''}), ${r.spellsDone} climbed to their end (${Math.round(r.spellsDone / Math.max(1, r.spells - r.cutInSpell) * 100)}%${r.cutInSpell ? `; ${r.cutInSpell} more were cut short by the run's cap` : ''}), ${r.spellsDone ? (r.spellTime / r.spellsDone).toFixed(0) : 0} s each; in them ${(r.spellHits / Math.max(1, r.spellM) * 100).toFixed(2)} hits per 100 m, ${r.spellFairy} lives the good fairy gave back (${(r.spellFairy / r.spells).toFixed(2)} a spell), ${r.endedInSpell} runs ended in one`);
    lines.push(`Rapunzel reached: ${(r.tops.reduce((a, b) => a + b, 0) / n).toFixed(1)} times a run; runs that reached her each time ${JSON.stringify(each)}, at a median of ${r.topAt.join(', ')} m; she gave ${r.topLives} lives (${(r.topLives / n).toFixed(1)} a run) and filled hearts ${r.topHearts} times`);
    // (what she gave, landing by landing, where she has lives to give: not in a climb of one life, so not in the baselines)
    if (r.topLives || r.topOnly) lines.push(`her gifts: a life ${r.topLives} times, hearts only ${r.topOnly} times (a heart was missing as he landed: flow.js FLOW.top \`full\`), suns ${r.topSuns} times (three lives and full hearts, or a spell's balcony)`);
  }
  if (r.darks) lines.push(`dark stretches entered: ${r.darks}`);
  if (r.cuckooSprings || r.hits.cuckoo) lines.push(`cuckoos: pecked him ${r.hits.cuckoo || 0} times, a springboard ${r.cuckooSprings} times`);
  if (r.broomShoves || r.broomDowns) lines.push(`brooms: swept him aside ${r.broomShoves} times (${r.fellAfterBroom} runs ended in a fall within 3 s of it), knocked over ${r.broomDowns} times`);
  if (r.starDusts || r.hits.starsprite) lines.push(`star sprites: stung him ${r.hits.starsprite || 0} times, burst into stardust ${r.starDusts} times`);
  if (r.vaultDoors) lines.push(`treasuries: ${r.vaults} entered of ${r.vaultDoors} golden doors; suns ${r.vaultSuns} of ${r.vaultSunsOf}, chests ${r.chests}, visits that restored hearts ${r.vaultHearts}, carried back up by the bubble ${r.rescues} times; ${r.vaultTime} s inside on average (longest ${r.vaultMaxTime} s), runs that ended inside ${r.endedInVault}`);
  if (r.cfg.lives || r.fairy) lines.push(`the good fairy: ${r.cfg.lives ? `${r.cfg.lives} lives; ` : ''}she brought him back ${r.fairy} times (${(r.fairy / n).toFixed(1)} a run) after ${JSON.stringify(r.fairyCauses)}, her bubble waited under ${JSON.stringify(r.fairyOn)}${r.cfg.stages ? '' : `; the first life was lost at a median of ${r.fairyGain} m`}; a life lost again within 3 s of her bubble ${r.fairyAgain} times`);
  if (r.cfg.stages) {
    lines.push(`towers climbed: median ${r.towerMedian}; runs that climbed each ${JSON.stringify(Object.fromEntries(Object.entries(r.towerReach).map(([k, v]) => [k, pct(v)])))}`);
    lines.push(`stages: median ${r.stageMedian}; runs that got into each ${JSON.stringify(Object.fromEntries(Object.entries(r.stageReach).map(([k, v]) => [k, pct(v)])))}; a run lasted ${r.timeMean} s on average`);
    lines.push(`went on from a door ${r.retries} times (${(r.retries / n).toFixed(1)} a run): by stage ${JSON.stringify(r.stageAgain)}, after ${JSON.stringify(r.stageCauses)}`);
    lines.push(`seconds a stage took (the runs that finished it): ${JSON.stringify(r.stageTime)}`);
  }
  // the inside's own things are reported only there, so the outside's reports read as they always did
  if (r.cfg.place === 'inside') lines.push(`webs: caught ${r.webCatch} times (torn free ${r.webFree}, bitten ${r.webBite}), boosted through ${r.webPunch}`);
  return lines.join('\n');
}
