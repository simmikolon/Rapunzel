// The witch's third spell, the good fairy catches him (web/src/spells.js SPELLS.fairy, Catch; level.js planCatch,
// makeSpellRow; platforms.js KIND.cushion; player.js FIGURES.sleeper; camera.js `offset`; world.js beginSpell,
// endSpell, onPlayerLand, fairySpot, fairyRescue; finale.js `spell`, `rescue`, SLEEP, SLEEP_LINES, sleepTop,
// sleepBack, fairyRescue; art/sleep.js, art/prince.js `asleep`; hud.js; web/dev/sim.js catchHim), in the browser.
// A table in the roll's place (a climb rolls which spell is cast where, spell.mjs; this check sets the table of
// old): the fairy's at Rapunzel's sixth balcony (about 2780 m, the first above the trees, which casts hers for
// certain in a climb too), after the squirrel's at her second, the son's at her third and the frog's at her fourth. The numbers: the sleeper is the prince with his eyes shut, his jump the
// prince's, adrift (nothing steers him), the boost a wand; the cushion as wide as its platform; the picture keeps
// him 620 px over its lower edge and the cushion 400, so he comes down 220 px from the top of a throw. The art: the
// sleeper in the prince's poses and sizes, the cushion, the z's, the braid's end.
// The plan, built ahead on fixed seeds to 3700 m: her six balconies where they stand without the spells, a balcony
// of the fairy's own after her sixth; the sub-stage between them 130 m at the least; a row every 520 px at the
// most, each a place in a lane that winds no further than 210 px from the middle; nothing to land on in it but small
// clouds (none in the first three rows) and the last floor; nobody but crows, none before the fourth row; suns.
// Then stepped by hand: the scene in which it is cast (her word, he falls asleep, hops off the balcony asleep, the
// fairy comes with her cushion and has him), and the round after it: the sleeper bounces, the cushion under him,
// the picture higher, the HUD's word "wand", the card CATCH HIM; steering moves the cushion and not him; he drifts
// on in his sleep: a catch in the cushion's middle and he flies on the way he was going, on the side he is going to
// further, on the other side slower, straight up a third of the way out, and back beyond that; come straight down
// he drifts toward the picture's middle; no throw faster than 340 px/s; her sparkle says where he will come down;
// every catch is higher than the last; at the picture's edge he is turned back and never comes out at the other
// side; a miss costs a heart and her bubble brings him back over the cushion; from there, and from every catch, a
// cushion that stays where it is has lost him at the next fall: hands off, and with the fairy parked at the
// picture's edge, every catch is followed by a miss; with his last
// heart he falls on, a life, and the good fairy's bubble waits under the cushion; the wand costs a charge and a
// catch gives a third back; a crow from below costs a heart, the wand's throw goes through it; a cloud he bounces on
// by himself; at the end the cushion stops under her balcony and the last catch throws him onto it from wherever.
// The scene at the end: he lands asleep, Rapunzel sees it, tickles his nose with the end of her braid, he sneezes
// and is awake; the fairy says goodbye and is off; the witch's trick is one of her five. Then the prince climbs
// again: all his hearts, no life, no cushion, the picture as ever. A tap skips both scenes. ?spell=fairy casts it
// at her first balcony, among the trees, where no cloud stands. ?spell=0: none. The simulator: the bots steer the
// cushion, and the report names the fairy. Pictures.
import { launch, GAME, OUT, begin } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query, wait = 'title') => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&doors=0&${query}`);
  await page.waitForFunction((mode) => window.game && window.game.gfx && window.game.mode === mode, wait, { timeout: 60000 });
  await page.waitForTimeout(400);
  return page;
};
// A round begun, the game's own clock stopped: the world is stepped by hand from here on (window.step).
// (Which spell is cast at which of her balconies is a climb's roll now, spell.mjs. This check is of the fairy's game:
// it sets a table in the roll's place, the one of old, in which the fairy's is cast at her sixth balcony and none
// at her seventh. The roll casts hers at her sixth too, for certain: it is the first in the sky; the simulator's
// part below is as played.)
const TABLE = [null, 'squirrel', 'son', 'frog', null, 'fairy'];
const start = async (page, table = TABLE) => {
  await begin(page);
  await page.evaluate(async (table) => {
    const g = window.game;
    g.heldUpdate = g.update; g.update = () => {};
    { const L = g.world.level; if (L.cutPlan) L.cutDone(); if (L.flockPlan) L.flockDone(); L.flockNext = false; L.nextCutY = L.nextFlockY = Infinity; }
    window.step = (n = 1) => { for (let i = 0; i < n; i++) g.heldUpdate.call(g, 1 / 60); };
    const [flow, finale, spells, player, config, enemies, platforms] = await Promise.all([import('/src/flow.js'), import('/src/finale.js'), import('/src/spells.js'), import('/src/player.js'), import('/src/config.js'), import('/src/enemies.js'), import('/src/platforms.js')]);
    window.M = { FLOW: flow.FLOW, SLEEP: finale.SLEEP, SLEEP_LINES: finale.SLEEP_LINES, SPELLS: spells.SPELLS, spellAt: spells.spellAt, FIGURES: player.FIGURES, headed: spells.headed, C: config, Crow: enemies.Crow, KIND: platforms.KIND, Platform: platforms.Platform };
    window.toasts = []; { const w = g.world, say = w.toast; w.toast = function (text, ...more) { window.toasts.push(text); return say.call(this, text, ...more); }; }      // (what the round says, written down)
    window.turns = []; { const w = g.world, turn = w.onDriftTurn; w.onDriftTurn = function (pl, side) { window.turns.push(side); return turn.call(this, pl, side); }; }      // (where he was turned back)
    window.hurts = []; { const w = g.world, hurt = w.onPlayerHurt; w.onPlayerHurt = function (pl, src) { window.hurts.push(src && src.kind); return hurt.call(this, pl, src); }; }
    window.texts = () => { g.draw(); const out = []; for (const L of g.gfx.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) out.push(t.text); return out; };
    window.put = (x, y, vy = -200) => { const pl = g.world.player; pl.landedOn = null; pl.setState('falling'); pl.x = x; pl.y = y; pl.prevY = y + 10; pl.vy = vy; pl.vx = 0; };
    // a frame as a player's: the keys held as said (-1, 0, 1), the boost pressed or not, polled as the game's loop polls
    window.frame = (press = false, axis = 0) => {
      const K = g.input.keys;
      K.delete('ArrowLeft'); K.delete('ArrowRight');
      if (axis) K.add(axis > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (press) g.input.boostQueued++;
      g.input.poll(1 / 60); window.step(1);
    };
    // climb by hand: put him over what is next above, until her balcony stands (nothing bites on the way)
    window.climb = (most = 900) => {
      const w = g.world, pl = w.player;
      let n = 0;
      while (!(w.level.top && w.level.top.end) && n++ < most) {
        const up = w.platforms.filter((p) => p.landable && p.y > pl.y + 40 && !p.def.gate && p.kind !== 'bower').sort((a, b) => a.y - b.y)[0];
        pl.invuln = 9; w.enemies.length = 0;
        if (!up) { window.step(10); continue; }
        window.put(Math.max(up.left + 30, Math.min(up.right - 30, up.x)), up.y + 30);
        window.step(12);
      }
      return !!(w.level.top && w.level.top.end);
    };
    // he comes down on her balcony: the scene. (Her balcony is on the tower's plane, so where it is in the world goes
    // with the picture, and the picture is still some 15 m lower when he is put there: now and then, at her sixth
    // balcony in 4 tries of 93, he comes down past it onto the floor and lands on it only out of the bounce
    // from there, a little over two seconds on. So the wait is five.)
    window.toBalcony = () => {
      const w = g.world, b = w.level.top.end.door;
      window.put(b.x + 40, b.y + 60, -300);
      let n = 0; while (!g.scene && n++ < 300) window.step(1);
      return !!g.scene;
    };
    // the scene skipped, as a tap does
    window.skip = () => { g.scene.skip(); let n = 0; while (g.scene && n++ < 300) window.step(1); return { out: !g.scene, n }; };
    // the cushion steered by the keys to where he will come down, `aim` px off its middle (he lands so far to its
    // right), for `frames` or until `until` holds (of g, w, pl, sp); nobody about unless `keep`
    window.play = (frames, aim = 0, until = null, keep = false) => {
      const w = g.world, pl = w.player, f = until ? new Function('g', 'w', 'pl', 'sp', 'return ' + until) : null;
      let n = 0;
      for (; n < frames && !g.scene && w.spell && w.spell.cushion; n++) {
        const sp = w.spell, c = sp.cushion, m = sp.mark, want = (m ? m.x : pl.x) - aim;
        if (!keep) w.enemies.length = 0;
        if (w.held) { window.step(1); continue; }
        window.frame(false, Math.abs(want - c.x) < 8 ? 0 : want > c.x ? 1 : -1);
        if (f && f(g, w, pl, w.spell)) return n + 1;
      }
      return f ? -1 : n;
    };
    // the next catch, he coming down `d` px to the right of the cushion's middle (the cushion set there, no steering;
    // `ahead`: so far on the side he is going to; or a function of the way he is going and where he will come down):
    // what the cushion gave him, and which way he was going as he came down. Nobody about and no cloud in his way.
    window.land = (d, ahead = false) => {
      const w = g.world, pl = w.player, sp = w.spell, c = sp.cushion, n0 = sp.catches;
      let n = 0, seen = null, way = 0;
      while (sp.catches === n0 && n++ < 400) {
        w.enemies.length = 0;
        if (w.platforms.some((q) => q.kind === 'cloud' && q.y < c.y + 900)) w.platforms = w.platforms.filter((q) => q.kind !== 'cloud' || q.y >= c.y + 900);      // (no cloud in his way: it would hold him for a bounce)
        if (sp.mark && pl.vy < 0) { way = window.M.headed(pl, sp.K); c.x = sp.mark.x - (typeof d === 'function' ? d(way, sp.mark.x) : ahead ? d * way : d); if (sp.mark.t < 0.2 && !seen) seen = sp.mark.x; }
        window.frame(false, 0);
      }
      const at = pl.x, off = pl.x - c.x;
      n = 0; while (pl.state !== 'jumping' && n++ < 30) window.frame(false, 0);
      return { caught: sp.catches === n0 + 1, vx: Math.round(pl.vx), off: Math.round(off), seen: seen == null ? null : Math.round(seen), at: Math.round(at), facing: pl.facing, way };
    };
    // he is held back at the next catch: the throw is straight up (the cushion under him so far behind its middle that
    // his drift is taken out of the throw). With `at`, he is thrown to about so far from the picture's middle first
    // and held back there; without, only if he would come down near the picture's edge.
    window.rest = (at = null) => {
      const w = g.world, pl = w.player, sp = w.spell, K = sp.K, half = K.w / 2, T = 1.24, to = at == null ? 0 : at;
      const next = () => (sp.mark ? sp.mark.x : pl.x + pl.vx * T);
      for (let k = 0; k < 2 && (at == null ? Math.abs(next()) > 200 : Math.abs(next() - at) > 20); k++) window.land((way, x) => Math.max(-0.9, Math.min(0.9, ((to - x) / T - way * K.drift) / K.aim)) * half);
      return window.land(-K.drift / K.aim * half, true);
    };
    // nobody steers for `frames`: the catches and the misses (his hearts filled again after each, so that it is no life)
    window.idle = (frames) => {
      const w = g.world, pl = w.player, sp = w.spell, c0 = sp.catches, m0 = sp.misses, list = [];
      let c = c0, m = m0;
      for (let n = 0; n < frames && !w.held; n++) {
        w.enemies.length = 0; window.frame(false, 0);
        if (sp.catches !== c) { c = sp.catches; list.push('c'); }
        if (sp.misses !== m) { m = sp.misses; list.push('m'); pl.hearts = 3; }
      }
      return { catches: c - c0, misses: m - m0, list: list.join(''), cushion: Math.round(sp.cushion.x), held: !!w.held, scene: !!g.scene };
    };
    spells.SPELLS.at = table;
  }, table);
};
const shot = async (page, name) => { await page.evaluate(() => window.game.draw()); await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/catch_${name}.png` }); };
const m = (px) => Math.round(px / 100);
const state = (page) => page.evaluate(() => {
  const g = window.game, w = g.world, pl = w.player, sp = w.spell, L = w.level, s = g.scene, c = sp && sp.cushion;
  return { mode: g.mode, scene: s ? { spell: s.spell, rescue: s.rescue, trick: s.trick, word: s.word, t: +s.t.toFixed(2) } : null,
    who: pl.fig.art, climber: w.climber, st: pl.state, x: Math.round(pl.x), y: Math.round(pl.y), vx: Math.round(pl.vx), vy: Math.round(pl.vy), boost: +pl.boost.toFixed(2), hearts: pl.hearts, lives: w.lives, suns: w.suns, tops: w.tops,
    carried: !!pl.carried, inv: +pl.invuln.toFixed(2),
    spell: sp ? { kind: sp.kind, catches: sp.catches, misses: sp.misses, card: sp.card.state, home: !!sp.home, cap: sp.capY } : null,
    cushion: c ? { x: Math.round(c.x), y: Math.round(c.y), w: c.w, on: w.platforms.includes(c) } : null, cushions: w.platforms.filter((p) => p.def.cushion).length,
    plan: L.spell ? { from: Math.round(L.spell.from), to: L.spell.to, n: L.spell.rows.length } : null,
    top: L.top ? { i: L.top.i, extra: L.top.extra || null, due: Math.round(L.top.due), end: !!L.top.end } : null,
    cam: { y: Math.round(w.cam.y), offset: w.cam.offset },
    due: L.spellDue(), goal: w.topGoalM, hint: w.hint, gift: w.topGift, held: !!w.held, waits: !!w.fairyWaits };
});

