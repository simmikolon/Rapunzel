// The passages laid by hand in the endless tower (web/src/figures.js; level.js figureDue, layFigure; world.js
// figureTouch, figureLanding; flow.js `figures`). On the simulator's page: every figure as its recipe says it (its way
// counted without a gap, from one thing to land on to the next never more than STEP); in climbs of 40 seeds built far
// up: one to a stretch at the most, each first where the table brings it, none before, none in the levels without,
// nobody of the budget's in one, nothing else laid across it, over before the stretch's rest, none above the trees and
// none with `figures` off; and a bot takes each of them in one go. In the game: the toadstool throws him across to the
// other tree, its picture and the prize's words are there, with nothing in the console. OUT/figures_<key>.png
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const listen = (page) => { page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); };

const sim = await browser.newPage(); listen(sim);
await sim.goto(`${GAME}/dev/sim.html?rapunzel=0`);
const recipes = await sim.evaluate(async () => {
  const { FIGURES, FIGURE_STEP } = await import('/src/figures.js'), out = {};
  const LANDS = new Set(['branch', 'floor', 'ribbon', 'bow', 'toad', 'willow', 'lantern']);
  for (const [key, D] of Object.entries(FIGURES)) for (const t of [0, 1]) {
    const L = D.lay(1, t), M = D.lay(-1, t), ways = [...new Set(L.map((q) => (q.liana ? q.liana.way : q.way)).filter((v) => v != null))].sort((a, b) => a - b), ys = [...new Set(L.filter((q) => LANDS.has(q.k)).map((q) => q.y))].sort((a, b) => a - b);
    const gap = Math.max(...ys.slice(1).map((y, i) => y - ys[i]));
    out[key + t] = { ways: ways.length, whole: ways.every((w, i) => w === i), gap, fits: gap <= FIGURE_STEP, foot: ys[0], top: ys[ys.length - 1], len: D.len, mirrored: M.length === L.length && M.every((q, i) => q.y === L[i].y && (q.x == null || Math.abs(q.x + L[i].x) < 1)) };
  }
  return out;
});
for (const [key, r] of Object.entries(recipes)) check(`recipe ${key}`, r.ways >= 2 && r.whole && r.fits && r.foot === 0 && r.top === r.len && r.mirrored, r);

