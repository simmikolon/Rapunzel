import { W, H, SAFE, GRAVITY, CAMERA_START_Y, TILT_FEEL, BOOST_CHARGES } from './config.js';
import { TILE_H } from './art/tiles.js';
import { World } from './world.js';
import { audio } from './audio.js';
import { platform } from './platform.js';
import { clamp, easeOutBack, easeInOutCubic } from './util.js';
import { drawSign, drawPlankTag, paint, signOf } from './sign.js';
import { tagButton, ribbonButton, ZONES } from './hud.js';

// The controls, chosen and tried (main.js mode 'controls'): a scene of its own that a device is shown once, at a
// start, before the title. How a touch steers was a row on the settings' sign and nothing said so: whoever began
// did not know how to steer, nor that there is a choice. So the game asks: a sign with the ways there are, a
// board each (the settings' own: TAP holds a side of the screen, SWIPE slides a finger, TILT leans the phone;
// settings.js), and under it a lawn with nothing on it, no tower, no braid and no branch, where he hops and is
// steered and boosted as in a round. The board tapped is the way from that moment on, so each can be tried, and
// the boost with it: the flame's button is where it is in a round, and its charges are spent and come back. What
// there is to try is said by the lessons' pictures (hud.js drawHint: to the right, to the left, the boost; one
// goes when it has been done) and in two lines on the sign, each with a star that turns gold. Nothing has to be
// done: DONE is there from the start, and the title follows.
//
// It is not the tutorial (a first climb's hints, tips.js, come in the round and are another thing): it asks how
// he wants to play. Asked on a plain start of a device with a touch screen that has not been asked (`asked` in the
// save); with keys there is nothing to choose, and a first climb's hint says which. ?controls=1 shows it on a visit
// (with keys: what the keys are), ?controls=0 never; TRY on the settings' sign shows it again.
export const CONTROLS = {
  hop: [1000, 1300],   // his bounce on the lawn, px/s: as high as there is room for under the sign, between these (a round's is 1650), so that the picture stands still while he only hops
  headroom: 28,        // the picture follows him up only where his head would go behind the sign: so far under it, px
  tried: 0.3,          // steered to a side for so long, s, and that side has been tried
  axis: 0.35,          // (how far, of full)
  fadeIn: 0.45,        // out of black at its start,
  fadeOut: 0.3,        // into black at its end
  signT: 0.6,          // the sign is let down in so long
  launch: 0.5,         // and his first hop begins then
  top: 52,             // the sign's top under the safe area's (its ropes are seen above it)
  rows: { head: 72, boards: 144, how: 144, feel: 72, foot: 140 },     // (each a number of the sign's boards, the foot the rest: seven boards, eight with tilt's sensitivity)
  board: { w: 208, h: 132, gap: 12 },
  done: { w: 320, h: 80 },
};
const STEERS = ['tap', 'swipe', 'tilt'];
const WORD = { tap: 'TAP', swipe: 'SWIPE', tilt: 'TILT', keys: 'KEYS' };
// How each way steers and boosts, as the sign says it (the rocket is held, not tapped).
const HOW = {
  tap: { steer: 'hold the left or right side', boost: 'tap the flame', fly: 'hold the flame' },
  swipe: { steer: 'slide a finger left or right', boost: 'tap anywhere', fly: 'hold a second finger' },
  tilt: { steer: 'lean the phone left or right', boost: 'tap anywhere', fly: 'hold anywhere' },
  keys: { steer: 'hold an arrow key', boost: 'press space', fly: 'hold space' },
};
const NOBODY = new Set();
const STAR_OFF = { tint: '#6a5a48', alpha: 0.5 };
const BACK = '#0b0a12';

export class Controls {
  constructor(game) {
    this.game = game;
    this.t = 0;
    this.done = false;
    this.outT = null;      // DONE was tapped: the picture closes
    this.did = { left: 0, right: 0, boost: false };      // what has been tried (a side: for how long it was steered to)
    this.lit = { steer: -9, boost: -9 };                  // when each star turned gold
    this.launched = false;
    this.build();
  }

