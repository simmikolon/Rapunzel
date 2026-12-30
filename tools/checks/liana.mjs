// The lianas of the endless tower's forest (web/src/liana.js; level.js hangLiana; world.js onLiana*; player.js hang,
// letGo; flow.js `liana`). On the simulator's page: where they hang in climbs of 20 seeds built far up; and by hand, a
// prince flown by one: he takes hold of it, wherever his hand meets it; a tap at every moment of a swing (thrown when
// the flower is gold, or a hair before, else let go as from a branch); let go by itself; what he may swing into; and who
// does not take hold. In the game: he hangs there and is thrown, with nothing in the console. OUT/liana_<n>.png
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const listen = (page) => { page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); };

const sim = await browser.newPage(), sim2 = await browser.newPage(); listen(sim); listen(sim2);
await Promise.all([sim, sim2].map((p) => p.goto(`${GAME}/dev/sim.html?rapunzel=0`)));
const [laid, hand] = await Promise.all([sim.evaluate(async () => {
  const { World } = await import('/src/world.js'), { FLOW } = await import('/src/flow.js'), { LIANA } = await import('/src/liana.js'), J = await import('/src/journey.js'), A = await import('/src/altitude.js'), { buildAllArt } = await import('/src/art/index.js');
  const art = buildAllArt(), N = 20, bad = { early: 0, sky: 0, close: 0, wood: 0, figure: 0, reach: 0, out: 0 }, firsts = [], where = [];
  const build = (seed, to) => {
    const w = new World({ art, input: { axis: 0 }, best: 0 }), all = new Set(), rows = new Set(); w.endlessLives = 1; w.level.gates = false; w.reset(seed, 'outside');
    for (let y = 1000; y < to; y += 800) { w.cam.y = y; w.player.maxY = y; const L = w.level; if (L.cutPlan && y > L.cutPlan.until) L.cutDone(); if (L.flockPlan && y > L.flockPlan.to) L.flockDone(); L.generateUpTo(y + 2400); w.fields.forEach((f) => f.kind === 'liana' && all.add(f)); w.platforms.forEach((p) => rows.add(p)); }
    return { w, all: [...all].filter((l) => !l.fig).sort((a, b) => a.y - b.y), rows: [...rows] };
  };
  let n = 0;
  for (let s = 1; s <= N; s++) {
    const { w, all, rows } = build(s, 400000); n += all.length; firsts.push(Math.round(J.outAt(all[0].y) / 100));
    all.forEach((l, i) => {
      const end = l.ay - l.len, feet = end - LIANA.hand;
      if (!J.since('liana', l.y)) bad.early++;
      if (A.cloudAmount(l.y) > 0) bad.sky++;
      if (i && l.y - all[i - 1].y < FLOW.liana.every[0] * (FLOW.thin ? FLOW.thin.liana : 1)) bad.close++;
      if (w.level.figs.some((f) => l.y > f.from && end < f.to)) bad.figure++;
      // (nothing he could stand on where it hangs, and a row under it he gets to it from in one bounce: 650 px)
      if (rows.some((p) => p.landable && p !== l.branch && p.y > end - 30 && p.y < l.y - 40 && p.left < l.ax + 20 && p.right > l.ax - 20)) bad.wood++;
      if (!rows.some((p) => p.landable && feet - p.y > 100 && feet - p.y < 560)) bad.reach++;
      if (l.len < 200 || l.len > 460 || Math.abs(l.ax) > 180) bad.out++;
      where.push(Math.floor(l.y / 50000));
    });
  }
  const was = FLOW.liana; FLOW.liana = null; const none = build(3, 120000).all.length; FLOW.liana = was;
  return { n: n / N, first: [Math.min(...firsts), Math.max(...firsts)], bad, none, per: [...new Set(where)].sort((a, b) => a - b).map((k) => `${k * 500}:${(where.filter((v) => v === k).length / N).toFixed(1)}`).join(' ') };
}), sim2.evaluate(async () => {
  const { World } = await import('/src/world.js'), { LIANA } = await import('/src/liana.js'), { Platform } = await import('/src/platforms.js'), { buildAllArt } = await import('/src/art/index.js'), { GRAVITY } = await import('/src/config.js'), { Crow } = await import('/src/enemies.js'), art = buildAllArt();
  // a liana at 600 m with nothing else about, and he comes up from under it: `tap` s after he took hold of it
  const fly = ({ tap = null, dx = 0, vy = 1200, up = 260, vx = 0, lean = 0, who = 'prince', state = 'jumping', foe = false, time = 6 } = {}) => {
    let press = false; const input = { axis: lean, consumeBoost: () => { const v = press; press = false; return v; }, update() {} };
    const w = new World({ art, input, best: 0 }), said = []; w.who = who; w.endlessLives = 3; w.reset(7, 'outside'); w.started = true;
    const pl = w.player, y = 60000; w.platforms.length = 0; w.enemies.length = 0; w.fields.length = 0; w.pickups.length = 0; w.level.generateUpTo = () => {}; w.level.nextY = 1e9;
    const b = new Platform('branchL', y, { style: 0 }); w.platforms.push(b);
    const l = w.hangLiana(b, -100, 330, {}), feet = l.ay - l.len - LIANA.hand;
    w.cam.y = w.cam.target = w.cam.maxY = feet - 700; pl.x = -100 + dx; pl.y = feet - up; pl.prevY = pl.y; pl.maxY = pl.y; pl.vx = vx; pl.vy = vy; pl.momentum = 0; pl.setState(state);
    const o = { held: false, good: null, top: 0, t: 0, far: 0, say: said, side: 0, turned: 0 }, let0 = w.onLianaLet.bind(w), toast = w.toast.bind(w);
    w.toast = (t, ...r) => { said.push(t); toast(t, ...r); };
    w.onLianaLet = (p, q, good) => { o.good = good; o.t = q.t; o.from = p.y - feet; o.vy = p.vy; o.vx = p.vx; o.x = p.x; o.step = p.momentum; let0(p, q, good); };
    // (a crow, right where he swings to)
    const crow = foe ? new Crow(pl.x - 190, feet + 150, 1, 0) : null;
    for (let i = 0; i < time * 120; i++) {
      w.enemies.length = 0; if (crow && !crow.dead) { crow.x = -290; crow.y = feet + 190; w.enemies.push(crow); }
      if (pl.hanging) { if (!o.held) { o.held = true; o.at = Math.round(pl.y - feet); } o.side = Math.max(o.side, Math.abs(pl.x)); o.turned = Math.max(o.turned, Math.abs(l.phi)); if (tap != null && l.t >= tap && !o.tapped) { press = true; o.tapped = true; } }
      w.update(1 / 120);
      if (o.good != null) { o.top = Math.max(o.top, pl.y - feet); o.far = pl.x; if (pl.vy < 0) break; }
      if (!o.held && pl.y < feet - 400) break;
    }
    o.hearts = pl.hearts; o.state = pl.state; o.boost = pl.boost; o.kicked = !!crow && crow.dead; return o;
  };
  const every = []; for (let t = 0.02; t < 1.9; t += 0.04) { const o = fly({ tap: t }); every.push([+t.toFixed(2), o.good, +o.t.toFixed(2), Math.round(o.top - o.from), Math.round(o.top)]); }
  return {
    every, period: LIANA.period, apex: LIANA.throw.map((v) => Math.round(v * v / 2 / GRAVITY)),
    good: fly({ tap: 0.4 }), plain: fly({ tap: 0.8 }), alone: fly({ time: 8 }),
    near: [-56, 56].map((dx) => fly({ dx }).held), far: [-90, 90].map((dx) => fly({ dx, time: 1.5 }).held),
    high: fly({ up: -150, vy: -100, state: 'falling' }), fast: fly({ vy: -900, up: -300, state: 'falling' }).held,
    boosting: fly({ state: 'boosting', vy: 1900, time: 0.4 }).held, lord: fly({ who: 'lord', time: 1.2 }).held,
    dir: [fly({ lean: 1, tap: 0.4, up: 70 }).x, fly({ lean: -1, tap: 0.4, up: 70 }).x].map(Math.round),
    foe: fly({ foe: true, lean: -1, up: 70, time: 1.4 }),
    edges: fly({ lean: -1, time: 8, up: 70 }).side,
  };
})]);
check('some hang in every climb, the first where the table brings them', laid.n > 8 && laid.first[0] >= 0 && laid.first[1] - laid.first[0] < 110, { aClimb: laid.n, first: laid.first, per500m: laid.per });
check('none before their stretch, in the sky, close together, in a figure or in anything\'s way; each to be got to in one bounce', Object.values(laid.bad).every((v) => v === 0), laid.bad);
check('none with the rule off', laid.none === 0, { none: laid.none });
const H = hand, golden = H.every.filter((e) => e[1]), half = H.period / 2;
check('he takes hold of it, his hand up to 58 px beside it, along its lower end, on the way up and down', H.good.held && H.near.every(Boolean) && H.high.held && H.fast, { near: H.near, high: H.high.at, falling: H.fast });
check('not from further off, not in a boost, and not Lord Springalot', !H.far.some(Boolean) && !H.boosting && !H.lord, { far: H.far, boosting: H.boosting, lord: H.lord });
check('a tap at any moment lets go, at the right one (over a third of the time) it throws him', H.every.every((e) => e[1] != null) && golden.length / H.every.length > 0.35 && golden.length / H.every.length < 0.62, { golden: `${golden.length} of ${H.every.length}`, taps: H.every.map((e) => (e[1] ? '#' : '.')).join('') });
check('... ten metres up, as high as a boost and more, and else as from a branch', H.good.good && Math.abs(H.good.top - H.good.from - H.apex[1]) < 40 && !H.plain.good && Math.abs(H.plain.top - H.plain.from - H.apex[0]) < 40, { good: Math.round(H.good.top - H.good.from), plain: Math.round(H.plain.top - H.plain.from), apex: H.apex });
check('a step of momentum for the right moment only, and no boost spent', H.good.step === 1 && H.plain.step === 0 && H.good.boost === H.plain.boost, { good: H.good.step, plain: H.plain.step, boost: H.good.boost });
check('it swings the way he steers, and never out of the picture', H.dir[0] > -100 && H.dir[1] < -100 && H.edges < 384 && H.edges > 250, { let: H.dir, side: Math.round(H.edges) });
check('what he swings into is kicked aside, and he keeps his hearts', H.foe.kicked && H.foe.hearts === 3 && H.foe.held, { kicked: H.foe.kicked, hearts: H.foe.hearts });
check('whoever does not tap is let go after two swings, and told that a tap does it, and when', H.alone.good === false && Math.abs(H.alone.t - 2.25 * H.period) < 0.05 && H.alone.say.includes('Tap to let go!') && H.alone.say.some((t) => /gold/.test(t)), { t: H.alone.t.toFixed(2), said: H.alone.say });

