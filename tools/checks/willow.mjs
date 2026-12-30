// The willow rods of the endless tower's forest (web/src/willow.js; level.js bendWillow; world.js onWillow; player.js
// updateBend, pushVy, fling; platforms.js `willow`; flow.js `willow`). On the simulator's page: where they stand in
// climbs of 20 seeds built far up; and by hand, a prince dropped onto one at places from the trunk to its tip: how deep
// he goes down with it and how high it throws him, where he comes down if left alone, how he leans, what his momentum
// adds, that nobody touches him meanwhile, a boost out of the middle of it. In the game: he is on it, thrown, and comes
// down on the next, with nothing in the console. OUT/willow_<n>.png
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const listen = (page) => { page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); };

const sim = await browser.newPage(), sim2 = await browser.newPage(); listen(sim); listen(sim2);
await Promise.all([sim, sim2].map((p) => p.goto(`${GAME}/dev/sim.html?rapunzel=0`)));
const [laid, H] = await Promise.all([sim.evaluate(async () => {
  const { World } = await import('/src/world.js'), { FLOW } = await import('/src/flow.js'), J = await import('/src/journey.js'), A = await import('/src/altitude.js'), { buildAllArt } = await import('/src/art/index.js');
  const art = buildAllArt(), N = 20, bad = { early: 0, sky: 0, close: 0, figure: 0, box: 0, weak: 0, taken: 0 }, firsts = [], where = [];
  const build = (seed, to) => {
    const w = new World({ art, input: { axis: 0 }, best: 0 }), all = new Set(); w.endlessLives = 1; w.level.gates = false; w.reset(seed, 'outside');
    for (let y = 1000; y < to; y += 800) { w.cam.y = y; w.player.maxY = y; const L = w.level; if (L.cutPlan && y > L.cutPlan.until) L.cutDone(); if (L.flockPlan && y > L.flockPlan.to) L.flockDone(); L.generateUpTo(y + 2400); w.platforms.forEach((p) => p.def.willow && all.add(p)); }
    return { w, all: [...all].filter((p) => !p.fig).sort((a, b) => a.y - b.y) };
  };
  let n = 0;
  for (let s = 1; s <= N; s++) {
    const { w, all } = build(s, 400000); n += all.length; firsts.push(Math.round(J.outAt(all[0].y) / 100));
    all.forEach((p, i) => {
      if (!J.since('willow', p.y)) bad.early++;
      if (A.cloudAmount(p.y) > 0) bad.sky++;
      if (i && p.y - all[i - 1].y < FLOW.willow.every[0] * (FLOW.thin ? FLOW.thin.willow : 1) - 100) bad.close++;
      if (w.level.figs.some((f) => p.y > f.from && p.y < f.to)) bad.figure++;
      if (p.len !== 'normal' || p.w < 150 || p.w > 205 || Math.abs(Math.abs(p.def.root) - 284) > 0) bad.box++;
      if (p.dry || p.nest != null) bad.weak++;
      if (w.enemies.some((e) => e.platform === p)) bad.taken++;
      where.push(Math.floor(p.y / 50000));
    });
  }
  const was = FLOW.willow; FLOW.willow = null; const none = build(3, 120000).all.length; FLOW.willow = was;
  return { n: n / N, first: [Math.min(...firsts), Math.max(...firsts)], bad, none, per: [...new Set(where)].sort((a, b) => a - b).map((k) => `${k * 500}:${(where.filter((v) => v === k).length / N).toFixed(1)}`).join(' ') };
}), sim2.evaluate(async () => {
  const { World } = await import('/src/world.js'), { WILLOW } = await import('/src/willow.js'), { Platform } = await import('/src/platforms.js'), { Crow } = await import('/src/enemies.js'), { buildAllArt } = await import('/src/art/index.js'), art = buildAllArt();
  const Y = 60000;
  // one rod with nothing else about, and he is dropped onto it at `u` (0 the trunk, 1 its tip)
  const drop = ({ u = WILLOW.gold, side = -1, axis = 0, mom = 0, foe = false, tap = null, second = false } = {}) => {
    let press = false; const input = { axis: 0, consumeBoost: () => { const v = press; press = false; return v; } };
    const w = new World({ art, input, best: 0 }), said = []; w.endlessLives = 3; w.reset(7, 'outside'); w.started = true;
    const pl = w.player; w.platforms.length = 0; w.enemies.length = 0; w.fields.length = 0; w.pickups.length = 0; w.level.generateUpTo = () => {}; w.level.nextY = 1e9;
    const b = new Platform(side < 0 ? 'willowL' : 'willowR', Y, {}), d = b.def.dir; w.platforms.push(b);
    const c = second ? new Platform(side < 0 ? 'willowR' : 'willowL', Y + 980, {}) : null; if (c) w.platforms.push(c);
    const toast = w.toast.bind(w); w.toast = (t, ...r) => { said.push(t); toast(t, ...r); };
    w.cam.y = w.cam.target = w.cam.maxY = Y - 500; pl.x = b.def.root + d * u * b.w; pl.y = Y + 60; pl.prevY = pl.y; pl.vy = -900; pl.vx = 0; pl.setState('falling'); pl.momentum = mom; pl.swungY = 0;
    const o = { low: 0, t: 0, top: 0, x: null, on: null, gold: null }, x0 = pl.x, land = w.onPlayerLand.bind(w); w.onPlayerLand = (p, q) => { if (q === c) { o.on = q.kind; o.gold = Math.round(Math.abs(p.x - q.sweet)); } land(p, q); };
    const crow = foe ? new Crow(x0, Y + 40, 1, 0) : null;
    for (let i = 0; i < 420 && !o.on; i++) {
      w.enemies.length = 0; if (crow && pl.bending && !crow.dead) { crow.x = pl.x; crow.y = pl.y + 90; w.enemies.push(crow); }
      input.axis = pl.bending ? axis : 0; if (tap != null && pl.bending && pl.stateT > tap && !o.tapped) { o.tapped = true; press = true; }
      if (pl.bending) { o.t += 1 / 120; o.slid = Math.abs(pl.x - x0); }
      w.update(1 / 120); o.low = Math.min(o.low, pl.y - Y);
      if (pl.y - Y > o.top) { o.top = pl.y - Y; o.x = pl.x; o.top0 = pl.vy; }
      if (pl.vy < 0 && !pl.landedOn && o.top > 100 && !second) break;
    }
    for (let i = 0; i < 240; i++) b.update(1 / 120, w.time, () => 0, w.cam);
    return { ...o, low: Math.round(o.low), top: Math.round(o.top), x: Math.round(o.x), t: +o.t.toFixed(2), hearts: pl.hearts, kicked: !!crow && crow.dead, steps: pl.momentum, boost: pl.boost, still: Math.abs(b.bend) < 2, rider: !!b.rider, said, slid: Math.round(o.slid) };
  };
  return { places: [0.05, 0.25, 0.4, 0.55, 0.76, 0.98].map((u) => [u, drop({ u })]), gold: drop(), right: drop({ side: 1 }), lean: drop({ axis: 1 }), back: drop({ axis: -1 }), full: drop({ u: 0.05, mom: 5 }), foe: drop({ foe: true }), tap: drop({ tap: 0.15 }), next: [drop({ second: true }), drop({ second: true, side: 1 })], bend: WILLOW.bend };
})]);
check('some stand in every climb, the first where the table brings them', laid.n > 15 && laid.first[0] >= 450 && laid.first[1] - laid.first[0] < 110,      // (with fewer branches, flow.js `thin`, now and then only in the next stretch)
  { aClimb: laid.n, first: laid.first, per500m: laid.per });