  // The lawn with nothing on it: the trees, the grass, and the tower let down under it (as how it began has it,
  // origin.js). Whoever climbs is on it.
  build() {
    const game = this.game;
    const show = this.show = new World({ art: game.art, input: game.input, round: { place: 'outside' } });
    show.who = game.who;
    show.forceWeather = 'clear';
    show.season = 'summer';
    show.plain = true;
    show.reset(2014, 'outside');
    show.player.boost = BOOST_CHARGES;      // (the boost to try is full here, whatever a round begins with, flow.js startBoost)
    show.bg.setWood(null);
    show.platforms = show.platforms.filter((p) => p.kind === 'ground');
    show.enemies.length = 0; show.pickups.length = 0; show.fields.length = 0;
    const topLy = 22 * TILE_H, sill = topLy - 432;      // (a tower with a top, so that all of it can be let down: its roof is 360 px over its wall)
    show.bg.top = { ly: topLy, sill, look: { dy: 0 }, nobody: true };
    show.braidCut = { ly: 1e7, pieces: [], loose: true, top: sill };
    show.cam.jumpTo(CAMERA_START_Y);
    show.cam.rise = -(topLy + 360 + 240);               // (and deeper than that: the picture goes up with a boost, and the tower's layer follows it more slowly)
  }

  // --- what is offered, and where ---------------------------------------------------------
  get touch() { return this.game.input.isTouch || platform.isNative; }
  // The ways there are on this device: with a touch screen the settings' three (tilt where the phone can), else the keys.
  get ways() { return this.touch ? STEERS.filter((k) => k !== 'tilt' || this.game.settings.tiltOffered) : ['keys']; }
  get way() { return this.touch ? this.game.settings.v.steer : 'keys'; }
  get feel() { return this.touch && this.way === 'tilt'; }      // (tilt's sensitivity has a row then)
  // The sign: its place and its rows (sign.js signOf), and the boards on it.
  layout() {
    const C = CONTROLS, R = C.rows, feel = this.feel;
    const S = signOf([['head', R.head], ['boards', R.boards], ['how', R.how], ['feel', feel ? R.feel : 0], ['foot', R.foot]], { y: SAFE.top + C.top });
    const ways = this.ways, n = ways.length, B = C.board, x0 = W / 2 - (n * B.w + (n - 1) * B.gap) / 2, by = S.at.boards.y + (R.boards - B.h) / 2;
    const boards = ways.map((key, i) => ({ id: 'ctl.steer.' + key, key, x: x0 + i * (B.w + B.gap), y: by, w: B.w, h: B.h }));
    const fw = 136, fx = 284, fy = S.at.feel.y + (R.feel - 52) / 2;
    const feels = feel ? Object.keys(TILT_FEEL).map((key, i) => ({ id: 'ctl.tilt.' + key, key, x: fx + i * (fw + 8), y: fy, w: fw, h: 52 })) : [];
    const done = { id: 'ctl.done', x: W / 2 - C.done.w / 2, y: S.at.foot.y + 12, w: C.done.w, h: C.done.h };
    return { sign: S, boards, feels, done, under: S.y + S.h + C.headroom };
  }
  // The button zones (hud.js layout asks for them): the boards, DONE, and the flame's, where it is in a round.
  zones() {
    const L = this.layout(), out = [...L.boards, ...L.feels, L.done];
    if (this.game.input.isTouch) out.push(ZONES.boost);
    return out;
  }

  // What the pictures ask for now: a side that has not been steered to, then the boost; null when all is tried.
  get ask() {
    const d = this.did, T = CONTROLS.tried;
    return this.outT != null || !this.launched ? null : d.right < T ? 'right' : d.left < T ? 'left' : !d.boost ? 'boost' : null;
  }
  get steered() { return this.did.left >= CONTROLS.tried && this.did.right >= CONTROLS.tried; }
  // How high he hops: so that his head stays under the sign (`under`: that line on the screen).
  hop(under) { const C = CONTROLS, room = H + CAMERA_START_Y - under - this.show.player.h; return clamp(Math.sqrt(2 * GRAVITY * Math.max(0, room)), C.hop[0], C.hop[1]); }

  // Another way was chosen: it is the way from now on, and what there is to try is to be tried with it.
  choose(key) {
    const S = this.game.settings;
    if (!this.touch || !S.choose('steer', key)) return;
    this.did = { left: 0, right: 0, boost: false };
    this.lit = { steer: -9, boost: -9 };
    audio.click();
  }
  // DONE: the device has been asked, and the picture closes.
  finish() {
    if (this.outT != null) return;
    this.outT = 0;
    audio.click();
    this.game.controlsAsked();
  }