const laid = await sim.evaluate(async () => {
  const { runOne } = await import('/dev/sim.js'), { World } = await import('/src/world.js'), { FLOW } = await import('/src/flow.js'), J = await import('/src/journey.js'), A = await import('/src/altitude.js'), { buildAllArt } = await import('/src/art/index.js');
  const art = buildAllArt();
  const build = (seed, to) => {
    const w = new World({ art, input: { axis: 0 }, best: 0 }); w.endlessLives = 1; w.level.gates = false; w.reset(seed, 'outside');
    // (nobody plays here: a braid that is to be cut and a flock are over once he is past them)
    for (let y = 1000; y < to; y += 800) { w.cam.y = y; w.player.maxY = y; const L = w.level; if (L.cutPlan && y > L.cutPlan.until) L.cutDone(); if (L.flockPlan && y > L.flockPlan.to) L.flockDone(); L.generateUpTo(y + 2400); }
    return w;
  };
  const N = 40, heaps = {}, all = [], bad = { two: 0, late: 0, strangers: 0, over: 0, sky: 0, again: 0 }, first = {}, seen = {}, strangers = [];
  for (let s = 1; s <= N; s++) {
    const w = build(s, 420000), L = w.level, by = {};
    const ys = w.enemies.filter((e) => !['witch', 'gargoyle', 'grabber'].includes(e.kind)).map((e) => e.y).sort((a, b) => a - b); let most = 0; ys.forEach((y, i) => { let n = 0; for (let j = i; j < ys.length && ys[j] < y + 1000; j++) n++; if (w.level.figureAt(y) || w.level.figureAt(y + 1000)) most = Math.max(most, n); }); heaps[most] = (heaps[most] || 0) + 1; let before = null; const met = new Set();
    for (const f of L.figs) {
      const S = L.stretchAt(f.from), k = Math.floor(J.outAt(f.from) / 9000);
      if (by[S.id]) bad.two++; by[S.id] = f;
      if (f.to - S.from > FLOW.figures.to) bad.late++;
      // (a gargoyle of the rows above it sits on the tower's slower layer: it can come down as far as the last floor)
      const who = w.enemies.filter((e) => !e.fig && e.kind !== 'witch' && e.y > f.from - 10 && e.y < f.to + (e.kind === 'gargoyle' ? -700 : 40)).map((e) => `${s}: ${e.kind}@${Math.round(e.y - f.from)} in ${f.key} at ${Math.round(f.from / 100)}`); if (who.length) { bad.strangers++; strangers.push(...who); }
      if (w.platforms.some((p) => !p.fig && p.y > f.from + 5 && p.y < f.to + 200)) bad.over++;
      if (A.cloudAmount(f.to) > 0) bad.sky++;
      if (before === f.key) bad.again++; before = f.key;
      if (!met.has(f.key)) { met.add(f.key); (first[f.key] || (first[f.key] = [])).push(k); }
      seen[f.key] = (seen[f.key] || 0) + 1; all.push(k);
    }
  }
  const rate = [...new Set(all)].sort((a, b) => a - b).map((k) => `${k}:${(all.filter((v) => v === k).length / N).toFixed(2)}`).join(' ');
  FLOW.figures = null; const none = build(3, 60000).level.figs.length;
  return { figures: all.length, lowest: Math.min(...all), first: Object.fromEntries(Object.entries(first).map(([k, v]) => [k, [Math.min(...v), Math.max(...v), v.length]])), seen, rate, bad, strangers, heaps, none, N };
});
check('one to a stretch, over before its rest, nobody else in it, nothing laid across it, none in the sky, none twice running', Object.entries(laid.bad).every(([k, v]) => v <= (k === 'again' ? 2 : 0)), { ...laid.bad, who: laid.strangers.slice(0, 14) });      // (twice running only where nothing else fits)
// (by their heights; flow.js `heap`, 5, counts rows: without figures the tower has six in ten metres in 25 of 40 climbs, seven in one)
check('no heap in or about one: never more than six in ten metres, and six in few climbs', Math.max(...Object.keys(laid.heaps)) <= 6 && (laid.heaps[6] || 0) <= 4, { climbsByTheMost: laid.heaps });
check('none in the first two stretches', laid.lowest === 2, { lowest: laid.lowest });
const ORDER = ['strides', 'springs', 'toads', 'crows', 'slalom', 'lianas', 'willows', 'lanterns', 'whirl'], low = ORDER.map((k) => laid.first[k] && laid.first[k][0]);
check('each comes in with its own stretch, one after another, in (nearly) every climb', low.every((v, i) => v != null && (!i || v > low[i - 1])) && ORDER.every((k) => laid.first[k][2] >= laid.N * 0.7), laid.first);
check('most stretches have one', laid.figures / laid.N > 14, { figures: +(laid.figures / laid.N).toFixed(1), stretches: laid.rate, seen: laid.seen });
check('none with the rule off', laid.none === 0, { none: laid.none });

