// The potion room's broom (web/src/enemies.js Broom), in the browser, the world stepped by hand. With
// ?place=inside&room=potions&spawn=broom one walks the next healthy ledge above the prince, a pail in each hand,
// from end to end. When he is at its ledge's height and near it stops with a "!" and then sweeps toward him. It
// takes no heart: whom it touches it sweeps aside, away from itself, and for a moment he cannot steer against it.
// A pogo on its head knocks it over (a pogo like any other), and so does the boost (the punch's three suns): it
// lies there, it is nothing, and after three and a half seconds it gets up again. Under the cloak nobody is
// swept. And the rule: only in the potion room, alone on a healthy ledge that is long enough. Pictures.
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
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.broomSaid = false;
    spawnNear(w, 'broom');
    const e = w.enemies.find((q) => q.kind === 'broom');
    window.__e = e;
    const b = e.platform;
    window.__state = () => ({ state: e.state, up: e.up, x: Math.round(e.x), dir: e.dir, hearts: pl.hearts, suns: w.suns, stomps: w.stomps });
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e); w.pickups.length = 0; } return window.__state(); };
    // parked high over the ledge's middle: in the picture, and out of the broom's sight
    window.__away = () => { pl.frozen = true; pl.landedOn = null; pl.invuln = 0; pl.vx = 0; pl.shoved = 0; pl.power = null; pl.x = b.x; pl.y = b.y + 420; pl.prevY = pl.y; };
    window.__until = (state, max = 8) => { let t = 0; while (e.state !== state && t < max) { window.__step(1 / 120); t += 1 / 120; } return +t.toFixed(2); };
    // the broom walking, in the middle of its ledge and awake
    window.__ready = () => { e.to('walk'); e.cool = 0; e.x = b.x; e.dir = 1; };
    window.__away();
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/broom_${name}.png` }); };

{
  const page = await open('place=inside&room=potions&at=50&spawn=broom');
  await start(page);
  const first = await page.evaluate(() => { const e = window.__e, b = e.platform; return { len: b.len, dry: b.dry, room: window.game.world.level.zone(b.y).room, on: e.x >= b.left && e.x <= b.right }; });
  check('in the potion room it stands on a healthy ledge that is long enough', !first.dry && (first.len === 'long' || first.len === 'normal') && first.room === 'potions' && first.on, first);
  const walk = await page.evaluate(() => {
    const e = window.__e, b = e.platform; window.__ready();
    let lo = 1e9, hi = -1e9, turns = 0, d = e.dir, states = new Set();
    for (let t = 0; t < 12; t += 1 / 120) { window.__step(1 / 120); lo = Math.min(lo, e.x); hi = Math.max(hi, e.x); if (e.dir !== d) { turns++; d = e.dir; } states.add(e.state); }
    return { from: Math.round(lo - b.left), to: Math.round(b.right - hi), turns, states: [...states], hearts: window.__state().hearts };
  });
  check('with nobody near it walks its ledge from end to end, and only walks', walk.from === 30 && walk.to === 30 && walk.turns >= 2 && walk.states.join() === 'walk', walk);
  await page.evaluate(() => { window.__ready(); window.__step(0.3); });
  await shot(page, '1_walk');
  // he stands at its ledge's height, a little way off: it stops, and then it sweeps toward him
  const sweep = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__e, b = e.platform; window.__ready();
    const at = e.x - 120; let wind = null, t = 0, x0 = e.x;
    pl.frozen = true; pl.landedOn = null;
    const hold = () => { pl.x = at; pl.y = b.y + 150; pl.prevY = pl.y; };
    hold(); w.update(1 / 120); hold();
    const seen = e.state, dir = e.dir;
    while (e.state === 'wind' && t < 2) { hold(); w.update(1 / 120); t += 1 / 120; }
    wind = +t.toFixed(2); t = 0;
    const s1 = e.state;
    while (e.state === 'sweep' && t < 2) { hold(); w.update(1 / 120); t += 1 / 120; }
    const out = { seen, dir, wind, then: s1, sweep: +t.toFixed(2), went: Math.round(x0 - e.x), room: Math.round(x0 - e.left), after: e.state, rest: +e.cool.toFixed(2), hearts: pl.hearts };
    window.__away(); return out;
  });
  check('he is at its ledge\'s height and near: it stops for 0.35 s, then sweeps toward him for 0.45 s (135 px, or to the ledge\'s end), and leaves him be for a moment after', sweep.seen === 'wind' && sweep.dir === -1 && Math.abs(sweep.wind - 0.35) < 0.03 && sweep.then === 'sweep' && Math.abs(sweep.sweep - 0.45) < 0.03 && sweep.went >= Math.min(130, sweep.room) && sweep.after === 'walk' && sweep.rest > 1, sweep);
  await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__e, b = e.platform; window.__ready(); pl.x = e.x - 120; pl.y = b.y + 150; pl.prevY = pl.y; for (let i = 0; i < 20; i++) { pl.x = e.x - 120; pl.y = b.y + 150; w.update(1 / 120); } });
  await shot(page, '2_wind');
  await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__e, b = e.platform; const at = pl.x; for (let i = 0; i < 40 && e.state !== 'sweep'; i++) { pl.x = at; pl.y = b.y + 150; w.update(1 / 120); } for (let i = 0; i < 18; i++) { pl.x = at; pl.y = b.y + 150; w.update(1 / 120); } });
  await shot(page, '3_sweep');
  await page.evaluate(() => window.__away());
  // it touches him from the side: swept aside, away from it, and no heart
  const shove = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__e, b = e.platform; window.__ready();
    const was = window.__state();
    pl.frozen = false; pl.invuln = 0; pl.setState('jumping'); pl.x = e.x + 30; pl.y = b.y + 10; pl.prevY = pl.y - 4; pl.vy = 300; pl.vx = 0;
    w.input.axis = -1;      // he steers against it
    w.update(1 / 120);
    const vx0 = Math.round(pl.vx), vy0 = Math.round(pl.vy);
    // (step by step: swept round the screen's edge, the picture wraps and he is on its other side)
    let held = 0, far = 0, px = pl.x; while (pl.shoved > 0 && held < 1) { w.update(1 / 120); held += 1 / 120; if (Math.abs(pl.x - px) < 100) far += pl.x - px; px = pl.x; }
    const carried = Math.round(far), vx1 = Math.round(pl.vx);
    for (let i = 0; i < 12; i++) w.update(1 / 120);
    const vx2 = Math.round(pl.vx);
    w.input.axis = 0;
    const out = { was, now: window.__state(), vx0, vy0, held: +held.toFixed(2), carried, vx1, vx2, said: w.broomSaid };
    window.__away(); return out;
  });
  check('it sweeps him aside: no heart, 620 px/s away from it with a hop, no steering against it for 0.28 s (some 170 px), then he steers again; and it is said',
    shove.now.hearts === shove.was.hearts && shove.vx0 === 620 && shove.vy0 >= 680 && Math.abs(shove.held - 0.28) < 0.03 && shove.carried > 150 && shove.vx1 === 620 && shove.vx2 < 300 && shove.said === true, shove);
  const cloak = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__e, b = e.platform; window.__ready();
    pl.frozen = false; pl.invuln = 0; let moved = 0;
    for (let i = 0; i < 12; i++) { pl.power = 'cloak'; pl.powerT = 9; pl.setState('jumping'); pl.x = e.x + 30; pl.y = b.y + 10; pl.prevY = pl.y - 4; pl.vy = 300; pl.vx = 0; w.update(1 / 120); moved = Math.max(moved, Math.abs(pl.vx)); }
    const out = { moved, state: e.state, hearts: pl.hearts }; window.__away(); return out;
  });
  check('under the cloak it sees nobody and sweeps nobody', cloak.moved === 0 && cloak.state === 'walk', cloak);
  const pogo = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__e; window.__ready();
    const was = window.__state();
    pl.frozen = false; pl.invuln = 0; pl.vx = 0; pl.setState('falling');
    let n = 0; while (e.up && n++ < 30) { pl.x = e.x; pl.y = e.top - 14; pl.prevY = pl.y + 4; pl.vy = -300; w.update(1 / 120); }
    const vy = Math.round(pl.vy); window.__away();
    const now = window.__state();
    // lying there it is nothing
    pl.frozen = false; pl.setState('jumping'); let touched = 0;
    for (let i = 0; i < 12; i++) { pl.x = e.x + 10; pl.y = e.platform.y + 10; pl.prevY = pl.y - 4; pl.vy = 300; pl.vx = 0; w.update(1 / 120); touched = Math.max(touched, Math.abs(pl.vx)); }
    window.__away();
    return { was, now, vy, touched };
  });
  await page.evaluate(() => window.__step(0.4));
  await shot(page, '4_down');
  const up = await page.evaluate(() => { const a = window.__until('rise'), b = window.__until('walk'); return { down: +(a + 0.4).toFixed(2), rise: b, now: window.__state() }; });
  check('a pogo on its head knocks it over (a pogo like any other, and he bounces off it); lying there it is nothing; after 3.5 s it gets up again',
    pogo.now.state === 'down' && !pogo.now.up && pogo.now.stomps === pogo.was.stomps + 1 && pogo.vy > 1000 && pogo.now.hearts === pogo.was.hearts && pogo.touched === 0 && Math.abs(up.down - 3.5) < 0.2 && Math.abs(up.rise - 0.4) < 0.05 && up.now.up, { pogo, up });
  const punch = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__e, b = e.platform; window.__ready();
    const was = window.__state();
    pl.frozen = false; pl.invuln = 0;
    let n = 0; while (e.up && n++ < 30) { pl.shield = 1; pl.x = e.x + 20; pl.y = b.y + 10; pl.prevY = pl.y - 4; pl.vy = 600; pl.setState('jumping'); w.update(1 / 120); }
    pl.shield = 0; window.__away();
    const now = window.__state(); const t = window.__until('walk');
    return { was, now, back: t };
  });
  check('the boost knocks it over too, the punch\'s three suns, and it gets up again', punch.now.state === 'down' && punch.now.suns === punch.was.suns + 3 && punch.now.hearts === punch.was.hearts && punch.back > 3.5 && punch.back < 4.2, punch);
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
      for (const e of w.enemies.filter((q) => q.kind === 'broom')) {
        const b = e.platform, room = w.level.zone(b.y).room || w.level.zone(b.y).name;
        by[room] = (by[room] || 0) + 1;
        if (b.dry || (b.len !== 'normal' && b.len !== 'long') || e.x < b.left + 30 || e.x > b.right - 30 || w.enemies.some((q) => q !== e && q.platform === b)) bad.push({ seed, m: Math.round(b.y / 100), len: b.len });
      }
    }
    w.level.gates = true; w.level.vaults = true; w.reset(1, 'outside');
    return { by, per100m: +((by.potions || 0) / N / 1.5).toFixed(2), bad };
  });
  check('only in the potion room, some to every 100 m of it; each alone on a healthy ledge that is long enough', Object.keys(plan.by).join() === 'potions' && plan.per100m >= 0.7 && plan.per100m < 5 && plan.bad.length === 0, plan);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
