// The witch's spells (docs/plans/transformations.md): at Rapunzel's balcony on the way up the endless tower
// (flow.js `top`), now and then, her trick does not wear off. Somebody else climbs then, a sub-stage of its
// own that is laid for whoever that is, up to a balcony of Rapunzel's of its own, where the spell ends.
//
// The first of them, and the frame for the others, `son`: her bubble does not set the prince down, it floats
// away up the tower with him. His son comes after it, Lord Springalot on his rocket (player.js FIGURES), and
// the sub-stage is a flight through the forest: his rocket's tank is endless while it lasts, and in place of
// rows to land on the trees' boughs and great spiders' webs are in his way, to be flown around (`flight`), a
// floor only now and then, to draw breath. So it is cast only where the trees stand (`forest`). Up there the
// bubble hangs by Rapunzel's roof; he pops it, the prince is himself again and climbs on.
//
// The second, `frog`: her frog trick does not wear off. The prince climbs on as a frog (player.js FIGURES: a
// leap lower than the pogo's bounce, a crouch on every landing, and for the boost his tongue, which sticks to
// the nearest thing above him and pulls him up onto it), a sub-stage laid for a tongue: its rows beyond a
// leap, lily pads and rushes on them, rain now and then. Up there Rapunzel kisses him, and he is the prince again.
//
// What is where: `spellAt` says at which of her balconies a spell is cast, and which (level.js spellDue asks;
// passTop begins the sub-stage's plan and makeSpellRow builds its rows); world.js beginSpell and endSpell
// change who climbs; `Chase` is the round's live state, the bubble ahead of him if the spell has one, and the
// card that says what the boost is now; finale.js shows the cast and the rescue (`spell`, `rescue`).
import { W, H, SAFE, PLAYER_H } from './config.js';
import { clamp, easeOutBack } from './util.js';
import { speech } from './speech.js';

const FLIP = { flip: true };

