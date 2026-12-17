import { W, H, H_MIN, SAFE, BOOST_CHARGES, MAX_HEARTS, POWER_WARN } from './config.js';
import { FIGURES } from './player.js';
import { POWERS } from './powerups.js';
import { PAL as C } from './palette.js';
import { clamp, easeOutBack, easeInOutCubic } from './util.js';
import { drawSign, signHeight, signOf, drawPlankTag, drawRibbon, drawPlaque, paint, INK_RED, FRAME, BOARD } from './sign.js';
import { drawWord, wordWidth } from './art/logo.js';
import { audio } from './audio.js';
import { FAIRY } from './fairy.js';
import { TOWERS } from './stages.js';

// Heads-up display and screens, drawn through the renderer facade `g`
// (see gfx/renderer.js). Everything is in logical coordinates, 768 wide.
// The screen is 1364 tall on a 9:16 window and taller on a phone (config.js
// H): what hangs from the top or stands on the bottom keeps out of the safe
// area (SAFE), and the sign screens, laid out for 768 x 1364, sit centred.

// A small button on a sign: a light board nailed on, the label painted in
// ink, a symbol left of it when opts.icon(g, x, y, alpha) is given.
// opts: alpha, on, size, icon, nails (false: a board too small for them)
export function tagButton(g, zone, label, opts = {}) {
  const { x, y, w, h } = zone;
  const a = opts.alpha == null ? 1 : opts.alpha;
  drawPlankTag(g, x, y, w, h, { alpha: a, on: opts.on, nails: opts.nails });
  const cx = x + w / 2, cy = y + h / 2;
  if (opts.icon) opts.icon(g, label ? x + 40 : cx, cy, a);
  if (label) paint(g, label, opts.icon ? x + 68 : cx, cy + 1, opts.size || 14, opts.icon ? 'left' : 'center', { alpha: a });
}

// A number on a board: its label, a dotted leader, the value (the towers' screen, the stats').
export function leaderRow(g, label, value, y, x = 116) {
  const x0 = x + label.length * 15 + 16, x1 = W - x - value.length * 15 - 16;
  paint(g, label, x, y + 1, 15, 'left');
  paint(g, value, W - x, y + 1, 15, 'right');
  for (let xx = Math.ceil(x0 / 16) * 16; xx < x1; xx += 16) g.rect(xx, y - 2, 4, 4, '#3b2a1e', 0.4);
}

// The same board, square and with nothing but a symbol in ink (art/hud.js):
// sound and pause, in a round and on the title.
export function iconButton(g, zone, sprite, alpha = 1) {
  drawPlankTag(g, zone.x, zone.y, zone.w, zone.h, { alpha, nails: false });
  g.blit(sprite, zone.x + zone.w / 2, zone.y + zone.h / 2, { alpha });
}
export const speakerIcon = (game) => (game.muted ? game.art.hud.speakerOff : game.art.hud.speaker);

// The main button: a ribbon banner with the word in gold letters.
// opts: alpha, t (the ribbon's tails flutter)
export function ribbonButton(g, art, zone, word, opts = {}) {
  const { x, y, w, h } = zone;
  const a = opts.alpha == null ? 1 : opts.alpha;
  drawRibbon(g, x, y, w, h, { alpha: a, t: opts.t });
  const set = art.logo.gold2;
  drawWord(g, set, word, x + w / 2, y + h / 2 + set.body / 2 - 2, { alpha: a, glow: 0.3 * a });
}

// The best height on a brass plate with a crown.
export function drawBest(g, art, cx, cy, best, alpha = 1) {
  const label = `BEST ${best} m`;
  const w = Math.ceil((label.length * 14 + 84) / 8) * 8, h = 40;
  drawPlaque(g, cx - w / 2, cy - h / 2, w, h, { alpha });
  g.blit(art.logo.crown, cx - w / 2 + 28, cy, { alpha });
  paint(g, label, cx - w / 2 + 52, cy + 1, 14, 'left', { alpha });
}

// The signs the menus hang on (src/sign.js): the title's, the pause's, the game
// over's, laid out on 768 x 1364 and moved down by signShift() on a taller screen.
// The title's is small, so that the lawn and the prince are seen under it: its
// rows (sign.js signOf: a row more is a line more here, and the sign is as high
// as they need) are the name, PLAY with a line over it that says how far he
// is, and a row of boards: the story behind the game, the stats, the
// settings, sound.
const TITLE_ROWS = [['name', 264], ['play', 156], ['more', 84]];
export const SIGNS = {
  title: signOf(TITLE_ROWS, { y: 108 }),     // down to 648; the prince hops under it
  pause: { x: 124, y: H_MIN / 2 - signHeight(4) / 2, w: 520, h: signHeight(4) },
  over: { x: 44, y: 280, w: 680, h: signHeight(8) },   // a row per board: cause, three counts, best, TRY AGAIN, MENU
};
// The sign screens sit centred on a screen taller than 1364: everything keyed
// to a sign (the signs, their buttons, the title's lettering) moves by this.
export const signShift = () => (H - H_MIN) / 2;
export const shiftZone = (z, dy = 0) => { const d = signShift() + dy; return d ? { ...z, y: z.y + d } : z; };
// How far a sign moves to be lowered in from above the screen, or pulled up out of it.
export const signTravel = (S) => S.y + signShift() + S.h + 24;

