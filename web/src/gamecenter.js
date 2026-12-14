import { platform } from './platform.js';
import { SHELVES } from './stats.js';

// Game Center, in the app (ios/App/GameCenter.swift; the messages are platform.js `gc`): two leaderboards and
// fifteen achievements, all worked out from what the game keeps already (the best heights and how often he
// reached Rapunzel in one climb, main.js allBests; what the stats count, stats.js). In a browser there is no
// Game Center and nothing here sends anything.
//
// When: a round's end (main.js recordBest) sends his height and how often he reached her to the boards; a
// landing on her balcony, the good fairy bringing him back, a spell's game ended, a chain, an enemy beaten ask
// the achievements again; in a round a height or the suns going past an achievement's number ask at once, so
// its banner comes as it is earned (two numbers compared in a frame, nothing more). Only what the stats count
// counts: a visit with a helper that makes the round another one (?at=, ...) sends nothing from its round, and
// neither does a tower's stage (the boards are the endless climb's).
//
// Signed in (the shell says so after launch, or later, platform.js onChange), everything is sent again from what
// is kept: what was earned while he was not signed in arrives then, and the shell leaves out what Game Center
// has already. His score on the boards comes back with it: a best height higher than this device's (a new
// phone) is taken as his best.
//
// The IDs are the ones created in App Store Connect (docs/plans/game-center.md has them with their names).
const PREFIX = 'bouncealot.';
export const GC = {
  boards: { height: PREFIX + 'height', rapunzel: PREFIX + 'rapunzel' },
  // `of`: which number counts towards it (facts below), `n`: how much of it earns it (less is sent as a percent)
  achievements: [
    { id: 'height_100', of: 'height', n: 100 },
    { id: 'height_500', of: 'height', n: 500 },
    { id: 'height_1000', of: 'height', n: 1000 },
    { id: 'height_2000', of: 'height', n: 2000 },
    { id: 'height_3000', of: 'height', n: 3000 },
    { id: 'rapunzel_1', of: 'reached', n: 1 },
    { id: 'rapunzel_3', of: 'tops', n: 3 },
    { id: 'spell_squirrel', of: 'squirrel', n: 1 },
    { id: 'spell_son', of: 'son', n: 1 },
    { id: 'spell_frog', of: 'frog', n: 1 },
    { id: 'spell_fairy', of: 'fairy', n: 1 },
    { id: 'chain_3', of: 'chain', n: 3 },
    { id: 'suns_100', of: 'suns', n: 100 },
    { id: 'beaten_100', of: 'beaten', n: 100 },
    { id: 'beaten_every', of: 'kinds', n: SHELVES.flat().length },
  ].map((a) => ({ ...a, id: PREFIX + a.id })),
};
const KINDS = SHELVES.flat();

export class GameCenter {
  constructor(game) {
    this.game = game;
    this.signedIn = false;
    this.sent = {};            // what was sent on this visit: a board's score, an achievement's percent
    this.nextM = Infinity;     // in a round: the height and the suns that earn the next achievement
    this.nextSuns = Infinity;
  }
  // Is there Game Center, for the stats' screen's button (signed in, or a sign-in to show).
  get available() { const s = platform.gc.state; return !!(s && s.available); }

  start() {
    platform.gc.onChange((s) => this.changed(s));
    if (platform.gc.state) this.changed(platform.gc.state);      // (signed in before this load: the shell had it in the page's state)
  }
  changed(s) {
    this.signedIn = !!(s && s.signedIn);
    if (!this.signedIn) return;
    // his best from the boards (a new phone, a device that lost what it kept): taken where it is more
    const G = this.game, P = G.allBests.prince, best = (s.best && typeof s.best === 'object') ? s.best : {};
    const h = +best[GC.boards.height] || 0, r = +best[GC.boards.rapunzel] || 0;
    if (h > P.outside || r > (P.tops || 0)) { P.outside = Math.max(P.outside, h); P.tops = Math.max(P.tops || 0, r); G.save(); }
    // and everything sent again from what is kept (the shell leaves out what Game Center has already)
    this.sent = {};
    const A = G.allBests, kept = (k) => Math.max(A.prince[k] || 0, A.lord[k] || 0);
    this.score(GC.boards.height, kept('outside'));
    this.score(GC.boards.rapunzel, kept('tops'));
    this.check();
  }

  // Does this round count: the stats count it, and it is the endless climb.
  get live() { const G = this.game; return this.signedIn && G.stats.on && !G.world.route && !!G.stats.mark; }
  // The numbers the achievements are worked out from: what is kept, and this round's own while it counts.
  facts() {
    const G = this.game, A = G.allBests, v = G.stats.v, w = G.world, live = this.live;
    const f = {
      height: Math.max(A.prince.outside || 0, A.lord.outside || 0, live ? w.heightM : 0),
      tops: Math.max(A.prince.tops || 0, A.lord.tops || 0, live ? w.tops : 0),
      reached: v.tops,
      chain: v.most.chain || 0,
      suns: Math.max(v.most.suns || 0, live ? w.suns : 0),
      beaten: G.stats.sum('beaten'),
      kinds: KINDS.filter((k) => v.beaten[k] > 0).length,
    };
    for (const k in v.spells) f[k] = v.spells[k];
    return f;
  }
  check() {
    if (!this.signedIn) return;
    const f = this.facts();
    this.nextM = Infinity; this.nextSuns = Infinity;
    for (const a of GC.achievements) {
      const pct = Math.min(100, Math.floor((100 * (f[a.of] || 0)) / a.n));
      if (pct > (this.sent[a.id] || 0)) { this.sent[a.id] = pct; platform.gc.achieve(a.id, pct); }
      if (pct < 100 && a.of === 'height') this.nextM = Math.min(this.nextM, a.n);
      if (pct < 100 && a.of === 'suns') this.nextSuns = Math.min(this.nextSuns, a.n);
    }
  }
  score(board, value) {
    value = Math.floor(value);
    if (value <= 0 || value <= (this.sent[board] || 0)) return;
    this.sent[board] = value;
    platform.gc.score(board, value);
  }
  // A round's scores: how high he got, how often he reached her.
  submit() {
    if (!this.live) return;
    const w = this.game.world;
    this.score(GC.boards.height, w.heightM);
    this.score(GC.boards.rapunzel, w.tops);
  }

  // The world's hooks, after the game's and the stats' own (what is asked is counted by then).
  watch(world) {
    const after = (name, fn) => { const was = world[name].bind(world); world[name] = (a, b, c) => { const r = was(a, b, c); fn(a, b, c); return r; }; };
    const ask = () => { if (this.signedIn && this.game.stats.on) this.check(); };
    after('onTop', () => { this.submit(); ask(); });
    after('onFairy', () => { this.submit(); ask(); });
    after('onSpellEnd', ask);
    after('onChain', (pl, n) => { if (n >= 3) ask(); });
    after('onPlayerStomp', ask);
    after('onBoostPunch', ask);
  }
  // In a round, every frame: a height or the suns past an achievement's number.
  tick(world) {
    if ((world.heightM >= this.nextM || world.suns >= this.nextSuns) && this.live) this.check();
  }
  // The round is over (main.js recordBest).
  end() { this.submit(); if (this.signedIn && this.game.stats.on) this.check(); }
}
