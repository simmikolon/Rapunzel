import { W } from './config.js';
import { PAL as C } from './palette.js';
import { clamp, approach } from './util.js';
import { speech } from './speech.js';

// Lady Sparkalot, the good fairy (origin.js tells who she is: mum, who
// wanted to play too; art/origin.js draws her). A climb has `lives` lives
// and she is why: when he has dropped out of the picture or lost his last
// heart and has a life left, time stands still for everything but him and
// her. She flies in, a golden bubble has him (the treasury's), she leads it
// up with her wand to a place under something he can stand on and holds it
// there, says a word, and waits: a boost, which is hers to give and costs
// him none, bursts the bubble and throws him up through it, and the tower
// goes on
// (world.js fairyRescue says which life, where to and what he has;
// updateHeld is the time that stands still). She is for the eye and the
// ear: nothing here touches the round, and nothing is rolled on its streams.
//
// `towers`: she comes in the towers too (false: a life lost there is the
// last door, as it was before her). Where the bubble waits: `under`
// something that will hold him (px from its top down to his feet), so that
// the boost throws him up through it and he comes down on it if he does
// nothing else (a boost takes the picture up with him: what was under him
// would be gone); that thing at least `min` above the picture's bottom
// edge (world.js fairySpot), which keeps the bubble clear of the boost's
// button and of what is written there. `catch`: a last heart lost, he tumbles this long
// before the bubble has him (s). `ready`: a boost counts this long after the
// bubble is where it waits (a thumb that was still hammering as he fell is
// not it). `grace`: nothing can touch him for this long once he is let go.
// `hush`: how dark the tower that stands still is made behind them (0 to 1;
// 0: not at all), in `dusk`.
// How she flies: `beside` and `over` are where she keeps by the bubble (px
// from his middle to hers, sideways and up; `shoulder` higher where the
// picture's edge leaves her no room beside it), `low` how far above the
// picture's bottom edge she stays while the bubble is still under it,
// `rate` how quickly she gets where she wants to be (1/s). Once he is off
// she looks after him for `stay` seconds and leaves at `away` px/s².
// `lines`: what she says while she waits, the first time, the times after
// it, and (the last entry) when the life she brings is his last. `prompt`:
// what the picture says he is to do (hud.js drawHint, 'go').
export const FAIRY = {
  lives: 3, towers: true, under: 260, min: 590, catch: 0.75, ready: 0.35, grace: 2, hush: 0.36,
  beside: 176, over: 26, shoulder: 170, low: 210, rate: 5.5, stay: 0.8, away: 2600,
  air: 400, clear: [230, 280],      // with nothing to hold him (the son's flight, spells.js; world.js fairyAir): the bubble waits so far over the picture's bottom edge, or so far over a thing of the witch's that is less than so far above that
  lines: ["Don't give up!", 'Up you go!', 'Careful now!'], prompt: 'Boost to go on!',
  light: '#fff3c4', dust: ['#ffe9a0', '#f3a9d0', '#d9c8f7'], dusk: '#0a0a2a',
};
// Her wand's star from under her feet (px, facing right): held out before her, and raised.
const WAND = { out: [52, 116], cast: [44, 156] };
const H_MID = 84;      // her middle over her feet

export class Fairy {
  constructor() { this.reset(); }
  reset() { this.on = false; this.phase = 'off'; this.t = 0; this.x = 0; this.y = 0; this.side = 1; this.line = null; this.lineT = 0; this.dustT = 0; this.vy = 0; this.dim = 0; }

  // She comes for him: from the picture's edge on the side the bubble will go to, so that she leads it.
  come(world, to, lives) {
    const pl = world.player, cam = world.cam, far = W / 2 - 70;
    let side = pl.x <= to.x ? 1 : -1;
    if (to.x + side * FAIRY.beside > far || to.x + side * FAIRY.beside < -far) side = -side;
    this.side = side;
    if (!this.on) { this.x = side * (W / 2 + 130); this.y = cam.y + FAIRY.low + 260; }      // (still here from the last time: she turns round where she is)
    this.on = true; this.phase = 'lead'; this.t = 0; this.vy = 0;
    this.line = FAIRY.lines[lives <= 1 ? FAIRY.lines.length - 1 : Math.min(FAIRY.lines.length - 2, world.retries - 1)];
    this.lineT = 0;
  }
  // She is in the picture already, at (x, y: her feet): where she comes from then (the witch's spell `fairy`, where she has
  // been under her cushion all along, spells.js Catch).
  from(x, y) { this.x = x; this.y = y; this.on = true; }
  // The bubble is where it waits: she says her word.
  arrive() { if (this.phase === 'lead') { this.phase = 'wait'; this.lineT = 0; } }
  // He is off: she looks after him, and goes.
  letGo() { if (this.busy) { this.phase = 'stay'; this.t = 0; } }
  get busy() { return this.phase === 'lead' || this.phase === 'wait'; }      // the bubble that has him is hers