// --- the table, the numbers and the art ---
const first = await open('at=20&weather=clear');
await start(first);
{
  const r = await first.evaluate(() => {
    const { SPELLS, spellAt, FIGURES, KIND, C } = window.M, S = SPELLS.fairy, K = S.catch, A = window.game.art, size = (s) => [s.w / 4, s.h / 4];
    return { at: [0, 1, 2, 3, 4, 5].map(spellAt), S: { who: S.who, trick: S.trick, forest: !!S.forest, min: S.min, row: S.row, floors: S.floors, life: S.life, bubble: S.bubble, refill: S.refill, crowFrom: S.crowFrom, card: S.card.kind }, K: { ...K, lines: K.lines.length, oops: K.oops.length },
      fig: { ...FIGURES.sleeper }, prince: { h: FIGURES.prince.h, w: FIGURES.prince.w, jump: FIGURES.prince.jump }, kind: KIND.cushion, W: C.W, apex: C.JUMP_VY ** 2 / (2 * C.GRAVITY),
      art: { poses: Object.keys(A.sleeper.right).sort().join(), prince: Object.keys(A.prince.right).sort().join(), same: Object.keys(A.prince.right).every((k) => A.sleeper.right[k] && A.sleeper.right[k].w === A.prince.right[k].w && A.sleeper.right[k].h === A.prince.right[k].h), life: !!A.sleeper.life,
        cushion: size(A.sleep.cushion), z: size(A.sleep.z), zBig: size(A.sleep.zBig), tuft: size(A.sleep.tuft), fairy: !!A.origin.fairy.castA && !!A.origin.fairy.castB } };
  });
  check('by the table the check sets the fairy\'s spell is the last: at her sixth balcony, after the squirrel at her second, the son at her third and the frog at her fourth', JSON.stringify(r.at) === JSON.stringify([null, 'squirrel', 'son', 'frog', null, 'fairy']), r.at);
  check('the fairy\'s spell: the sleeper climbs, after her word "Sleep!"; anywhere outside, 130 m at the least, something every 520 px, no floors on the way, no bubble ahead, no life at its end', r.S.who === 'sleeper' && r.S.trick === 'sleep' && !r.S.forest && r.S.min === 13000 && r.S.row === 520 && r.S.floors === 0 && r.S.life === false && r.S.bubble === null && r.S.card === 'catch', r.S);
  check('the sleeper is a figure of its own: the prince\'s size and jump, no rocket, adrift, the boost a wand', r.fig.art === 'sleeper' && r.fig.jump === r.prince.jump && r.fig.h === r.prince.h && r.fig.w === r.prince.w && r.fig.rocket === null && !!r.fig.adrift && r.fig.wand === true && r.fig.adrift.edge > 30 && r.fig.adrift.back > 0.5, r.fig);
  check('the cushion is a platform as wide as the spell says, and throws as the tower\'s branches do', r.kind.w === r.K.w && r.kind.cushion === true && r.kind.bounce === 1650 && r.K.w >= 180 && r.K.w <= 240, { kind: r.kind, w: r.K.w });
  check('the picture keeps him higher than else and the cushion under him: he comes down 220 px from the top of a throw, a third of its height', r.K.offset === 620 && r.K.at === 400 && r.K.offset - r.K.at < r.apex * 0.4 && r.K.start === r.K.at - 110 && r.K.under > 200, { offset: r.K.offset, at: r.K.at, apex: Math.round(r.apex), start: r.K.start });
  check('he drifts on in his sleep, 130 px/s, further in a throw\'s time than the cushion reaches; where on it he comes down adds up to 340 px/s, and no throw is straight up from its middle; it reaches nearly to the picture\'s edge, where he is turned back', r.K.drift === 130 && r.K.drift * 1.24 > r.K.w / 2 + 40 && r.K.dead === undefined && r.K.aim === 340 && r.K.still > 0 && r.K.still < r.K.drift && r.K.lim + r.K.w / 2 >= r.W / 2 && r.K.lim < r.W / 2 - r.fig.adrift.edge + 10, { drift: r.K.drift, aim: r.K.aim, still: r.K.still, lim: r.K.lim, edge: r.fig.adrift.edge });
  check('a catch gives back a third of a charge; crows from the fourth row; she has her lines', r.S.refill > 0.3 && r.S.refill < 0.4 && r.S.crowFrom === 4 && r.K.lines >= 5 && r.K.oops >= 3 && r.K.off === 'Off you go!', { refill: r.S.refill, from: r.S.crowFrom });
  check('the art: the sleeper in the prince\'s poses and sizes, with a head for the lives; the cushion 52 x 20 art px, two z\'s, the braid\'s end; the fairy is the story\'s', r.art.poses === r.art.prince && r.art.same && r.art.life && r.art.cushion.join() === '52,20' && r.art.z.join() === '4,4' && r.art.zBig.join() === '6,6' && r.art.tuft.join() === '9,21' && r.art.fairy, r.art);
}