// A screen of its own (the towers', the stats'): a sign as high as the screen, with nothing of the game behind it
// but this colour. Where such a sign begins, and how much height its rows have between them, on the screen as it
// is now.
export const SCREEN_BACK = '#0d2a2f';
export function screenInner() {
  const top = SAFE.top + 16, boards = Math.max(12, Math.floor((H - top - SAFE.bottom - 16 - 2 * FRAME + 4) / BOARD));
  return { top, inner: boards * BOARD - 4 };
}

// The screen behind PLAY (title.js drawTowers), where every round is begun: the endless climb's, which is the
// game, or, on a visit that asks for the towers (stages.js TOWERS), theirs. Its rows: a head (BACK, its name,
// the stars he has), a picture (the tower without end, or the chart of the towers; it takes what height is left:
// the taller the screen, the taller it is), a board (the endless climb's choice and his numbers, or what there is
// to say of the tower chosen), and CLIMB; and under the head, only if the towers are in the menu (TOWERS.menu),
// the switch between the two. Worked out for the screen as it is now: the sign's place, every row's, the
// picture's measures and the zones. The endless climb's choice is a row of boards right of its label: the
// weather it is climbed in (ENDLESS_WEATHER; auto: as it comes). (Where it starts was one too, until 2026-12-05:
// it always starts on the lawn, and a door leads into a room and out again, flow.js `visit`. And whether the
// tower's doors are open, until 2026-12-08: they always are.) `staged`: the towers' screen.
const TOWERS_ROWS = { head: 84, tabs: 68, about: 432, endless: 320, play: 120 };
export const ENDLESS_WEATHER = ['auto', 'clear', 'rain', 'storm', 'snow', 'blizzard', 'golden'];
export function towersLayout(staged = false) {
  const { top, inner } = screenInner(), R = TOWERS_ROWS, tabs = TOWERS.menu ? R.tabs : 0, about = staged ? R.about : R.endless;
  const S = signOf([['head', R.head], ['tabs', tabs], ['chart', inner - R.head - tabs - about - R.play], ['about', about], ['play', R.play]], { y: top });
  const C0 = S.at.chart, n = 7, col = 96, foot = 56;
  const chart = { x: (W - n * col) / 2, y: C0.y + 12, w: n * col, h: C0.h - 24, col, n, foot };
  const ty = S.at.tabs.y + 4, ay = S.at.about.y, bx = 252;
  return {
    sign: S, at: S.at, chart,
    back: { id: 'back', x: S.x + 36, y: S.at.head.y + 14, w: 132, h: 52 },
    play: { id: 'play', x: W / 2 - 248, y: S.at.play.y + 12, w: 496, h: 88 },
    tabs: TOWERS.menu ? [{ id: 'tab.endless', x: 76, y: ty, w: 302, h: 56 }, { id: 'tab.stages', x: 390, y: ty, w: 302, h: 56 }] : [],      // (the endless climb first: it is what the game is)
    tower: (i) => ({ id: 'tower' + (i + 1), x: chart.x + i * col, y: chart.y, w: col, h: chart.h }),
    endless: {
      weather: ENDLESS_WEATHER.map((key, i) => ({ id: 'en.weather.' + key, key, x: bx + i * 60, y: ay + 84, w: 56, h: 56 })),
    },
  };
}

const MORE = SIGNS.title.at.more.y + 14;      // the title's row of boards
export const ZONES = {
  pause: { id: 'pause', x: W - 84, get y() { return 112 + SAFE.top; }, w: 64, h: 64 },
  sound: { id: 'sound', x: W - 164, get y() { return 112 + SAFE.top; }, w: 64, h: 64 },
  boost: { id: 'boost', x: W - 190, get y() { return H - 200 - SAFE.bottom; }, w: 160, h: 160 },
  // on the title's sign: PLAY (it leads to the towers' screen), and under it how it began (origin.js: the story
  // behind the game), the stats' screen (stats.js), the settings' sign (settings.js) and sound
  play: { id: 'play', x: W / 2 - 248, y: SIGNS.title.at.play.y + 52, w: 496, h: 88 },     // a ribbon: its tails take the outer 48 px
  origin: { id: 'origin', x: 68, y: MORE, w: 160, h: 56 },
  stats: { id: 'stats', x: 240, y: MORE, w: 160, h: 56 },
  settings: { id: 'settings', x: 412, y: MORE, w: 220, h: 56 },
  titleSound: { id: 'sound', x: 644, y: MORE, w: 56, h: 56 },
  // Rapunzel, peeking over the title sign's upper right corner: a tap and she tells the opening story again
  story: { id: 'story', x: SIGNS.title.x + SIGNS.title.w - 108 - 48, y: SIGNS.title.y - 88, w: 96, h: 96 },
  // on the game over's and the pause's sign
  again: { id: 'again', x: W / 2 - 272, y: 684, w: 544, h: 88 },
  menu: { id: 'menu', x: W / 2 - 112, y: 808, w: 224, h: 56 },
  pauseMenu: { id: 'menu', x: W / 2 - 112, y: 720, w: 224, h: 60 },
};

