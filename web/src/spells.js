// The witch's spells (docs/plans/transformations.md): at Rapunzel's balcony on the way up the endless tower
// (flow.js `top`), now and then, her trick does not wear off. Somebody else climbs then, a sub-stage of its
// own that is laid for whoever that is, up to a balcony of Rapunzel's of its own, where the spell ends.
//
// The first of them, and the frame for the others, `son`: her bubble does not set the prince down, it floats
// away up the tower with him. His son comes after it, Lord Springalot on his rocket (player.js FIGURES), and
// the sub-stage is a chase laid for a rocket: its rows a rocket's hop apart, where a bounce does not reach.
// Up there the bubble hangs by Rapunzel's roof; he pops it, the prince is himself again and climbs on.
//
// What is where: `spellAt` says at which of her balconies a spell is cast (level.js spellDue asks; passTop
// begins the sub-stage's plan and makeSpellRow builds its rows); world.js beginSpell and endSpell change who
// climbs; `Chase` is the round's live state, the bubble ahead of him and the card that says what the rocket is
// for; finale.js shows the cast and the rescue (`spell`, `rescue`).
import { W, H, SAFE, PLAYER_H } from './config.js';
import { clamp, easeOutBack } from './util.js';
import { speech } from './speech.js';

const FLIP = { flip: true };

export const SPELLS = {
  on: true,            // false: the witch has no spells (?spell=0)
  force: null,         // dev: every one of Rapunzel's balconies on the way casts this one (?spell=son)
  from: 1, every: 2,   // which of her balconies cast one, counted from 0: from the second on, every second (at about 620, 1610, 2960 m)
  magic: '#c9a0ff',    // the witch's colour (finale.js FINALE.magic)
  son: {
    who: 'lord',       // who climbs (player.js FIGURES)
    trick: 'bubble',   // the trick of hers it follows from (finale.js TRICKS)
    min: 6000,         // the chase is this long at the least (px); it ends where a stretch's rest begins (level.js spellEnd): 90 m as the woods lie
    row: 695,          // its rows are this far apart at the most (px; about 660 to 695 as the chase's length falls): beyond a bounce (648), so every hop
                       // wants the rocket; and no further, so that a flight that ends just under a row still has the one below it within the
                       // picture (he may be 714 px over what he comes down on)
    jitter: 6,         // ... give or take (px; the last one stands where the chase ends)
    floors: 3,         // every third row is a floor across the width, counted down from the last; the others are perches at a side
    perch: 1.04,       // a perch's length, of a long branch's
    suns: 5,           // suns from a row up to the next, along the way a rocket flies it
    refill: 3,         // a landing gives the boost so many charges (config.js BOOST_REFILL_PER_LANDING is half a one): his tank is full with every landing, so a flight ends when it is empty and never the chase
    pad: 130,          // a floor is left for the next perch from so far beside its middle (px): the suns up to it begin there, and a heart lies on its other side if he is missing one
    crowFrom: 5,       // crows from this row on (the rocket goes through them: its shield)
    crow: 0.45,        // ... over a row with this chance, never over the last two
    crowSpeed: [90, 140],
    life: false,       // Rapunzel's balcony at its end fills his hearts and gives suns, and no life (true: a life as any of hers; measured, that makes every climb longer)
    // the bubble with the prince in it, ahead of him: it waits over a floor, and floats on up a moment after he
    // has come up to that floor (or at once when he comes too near)
    bubble: {
      over: 480,       // so high over a floor it waits (px)
      linger: 0.55,    // he has been as high as its floor for so long (s), and it floats on
      near: 190,       // ... or his head is this near under it (px)
      speed: 820,      // so fast (px/s), faster the further it has to go (up to 1.6 times: it is out of the picture in a second)
      x: 205,          // so far from the middle (px), on the side away from the next perch
      roof: [250, 390],      // where it hangs by Rapunzel's roof at the end: so far beside her balcony's middle, so high over its floor
      r: 150,          // its radius as drawn, for its halo (px)
      say: 1.5,        // a line of his is up so long (s)
      lines: ['Help!', 'Up here!', 'Son!', 'Hurry!', 'Whoa!', 'Mind the crows!', 'Higher!'],
    },
    // the card that says what the rocket is for, each time a chase begins (hud.js drawTip, its picture drawHint)
    // It comes once his word is said (the bubble ahead is seen first, and the word is not over the card's pictures); who has burned
    // the rocket by then is not told.
    card: { after: 1.7, burn: 0.45, wait: 7, cheer: 1.1 },      // up after so long (s); gone once he has burned so long, or after so long; "That's it!" so long
    toast: 'Lord Springalot to the rescue!',
    hello: ['On it, Dad!', 'Hold on, Dad!', 'Coming, Dad!', "I've got this!"],      // he, as he sets out
  },
};
if (typeof location !== 'undefined') {      // (read here, as flow.js reads its own: the world's first rows are built before dev.js is asked)
  const m = /[?&]spell=([^&]*)/.exec(location.search);
  if (m && m[1] === '0') SPELLS.on = false;
  else if (m && SPELLS[m[1]] && SPELLS[m[1]].who) SPELLS.force = m[1];
}

// The spell that is cast at Rapunzel's balcony number `i` on the way (from 0), or null.
export const spellAt = (i) => (!SPELLS.on ? null : SPELLS.force ? SPELLS.force : i >= SPELLS.from && (i - SPELLS.from) % SPELLS.every === 0 ? 'son' : null);

// The chase as it is in a round: who is ahead of him (the bubble with the prince in it), and the card.
//   stations   where the bubble waits, from the lowest: { x, y }; the last is by Rapunzel's roof
export class Chase {
  constructor(kind, stations, rng) {
    this.kind = kind;
    this.S = SPELLS[kind];
    this.stations = stations;
    this.at = 0;
    this.x = stations[0].x; this.y = stations[0].y;
    this.t = 0;
    this.rng = rng;
    this.line = null;          // what the prince says from in there: { text, t }
    this.said = 0;
    this.hidden = false;       // the scene at Rapunzel's balcony shows the bubble itself (finale.js `rescue`)
    this.seen = 0;             // how long he has been as high as the floor it waits over (s)
    this.sparkT = 0;
    this.card = { state: 'wait', t: 0, burn: 0 };      // wait, show, cheer, gone (hud.js drawTip: { kind: 'rocket', state })
  }
  get last() { return this.at >= this.stations.length - 1; }
  // Rapunzel's balcony stands (level.js makeRow): the last station is by its roof, on the side `side`.
  roof(bower, side) { const B = this.S.bubble, s = this.stations[this.stations.length - 1]; s.x = bower.x + side * B.roof[0]; s.on = bower; s.dy = B.roof[1]; s.y = bower.y + s.dy; }
  update(dt, world) {
    const B = this.S.bubble, pl = world.player, C = this.card;
    this.t += dt;
    // the card: up a moment after the chase has begun, until he has burned the rocket for a moment or it has been up long enough
    const K = this.S.card;
    if (C.state === 'wait' || C.state === 'show') {
      C.t += dt;
      if (pl.thrusting) C.burn += dt;
      if (C.state === 'wait') { if (C.burn >= K.burn) C.state = 'gone'; else if (C.t >= K.after) { C.state = 'show'; C.t = 0; } }
      else if (C.burn >= K.burn) { C.state = 'cheer'; C.t = 0; }
      else if (C.t >= K.wait) C.state = 'gone';
    } else if (C.state === 'cheer' && (C.t += dt) >= K.cheer) C.state = 'gone';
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
    if (this.hidden) return;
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