check('each a normal branch\'s box, none before their stretch, in the sky, close together, in a figure, crumbling or with somebody on it', Object.values(laid.bad).every((v) => v === 0), laid.bad);
check('none with the rule off', laid.none === 0, { none: laid.none });
const tops = H.places.map(([, o]) => o.top), lows = H.places.map(([, o]) => o.low);
check('the further out, the deeper it bends and the higher it throws: from a branch\'s 6.5 m to 13 m', tops.every((v, i) => !i || v >= tops[i - 1] - 6) && tops[0] > 600 && tops[0] < 680 && tops[5] > 1240 && tops[5] < 1320 && lows.every((v, i) => !i || v < lows[i - 1]) && lows[5] < -100, { at: H.places.map(([u]) => u), top: tops, low: lows });
check('it has him a third of a second, and he does not slide off', H.places.every(([, o]) => Math.abs(o.t - H.bend) < 0.03 && o.slid < 2), { t: H.gold.t, slid: H.gold.slid });
check('to the other tree, the right one the other way, and as he leans further or straighter up', H.gold.x > 0 && H.right.x === -H.gold.x && H.lean.x > H.gold.x + 100 && H.back.x < H.gold.x - 100, { alone: H.gold.x, right: H.right.x, leaning: H.lean.x, back: H.back.x });
check('left alone he comes down on the golden line of the one at the other tree, ten metres up', H.next.every((o) => /^willow/.test(o.on) && o.gold <= 40), H.next.map((o) => [o.on, o.gold]));
check('its golden line gives a step of momentum; by the trunk his momentum counts as on a branch', H.gold.steps === 1 && H.full.top > tops[0] + 150, { steps: H.gold.steps, full: H.full.top });
check('nobody touches him while it has him', H.foe.hearts === 3 && H.foe.kicked, { hearts: H.foe.hearts, kicked: H.foe.kicked });
check('a boost takes him off it, and it swings itself still', H.tap.boost < H.gold.boost && H.tap.t < 0.2 && !H.tap.rider && H.tap.still && H.gold.still, { t: H.tap.t, boost: [H.gold.boost, H.tap.boost] });
check('whoever lands by the trunk is told once that further out is higher, and nobody on its golden line that this is the middle', H.places[0][1].said.includes('Further out it throws higher!') && !H.gold.said.includes('Further out it throws higher!') && !H.gold.said.some((t) => /middle/.test(t)), { trunk: H.places[0][1].said, gold: H.gold.said });