export const SPELLS = {
  on: true,            // false: the witch has no spells (?spell=0)
  force: null,         // dev: every one of Rapunzel's balconies on the way casts this one (?spell=son)
  // Which of her balconies cast one, counted from 0, and which: the frog at her second (about 620 m), the son at her
  // third (1070 m), which is the last one among the trees, and his flight is through their boughs; none at her
  // fourth and fifth, the frog again at her sixth (2960 m), and beyond the table every `every`-th from its last,
  // `order` in turn. (They took turns at every second from the second at first, the son's at 1610 m, in the sky.
  // Which comes when and how often is Simon's to say once there are more of them.)
  at: [null, 'frog', 'son', null, null, 'frog'],
  every: 3, order: ['frog'],
  magic: '#c9a0ff',    // the witch's colour (finale.js FINALE.magic)
  son: {
    who: 'lord',       // who climbs (player.js FIGURES)
    trick: 'bubble',   // the trick of hers it follows from (finale.js TRICKS)
    min: 13000,        // the chase is this long at the least (px); it ends where a stretch's rest begins (level.js spellEnd): 180 m as the woods lie, two
                       // stretches of the tower's (90 m at first, as rows to hop: a flight is through that in a quarter of a minute)
    forest: true,      // cast only where trees stand all the way up it (level.js spellDue): what is in his way grows out of them
    // The chase is a flight. (At first it was rows a rocket's hop apart, just beyond a bounce. Simon, having played that: obstacles in place of
    // the platforms, to be steered around; a platform only now and then, to draw breath; and the boost endless for the son, so that the flow
    // stays. The obstacles were the witch's thorns then, violet hedges across the picture; Simon, of those: they do not fit, as if we had had
    // no idea; rather thick boughs with many leaves from left and right, great spiders' webs, boughs with thorns underneath, something
    // that grows out of the trees.) While it lasts his rocket's tank does not run down and the rocket is tamer (player.js updateRocket), and
    // what is in his way is the forest's own (level.js planFlight): boughs out of the two trunks with a gap between them (platforms.js
    // boughL, boughR; world.js meetBough: from below there is no getting through, a bump; on top one stands, and its leaves give), some
    // with a bramble under them, which pricks; and a great web between the trees, which holds him until he has torn it (enemies.js GreatWeb).
    flight: {
      maxVy: 820,      // his rocket pushes him no faster than this (px/s; 1500 where he climbs the tower himself, config.js ROCKET_MAX_VY): what
                       // comes is in the picture a second before he is there
      brake: 0.65,     // faster than that (off a floor, out of the good fairy's bubble), the rocket leaves him to so much of gravity: he slows down to it
      open: 1,         // after the floor it begins on, and after every floor on the way, so many rows have nothing in them: a bounce on a floor
                       // reaches nothing that pricks
      easy: 4,         // the first so many things in his way are boughs without thorns
      gap: [296, 240], // the gap between two boughs: so wide at the least at the flight's beginning, so wide at its end (px; he is 40 wide), and
      slack: 80,       // no wider than that by more than this (a bough has five lengths, platforms.js BOUGH_LEN: the gap is what two of them
                       // leave, 296 to 344 at first and 248 to 296 at the end)
      shift: 0.42,     // the way through a thing is at most so far to the side of the way through the last, per px between them (he steers at
                       // 560 px/s and flies at 820). (With gaps of 300 to 230 and 0.5 a kid's bot lost a heart at every eighth hedge.)
      turn: 0.3,       // ... and at least so much of that, where the boughs' lengths allow it: the way winds
      forms: { gate: 6, web: 2.5 },      // what is in his way, by weight: two boughs with a gap, a great web with a way past on either side (never
      webFrom: 0.2,    // two webs running; none before so far into the flight, 0 to 1)
      webX: 70,        // a web's middle is so far from the picture's at the most (px)
      thorny: [0.25, 0.75],    // a bough has a bramble under it with this chance, from the first that may to the flight's end (none of the first `easy`)
      fall: 0.5,       // with the flame out he sinks, he does not drop: so much of gravity on the way down, and no faster than `sink` (px/s). Letting
      sink: 520,       // go is how he waits for a way to open, and it is no plunge onto what is under him
      bump: -170,      // turned back from under a bough he comes down so fast (px/s); `knock`: pricked by its thorns; `aside`: pushed past its
      knock: -260, aside: 300, hold: 0.14,      // tip, sideways, and for `hold` s he cannot steer against it
      graze: 26,       // a bough's tip forgives: in it by no more than this from its end (px; he is 40 wide), he is pushed aside past it,
                       // thorns or none (world.js meetBough)
    },
    row: 600,          // something every so far at the most (px; about 575 to 600 as the chase's length falls): a thing in his way, a floor, or nothing
    jitter: 24,        // ... give or take (px; the floors stand where they stand)
    floors: 6,         // every sixth row is a floor across the width, to draw breath on, counted down from the last (which is under Rapunzel's balcony)
    perch: 1.04,       // (a perch's length, of a long branch's: the flight has none)
    suns: 4,           // suns from a row up to the next, along the way through
    sunsAt: [130, -120, 0],      // ... from so high over the row to so high over the next (px: under it), bulging up by so much on the way
    refill: 3,         // a landing gives the boost so many charges (config.js BOOST_REFILL_PER_LANDING is half a one; the flight's tank is full anyway)
    pad: 200,          // on a floor a heart lies so far beside its middle if he is missing one (px), on the side away from the way on
    crowFrom: 3,       // crows from this row on (the rocket goes through them: its shield)
    crow: 0.25,        // ... between two rows with this chance, never by a web or near the end
    crowSpeed: [90, 140],
    life: false,       // Rapunzel's balcony at its end fills his hearts and gives suns, and no life (true: a life as any of hers; measured, that makes every climb longer)
    // the bubble with the prince in it, ahead of him: it waits over a floor, and floats on up a moment after he
    // has come up to that floor (or at once when he comes too near)
    bubble: {
      over: 430,       // so high over a floor it waits (px)
      first: [720, 420],      // at the flight's beginning: so high over the floor it begins on, and it floats on once he has been so high (px)
      linger: 0.55,    // he has been as high as its floor for so long (s), and it floats on
      near: 190,       // ... or his head is this near under it (px)
      speed: 820,      // so fast (px/s), faster the further it has to go (up to 1.6 times: it is out of the picture in a second)
      x: 205,          // so far from the middle (px), on the side away from the way on
      roof: [250, 390],      // where it hangs by Rapunzel's roof at the end: so far beside her balcony's middle, so high over its floor
      r: 150,          // its radius as drawn, for its halo (px)
      say: 1.5,        // a line of his is up so long (s)
      lines: ['Help!', 'Up here!', 'Son!', 'Hurry!', 'Whoa!', 'Mind the branches!', 'Higher!', 'Mind the webs!'],
    },
    // the card that says what the rocket is for, each time a chase begins (hud.js drawTip, its picture drawHint)
    // It comes once his word is said (the bubble ahead is seen first, and the word is not over the card's pictures); who has burned
    // the rocket by then is not told.
    card: { kind: 'rocket', after: 1.7, burn: 0.45, wait: 7, cheer: 1.1 },      // up after so long (s); gone once he has burned so long, or after so long; "That's it!" so long
    toast: 'Lord Springalot to the rescue!',
    hello: ['On it, Dad!', 'Hold on, Dad!', 'Coming, Dad!', "I've got this!"],      // he, as he sets out
  },
  frog: {
    who: 'frog',       // the prince himself, as a frog
    trick: 'frog',
    min: 13000,        // it is this long at the least (px), and ends where a stretch's rest begins (level.js spellEnd): 180 m as the woods lie, two
                       // stretches of the tower's (90 m it was at first, and Simon, having played it: longer by half at the least)
    row: 600,          // its rows are this far apart at the most (px; about 570 to 600): beyond his leap (436), so every row wants the tongue; and
                       // within its reach for most of a leap (from 135 px up, straight under the row: player.js TONGUE)
    jitter: 6,
    floors: 3,
    perch: 1.04,
    suns: 4,           // suns up to the next row, along the way his tongue pulls him (it takes the ones it touches)
    sunsAt: [250, -20, 0],
    refill: 1,         // a landing gives back the charge the tongue cost: it is never empty on a row, and he cannot hang his way up from the air
    pad: 130,
    crowFrom: 5,       // crows from this row on (the tongue's pull knocks them out of the way)
    crow: 0.2,         // ... over a row with this chance: about five in its 30 rows, as many to 100 m as when it was 15 rows long with 0.25 (the rows
                       // without one at its beginning and its end are a smaller part of it now). The bots are hit 0.1 to 0.6 times to 100 m in it
                       // (with 0.25: 0.3 to 0.9, as often as in the tower around it; with 0.4 in the short one 0.5 to 1.0)
    crowSpeed: [80, 120],
    life: false,
    weather: { rain: 0.4, golden: 0.25 },      // the weather while he is a frog: rain with this chance, the golden hour with that, else the tower's own
                       // there; rolled as the spell is cast, and never what his last sub-stage had in this climb (world.js spellWeather; and not
                       // where the player has chosen the weather, or where it snows). It rained every time at first; Simon: not always, it can take turns.
    pond: true,        // lily pads and rushes on its rows (art/frog.js; world.js drawPond)
    bubble: null,      // nobody is ahead of him
    card: { kind: 'tongue', after: 1.7, burn: 0.02, wait: 8, cheer: 1.1 },      // (`burn`: his tongue has pulled him for so long)
    toast: 'Up to Rapunzel for a kiss!',
    hello: ['Ribbit!', 'Ribbit?!', 'Croak!', 'Ribbit...'],
  },
};
if (typeof location !== 'undefined') {      // (read here, as flow.js reads its own: the world's first rows are built before dev.js is asked)
  const m = /[?&]spell=([^&]*)/.exec(location.search);
  if (m && m[1] === '0') SPELLS.on = false;
  else if (m && SPELLS[m[1]] && SPELLS[m[1]].who) SPELLS.force = m[1];
}