// --- the plan ---
// The endless tower from the lawn to `top` px on `N` seeds, outside all the way: up to each of her balconies, onto
// it, on the floor again, and on; in the game's own order of spells, or without them.
const walk = (page, N, top, on) => page.evaluate(({ N, top, on }) => {
  const w = window.game.world, L = w.level, pl = w.player, F = window.M.FLOW.top, S = window.M.SPELLS, out = [];
  S.on = on;
  const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
  for (let seed = 1; seed <= N; seed++) {
    w.reset(seed, 'outside');
    L.nextFlockY = L.nextCutY = Infinity;
    const tops = [];
    let head = 2000;
    for (;;) {
      const tp = L.top;
      if (!tp) break;
      const sp = L.spell ? { kind: L.spell.kind, from: L.spell.from, to: L.spell.to, rows: L.spell.rows.map((r) => ({ y: r.y, x: r.x, floor: r.floor, form: r.form, cloud: !!r.cloud, heart: !!r.heart })) } : null;
      while (!tp.end && head < top) { head += 500; cam(head - 1500); L.generateUpTo(head); }
      if (!tp.end) break;
      const E = tp.end, r = { i: tp.i, extra: tp.extra || null, floorY: E.floorY, doorY: E.door.y, cast: L.spellDue() };
      if (sp && sp.kind === 'fairy') {
        const P = w.platforms.filter((q) => q.landable && !q.def.cushion && q.y > sp.from + 100 && q.y < E.floorY - 40);
        r.sub = { from: sp.from, to: sp.to, rows: sp.rows,
          on: P.map((q) => ({ kind: q.kind, y: Math.round(q.y), x: Math.round(q.x), w: Math.round(q.w) })),
          floor: w.platforms.filter((q) => q.landable && Math.abs(q.y - E.floorY) < 16).map((q) => [Math.round(q.left), Math.round(q.right)]),
          who: w.enemies.filter((e) => e.y > sp.from + 100 && e.y < E.floorY).map((e) => ({ kind: e.kind, y: Math.round(e.y) })),
          suns: w.pickups.filter((k) => k.kind === 'sun' && k.y > sp.from + 100 && k.y < sp.to).map((k) => Math.round(k.x)),
          picks: [...new Set(w.pickups.filter((k) => k.y > sp.from + 450 && k.y < sp.to).map((k) => k.kind))] };
      }
      cam(E.floorY - F.shown); pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, E.door.y);
      w.tops++;      // (as a landing counts it: world.js giveTop)
      w.passTop();
      r.after = { who: pl.fig.art, spell: w.spell ? w.spell.kind : null, cushion: !!(w.spell && w.spell.cushion), offset: w.cam.offset };
      tops.push(r);
      head = E.floorY + 500;
      w.platforms = w.platforms.filter((q) => q.kind === 'ground' || q.y > E.floorY - 1500 || q.def.cushion);
      w.enemies.length = 0; w.pickups = w.pickups.filter((k) => k.y > E.floorY - 1500);
    }
    out.push({ seed, tops });
  }
  S.on = true;
  w.reset(1, 'outside');
  return out;
}, { N, top, on });

