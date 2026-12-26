import { W, H, STORAGE_KEY } from './config.js';
import { PAL as C } from './palette.js';
import { platform } from './platform.js';
import { signOf, drawSign, paint, drawPlankTag } from './sign.js';
import { tagButton, leaderRow, screenInner, SCREEN_BACK } from './hud.js';
import { drawWord } from './art/logo.js';

// The stats: what has been done in all the rounds on this device, counted as it happens and kept; and the screen
// that shows it (the title's STATS board).
//
// Counted: the rounds, the metres climbed (what each round got up, the towers of a round one after the other), the
// time in a round, the bounces, the boosts, the doors gone through, the treasuries found and the chests opened in
// them, the times he reached Rapunzel (a tower's top, and every landing on her balcony on the way up the endless
// tower, flow.js `top`); the suns, hearts and lanterns collected and the power-ups by kind; the
// enemies beaten by kind (stomped, or knocked away with the boost); the hearts lost by what took them, the lives
// lost (every time he fell or lost his last heart) and how many of those were falls. Beside them, not on the
// screen: the witch's spells' games ended by kind (world.js endSpell), and the most in one climb (`most`: the
// longest chain, the suns), which Game Center's achievements are worked out from (gamecenter.js).
//
// The counting hangs on the world's hooks, as the simulator's does (web/dev/sim.js): the world knows nothing of
// it, and a world nobody watches (the simulator's, the story's, a finale's own) counts nothing. A visit with a
// helper that makes the round another one (?at=, ?spawn=, ?stage=, ?tower=, ?lives=, ...) counts nothing either.
//
// Kept under a key of its own beside the game's save (STORAGE_KEY + '.stats'), through platform.storage: in a
// browser that is its local storage, in the app the shell's UserDefaults (every key with the game's prefix is
// kept there). Written when something is over, never in a frame: a door, a life, a pause, the round's end.
export const STATS_KEY = STORAGE_KEY + '.stats';
const COUNTS = ['rounds', 'm', 'time', 'bounces', 'boosts', 'doors', 'vaults', 'chests', 'tops', 'suns', 'hearts', 'lanterns', 'lives', 'falls'];
const TABLES = ['powers', 'beaten', 'hits', 'spells', 'most'];
const blank = () => { const v = {}; for (const k of COUNTS) v[k] = 0; for (const k of TABLES) v[k] = {}; return v; };
// What an enemy counts as: the scissors are the witch's, the hand out of a window is a guard's, the spider sits in
// its web, and inside the tower a flock is one of bats.
const AS = { scissors: 'witch', grabber: 'guard', web: 'spider', flask: 'imp' };
const kindOf = (e) => (!e || !e.kind ? 'other' : e.kind === 'flock' && e.bats ? 'bat' : AS[e.kind] || e.kind);
const CHEATS = ['at', 'spawn', 'stage', 'tower', 'lives', 'len', 'room', 'scene', 'storm', 'flow', 'rapunzel', 'reached', 'spell', 'figure'];

export class Stats {
  constructor(game) {
    this.game = game;
    this.v = blank();
    this.on = true;       // false: nothing is counted on this visit (a dev helper is at work)
    this.dirty = false;   // something was counted since it was last written
    this.mark = null;     // in a round: the height and the suns that are counted already
  }
  // (?storm= is null when it is not there, the others are empty or 0)
  forVisit(dev) { this.on = !CHEATS.some((k) => dev[k] != null && dev[k] !== '' && dev[k] !== 0); }
  load() {
    this.v = blank();
    try {
      const s = JSON.parse(platform.storage.get(STATS_KEY) || '{}');
      const n = (x) => (isFinite(+x) && +x > 0 ? +x : 0);
      for (const k of COUNTS) this.v[k] = n(s[k]);
      for (const k of TABLES) if (s[k] && typeof s[k] === 'object') for (const kind of Object.keys(s[k])) if (n(s[k][kind])) this.v[k][kind] = n(s[k][kind]);
    } catch (_) { /* a save that cannot be read: from nothing */ }
  }
  save() {
    if (!this.dirty) return;
    this.dirty = false;
    try { platform.storage.set(STATS_KEY, JSON.stringify({ ...this.v, time: Math.round(this.v.time) })); } catch (_) { /* ignore */ }
  }
  add(key, n = 1) { if (this.on && n > 0) { this.v[key] += n; this.dirty = true; } }
  of(table, kind, n = 1) { if (this.on) { const T = this.v[table]; T[kind] = (T[kind] || 0) + n; this.dirty = true; } }
  // The most of something in one climb (`most`: chain, suns), kept when it is more than before.
  best(kind, n) { if (this.on && n > (this.v.most[kind] || 0)) { this.v.most[kind] = n; this.dirty = true; } }
  sum(table) { let n = 0; const T = this.v[table]; for (const k in T) n += T[k]; return n; }
  // What took the most hearts, or null.
  get worst() { let best = null; const T = this.v.hits; for (const k in T) if (k !== 'other' && (!best || T[k] > T[best])) best = k; return best; }

