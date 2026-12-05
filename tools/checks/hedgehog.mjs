// The hedgehog (web/src/enemies.js Hedgehog), in the browser, the world stepped by hand. With ?spawn=hedgehog one
// is on the next healthy branch above the prince. He trundles along his branch, slowly, and stops for a sniff;
// when the prince is near he rolls up and stays where he is, and trundles on a moment after the prince has gone.
// Landing on him costs a heart and is no pogo. The boost throws him on his back (the punch's three suns): there
// he is harmless, touching him is nothing, and coming down on his belly is a trampoline, higher than a pogo, as
// often as one likes, with no pogo counted. After a few seconds he is on his feet and pricks again. Under the
// cloak he notices nothing and pricks nobody. He falls with his branch. And the rule: none on the forest floor,
// some in the deep forest, most at the windows, none inside; never on a dry, short or stub branch and never
// where somebody lives already. Pictures.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
// A round with him above the start; the game's own clock stopped, nobody else about, the prince waiting in the
// air on the other side of the picture (he touches nothing there). `__step(s)` steps the world.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(async () => {
    const w = window.game.world, pl = w.player;
    window.game.update = () => {};
    const { spawnNear } = await import('/src/dev.js');
    w.level.nextPowerY = 1e9;
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.hogSaid = 0;
    spawnNear(w, 'hedgehog');
    const h = w.enemies.find((e) => e.kind === 'hedgehog');
    window.__h = h;
    window.__away = () => { pl.frozen = true; pl.landedOn = null; pl.power = null; pl.x = h.platform.x > 0 ? -300 : 300; pl.y = h.platform.y + 120; pl.prevY = pl.y; };
    window.__over = () => { pl.frozen = true; pl.landedOn = null; pl.x = h.x; pl.y = h.platform.y + 300; pl.prevY = pl.y; };
    window.__state = () => ({ state: h.state, x: Math.round(h.x), hurtful: h.hurtful, hearts: pl.hearts, suns: w.suns, stomps: w.stomps });
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((e) => e === h); w.pickups.length = 0; } return window.__state(); };
    // he comes down on the hedgehog from above (1), or flies into him from the side (0)
    window.__onto = (from) => { pl.frozen = false; pl.invuln = 0; pl.vx = 0; if (from) { pl.x = h.x; pl.y = h.top + 70; pl.vy = -500; pl.setState('falling'); } else { pl.x = h.x - 36; pl.y = h.platform.y + 4; pl.vy = 300; pl.setState('jumping'); } pl.prevY = pl.y; };
    window.__away();
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/hedgehog_${name}.png` }); };

{
  const page = await open('at=150&spawn=hedgehog');
  await start(page);
  const first = await page.evaluate(() => { const h = window.__h, b = h.platform; return { kind: h.kind, branch: b.kind, len: b.len, dry: b.dry, on: h.x > b.left && h.x < b.right }; });
  check('a hedgehog on a healthy branch that has room beside him', first.kind === 'hedgehog' && !first.dry && (first.len === 'long' || first.len === 'normal') && first.on, first);
  const walk = await page.evaluate(() => {
    const h = window.__h, b = h.platform, seen = new Set(); let lo = 1e9, hi = -1e9, fastest = 0, x0 = h.x;
    for (let i = 0; i < 16 * 120; i++) { window.__step(1 / 120); seen.add(h.state); lo = Math.min(lo, h.x); hi = Math.max(hi, h.x); fastest = Math.max(fastest, Math.abs(h.x - x0) * 120); x0 = h.x; }
    return { states: [...seen].sort(), lo: Math.round(lo), hi: Math.round(hi), left: Math.round(b.left), right: Math.round(b.right), fastest: Math.round(fastest) };
  });
  // (of a branch that is not a long one he keeps to the half by the trunk)
  const mid = (walk.left + walk.right) / 2, half = first.len === 'long' || (first.branch === 'branchL' ? walk.hi <= mid : walk.lo >= mid);
  check('he trundles along his branch, slowly, and stops for a sniff; nobody near, he does not roll up; the half toward the braid of a shorter branch is free of him', walk.states.join() === 'sniff,walk' && walk.lo >= walk.left && walk.hi <= walk.right && walk.hi - walk.lo > 20 && walk.fastest <= 45 && half, { ...walk, len: first.len });
  await shot(page, '1_walk');
  const ball = await page.evaluate(() => { window.__over(); const a = window.__step(0.1), x = window.__h.x, said = window.game.world.toasts.map((t) => t.text); const b = window.__step(2.5); return { a, b, still: window.__h.x === x, said }; });
  check('the prince over him: he rolls up, stays where he is, and it is said what he is', ball.a.state === 'ball' && ball.b.state === 'ball' && ball.still && ball.said.some((t) => /hedgehog/i.test(t)), ball);
  await shot(page, '2_ball');
  const calm = await page.evaluate(() => { window.__away(); const a = window.__step(0.6), b = window.__step(0.6); return { a: a.state, b: b.state }; });
  check('a moment after the prince has gone he trundles on', calm.a === 'ball' && calm.b !== 'ball', calm);
  const prick = await page.evaluate(() => { const w = window.game.world, was = window.__state(); window.__onto(1); let n = 0; while (w.player.hearts === was.hearts && n++ < 120) w.update(1 / 120); const now = window.__state(); window.__away(); return { was, now }; });
  check('landing on him costs a heart and is no pogo', prick.now.hearts === prick.was.hearts - 1 && prick.now.stomps === prick.was.stomps && prick.now.state !== 'over' && prick.now.hurtful, prick);
  const flip = await page.evaluate(() => { const w = window.game.world, pl = w.player, was = window.__state(); window.__onto(1); pl.shield = 1; let n = 0; while (!window.__h.over && n++ < 120) { pl.shield = 1; w.update(1 / 120); } pl.shield = 0; const now = window.__state(); window.__away(); return { was, now, said: w.toasts.map((t) => t.text) }; });
  check('the boost throws him on his back: the punch\'s three suns, and he is harmless', flip.now.state === 'over' && !flip.now.hurtful && flip.now.suns === flip.was.suns + 3 && flip.now.hearts === flip.was.hearts && flip.said.some((t) => /belly/i.test(t)), flip);
  await page.evaluate(() => window.__step(0.3));
  await shot(page, '3_over');
  const side = await page.evaluate(() => { const w = window.game.world, was = window.__state(); window.__onto(0); let met = false; for (let i = 0; i < 40; i++) { w.update(1 / 120); const pl = w.player, h = window.__h; if (Math.abs(pl.x - h.x) < 46 && pl.y + 8 < h.top && pl.headY > h.y - h.h / 2) met = true; } const now = window.__state(); window.__away(); return { met, was, now }; });
  check('on his back, touching him from the side is nothing', side.met && side.now.hearts === side.was.hearts && side.now.state === 'over', side);
  const bounce = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, was = window.__state(); let springs = 0; const o = w.onHedgehogSpring.bind(w); w.onHedgehogSpring = (a, e) => { springs++; o(a, e); };
    const vys = [];
    for (let k = 0; k < 2; k++) { window.__onto(1); let n = 0; while (pl.vy <= 0 && n++ < 120) w.update(1 / 120); vys.push(Math.round(pl.vy)); window.__h.stateT = 1; }
    const now = window.__state();
    return { vys, springs, was, now };
  });
  await shot(page, '4_bounce');
  check('coming down on his belly is a trampoline, higher than a pogo (1500), as often as one likes, and no pogo is counted', bounce.vys.every((v) => v > 2000) && bounce.springs === 2 && bounce.now.hearts === bounce.was.hearts && bounce.now.stomps === bounce.was.stomps && bounce.now.state === 'over', bounce);
  const up = await page.evaluate(() => { window.__away(); window.__h.stateT = 0; const a = window.__step(4.4), b = window.__step(0.3); window.__over(); const c = window.__step(0.1); return { a: a.state, b: { state: b.state, hurtful: b.hurtful }, c: c.state }; });
  check('after four and a half seconds he is on his feet and pricks again', up.a === 'over' && up.b.state !== 'over' && up.b.hurtful && up.c === 'ball', up);
  const cloak = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, h = window.__h;
    window.__away(); window.__step(1.2);
    window.__over(); pl.power = 'cloak'; pl.powerT = 9;
    const a = window.__step(0.3), was = pl.hearts;
    window.__onto(1); pl.power = 'cloak'; pl.powerT = 9;
    let met = false; for (let i = 0; i < 60; i++) { pl.power = 'cloak'; w.update(1 / 120); if (Math.abs(pl.y - h.top) < 30) met = true; }
    const hearts = pl.hearts; pl.power = null; window.__away();
    return { state: a.state, puzzled: h.puzzled, met, hearts: [was, hearts] };
  });
  check('under the cloak he notices nothing and pricks nobody', cloak.state !== 'ball' && cloak.met && cloak.hearts[0] === cloak.hearts[1], cloak);
  const fall = await page.evaluate(() => { const h = window.__h; window.__away(); h.platform.state = 'breaking'; const a = window.__step(0.2); return { state: a.state, hurtful: a.hurtful }; });
  check('he falls with his branch', fall.state === 'falling' && !fall.hurtful, fall);
  await page.close();
}

// --- the rule ---
// (its own rule, by which the towers' stages go: the endless tower's casts, flow.js, say on top of it in which
// stretch it is met, and cast.mjs goes through those; `flow=0` is the tower without them)
{
  const page = await open('place=outside&flow=0');
  const plan = await page.evaluate(() => {
    const w = window.game.world, bands = { 0: 0, 120: 0, 250: 0, 400: 0 }, bad = [];
    w.level.gates = false;
    const N = 12;
    for (let seed = 1; seed <= N; seed++) {
      w.reset(seed, 'outside');
      w.level.nextFlockY = w.level.nextCutY = Infinity;      // (built ahead of a prince who is not there, their plans would never be done)
      w.level.generateUpTo(55000);
      for (const h of w.enemies.filter((e) => e.kind === 'hedgehog')) {
        const b = h.platform, m = b.y / 100;
        bands[m < 120 ? 0 : m < 250 ? 120 : m < 400 ? 250 : 400]++;
        if (b.dry || (b.len !== 'normal' && b.len !== 'long') || h.x < b.left || h.x > b.right || w.enemies.some((e) => e !== h && e.platform === b)) bad.push({ seed, m: Math.round(m), len: b.len, dry: b.dry });
      }
    }
    w.reset(1, 'inside'); w.level.generateUpTo(55000);
    const inside = w.enemies.filter((e) => e.kind === 'hedgehog').length;
    w.level.gates = true; w.reset(1, 'outside');
    return { per100m: { floor: +(bands[0] / N / 1.2).toFixed(2), deep: +(bands[120] / N / 1.3).toFixed(2), windows: +(bands[250] / N / 1.5).toFixed(2), sky: +(bands[400] / N / 1.5).toFixed(2) }, bad, inside };
  });
  const r = plan.per100m;
  check('none on the forest floor, some in the deep forest, most at the windows, few with the last trees, none inside; each on a healthy branch with room, alone',
    r.floor === 0 && r.deep > 0.2 && r.windows > r.deep && r.sky < r.deep && plan.bad.length === 0 && plan.inside === 0, plan);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
