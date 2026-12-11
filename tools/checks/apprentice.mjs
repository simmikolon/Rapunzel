// The witch's apprentice (web/src/enemies.js Apprentice), in the browser, the world stepped by hand. With
// ?spawn=apprentice she waits outside the picture a few metres above the prince. He within reach of her height,
// she peeks in at the edge, giggles and it is said who she is; then she crosses once, the broom bucking under her
// (she goes up and down by a metre), and costs a heart while she crosses. Where there are trees she flies into
// the far trunk and hangs there dazed and harmless; then she is off, up and away, harmless too, and gone. A pogo
// on her hat sends her tumbling, in flight or dazed, and so does the boost (three suns). Above the trees she
// bumps into nothing: across, and gone. And the plan: the endless tower outside has its first between 60 and
// 90 m (none on the first tower's stretch) and then one every 80 to 130 m, fewer higher up, none inside; in the
// towers the first has none and the second has her. Pictures.
import { launch, GAME, OUT, begin } from './lib.mjs';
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
// A round with her above the start; the game's own clock stopped, nobody else about, the prince waiting where he
// is (nothing touches him). `__run(until, max)` steps the world until she is in that state.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(async () => {
    const w = window.game.world, pl = w.player;
    window.game.update = () => {};
    const { spawnNear } = await import('/src/dev.js');
    w.level.nextPowerY = 1e9; w.level.nextApprenticeY = 1e9;
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.apprenticeSaid = false;
    pl.frozen = true;
    spawnNear(w, 'apprentice');
    const e = w.enemies.find((q) => q.kind === 'apprentice');
    window.__a = e;
    window.__state = () => ({ state: e.state, x: Math.round(e.x), y: Math.round(e.y - e.baseY), dir: e.dir, hurtful: e.hurtful, dead: e.dead, alive: e.alive, hearts: pl.hearts, suns: w.suns, stomps: w.stomps });
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e); w.pickups.length = 0; } return window.__state(); };
    window.__run = (until, max = 12) => { let t = 0; for (; t < max && e.state !== until && e.alive && !e.dead; t += 1 / 120) window.__step(1 / 120); return { ...window.__state(), t: +t.toFixed(2) }; };
    // he flies into her from below (0) or comes down on her hat (1)
    window.__onto = (from) => { pl.frozen = false; pl.invuln = 0; pl.vx = 0; pl.setState(from ? 'falling' : 'jumping'); let n = 0; const h = pl.hearts, dead = e.dead; while (pl.hearts === h && e.dead === dead && n++ < 40) { pl.x = e.x; pl.y = from ? e.y + 8 : e.y - 150; pl.prevY = pl.y + (from ? 4 : -4); pl.vy = from ? -300 : 300; w.update(1 / 120); } pl.frozen = true; pl.landedOn = null; return window.__state(); };
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/apprentice_${name}.png` }); };

{
  const page = await open('at=70&spawn=apprentice');
  await start(page);
  const first = await page.evaluate(() => window.__state());
  const peek = await page.evaluate(() => { const a = window.__run('peek', 2); window.__step(0.5); return { a, b: window.__state(), said: window.game.world.toasts.map((t) => t.text) }; });
  check('she waits outside the picture; the prince within reach, she peeks in at the edge and it is said who she is; not yet a danger', first.state === 'wait' && Math.abs(first.x) > 384 && peek.a.state === 'peek' && Math.abs(peek.b.x) < 384 && Math.abs(peek.b.x) > 300 && !peek.b.hurtful && peek.said.some((t) => /apprentice/i.test(t)), { first, peek });
  await shot(page, '1_peek');
  const fly = await page.evaluate(() => {
    window.__run('fly', 2);
    const e = window.__a; let lo = 1e9, hi = -1e9, x0 = e.x, t = 0, hurt = true;
    while (e.state === 'fly' && t < 6) { window.__step(1 / 120); t += 1 / 120; if (e.state === 'fly') { lo = Math.min(lo, e.y - e.baseY); hi = Math.max(hi, e.y - e.baseY); hurt = hurt && e.hurtful; } }
    return { ...window.__state(), took: +t.toFixed(2), speed: Math.round(Math.abs(e.x - x0) / t), swing: Math.round(hi - lo), hurt };
  });
  check('she crosses at 170 px/s, up and down by a metre, a danger all the way, and flies into the far trunk: dazed and harmless', fly.state === 'dazed' && Math.abs(fly.x) === 262 && fly.speed > 155 && fly.speed < 185 && fly.swing > 80 && fly.swing < 130 && fly.hurt && !fly.hurtful, fly);
  await page.evaluate(() => window.__step(0.3));
  await shot(page, '2_bonk');
  const dazed = await page.evaluate(() => window.__onto(0));
  check('dazed, flying into her is nothing', dazed.state === 'dazed' && dazed.hearts === fly.hearts && !dazed.dead, dazed);
  const off = await page.evaluate(() => { const a = window.__run('leave', 3); window.__step(0.3); const touch = window.__onto(0); const d = window.__run('none', 6); return { a, touch, d }; });
  check('then she has had enough: off the way she came, up and away, harmless, and gone', off.a.state === 'leave' && off.a.dir === -fly.dir && !off.a.hurtful && off.touch.hearts === fly.hearts && !off.d.alive, off);
  await page.close();
}
{
  const page = await open('at=70&spawn=apprentice');
  await start(page);
  await page.evaluate(() => { window.__run('fly', 3); window.__step(1.1); });
  await shot(page, '3_fly');
  const hit = await page.evaluate(() => { const was = window.__state(); return { was, now: window.__onto(0) }; });
  check('flying, she costs a heart', hit.now.hearts === hit.was.hearts - 1 && !hit.now.dead, hit);
  const pogo = await page.evaluate(() => { const was = window.__state(); const now = window.__onto(1); return { was, now, up: window.game.world.player.vy > 0 }; });
  await page.evaluate(() => { const w = window.game.world; for (let i = 0; i < 24; i++) w.update(1 / 120); });
  await shot(page, '4_tumble');
  check('a pogo on her hat sends her tumbling', pogo.now.dead && pogo.now.stomps === pogo.was.stomps + 1 && pogo.now.hearts === pogo.was.hearts, pogo);
  await page.close();
}
{
  const page = await open('at=70&spawn=apprentice');
  await start(page);
  const punch = await page.evaluate(() => { window.__run('dazed', 8); window.__step(0.2); const w = window.game.world, pl = w.player, e = window.__a, was = window.__state(); pl.frozen = false; pl.shield = 1; let n = 0; while (!e.dead && n++ < 40) { pl.x = e.x; pl.y = e.y - 150; pl.prevY = pl.y - 4; pl.vy = 300; pl.shield = 1; w.update(1 / 120); } return { was, now: window.__state() }; });
  check('the boost sends her tumbling too, dazed as she is: three suns', punch.was.state === 'dazed' && punch.now.dead && punch.now.suns === punch.was.suns + 3 && punch.now.hearts === punch.was.hearts, punch);
  await page.close();
}
{
  const page = await open('at=3600&spawn=apprentice');      // (the endless tower's trees end at 3405 m, Rapunzel's sixth balcony: journey.js)
  await start(page);
  const sky = await page.evaluate(() => { window.__run('fly', 3); const e = window.__a; let t = 0, turned = 0, dir = e.dir, far = 0, states = new Set(); while (e.alive && t < 20) { window.__step(1 / 120); t += 1 / 120; states.add(e.state); far = Math.max(far, Math.abs(e.x)); if (e.dir !== dir) { turned++; dir = e.dir; } } return { alive: e.alive, turned, far: Math.round(far), states: [...states], t: +t.toFixed(1) }; });
  check('above the trees she bumps into nothing: across, and gone', !sky.alive && sky.turned === 0 && sky.far > 480 && !sky.states.includes('dazed') && sky.t < 7, sky);
  await page.close();
}

// --- the plan ---
// On the endless tower's journey (journey.js) nobody but crows lives in its first chapter and nobody of the witch's
// in its second: she comes with the rainy wood, the second of the third chapter, at 720 m, after its quiet beginning
// (flow.js `wave`), and is rarer where a wood gives her a smaller share (0.4 to 1). The trees she flies into end at
// 3405 m, Rapunzel's sixth balcony. `journey=0` is the tower by its height, as it was.
const planOf = async (query, upTo) => {
  const page = await open(query);
  const plan = await page.evaluate((upTo) => {
    const w = window.game.world, out = [];
    w.level.gates = false;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      w.reset(seed, 'outside');
      w.level.nextFlockY = w.level.nextCutY = Infinity;      // (built ahead of a prince who is not there, their plans would never be done)
      const first = w.level.nextApprenticeY;
      for (let y = 4000; y <= upTo; y += 4000) w.level.generateUpTo(y);
      const all = w.enemies.filter((e) => e.kind === 'apprentice');
      out.push({ first: Math.round(first / 100), ys: all.map((e) => Math.round(e.baseY / 100)).sort((a, b) => a - b), sides: all.map((e) => e.side), bonk: all.filter((e) => e.trunks).map((e) => Math.round(e.baseY / 100)), free: all.filter((e) => !e.trunks).map((e) => Math.round(e.baseY / 100)) });
    }
    w.reset(1, 'inside'); w.level.generateUpTo(60000);
    const inside = w.enemies.filter((e) => e.kind === 'apprentice').length;
    w.level.gates = true; w.reset(1, 'outside');
    return { out, inside, journey: w.journey };
  }, upTo);
  await page.close();
  return plan;
};
{
  const plan = await planOf('place=outside&rapunzel=0&doors=0', 380000);
  const gaps = plan.out.flatMap((o) => o.ys.slice(1).map((y, i) => y - o.ys[i]));
  check('the endless tower outside: none in its first two chapters, the first with the rainy wood (after its quiet beginning, at 465 to 490 m), then one every 80 to 130 m by the wood\'s share of her and fewer higher up; none inside; from either side; trunks to fly into as long as there are trees (to 3300 m at the least), none above them (from 3405 m)',
    plan.journey && plan.out.every((o) => o.first >= 60 && o.first <= 90 && o.ys[0] >= 465 && o.ys[0] < 490 && o.ys.length >= 10 && o.ys.length <= 34 && o.bonk.every((m) => m < 3405) && o.free.every((m) => m > 3300) && o.bonk.length >= 8) && plan.out.some((o) => o.free.length > 0)
      && Math.min(...gaps) >= 80 && Math.max(...gaps) < 400 && plan.inside === 0 && plan.out.some((o) => o.sides.includes(-1)) && plan.out.some((o) => o.sides.includes(1)),
    { first: plan.out.map((o) => o.first), ys: plan.out.map((o) => o.ys.join(' ')), free: plan.out.map((o) => o.free.join(' ')), gaps: [Math.min(...gaps), Math.max(...gaps)], inside: plan.inside });
}
{
  const plan = await planOf('place=outside&rapunzel=0&doors=0&journey=0', 60000);
  const gaps = plan.out.flatMap((o) => o.ys.slice(1).map((y, i) => y - o.ys[i]));
  check('the tower by its height (`?journey=0`): the first due between 60 and 90 m (she comes after a rest and the next stretch\'s quiet beginning at the latest), then one every 80 to 130 m and fewer higher up; trunks only below 440 m',
    !plan.journey && plan.out.every((o) => o.first >= 60 && o.first <= 90 && o.ys[0] >= o.first && o.ys[0] < o.first + 36 && o.ys.length >= 3 && o.ys.length <= 7 && o.bonk.every((m) => m < 440) && o.free.every((m) => m >= 440)) && Math.min(...gaps) >= 80 && Math.max(...gaps) < 300,
    { first: plan.out.map((o) => o.first), ys: plan.out.map((o) => o.ys.join(' ')), gaps: [Math.min(...gaps), Math.max(...gaps)] });
}
for (const [tower, want] of [[1, 0], [2, 1]]) {
  const page = await open(`stages=1${tower > 1 ? '&tower=' + tower : ''}`);
  await begin(page);
  const got = await page.evaluate(() => {
    const w = window.game.world;
    window.game.update = () => {};
    const st = w.level.stage;
    w.level.nextFlockY = w.level.nextCutY = Infinity;
    w.level.generateUpTo(st.from + 9000);
    return { stage: st.key, tower: st.tower + 1, n: w.enemies.filter((e) => e.kind === 'apprentice').length };
  });
  check(tower === 1 ? 'the first tower has no apprentice' : 'the second tower has her', got.tower === tower && (want ? got.n >= 1 : got.n === 0), got);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