  // The game's world: every hook that says something happened counts it first.
  watch(world) {
    const before = (name, fn) => { const was = world[name].bind(world); world[name] = (a, b, c) => { fn(a, b, c); return was(a, b, c); }; };
    before('onPlayerLand', (pl, p) => { if (world.started && p.kind !== 'ground') this.add('bounces'); });
    before('onPlayerBoost', () => this.add('boosts'));
    before('onPlayerStomp', (pl, e) => this.of('beaten', kindOf(e)));
    before('onBoostPunch', (pl, e) => this.of('beaten', kindOf(e)));
    before('onPlayerHurt', (pl, src) => this.of('hits', kindOf(src)));
    before('onPlayerDie', (pl, cause) => { this.add('lives'); if (cause === 'fell') this.add('falls'); });
    before('onPowerStart', (pl, kind) => this.of('powers', kind));
    before('collect', (k) => { if (k.kind === 'heart') this.add('hearts'); else if (k.kind === 'lantern') this.add('lanterns'); });
    before('onGatePass', () => { this.add('doors'); this.keep(world); });
    before('onVaultEnter', () => this.add('vaults'));
    before('onChest', () => this.add('chests'));
    before('onTop', () => { this.add('tops'); this.keep(world); });
    before('onRetry', () => this.keep(world));
    before('onFairy', () => this.keep(world));
    before('onSpellEnd', (pl, kind) => { this.of('spells', kind); this.keep(world); });
    before('onChain', (pl, n) => this.best('chain', n));
  }
  // A round is live (main.js beginPlaying; the next tower of the same round is no new one).
  begin(world) {
    if (this.mark) return;
    this.mark = { m: world.climbM, suns: world.suns };
    this.add('rounds');
  }
  // In a round: what it has got up and collected since this was last asked. (The suns are the round's own count:
  // those of a stomp with the boost, a chest and a stork's back are among them.)
  sync(world) {
    const k = this.mark;
    if (!k) return;
    if (world.climbM > k.m) { this.add('m', world.climbM - k.m); k.m = world.climbM; }
    if (world.suns > k.suns) { this.add('suns', world.suns - k.suns); k.suns = world.suns; }
    this.best('suns', world.suns);
  }
  keep(world) { this.sync(world); this.save(); }
  // The world is built anew: the round that was is over.
  end(world) { this.keep(world); this.mark = null; }
  tick(dt) { if (this.on && this.mark) { this.v.time += dt; this.dirty = true; } }

  // ---------------------------------------------------------------- the screen
  zones() { const L = statsLayout(); return this.game.gc && this.game.gc.available ? [L.back, L.gc] : [L.back]; }
  draw(g, t, o = {}) { drawStats(g, this.game, this, t, o); }
}

// The stats' screen: a sign as high as the screen and nothing of the game behind it, as the towers' is. Its rows:
// a head (BACK, its name) and four boards: the climbing in numbers, what was collected (each thing with its
// number under it), the enemies beaten on three shelves, and what it cost. What was never collected or beaten is
// there as a shadow, so one sees what there is to come. What height the screen has to spare goes between them.
const ROWS = { head: 84, climb: 300, got: 172, beat: 550, lost: 172 };
export function statsLayout() {
  const { top, inner } = screenInner(), R = ROWS;
  const spare = Math.max(0, inner - (R.head + R.climb + R.got + R.beat + R.lost)), pad = Math.floor(spare / 4);
  const S = signOf([['head', R.head], ['climb', R.climb + pad], ['got', R.got + pad], ['beat', R.beat + pad], ['lost', R.lost + spare - 3 * pad]], { y: top });
  const at = (name) => S.at[name].y + Math.floor((S.at[name].h - R[name]) / 2);      // (a block is centred in its row)
  // (BACK at the head's left; at its right, in the app, Game Center's button: a cup, gamecenter.js)
  return { sign: S, head: S.at.head, climb: at('climb'), got: at('got'), beat: at('beat'), lost: at('lost'), back: { id: 'back', x: S.x + 36, y: S.at.head.y + 14, w: 132, h: 52 },
    gc: { id: 'gc', x: S.x + S.w - 36 - 72, y: S.at.head.y + 14, w: 72, h: 52 } };
}