  update(dt, world) {
    if (!this.on) return;
    const pl = world.player, cam = world.cam, P = world.particles;
    this.t += dt;
    this.dim = approach(this.dim, this.busy ? 1 : 0, this.busy ? 5 : 9, dt);
    if (this.busy) {
      // by the bubble, a little ahead of it and above; never under the picture
      if (!pl.carried) this.letGo();
      if (this.phase === 'wait') this.lineT += dt;
      // (where the picture's edge leaves her no room beside it, she keeps over its shoulder)
      const wx = clamp(pl.x + this.side * FAIRY.beside, -W / 2 + 70, W / 2 - 70), tight = Math.abs(wx - pl.x) < FAIRY.beside * 0.75;
      const wy = Math.max(pl.y + pl.h * 0.5 + FAIRY.over - H_MID + (tight ? FAIRY.shoulder : 0), cam.y + FAIRY.low);
      this.x = approach(this.x, wx, FAIRY.rate, dt); this.y = approach(this.y, wy, FAIRY.rate, dt);
      // what falls from her wand, and a thread of it toward the bubble (fewer once it is held still)
      this.dustT -= dt;
      if (this.dustT <= 0) {
        this.dustT = this.phase === 'wait' ? 0.11 : 0.045;
        const [sx, sy] = this.wand('cast'), k = Math.random(), bx = pl.x, by = pl.y + pl.h * 0.5;
        P.glint(sx + (Math.random() - 0.5) * 20, sy + (Math.random() - 0.5) * 20, FAIRY.dust[(Math.random() * 3) | 0]);
        if (by > cam.y - 40) P.glint(sx + (bx - sx) * k, sy + (by - sy) * k, FAIRY.dust[0]);
      }
    } else if (this.phase === 'stay') {
      // (he is off and the picture goes up with him: she keeps in it while she looks after him)
      if (this.y < cam.y + FAIRY.low) this.y = approach(this.y, cam.y + FAIRY.low, FAIRY.rate * 1.6, dt);
      if (this.t >= FAIRY.stay) { this.phase = 'go'; this.t = 0; this.vy = -180; }
    } else if (this.phase === 'go') {
      // a dip, and up and away to her side, dust behind her
      this.vy += FAIRY.away * dt;
      this.y += this.vy * dt; this.x += this.side * (120 + this.vy * 0.28) * dt;
      this.dustT -= dt;
      if (this.dustT <= 0) { this.dustT = 0.03; P.glint(this.x - this.side * 20, this.y + 40, FAIRY.dust[(Math.random() * 3) | 0]); }
      if (this.y > cam.top + 120 || Math.abs(this.x) > W / 2 + 160 || this.t > 2.5) this.reset();
    }
  }

  get casting() { return this.busy; }
  get facing() { return this.phase === 'go' ? this.side : -this.side; }      // toward the bubble; away as she leaves
  get bob() { return Math.sin(this.t * 5.2 + 1) * 7; }
  // Where her wand's star is, in the world.
  wand(arm) { const [dx, dy] = WAND[arm]; return [this.x + this.facing * dx, this.y + this.bob + dy]; }

  draw(g, cam, art, time) {
    if (!this.on) return;
    const beat = Math.floor(time * 9) % 2 ? 'A' : 'B', arm = this.casting ? 'cast' : 'fly', F = art.origin.fairy;
    const x = cam.sx(this.x), y = cam.sy(this.y + this.bob), [wx, wy] = this.wand(this.casting ? 'cast' : 'out');
    g.halo(x, y - H_MID, 120, FAIRY.light, 0.16, HALO);
    g.blit(F[arm + beat], x, y, this.facing < 0 ? LEFT : RIGHT);
    g.halo(cam.sx(wx), cam.sy(wy), this.casting ? 46 + 8 * Math.sin(time * 14) : 26, C.gold, this.casting ? 0.6 : 0.35, STAR);
  }
  // Where the lights are out she is seen, and so is what she does.
  lamp(g, cam) { if (this.on) g.lamp(cam.sx(this.x), cam.sy(this.y + H_MID), 230, FAIRY.light, 0.9); }
  // Her word, in a bubble by her head (drawn with the HUD, over the picture's light and dark): up while she
  // waits with him, gone as he goes.
  drawSpeech(g, cam) {
    if (!this.line || (this.phase !== 'wait' && this.phase !== 'stay')) return;
    const k = this.phase === 'wait' ? clamp(this.lineT / 0.2, 0, 1) : 1, out = this.phase === 'stay' ? clamp(1 - this.t / 0.25, 0, 1) : 1;
    if (out <= 0) return;
    const w = 26 * this.line.length + 44, hx = cam.sx(this.x), hy = cam.sy(this.y + this.bob + 150);
    speech(g, this.line, clamp(hx + this.facing * 40, w / 2 + 12, W - w / 2 - 12), hy - 78, hx + this.facing * 16, hy - 6, k, out);
  }
}

const RIGHT = { glow: 0.3 }, LEFT = { glow: 0.3, flip: true }, HALO = { glow: 0.4 }, STAR = { glow: 1 };