// The spell that is cast at Rapunzel's balcony number `i` on the way (from 0), or null.
// (Whether it is cast there is the level's to say: the son's only among the trees, level.js spellDue.)
export const spellAt = (i) => {
  if (!SPELLS.on) return null;
  if (SPELLS.force) return SPELLS.force;
  const A = SPELLS.at, k = i - (A.length - 1);
  return i < A.length ? A[i] || null : k % SPELLS.every === 0 ? SPELLS.order[(k / SPELLS.every - 1) % SPELLS.order.length] : null;
};

// The sub-stage as it is in a round: who is ahead of him (the son's: the bubble with the prince in it), and the card.
//   stations   where the bubble waits, from the lowest: { x, y }; the last is by Rapunzel's roof (null: the spell has no bubble)
export class Chase {
  constructor(kind, stations, rng) {
    this.kind = kind;
    this.S = SPELLS[kind];
    this.stations = stations;
    this.at = 0;
    if (stations) { this.x = stations[0].x; this.y = stations[0].y; }
    this.t = 0;
    this.rng = rng;
    this.line = null;          // what the prince says from in there: { text, t }
    this.said = 0;
    this.hidden = false;       // the scene at Rapunzel's balcony shows the bubble itself (finale.js `rescue`)
    this.seen = 0;             // how long he has been as high as the floor it waits over (s)
    this.sparkT = 0;
    this.weather = 'own';      // the sub-stage's weather: a kind of its own, or 'own', the tower's there (world.js spellWeather)
    this.card = { kind: this.S.card.kind, state: 'wait', t: 0, burn: 0 };      // wait, show, cheer, gone (hud.js drawTip: { kind: 'rocket' | 'tongue', state })
  }
  get last() { return this.at >= this.stations.length - 1; }
  // Rapunzel's balcony stands (level.js makeRow): the last station is by its roof, on the side `side`.
  roof(bower, side) { const B = this.S.bubble; if (!B) return; const s = this.stations[this.stations.length - 1]; s.x = bower.x + side * B.roof[0]; s.on = bower; s.dy = B.roof[1]; s.y = bower.y + s.dy; }
  update(dt, world) {
    const B = this.S.bubble, pl = world.player, C = this.card;
    this.t += dt;
    // the card: up a moment after the sub-stage has begun, until he has burned the rocket for a moment (his tongue has
    // pulled him up) or it has been up long enough
    const K = this.S.card;
    if (C.state === 'wait' || C.state === 'show') {
      C.t += dt;
      if (pl.thrusting || (pl.tongue && pl.tongue.state === 'pull')) C.burn += dt;
      if (C.state === 'wait') { if (C.burn >= K.burn) C.state = 'gone'; else if (C.t >= K.after) { C.state = 'show'; C.t = 0; } }
      else if (C.burn >= K.burn) { C.state = 'cheer'; C.t = 0; }
      else if (C.t >= K.wait) C.state = 'gone';
    } else if (C.state === 'cheer' && (C.t += dt) >= K.cheer) C.state = 'gone';
    if (!B) return;
    // the bubble: on to the next station a moment after he has come up to its floor, or when he comes too near
    // (never from the last: there it waits for him)
    let s = this.stations[this.at];
    if (s.on) s.y = s.on.y + s.dy;      // (what is on the tower moves with the picture)
    if (!this.last && pl.alive && !pl.carried) {
      if (pl.y >= s.floor - 6) this.seen += dt;
      if (this.seen >= B.linger || pl.y + pl.h > s.y - B.near) {      // (by where it waits, not by where it is: it may be on its way there still)
        s = this.stations[++this.at];
        this.seen = 0;
        this.line = { text: B.lines[(this.said++ + this.rng.int(0, 1)) % B.lines.length], t: 0 };
        world.audio.bubble();
      }
    }
    // (it keeps ahead of him: faster than his rocket while he is on its heels)
    const dy = s.y - this.y, dx = s.x - this.x, v = Math.max(B.speed * clamp(Math.abs(dy) / 500, 0.25, 1.6), dy > 0 && pl.y + pl.h > this.y - 2 * B.near ? pl.vy + 260 : 0);
    this.y += clamp(dy, -v * dt, v * dt);
    this.x += clamp(dx, -260 * dt, 260 * dt);
    if (this.line && (this.line.t += dt) >= B.say) this.line = null;
    // her magic trails from it while it is on its way
    this.sparkT -= dt;
    if (Math.abs(dy) > 40 && this.sparkT <= 0 && this.y < world.cam.top + 200) { this.sparkT = 0.07; world.particles.sparkles(this.x + this.rng.range(-70, 70), this.y - 110, 1, SPELLS.magic); }
  }
  // The bubble's middle in the picture, with its bobbing.
  spot(cam) { return { x: cam.sx(this.x) + Math.sin(this.t * 1.3) * 10, y: cam.sy(this.y) + Math.sin(this.t * 2.1) * 8 }; }
  draw(g, cam, art) {
    if (this.hidden || !this.S.bubble) return;
    const B = this.S.bubble, q = this.spot(cam);
    if (q.y < -B.r - 60 || q.y > H + B.r) return;
    drawBubbled(g, art, q.x, q.y, this.t, 1);
    const L = this.line;
    if (L) {
      const half = 13 * L.text.length + 34, side = q.x > W / 2 ? -1 : 1, y = Math.max(SAFE.top + 330, q.y - 170);      // (under the HUD's rows)
      speech(g, L.text, clamp(q.x + side * 150, half, W - half), y, q.x + side * 40, y + 70, clamp(L.t / 0.22, 0, 1), clamp((B.say - L.t) / 0.2, 0, 1));
    }
  }
}