const SHADOW = { tint: '#4a3524', alpha: 0.5 };      // never collected, never beaten
const X0 = 76, WIDE = W - 2 * X0;                    // the blocks' width on the sign
const num = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ',');
// (under a picture there is room for five signs: from ten thousand on it is 12k, 340k, 1.2m)
const short = (n) => (n < 1e4 ? num(n) : n < 1e6 ? `${Math.floor(n / 1e3)}k` : `${(Math.floor(n / 1e5) / 10).toFixed(1)}m`);
const span = (s) => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
const NAMES = { squirrel: 'squirrels', crow: 'crows', magpie: 'magpies', hedgehog: 'hedgehogs', gargoyle: 'gargoyles', apprentice: 'the apprentice', wisp: 'wisps', imp: 'imps', gingerbread: 'gingerbread men', snapper: 'snapping plants', spider: 'spiders', bat: 'bats', flock: 'starlings', guard: 'the guards', pot: 'flowerpots', cat: 'the cat', ghost: 'ghosts', cuckoo: 'cuckoos', broom: 'the broom', starsprite: 'star sprites', witch: 'the witch', lightning: 'lightning' };
// What stands on the shelves, in the order he meets them: the forest's and the sky's, then the tower's and its
// rooms', then the witch's own following with herself. Eight small ones to a shelf, and the last shelf for the
// big ones, the widest at its ends: a fourth shelf would be more than a 9:16 screen's sign holds.
export const SHELVES = [['squirrel', 'crow', 'magpie', 'spider', 'bat', 'hedgehog', 'wisp', 'flock'], ['guard', 'pot', 'cat', 'ghost', 'gargoyle', 'snapper', 'gingerbread', 'cuckoo'], ['apprentice', 'broom', 'starsprite', 'imp', 'witch']];
const SHELF_Y = [124, 274, 480];      // (under the board's top; the last one has the witch's height above it)
const SHELF = { top: '#f1d3a8', front: C.plank, under: C.plankDark };
const figure = (art, kind) => {
  const c = art.creatures;
  return kind === 'squirrel' ? c.squirrelR[0] : kind === 'crow' ? c.crowR[0] : kind === 'starsprite' ? art.starsprite.R[0] : kind === 'broom' ? art.broom.R.walk[0] : kind === 'cuckoo' ? art.cuckoo.R.bird[0] : kind === 'gingerbread' ? art.gingerbread.R[0] : kind === 'snapper' ? art.snapper.R[2] : kind === 'imp' ? art.imp.R[0] : kind === 'wisp' ? art.wisp[2] : kind === 'apprentice' ? art.apprentice.R[0] : kind === 'hedgehog' ? art.hedgehog.R[0] : kind === 'magpie' ? art.magpie.R[3] : kind === 'gargoyle' ? art.hung.gargoyle : kind === 'spider' ? c.spider[0] : kind === 'bat' ? c.bat[0] : kind === 'flock' ? c.starlingR[0]
    : kind === 'guard' ? c.guardHeadR[0] : kind === 'pot' ? c.pots[0] : kind === 'cat' ? art.cat.R[0] : kind === 'ghost' ? art.interior.ghost.R[0] : c.witchR[0];
};
// A sprite by its box, whatever its anchor: its middle at (cx, cy), or standing on y.
const centred = (g, s, cx, cy, o) => g.blit(s, cx - s.w / 2 + s.ax, cy - s.h / 2 + s.ay, o);
const standing = (g, s, cx, y, o) => g.blit(s, cx - s.w / 2 + s.ax, y - s.h + s.ay, o);
// Game Center's button: a little golden cup (the braid's gold), lit on its rim and its left, a handle each side,
// on a foot.
function cup(g, x, y, a) {
  const r = (cx, cy, w, h, c) => g.rect(x + cx * 4, y + cy * 4, w * 4, h * 4, c, a);
  r(-4, -5, 8, 1, C.braidHi);                                                     // the rim
  r(-4, -4, 8, 3, C.braid); r(-3, -4, 1, 3, C.braidHi); r(3, -4, 1, 3, C.braidShade);      // the bowl, lit on its left
  r(-3, -1, 6, 1, C.braidShade); r(-2, 0, 4, 1, C.braidShade);                    // narrowing to the stem
  r(-6, -4, 2, 1, C.braidDark); r(-6, -3, 1, 1, C.braidDark); r(-5, -2, 1, 1, C.braidDark);   // the handles
  r(4, -4, 2, 1, C.braidDark); r(5, -3, 1, 1, C.braidDark); r(4, -2, 1, 1, C.braidDark);
  r(-1, 1, 2, 1, C.braidDark);                                                    // the stem
  r(-3, 2, 6, 1, C.braid); r(-3, 3, 6, 1, C.braidDark);                           // the foot
}
// One of the screen's boards, with or without a name at its top.
function board(g, y, h, name) {
  drawPlankTag(g, X0, y + 8, WIDE, h - 16, { nails: false, rim: C.goldDark });
  if (name) paint(g, name, W / 2, y + 38, 15, 'center', { color: C.ribbonDark });
}