// The game-over summary: once the sign hangs, the height counts up with
// ticks, then the suns (a pickup chime each), then the stomps (a thud
// each), then the best height or NEW BEST!; the buttons wake after that.
// A tap while it runs finishes it at once. Times are seconds of game-over.
export function summaryPlan(world, isNewBest) {
  const h = world.heightM, suns = world.suns, stomps = world.stomps;
  const rows = [];
  let t = 0.9;                                             // the sign hangs
  const add = (key, n, dur) => { rows.push({ key, n, from: t, dur }); t += dur + 0.3; };
  add('climbed', h, Math.min(1.3, 0.3 + h / 250));
  add('suns', suns, Math.min(0.9, suns * 0.09));
  add('stomps', stomps, Math.min(0.9, stomps * 0.11));
  // (the endless tower: how often he reached Rapunzel on the way, flow.js `top`; a row more, and the sign a board higher)
  const tops = world.route ? 0 : world.tops || 0;
  if (tops > 0) add('rapunzel', tops, Math.min(0.6, tops * 0.2));
  const best = t;
  return { rows, best, extra: tops > 0 ? 1 : 0, ready: best + (isNewBest ? 0.6 : 0.25) };
}
const wordWidthGold = (L, str) => wordWidth(L.gold2, str);
const rowValue = (row, t) => (row.dur > 0 ? row.n * clamp((t - row.from) / row.dur, 0, 1) : t >= row.from ? row.n : 0);

// A first climb's hints (tips.js), as their card says them (drawTip): the word for each, how it is done by how
// this player steers and boosts, what the card says when it has been done; where the card is and how big.
const TIP = {
  word: { steer: 'STEER', boost: 'BOOST', fall: 'FALLING? BOOST!', punch: 'BOOST THROUGH ENEMIES', pogo: 'BOUNCE ON ENEMIES', rocket: 'ROCKET', tongue: 'TONGUE', catch: 'CATCH HIM', leap: 'LEAP' },      // (`rocket`, `tongue`, `catch`, `leap`: the witch's spell, spells.js: Lord Springalot climbs, or he as a frog, or the good fairy catches him asleep, or the squirrel runs up its tree with him)
  side: 'hold a side of the screen', swipe: 'slide your finger', tilt: 'lean your phone', keys: 'hold an arrow key',
  flame: 'tap the flame', space: 'press space', holdFlame: 'hold the flame', holdSpace: 'hold space', anywhere: 'tap to leap across',
  land: 'come down on top of them', done: "That's it!", go: 'tap to go on', goKey: 'space to go on',
  y: 272, w: 340, h: 108,
};

export class HUD {
  constructor(game) {
    this.game = game; this.summary = null;
    // the boost's flames: the round they were last drawn for, its charge then, and when each one was lit
    this.flames = { world: null, last: 0, lit: new Array(BOOST_CHARGES).fill(-9) };
    // the lessons' picture (drawHint): which one is up, how far it has faded in, and its own clock
    this.hint = { kind: null, a: 0, t: 0 };
    // a first climb's hint (drawTip): the card that is up, how far it has popped up, what it says and its clock
    this.card = { kind: null, k: 0, cheer: false, tap: false, t: 0 };
  }

  beginSummary(world, isNewBest) {
    this.summary = { plan: summaryPlan(world, isNewBest), isNewBest, played: { climbed: 0, suns: 0, stomps: 0, rapunzel: 0, best: false }, tickT: -1 };
  }
  summaryDone(t) { return !this.summary || t >= this.summary.plan.ready; }
  // Finish the counting now; returns the time to jump to. Nothing is heard for the skipped part.
  skipSummary() {
    const s = this.summary;
    for (const r of s.plan.rows) s.played[r.key] = r.n;
    s.played.best = true;
    return s.plan.ready;
  }
  // The counting's sounds, from the game-over update.
  updateSummary(t) {
    const s = this.summary;
    if (!s) return;
    for (const r of s.plan.rows) {
      const v = Math.floor(rowValue(r, t));
      if (v <= s.played[r.key]) continue;
      if (r.key === 'climbed') { if (t - s.tickT >= 0.05) { audio.tick(); s.tickT = t; } s.played.climbed = v; }
      else { s.played[r.key]++; if (r.key === 'suns') audio.pickup(false); else if (r.key === 'rapunzel') audio.heart(); else audio.stomp(false); }
    }
    if (!s.played.best && t >= s.plan.best) { s.played.best = true; if (s.isNewBest) audio.milestone(); }
  }