const N = 6, TOP = 370000;
{
  const plain = await walk(first, N, TOP, false), cast = await walk(first, N, TOP, true);
  const S = await first.evaluate(() => ({ row: window.M.SPELLS.fairy.row, jitter: window.M.SPELLS.fairy.jitter, suns: window.M.SPELLS.fairy.suns, from: window.M.SPELLS.fairy.crowFrom, K: window.M.SPELLS.fairy.catch, W: window.M.C.W }));
  const own = cast.map((s) => s.tops.filter((t) => !t.extra)), extra = cast.map((s) => s.tops.filter((t) => t.extra));
  check('her balcony stands ten times on the way to 3700 m: her six and four of a spell\'s own, the fairy\'s after her sixth', cast.every((s) => s.tops.map((t) => (t.extra ? t.extra[0] + t.extra[1] : t.i)).join(' ') === '0 1 sq 2 so 3 fr 4 5 fa'), cast.map((s) => s.tops.map((t) => (t.extra ? t.extra[0] + t.extra[1] : t.i)).join(' ')));
  check('her six balconies on the way stand where they stand without the spells', own.every((o, s) => o.length === 6 && o.every((t, i) => Math.abs(t.floorY - plain[s].tops[i].floorY) < 800)), own.map((o, s) => o.map((t, i) => Math.round(t.floorY - plain[s].tops[i].floorY))));
  check('at her sixth the fairy\'s is cast: the sleeper is who climbs from there, her cushion under him, the picture higher', own.every((o) => o[5].cast === 'fairy' && o[5].after.who === 'sleeper' && o[5].after.spell === 'fairy' && o[5].after.cushion && o[5].after.offset === S.K.offset), own.map((o) => o[5].after));
  const subs = extra.flatMap((x) => x.filter((t) => t.extra === 'fairy')), ends = extra.flatMap((x) => x.filter((t) => t.extra === 'fairy').map((t) => t.after));
  check('its sub-stage is about 180 m, high above the trees, to a balcony of its own, where the prince climbs on with no cushion', subs.length === N && subs.every((t) => t.sub && t.sub.to - t.sub.from >= 13000 && t.sub.to - t.sub.from <= 20000 && t.sub.from > 272000 && Math.abs(t.floorY - t.sub.to) < 1) && ends.every((a) => a.who === 'prince' && a.spell === null && !a.cushion && a.offset === null),
    subs.map((t) => [m(t.sub.from), m(t.sub.to)]));
  const rows = subs.map((t) => t.sub.rows);
  check('a row every 520 px or so, about 35 of them; the last is the floor under her balcony, in the middle', rows.every((R) => R.length >= 26 && R.length <= 40 && R.every((r, k) => !k || (r.y - R[k - 1].y <= S.row + 2 * S.jitter + 1 && r.y - R[k - 1].y > 300)) && R[R.length - 1].floor && R[R.length - 1].x === 0 && R.slice(0, -1).every((r) => !r.floor && r.form === 'air')), rows.map((R) => R.length));
  check('the lane winds: each row\'s place no further than 210 px from the middle and no further than 170 px to the side of the last one\'s', rows.every((R) => R.every((r, k) => Math.abs(r.x) <= S.K.lane + 1 && (!k || k >= R.length - 2 || Math.abs(r.x - R[k - 1].x) <= S.K.sway[1] + 1)) && R.some((r) => r.x > 60) && R.some((r) => r.x < -60)),
    rows.map((R) => [Math.round(Math.min(...R.map((r) => r.x))), Math.round(Math.max(...R.map((r) => r.x)))]));
  const clouds = subs.map((t) => t.sub.on.filter((q) => q.kind === 'cloud'));
  check('nothing to land on in it but small clouds, each in a row\'s place, none in the first three rows; and the last floor across the width', subs.every((t) => t.sub.on.every((q) => q.kind === 'cloud' && q.w <= 160 && t.sub.rows.some((r, k) => k >= S.K.cloudFrom && r.cloud && Math.abs(r.y - q.y) < 16 && Math.abs(r.x - q.x) < 2)) && t.sub.floor.length >= 2 && Math.min(...t.sub.floor.map((f) => f[0])) < -S.W / 2 + 90 && Math.max(...t.sub.floor.map((f) => f[1])) > S.W / 2 - 90)      // (three clouds: an outer one is rolled up to 82 px short of the edge)
    && clouds.some((c) => c.length >= 3) && clouds.every((c) => c.length <= 16),
    { clouds: clouds.map((c) => c.length), floor: subs[0].sub.floor, odd: subs.flatMap((t) => t.sub.on.filter((q) => !(q.kind === 'cloud' && q.w <= 160 && t.sub.rows.some((r, k) => k >= S.K.cloudFrom && r.cloud && Math.abs(r.y - q.y) < 16 && Math.abs(r.x - q.x) < 2)))).slice(0, 4) });
  const who = subs.map((t) => t.sub.who);
  check('nobody but crows, none before the fourth row, a dozen at the most', subs.every((t) => t.sub.who.every((e) => e.kind === 'crow' && e.y > t.sub.rows[S.from - 1].y - 60) && t.sub.who.length <= 16) && who.some((e) => e.length >= 4), who.map((e) => e.length));
  check('suns along the lane, five to a row, all but a stray one within his reach, and nothing else to pick up but a heart', subs.every((t) => t.sub.suns.length >= (t.sub.rows.length - 2) * S.suns - 6 && t.sub.suns.filter((x) => Math.abs(x) > S.K.lane + 110).length <= 3 && t.sub.picks.every((k) => k === 'sun' || k === 'heart')), subs.map((t) => [t.sub.suns.length, t.sub.picks.join('+'), Math.max(...t.sub.suns.map(Math.abs))]));
}
await first.close();