// in the game: he hangs there, the flower gold, and is thrown
const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) }); listen(page);
await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&splash=0&rapunzel=0&weather=clear&at=560&figure=lianas`);
await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
await page.waitForTimeout(300); await page.keyboard.press('Space');
await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
const step = (what) => page.evaluate((what) => {
  const G = window.game, w = G.world, pl = w.player, L = w.fields.filter((f) => f.kind === 'liana').sort((a, b) => a.y - b.y);
  if (what === 'set') { window.up = w.update.bind(w); G.update = () => {}; w.toasts.length = 0; w.enemies.length = 0; pl.endSwing(); pl.x = L[0].ax; pl.y = L[0].bottom - 60; pl.prevY = pl.y; pl.maxY = pl.y; pl.vx = 0; pl.vy = 900; pl.setState('jumping'); w.cam.y = w.cam.target = w.cam.maxY = pl.y - 330; }
  const run = (n, until) => { for (let i = 0; i < n && !until(); i++) { w.enemies.length = 0; window.up(1 / 120); } };
  if (what === 'set') run(200, () => pl.hanging && L[0].t > 0.12);
  if (what === 'gold') run(100, () => L[0].ripe && L[0].t > 0.42);
  if (what === 'throw') { const c = G.input.consumeBoost; let once = true; G.input.consumeBoost = () => { const v = once; once = false; return v; }; run(2, () => !pl.hanging); G.input.consumeBoost = c; run(30, () => false); }
  if (what === 'next') run(200, () => pl.hanging);
  return { hanging: pl.hanging, on: L.findIndex((l) => l.rider === pl), ripe: L[0].ripe, vy: Math.round(pl.vy), n: L.length };
}, what);
const shots = [];
for (const [i, what] of ['set', 'gold', 'throw', 'next'].entries()) { shots.push(await step(what)); await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/liana_${i + 1}_${what}.png` }); }
check('in the game: he hangs on the first of three, its flower turns gold, it throws him, and the next one has him', shots[0].hanging && shots[0].on === 0 && shots[1].ripe && !shots[2].hanging && shots[2].vy > 1200 && shots[3].on === 1, shots);
check('nothing in the console', errors.length === 0, errors.slice(0, 4));
await browser.close();
process.exit(failed ? 1 : 0);