  // Register touch zones for this frame.
  layout(mode) {
    const input = this.game.input;
    const zones = [];
    if (mode === 'playing') { zones.push(ZONES.pause, ZONES.sound); if (input.isTouch) zones.push(ZONES.boost); }
    if (mode === 'paused') zones.push(ZONES.pause, ZONES.sound, shiftZone(ZONES.pauseMenu));
    if (mode === 'title') {
      // (the settings' sign, while it is open, hangs in the title's place with boards of its own)
      if (this.game.settings.open) zones.push(...this.game.settings.zones());
      else {
        zones.push(shiftZone(ZONES.play), shiftZone(ZONES.titleSound), shiftZone(ZONES.origin), shiftZone(ZONES.stats), shiftZone(ZONES.settings), shiftZone(ZONES.story));
      }
    }
    if (mode === 'stats') zones.push(...this.game.stats.zones());
    if (mode === 'controls' && this.game.controls) zones.push(...this.game.controls.zones());      // (the scene in which the controls are chosen and tried, controls.js)
    if (mode === 'towers') {
      const L = towersLayout(this.game.staged);
      zones.push(L.back, L.play, ...L.tabs);
      if (this.game.staged) for (let i = 0; i < L.chart.n; i++) zones.push(L.tower(i));
      else zones.push(...L.endless.weather);
    }
    if (mode === 'gameover') { const X = this.summary && this.summary.plan.extra ? BOARD : 0; zones.push(ZONES.sound, shiftZone(ZONES.again, X), shiftZone(ZONES.menu, X)); }      // (a row more: the buttons a board lower)
    input.buttonZones = zones;
  }

  drawPlaying(g, world) {
    const pl = world.player, art = this.game.art;
    g.layer('hud');
    const top = SAFE.top, bottom = SAFE.bottom;
    // Height
    g.text(`${world.heightM} m`, 28, top + 64, 40, '#fff');
    if (this.game.best > 0) g.text(`best ${this.game.best} m`, 28, top + 112, 16, '#cfe8e3');
    if (world.suns) { g.blit(art.creatures.sun[0], 44, top + 152, { glow: 0.5 }); g.text(`${world.suns}`, 76, top + 154, 18, '#ffe9a0'); }
    // in stages: which tower he is climbing
    const stage = world.stageInfo;
    if (stage) g.text(`tower ${stage.tower}`, 28, top + 196, 16, '#cfe8e3');
    // in the endless tower: where Rapunzel's balcony is, about (flow.js `top`)
    const goal = stage ? 0 : world.topGoalM;
    if (goal) g.text(`Rapunzel ${goal} m`, 28, top + 196, 16, '#ffd0dc');
    // and his lives: a little prince for each he still has, this one included (in the endless tower, where no
    // tower is named, a line higher; none where a climb has but one)
    if (isFinite(world.lives) && (stage || world.endlessLives > 1)) for (let i = 0, A = art[FIGURES[world.climber] ? FIGURES[world.climber].art : 'prince'], k = A.lifeScale || 0.5, y = top + (stage || goal ? 258 : 222); i < world.lives; i++) g.blit(A.life, 44 + i * 44, y, { sx: k, sy: k });      // (his head, whoever climbs)
    // Hearts
    for (let i = 0; i < MAX_HEARTS; i++) {
      const full = i < pl.hearts;
      g.blit(full ? art.creatures.heart : art.creatures.heartEmpty, W - 48 - i * 50, top + 60, full ? { glow: 0.35 } : undefined);
    }
    // The power-up that runs: its picture and the time left as a bar on a
    // board, top centre, rimmed in its colour; it blinks through its last
    // moments like the effect on the prince.
    if (pl.power && pl.alive) {
      const P = POWERS[pl.power], k = clamp(pl.powerT / pl.powerMax, 0, 1);
      const cx = W / 2, cy = top + 62;
      const on = pl.powerT > POWER_WARN || Math.floor(pl.powerT * 9) % 2 === 0;
      drawPlankTag(g, cx - 84, cy - 34, 168, 68, { nails: false, rim: on ? P.color : null });
      g.blit(art.powerups[pl.power][0], cx - 44, cy, { glow: 0.2, alpha: on ? 1 : 0.5 });
      g.rect(cx - 12, cy - 12, 80, 24, C.barkShadow);
      g.rect(cx - 8, cy - 8, 72, 16, C.plankDark);
      g.rect(cx - 8, cy - 8, Math.round(72 * k / 4) * 4, 16, P.color, on ? 1 : 0.5, { glow: 0.2 });
    }
    this.drawBoost(g, world);
    this.drawHint(g, world);
    this.drawTip(g, world);
    // Buttons
    iconButton(g, ZONES.pause, art.hud.pause);
    iconButton(g, ZONES.sound, speakerIcon(this.game));
    world.fairy.drawSpeech(g, world.cam);      // what the good fairy says (fairy.js)
    // Toasts
    let ty = H * 0.3;
    for (const t of world.toasts) {
      const a = clamp(t.life / 0.4, 0, 1);
      const pop = easeOutBack(clamp((t.maxLife - t.life) / 0.25, 0, 1));
      // fit long toasts (the pixel font is ~1 em wide per character)
      const size = Math.min(30, Math.floor((W - 80) / Math.max(1, t.text.length)));
      g.text(t.text, W / 2, ty, size, t.color, 'center', true, { alpha: a, scale: pop, glow: 0.35 });
      ty += 46;
    }
  }

