// The gingerbread man (web/src/enemies.js Gingerbread), in the browser, the world stepped by hand. With
// ?place=inside&room=kitchen&spawn=gingerbread he stands on the next ledge above the prince and waves. The prince
// coming down toward his ledge, he takes fright (it is said what he is for), runs for the ledge's free end and
// leaps off it, gone; touching him is nothing. A pogo on his head makes crumbs of him and five suns that fly to
// the prince, and so does the boost (with the punch's three). Under the cloak he sees nobody. And the rule: only
// in the kitchen (none on any other floor of the endless tower, none outside), alone on a healthy ledge with
// room. Pictures.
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
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.gingerSaid = false;
    spawnNear(w, 'gingerbread');
    const e = w.enemies.find((q) => q.kind === 'gingerbread');
    window.__e = e;
    window.__state = () => ({ state: e.state, x: Math.round(e.x - e.platform.x), dead: e.dead, alive: e.alive, hearts: pl.hearts, suns: w.suns, stomps: w.stomps });
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e); } return window.__state(); };
    // the prince waits in the air: so far to the side of him and so high over his ledge (his feet)
    window.__at = (dx, up) => { pl.frozen = true; pl.landedOn = null; pl.invuln = 0; pl.vx = 0; pl.x = e.x + dx; pl.y = e.platform.y + up; pl.prevY = pl.y; };
    window.__at(-e.dir * 60, 700);
    window.__step(0.1);
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/gingerbread_${name}.png` }); };

{
  const page = await open('place=inside&room=kitchen&at=50&spawn=gingerbread');
  await start(page);
  const wave = await page.evaluate(() => { const e = window.__e, b = e.platform; const s = window.__step(1.5); return { ...s, len: b.len, dry: b.dry, room: window.game.world.level.zone(b.y).room, wayToRun: (b.x + e.dir * b.boxW / 2 - e.x) * e.dir > 40 }; });
  check('in the kitchen he stands on a healthy ledge and waves, some way from its free end', wave.state === 'wave' && !wave.dry && (wave.len === 'long' || wave.len === 'normal') && wave.room === 'kitchen' && wave.wayToRun, wave);
  await shot(page, '1_wave');
  const cloak = await page.evaluate(() => { const pl = window.game.world.player; window.__at(60, 200); let s; for (let i = 0; i < 60; i++) { pl.power = 'cloak'; pl.powerT = 9; s = window.__step(1 / 120); } pl.power = null; window.__at(60, 700); window.__step(0.1); return s; });
  check('under the cloak he sees nobody', cloak.state === 'wave', cloak);
  const fright = await page.evaluate(() => { window.__at(-window.__e.dir * 60, 250); const a = window.__step(0.1), said = window.game.world.toasts.map((t) => t.text); return { a, said }; });
  check('the prince coming down toward his ledge: he takes fright, and it is said what he is for', fright.a.state === 'fright' && fright.said.some((t) => /gingerbread/i.test(t)), fright);
  await shot(page, '2_fright');
  const run = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__e, x0 = e.x, hearts = pl.hearts;
    let t = 0; while (e.state === 'fright' && t < 1) { window.__step(1 / 120); t += 1 / 120; }
    window.__step(0.25);
    const ran = (e.x - x0) * e.dir, state = e.state;
    // right in his way: nothing happens to either
    pl.frozen = false; pl.vx = 0; pl.setState('jumping'); for (let i = 0; i < 20 && e.state === 'run'; i++) { pl.x = e.x + e.dir * 30; pl.y = e.platform.y + 4; pl.prevY = pl.y; pl.vy = 50; w.update(1 / 120); }
    pl.frozen = true; pl.landedOn = null;
    return { fright: +t.toFixed(2), ran: Math.round(ran), state, hearts: [hearts, pl.hearts], dead: e.dead };
  });
  await shot(page, '3_run');
  const away = await page.evaluate(() => { const e = window.__e; window.__at(-e.dir * 200, 700); let t = 0, leapt = false; while (e.alive && t < 6) { window.__step(1 / 120); t += 1 / 120; if (e.state === 'leap') leapt = true; } return { leapt, alive: e.alive, suns: window.game.world.suns }; });
  check('he runs for the ledge\'s free end, is nothing to touch on the way, leaps off it and is gone', run.fright > 0.15 && run.fright < 0.35 && run.ran > 40 && run.state === 'run' && run.hearts[0] === run.hearts[1] && !run.dead && away.leapt && !away.alive, { run, away });
  await page.close();
}
{
  const page = await open('place=inside&room=kitchen&at=50&spawn=gingerbread');
  await start(page);
  const pogo = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__e, was = window.__state();
    pl.frozen = false; pl.vx = 0; pl.setState('falling');
    let n = 0; while (!e.dead && n++ < 30) { pl.x = e.x; pl.y = e.y + 6; pl.prevY = pl.y + 4; pl.vy = -300; w.update(1 / 120); }
    const flying = w.pickups.filter((k) => k.kind === 'sun' && k.alive && k.pulled).length + w.suns - was.suns, up = pl.vy > 0;
    return { was, dead: e.dead, flying, up };
  });
  await shot(page, '4_caught');
  const got = await page.evaluate(() => { window.__step(1.5); return window.__state(); });      // (he bounces on, and they reach him)
  check('a pogo on his head makes crumbs of him, and five suns fly to the prince', pogo.dead && pogo.up && pogo.flying === 5 && got.suns === pogo.was.suns + 5 && got.stomps === pogo.was.stomps + 1 && got.hearts === pogo.was.hearts, { pogo, got });
  await page.close();
}
{
  const page = await open('place=inside&room=kitchen&at=50&spawn=gingerbread');
  await start(page);
  const punch = await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__e, was = window.__state(); pl.frozen = false; let n = 0; while (!e.dead && n++ < 30) { pl.shield = 1; pl.x = e.x; pl.y = e.y - 150; pl.prevY = pl.y - 4; pl.vy = 300; w.update(1 / 120); } pl.shield = 0; for (let t = 0; t < 2.5; t += 1 / 120) { pl.x = e.platform.x; pl.y = e.platform.y + 150; pl.prevY = pl.y; pl.vy = 0; w.update(1 / 120); } return { was, now: window.__state() }; });      // (held in the air over the ledge while they fly to him: left to himself he may fall, and nothing flies to one who has fallen)
  check('the boost makes crumbs of him too: his five suns and the punch\'s three', punch.now.dead && punch.now.suns === punch.was.suns + 8, punch);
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
      for (const e of w.enemies.filter((q) => q.kind === 'gingerbread')) {
        const b = e.platform, room = w.level.zone(b.y).room || w.level.zone(b.y).name;
        by[room] = (by[room] || 0) + 1;
        if (b.dry || (b.len !== 'normal' && b.len !== 'long') || w.enemies.some((q) => q !== e && q.platform === b)) bad.push({ seed, m: Math.round(b.y / 100) });
      }
    }
    w.reset(1, 'outside'); w.level.nextFlockY = w.level.nextCutY = Infinity; w.level.generateUpTo(60000);
    const outside = w.enemies.filter((e) => e.kind === 'gingerbread').length;
    w.level.gates = true; w.level.vaults = true; w.reset(1, 'outside');
    return { by, per100m: +((by.kitchen || 0) / N / 1.5).toFixed(2), bad, outside };
  });
  check('only in the kitchen, some to every 100 m of it; none on another floor, none outside; each alone on a healthy ledge with room', Object.keys(plan.by).join() === 'kitchen' && plan.per100m >= 1 && plan.per100m < 6 && plan.bad.length === 0 && plan.outside === 0, plan);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
