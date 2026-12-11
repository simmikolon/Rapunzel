// The witch's spell, the frog and Rapunzel's kiss (web/src/spells.js SPELLS.frog, spellAt; player.js FIGURES.frog,
// TONGUE, updateTongue; world.js tongueTarget, lick, drawReach, drawPond, weatherKind; level.js planSpell,
// makeSpellRow; finale.js `spell`, `rescue`, FROG, FROG_LINES, frogRescue; art/frog.js; hud.js; web/dev/sim.js),
// in the browser. The frame of the spells (the rule, her balconies where they stood, the counts) is spell.mjs's.
// A table in the roll's place (a climb rolls which spell is cast where, spell.mjs; this check sets the table of
// old): the frog at her fourth balcony (at about 1790 m, among the trees since the forest reaches up to her
// sixth; the squirrel at her second, the son at her third, the fairy at her sixth), and the one in turn beyond
// the table; who climbs is
// the frog, a figure of its own with a leap lower than the pogo's bounce, a crouch on every landing and a
// tongue for the boost; its rows are beyond his leap and within his tongue's reach.
// The art: the frog is bigger than he was (34 x 36 art px), with poses, a face for the kiss and a head for the lives.
// The plan, built ahead on fixed seeds from the lawn to 3700 m in the game's own order: the frog's sub-stage
// after her fourth balcony, the son's after the third. In a frog's: rows beyond his leap, none
// further apart than the table says, each within the tongue's reach from a leap off the one below and to be
// stuck to from somewhere on it; every third a floor, the others a perch at a side; lily pads on all of them
// and on nothing else; nobody but crows, none before the fifth row; suns along the way.
// Then the world stepped by hand: the scene in which it is cast (her trick is the frog, Rapunzel calls that a
// kiss will mend it, the tower grows, and nothing wears off: he is a frog still and says so), and the round
// after it: the frog climbs, the HUD's word is "tongue", it rains (the roll set for it); by himself he sits a beat on each landing
// and does not reach the next row; the card says TONGUE; a press at the air costs nothing; under a row the
// tongue flicks out, sticks, costs a charge, pulls him up through the air and sets him on it, and the landing
// gives the charge back; too far to a side it does not reach; it takes the suns it touches; its pull knocks a
// crow out of the way; a fall costs a life and the good fairy brings back the frog. The scene at the end: he
// lands on the rail, Rapunzel sees him, he leaps into her arms, she kisses him (her kiss's pose, his, a
// heart), and it is the prince who comes down; her hearts and suns, no life; the witch's trick is not the
// frog. Then the prince climbs again, her next balcony is the one that was due, her fifth, and no spell is due there. A tap skips both scenes. The player's weather is kept. ?spell=frog casts it at
// the first balcony. The sub-stage's length: two stretches of the tower's, about 180 m, as the son's flight is. Its
// weather: rolled as the spell is cast (rain, the golden hour, or the tower's own there), in about the table's
// shares and never the same twice running in a climb; each in a round. The kiss: all his hearts again, and no
// life. The simulator: the bots climb it as the frog, and the report names it. Pictures.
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
// (Which spell is cast at which of her balconies is a climb's roll now, spell.mjs. This check is of the frog's game:
// it sets a table in the roll's place, the one of old, so the frog's is cast at her fourth balcony every time.)
const TABLE = [null, 'squirrel', 'son', 'frog', null, 'fairy'];
const start = async (page, table = TABLE) => {
  await begin(page);
  await page.evaluate(async (table) => {
    const g = window.game;
    g.heldUpdate = g.update; g.update = () => {};
    { const L = g.world.level; if (L.cutPlan) L.cutDone(); if (L.flockPlan) L.flockDone(); L.flockNext = false; L.nextCutY = L.nextFlockY = Infinity; }
    window.step = (n = 1) => { for (let i = 0; i < n; i++) g.heldUpdate.call(g, 1 / 60); };
    const [flow, finale, spells, player, config, enemies] = await Promise.all([import('/src/flow.js'), import('/src/finale.js'), import('/src/spells.js'), import('/src/player.js'), import('/src/config.js'), import('/src/enemies.js')]);
    window.M = { FLOW: flow.FLOW, AGAIN: finale.AGAIN, FROG: finale.FROG, FROG_LINES: finale.FROG_LINES, SPELLS: spells.SPELLS, spellAt: spells.spellAt, FIGURES: player.FIGURES, TONGUE: player.TONGUE, JUMP_VY: config.JUMP_VY, GRAVITY: config.GRAVITY, Crow: enemies.Crow };
    window.toasts = []; { const w = g.world, say = w.toast; w.toast = function (text, ...more) { window.toasts.push(text); return say.call(this, text, ...more); }; }      // (what the round says, written down)
    window.texts = () => { g.draw(); const out = []; for (const L of g.gfx.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) out.push(t.text); return out; };
    window.put = (x, y, vy = -200) => { const pl = g.world.player; pl.landedOn = null; pl.tongue = null; pl.setState('falling'); pl.x = x; pl.y = y; pl.prevY = y + 10; pl.vy = vy; pl.vx = 0; };
    // a frame as a player's: the keys held as said (-1, 0, 1), the boost pressed or not, polled as the game's loop polls
    window.frame = (press = false, axis = 0) => {
      const K = g.input.keys;
      K.delete('ArrowLeft'); K.delete('ArrowRight');
      if (axis) K.add(axis > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (press) g.input.boostQueued++;
      g.input.poll(1 / 60); window.step(1);
    };
    // frames until `src` holds (of g, w, pl, the scene): how many, or -1
    window.till = (src, most = 600, press = false) => { const f = new Function('g', 'w', 'pl', 's', 'return ' + src); let n = 0; while (!f(g, g.world, g.world.player, g.scene)) { if (n++ >= most) return -1; window.frame(press && n === 1); } return n; };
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
    // he comes down on her balcony: the scene
    window.toBalcony = () => {
      const w = g.world, b = w.level.top.end.door;
      window.put(b.x + 40, b.y + 60, -300);
      let n = 0; while (!g.scene && n++ < 300) window.step(1);
      return !!g.scene;
    };
    // he comes down on the floor under her balcony, at its left, clear of the balcony, and sits there
    window.toFloor = (frames = 30) => {
      const w = g.world, at = (p) => Math.max(p.left + 50, Math.min(p.right - 50, -240));
      const f = w.platforms.filter((p) => p.under && Math.abs(p.y - w.level.top.end.floorY) < 80).sort((p, q) => at(p) - at(q))[0];
      window.put(at(f), f.y + 30);
      w.enemies.length = 0; window.step(frames);
    };
    // he comes down on the floor the sub-stage begins on (the one under the balcony it was cast at), at `x`, clear of the balcony
    window.toStart = (x = -240, frames = 2) => {
      const w = g.world, y = w.level.spell.from, at = (p) => Math.max(p.left + 40, Math.min(p.right - 40, x));
      const f = w.platforms.filter((p) => p.landable && p.kind !== 'bower' && Math.abs(p.y - y) < 60).sort((p, q) => Math.abs(at(p) - x) - Math.abs(at(q) - x))[0];
      window.put(at(f), f.y + 30);
      w.enemies.length = 0; window.step(frames);
    };
    // he comes down on row `k` of the sub-stage (level.js planSpell), at `x` or where it is nearest the middle
    window.onRow = (k, x = null) => {
      const w = g.world, row = w.level.spell.rows[k];
      w.level.generateUpTo(row.y + 1600);
      const p = w.platforms.filter((q) => q.landable && Math.abs(q.y - row.y) < 16).sort((a, c) => Math.abs(a.x - (x ?? row.x)) - Math.abs(c.x - (x ?? row.x)))[0];
      window.put(Math.max(p.left + 40, Math.min(p.right - 40, x ?? (row.floor ? row.x : p.x))), p.y + 40);
      w.enemies.length = 0;
      let n = 0; while (!w.player.landedOn && n++ < 40) window.step(1);
      return !!w.player.landedOn && Math.abs(w.player.landedOn.y - row.y) < 30;
    };
    // up the rest of the sub-stage, row by row, to the floor under her balcony
    window.toEnd = () => {
      const w = g.world, rows = w.level.spell.rows;
      for (let k = 0; k < rows.length - 1; k++) { if (rows[k].y < w.player.y + 60) continue; window.onRow(k); window.step(10); }
      w.level.generateUpTo(rows[rows.length - 1].y + 1600);
      window.toFloor();
    };
    // the scene to its end
    window.sceneOut = (most = 1800) => { let n = 0; while (g.scene && n++ < most) window.step(1); return !g.scene; };
    spells.SPELLS.at = table;
  }, table);
};
const shot = async (page, name) => { await page.evaluate(() => window.game.draw()); await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/frog_${name}.png` }); };
const m = (px) => Math.round(px / 100);
const state = (page) => page.evaluate(() => {
  const g = window.game, w = g.world, pl = w.player, sp = w.spell, L = w.level, s = g.scene, tg = pl.tongue;
  return { mode: g.mode, scene: s ? { spell: s.spell, rescue: s.rescue, trick: s.trick, word: s.word, t: +s.t.toFixed(2), P: { form: s.prince.form, x: Math.round(s.prince.x), u: Math.round(s.prince.u), kiss: !!s.prince.kiss, leap: !!s.prince.leap }, kissing: s.kissing, R: s.rap.pose, hearts: s.hearts.length } : null,
    who: pl.fig.art, climber: w.climber, tongue: !!pl.fig.tongue, rocket: !!pl.fig.rocket, st: pl.state, x: Math.round(pl.x), y: Math.round(pl.y), vy: Math.round(pl.vy), boost: +pl.boost.toFixed(2), hearts: pl.hearts, lives: w.lives, suns: w.suns, tops: w.tops, way: w.topsWay,
    out: tg ? tg.state : null, shown: pl.tongueOut, pose: pl.pose(),
    spell: sp ? { kind: sp.kind, stations: sp.stations, card: sp.card.state } : null,
    plan: L.spell ? { from: Math.round(L.spell.from), to: L.spell.to, n: L.spell.rows.length } : null,
    top: L.top ? { i: L.top.i, extra: L.top.extra || null, due: Math.round(L.top.due), end: !!L.top.end } : null,
    due: L.spellDue(), goal: w.topGoalM, hint: w.hint, tip: w.tip, gift: w.topGift, held: w.held, weather: w.weatherKind(), sky: sp ? sp.weather : null };
});

// --- the table and the art ---
const first = await open('at=20&weather=clear');
await start(first);
{
  const r = await first.evaluate(() => {
    const { SPELLS, spellAt, FIGURES, TONGUE, JUMP_VY, GRAVITY } = window.M, F = FIGURES.frog, P = FIGURES.prince, A = window.game.art.frog;
    const size = (s) => [s.w / 4, s.h / 4];
    return { order: SPELLS.order, at: [0, 1, 2, 3, 4, 5].map(spellAt), sonMin: SPELLS.son.min, frog: { who: SPELLS.frog.who, min: SPELLS.frog.min, trick: SPELLS.frog.trick, row: SPELLS.frog.row, jitter: SPELLS.frog.jitter, life: SPELLS.frog.life, refill: SPELLS.frog.refill, weather: SPELLS.frog.weather, pond: SPELLS.frog.pond, bubble: SPELLS.frog.bubble },
      fig: { art: F.art, jump: F.jump, crouch: F.crouch, rocket: F.rocket, tongue: F.tongue === TONGUE, h: F.h, w: F.w }, prince: { h: P.h, w: P.w }, T: TONGUE,
      leap: (JUMP_VY * F.jump) ** 2 / (2 * GRAVITY), bounce: JUMP_VY ** 2 / (2 * GRAVITY),
      art: { stand: size(A.right.standing), poses: Object.keys(A.right).length, shapes: new Set(Object.values(A.right).map((s) => s.w + 'x' + s.h)).size, kiss: !!A.kiss, life: size(A.life), pads: A.pad.length, rushes: !!A.rushes, mark: size(A.mark), old: window.game.art.finale.frog === undefined } };
  });
  check('by the table the check sets: the frog at her fourth balcony, the squirrel at her second, the son at her third, none at her fifth, the fairy at her sixth; beyond a table the frog is the one in turn', r.order[0] === 'frog' && JSON.stringify(r.at) === JSON.stringify([null, 'squirrel', 'son', 'frog', null, 'fairy']), { order: r.order, at: r.at });
  check('the frog\'s spell: the frog climbs, after her frog trick; no bubble ahead, a pond on its rows, no life at its end', r.frog.who === 'frog' && r.frog.trick === 'frog' && r.frog.bubble === null && r.frog.pond && r.frog.life === false, r.frog);
  check('its weather is a roll: rain now and then, the golden hour now and then, and the tower\'s own for the rest', r.frog.weather.rain >= 0.25 && r.frog.weather.rain <= 0.6 && r.frog.weather.golden >= 0.15 && r.frog.weather.rain + r.frog.weather.golden <= 0.8, r.frog.weather);
  check('it is longer by half than it was (90 m) at the least, and no shorter than the son\'s flight', r.frog.min >= 12000 && r.frog.min >= r.sonMin, { frog: r.frog.min, son: r.sonMin });
  check('the frog is a figure of its own: a leap lower than the pogo\'s bounce, a crouch on every landing, a tongue for the boost and no rocket', r.fig.art === 'frog' && r.fig.jump < 0.9 && r.fig.crouch >= 0.2 && r.fig.rocket === null && r.fig.tongue, r.fig);
  check('its rows are beyond his leap (436 px) and within his tongue\'s reach from the top of it', r.leap > 420 && r.leap < 450 && r.frog.row - 60 > r.leap && r.frog.row + r.frog.jitter - r.leap - r.T.mouth[1] < r.T.reach / 2 && r.frog.row + r.frog.jitter < r.bounce, { leap: Math.round(r.leap), bounce: Math.round(r.bounce), row: r.frog.row, reach: r.T.reach });
  check('a landing gives back the charge the tongue cost, and no more', r.frog.refill === 1, r.frog.refill);
  check('the frog is drawn anew and bigger: 34 x 36 art px (he was 18 x 14), about as wide as the prince and half as high in the game', r.art.stand[0] === 34 && r.art.stand[1] === 36 && r.art.old && r.fig.w >= r.prince.w && r.fig.h < r.prince.h * 0.6 && r.fig.h > r.prince.h * 0.4, { art: r.art.stand, fig: [r.fig.w, r.fig.h], prince: [r.prince.w, r.prince.h] });
  check('he has the poses of whoever climbs, a face for the kiss, a head for the lives, lily pads, rushes and the ring where his tongue would stick', r.art.poses >= 6 && r.art.kiss && r.art.life[0] < r.art.stand[0] && r.art.pads === 2 && r.art.rushes && r.art.mark[0] === 9, r.art);
}

// --- the plan ---
// The endless tower from the lawn to `top` px on `N` seeds, outside all the way, in the game's own order of spells:
// up to each of her balconies, onto it, on the floor again, and on.
const walk = (page, N, top) => page.evaluate(({ N, top }) => {
  const w = window.game.world, L = w.level, pl = w.player, F = window.M.FLOW.top, out = [];
  const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
  for (let seed = 1; seed <= N; seed++) {
    w.reset(seed, 'outside');
    L.nextFlockY = L.nextCutY = Infinity;
    const tops = [];
    let head = 2000, last = 0;
    for (;;) {
      const tp = L.top;
      if (!tp) break;
      const sp = L.spell ? { kind: L.spell.kind, from: L.spell.from, to: L.spell.to, rows: L.spell.rows.map((r) => ({ y: r.y, floor: r.floor, side: r.side })) } : null;
      while (!tp.end && head < top) { head += 500; cam(head - 1500); L.generateUpTo(head); }
      if (!tp.end) break;
      const E = tp.end, r = { i: tp.i, extra: tp.extra || null, floorY: E.floorY, cast: L.spellDue() };
      if (sp) {
        const P = w.platforms.filter((q) => q.y > sp.from + 100 && q.y < E.door.y - 40), at = (y) => w.platforms.filter((q) => q.landable && Math.abs(q.y - y) < 16);
        const span = (q) => [Math.round(q.left), Math.round(q.right)];
        r.chase = { kind: sp.kind, from: sp.from, to: sp.to, start: at(sp.from).map(span),
          rows: sp.rows.map((row) => { const on = at(row.y); return { y: row.y, floor: row.floor, side: row.side, kinds: on.map((q) => q.kind).sort().join('+'), spans: on.map(span), pond: on.length > 0 && on.every((q) => q.pond > 0), frail: on.some((q) => q.crumbles || q.def.crumble || q.small) }; }),
          strays: P.filter((q) => !sp.rows.some((row) => Math.abs(q.y - row.y) < 16)).map((q) => q.kind),
          who: w.enemies.filter((e) => e.y > sp.from + 100).map((e) => ({ kind: e.kind, y: Math.round(e.y) })),
          suns: w.pickups.filter((k) => k.kind === 'sun' && k.y > sp.from + 100 && k.y < sp.to).length,
          picks: [...new Set(w.pickups.filter((k) => k.y > sp.from + 450 && k.y < sp.to).map((k) => k.kind))] };
      }
      r.pondsElsewhere = sp && sp.kind === 'frog' ? w.platforms.filter((q) => q.pond && q.y < sp.from + 100).length : w.platforms.filter((q) => q.pond && q.y > last + 100).length;
      last = E.floorY;
      cam(E.floorY - F.shown); pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, E.door.y);
      w.tops++;      // (as a landing counts it: world.js giveTop)
      w.passTop();
      r.after = { who: pl.fig.art, spell: w.spell ? w.spell.kind : null, stations: w.spell ? w.spell.stations : null };
      tops.push(r);
      head = E.floorY + 500;
      w.platforms = w.platforms.filter((q) => q.kind === 'ground' || q.y > E.floorY - 1500);
      w.enemies.length = 0; w.pickups = w.pickups.filter((k) => k.y > E.floorY - 1500);
    }
    out.push({ seed, tops });
  }
  w.reset(1, 'outside');
  return out;
}, { N, top });

const N = 6, TOP = 370000;
{
  const T = await first.evaluate(() => ({ ...window.M.TONGUE, row: window.M.SPELLS.frog.row, jitter: window.M.SPELLS.frog.jitter, leap: (window.M.JUMP_VY * window.M.FIGURES.frog.jump) ** 2 / (2 * window.M.GRAVITY), per: window.M.SPELLS.frog.suns, from: window.M.SPELLS.frog.crowFrom }));
  const cast = await walk(first, N, TOP);
  const own = cast.map((s) => s.tops.filter((t) => !t.extra)), extra = cast.map((s) => s.tops.filter((t) => t.extra));
  check('her balcony stands ten times on the way to 3700 m: her six and four of a spell\'s own', cast.every((s) => s.tops.map((t) => (t.extra ? 'x' : t.i)).join('') === '01x2x3x45x'), cast.map((s) => s.tops.map((t) => (t.extra ? 'x' : t.i)).join('')));
  check('the frog\'s is cast at her fourth, the squirrel\'s at her second, the son\'s at her third, the fairy\'s at her sixth', own.every((o) => o.map((t) => t.cast || '-').join() === '-,squirrel,son,frog,-,fairy') && extra.every((x) => x.map((t) => t.extra).join() === 'squirrel,son,frog,fairy'), { cast: own[0].map((t) => t.cast), extra: extra[0].map((t) => t.extra) });
  check('after it the frog climbs, with no bubble ahead of him; after the son\'s, Lord Springalot with his', own.every((o) => o[3].after.who === 'frog' && o[3].after.spell === 'frog' && o[3].after.stations === null && o[1].after.spell === 'squirrel' && o[2].after.who === 'lord' && Array.isArray(o[2].after.stations)),
    own[0].map((t) => t.after.who));
  const frogs = extra.flatMap((x) => x.filter((t) => t.extra === 'frog').map((t) => t.chase)), sons = extra.flatMap((x) => x.filter((t) => t.extra === 'son').map((t) => t.chase));
  check('each a sub-stage of the frog\'s own, 170 to 185 m long: two stretches of the tower\'s, as the son\'s flight is', frogs.length === N && frogs.every((c) => c.kind === 'frog' && c.to - c.from >= 17000 && c.to - c.from <= 18500) && sons.length === N && sons.every((c) => c.to - c.from >= 17000 && c.to - c.from <= 18500), { frogs: frogs.map((c) => m(c.to - c.from)), sons: sons.map((c) => m(c.to - c.from)), rows: frogs.map((c) => c.rows.length) });
  const gaps = frogs.flatMap((c) => c.rows.map((r, k) => r.y - (k ? c.rows[k - 1].y : c.from)));
  check(`its rows are beyond his leap (${Math.round(T.leap)} px) by 90 px and more, so every one wants the tongue, and no further apart than the table says (${T.row + 2 * T.jitter} px)`, Math.min(...gaps) > T.leap + 90 && Math.max(...gaps) <= T.row + 2 * T.jitter, { rows: gaps.length, min: Math.min(...gaps), max: Math.max(...gaps) });
  check('every third row is a floor across the width, counted down from the last; the others one long perch at a side, the sides in turn', frogs.every((c) => c.rows.every((r, k) => r.floor === ((c.rows.length - 1 - k) % 3 === 0)
    && (r.floor ? Math.min(...r.spans.map((s) => s[0])) < -280 && Math.max(...r.spans.map((s) => s[1])) > 280 : r.spans.length === 1 && r.spans[0][1] - r.spans[0][0] > 250 && Math.sign(r.spans[0][0] + r.spans[0][1]) === r.side))
    && c.rows.filter((r) => !r.floor).every((r, k, all) => !k || !all[k - 1] || r.side !== 0)), frogs[0].rows.map((r) => (r.floor ? 'F' : r.side < 0 ? 'L' : 'R')).join(''));
  // from the row below to the row above: somewhere to stand under it, no further to a side than the tongue goes
  // (`side`), and from there it is in reach from the height of a leap that is still 60 px short of its top
  const far = [];
  for (const c of frogs) for (let k = 0; k < c.rows.length; k++) {
    const low = k ? c.rows[k - 1].spans : c.start, up = c.rows[k].spans, y = c.rows[k].y - (k ? c.rows[k - 1].y : c.from);
    let best = Infinity, on = null;
    for (const a of low) for (const b of up) {
      const end = Math.min(T.end, (b[1] - b[0]) / 2 - 4), x0 = b[0] + end, x1 = b[1] - end;      // (where on it the tongue sticks)
      const d = Math.max(0, x0 - (a[1] - 20), (a[0] + 20) - x1);                                   // (how far from the nearest place to stand, 20 px in from an end)
      if (d < best) { best = d; on = { a, b }; }
    }
    far.push({ k, d: Math.round(best), y, reach: Math.round(Math.hypot(best, y - (T.leap - 60) - T.mouth[1])) });
  }
  check('each row can be stuck to from somewhere on the one below: no further to a side than the tongue goes, and within its reach from a leap', far.every((f) => f.d <= T.side - 30 && f.reach <= T.reach - 60), { most: Math.max(...far.map((f) => f.d)), side: T.side, reach: Math.max(...far.map((f) => f.reach)), of: T.reach });
  check('lily pads on every row of it, and on nothing else in the tower', frogs.every((c) => c.rows.every((r) => r.pond)) && sons.every((c) => c.rows.every((r) => !r.pond)) && cast.every((s) => s.tops.every((t) => t.pondsElsewhere === 0)), { frogs: frogs.length, elsewhere: cast[0].tops.map((t) => t.pondsElsewhere) });
  check('nothing else to stand on in it: no ribbon, no door, nothing small and nothing that crumbles', frogs.every((c) => c.strays.length === 0 && c.rows.every((r) => !r.frail)), frogs.map((c) => c.strays.length));
  check(`nobody in it but crows, none before the ${T.from}th row and none by its end`, frogs.every((c) => c.who.every((e) => e.kind === 'crow' && e.y > c.rows[T.from - 2].y && e.y < c.to - 500)) && frogs.some((c) => c.who.length > 0), frogs.map((c) => c.who.length));
  check('suns along the way from row to row, and nothing else to pick up', frogs.every((c) => c.suns >= (c.rows.length - 2) * T.per && c.picks.join() === 'sun'), frogs.map((c) => `${c.suns}/${c.rows.length}`));
}
await first.close();

// --- the round, stepped by hand ---
let words;
{
  // (under her fourth balcony, having reached her three times: the table casts the frog's here; the weather as
  // it comes)
  const page = await open('at=1770&reached=3');
  await start(page);
  await page.evaluate(() => { window.M.SPELLS.frog.weather = { rain: 1 }; });      // (the roll set: rain this time)
  words = await page.evaluate(() => ({ ...window.M.FROG_LINES, toast: window.M.SPELLS.frog.toast, hello: window.M.SPELLS.frog.hello }));
  await page.evaluate(() => { window.climb(); window.step(30); });
  const before = await state(page);
  check('under her fourth balcony the prince climbs, and the frog\'s spell is due there', before.who === 'prince' && before.climber === 'prince' && before.due === 'frog' && before.top.i === 3 && !before.top.extra && before.spell === null, { who: before.who, due: before.due, top: before.top });
  const landed = await page.evaluate(() => window.toBalcony());
  const s0 = await state(page);
  check('the landing begins the scene in which it is cast: her trick is the frog, her word the spell\'s', landed && s0.scene && s0.scene.spell === 'frog' && !s0.scene.rescue && s0.scene.trick === 'frog' && words.word.includes(s0.scene.word) && s0.tops === 4 && s0.gift && s0.gift.life === 1,
    { scene: s0.scene, gift: s0.gift });
  // the scene to its end, written down: what he is, and what is said
  const seen = await page.evaluate(() => {
    const g = window.game, s = g.scene, forms = [], said = new Set(), sat = [];
    let n = 0, zap = -1, stood = -1;
    while (g.scene && n++ < 1800) {
      window.step(1);
      if (!g.scene) break;
      const f = s.prince.form;
      if (f === 'frog' && zap < 0) zap = s.t;
      if (zap >= 0) forms.push(f);
      if (s.t >= s.cut && stood < 0) { stood = s.t; sat.push({ form: f, u: Math.round(s.prince.u) }); }
      if (n % 4 === 0) for (const t of window.texts()) said.add(t);
    }
    return { n, zap: +zap.toFixed(2), stood: +stood.toFixed(2), frog: forms.every((f) => f === 'frog'), frames: forms.length, said: [...said], sat, out: !g.scene };
  });
  check('the witch makes him a frog on the balcony, and Rapunzel calls that a kiss will mend it', seen.zap > 0 && words.call.some((l) => seen.said.includes(l)) && seen.said.includes(s0.scene.word), { zap: seen.zap, call: seen.said.filter((l) => words.call.includes(l)) });
  check('the tower grows, and when it stands nothing wears off: he is a frog from her trick to the scene\'s end, and says so', seen.out && seen.frog && seen.frames > 200 && seen.stood > seen.zap && words.still.some((l) => seen.said.includes(l)), { frames: seen.frames, stood: seen.stood, still: seen.said.filter((l) => words.still.includes(l)) });
  const a = await state(page), texts = await page.evaluate(() => window.texts());
  check('the round is on again, and the frog climbs: his figure, his tongue, three charges', a.mode === 'playing' && a.who === 'frog' && a.climber === 'frog' && a.tongue && !a.rocket && a.boost === 3 && a.spell && a.spell.kind === 'frog' && a.plan && a.top.extra === 'frog', { mode: a.mode, who: a.who, boost: a.boost, plan: a.plan, top: a.top });
  check('the lives and the hearts are the prince\'s; Rapunzel gave a life as at any balcony on the way', a.lives === before.lives + 1 && a.hearts === 3 && a.tops === 4, { lives: [before.lives, a.lives], hearts: a.hearts });
  const word = await page.evaluate(() => { const q = window.game.world.said; return q && q.text; });
  check('it is said where to, and he has a word; the HUD says "tongue" under the flames and how high her balcony is', (await page.evaluate(() => window.toasts)).includes(words.toast) && words.hello.includes(word) && texts.includes('tongue') && !texts.includes('boost') && texts.includes(`Rapunzel ${a.goal} m`) && a.goal > m(a.plan.from) + 170 && a.goal < m(a.plan.from) + 190,
    { word, goal: a.goal, from: m(a.plan.from), hud: texts.filter((t) => /tongue|boost|Rapunzel/.test(t)) });
  check('no bubble floats ahead of him, and it rains while he is a frog, where the roll says rain', a.spell.stations === null && a.weather === 'rain' && a.sky === 'rain', { stations: a.spell.stations, weather: a.weather, sky: a.sky });
  await page.evaluate(() => window.step(8));
  await shot(page, 'start');

  // by himself: he sits a beat on each landing, leaps lower than the pogo, and does not reach the next row
  const alone = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, row = w.level.spell.rows[0], y0 = w.level.spell.from;
    window.toStart(); w.spell.card.state = 'gone';
    let sit = 0, top = 0, lands = 0, was = pl.state;
    for (let n = 0; n < 240; n++) { window.frame(); if (pl.state === 'bouncing') sit++; if (pl.state === 'bouncing' && was !== 'bouncing') lands++; was = pl.state; top = Math.max(top, pl.y - y0); }
    return { sit: +(sit / 60 / Math.max(1, lands)).toFixed(2), lands, top: Math.round(top), row: Math.round(row.y - y0), on: pl.landedOn ? Math.round(pl.landedOn.y - y0) : null, y: Math.round(pl.y - y0) };
  });
  check('by himself he sits a beat on each landing (0.24 s) and leaps about 436 px: lower than the next row, which he does not reach', alone.lands >= 2 && alone.sit > 0.2 && alone.sit < 0.3 && alone.top > 400 && alone.top < 450 && alone.top < alone.row - 90 && alone.y < alone.row, alone);

  // the card
  const carded = await page.evaluate(() => {
    const w = window.game.world, C = w.spell.card;
    C.state = 'wait'; C.t = 0; C.burn = 0;
    const n = window.till("w.spell.card.state === 'show'", 300);
    window.step(20);
    return { n, tip: w.tip, hint: w.hint, texts: window.texts() };
  });
  check('a moment into the sub-stage a card says what the boost is now: TONGUE, with the boost\'s picture', carded.n > 60 && carded.tip && carded.tip.kind === 'tongue' && carded.tip.state === 'show' && carded.hint === 'boost' && carded.texts.includes('TONGUE'), { n: carded.n, tip: carded.tip, hint: carded.hint });
  await shot(page, 'card');

  // a press at the air: under nothing in reach
  const miss = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, rows = w.level.spell.rows, perch = rows.findIndex((r) => !r.floor && r.side !== 0);
    // (on a floor under a perch, at the side away from it: too far to a side for the tongue)
    const k = perch - 1, y0 = k >= 0 ? rows[k].y : w.level.spell.from, far = -rows[perch].side * 300;
    if (k >= 0) window.onRow(k, far); else window.toStart(far);
    window.till("pl.state === 'jumping' && pl.vy < 300", 200);
    const at = w.tongueTarget(pl), b0 = pl.boost, x = pl.x;
    window.frame(true); const t0 = pl.tongue && pl.tongue.state, shown = pl.tongueOut, pose = pl.pose();
    window.frame(); window.frame();
    const tip = pl.tongueTip.slice(), mouth = pl.mouth.slice();
    const n = window.till('!pl.tongue', 60);
    return { perch, side: rows[perch].side, x: Math.round(x), target: !!at, t0, shown, pose, up: Math.round(tip[1] - mouth[1]), b0, boost: pl.boost, n, texts: window.toasts.slice(-3) };
  });
  check('too far to a side of the row above, his tongue reaches nothing: a press flicks it at the air and it is back, at no cost', !miss.target && miss.t0 === 'miss' && miss.shown && miss.up > 20 && miss.boost === miss.b0 && miss.n > 5 && miss.n < 30, miss);

  // under a row: the tongue
  const lick = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, rows = w.level.spell.rows, T = window.M.TONGUE;
    const perch = rows.findIndex((r) => !r.floor && r.side !== 0), k = perch - 1, y0 = k >= 0 ? rows[k].y : w.level.spell.from, near = rows[perch].side * 200;
    if (k >= 0) window.onRow(k, near); else window.toStart(near);
    w.spell.card.state = 'show'; w.spell.card.t = 0; w.spell.card.burn = 0;
    window.till("pl.state === 'bouncing'", 60);
    window.frame(true); const sitting = pl.tongue === null && pl.boost;      // (a press while he sits is kept for the leap or lost: either way no tongue from the crouch)
    window.till("pl.state === 'jumping' && pl.vy < 250 && w.tongueTarget(pl)", 200);
    const at = w.tongueTarget(pl), b0 = pl.boost, suns0 = w.suns, from = { x: Math.round(pl.x), y: Math.round(pl.y) };
    const ring = { on: Math.round(at.on.y), x: Math.round(at.x), d: Math.round(at.d) };
    // (a sun of the round's own, set on the tongue's way, well over his head: he would not have had it by himself)
    const sun = w.pickups.filter((q) => q.kind === 'sun' && q.alive).sort((p, q) => Math.abs(p.y - pl.y) - Math.abs(q.y - pl.y))[0];
    if (sun) { for (const q of w.pickups) if (q !== sun && q.kind === 'sun' && q.y > pl.y - 200 && q.y < at.on.y + 100) q.alive = false; sun.x = at.x; sun.y = sun.baseY = at.on.y - 60; }
    w.pickups = w.pickups.filter((q) => q.alive);
    const suns1 = w.suns;
    window.frame(true);
    const out = pl.tongue && { state: pl.tongue.state, on: Math.round(pl.tongue.on.y) }, cost = b0 - pl.boost;
    window.frame(); const flying = { shown: pl.tongueOut, pose: pl.pose(), tip: Math.round(pl.tongueTip[1] - pl.mouth[1]) };
    const stuck = window.till("pl.tongue && pl.tongue.state === 'pull'", 30);
    window.frame(); window.frame();
    const pulling = { y: Math.round(pl.y), vy: Math.round(pl.vy), shield: +pl.shield.toFixed(2), st: pl.state, shown: pl.tongueOut, tip: w.tip && w.tip.state };
    const let_go = window.till('!pl.tongue', 60);
    const up = { x: Math.round(pl.x), y: Math.round(pl.y), over: Math.round(pl.y - at.on.y), st: pl.state, boost: pl.boost };
    const down = window.till("pl.state === 'bouncing'", 30);
    const landed = { on: pl.landedOn ? Math.round(pl.landedOn.y) : null, boost: pl.boost, suns: w.suns - suns1, sun: !!sun && !w.pickups.includes(sun) };
    window.step(4);
    return { row: Math.round(rows[perch].y), sitting, from, ring, out, cost, flying, stuck, pulling, let_go, up, down, landed, cheer: window.texts().includes("That's it!"), T: { over: T.over } };
  });
  check('a press while he sits on a landing flicks no tongue', lick.sitting === 3, lick.sitting);
  check('in the air under a row, with a charge, a ring marks where his tongue would stick: on the row above, within its reach and no further to a side than it goes', lick.ring.on === lick.row && lick.ring.d <= 380 && Math.abs(lick.ring.x - lick.from.x) <= 170, { from: lick.from, ring: lick.ring });
  check('a press flicks the tongue at it: it costs a charge, and it flies out of his open mouth', lick.out && lick.out.state === 'out' && lick.out.on === lick.row && lick.cost === 1 && lick.flying.shown && lick.flying.pose === 'boosting' && lick.flying.tip > 0, { out: lick.out, cost: lick.cost, flying: lick.flying });
  check('it sticks and pulls him up through the air, a shield about him; the card says "That\'s it!"', lick.stuck >= 0 && lick.stuck < 12 && lick.pulling.y > lick.from.y && lick.pulling.shield > 0 && lick.pulling.st === 'jumping' && lick.pulling.tip === 'cheer' && lick.cheer, { stuck: lick.stuck, pulling: lick.pulling });
  check('it sets him down just over the row, and he lands on it: the landing gives the charge back', lick.let_go > 0 && lick.up.over === lick.T.over && lick.up.boost === 2 && lick.down >= 0 && lick.landed.on === lick.row && lick.landed.boost === 3, { up: lick.up, landed: lick.landed });
  check('on the way it has taken the sun it touched, well over his head', lick.landed.suns === 1 && lick.landed.sun, lick.landed);
  await shot(page, 'landed');

  // the moments for the eye, on the next row: the ring, the tongue out, the pull
  await page.evaluate(() => { const w = window.game.world, pl = w.player; pl.invuln = 9; const up = w.level.spell.rows.find((r) => r.y > pl.y + 200); window.aimX = up.floor ? pl.x : up.x; window.till("pl.state === 'jumping'", 60); });
  await page.evaluate(() => { const g = window.game, pl = g.world.player; let n = 0; while (!(pl.vy < 250 && g.world.tongueTarget(pl)) && n++ < 240) window.frame(false, Math.abs(window.aimX - pl.x) > 14 ? Math.sign(window.aimX - pl.x) : 0); });
  await shot(page, 'ring');
  await page.evaluate(() => { window.frame(true); window.frame(); window.frame(); });
  await shot(page, 'tongue');
  await page.evaluate(() => { window.till("pl.tongue && pl.tongue.state === 'pull'", 30); window.frame(); window.frame(); window.frame(); });
  await shot(page, 'pull');
  await page.evaluate(() => { window.till('!pl.tongue', 60); window.till("pl.state === 'bouncing'", 30); });

  // a crow in the way of the pull
  const crow = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, rows = w.level.spell.rows;
    const k = rows.findIndex((r, i) => i > 4 && r.floor && rows[i + 1]);      // (a floor well up, a row above it)
    window.onRow(k, rows[k + 1].x);
    pl.invuln = 0; pl.hearts = 3; w.enemies.length = 0;
    window.till("pl.state === 'jumping' && w.tongueTarget(pl)", 200);      // (the first moment it is in reach: his head is well under the crow still)
    const at = w.tongueTarget(pl);
    const e = new window.M.Crow(at.x, at.on.y - 50, 1, 0);      // (a crow that keeps still just under the row, where the pull takes him through)
    w.enemies = [e];
    const hearts = pl.hearts;
    window.frame(true);
    window.till('!pl.tongue', 80);
    window.till("pl.state === 'bouncing'", 30);
    return { hearts: [hearts, pl.hearts], dead: !!e.dead || e.alive === false, on: pl.landedOn ? Math.round(pl.landedOn.y) : null, row: Math.round(at.on.y) };
  });
  check('a crow in the way of the pull is knocked out of it, and costs no heart', crow.hearts[1] === crow.hearts[0] && crow.dead && crow.on === crow.row, crow);

  // a fall
  const livesWas = (await state(page)).lives;
  const fell = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    pl.invuln = 0; w.enemies.length = 0;
    window.put(pl.x, w.cam.y - 260, -900);
    let n = 0; while (!w.held && !w.over && n++ < 400) window.step(1);
    window.step(30);
    return { held: w.held, over: w.over, lives: w.lives, who: pl.fig.art, spell: w.spell && w.spell.kind, hearts: pl.hearts, boost: pl.boost };
  });
  check('a fall costs a life, and the good fairy brings back the frog, all hearts and the tongue\'s charges full', fell.held && !fell.over && fell.lives === livesWas - 1 && fell.who === 'frog' && fell.spell === 'frog' && fell.hearts === 3 && fell.boost === 3, fell);
  await shot(page, 'fairy');
  const on = await page.evaluate(() => { const w = window.game.world; let n = 0; while (!w.fairyWaits && n++ < 900) window.step(1); window.step(20); const texts = window.texts(); w.input.boostQueued = 1; window.step(30); return { held: w.held, who: w.player.fig.art, alive: w.player.alive, texts: texts.filter((t) => /go on/i.test(t)) }; });      // (once her bubble waits)
  check('his press takes him on, a frog still', !on.held && on.who === 'frog' && on.alive, on);

  // the end: her balcony, and the kiss
  await page.evaluate(() => { window.toEnd(); window.step(20); });
  const end = await state(page), endTexts = await page.evaluate(() => window.toasts.slice());
  check('at the sub-stage\'s end her balcony stands, and "To Rapunzel!" is said', end.top.end && end.top.extra === 'frog' && end.who === 'frog' && endTexts.includes('To Rapunzel!'), { top: end.top, said: endTexts.filter((t) => /Rapunzel/.test(t)) });
  await shot(page, 'end');
  const sunsWas = end.suns, livesEnd = end.lives;
  await page.evaluate(() => { window.game.world.player.hearts = 1; });      // (he comes up with one heart left)
  const landed2 = await page.evaluate(() => window.toBalcony());
  const r0 = await state(page);
  check('his landing on her balcony begins the rescue: a frog comes up, and the witch\'s trick will be another one', landed2 && r0.scene && r0.scene.rescue === 'frog' && !r0.scene.spell && r0.scene.P.form === 'frog' && r0.scene.trick !== 'frog', r0.scene);
  check('Rapunzel is reached: all his hearts again (he had one left), suns, and no life at this one', r0.tops === 5 && r0.way === 1 && r0.gift && r0.gift.life === 0 && r0.gift.hearts === true && r0.gift.suns > 0 && r0.suns === sunsWas + r0.gift.suns && r0.lives === livesEnd && r0.hearts === 3, { tops: r0.tops, way: r0.way, gift: r0.gift, lives: [livesEnd, r0.lives], hearts: r0.hearts });
  // moment by moment
  const kiss = await page.evaluate(() => {
    const g = window.game, s = g.scene, F = window.M.FROG, said = new Set(), at = {};
    const P = () => ({ form: s.prince.form, x: Math.round(s.prince.x), u: Math.round(s.prince.u), kiss: !!s.prince.kiss, leap: !!s.prince.leap, R: s.rap.pose, kissing: s.kissing, hearts: s.hearts.length, t: +s.t.toFixed(2) });
    const note = () => { for (const t of window.texts()) said.add(t); };
    const to = (t) => { while (g.scene && s.t < t) { window.step(1); if (Math.round(s.t * 60) % 5 === 0) note(); } };
    const sat = s.landT + F.sit, k0 = sat + F.up, done = k0 + F.kiss, down = done + F.drop;
    to(s.landT + 0.4); at.rail = P(); note();
    to(sat + F.up * 0.5); at.leap = P();
    to(k0 + F.kiss * 0.6); at.kiss = P(); note(); g.draw();
    return { at, sat: +sat.toFixed(2), k0: +k0.toFixed(2), done: +done.toFixed(2), down: +down.toFixed(2), said: [...said] };
  });
  await shot(page, 'kiss');
  check('he lands on the balcony\'s rail, a frog, and sits there; Rapunzel sees who it is', kiss.at.rail.form === 'frog' && kiss.at.rail.u > 40 && !kiss.at.rail.leap && words.oh.some((l) => kiss.said.includes(l)), { rail: kiss.at.rail, oh: kiss.said.filter((l) => words.oh.includes(l)) });
  check('he leaps off it toward her', kiss.at.leap.form === 'frog' && kiss.at.leap.leap && kiss.at.leap.x > kiss.at.rail.x, kiss.at.leap);
  check('she kisses him: he is in her arms, her kiss\'s pose and his, a heart over them', kiss.at.kiss.form === 'frog' && kiss.at.kiss.kiss && kiss.at.kiss.kissing && kiss.at.kiss.R === 'kiss' && kiss.at.kiss.hearts >= 1 && kiss.at.kiss.x > kiss.at.rail.x + 60, kiss.at.kiss);
  const after = await page.evaluate(() => {
    const g = window.game, s = g.scene, F = window.M.FROG, said = new Set();
    const done = s.landT + F.sit + F.up + F.kiss, down = done + F.drop;
    const to = (t) => { while (g.scene && s.t < t) { window.step(1); if (Math.round(s.t * 60) % 5 === 0) for (const x of window.texts()) said.add(x); } };
    to(done + 0.05); const turned = { form: s.prince.form, flash: !!s.flash, kissing: s.kissing, R: s.rap.pose };
    to(down + 0.3); const prince = { form: s.prince.form, x: Math.round(s.prince.x), u: Math.round(s.prince.u), R: s.rap.pose };
    g.draw();
    return { turned, prince, texts: [...said] };
  });
  await shot(page, 'prince');
  check('a flash and a puff, and it is the prince who comes down beside her', after.turned.form === 'prince' && !after.turned.kissing && after.prince.form === 'prince' && after.prince.u < 130 && after.prince.x < 0, { turned: after.turned, prince: after.prince });
  const rest = await page.evaluate(() => { const g = window.game, s = g.scene, said = new Set(), forms = new Set(); let n = 0; while (g.scene && n++ < 1800) { window.step(1); if (g.scene) forms.add(s.prince.form); if (n % 4 === 0) for (const x of window.texts()) said.add(x); } return { out: !g.scene, said: [...said], forms: [...forms] }; });
  check('Rapunzel has a word for her prince, and so has the witch, who gets him off the balcony with another trick', words.hero.some((l) => rest.said.includes(l) || after.texts.includes(l)) && words.halt.some((l) => rest.said.includes(l)) && !rest.forms.includes('frog'),
    { hero: [...rest.said, ...after.texts].filter((l) => words.hero.includes(l)), halt: rest.said.filter((l) => words.halt.includes(l)), forms: rest.forms });
  await page.evaluate(() => window.step(20));
  const z = await state(page), zTexts = await page.evaluate(() => window.texts());
  check('the round is on again and the prince climbs, all his hearts and no life more: nothing of the spell is left, and the HUD says "boost" again', rest.out && z.mode === 'playing' && z.who === 'prince' && z.climber === 'prince' && !z.tongue && z.spell === null && z.plan === null && z.tip === null && z.hearts === 3 && z.lives === livesEnd && zTexts.includes('boost') && !zTexts.includes('tongue'),
    { mode: z.mode, who: z.who, spell: z.spell, plan: z.plan, hearts: z.hearts, lives: [livesEnd, z.lives] });
  check('her next balcony is the one that was due, her fifth on the way at about 2600 m; no spell is due there', z.top.i === 4 && !z.top.extra && z.due == null && z.goal > 2570 && z.goal < 2630 && zTexts.includes(`Rapunzel ${z.goal} m`), { top: z.top, due: z.due, goal: z.goal });
  check('the counts: reached five times in this climb, one of them her balcony on the way since the start', z.tops === 5 && z.way === 1, { tops: z.tops, way: z.way });
  await shot(page, 'after');
  await page.close();
}

// --- a tap that skips, the first balcony forced, the player's weather ---
{
  const page = await open('at=60&weather=clear&spell=frog');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  check('?spell=frog: the spell is due at her first balcony too', due.due === 'frog' && due.top.i === 0, { due: due.due, top: due.top });
  await page.evaluate(() => window.toBalcony());
  const t0 = await page.evaluate(() => { window.step(70); return +window.game.scene.t.toFixed(2); });
  const out = await page.evaluate(() => { window.game.scene.skip(); let n = 0; while (window.game.scene && n++ < 200) window.step(1); return { out: !window.game.scene, n }; });
  await page.evaluate(() => window.step(10));
  const a = await state(page);
  check('a tap skips the scene in which it is cast, and the frog climbs all the same', out.out && out.n < 100 && a.who === 'frog' && a.spell && a.spell.kind === 'frog' && a.boost === 3, { t0, out, who: a.who });
  check('a weather the player chose is kept: no rain of the spell\'s', a.weather === 'clear', a.weather);
  await page.evaluate(() => { window.toEnd(); window.step(20); window.toBalcony(); window.step(60); });
  const r = await state(page);
  const out2 = await page.evaluate(() => { window.game.scene.skip(); let n = 0; while (window.game.scene && n++ < 200) window.step(1); return { out: !window.game.scene, n }; });
  await page.evaluate(() => window.step(10));
  const z = await state(page);
  check('a tap skips the rescue, and the prince climbs all the same', r.scene && r.scene.rescue === 'frog' && out2.out && out2.n < 100 && z.who === 'prince' && !z.tongue && z.spell === null && z.plan === null && z.top.i === 1, { out2, who: z.who, top: z.top });
  await page.close();
}

// --- the sub-stage's weather ---
{
  const page = await open('at=60&spell=frog');
  await start(page);
  // the roll, as the world makes it, on 600 seeds: the first of a climb, and six in a row
  const roll = await page.evaluate(() => {
    const w = window.game.world, S = window.M.SPELLS, n = { rain: 0, golden: 0, own: 0 }, was = [w.weatherSeed, w.tops, w.spellSky];
    let twice = 0, kinds = new Set();
    for (let seed = 1; seed <= 600; seed++) {
      w.weatherSeed = seed * 7919; w.spellSky = null;
      let last = null;
      for (let k = 1; k <= 6; k++) { w.tops = k; const got = w.spellWeather(S.frog); if (k === 1) n[got]++; if (got === last) twice++; last = got; kinds.add(got); }
    }
    w.spellSky = 'rain';
    const son = w.spellWeather(S.son), kept = w.spellSky;
    [w.weatherSeed, w.tops, w.spellSky] = was;
    return { n, twice, kinds: [...kinds].sort(), table: S.frog.weather, son, kept };
  });
  const share = (k) => roll.n[k] / 600, T = roll.table;
  check('the weather of his sub-stage is rolled as the spell is cast: rain, the golden hour or the tower\'s own, in about the table\'s shares', roll.kinds.join() === 'golden,own,rain' && Math.abs(share('rain') - T.rain) < 0.07 && Math.abs(share('golden') - T.golden) < 0.07 && share('own') > 0.15,
    { rain: +share('rain').toFixed(2), golden: +share('golden').toFixed(2), own: +share('own').toFixed(2), table: T });
  check('never the same twice running in a climb: it takes turns', roll.twice === 0, roll.twice);
  check('the son\'s chase has the tower\'s own weather, and does not count in the turns', roll.son === 'own' && roll.kept === 'rain', { son: roll.son, kept: roll.kept });
  // in a round: the golden hour this time
  await page.evaluate(() => { window.M.SPELLS.frog.weather = { golden: 1 }; window.climb(); window.step(30); window.toBalcony(); window.step(70); window.game.scene.skip(); let n = 0; while (window.game.scene && n++ < 200) window.step(1); window.step(10); });
  const a = await state(page);
  const kinds = await page.evaluate(() => {
    const w = window.game.world, sp = w.spell, out = {};
    out.golden = w.weatherKind();
    sp.weather = 'rain'; out.rain = w.weatherKind();
    sp.weather = 'own'; out.own = w.weatherKind();
    w.spell = null; out.tower = w.weatherKind(); w.spell = sp;
    sp.weather = 'golden';
    return out;
  });
  check('where the roll says the golden hour, it is the golden hour while he is a frog; rain where it says rain; and the tower\'s own where it says neither', a.who === 'frog' && a.sky === 'golden' && kinds.golden === 'golden' && kinds.rain === 'rain' && kinds.own === kinds.tower, { sky: a.sky, kinds });
  await page.evaluate(() => { window.toStart(); window.step(140); });
  await shot(page, 'golden');
  await page.close();
}

// --- the simulator ---
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/dev/sim.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__simReady, null, { timeout: 30000 });
  const sim = await page.evaluate((table) => {
    const run = (o) => { const r = window.runSims({ runs: 6, skill: 'good', policy: 'bold', cap: 2210, seedBase: 1, startM: 1770, lives: 3, tune: { spells: { at: table } }, ...o }); return { spells: r.spells, frog: r.spellsFrog, son: r.spellsSon, done: r.spellsDone, ended: r.endedInSpell, at: r.topAt, clock: r.causes && r.causes.clock || 0, text: (window.formatReport(r).split('\n').find((l) => /^the witch's spells/.test(l)) || '').slice(0, 110) }; };
    return { played: run({}), kid: run({ skill: 'kid', policy: 'cautious' }) };
  }, TABLE);
  check('the simulator\'s bots are made a frog at 1790 m (by the table) and climb the sub-stage with the tongue: to its balcony at about 1970 m, and the report names the frog', sim.played.spells >= 5 && sim.played.frog === sim.played.spells && sim.played.son === 0 && sim.played.done >= sim.played.spells - 1 && sim.played.ended <= 1 && /the frog \d+, the son 0/.test(sim.played.text) && sim.played.at.some((h) => h >= 1955 && h <= 1985), sim.played);
  check('a cautious kid\'s bot gets up it too, and no run stands still', sim.kid.spells === 0 || (sim.kid.done >= sim.kid.spells - 1 && sim.kid.clock === 0), sim.kid);
  await page.close();
}

check('no errors on the way', errors.length === 0, errors.slice(0, 5));
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