  // The boost. Bottom left a flame for each charge, as the hearts are: it
  // burns (two frames, each flame in its own time) while the charge is whole,
  // is a small flame at the foot of the unlit one at half a charge (a landing
  // brings half), and is out when spent; a flame that has just caught hops.
  // On a touch screen the button, bottom right: a wooden hoop around a dark
  // glass the game shows through, the big flame in it. With a boost to give
  // it has the gold rim of a chosen board and burns; just used, it is pressed
  // in for the moment the next one has to wait; with none, the flame is out,
  // and a tap all the same shakes what is empty (the label goes red).
  drawBoost(g, world) {
    const pl = world.player, A = this.game.art.hud, t = world.time, f = this.flames;
    if (f.world !== world) { f.world = world; f.last = pl.boost; f.lit.fill(-9); }
    for (let i = 0; i < BOOST_CHARGES; i++) if (pl.boost >= i + 1 && f.last < i + 1) f.lit[i] = t;
    f.last = pl.boost;
    const denied = pl.boostDenied > 0;
    const shake = denied ? (Math.floor(pl.boostDenied * 30) % 2 ? 4 : -4) : 0;
    const bx = 28, by = H - 52 - SAFE.bottom;
    // (the boost is not his yet, the first level of the tower's journey, world.js hasBoost: nothing of it is
    // shown; the button only while the good fairy's bubble waits for his press)
    const has = world.hasBoost;
    if (!has && !world.held) return;
    if (has) g.text(pl.fig.rocket ? 'rocket' : pl.fig.tongue ? 'tongue' : pl.fig.wand ? 'wand' : pl.fig.runner ? 'leap' : 'boost', bx, by - 64, 14, denied ? '#ff9ab8' : '#cfe8e3');
    if (has) for (let i = 0; i < BOOST_CHARGES; i++) {
      const part = pl.boost - i, x = bx + 20 + i * 48;
      if (part >= 0.75) {      // (the prince's charges come in halves; the lord's rocket burns them down by degrees)
        const hop = t - f.lit[i] < 0.14;
        g.blit(A.flame[Math.floor(t * 5 + i * 0.7) % 2], x, by - (hop ? 8 : 0), { glow: hop ? 1 : 0.5 });
      } else if (part >= 0.25) g.blit(A.flameHalf, x + shake, by, { glow: 0.2 });
      else g.blit(A.flameOff, x + shake, by);
    }
    if (!this.game.input.isTouch) return;
    const z = ZONES.boost, can = !has ? world.fairyWaits : pl.fig.rocket ? pl.boost > 0.02 : pl.boost >= 1;
    const down = pl.boostCooldown > 0;
    const cx = z.x + z.w / 2 + (can ? 0 : shake), cy = z.y + z.h / 2 + (down ? 4 : 0);
    if (!down) g.blit(A.hoop, cx + 4, cy + 8, { tint: '#000000', alpha: 0.25 });
    g.blit(A.lens, cx, cy, { tint: C.uiDark, alpha: 0.6 });
    if (can) g.blit(A.lens, cx, cy, { tint: C.flame3, alpha: 0.22 });
    g.blit(A.hoop, cx, cy);
    if (can) g.blit(A.rim, cx, cy, { glow: 0.4 });
    if (can) g.blit(A.bigFlame[Math.floor(t * (down ? 14 : 5)) % 2], cx, cy + 44, { glow: down ? 1 : 0.6 });
    else g.blit(pl.boost > 0 ? A.bigFlameHalf : A.bigFlameOff, cx, cy + 44, pl.boost > 0 ? { glow: 0.2 } : undefined);
  }

