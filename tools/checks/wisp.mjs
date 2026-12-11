// The will-o'-the-wisp (web/src/enemies.js Wisp), in the browser, the world stepped by hand. With ?spawn=wisp one
// hangs a few metres above the prince. Dozing it is small, stays about where it hangs, and is nothing to touch.
// The prince within reach, it wakes: a "!", it grows, it is said; half a second later it is after him, big, at a
// speed well under his, steering for where he is now, and burns: a heart, and then it has had its fun. After four
// and a half seconds it tires: small and harmless, back to where it hung, and after a rest it can wake again.
// A pogo puts it out, big or small, and so does the boost (three suns). Under the cloak it sees nobody and loses
// one it was after. Inside the tower it lights the wall, and where the lights are out it is a lamp. And the
// rule: outside none on the forest floor, some in the deep forest, fewer at the windows, none above the trees;
// inside none where the lights are on and some in every dark stretch. Pictures.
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
// A round with it above the start; the game's own clock stopped, nobody else about, the prince waiting in the air
// where he is put (`__at(dx, dy)`: from the wisp's home, his middle). `__step(s)` steps the world.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(async () => {
    const w = window.game.world, pl = w.player;
    window.game.update = () => {};
    const { spawnNear } = await import('/src/dev.js');
    w.level.nextPowerY = 1e9;
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.wispSaid = false;
    spawnNear(w, 'wisp');
    const e = w.enemies.find((q) => q.kind === 'wisp');
    window.__w = e;
    window.__state = () => ({ state: e.state, x: Math.round(e.x - e.homeX), y: Math.round(e.y - e.homeY), big: +e.big.toFixed(2), hurtful: e.hurtful, dead: e.dead, hearts: pl.hearts, suns: w.suns, stomps: w.stomps, d: Math.round(Math.hypot(pl.x - e.x, pl.y + 110 - e.y)) });
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e); w.pickups.length = 0; } return window.__state(); };
    window.__at = (dx, dy) => { pl.frozen = true; pl.landedOn = null; pl.invuln = 0; pl.vx = 0; pl.x = e.homeX + dx; pl.y = e.homeY + dy - 110; pl.prevY = pl.y; };
    // he is right on it, flying up into it (0) or coming down on it (1), until something happens
    window.__onto = (from) => { pl.frozen = false; pl.invuln = 0; pl.vx = 0; pl.setState(from ? 'falling' : 'jumping'); let n = 0; const h = pl.hearts, dead = e.dead; while (pl.hearts === h && e.dead === dead && n++ < 30) { pl.x = e.x; pl.y = from ? e.y + 6 : e.y - 140; pl.prevY = pl.y + (from ? 4 : -4); pl.vy = from ? -300 : 300; w.update(1 / 120); } pl.frozen = true; pl.landedOn = null; return window.__state(); };
    window.__at(0, -500);
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/wisp_${name}.png` }); };

{
  const page = await open('at=150&spawn=wisp');
  await start(page);
  const doze = await page.evaluate(() => { let far = 0, big = 0, s; for (let i = 0; i < 480; i++) { s = window.__step(1 / 120); far = Math.max(far, Math.hypot(s.x, s.y)); big = Math.max(big, s.big); } return { ...s, far: Math.round(far), big }; });
  check('dozing it is small, stays about where it hangs and is no danger', doze.state === 'doze' && doze.far < 40 && doze.big === 0 && !doze.hurtful, doze);
  await shot(page, '1_doze');
  const cloak = await page.evaluate(() => { const pl = window.game.world.player; window.__at(0, -200); let s; for (let i = 0; i < 60; i++) { pl.power = 'cloak'; pl.powerT = 9; s = window.__step(1 / 120); } const puzzled = window.__w.puzzled; pl.power = null; window.__at(0, -500); window.__step(0.1); return { state: s.state, puzzled }; });
  check('under the cloak it sees nobody', cloak.state === 'doze' && cloak.puzzled, cloak);
  const wake = await page.evaluate(() => { window.__at(60, -220); const a = window.__step(0.1), said = window.game.world.toasts.map((t) => t.text); const b = window.__step(0.3); return { a, b, said }; });
  check('the prince within reach: it wakes and grows, and it is said; not yet a danger', wake.a.state === 'notice' && wake.b.state === 'notice' && wake.b.big > 0.9 && !wake.b.hurtful && wake.said.some((t) => /wisp/i.test(t)), wake);
  await shot(page, '2_wake');
  const chase = await page.evaluate(() => {
    const e = window.__w; let s = window.__step(0.15); const d0 = s.d;
    let fastest = 0, x0 = e.x, y0 = e.y, t = 0;
    for (; t < 1; t += 1 / 120) { s = window.__step(1 / 120); fastest = Math.max(fastest, Math.hypot(e.x - x0, e.y - y0) * 120); x0 = e.x; y0 = e.y; }
    const d1 = s.d;
    window.__at(-240, 160); window.__step(1.2); const after = window.__state();      // he has moved: it turns after him
    return { state: s.state, hurtful: s.hurtful, d0, d1, fastest: Math.round(fastest), turnedTo: { x: after.x, y: after.y }, still: after.state };
  });
  check('it is after him, big and burning, at under 250 px/s, and turns after him when he moves', chase.state === 'chase' && chase.hurtful && chase.d1 < chase.d0 - 100 && chase.fastest < 250 && chase.fastest > 120 && chase.turnedTo.x < -40 && chase.still === 'chase', chase);
  await shot(page, '3_chase');
  const tired = await page.evaluate(() => { window.__step(2.4); const a = window.__step(0.3); window.__at(0, -500); const back = window.__step(2.8); const again = window.__step(0.4); return { a: { state: a.state, hurtful: a.hurtful, big: a.big }, back: { state: back.state, far: Math.round(Math.hypot(back.x, back.y)) }, again: again.state }; });
  check('after four and a half seconds it tires: small and harmless, on its way back to where it hung; then it dozes again', tired.a.state === 'tired' && !tired.a.hurtful && tired.a.big < 0.2 && tired.back.far < 120 && (tired.back.state === 'doze' || tired.again === 'doze'), tired);
  const burn = await page.evaluate(() => { window.__at(40, -200); window.__step(0.8); const was = window.__state(); const now = window.__onto(0); return { was, now }; });
  check('big, it burns: a heart, and then it has had its fun', burn.was.state === 'chase' && burn.now.hearts === burn.was.hearts - 1 && burn.now.state === 'tired' && !burn.now.hurtful, burn);
  const small = await page.evaluate(() => { const was = window.__state(); const now = window.__onto(0); return { was: was.hearts, now: now.hearts, state: now.state }; });
  check('small, it is nothing to touch', small.was === small.now && small.state === 'tired', small);
  const pogo = await page.evaluate(() => { const was = window.__state(); const now = window.__onto(1); return { was, now }; });
  await shot(page, '4_out');
  check('a pogo puts it out, small as it is', pogo.now.dead && pogo.now.stomps === pogo.was.stomps + 1 && pogo.now.hearts === pogo.was.hearts, pogo);
  await page.close();
}
{
  const page = await open('at=150&spawn=wisp');
  await start(page);
  const punch = await page.evaluate(() => { window.__at(40, -200); window.__step(0.9); const w = window.game.world, pl = w.player, e = window.__w, was = window.__state(); pl.frozen = false; let n = 0; while (!e.dead && n++ < 30) { pl.shield = 1; pl.x = e.x; pl.y = e.y - 140; pl.prevY = pl.y - 4; pl.vy = 300; w.update(1 / 120); } return { was, now: window.__state() }; });
  check('the boost puts it out too: three suns', punch.was.state === 'chase' && punch.now.dead && punch.now.suns === punch.was.suns + 3 && punch.now.hearts === punch.was.hearts, punch);
  await page.close();
}
{
  const page = await open('at=150&spawn=wisp');
  await start(page);
  const lost = await page.evaluate(() => { const pl = window.game.world.player; window.__at(40, -200); window.__step(0.9); const a = window.__state().state; pl.power = 'cloak'; pl.powerT = 9; const b = window.__step(0.1); pl.power = null; return { a, b: b.state }; });
  check('one it was after puts the cloak on: it loses him', lost.a === 'chase' && lost.b === 'tired', lost);
  await page.close();
}

// --- inside: it is a light ---
{
  const page = await open('place=inside&at=200&spawn=dark');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  const dark = await page.evaluate(async () => {
    const w = window.game.world, pl = w.player;
    window.game.update = () => {};
    w.level.nextPowerY = 1e9; w.pickups.length = 0; w.toasts.length = 0;
    // up into the dark stretch, to the first wisp the rule has put there
    w.level.generateUpTo(pl.y + 4000);
    const d = w.level.darks[0], wisps = w.enemies.filter((e) => e.kind === 'wisp').sort((a, b) => a.y - b.y), e = wisps[0];
    if (!e) return { wisps: 0, dark: d };
    w.enemies = [e];
    pl.frozen = true; pl.landedOn = null; pl.x = e.x > 0 ? -220 : 220; pl.y = e.y - 420; pl.prevY = pl.y;
    w.cam.y = pl.y - 520; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y;
    for (let i = 0; i < 30; i++) { w.update(1 / 120); w.enemies = [e]; }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));      // a frame is drawn: its light is in the room
    const glows = w.bg.interior.glows.filter((q) => q[3] === '#8ff5dc').length;
    return { wisps: wisps.length, in: e.y >= d.from && e.y <= d.to, darkness: +w.darkness.toFixed(2), state: e.state, glows };
  });
  await shot(page, '5_dark');
  check('inside it hangs where the lights are out, and lights the dark', dark.wisps >= 1 && dark.in && dark.darkness > 0.5 && dark.glows === 1, dark);
  await page.close();
}

// --- the rule ---
// (its own rule, by which the towers' stages go: the endless tower's casts, flow.js, say on top of it in which
// stretch it is met, and cast.mjs goes through those; `flow=0` is the tower without them)
{
  const page = await open('place=outside&flow=0');
  const plan = await page.evaluate(() => {
    const w = window.game.world, bands = { floor: 0, deep: 0, windows: 0, sky: 0 };
    w.level.gates = false;
    const N = 12;
    for (let seed = 1; seed <= N; seed++) {
      w.reset(seed, 'outside');
      w.level.nextFlockY = w.level.nextCutY = Infinity;      // (built ahead of a prince who is not there, their plans would never be done)
      w.level.generateUpTo(60000);
      for (const e of w.enemies.filter((q) => q.kind === 'wisp')) { const m = e.homeY / 100; bands[m < 120 ? 'floor' : m < 250 ? 'deep' : m < 400 ? 'windows' : 'sky']++; }
    }
    let lit = 0, inDark = 0, darkM = 0;
    for (let seed = 1; seed <= N; seed++) {
      w.reset(seed, 'inside');
      w.level.nextFlockY = Infinity; w.level.vaults = false;
      const ds = [];      // (the level forgets a dark stretch once it is far below)
      for (let y = 2000; y <= 60000; y += 2000) { w.level.generateUpTo(y); for (const d of w.level.darks) if (!ds.includes(d)) ds.push(d); }
      for (const d of ds) darkM += (Math.min(d.to, 60000) - d.from) / 100;
      for (const e of w.enemies.filter((q) => q.kind === 'wisp')) { if (ds.some((d) => e.homeY >= d.from && e.homeY <= d.to + 600)) inDark++; else lit++; }
    }
    w.level.gates = true; w.level.vaults = true; w.reset(1, 'outside');
    return { per100m: { floor: +(bands.floor / N / 1.2).toFixed(2), deep: +(bands.deep / N / 1.3).toFixed(2), windows: +(bands.windows / N / 1.5).toFixed(2), sky: +(bands.sky / N / 2).toFixed(2) }, inside: { lit, per100mOfDark: darkM ? +(inDark / darkM * 100).toFixed(1) : 0 } };
  });
  const r = plan.per100m;
  check('outside: none on the forest floor, some in the deep forest, fewer at the windows, none above the trees; inside: none where the lights are on, some in every dark stretch',
    r.floor === 0 && r.deep > 0.4 && r.windows > 0 && r.windows < r.deep && r.sky === 0 && plan.inside.lit === 0 && plan.inside.per100mOfDark > 2, plan);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