// The prince in the witch's bubble, its middle at (x, y): he knocks on its wall, now on one side, now on the
// other. `k`: how far the bubble is there (it closes round him: finale.js). Drawn with what there is: his own
// sprite and the treasury's bubble in her colour.
export function drawBubbled(g, art, x, y, t, k = 1) {
  const A = art.prince, V = art.vault, wob = Math.sin(t * 5) * 0.03, knock = t % 2.6 < 0.9, beat = knock ? Math.floor(t * 9) % 2 : 0;
  const left = Math.floor(t / 2.6) % 2 === 1, sc = easeOutBack(clamp(k, 0, 1));
  const s = A.right[knock ? (beat ? 'jumpUp' : 'standing') : 'falling'] || A.right.standing;
  g.blit(s, x + (knock ? (left ? -1 : 1) * (10 + beat * 8) : 0), y + PLAYER_H / 2, left ? FLIP : undefined);      // (his sprite stands on its feet)
  g.halo(x, y, 190 * sc, SPELLS.magic, 0.28, { glow: 0.4 });
  g.blit(V.bubbleFill, x, y, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.2, tint: SPELLS.magic });
  g.blit(V.bubble, x, y, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.95, tint: '#e6d2ff', glow: 0.2 });
  if (knock && beat) g.blit(art.sign.sparkle, x + (left ? -1 : 1) * 118, y - 20, { alpha: 0.9, glow: 0.6 });
}
