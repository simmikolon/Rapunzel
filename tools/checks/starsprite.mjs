// The observatory's star sprite (web/src/enemies.js StarSprite), in the browser, the world stepped by hand. With
// ?place=inside&room=observatory&spawn=starsprite one rides round the next chandelier above the prince, which in
// that room is a hoop of planets. It goes round once in three seconds on a ring 208 px wide and 52 px high. On
// the near half it comes across before the hoop: there it stings whoever comes up through it, and whoever comes
// down on it bursts it into stardust, a pogo like any other and three suns that fly to him. On the far half it
// is behind the hoop and is nothing. The boost bursts it too (the punch's suns besides). Under the cloak nobody
// is stung. And the rule: only in the observatory, one to a hoop. Pictures.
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
    window.__spawn = () => {
      w.level.nextPowerY = 1e9;
      w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.starSaid = false;
      spawnNear(w, 'starsprite');
      const e = w.enemies.find((q) => q.kind === 'starsprite');
      window.__e = e; return e;
    };
    const e0 = window.__spawn();
    const hoop = e0.platform;
    window.__state = () => { const e = window.__e; return { near: e.near, dead: e.dead, alive: e.alive, hearts: pl.hearts, suns: w.suns, stomps: w.stomps, flying: w.pickups.filter((k) => k.kind === 'sun' && k.pulled).length }; };
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === window.__e); } return window.__state(); };
    // parked beside the hoop, in the picture and out of the ring
    window.__away = () => { pl.frozen = true; pl.landedOn = null; pl.invuln = 0; pl.vx = 0; pl.power = null; pl.x = hoop.x + 250; pl.y = hoop.y + 40; pl.prevY = pl.y; };
    // the sprite held at an angle of its ring (90 degrees: the middle of the near half) while he is put on it, moving at `vy`
    window.__meet = (deg, vy, n = 12, power = null) => {
      const e = window.__e, h = pl.hearts; pl.frozen = false; pl.invuln = 0; pl.vx = 0;
      for (let i = 0; i < n && pl.hearts === h && !e.dead; i++) {
        e.a = deg * Math.PI / 180; e.place();
        if (power) { pl.power = power; pl.powerT = 9; }
        pl.setState(vy > 0 ? 'jumping' : 'falling'); pl.x = e.x; pl.y = vy > 0 ? e.y - 60 : e.top - 14; pl.prevY = pl.y - Math.sign(vy) * 4; pl.vy = vy;
        w.update(1 / 120);
      }
      const vyNow = Math.round(pl.vy); window.__away(); return { ...window.__state(), vy: vyNow };
    };
    window.__away();
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/starsprite_${name}.png` }); };

{
  // (one life, a climb without the good fairy: parked beside the hoop the prince can be under the picture, and she
  // would come for him and hold time)
  const page = await open('place=inside&room=observatory&at=50&spawn=starsprite&lives=1');
  await start(page);
  const first = await page.evaluate(() => { const e = window.__e, b = e.platform, w = window.game.world; return { on: b.kind, room: w.level.zone(b.y).room }; });
  check('in the observatory it rides round a chandelier, the room\'s hoop of planets', first.on === 'chandelier' && first.room === 'observatory', first);
  const ring = await page.evaluate(() => {
    const e = window.__e, b = e.platform;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, nearT = 0, turns = 0, was = e.near, nearLow = true;
    for (let t = 0; t < 6; t += 1 / 120) { window.__step(1 / 120); x0 = Math.min(x0, e.x - b.x); x1 = Math.max(x1, e.x - b.x); y0 = Math.min(y0, e.y - b.y); y1 = Math.max(y1, e.y - b.y); if (e.near) { nearT += 1 / 120; if (e.y - b.y > 92) nearLow = false; } if (e.near !== was) { turns++; was = e.near; } }
    return { wide: Math.round(x1 - x0), high: Math.round(y1 - y0), lowest: Math.round(y0), nearPerRound: +(nearT / 2).toFixed(2), changes: turns, nearLow };
  });
  check('it goes round once in 3 s on a ring 208 px wide and 52 px high, its lowest 66 px over the hoop (clear of the hoop\'s lamps); near, before the hoop, for some 1.35 s of a round, and that is the lower half',
    ring.wide === 208 && ring.high === 52 && ring.lowest === 66 && Math.abs(ring.nearPerRound - 1.35) < 0.08 && ring.changes === 4 && ring.nearLow, ring);
  await page.evaluate(() => { const e = window.__e; e.a = Math.PI * 0.5 - e.sense * 0.5; e.place(); window.__step(1 / 120); });
  await shot(page, '1_near');
  await page.evaluate(() => { const e = window.__e; e.a = Math.PI * 1.5 - e.sense * 0.5; e.place(); window.__step(1 / 120); });
  await shot(page, '2_far');
  const far = await page.evaluate(() => { const was = window.__state(); return { was, up: window.__meet(270, 600), down: window.__meet(270, -300) }; });
  check('behind the hoop it is nothing: nobody is stung, and nobody bursts it', far.up.hearts === far.was.hearts && far.down.hearts === far.was.hearts && !far.down.dead && far.down.stomps === far.was.stomps, far);
  const sting = await page.evaluate(() => { const was = window.__state(); return { was, now: window.__meet(90, 600) }; });
  check('before the hoop it stings whoever comes up through it', sting.now.hearts === sting.was.hearts - 1 && !sting.now.dead, sting);
  const cloak = await page.evaluate(() => { const was = window.__state(); return { was, now: window.__meet(90, 600, 12, 'cloak') }; });
  check('under the cloak nobody is stung', cloak.now.hearts === cloak.was.hearts && !cloak.now.dead, cloak);
  const pogo = await page.evaluate(() => { const was = window.__state(); const now = window.__meet(90, -300); return { was, now }; });
  await page.evaluate(() => window.__step(0.1));
  await shot(page, '3_dust');
  const after = await page.evaluate(() => { const st = window.__step(0.7); return { ...st, said: window.game.world.starSaid }; });
  check('who comes down on it bursts it into stardust: a pogo like any other, he bounces off it, its three suns fly to him, and it is gone',
    pogo.now.dead && pogo.now.stomps === pogo.was.stomps + 1 && pogo.now.vy > 1000 && pogo.now.hearts === pogo.was.hearts && after.suns === pogo.was.suns + 3 && after.flying === 0 && after.alive === false && after.said === true, { pogo, after });
  const punch = await page.evaluate(() => {
    const w = window.game.world, pl = w.player; const e = window.__spawn(); window.__away();
    const was = window.__state();
    pl.frozen = false; pl.invuln = 0;
    pl.chain = 0;      // (this meeting by itself: after the pogo above with no landing in between it would be a chain's second link, a sun more; chain.mjs)
    let n = 0; while (!e.dead && n++ < 30) { e.a = Math.PI / 2; e.place(); pl.shield = 1; pl.x = e.x; pl.y = e.y - 60; pl.prevY = pl.y - 4; pl.vy = 600; pl.setState('jumping'); w.update(1 / 120); }
    pl.shield = 0; window.__away();
    return { was, now: window.__step(0.7) };
  });
  check('the boost bursts it too: the punch\'s three suns and its stardust\'s three', punch.now.dead && punch.now.suns === punch.was.suns + 6 && punch.now.alive === false && punch.now.hearts === punch.was.hearts, punch);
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
      for (const e of w.enemies.filter((q) => q.kind === 'starsprite')) {
        const b = e.platform, room = w.level.zone(b.y).room || w.level.zone(b.y).name;
        by[room] = (by[room] || 0) + 1;
        if (b.kind !== 'chandelier' || w.enemies.some((q) => q !== e && q.platform === b)) bad.push({ seed, m: Math.round(b.y / 100), on: b.kind });
      }
    }
    w.level.gates = true; w.level.vaults = true; w.reset(1, 'outside');
    return { by, per100m: +((by.observatory || 0) / N / 1.5).toFixed(2), bad };
  });
  check('only in the observatory, some to every 100 m of it; each round a hoop of its own', Object.keys(plan.by).join() === 'observatory' && plan.per100m >= 0.7 && plan.per100m < 5 && plan.bad.length === 0, plan);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