  update(dt) {
    if (this.done) return;
    const C = CONTROLS, game = this.game, input = game.input, S = game.settings, show = this.show, pl = show.player;
    this.t += dt;
    if (S.noteT > 0) S.noteT -= dt;      // (that tilt was refused is said here too: settings.js tiltRefused)
    if (this.outT != null) { this.outT += dt; if (this.outT >= C.fadeOut) { this.done = true; return; } }
    // what was tapped
    for (const id of input.buttonHits.slice()) {
      if (!id.startsWith('ctl.') || !input.consumeButton(id)) continue;
      const [, key, value] = id.split('.');
      if (key === 'done') this.finish();
      else if (key === 'steer') this.choose(value);
      else if (key === 'tilt' && S.choose('tilt', value)) audio.click();
    }
    if (input.consumePause()) this.finish();
    input.consumeTap(); input.consumeGo(); input.consumeStep(); input.consumePlace(); input.consumeWho();
    // he hops on the lawn and is steered and boosted as in a round (the round's own steps: main.js stepWorld)
    const L = this.layout(), hop = this.hop(L.under);
    if (!this.launched && this.t >= C.launch) { this.launched = true; pl.launch(hop); }
    if (!this.launched || this.outT != null) input.consumeBoost();      // (nothing is boosted before he hops, or once it is over)
    let n = Math.ceil(dt / game.STEP), span = dt;
    if (n > game.MAX_STEPS) { n = game.MAX_STEPS; span = n * game.STEP; }
    const h = n > 0 ? span / n : 0, T = C.tried;
    for (let i = 0; i < n; i++) {
      const charge = pl.boost;
      pl.update(h, input);
      show.collide();
      if (pl.state === 'bouncing') { pl.bounceVy = hop; show.showoffPending = false; }      // (the lawn's own hop is the title's: lower, and now and then a flip)
      if (pl.boost < charge - 1e-6 && !this.did.boost) { this.did.boost = true; this.lit.boost = this.t; audio.chime(2); }
      if (pl.state === 'bouncing') pl.boost = BOOST_CHARGES;      // (here every landing fills it, to try it again: in a round a landing gives nothing back, flow.js refill)
    }
    if (this.launched && this.outT == null && pl.state !== 'standing') {
      const d = this.did, sides = (d.right >= T) + (d.left >= T);
      if (input.axis > C.axis) d.right += dt; else if (input.axis < -C.axis) d.left += dt;
      const now = (d.right >= T) + (d.left >= T);
      if (now === 2 && sides < 2) { this.lit.steer = this.t; audio.chime(1); }      // both sides: the star
      else if (now > sides) audio.plop(1, 3);                                        // one side: the picture turns to the other
    }
    // the picture stands on the lawn, and follows him up only where a boost would take his head behind the sign
    show.cam.y = show.cam.target = Math.max(CAMERA_START_Y, pl.y + pl.h - (H - L.under));
    show.tick(dt, NOBODY);
  }

  // --- drawing -----------------------------------------------------------------------------
  // A way's picture on its board: the lessons' hand that holds a side, or slides, the phone that leans, a key.
  // The chosen one moves.
  picture(g, key, cx, cy, on) {
    const A = this.game.art.hud, t = on ? this.t : 0;
    if (key === 'tilt') { const u = (t % 2) / 2, lean = on ? Math.sin(u * Math.PI * 2) : 0.6; g.blit(A.phone, cx, cy, { rot: 0.38 * lean }); return; }
    if (key === 'keys') { g.blit(A.key, cx - 36, cy, { flip: true }); g.blit(A.key, cx + 36, cy); return; }
    if (key === 'swipe') {
      const u = (t % 1.8) / 1.8, slide = on ? easeInOutCubic(clamp(u < 0.5 ? u / 0.4 : (1 - u) / 0.4, 0, 1)) : 0.5;
      g.blit(A.arrowhead, cx - 76, cy, { flip: true, alpha: 0.9 }); g.blit(A.arrowhead, cx + 76, cy, { alpha: 0.9 });
      g.blit(A.hand, cx - 6 + Math.round((slide - 0.5) * 22) * 4, cy - 36);
      return;
    }
    // (a hand at either side of a small screen's edge, pressing in turn)
    const turn = on ? Math.floor(t / 0.8) % 2 : 0;
    for (const side of [-1, 1]) {
      const down = on && (side < 0) === (turn === 0);
      g.blit(A.hand, cx + side * 52 - (side < 0 ? 12 : 6), cy - 36 + (down ? 0 : 8), { flip: side < 0, alpha: !on || down ? 1 : 0.7 });
    }
  }