  // The first tower's lessons (lessons.js) say what to do now in a picture, not
  // in a sentence: the game is in English and a child cannot read it, and a
  // picture is read without stopping. `world.hint` names it: 'right' or
  // 'left', which side to steer to, 'boost', and 'punch', the boost through
  // the crow over him (the same picture, and rings about the crow). Two
  // things are shown. By the prince, three arrowheads lit one after the
  // other: where he is to go (to that side; for the boost, up). And at the screen's edge how this
  // player does that (settings.js): a gloved hand that holds that side of
  // the screen down, or slides that way, a phone that leans, a key; for the
  // boost a hand that taps the flame's button (Lord Springalot's rocket: it
  // holds it), or the space bar. A word under it, the game's own for it.
  // The hand for a side lies over that side's trunk, which is where a thumb
  // rests and where nothing of the game is in its way. It fades in and out,
  // and one picture goes before the next comes. The boost's picture is also
  // what the good fairy's bubble waits for ('go', fairy.js), for whoever
  // plays, taught or not, with a line that says so.
  drawHint(g, world) {
    const want = world.hint, h = this.hint, dt = this.game.dt || 0;
    if (h.kind !== want && h.a <= 0) { h.kind = want; h.t = 0; }
    h.a = clamp(h.a + (h.kind && h.kind === want ? 4 : -5) * dt, 0, 1);
    if (!h.kind || h.a <= 0) return;
    h.t += dt;
    const A = this.game.art.hud, input = this.game.input, a = h.a, t = h.t;
    const steer = this.game.settings.v.steer, touch = input.isTouch, pl = world.player, cam = world.cam;
    const word = (str, x, y) => g.text(str, x, y, 18, '#ffffff', 'center', true, { alpha: a });
    // the rings a press sends out: three sizes, one after the other, fading
    const rings = (x, y, age) => { if (age < 0 || age >= 0.6) return; const i = age < 0.14 ? 0 : age < 0.32 ? 1 : 2; g.blit(A.hintRing[i], x, y, { alpha: a * (1 - age / 0.6) }); };
    // a hand whose finger comes down at (x, y) when `down` is 1 and is lifted off it when 0 (`flip`: the left hand)
    const hand = (x, y, down, flip) => g.blit(A.hand, x + (flip ? -1 : 1) * Math.round((1 - down) * 3) * 4, y + Math.round((1 - down) * 4) * 4, { alpha: a, flip });
    // where he is to go: three arrowheads from (x, y) on, `step` apart, lit one after the other
    const lead = (x, y, dx, dy, o) => { for (let i = 0; i < 3; i++) g.blit(A.arrowhead, x + dx * i, y + dy * i, { ...o, alpha: a * (Math.floor(t * 5) % 4 === i ? 1 : 0.4) }); };
    const px = cam.sx(pl.x), py = cam.sy(pl.y);
    if (h.kind === 'stomp') {
      // (a first climb's hint, tips.js: down onto the creature under him; nothing is pressed for it)
      const e = world.hintAt;
      lead(px, py + 30, 0, 36, { rot: Math.PI / 2 });
      if (e && e.alive && !e.dead) rings(cam.sx(e.x), cam.sy(e.y), t % 0.8);
      return;
    }
    if (h.kind === 'boost' || h.kind === 'punch' || h.kind === 'go') {
      // ('go': the good fairy holds him in her bubble and waits for a boost, fairy.js; a tap, whoever climbs, and
      // the one thing here that is said in words as well, for it is said to everybody and the game stands still)
      const go = h.kind === 'go', rocket = pl.fig.rocket && !go, ready = go || (rocket ? pl.boost > 0.02 : pl.boost >= 1);
      lead(px, py - pl.h - (go ? 76 : 44), 0, -36, { rot: -Math.PI / 2 });
      if (go) g.text(FAIRY.prompt, W / 2, H - 270 - SAFE.bottom, 30, '#fff2a8', 'center', true, { alpha: a * (0.88 + 0.12 * Math.sin(t * 6)), glow: 0.35 });
      // through the crow that keeps over him: rings about it, as about what is to be pressed
      const crow = h.kind === 'punch' ? world.hintAt : null;
      if (crow && crow.alive && !crow.dead) rings(cam.sx(crow.x), cam.sy(crow.y), t % 0.8);
      if (!touch) {
        // the space bar, pressed and let go
        const x = W / 2, y = H - 190 - SAFE.bottom, down = rocket ? t % 2.2 < 1.7 : t % 0.9 < 0.3;
        g.blit(A.keyWide, x, y + (down ? 4 : 0), { alpha: a });
        g.text('space', x, y + (down ? 4 : 0) - 2, 16, '#3b2a1e', 'center', false, { alpha: a });
        if (!go) word(rocket ? 'hold' : 'tap', x, y - 52);
        return;
      }
      // the flame's button: its rim flares, and a finger taps it
      const z = ZONES.boost, cx = z.x + z.w / 2, cy = z.y + z.h / 2, fx = cx - 46, fy = cy + 2;
      const period = rocket ? 2.2 : 0.9, u = t % period, down = rocket ? u > 0.15 && u < 1.8 : u < 0.3;
      if (ready) g.blit(A.rim, cx, cy, { alpha: a * (0.5 + 0.5 * Math.sin(t * 9)), glow: 1 });
      rings(fx, fy, rocket ? (u - 0.15) % 0.8 : u);
      hand(fx, fy, down ? 1 : 0, false);
      word(rocket ? 'hold' : 'tap', cx, z.y - 26);
      return;
    }
    const dir = h.kind === 'left' ? -1 : 1, flip = dir < 0;
    lead(px + dir * 68, py - 112, dir * 36, 0, { flip });
    const x = W / 2 + dir * 320, y = H - 440 - SAFE.bottom;
    if (!touch) {
      // the arrow key, held down
      const down = t % 2.2 > 0.2 && t % 2.2 < 1.9;
      g.blit(A.key, x, y + 26 + (down ? 4 : 0), { alpha: a, flip });
      word('hold', x, y + 82);
    } else if (steer === 'tilt' && input.tiltEnabled) {
      // the phone, leaned to that side and back
      const u = (t % 2) / 2, lean = easeInOutCubic(u < 0.3 ? u / 0.3 : u < 0.75 ? 1 : (1 - u) / 0.25);
      g.blit(A.phone, x - dir * 8, y + 42, { alpha: a, rot: dir * 0.42 * lean });
      word('lean', x, y + 116);
    } else if (steer === 'swipe') {
      // a finger set down, slid that way, and lifted
      const u = (t % 1.8) / 1.8, down = u > 0.1 && u < 0.8, slide = easeInOutCubic(clamp((u - 0.2) / 0.45, 0, 1));
      hand(x + dir * (slide * 72 - 72), y, down ? 1 : 0, flip);
      word('slide', x - dir * 16, y + 116);
    } else {
      // a finger that holds this side of the screen down
      const u = t % 2.4, down = u > 0.15 && u < 2.1;
      rings(x, y, (u - 0.15) % 0.9);
      hand(x, y, down ? 1 : 0, flip);
      word('hold', x, y + 116);
    }
  }