// a bot, each figure alone, right over the start (up to 612 m: the longest is 32 m, and its last throw ends 8 m over that)
const sim2 = await browser.newPage(); listen(sim2);
await sim2.goto(`${GAME}/dev/sim.html?rapunzel=0`);
const taken = await sim2.evaluate(async () => {
  const { runOne } = await import('/dev/sim.js'), { World } = await import('/src/world.js'), { FIGURES } = await import('/src/figures.js'), { FLOW } = await import('/src/flow.js'), out = {}, reset = World.prototype.reset;
  for (const key of Object.keys(FIGURES)) {
    World.prototype.reset = function (...a) { const v = reset.apply(this, a), L = this.level, k = L.skipTops.bind(L); L.skipTops = (y) => { L.figs = []; L.forceFigure = key; k(y); }; return v; };
    const o = out[key] = { over: 0, clean: 0, lost: 0, suns: 0 };
    for (let i = 0; i < 24; i++) { let f = null, was = 0, done = false;
      runOne({ seed: 100 + i, skill: 'good', policy: 'bold', cap: 612, maxTime: 30, startM: 560, lives: 3, watch: (w) => { if (!f && w.level.figs.length) { f = w.level.figs[0]; const d = w.onPlayerDie; w.onPlayerDie = (p, c) => { if (!f.over && p.maxY > f.from + 330) o.lost++; d(p, c); }; const t = w.onFigure; w.onFigure = (g) => { if (g === f && f.clean) o.suns = w.suns - was; t(g); }; } if (f && !f.over) was = w.suns; else if (f && !done) { done = true; o.over++; if (f.clean) o.clean++; } } });
    }
  }
  World.prototype.reset = reset; return { out, prize: FLOW.figures.prize };
});
for (const [key, o] of Object.entries(taken.out)) check(`a bot gets through ${key}, and in one go`, o.over >= 16 && o.clean >= (key === 'slalom' || key === 'crows' ? 6 : 14) && o.lost <= 3 && o.suns >= taken.prize, o);

// in the game: a landing on the toadstool, and what each looks like
for (const key of ORDER) {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) }); listen(page);
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&splash=0&rapunzel=0&weather=clear&at=560&figure=${key}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(300); await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  const r = await page.evaluate((key) => {
    window.game.update = () => {};
    const w = window.game.world, pl = w.player, f = w.level.figs[0], said = []; if (!f) return null;
    const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); }; w.toasts.length = 0;
    w.level.generateUpTo(f.to + 1500);
    const out = { key: f.key, foot: Math.round(f.from - 56000) };
    if (key === 'toads') {
      const T = w.platforms.filter((p) => p.def.toad).sort((a, b) => a.y - b.y)[0];
      w.cam.y = T.y - 500; w.cam.target = w.cam.maxY = w.cam.y; pl.x = T.x; pl.y = T.y + 60; pl.prevY = pl.y; pl.vx = 0; pl.vy = -300; pl.endSwing(); pl.setState('falling');
      let top = 0, far = 0, on = null; const land = w.onPlayerLand.bind(w); w.onPlayerLand = (p, q) => { if (q !== T) on = on || q; land(p, q); };
      for (let i = 0; i < 260 && !on; i++) { w.update(1 / 120); top = Math.max(top, pl.y - T.y); far = Math.max(far, (T.x - pl.x) * Math.sign(T.x)); }
      Object.assign(out, { top: Math.round(top), far: Math.round(far), on: on && on.kind });
      f.over = false; f.broken = false; for (let i = 0; i < f.ways; i++) f.done.add(i);
      const before = w.suns; w.figureLanding({ y: f.to, def: {} }); out.prize = w.suns - before; out.said = said.slice(-1)[0];
    }
    w.cam.y = f.from + 250; w.cam.target = w.cam.maxY = w.cam.y; if (key !== 'toads') w.toasts.length = 0;
    pl.x = 0; pl.y = f.from + 700; for (const p of w.platforms) p.update(1 / 60, w.time, (y) => w.bg.braidX(y, w.time), w.cam); for (const e of w.enemies) if (e.fig) e.update(1 / 60, w);
    return out;
  }, key);
  await page.waitForTimeout(250); await page.screenshot({ path: `${OUT}/figures_${key}.png` });
  check(`${key} in the game`, r && r.key === key && r.foot > 0, r);
  if (key === 'toads') check('a toadstool throws him ten metres up and, left alone, onto the next one at the other tree; the prize', r.top > 950 && r.top < 1060 && r.far > 380 && /^toad/.test(r.on) && r.prize === 5 && /Toadstool hop/.test(r.said || ''), r);
  await page.close();
}
check('nothing in the console', errors.length === 0, errors.slice(0, 4));
await browser.close();
process.exit(failed ? 1 : 0);