// --- the round, stepped by hand ---
let words;
{
  // (under her sixth balcony, having reached her five times: the table casts the fairy's here, as a climb's roll does)
  const page = await open('at=3390&reached=5&weather=clear');
  await start(page);
  words = await page.evaluate(() => ({ ...window.M.SLEEP_LINES, toast: window.M.SPELLS.fairy.toast, hello: window.M.SPELLS.fairy.hello, lines: window.M.SPELLS.fairy.catch.lines, oops: window.M.SPELLS.fairy.catch.oops, off: window.M.SPELLS.fairy.catch.off }));
  await page.evaluate(() => { window.climb(); window.step(30); });
  const before = await state(page);
  check('under her sixth balcony the prince climbs, and the fairy\'s spell is due there', before.who === 'prince' && before.climber === 'prince' && before.due === 'fairy' && before.top.i === 5 && !before.top.extra && before.spell === null && before.cushions === 0 && before.cam.offset === null, { who: before.who, due: before.due, top: before.top });
  const landed = await page.evaluate(() => window.toBalcony());
  const s0 = await state(page);
  check('the landing begins the scene in which it is cast: her trick is "sleep", her word the spell\'s; Rapunzel\'s hearts and a life as ever', landed && s0.scene && s0.scene.spell === 'fairy' && !s0.scene.rescue && s0.scene.trick === 'sleep' && words.word.includes(s0.scene.word) && s0.tops === 6 && s0.gift && s0.gift.life === 1, { scene: s0.scene, gift: s0.gift });
  // the scene to its end, written down: when he falls asleep, where he is, the fairy, what is said
  const seen = await page.evaluate(() => {
    const g = window.game, s = g.scene, said = new Set(), N = window.M.SLEEP;
    let n = 0, nod = -1, off = -1, fay = null, low = 0, figs = new Set();
    while (g.scene && n++ < 1800) {
      window.step(1);
      if (!g.scene) break;
      const P = s.prince;
      if (P.asleep && nod < 0) nod = s.t;
      if (nod >= 0) { figs.add(P.fig ? P.fig.art : 'none'); if (!P.behind && off < 0) off = s.t; low = Math.min(low, P.u); }
      if (s.fay.on && fay == null) fay = s.t - s.cut;
      if (Math.round(s.t * 60) % 4 === 0) for (const x of window.texts()) said.add(x);
    }
    return { nod: +(nod - s.F.zap).toFixed(2), off: +(off - s.F.zap).toFixed(2), fay: +fay.toFixed(2), low: Math.round(low), figs: [...figs], said: [...said], n, N: { nod: N.nod, off: N.off, come: N.come } };
  });
  check('at her word he falls asleep on the balcony, and hops off it asleep, down onto the floor under it', Math.abs(seen.nod - seen.N.nod) < 0.06 && seen.off > seen.nod && seen.off < seen.N.off + 0.3 && seen.low < -150 && seen.figs.join() === 'sleeper', { nod: seen.nod, off: seen.off, low: seen.low, figs: seen.figs });
  check('the good fairy comes with her cushion when the tower stands, and says that she has him; Rapunzel calls after him', Math.abs(seen.fay - seen.N.come[0]) < 0.06 && seen.said.includes(s0.scene.word) && words.got.some((t) => seen.said.includes(t)) && words.call.some((t) => seen.said.includes(t)), { fay: seen.fay, said: seen.said.filter((t) => !/ m$/.test(t)) });
  const a = await state(page);
  const hud = await page.evaluate(() => { window.step(14); return window.texts(); });
  check('then the round is on, and he is the sleeper: the spell is the fairy\'s, its sub-stage 130 m or more', !a.scene && a.who === 'sleeper' && a.climber === 'sleeper' && a.spell && a.spell.kind === 'fairy' && a.plan && a.plan.to - a.plan.from >= 13000 && a.hearts === 3, { who: a.who, spell: a.spell, plan: a.plan });
  check('her cushion is under him, one platform, where the scene had it; he at the top of a small hop over it; the picture keeps him higher', a.cushions === 1 && a.cushion.on && Math.abs(a.cushion.x - a.x) <= 2 && Math.abs(a.cushion.y - (a.plan.from + 290)) <= 2 && a.y > a.cushion.y + 100 && a.y < a.cushion.y + 260 && a.vy === 0 && a.cam.offset === 620, { cushion: a.cushion, x: a.x, y: a.y, cam: a.cam });
  check('the round says who catches him, he mumbles in his sleep, and the HUD\'s word for the boost is "wand"', (await page.evaluate(() => window.toasts)).includes(words.toast) && words.hello.some((t) => hud.includes(t)) && hud.includes('wand') && !hud.includes('boost') && a.hint === null, { hud: hud.filter((t) => !/ m$/.test(t)) });
  await shot(page, 'begin');

  // the first catch, and steering
  const n1 = await page.evaluate(() => window.play(120, 0, 'sp.catches === 1'));
  const c1 = await state(page), t1 = await page.evaluate(() => { window.step(14); return window.texts(); });
  check('he comes down on the cushion: a catch, and the fairy says so', n1 > 0 && n1 < 60 && c1.spell.catches === 1 && c1.spell.misses === 0 && c1.hearts === 3 && words.lines.some((t) => t1.includes(t)), { n: n1, texts: t1.filter((t) => !/ m$/.test(t)) });
  const steer = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, c = w.spell.cushion, x0 = c.x, p0 = pl.x;
    let n = 0; while (pl.state !== 'jumping' && n++ < 30) window.frame(false, 0);
    const v = pl.vx, p1 = pl.x, dir = Math.sign(v) || 1;      // (the way he drifts first, and back: so the cushion is near him again)
    for (let i = 0; i < 18; i++) window.frame(false, dir);
    const there = (c.x - x0) * dir, pr = pl.x - p1 - v * 18 / 60;
    for (let i = 0; i < 18; i++) window.frame(false, -dir);
    const back = (c.x - x0) * dir, pback = pl.x - p1 - v * 36 / 60;
    return { there: Math.round(there), back: Math.round(back), prince: [Math.round(pr), Math.round(pback)], vx: Math.round(pl.vx), was: Math.round(v), x: Math.round(p0) };
  });
  check('the first catch throws him on toward the picture\'s middle, 130 px/s; steering moves the cushion, as fast as it moves the prince elsewhere, and not him: he drifts on as he was thrown', steer.there > 100 && steer.back < steer.there - 40 && Math.abs(steer.prince[0]) <= 2 && Math.abs(steer.prince[1]) <= 2 && steer.vx === steer.was && steer.was === (steer.x > 0 ? -130 : 130), steer);
  await page.evaluate(() => window.play(60, 0, 'sp.catches === 2'));
  const card = await page.evaluate(() => { window.step(8); return window.texts(); });
  check('the card says CATCH HIM and how he is steered, until he has been caught twice', card.includes('CATCH HIM') && (await state(page)).spell.catches === 2, card.filter((t) => !/ m$/.test(t)));

  // he drifts on in his sleep, and where he comes down on the cushion adds to it (one catch after another, none of
  // them where the cushion would have to be past its reach at the picture's edge: held back 150 px right of the
  // middle, on to the left twice, turned at 170 px left of it, on to the right, further, to the edge and back)
  const near = (v, to, by = 6) => Math.abs(v - to) <= by;
  const held = await page.evaluate(() => window.rest(150)), mid = await page.evaluate(() => window.land(0)), mid2 = await page.evaluate(() => window.land(0));
  check('a catch a third of the way out on the side he comes from holds him back: straight up', held.caught && Math.abs(held.vx) <= 8 && near(held.off, -held.way * 40, 4), held);
  check('come straight down, he is going toward the picture\'s middle; a catch in the cushion\'s middle and he drifts on that way, 130 px/s, and again', mid.caught && Math.abs(mid.off) <= 2 && mid.at > 100 && mid.way === -1 && near(mid.vx, -130) && mid2.caught && mid2.way === -1 && near(mid2.vx, -130) && mid2.at < mid.at - 120, { mid, mid2 });
  const turn = await page.evaluate(() => window.land(-80, true));
  check('on the side he comes from, beyond that third, it turns him: he flies back', turn.caught && turn.way === -1 && near(turn.off, 80, 4) && near(turn.vx, 132) && turn.facing === 1, turn);
  const lands = await page.evaluate(() => { const r = window.land(0); return r; });
  check('her sparkle says where he will come down: the cushion put there has him in its middle', lands.caught && lands.seen != null && Math.abs(lands.seen - lands.at) <= 6 && Math.abs(lands.off) <= 6 && lands.way === 1 && near(lands.vx, 130), lands);
  const ahead = await page.evaluate(() => window.land(40, true));
  const fly = await page.evaluate(() => { const pl = window.game.world.player, x0 = pl.x; window.step(20); return { dx: Math.round(pl.x - x0), vx: Math.round(pl.vx) }; });
  check('come down on the side he is going to, it throws him further that way, twice as fast 40 px out; he flies off and keeps his way', ahead.caught && ahead.way === 1 && near(ahead.vx, 261) && ahead.facing === 1 && fly.dx > 60 && fly.vx === ahead.vx, { ahead, fly });
  await shot(page, 'aim');
  const far = await page.evaluate(() => window.land(100, true));
  check('turned back at the picture\'s edge he comes down going the other way; at the cushion\'s end ahead of him it is as fast as it gets, 340 px/s', far.caught && far.way === -1 && near(far.off, -100, 4) && far.vx === -340, far);

  // every catch is higher than the last, and the picture goes up with it
  const rise = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, c = sp.cushion, ys = [], gaps = [], tops = [];
    window.land(0);
    for (let k = 0; k < 4; k++) { let top = 0, n = 0; const n0 = sp.catches; while (sp.catches === n0 && n++ < 300) { window.play(1); top = Math.max(top, pl.y - w.cam.y); } ys.push(Math.round(c.y)); gaps.push(Math.round(c.y - w.cam.y)); tops.push(Math.round(top)); }
    return { ys, gaps, tops };
  });
  check('every catch is higher than the last, by 400 px or so (twice that where a cloud had him in between); the cushion keeps 400 px over the picture\'s lower edge and he is never higher in it than 700 px or so', rise.ys.every((y, k) => !k || (y - rise.ys[k - 1] > 300 && y - rise.ys[k - 1] < 1100)) && rise.gaps.slice(1).every((v) => v >= 380 && v <= 420) && rise.tops.every((v) => v <= 720 && v >= 600), rise);

  // the picture's edge
  const edge = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, W = window.M.C.W, A = window.M.FIGURES.sleeper.adrift;
    window.turns.length = 0;
    let far = 0, n = 0, after = null;
    while (!window.turns.length && n++ < 12) { const sp = w.spell, n0 = sp.catches; let k = 0; while (sp.catches === n0 && k++ < 300) { w.enemies.length = 0; if (sp.mark && pl.vy < 0) sp.cushion.x = Math.max(-292, Math.min(292, sp.mark.x - 100)); window.frame(false, 0); far = Math.max(far, Math.abs(pl.x)); if (window.turns.length && !after) after = { x: Math.round(pl.x), vx: Math.round(pl.vx) }; } }
    for (let i = 0; i < 40; i++) { window.play(1); far = Math.max(far, Math.abs(pl.x)); }
    return { turns: window.turns.slice(), far: Math.round(far), lim: W / 2 - A.edge, after, catches: n };
  });
  check('thrown to the right again and again he comes to the picture\'s edge, is turned back there and never comes out at the other side', edge.turns.length >= 1 && edge.turns[0] === 1 && edge.far <= edge.lim + 1 && edge.after && edge.after.vx < 0, edge);
  await page.evaluate(() => window.rest());

  // a miss
  const b0 = await state(page);
  const miss = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, c = sp.cushion;
    let n = 0; window.hurts.length = 0; const m0 = sp.misses;
    while (sp.misses === m0 && !w.held && n++ < 400) { w.enemies.length = 0; window.frame(false, pl.x > 0 ? -1 : 1); }
    const at = { n, under: Math.round(c.y - pl.y), hearts: pl.hearts, carried: !!pl.carried, st: pl.state, held: !!w.held, hurt: window.hurts.slice(), inv: +pl.invuln.toFixed(1), lives: w.lives };
    window.step(20);
    return { at, texts: window.texts() };
  });
  check('the cushion steered away, he falls past it: a miss, a heart, and her bubble has him; no life, and time goes on', miss.at.n > 0 && miss.at.under >= 300 && miss.at.under < 400 && miss.at.hearts === b0.hearts - 1 && miss.at.carried && !miss.at.held && miss.at.lives === b0.lives && miss.at.hurt.join() === 'miss' && miss.at.inv > 2, miss.at);
  await shot(page, 'miss');
  check('she says so', words.oops.some((t) => miss.texts.includes(t)), miss.texts.filter((t) => !/ m$/.test(t)));
  const back = await page.evaluate(() => { const w = window.game.world, pl = w.player, sp = w.spell, n0 = sp.catches; let n = 0, over = 0; while (sp.catches === n0 && n++ < 300) { window.play(1); if (!pl.carried && !over) over = Math.round(pl.y - sp.cushion.y); } return { n, over, catches: sp.catches - n0, misses: sp.misses, hearts: pl.hearts }; });
  check('the bubble brings him back up over the cushion and lets him go: he comes down on it', back.catches === 1 && back.over > 60 && back.over < 200 && back.misses === 1 && back.n < 200, back);

  // nobody steers: he drifts off the cushion (the game played itself at first: straight up from its middle, where her bubble sets him)
  const off1 = await page.evaluate(() => { const pl = window.game.world.player, sp = window.game.world.spell, x0 = pl.x, c0 = sp.cushion.x; const r = window.idle(240); return { ...r, from: Math.round(x0 - c0) }; });
  check('from her bubble he drifts on, and a cushion that stays where it is has lost him at the next fall', Math.abs(off1.from) <= 3 && off1.list.startsWith('m') && off1.catches <= off1.misses, off1);
  await page.evaluate(() => { window.game.world.player.hearts = 3; });
  const b1 = await state(page);

  // the last heart: a life, and the good fairy's bubble waits under the cushion
  const last = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell;
    pl.hearts = 1; pl.invuln = 0;
    const lives = w.lives; let n = 0;
    while (!w.held && !w.over && n++ < 600) { w.enemies.length = 0; window.frame(false, pl.x > 0 ? -1 : 1); }
    const fell = { held: !!w.held, lives: w.lives - lives, misses: sp.misses, over: !!w.over };
    n = 0; while (!w.fairyWaits && n++ < 900) window.step(1);
    window.step(20);
    return { fell, waits: !!w.fairyWaits, under: Math.round(sp.cushion.y - pl.y), dx: Math.round(pl.x - sp.cushion.x), hearts: pl.hearts, who: pl.fig.art, texts: window.texts() };
  });
  check('with his last heart he falls on, out of the picture: a life, no miss, and the good fairy brings him back', last.fell.held && last.fell.lives === -1 && last.fell.misses === b1.spell.misses && !last.fell.over && last.waits && last.hearts === 3 && last.who === 'sleeper', last.fell);
  check('her bubble waits under the cushion, and the picture asks for the boost', last.under > 150 && last.under < 400 && Math.abs(last.dx) < 4 && last.texts.includes('Boost to go on!'), { under: last.under, dx: last.dx });
  await shot(page, 'hold');
  const go = await page.evaluate(() => { const g = window.game, w = g.world, sp = w.spell, n0 = sp.catches; g.input.boostQueued++; g.input.poll(1 / 60); window.step(1); const out = { held: !!w.held, vy: Math.round(w.player.vy), boost: w.player.boost }; const n = window.play(200, 0, `sp.catches === ${n0 + 1}`); return { ...out, n, hearts: w.player.hearts }; });
  check('the boost costs nothing, throws him up through the cushion, and he comes down on it', !go.held && go.vy > 1000 && go.boost === 3 && go.n > 0 && go.n < 160 && go.hearts === 3, go);

  // the wand
  const wand = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, sp = w.spell;
    const clear = () => { const up = sp.cushion.y + 2000; if (w.platforms.some((q) => q.kind === 'cloud' && q.y < up)) w.platforms = w.platforms.filter((q) => q.kind !== 'cloud' || q.y >= up); };      // (no cloud up where the wand throws him: a landing on one gives boost back too)
    let n = 0; while (!(pl.state === 'falling' && pl.vy < 0 && pl.vy > -150) && n++ < 200) { clear(); window.play(1); }
    const b0 = pl.boost, y0 = pl.y; window.frame(true, 0);
    const at = { cost: +(b0 - pl.boost).toFixed(2), st: pl.state, vy: Math.round(pl.vy), wand: sp.wand > 0 };
    let top = 0; n = 0; const n0 = sp.catches; while (sp.catches === n0 && n++ < 300) { clear(); window.play(1); top = Math.max(top, pl.y - y0); }
    return { ...at, up: Math.round(top), back: +(pl.boost - (b0 - 1)).toFixed(2) };
  });
  check('the boost is her wand: at the top of a throw it costs a charge and throws him up again, 500 px and more; the next catch gives a third of a charge back', wand.cost === 1 && wand.st === 'boosting' && wand.vy > 1400 && wand.wand && wand.up > 480 && Math.abs(wand.back - 0.34) < 0.02, wand);

  // a crow
  const crow = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, out = {};
    for (const how of ['plain', 'wand']) {
      window.rest();      // (straight up from here)
      pl.invuln = 0; window.hurts.length = 0;
      const e = new window.M.Crow(pl.x, pl.y + pl.h + 330, 1, 0); w.enemies.length = 0; w.enemies.push(e);
      const h0 = pl.hearts; let n = 0, pressed = false;
      while (n++ < 70 && !window.hurts.length && !e.dead) { const press = how === 'wand' && !pressed && e.y - (pl.y + pl.h) < 200; if (press) pressed = true; window.frame(press, 0); }
      out[how] = { hearts: pl.hearts - h0, hurt: window.hurts.slice(), dead: !!e.dead, vx: Math.round(pl.vx), n };
      w.enemies.length = 0; pl.invuln = 0; pl.hearts = 3;
    }
    return out;
  });
  check('a crow straight above him on his way up costs a heart and knocks him aside; with the wand he goes through it and it is the crow that falls', crow.plain.hearts === -1 && crow.plain.hurt.join() === 'crow' && !crow.plain.dead && Math.abs(crow.plain.vx) > 60 && crow.wand.hearts === 0 && crow.wand.hurt.length === 0 && crow.wand.dead, crow);

  // a cloud
  const cloud = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell;
    window.rest();
    const c = new window.M.Platform('cloud', pl.y + 480, { x: pl.x, phase: 0, variant: 0, size: 'small', cloud: 'thick' }); w.platforms.push(c);
    const n0 = sp.catches; let n = 0, on = null, again = false;
    while (n++ < 200) { window.play(1); if (pl.landedOn === c && pl.state !== 'jumping') on = { catches: sp.catches - n0, over: Math.round(c.y - sp.cushion.y) }; if (on && pl.state === 'jumping' && pl.y > c.y + 100) { again = true; break; } }
    w.platforms.splice(w.platforms.indexOf(c), 1);
    return { on, again, w: c.w };
  });
  check('a small cloud in his way: he comes down on it and bounces on by himself, asleep, no catch needed', !!cloud.on && cloud.on.catches === 0 && cloud.again && cloud.w <= 160, cloud);

  // the rest of it, to the end
  const end = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player;
    // (the cushion under him, and once her balcony stands he is kept at the picture's side, 250 px from the tower's
    // middle: adrift he could come down on it by himself, from a catch below the last; it is 264 px wide in the
    // middle, and its ends forgive 16 px more)
    const done = () => w.level.top && w.level.top.end && w.spell.capY != null && w.spell.cushion.y >= w.spell.capY - 1;
    let n = 0;
    while (!done() && !g.scene && n++ < 60 * 120) {
      const sp = w.spell, c = sp.cushion, K = sp.K, e = w.level.top && w.level.top.end, m = sp.mark;
      w.enemies.length = 0;
      if (m && pl.vy < 0) { const way = window.M.headed(pl, K), to = e ? (m.x >= e.door.x ? 250 : -250) : m.x + way * K.drift * 1.24; c.x = m.x - Math.max(-0.9, Math.min(0.9, ((to - m.x) / 1.24 - way * K.drift) / K.aim)) * K.w / 2; }
      window.frame(false, 0);
    }
    if (!done()) n = -1;
    const sp = w.spell, tp = w.level.top;
    return { n, tp: tp && { i: tp.i, extra: tp.extra, floorY: tp.end && tp.end.floorY, door: tp.end && Math.round(tp.end.door.y) }, cap: sp.capY, cushion: Math.round(sp.cushion.y), to: w.level.spell.to, catches: sp.catches, hearts: pl.hearts };
  });
  check('up the rest of it with the cushion under him: at its end her balcony stands over the last floor, and the cushion stops 110 px over that floor, under the balcony', end.n > 0 && end.tp && end.tp.extra === 'fairy' && end.tp.i === 6 && end.tp.floorY === end.to && end.cap === end.to + 110 && Math.abs(end.cushion - end.cap) <= 1 && end.tp.door - end.cap >= 40, end);
  const texts = await page.evaluate(() => { window.step(2); return window.texts(); });
  check('"To Rapunzel!" is said', (await page.evaluate(() => window.toasts)).includes('To Rapunzel!') || texts.includes('To Rapunzel!'), texts.filter((t) => !/ m$/.test(t)));
  await shot(page, 'end');
  const home = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, sp = w.spell, c = sp.cushion, door = w.level.top.end.door, lives = w.lives;
    // he comes down far from her balcony's middle, on the cushion's end: the last catch
    window.put(door.x + (door.x > 0 ? -1 : 1) * 250, c.y + 200); c.x = pl.x - 70;
    let n = 0; const n0 = sp.catches; while (sp.catches === n0 && n++ < 120) window.frame(false, 0);
    const at = { home: !!sp.home, dx: Math.round(pl.x - door.x), cy: Math.round(c.y) };
    window.step(14); const said = window.texts();
    n = 0; while (!g.scene && n++ < 300) window.frame(false, 0);
    return { ...at, said, scene: !!g.scene, n, lives0: lives };
  });
  check('the last catch throws him onto her balcony from wherever he came down on the cushion, and the fairy sends him off', home.home && Math.abs(home.dx) > 200 && home.scene && home.n < 200 && home.said.includes(words.off), { home: home.home, dx: home.dx, n: home.n, said: home.said.filter((t) => !/ m$/.test(t)) });

  // the scene at the end
  const s1 = await state(page);
  check('the landing begins the rescue: the sleeper\'s, and the witch\'s trick after it is one of her five', s1.scene && s1.scene.rescue === 'fairy' && !s1.scene.spell && ['bubble', 'shove', 'frog', 'bolt', 'poof'].includes(s1.scene.trick), s1.scene);
  const res = await page.evaluate(() => {
    const g = window.game, s = g.scene, said = new Set(), N = window.M.SLEEP;
    let n = 0, woke = -1, tick = [-1, -1], fayOff = -1, asleepAtLanding = null, figs = [];
    while (g.scene && n++ < 2400) {
      window.step(1);
      if (!g.scene) break;
      const P = s.prince;
      if (s.t >= s.landT && asleepAtLanding == null) asleepAtLanding = !!P.asleep && P.fig && P.fig.art === 'sleeper' && P.behind;
      if (s.tickling > 0.5) { if (tick[0] < 0) tick[0] = s.t; tick[1] = s.t; }
      if (!P.asleep && woke < 0) woke = s.t;
      if (woke >= 0 && s.t < s.F.witch) figs.push(P.fig ? P.fig.art : 'prince');
      if (!s.fay.on && fayOff < 0 && s.t > s.landT) fayOff = s.t - s.F.witch;
      if (Math.round(s.t * 60) % 4 === 0) for (const x of window.texts()) said.add(x);
    }
    return { landT: +s.landT.toFixed(2), asleepAtLanding, tick: tick.map((v) => +(v - s.landT).toFixed(2)), woke: +(woke - s.landT).toFixed(2), sneeze: +(s.sneezeT - s.landT).toFixed(2), figs: [...new Set(figs)], fayOff: +fayOff.toFixed(2), witch: s.F.witch, said: [...said], n, N: { snore: N.snore, tickle: N.tickle, choo: N.choo, go: N.go, wait: N.wait } };
  });
  check('he lands on her balcony asleep and sleeps on; Rapunzel sees it and says so', res.asleepAtLanding === true && words.oh.some((t) => res.said.includes(t)), { landT: res.landT, said: res.said.filter((t) => !/ m$/.test(t)) });
  check('she tickles his nose with the end of her braid, he sneezes, and is awake: the prince again', res.tick[0] >= res.N.snore && res.tick[1] > res.tick[0] + 0.5 && Math.abs(res.sneeze - (res.N.snore + res.N.tickle + res.N.choo)) < 0.05 && Math.abs(res.woke - res.sneeze) < 0.06 && res.said.includes('A-CHOO!') && res.figs.join() === 'prince' && words.hero.some((t) => res.said.includes(t)), { tick: res.tick, sneeze: res.sneeze, woke: res.woke, figs: res.figs });
  check('then the witch comes as ever, later by the tickle\'s time, and scolds; the fairy says goodbye and is off', words.halt.some((t) => res.said.includes(t)) && words.bye.some((t) => res.said.includes(t)) && res.fayOff > res.N.go && res.fayOff < res.N.go + 1.2, { fayOff: res.fayOff, witch: res.witch, said: res.said.filter((t) => !/ m$/.test(t)) });
  const z = await state(page);
  const zTexts = await page.evaluate(() => { window.step(20); return window.texts(); });
  check('then the prince climbs again: all his hearts, no life more, no cushion, the picture as ever, the boost a boost', !z.scene && z.who === 'prince' && z.climber === 'prince' && z.spell === null && z.plan === null && z.cushions === 0 && z.cam.offset === null && z.hearts === 3 && z.lives === home.lives0 && z.gift && z.gift.life === 0 && zTexts.includes('boost') && !zTexts.includes('wand'), { who: z.who, hearts: z.hearts, lives: z.lives, gift: z.gift, cam: z.cam });
  check('her next balcony is the one that was due, her seventh on the way; no spell is due there', z.top.i === 6 && !z.top.extra && z.due === null && z.tops === 7, { top: z.top, due: z.due, tops: z.tops });
  await page.close();
}