// in the game: on it, thrown, and on the next
const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) }); listen(page);
await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&splash=0&rapunzel=0&weather=clear&at=560&figure=willows`);
await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
await page.waitForTimeout(300); await page.keyboard.press('Space');
await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
const step = (what) => page.evaluate((what) => {
  const G = window.game, w = G.world, pl = w.player, R = w.platforms.filter((p) => p.def.willow && p.fig).sort((a, b) => a.y - b.y);
  if (what === 'over') { window.up = w.update.bind(w); G.update = () => {}; w.toasts.length = 0; pl.endSwing(); pl.x = R[0].sweet; pl.y = R[0].y + 90; pl.prevY = pl.y; pl.vx = 0; pl.vy = -300; pl.setState('falling'); w.cam.y = w.cam.target = w.cam.maxY = R[0].y - 420; }
  const run = (n, until) => { for (let i = 0; i < n && !until(); i++) { w.enemies.length = 0; window.up(1 / 120); } };
  if (what === 'over') run(3, () => false);
  if (what === 'bent') { run(200, () => pl.bending); run(24, () => false); }
  if (what === 'thrown') { run(100, () => !pl.bending); run(40, () => false); }
  if (what === 'next') { run(400, () => pl.bending); run(12, () => false); }
  return { bending: pl.bending, on: R.findIndex((p) => p === pl.landedOn), bend: Math.round(Math.max(...R.map((p) => p.bend))), vy: Math.round(pl.vy), n: R.length };
}, what);
const shots = [];
for (const [i, what] of ['over', 'bent', 'thrown', 'next'].entries()) { shots.push(await step(what)); await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/willow_${i + 1}_${what}.png` }); }
check('in the game: the first of three bends under him, throws him, and he comes down on the next', shots[1].bending && shots[1].on === 0 && shots[1].bend > 100 && !shots[2].bending && shots[2].vy > 1300 && shots[3].bending && shots[3].on === 1, shots);
check('nothing in the console', errors.length === 0, errors.slice(0, 4));
await browser.close();
process.exit(failed ? 1 : 0);
