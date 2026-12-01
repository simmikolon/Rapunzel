// The parlour's cuckoo (web/src/enemies.js Cuckoo), in the browser, the world stepped by hand. With
// ?place=inside&room=parlour&spawn=cuckoo a cuckoo clock hangs on the pillar over the next ledge above the prince
// that has a plain pillar over it. It keeps time: shut, it ticks (the telegraph: the door open, the beak showing),
// the cuckoo is out over the ledge on its tongs, it is drawn back in. In its clock it is nothing. Out, it pecks
// whoever comes up through it, and whoever comes down on it is thrown up as off a spring, higher than a pogo and
// with no pogo counted, the bird back in its clock at once. It never reaches the ledge's free end. Under the cloak
// nobody is pecked. The boost knocks it silly for good (the punch's three suns). And the rule: only in the
// parlour, alone on a healthy ledge that is long enough, under a plain stretch of pillar. Pictures.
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
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(async () => {
    const w = window.game.world, pl = w.player;
    window.game.update = () => {};
    const { spawnNear } = await import('/src/dev.js');
    w.level.nextPowerY = 1e9;
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.cuckooSaid = false;
    spawnNear(w, 'cuckoo');
    const e = w.enemies.find((q) => q.kind === 'cuckoo');
    window.__e = e;
    const b = e.platform;
    window.__state = () => ({ state: e.state, out: e.out, len: Math.round(e.len), hearts: pl.hearts, suns: w.suns, stomps: w.stomps });
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e); w.pickups.length = 0; } return window.__state(); };
    // parked beside the ledge's free end, in the picture and out of everybody's way
    window.__away = () => { pl.frozen = true; pl.landedOn = null; pl.invuln = 0; pl.vx = 0; pl.power = null; pl.x = e.root + e.dir * (b.boxW + 120); pl.y = b.y + 60; pl.prevY = pl.y; };
    window.__until = (state, max = 6) => { let t = 0; while (e.state !== state && t < max) { window.__step(1 / 120); t += 1 / 120; } return +t.toFixed(2); };
    const hold = (state) => { if (!state) return; e.state = state; e.hurtful = state === 'out'; e.stateT = 0.3; if (state !== 'out') e.len = 0; };
    // he is held where the bird's bar is (or `at` px from the pillar), `dy` over the ledge, moving at `vy`, while the cuckoo is held in a state
    window.__through = (state, vy, at = 60, dy = 20, n = 12, power = null) => {
      const h = pl.hearts; pl.frozen = false; pl.invuln = 0; pl.vx = 0;
      for (let i = 0; i < n && pl.hearts === h; i++) { hold(state); if (power) { pl.power = power; pl.powerT = 9; } pl.setState(vy > 0 ? 'jumping' : 'falling'); pl.x = e.root + e.dir * at; pl.y = b.y + dy; pl.prevY = pl.y - Math.sign(vy) * 4; pl.vy = vy; w.update(1 / 120); }
      const now = pl.hearts; window.__away(); return [h, now];
    };
    // he comes down on the bird while it is out
    window.__onto = () => {
      const h = pl.hearts; pl.frozen = false; pl.invuln = 0; pl.vx = 0; pl.vy = -300; pl.setState('falling');
      let n = 0;
      while (pl.hearts === h && pl.vy <= 0 && n++ < 30) { hold('out'); e.len = e.reach; pl.x = e.root + e.dir * (e.reach - 30); pl.y = e.top - 14; pl.prevY = pl.y + 4; pl.vy = -300; w.update(1 / 120); }
      const vy = Math.round(pl.vy); window.__away(); return { ...window.__state(), vy };
    };
    window.__away();
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/cuckoo_${name}.png` }); };

{
  const page = await open('place=inside&room=parlour&at=50&spawn=cuckoo');
  await start(page);
  const first = await page.evaluate(() => { const e = window.__e, b = e.platform, w = window.game.world; return { len: b.len, dry: b.dry, room: w.level.zone(b.y).room, plain: w.level.clockFits(b), reach: e.reach, free: Math.round(b.boxW - e.reach) }; });
  check('in the parlour its clock hangs on a plain stretch of pillar over a healthy ledge, and the ledge\'s last 72 px are out of its reach',
    !first.dry && (first.len === 'long' || first.len === 'normal') && first.room === 'parlour' && first.plain && first.free >= 72, first);
  const beat = await page.evaluate(() => {
    window.__until('out'); window.__until('shut');
    const a = window.__until('tick'), tick = window.__state(), b = window.__until('out');
    let far = 0, t = 0; const e = window.__e;
    while (e.state === 'out' && t < 3) { window.__step(1 / 120); t += 1 / 120; far = Math.max(far, e.len); }
    const d = window.__until('shut');
    return { shut: a, tick: b, out: +t.toFixed(2), back: d, far: Math.round(far), reach: e.reach, ticking: tick, said: window.game.world.cuckooSaid };
  });
  check('it keeps time: shut 1.8 s, it ticks 0.6 s (in its clock still), out to its reach for 0.7 s, back in a fifth of a second, and it is said what it is',
    Math.abs(beat.shut - 1.8) < 0.05 && Math.abs(beat.tick - 0.6) < 0.05 && Math.abs(beat.out - 0.7) < 0.05 && beat.back < 0.3 && Math.abs(beat.far - beat.reach) < 1 && !beat.ticking.out && beat.ticking.len === 0 && beat.said === true, beat);
  await page.evaluate(() => { window.__until('shut'); window.__step(0.4); });
  await shot(page, '1_shut');
  await page.evaluate(() => { window.__until('tick'); window.__step(0.25); });
  await shot(page, '2_tick');
  await page.evaluate(() => { window.__until('out'); window.__step(0.3); });
  await shot(page, '3_out');
  const inClock = await page.evaluate(() => ({ shut: window.__through('shut', 600), tick: window.__through('tick', 600) }));
  check('in its clock it is nothing: shut or ticking, nobody under it is pecked', inClock.shut[0] === inClock.shut[1] && inClock.tick[0] === inClock.tick[1], inClock);
  const peck = await page.evaluate(() => window.__through('out', 600));
  check('out, it pecks whoever comes up through it', peck[1] === peck[0] - 1, peck);
  const tip = await page.evaluate(() => { const e = window.__e, b = e.platform; return window.__through('out', 600, b.boxW - 26); });
  check('the ledge\'s free end is out of its reach', tip[0] === tip[1], tip);
  const spring = await page.evaluate(() => { const was = window.__state(); return { was, now: window.__onto() }; });
  check('who comes down on it is thrown up as off a spring, higher than a pogo, no pogo counted, and the bird is on its way back in',
    spring.now.vy > 2000 && spring.now.hearts === spring.was.hearts && spring.now.stomps === spring.was.stomps && !spring.now.out, spring);
  const cloak = await page.evaluate(() => window.__through('out', 600, 60, 20, 12, 'cloak'));
  check('under the cloak nobody is pecked', cloak[0] === cloak[1], cloak);
  const punch = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__e, b = e.platform, was = window.__state();
    pl.frozen = false; pl.invuln = 0;
    let n = 0;
    while (e.state !== 'broken' && n++ < 30) { pl.shield = 1; e.state = 'out'; e.hurtful = true; e.stateT = 0.3; pl.x = e.root + e.dir * 60; pl.y = b.y + 20; pl.prevY = pl.y - 4; pl.vy = 600; pl.setState('jumping'); w.update(1 / 120); }
    pl.shield = 0; window.__away();
    const now = window.__state(); window.__step(6); const later = window.__state(); const under = window.__through(null, 600);
    return { was, now, later, under };
  });
  await shot(page, '4_silly');
  check('the boost knocks it silly for good: three suns, and the clock is only a clock',
    punch.now.state === 'broken' && !punch.now.out && punch.now.suns === punch.was.suns + 3 && punch.later.state === 'broken' && punch.later.len === 0 && punch.under[0] === punch.under[1], punch);
  await page.close();
}

// --- the rule ---
{
  const page = await open('place=inside');
  const plan = await page.evaluate(() => {
    const w = window.game.world, by = {}, bad = [];
    w.level.gates = false; w.level.vaults = false;
    const N = 8;
    for (let seed = 1; seed <= N; seed++) {
      w.reset(seed, 'inside');
      w.level.nextFlockY = Infinity;
      for (let y = 2000; y <= 130000; y += 2000) w.level.generateUpTo(y);
      for (const e of w.enemies.filter((q) => q.kind === 'cuckoo')) {
        const b = e.platform, room = w.level.zone(b.y).room || w.level.zone(b.y).name;
        by[room] = (by[room] || 0) + 1;
        if (b.dry || (b.len !== 'normal' && b.len !== 'long') || b.boxW - e.reach < 72 || !w.level.clockFits(b) || w.enemies.some((q) => q !== e && q.platform === b)) bad.push({ seed, m: Math.round(b.y / 100), len: b.len });
      }
    }
    w.level.gates = true; w.level.vaults = true; w.reset(1, 'outside');
    return { by, per100m: +((by.parlour || 0) / N / 1.5).toFixed(2), bad };
  });
  check('only in the parlour, some to every 100 m of it; each alone on a healthy ledge that is long enough, under a plain stretch of pillar', Object.keys(plan.by).join() === 'parlour' && plan.per100m >= 0.7 && plan.per100m < 5 && plan.bad.length === 0, plan);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