  // A first climb's hint (tips.js) is a card that pops up under the HUD's top: a board with the word for what
  // there is to do, and under it how this player does it (settings.js; the picture beside it shows the same,
  // drawHint). When he has done it the card says so, rimmed in gold, and goes; one card goes before the next
  // comes. Where a hint asks for nothing but to be read, a line under the card says that a tap goes on.
  drawTip(g, world) {
    const n = world.tip, c = this.card, dt = this.game.dt || 0, kind = n ? n.kind : null;
    if (c.kind !== kind && c.k <= 0) c.kind = kind;
    c.k = clamp(c.k + (c.kind && c.kind === kind ? 5 : -8) * dt, 0, 1);
    if (!c.kind || c.k <= 0) return;
    c.t += dt;
    if (n && c.kind === kind) { c.cheer = n.state === 'cheer'; c.tap = world.tips.tapGoes; }
    const input = this.game.input, touch = input.isTouch, steer = this.game.settings.v.steer, rocket = world.player.fig.rocket;
    const how = c.cheer ? TIP.done
      : c.kind === 'steer' || c.kind === 'catch' ? (!touch ? TIP.keys : steer === 'tilt' && input.tiltEnabled ? TIP.tilt : steer === 'swipe' ? TIP.swipe : TIP.side)      // (`catch`: the steering moves the good fairy's cushion)
        : c.kind === 'leap' ? (touch ? TIP.anywhere : TIP.space)      // (`leap`: the squirrel's, any press)
        : c.kind === 'pogo' ? TIP.land : rocket ? (touch ? TIP.holdFlame : TIP.holdSpace) : touch ? TIP.flame : TIP.space;
    const title = TIP.word[c.kind], w = Math.max(TIP.w, title.length * 28 + 72, how.length * 18 + 72), x = Math.round((W - w) / 8) * 4, y = SAFE.top + TIP.y;
    const a = clamp((c.k - 0.45) * 2.4, 0, 1);
    g.mark();
    drawPlankTag(g, x, y, w, TIP.h, { on: c.cheer });
    g.scaleSince(W / 2, y + TIP.h / 2, easeOutBack(c.k));
    paint(g, title, W / 2, y + 38, 28, 'center', { alpha: a });
    paint(g, how, W / 2, y + 78, 18, 'center', { alpha: a });
    if (c.tap && n) g.text(touch ? TIP.go : TIP.goKey, W / 2, y + TIP.h + 34, 22, '#fff2a8', 'center', true, { alpha: a * (0.85 + 0.15 * Math.sin(c.t * 6)), glow: 0.3 });
  }

  // One-line message at the top, used for device hints (e.g. iOS silent switch).
  drawNotice(g, str, t) {
    const a = clamp(t / 0.4, 0, 1);
    g.layer('overlay');
    g.roundRect(24, SAFE.top + 196, W - 48, 64, 12, { fill: 'rgba(16,32,36,0.8)', stroke: C.uiLine, width: 3, alpha: a });
    g.text(str, W / 2, SAFE.top + 228, 13, '#ffe9a0', 'center', false, { wrap: W - 100, alpha: a });
  }