  draw(g) {
    const C = CONTROLS, game = this.game, art = game.art, show = this.show, pl = show.player, input = game.input, S = game.settings;
    show.draw(g);
    g.layer('hud');
    // the boost's charges and its button, as in a round, and the picture of what there is to try
    game.hud.drawBoost(g, show);
    game.hud.drawHint(g, { hint: this.ask, hintAt: null, player: pl, cam: show.cam });
    // the sign, let down on its ropes
    const L = this.layout(), sign = L.sign, k = clamp(this.t / C.signT, 0, 1), dy = Math.round(-(sign.y + sign.h + 24) * (1 - easeOutBack(k, 0.8)) / 4) * 4;
    const Y = (y) => y + dy, way = this.way, how = HOW[way], rocket = pl.fig.rocket;
    drawSign(g, art, sign.x, Y(sign.y), sign.w, sign.h);
    paint(g, this.touch ? 'CHOOSE YOUR CONTROLS' : 'YOUR CONTROLS', W / 2, Y(sign.at.head.mid) + 4, 26);
    for (const b of L.boards) {
      const on = b.key === way;
      drawPlankTag(g, b.x, Y(b.y), b.w, b.h, { on });
      this.picture(g, b.key, b.x + b.w / 2, Y(b.y) + 54, on);
      paint(g, WORD[b.key], b.x + b.w / 2, Y(b.y) + b.h - 28, 18);
    }
    // how the chosen one steers and boosts, a star to each that turns gold when it has been tried
    const line = (word, text, y, done, lit) => {
      const pop = clamp((this.t - lit) / 0.3, 0, 1), s = done ? 0.6 + 0.4 * easeOutBack(pop, 2.4) : 1;
      g.blit(art.sign.star, 92, Y(y), done ? { sx: s, sy: s, glow: 0.3 } : STAR_OFF);
      paint(g, word, 124, Y(y) + 1, 18, 'left');
      paint(g, text, 236, Y(y) + 1, 16, 'left');
    };
    const hy = sign.at.how.y;      // (a board of the sign to each line)
    line('STEER', how.steer, hy + 34, this.steered, this.lit.steer);
    line(rocket ? 'FLY' : 'BOOST', rocket ? how.fly : how.boost, hy + 106, this.did.boost, this.lit.boost);
    if (L.feels.length) {
      paint(g, 'SENSITIVITY', 64, Y(sign.at.feel.mid) + 1, 14, 'left');
      for (const b of L.feels) tagButton(g, { ...b, y: Y(b.y) }, b.key.toUpperCase(), { size: 13, on: S.v.tilt === b.key });
    }
    const ready = this.steered && this.did.boost, bob = ready ? Math.round(Math.sin(this.t * 6) * 1.5) * 4 : 0;
    ribbonButton(g, art, { ...L.done, y: Y(L.done.y) + bob }, 'DONE', { t: this.t });
    if (this.touch) paint(g, 'you can change this later in the settings', W / 2, Y(sign.at.foot.y) + 118, 13);      // (where it is found again)
    // under the sign: what the settings have to say (that tilt was refused)
    if (S.noteT > 0 && S.note) g.text(S.note, W / 2, Y(sign.y + sign.h) + 30, 14, '#fff2a8', 'center', true, { alpha: Math.min(1, S.noteT / 0.3) });
    // out of black at its start, into black at its end
    const black = Math.max(1 - clamp(this.t / C.fadeIn, 0, 1), this.outT == null ? 0 : clamp(this.outT / (C.fadeOut - 0.05), 0, 1));
    if (black > 0) g.rect(0, 0, W, H, BACK, black);
  }
}