// --- the scenes' pictures, a tap, and ?spell=fairy among the trees ---
{
  const page = await open('at=60&spell=fairy&weather=clear');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  await page.evaluate(() => window.toBalcony());
  const s0 = await state(page);
  check('?spell=fairy casts it at her first balcony too, among the trees', due.due === 'fairy' && due.top.i === 0 && s0.scene && s0.scene.spell === 'fairy', { due: due.due, top: due.top });
  // the cast, moment by moment
  for (const [name, t] of [['cast_word', 0.25], ['cast_asleep', 0.8], ['cast_off', 1.25]]) { await page.evaluate((t) => { const g = window.game, s = g.scene; while (g.scene && s.t < s.F.zap + t) window.step(1); }, t); await shot(page, name); }
  for (const [name, t] of [['cast_fairy', 0.3], ['cast_got', 0.95]]) { await page.evaluate((t) => { const g = window.game, s = g.scene; while (g.scene && s.t < s.cut + t) window.step(1); }, t); await shot(page, name); }
  const t0 = await page.evaluate(() => +window.game.scene.t.toFixed(2));
  const out = await page.evaluate(() => window.skip());
  const a = await state(page);
  check('a tap skips what is left of the scene, and he is the sleeper over her cushion all the same', out.out && out.n < 200 && a.who === 'sleeper' && a.spell && a.spell.kind === 'fairy' && a.cushions === 1 && Math.abs(a.cushion.x - a.x) <= 2, { t0, out, who: a.who });
  await page.evaluate(() => window.play(150));
  await shot(page, 'forest');
  const end = await page.evaluate(() => {
    const g = window.game, w = g.world, sp = w.spell, from = w.level.spell.from, to = w.level.spell.to;
    let clouds = 0;
    const n = window.play(60 * 120, 0, 'w.level.top && w.level.top.end && sp.capY != null && sp.cushion.y >= sp.capY - 1');
    clouds = w.level.spell.rows.filter((r) => r.cloud).length;
    const on = w.platforms.filter((p) => p.kind === 'cloud' && p.y > from).length;
    let k = 0; while (!g.scene && k++ < 600) window.play(1);
    return { n, rows: clouds, on, scene: !!g.scene, rescue: g.scene && g.scene.rescue, len: to - from };
  });
  check('among the trees no cloud stands in his way (the plan has their places, the forest none); up it and onto her balcony', end.on === 0 && end.scene && end.rescue === 'fairy' && end.len >= 13000, end);
  // the rescue, moment by moment
  for (const [name, t] of [['wake_asleep', 0.5], ['wake_tickle', 1.5], ['wake_breath', 2.05], ['wake_choo', 2.3], ['wake_awake', 3.2]]) { await page.evaluate((t) => { const g = window.game, s = g.scene; while (g.scene && s.t < s.landT + t) window.step(1); }, t); await shot(page, name); }
  await page.evaluate(() => { const g = window.game, s = g.scene; while (g.scene && s.t < s.F.witch + window.M.SLEEP.bye[0] + 0.5) window.step(1); });
  await shot(page, 'wake_bye');
  const out2 = await page.evaluate(() => window.skip());
  await page.evaluate(() => window.step(10));
  const z = await state(page);
  check('a tap skips the rescue too: the prince is on the floor again and climbs', out2.out && out2.n < 200 && z.who === 'prince' && z.spell === null && z.cushions === 0 && z.cam.offset === null && z.hearts === 3, { out2, who: z.who });
  await page.close();
}

