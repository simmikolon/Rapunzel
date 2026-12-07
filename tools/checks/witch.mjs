// The endless tower's witch on her broom (web/src/flow.js `witch`, enemies.js Witch), in the browser, the world
// stepped by hand with nobody in it but her. While she crosses the picture she keeps above the prince's reach:
// he climbs under her and does not meet her (by the old rule she flew at the height she came in at, and he
// climbed into her). At the far edge she turns and hovers for `windup` seconds, her "hee!" heard, still above
// him and to be come down on or boosted into, and a prince under the cloak she loses; then she dives at where
// he is (sideways a little ahead of him, not upward), at a speed that rises with the height and never brings
// her to him sooner than after `least` seconds. By the old rules (FLOW.witch off, FLOW.on false, a tower's
// stage) she dives from the edge at once, at 860 px/s, leading him upward. A picture of her taking aim.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/witch_${name}.png` }); };

{
  const page = await open('at=300&weather=clear');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  const st = await page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    const E = await import('/src/enemies.js');
    window.game.update = () => {};
    const w = window.game.world, pl = w.player;
    w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity; w.nextWitchY = Infinity;
    window.__FLOW = FLOW;
    const y0 = pl.y + 600;
    let aims = 0; const aim = w.audio.witchAim.bind(w.audio); w.audio.witchAim = () => { aims++; aim(); };
    window.__aims = () => aims;
    // The prince held in the air at `x`, the camera on him; the witch crossing from the left, `lead` px short of
    // him, at the height she comes in at.
    window.__scene = (x = 40, lead = 260) => {
      pl.frozen = true; pl.landedOn = null; pl.carried = null; pl.heldBy = null; pl.invuln = 0; pl.shield = 0; pl.power = null; pl.hearts = 3;
      pl.x = x; pl.y = y0; pl.prevY = y0; pl.vx = 0; pl.vy = 0; pl.maxY = y0; pl.setState('jumping');
      const e = new E.Witch(pl, -1, 1);
      e.phase = 'cross'; e.phaseT = 0; e.x = x - lead; e.y = y0 + 640; e.vx = 430; e.dir = 1;
      w.enemies = [e]; w.particles.items.length = 0;
      window.__w = e;
      return e;
    };
    // One step: the prince carried up at `climb` px/s (as in a bounce), the world's meeting rules asked.
    window.__step = (climb = 0) => {
      const e = window.__w;
      pl.prevY = pl.y; pl.y += climb / 120; pl.vy = climb;
      w.update(1 / 120);
      w.enemies = w.enemies.filter((q) => q === e); w.pickups.length = 0; w.toasts.length = 0; w.fields.length = 0;
      w.cam.y = y0 - 300; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y;
      if (e.alive) w.collide();
    };
    window.__until = (f, most = 600, climb = 0) => { let n = 0; while (!f() && n++ < most) window.__step(climb); return n / 120; };
    return { flow: w.flow, witch: !!w.place.witch, rule: FLOW.witch };
  });
  check('the endless tower\'s witch has the rule (flow.js `witch`)', st.flow && st.witch && st.rule && st.rule.windup >= 0.4 && st.rule.dive[0] < st.rule.dive[1] && st.rule.least >= 0.6, st);

  // --- crossing ---
  const cross = await page.evaluate(() => {
    const o = {}, pl = window.game.world.player;
    for (const rule of ['now', 'old']) {
      const keep = window.__FLOW.witch; if (rule === 'old') window.__FLOW.witch = null;
      const e = window.__scene();
      let least = 1e9, n = 0;
      // a bounce's climb under her as she comes over him
      while (n++ < 70 && pl.hearts === 3) { const t = n / 120; window.__step(Math.max(0, 1650 - 2100 * t)); least = Math.min(least, e.y - pl.y); }
      o[rule] = { hearts: pl.hearts, least: Math.round(least), climbed: Math.round(pl.y - pl.maxY + (pl.y - pl.prevY) * 0), phase: e.phase, over: Math.round(e.x - pl.x) };
      window.__FLOW.witch = keep;
    }
    return o;
  });
  check('while she crosses she keeps above his reach: he climbs a bounce\'s height under her and loses no heart', cross.now.hearts === 3 && cross.now.least > 380, cross.now);
  check('by the old rule she flew at the height she came in at, and he climbed into her', cross.old.hearts === 2 && cross.old.least < 250, cross.old);

  // --- the far edge: she takes aim ---
  const aim = await page.evaluate(() => {
    const o = {}, F = window.__FLOW.witch, pl = window.game.world.player, w = window.game.world;
    let e = window.__scene(-60, 100);
    const a0 = window.__aims();
    o.crossed = +window.__until(() => e.phase !== 'cross').toFixed(2);
    o.at = { phase: e.phase, x: Math.round(e.x), dir: e.dir, v: [e.vx, e.vy], hurtful: e.hurtful, pogo: e.pogo, heard: window.__aims() - a0, above: Math.round(e.y - pl.y) };
    // he climbs while she hovers: she stays above him
    o.hover = +window.__until(() => e.phase !== 'aim', 600, 900).toFixed(2);
    o.then = { phase: e.phase, above: Math.round(e.y - pl.y), climbed: Math.round(pl.y - pl.maxY), speed: Math.round(Math.hypot(e.vx, e.vy)), down: e.vy < 0 };
    // a pogo on her as she hovers
    e = window.__scene(-60, 100); window.__until(() => e.phase === 'aim'); window.__step(); window.__step();
    pl.x = e.x; pl.y = e.y + 20; pl.prevY = pl.y + 8; pl.vy = -700; pl.setState('falling');
    w.collide();
    o.pogo = { hearts: pl.hearts, vy: Math.round(pl.vy), phase: e.phase, thrown: !!e.deflected };
    // the boost
    e = window.__scene(-60, 100); window.__until(() => e.phase === 'aim'); window.__step();
    pl.x = e.x; pl.y = e.y - 150; pl.prevY = pl.y; pl.vy = 900; pl.shield = 0.5;
    w.collide(); pl.shield = 0;
    o.boost = { hearts: pl.hearts, phase: e.phase, thrown: !!e.deflected };
    // under the cloak he is lost to her
    e = window.__scene(-60, 100); window.__until(() => e.phase === 'aim'); pl.power = 'cloak'; pl.powerT = 9; window.__step(); window.__step();
    o.cloak = { phase: e.phase, lost: !!e.lost, hurtful: e.hurtful };
    pl.power = null; pl.powerT = 0;
    return { o, windup: F.windup, keep: F.keep };
  });
  check('at the far edge she turns and hovers, her "hee!" heard once: she is seen to take aim', aim.o.at.phase === 'aim' && Math.abs(aim.o.at.x) > 250 && aim.o.at.dir === -1 && aim.o.at.v[0] === 0 && aim.o.at.v[1] === 0 && aim.o.at.heard === 1, aim.o.at);
  check('she hovers for `windup` seconds, and keeps above him though he climbs meanwhile; then she dives, downward', Math.abs(aim.o.hover - aim.windup) < 0.03 && aim.o.then.phase === 'dive' && aim.o.then.above > aim.keep - 150 && aim.o.then.down, { hover: aim.o.hover, windup: aim.windup, ...aim.o.then });
  check('hovering she bites as ever, and a pogo on her from above or the boost throws her off her course', aim.o.at.hurtful && aim.o.at.pogo && aim.o.pogo.hearts === 3 && aim.o.pogo.vy === 1500 && aim.o.pogo.thrown && aim.o.boost.thrown && aim.o.boost.hearts === 3, { pogo: aim.o.pogo, boost: aim.o.boost });
  check('a prince who has put on the cloak she loses as she takes aim: she flies on', aim.o.cloak.phase === 'leave' && aim.o.cloak.lost && !aim.o.cloak.hurtful, aim.o.cloak);
  await page.evaluate(() => { const e = window.__scene(-60, 100); window.__until(() => e.phase === 'aim'); for (let i = 0; i < 40; i++) window.__step(); });
  await shot(page, '1_aim');

  // --- the dive ---
  const dive = await page.evaluate(() => {
    const o = {}, F = window.__FLOW, R = F.witch, pl = window.game.world.player;
    const launch = (x, maxY, vx = 0, vy = 0) => {
      const e = window.__scene(x, 100);
      window.__until(() => e.phase === 'aim');
      pl.maxY = maxY;
      let n = 0; while (e.phase === 'aim' && n++ < 200) { window.__step(); pl.vx = vx; pl.vy = vy; }
      const sp = Math.hypot(e.vx, e.vy), d = Math.hypot(pl.x - e.x, pl.y + 110 - e.y);
      // where her line is when she is level with his middle
      const t = (pl.y + 110 - e.y) / e.vy, hitX = e.x + e.vx * t;
      return { speed: Math.round(sp), dist: Math.round(d), secs: +(d / sp).toFixed(2), offX: Math.round(hitX - pl.x), v: [Math.round(e.vx), Math.round(e.vy)] };
    };
    // (the lowest she dives at: `witchFrom` is a stretch's quiet beginning, flow.js `wave`, where she flies on; her
    // first dive is on the rise after it)
    o.lowY = F.witchFrom + (F.wave ? F.wave.intro + 100 : 0);
    o.low = launch(-250, o.lowY);
    o.mid = launch(-250, (F.witchFrom + R.diveTop) / 2);
    o.high = launch(-250, R.diveTop + 5000);
    o.near = launch(240, R.diveTop + 5000);      // right under her, where the tower is highest
    // (the dive itself asked, the prince moving: held as he is in this scene, his speed is not seen by her)
    const where = (e) => { const t = (pl.y + 110 - e.y) / e.vy; return Math.round(e.x + e.vx * t - pl.x); };
    const above = (e) => Math.round((e.y + e.vy * ((pl.x - e.x) / e.vx)) - (pl.y + 110));
    let e = window.__scene(-100, 100); e.x = 275; pl.vx = 400; pl.vy = 1200; e.plunge(window.game.world, R.dive[0], R);
    o.moving = { offX: where(e), above: above(e), speed: Math.round(Math.hypot(e.vx, e.vy)) };
    F.witch = null;
    e = window.__scene(-250, 100);
    window.__until(() => e.phase !== 'cross');
    o.old = { phase: e.phase, speed: Math.round(Math.hypot(e.vx, e.vy)), t: +e.phaseT.toFixed(2) };
    e = window.__scene(-100, 100); e.x = 275; pl.vx = 0; pl.vy = 1200; e.plunge(window.game.world, 860);
    o.old.aimedAbove = above(e);
    F.witch = R;
    F.on = false;
    const g = window.__scene(-250, 100);
    window.__until(() => g.phase !== 'cross');
    o.off = { phase: g.phase, speed: Math.round(Math.hypot(g.vx, g.vy)), flow: window.game.world.flow };
    F.on = true;
    return { o, rule: R, witchFrom: F.witchFrom };
  });
  const { o: d, rule: R, witchFrom } = dive;
  const lowSpeed = Math.round(R.dive[0] + (R.dive[1] - R.dive[0]) * (d.lowY - witchFrom) / (R.diveTop - witchFrom));
  check('the dive is slower low in the tower and as fast as it was high up: `dive` px/s from `witchFrom` (on the first rise above it a little more) to `diveTop`', d.low.speed === lowSpeed && lowSpeed - R.dive[0] <= 8 && d.high.speed === R.dive[1] && d.mid.speed === Math.round((R.dive[0] + R.dive[1]) / 2), { lowAtM: d.lowY / 100, low: d.low, mid: d.mid, high: d.high });
  check('never so fast that she is with him in under `least` seconds: right under her she comes slower', d.near.secs >= R.least - 0.01 && d.near.speed < R.dive[1] && d.low.secs >= R.least && d.high.secs >= R.least, { near: d.near, least: R.least });
  check('she dives at where he is: at a prince on the spot her line goes through his middle', Math.abs(d.low.offX) < 12 && Math.abs(d.high.offX) < 12 && d.low.v[1] < 0, { low: d.low.offX, high: d.high.offX });
  check('she leads him sideways by `lead` seconds and not upward: a prince on his way up is dived at the height he is at', Math.abs(d.moving.offX - 400 * R.lead) < 4 && d.moving.speed === R.dive[0], { ...d.moving, lead: R.lead });
  check('by the old rule (FLOW.witch off) she dives from the edge at once, at 860 px/s, leading him upward', d.old.phase === 'dive' && d.old.speed === 860 && d.old.t < 0.02 && d.old.aimedAbove > 150, d.old);
  check('and with FLOW.on false', d.off.phase === 'dive' && d.off.speed === 860 && d.off.flow === false, d.off);
  await page.close();
}

// --- a tower's stage keeps the old witch ---
{
  const page = await open('tower=2');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const tower = await page.evaluate(async () => {
    const E = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player;
    const e = new E.Witch(pl, -1, 1);
    e.phase = 'cross'; e.x = 280; e.vx = 430; e.dir = 1;
    e.update(1 / 120, w);
    return { route: !!w.route, flow: w.flow, phase: e.phase, speed: Math.round(Math.hypot(e.vx, e.vy)) };
  });
  check('a tower\'s stages keep the old witch: no hovering, the dive at 860', tower.route && tower.flow === false && tower.phase === 'dive' && tower.speed === 860, tower);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