  drawPaused(g) {
    const S = SIGNS.pause, art = this.game.art, sy = S.y + signShift();
    g.layer('overlay');
    g.rect(0, 0, W, H, 'rgba(8,16,20,0.5)');
    drawSign(g, art, S.x, sy, S.w, S.h);
    drawWord(g, art.logo.gold2, 'PAUSED', W / 2, sy + 118, { glow: 0.3 });
    paint(g, this.game.input.isTouch ? 'tap to continue' : 'tap or press P to continue', W / 2, sy + 164, 14, 'center');
    tagButton(g, shiftZone(ZONES.pauseMenu), 'MENU');
    iconButton(g, ZONES.pause, art.hud.pause);
    iconButton(g, ZONES.sound, speakerIcon(this.game));
  }

  // The sign is lowered in from above with the verdict, then the summary
  // counts up row by row (see summaryPlan); the buttons wake up after it.
  drawGameOver(g, world, t, isNewBest) {
    const art = this.game.art, L = art.logo;
    const plan = (this.summary && this.summary.plan) || summaryPlan(world, isNewBest);
    const X = plan.extra ? BOARD : 0, S = X ? { ...SIGNS.over, h: SIGNS.over.h + X } : SIGNS.over;      // (a row more, for Rapunzel reached in the endless tower: the sign a board higher)
    const a = clamp(t / 0.4, 0, 1);
    const dy = -signTravel(S) * (1 - easeOutBack(clamp(t / 0.7, 0, 1), 0.8));
    const Y = (y) => S.y + signShift() + y + dy;
    const shift = (z) => shiftZone(z, dy + X);
    const ix = S.x + FRAME, iw = S.w - 2 * FRAME;
    const boardY = (i) => Y(FRAME + i * BOARD + 34);         // the centre line of board i
    g.layer('overlay');
    g.rect(0, 0, W, H, '#081014', 0.55 * a);
    drawSign(g, art, S.x, Y(0), S.w, S.h);
    const cause = world.player.deathCause === 'caught' ? 'The witch got Sir Bouncealot!' : 'Sir Bouncealot fell...';
    paint(g, cause, W / 2, boardY(0), 18, 'center', { color: INK_RED });
    // the rows: a symbol, the label, a dotted leader, the value counting up
    const icons = { climbed: art.sign.tower, suns: art.creatures.sun[0], stomps: art.sign.star, rapunzel: art.creatures.heart };
    const labels = { climbed: 'CLIMBED', suns: 'SUNS', stomps: 'STOMPS', rapunzel: 'RAPUNZEL' };
    plan.rows.forEach((row, i) => {
      const k = clamp((t - row.from + 0.15) / 0.2, 0, 1);    // the row slides in just before its count
      if (k <= 0) return;
      const cy = boardY(i + 1), slide = (1 - k) * 24;
      const v = rowValue(row, t), done = t >= row.from + row.dur;
      const pop = done ? 1 + 0.18 * (1 - easeOutBack(clamp((t - row.from - row.dur) / 0.25, 0, 1))) : 1;
      g.blit(icons[row.key], ix + 40 + slide, cy, { alpha: k, glow: row.key === 'suns' ? 0.4 : 0.2 });
      paint(g, labels[row.key], ix + 80 + slide, cy + 1, 16, 'left', { alpha: k });
      const text = row.key === 'climbed' ? `${Math.floor(v)} m` : `${Math.floor(v)}`;
      const vx = ix + iw - 24;
      drawWord(g, L.gold2, text, vx, cy + L.gold2.body / 2 - 2, { align: 'right', alpha: k, glow: 0.3 * k, scale: pop });
      const x0 = ix + 80 + labels[row.key].length * 16 + 20, x1 = vx - wordWidthGold(L, text) - 20;
      for (let x = Math.ceil(x0 / 16) * 16; x < x1; x += 16) g.rect(x, cy - 2, 4, 4, '#3b2a1e', 0.4 * k);
    });
    // the best height, or NEW BEST! with sparkles
    if (t >= plan.best) {
      const k = clamp((t - plan.best) / 0.3, 0, 1), cy = boardY(4 + (plan.extra || 0));
      if (isNewBest) {
        drawWord(g, L.pink2, 'NEW BEST!', W / 2, cy + L.pink2.body / 2 - 2, { glow: 0.5, scale: easeOutBack(k), dy: (i) => Math.max(0, Math.sin(world.time * 3 - i * 0.5)) * -6 });
        [[-230, -18], [230, -14], [-200, 22], [205, 20]].forEach(([dx, dyy], i) => g.blit(art.sign.sparkle, W / 2 + dx, cy + dyy, { alpha: k * (0.55 + 0.45 * Math.sin(world.time * 7 + i * 1.7)), glow: 0.6 }));
      } else drawBest(g, art, W / 2, cy, this.game.best, k);
    }
    const ready = clamp((t - plan.ready) / 0.3, 0, 1);
    ribbonButton(g, art, shift(ZONES.again), 'TRY AGAIN', { alpha: ready, t: world.time });
    tagButton(g, shift(ZONES.menu), 'MENU', { alpha: ready });
    iconButton(g, ZONES.sound, speakerIcon(this.game));
  }
}