// --- nobody steers ---
// (The game played itself at first: a throw was straight up from the cushion's middle, and the scene and her bubble
// set him over its middle. Simon: he always comes to where the fairy is, one can simply stay at the edge.)
{
  const page = await open('at=60&spell=fairy&weather=clear');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); window.toBalcony(); window.skip(); });
  const a = await state(page);
  const off = await page.evaluate(() => window.idle(60 * 16));
  check('hands off from the start, for a quarter of a minute: the first catch throws him on and the cushion has lost him at the next fall; no catch but the one her bubble sets him down for, a miss after each', a.who === 'sleeper' && !off.scene && off.list.startsWith('cm') && off.misses >= 5 && off.catches <= off.misses + 1 && !/cc/.test(off.list), off);
  const edge = await page.evaluate(() => { for (let i = 0; i < 70; i++) { window.game.world.enemies.length = 0; window.frame(false, 1); } window.game.world.player.hearts = 3; return window.idle(60 * 16); });
  check('nor with the fairy parked at the picture\'s edge', !edge.scene && edge.cushion === 292 && edge.misses >= 5 && edge.catches <= edge.misses + 1 && !/cc/.test(edge.list), edge);
  await shot(page, 'parked');
  const up = await page.evaluate(() => { const w = window.game.world, sp = w.spell, c0 = sp.catches, m0 = sp.misses; w.player.hearts = 3; window.play(60 * 12); return { catches: sp.catches - c0, misses: sp.misses - m0 }; });
  check('and whoever keeps under him loses him no more: twelve seconds, a catch every second and a quarter', up.catches >= 8 && up.misses <= 1, up);
  await page.close();
}