// o: dy (the sign's travel: lowered in and pulled up like the title's), back (0..1: how far the picture behind
// it is covered).
export function drawStats(g, game, stats, t, o = {}) {
  const L = statsLayout(), S = L.sign, art = game.art, v = stats.v, gold = art.logo.gold2;
  const dy = o.dy || 0, Y = (y) => y + dy;
  g.layer('hud');
  g.rect(0, 0, W, H, SCREEN_BACK, o.back == null ? 1 : o.back);
  if (dy <= -(S.y + S.h + 24)) return;
  drawSign(g, art, S.x, Y(S.y), S.w, S.h);
  tagButton(g, dy ? { ...L.back, y: L.back.y + dy } : L.back, 'BACK', { size: 14, nails: false });
  if (game.gc && game.gc.available) tagButton(g, dy ? { ...L.gc, y: L.gc.y + dy } : L.gc, '', { nails: false, icon: cup });
  drawWord(g, gold, 'STATS', W / 2, Y(L.head.mid) + gold.body / 2 - 2, { glow: 0.3 });

  // the climbing, in numbers
  let y = Y(L.climb);
  board(g, y, ROWS.climb);
  [['ROUNDS', num(v.rounds)], ['METRES CLIMBED', `${num(v.m)} m`], ['TIME CLIMBING', span(v.time)], ['BOUNCES', num(v.bounces)], ['BOOSTS', num(v.boosts)],
    ['DOORS', num(v.doors)], ['TREASURIES', num(v.vaults)], ['RAPUNZEL REACHED', !v.tops ? 'not yet' : v.tops === 1 ? 'once' : `${num(v.tops)} times`],
  ].forEach(([label, value], k) => leaderRow(g, label, value, y + 38 + k * 32));

  // collected: each thing with its number under it
  y = Y(L.got);
  board(g, y, ROWS.got, 'collected');
  const c = art.creatures, P = art.powerups, got = [[c.sun[0], v.suns], [c.heart, v.hearts], [c.lantern[0], v.lanterns],
    [P.star[0], v.powers.star], [P.cloak[0], v.powers.cloak], [P.spring[0], v.powers.spring], [P.magnet[0], v.powers.magnet], [P.feather[0], v.powers.feather]];
  got.forEach(([sprite, n], i) => {
    const x = X0 + 20 + (i + 0.5) * ((WIDE - 40) / got.length);
    centred(g, sprite, x, y + 88, n ? null : SHADOW);
    paint(g, n ? short(n) : '-', x, y + 138, 14, 'center', { alpha: n ? 1 : 0.6 });
  });

  // beaten: three shelves
  y = Y(L.beat);
  board(g, y, ROWS.beat, 'beaten');
  SHELVES.forEach((kinds, row) => {
    const sy = y + SHELF_Y[row];
    g.rect(X0 + 24, sy, WIDE - 48, 4, SHELF.top); g.rect(X0 + 24, sy + 4, WIDE - 48, 8, SHELF.front); g.rect(X0 + 28, sy + 12, WIDE - 56, 4, SHELF.under, 0.6);
    kinds.forEach((kind, i) => {
      const x = X0 + 20 + (i + 0.5) * ((WIDE - 40) / kinds.length), n = v.beaten[kind] || 0;
      standing(g, figure(art, kind), x, sy, n ? null : SHADOW);
      paint(g, n ? short(n) : '-', x, sy + 38, 15, 'center', { alpha: n ? 1 : 0.6 });
    });
  });

  // what it cost
  y = Y(L.lost);
  const worst = stats.worst;
  board(g, y, ROWS.lost);
  [['HEARTS LOST', num(stats.sum('hits'))], ['LIVES LOST', num(v.lives)], ['FALLS', num(v.falls)], ['MOST HITS FROM', worst ? NAMES[worst] || worst : '-'],
  ].forEach(([label, value], k) => leaderRow(g, label, value, y + 38 + k * 32));
}
