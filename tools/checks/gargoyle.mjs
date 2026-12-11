// The living gargoyle (web/src/enemies.js Gargoyle), in the browser, the world stepped by hand. With
// ?spawn=gargoyle one sits at the end of the next free string course above the prince (with &wall=gargoyles among
// the wall's own, on a course between theirs). Asleep he is the wall's gargoyle with a glow in his eye, drawn with
// the wall's own, and nothing to touch. The prince level with him or within reach below, he wakes: a "!", he
// shakes, it is said; then he leaps and glides to the other end of his course, dipping through where the prince
// was, and only in flight does he cost a heart. There he clings, his eyes out, and after a rest they glow and he
// can wake again, from that side. A pogo on his back breaks him (he drops), and so does the boost, with the
// punch's three suns. Under the cloak he sees nobody. And the rule: none in the forest, some at the windows, more
// above the trees and more by night, none inside; always on a storey of a run of the wall's gargoyles that has
// none of them, both ends of its course free, never two within two storeys. Pictures.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&rapunzel=0&doors=0&${query}`);      // (rapunzel=0: the tower without her balconies on the way, which end the plan built ahead; rapunzel.mjs has those)
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
// A round with him above the start; the game's own clock stopped, nobody else about, the prince waiting in the
// air far enough below him not to be seen. `__step(s)` steps the world.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(async () => {
    const w = window.game.world, pl = w.player;
    window.game.update = () => {};
    const { spawnNear } = await import('/src/dev.js');
    w.level.nextPowerY = 1e9;
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.gargSaid = false;
    spawnNear(w, 'gargoyle');
    const e = w.enemies.find((q) => q.kind === 'gargoyle');
    window.__g = e;
    window.__state = () => ({ state: e.state, side: e.side, x: Math.round(e.x), y: Math.round(e.y), hurtful: e.hurtful, eye: +e.eye.toFixed(2), dead: e.dead, hearts: pl.hearts, suns: w.suns, stomps: w.stomps });
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e); w.pickups.length = 0; } return window.__state(); };
    // the prince waits in the air, so far under the gargoyle (px, his feet), on the picture's middle line
    window.__under = (d) => { pl.frozen = true; pl.landedOn = null; pl.power = null; pl.invuln = 0; pl.x = 0; pl.y = e.y - d - 110; pl.prevY = pl.y; };
    window.__under(600);
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/gargoyle_${name}.png` }); };

{
  const page = await open('at=480&spawn=gargoyle&wall=gargoyles&weather=clear');
  await start(page);
  const asleep = await page.evaluate(() => {
    const w = window.game.world, e = window.__g, wall = w.bg.wallNow, c = wall.edgeAt(e.i);
    const eyes = []; for (let i = 0; i < 360; i++) { window.__step(1 / 120); eyes.push(e.eye); }
    return { ...window.__state(), between: !!c && c.j % 2 === 1, inView: e.y > w.cam.y && e.y < w.cam.top, eyeLo: Math.min(...eyes), eyeHi: Math.max(...eyes) };
  });
  check('asleep at the end of a course between the wall\'s own, his eye glowing slowly', asleep.state === 'asleep' && !asleep.hurtful && asleep.between && asleep.inView && asleep.eyeLo > 0.2 && asleep.eyeHi < 0.8 && asleep.eyeHi - asleep.eyeLo > 0.3 && Math.abs(asleep.x) === 244, asleep);
  await shot(page, '1_asleep');
  const cloak = await page.evaluate(() => { const pl = window.game.world.player; window.__under(300); pl.power = 'cloak'; pl.powerT = 9; let s; for (let i = 0; i < 60; i++) { pl.power = 'cloak'; s = window.__step(1 / 120); } const puzzled = window.__g.puzzled; pl.power = null; window.__under(600); return { state: s.state, puzzled }; });
  check('under the cloak he sees nobody', cloak.state === 'asleep' && cloak.puzzled, cloak);
  const wake = await page.evaluate(() => { window.__under(300); const a = window.__step(0.1), said = window.game.world.toasts.map((t) => t.text), shake = Math.abs(window.__g.shake) > 0 || Math.abs((window.__step(1 / 60), window.__g.shake)) > 0; const b = window.__step(0.45); return { a, b, said, shake }; });
  check('the prince within reach below: he wakes, shakes, his eyes flare and it is said; not yet in the air', wake.a.state === 'wake' && wake.b.state === 'wake' && wake.a.eye === 1 && wake.shake && !wake.b.hurtful && wake.said.some((t) => /gargoyle/i.test(t)), wake);
  await shot(page, '2_wake');
  // on the wall he is the wall: the prince right on him, and nothing
  const touch = await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__g, hearts = pl.hearts, y = pl.y; pl.frozen = false; for (let i = 0; i < 4; i++) { pl.x = e.x; pl.y = e.y - 110; pl.prevY = pl.y; pl.vy = 0; w.update(1 / 120); } const now = pl.hearts; pl.frozen = true; pl.landedOn = null; pl.x = 0; pl.y = y; pl.prevY = y; return { state: e.state, hearts: [hearts, now] }; });
  check('on the wall he is nothing to touch', touch.state === 'wake' && touch.hearts[0] === touch.hearts[1], touch);
  const glide = await page.evaluate(() => {
    const w = window.game.world, e = window.__g, pl = w.player, body = pl.y + 110, from = e.side;
    let t = e.stateT; while (e.state === 'wake' && t < 2) { window.__step(1 / 120); t += 1 / 120; }      // (how long he has been waking, in all)
    const y0 = e.y; let lo = 1e9, loX = 0, dur = 0, hurt = true, mid = null;
    while (e.state === 'glide' && dur < 4) { window.__step(1 / 120); dur += 1 / 120; if (e.state === 'glide') { hurt = hurt && e.hurtful; if (e.y < lo) { lo = e.y; loX = e.x; } if (!mid && Math.abs(e.x) < 30) mid = 1; } }
    return { wakeFor: +t.toFixed(2), dur: +dur.toFixed(2), from, to: e.side, x: Math.round(e.x), dipTo: Math.round(lo - body), dipAtX: Math.round(loX), back: Math.round(e.y - y0), hurt, state: e.state, hurtfulNow: e.hurtful, eye: e.eye };
  });
  check('he leaps after 0.55 to 0.7 s and glides to the other end of his course in 1.25 to 1.5 s (the higher, the quicker), dipping through where the prince was; in flight he hurts, landed he is stone with his eyes out',
    glide.wakeFor > 0.5 && glide.wakeFor < 0.75 && glide.dur > 1.2 && glide.dur < 1.55 && glide.to === -glide.from && Math.abs(glide.x) === 244 && Math.abs(glide.dipTo) < 30 && Math.abs(glide.dipAtX) < 40 && Math.abs(glide.back) < 30 && glide.hurt && glide.state === 'rest' && !glide.hurtfulNow && glide.eye === 0, glide);
  const again = await page.evaluate(() => { window.__under(600); const a = window.__step(4.2); window.__under(300); const b = window.__step(0.1); return { a: { state: a.state, eye: a.eye }, b: b.state }; });
  check('after a rest his eyes glow again and he wakes once more, from that side', again.a.state === 'asleep' && again.a.eye > 0.2 && again.b === 'wake', again);
  // in the air: a picture, and what a touch is
  await page.evaluate(() => { const e = window.__g; while (e.state !== 'glide') window.__step(1 / 120); window.__step(0.55); });
  await shot(page, '3_glide');
  const hit = await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__g, hearts = pl.hearts; pl.frozen = false; pl.vx = 0; pl.x = e.x; pl.y = e.y - 120; pl.prevY = pl.y; pl.vy = 0; pl.setState('jumping'); let n = 0; while (pl.hearts === hearts && n++ < 30) { pl.x = e.x; pl.y = e.y - 120; w.update(1 / 120); } return { hearts: [hearts, pl.hearts], dead: e.dead }; });
  check('in flight he costs a heart', hit.hearts[1] === hit.hearts[0] - 1 && !hit.dead, hit);
  await page.close();
}
{
  const page = await open('at=480&spawn=gargoyle&wall=gargoyles&weather=clear');
  await start(page);
  const pogo = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__g;
    window.__under(300); while (e.state !== 'glide') window.__step(1 / 120); window.__step(0.5);
    const was = window.__state();
    // (he comes down on its back: his feet a little over its middle, falling)
    pl.frozen = false; pl.vx = 0; pl.setState('falling');
    let n = 0; while (!e.dead && n++ < 30) { pl.x = e.x; pl.y = e.y + 6; pl.prevY = pl.y + 4; pl.vy = -300; w.update(1 / 120); }
    const up = pl.vy > 0, now = window.__state();
    pl.frozen = true; pl.landedOn = null;
    return { was, now, up };
  });
  await page.evaluate(() => { const w = window.game.world; for (let i = 0; i < 20; i++) w.update(1 / 120); });
  await shot(page, '4_broken');
  const fell = await page.evaluate(() => { const e = window.__g, y = e.y; window.game.world.update(1 / 4); return { fell: e.y < y, eye: e.eye }; });
  check('a pogo on his back breaks him: he drops like a stone, his eyes out, and the prince bounces off', pogo.now.dead && pogo.up && pogo.now.stomps === pogo.was.stomps + 1 && pogo.now.hearts === pogo.was.hearts && fell.fell && fell.eye === 0, { pogo, fell });
  await page.close();
}
{
  const page = await open('at=480&spawn=gargoyle&wall=gargoyles&weather=clear');
  await start(page);
  const punch = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__g;
    window.__under(300); while (e.state !== 'glide') window.__step(1 / 120); window.__step(0.5);
    const was = window.__state();
    pl.frozen = false; pl.vx = 0; pl.shield = 1; pl.x = e.x; pl.y = e.y - 200; pl.prevY = pl.y; pl.vy = 600; pl.setState('jumping');
    let n = 0; while (!e.dead && n++ < 60) { pl.x = e.x; pl.shield = 1; w.update(1 / 120); }
    return { was, now: window.__state() };
  });
  check('the boost breaks him too: the punch\'s three suns', punch.now.dead && punch.now.suns === punch.was.suns + 3 && punch.now.hearts === punch.was.hearts, punch);
  await page.close();
}
// --- alone on a wall that has none ---
{
  const page = await open('at=480&spawn=gargoyle&wall=plain&weather=clear');
  await start(page);
  const lone = await page.evaluate(() => ({ ...window.__state(), run: !!window.game.world.bg.wallNow.edgeAt(window.__g.i) }));
  check('?spawn=gargoyle on a wall without gargoyles puts a lone one there', lone.state === 'asleep' && !lone.run, lone);
  await page.close();
}

// --- the rule ---
{
  const page = await open('place=outside');
  const plan = await page.evaluate(async () => {
    const { WINDOW_FIRST, WINDOW_STOREY } = await import('/src/windows.js');
    const w = window.game.world, bands = { before: 0, woods: 0, birch: 0, sky: 0, night: 0 }, bad = [];
    w.level.gates = false;
    const N = 24;      // (a dozen seeds are some thirty gargoyles to a band: too few to tell night from day)
    for (let seed = 1; seed <= N; seed++) {
      w.reset(seed, 'outside');
      w.level.nextFlockY = w.level.nextCutY = Infinity;      // (built ahead of a prince who is not there, their plans would never be done)
      const wall = w.bg.wallNow, cover = () => w.platforms.filter((p) => p.kind === 'balcony' || p.kind === 'gate');
      // (he is placed by where the camera will be when the prince gets there, which the level models as it builds)
      for (let y = 2000; y <= 452000; y += 2000) w.level.generateUpTo(y);
      const all = w.enemies.filter((e) => e.kind === 'gargoyle');
      for (const e of all) {
        const m = (WINDOW_FIRST + e.i * WINDOW_STOREY) / 0.9 / 100;
        if (m < 4500 && !(m >= 3810 && m < 3900) && !(m >= 2420 && m < 2430)) bands[m < 2430 ? 'before' : m < 2610 ? 'woods' : m < 3405 ? 'birch' : m < 3810 ? 'sky' : 'night']++;      // (between 3810 and 3900 m night falls; and he sits on a course at or under his row, so the old keep's first may be a few metres below its foot)
        const c = wall.edgeAt(e.i);
        if (!c || c.j % 2 !== 1 || !w.bg.edgeOpen(wall, e.i, -1, cover()) || !w.bg.edgeOpen(wall, e.i, 1, cover()) || all.some((q) => q !== e && Math.abs(q.i - e.i) < 3)) bad.push({ seed, i: e.i, c });
      }
    }
    w.reset(1, 'inside'); w.level.generateUpTo(60000);
    const inside = w.enemies.filter((e) => e.kind === 'gargoyle').length;
    w.level.gates = true; w.reset(1, 'outside');
    return { per100m: { before: +(bands.before / N / 24.2).toFixed(2), woods: +(bands.woods / N / 1.8).toFixed(2), birch: +(bands.birch / N / 7.95).toFixed(2), sky: +(bands.sky / N / 4.05).toFixed(2), night: +(bands.night / N / 6).toFixed(2) }, bad, inside };
  });
  const r = plan.per100m;
  // (By night he is rolled 1.8 times as often, GARG_NIGHT; but what limits him is where he can sit, so there are
  // about as many by night as by day and not nearly twice as many. Held against that: no fewer than nine in ten.)
  // (On the endless tower's journey, journey.js, he comes into the tower in the old keep, the last wood of its fifth
  // chapter (2520 m; without the doors that have to be gone through, as this plan is built, in the stretch before too, 2430 m), whose wall is full of gargoyles; he lives in the woods from there on, among the birches and
  // above the trees, where night falls at 3900 m.)
  check('none before the old keep (2430 m), some in the woods from there on, among the birches and above the trees, and by night as many as by day there or more, none inside; each on a course between the wall\'s own, free at both ends, none within two storeys of another',
    r.before === 0 && r.woods > 0 && r.birch > 0 && r.sky > 0 && r.night >= r.sky * 0.9 && plan.bad.length === 0 && plan.inside === 0, plan);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