// --- who has none ---
{
  const page = await open('at=3390&reached=5&spell=0&weather=clear');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  await page.evaluate(() => window.toBalcony());
  const s = await state(page);
  await page.evaluate(() => window.skip());
  const a = await state(page);
  check('?spell=0: her sixth balcony is as it was, the witch\'s trick wears off and the prince climbs on', due.due === null && due.top.i === 5 && s.scene && !s.scene.spell && a.who === 'prince' && a.spell === null && a.cushions === 0, { due: due.due, scene: s.scene, who: a.who });
  await page.close();
}

// --- the simulator ---
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/dev/sim.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__simReady, null, { timeout: 30000 });
  const sim = await page.evaluate(() => {
    const run = (o) => { const r = window.runSims({ runs: 6, skill: 'good', policy: 'bold', cap: 3830, seedBase: 1, startM: 3370, lives: 3, ...o }); return { spells: r.spells, fairy: r.spellsFairy, frog: r.spellsFrog, son: r.spellsSon, done: r.spellsDone, ended: r.endedInSpell, catches: r.catches, misses: r.misses, at: r.topAt, clock: r.causes && r.causes.clock || 0, text: (window.formatReport(r).split('\n').find((l) => /^the witch's spells/.test(l)) || '').slice(0, 140) }; };
    return { played: run({}), kid: run({ skill: 'kid', policy: 'cautious' }) };
  });
  check('as played, the roll and no table: the simulator\'s bots are put to sleep at 3410 m, her first balcony in the sky, and steer the cushion: to the sub-stage\'s balcony at about 3585 m, some 40 catches each, and the report names the fairy', sim.played.spells >= 5 && sim.played.fairy === sim.played.spells && sim.played.frog === 0 && sim.played.son === 0 && sim.played.done >= sim.played.spells - 1 && sim.played.ended <= 1 && sim.played.catches / sim.played.spells > 25 && /the fairy \d+: \d+ catches and [\d.]+ misses each/.test(sim.played.text) && sim.played.at.some((h) => h >= 3570 && h <= 3600), sim.played);
  check('a cautious kid\'s bot gets up it too, and no run stands still', sim.kid.spells === 0 || (sim.kid.done >= sim.kid.spells - 1 && sim.kid.clock === 0), sim.kid);
  await page.close();
}

check('no errors on the way', errors.length === 0, errors.slice(0, 5));
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
