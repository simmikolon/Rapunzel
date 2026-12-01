// The snapping plant (web/src/enemies.js Snapper), in the browser, the world stepped by hand. With
// ?place=inside&room=greenhouse&spawn=snapper one stands in its pot on the next ledge above the prince. It keeps a
// beat: shut, it stirs (the telegraph), it is open, it snaps shut. Shut and stirring it is harmless, and coming
// down on it is a spring, higher than a pogo, with no pogo counted; the first bounce is burped a sun, the next is
// not. Open, it bites whoever comes down on it. The boost into an open one knocks it silly (the punch's three
// suns): then it is shut for four seconds and a spring. Under the cloak nobody is bitten. And the rule: only in
// the greenhouse, alone on a healthy ledge, in the pillar's half of one that is not long. Pictures.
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
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.snapSaid = false;
    spawnNear(w, 'snapper');
    const e = w.enemies.find((q) => q.kind === 'snapper');
    window.__e = e;
    window.__state = () => ({ state: e.state, hurtful: e.hurtful, hearts: pl.hearts, suns: w.suns, stomps: w.stomps });
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e); w.pickups.length = 0; } return window.__state(); };
    window.__away = () => { pl.frozen = true; pl.landedOn = null; pl.invuln = 0; pl.vx = 0; pl.power = null; pl.x = e.x + e.dir * 220; pl.y = e.platform.y + 300; pl.prevY = pl.y; };
    window.__until = (state, max = 6) => { let t = 0; while (e.state !== state && t < max) { window.__step(1 / 120); t += 1 / 120; } return +t.toFixed(2); };
    // he comes down on it; `hold`: the state it is held in while he does
    window.__onto = (hold) => { const h = pl.hearts; pl.frozen = false; pl.invuln = 0; pl.vx = 0; pl.vy = -300; pl.setState('falling'); let n = 0; while (pl.hearts === h && pl.vy <= 0 && n++ < 30) { if (hold) { e.state = hold; e.hurtful = hold === 'open'; e.stateT = 0.1; } pl.x = e.x; pl.y = e.top - 14; pl.prevY = pl.y + 4; pl.vy = -300; w.update(1 / 120); } const vy = Math.round(pl.vy); window.__away(); return { ...window.__state(), vy }; };
    window.__away();
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/snapper_${name}.png` }); };

{
  const page = await open('place=inside&room=greenhouse&at=50&spawn=snapper');
  await start(page);
  const first = await page.evaluate(() => { const e = window.__e, b = e.platform; return { len: b.len, dry: b.dry, room: window.game.world.level.zone(b.y).room, pillarHalf: b.len === 'long' || (e.x - b.x) * b.def.dir < 0 }; });
  check('in the greenhouse it stands on a healthy ledge, in the pillar\'s half of one that is not long', !first.dry && (first.len === 'long' || first.len === 'normal') && first.room === 'greenhouse' && first.pillarHalf, first);
  const beat = await page.evaluate(() => { window.__until('open'); window.__until('shut'); const a = window.__until('stir'), b = window.__until('open'), c = window.__until('shut'); return { shut: a, stir: b, open: c, said: window.game.world.snapSaid }; });
  check('it keeps a beat: shut 1.7 s, it stirs 0.4 s, open 1.2 s, and it is said what it is', Math.abs(beat.shut - 1.7) < 0.05 && Math.abs(beat.stir - 0.4) < 0.05 && Math.abs(beat.open - 1.2) < 0.05 && beat.said === true, beat);
  await page.evaluate(() => { window.__until('shut'); window.__step(0.3); });
  await shot(page, '1_shut');
  const spring = await page.evaluate(() => { const was = window.__state(); const a = window.__onto('shut'); const b = window.__onto('stir'); return { was, a, b }; });
  check('shut and stirring, coming down on it is a spring, higher than a pogo, no pogo counted; the first is burped a sun, the next is not',
    spring.a.vy > 2000 && spring.b.vy > 2000 && spring.a.suns === spring.was.suns + 1 && spring.b.suns === spring.a.suns && spring.b.hearts === spring.was.hearts && spring.b.stomps === spring.was.stomps, spring);
  await page.evaluate(() => { window.__until('stir'); window.__step(0.2); });
  await shot(page, '2_stir');
  await page.evaluate(() => { window.__until('open'); window.__step(0.3); });
  await shot(page, '3_open');
  const bite = await page.evaluate(() => { const was = window.__state(); return { was, now: window.__onto('open') }; });
  check('open, it bites whoever comes down on it', bite.now.hearts === bite.was.hearts - 1 && bite.now.vy <= 1500, bite);
  const cloak = await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__e, h = pl.hearts; pl.frozen = false; pl.invuln = 0; pl.setState('falling'); for (let n = 0; n < 12; n++) { pl.power = 'cloak'; pl.powerT = 9; e.state = 'open'; e.hurtful = true; e.stateT = 0.1; pl.x = e.x; pl.y = e.top - 20; pl.prevY = pl.y + 4; pl.vy = -300; w.update(1 / 120); } const now = pl.hearts; window.__away(); return [h, now]; });
  check('under the cloak nobody is bitten', cloak[0] === cloak[1], cloak);
  const punch = await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__e, was = window.__state(); pl.frozen = false; pl.invuln = 0; let n = 0; while (e.state !== 'dazed' && n++ < 30) { pl.shield = 1; e.state = e.state === 'dazed' ? 'dazed' : 'open'; e.hurtful = e.state === 'open'; pl.x = e.x; pl.y = e.y - 160; pl.prevY = pl.y - 4; pl.vy = 300; pl.setState('jumping'); w.update(1 / 120); } pl.shield = 0; window.__away(); const now = window.__state(); const a = window.__onto(null); const t = window.__until('shut', 6); return { was, now, spring: a.vy, back: t }; });
  await shot(page, '4_dazed');
  check('the boost into an open one knocks it silly: three suns, shut and a spring for four seconds', punch.now.state === 'dazed' && !punch.now.hurtful && punch.now.suns === punch.was.suns + 3 && punch.spring > 2000 && punch.back > 3 && punch.back < 4.1, punch);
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
      for (const e of w.enemies.filter((q) => q.kind === 'snapper')) {
        const b = e.platform, room = w.level.zone(b.y).room || w.level.zone(b.y).name;
        by[room] = (by[room] || 0) + 1;
        if (b.dry || (b.len !== 'normal' && b.len !== 'long') || (b.len === 'normal' && (e.x - b.x) * b.def.dir > 0) || w.enemies.some((q) => q !== e && q.platform === b)) bad.push({ seed, m: Math.round(b.y / 100), len: b.len });
      }
    }
    w.level.gates = true; w.level.vaults = true; w.reset(1, 'outside');
    return { by, per100m: +((by.greenhouse || 0) / N / 1.5).toFixed(2), bad };
  });
  check('only in the greenhouse, some to every 100 m of it; each alone on a healthy ledge, in the pillar\'s half of one that is not long', Object.keys(plan.by).join() === 'greenhouse' && plan.per100m >= 0.7 && plan.per100m < 5 && plan.bad.length === 0, plan);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
