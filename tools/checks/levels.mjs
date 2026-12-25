// The endless climb builds up level by level (web/src/journey.js: the table of levels and `from`; Simon,
// 2026-12-15), in the browser. What the table promises is looked for in what is built:
//  - built ahead on fixed seeds (?rapunzel=0, the plan would end at her balcony): in the first level nobody, nothing
//    to take but suns and hearts, no short, crumbling or stub branch; every creature of a row's `debut` not before
//    its stretch (the rest before it is where one goes over into the other), no stretch with more than two kinds
//    never met before; every thing of `from` (lantern, the power-ups, short and dry branches, stubs, the door, the
//    magpie, the apprentice, the flock, the scissors) not under its height
//  - the tower's wall of a round: in the first level bare bricks (no section with a skin or a growth, nothing by
//    the storey), and every skin, growth and fixture first where a row of the table names it, not before
//  - the first level cannot be lost: a fall there takes no life (the good fairy brings him back, "Try again!"),
//    the boost is not his (none in the HUD's count, a landing fills none), and on her first balcony Rapunzel gives it
//  - as the app starts, the opening story told first (the round's world is not the first one built): the same
//  - pictures of the first three levels
// The measure of how it plays is tools/census.mjs (the bots, stretch by stretch).
import { launch, begin, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&ctl=1&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
// What is laid under `top` px in the world as it stands, by kind: the lowest height of each (px).
const laid = `(w, top) => {
  const first = {}, seen = (k, y) => { if (y < top && (first[k] == null || y < first[k])) first[k] = y; };
  for (const e of w.enemies) seen(e.kind, e.y);
  for (const p of w.pickups) seen(p.kind === 'power' ? 'power:' + p.power : p.kind, p.y);
  for (const p of w.platforms) { if (p.kind === 'gate') seen('gate', p.y); if (p.dry) seen('dry', p.y); if (p.len === 'short' || p.len === 'stub') seen(p.len, p.y); }
  return first;
}`;

{
  const page = await open('rapunzel=0');
  const r = await page.evaluate(async (laidSrc) => {
    const laid = eval(laidSrc), w = window.game.world;
    const { JOURNEY, debutTable } = await import('/src/journey.js');
    const L = JOURNEY.stretch, TOP = JOURNEY.woods.length * L, first = {};
    for (let seed = 1; seed <= 12; seed++) {
      w.reset(seed, 'outside');
      w.level.generateUpTo(TOP + 2000);
      const f = laid(w, TOP);
      for (const k in f) if (first[k] == null || f[k] < first[k]) first[k] = f[k];
    }
    const debut = {};
    JOURNEY.woods.forEach((row, k) => { for (const kind of row.debut || []) if (debut[kind] == null) debut[kind] = k * L; });
    return { first, debut, from: JOURNEY.from, L, rest: JOURNEY.rest, rows: JOURNEY.woods.length };
  }, laid);
  const m = (y) => (y == null ? null : Math.round(y / 100)), F = r.first, low = Object.keys(F).filter((k) => F[k] < r.from.fall && k !== 'sun' && k !== 'heart');
  check('the first level: nobody, nothing to take but suns and hearts, no short, dry or stub branch', low.length === 0, { low: low.map((k) => [k, m(F[k])]) });
  // (the window guard and the gargoyle stand on the tower's own layer: their height is right only with the picture
  // there, and nobody climbs here; that they come at all is looked for)
  const early = Object.keys(r.debut).filter((k) => k !== 'grabber' && k !== 'gargoyle' && F[k] != null && F[k] < r.debut[k] - r.rest);
  check('every creature not before the stretch it comes in at', early.length === 0 && Object.keys(r.debut).every((k) => F[k] != null), { early: early.map((k) => [k, m(F[k]), m(r.debut[k])]), first: Object.keys(r.debut).map((k) => [k, m(F[k])]) });
  const per = {};
  for (const k of Object.keys(r.debut)) { const s = Math.floor(Math.max(0, F[k] + r.rest) / r.L); per[s] = (per[s] || 0) + 1; }
  check('no stretch with more than two creatures never met before', Object.values(per).every((n) => n <= 2), per);
  const things = { lantern: 'lantern', 'power:spring': 'spring', 'power:feather': 'feather', 'power:magnet': 'magnet', 'power:star': 'star', 'power:cloak': 'cloak', short: 'short', dry: 'dry', stub: 'stub', gate: 'gate', magpie: 'magpie', apprentice: 'apprentice', flock: 'flock', scissors: 'cut' };
  const under = Object.keys(things).filter((k) => F[k] != null && F[k] < r.from[things[k]]);
  check('every thing of `from` not under its height', under.length === 0, { under: under.map((k) => [k, m(F[k]), m(r.from[things[k]])]), first: Object.keys(things).map((k) => [k, m(F[k])]) });

  // the wall of this round
  const wall = await page.evaluate(async () => {
    const w = window.game.world, plan = w.bg.wallNow;
    const { JOURNEY } = await import('/src/journey.js');
    const { TILE_H } = await import('/src/art/tiles.js');
    const { PARALLAX_TOWER } = await import('/src/config.js');
    const { WINDOW_FIRST, WINDOW_STOREY } = await import('/src/windows.js');
    const L = JOURNEY.stretch, TOP = JOURNEY.woods.length * L, named = {}, first = {}, name = (k, y) => { if (named[k] == null) named[k] = y; }, see = (k, y) => { if (first[k] == null) first[k] = y; };
    JOURNEY.woods.forEach((row, i) => {
      const W = row.wall || {}, y = i * L;
      for (const part of ['skin', 'growth']) { if (W.fixed && W.fixed[part]) name(W.fixed[part], y); for (const k of Object.keys(W[part] || {})) if (k !== 'plain' && k !== 'none') name(k, y); }
      if (!W.bare) for (const part of ['hung', 'course', 'edge']) if (W[part]) for (const k of Object.keys(W[part].w)) name(k, y);
      if (!W.bare && W.marks !== false) name('mark', y);
    });
    plan.planUpTo(Math.ceil(TOP * PARALLAX_TOWER / TILE_H));
    for (const s of plan.sections) { const y = s.from * TILE_H / PARALLAX_TOWER; if (s.from < 10 || y >= TOP) continue; if (s.skin) see(s.skin, y); if (s.growth) see(s.growth, y); }
    const storeys = Math.floor((TOP * PARALLAX_TOWER - WINDOW_FIRST) / WINDOW_STOREY);
    for (let i = 0; i < storeys; i++) {
      const y = (WINDOW_FIRST + i * WINDOW_STOREY) / PARALLAX_TOWER;
      for (const f of ['hungAt', 'courseAt', 'edgeAt']) { const c = plan[f](i); if (c) see(c.kind, y); }
      if (plan.markAt(i)) see('mark', y);
    }
    return { named, first, fall: JOURNEY.from.fall, L };
  });
  const lowWall = Object.keys(wall.first).filter((k) => wall.first[k] < wall.fall);
  check('the first level\'s wall: bare bricks, nothing grown on it, hung on it or standing out from it', lowWall.length === 0, { low: lowWall.map((k) => [k, m(wall.first[k])]) });
  // (a run by the storey is rolled at its first storey and may reach a few storeys into the stretch above)
  const soon = Object.keys(wall.first).filter((k) => wall.named[k] == null || wall.first[k] < wall.named[k]);
  check('every skin, growth and fixture of the wall first where a row of the table names it', soon.length === 0, { soon: soon.map((k) => [k, m(wall.first[k]), m(wall.named[k])]), first: Object.keys(wall.first).map((k) => [k, m(wall.first[k])]) });
  await page.close();
}

// The first level cannot be lost, the boost is Rapunzel's gift.
{
  const page = await open('lives=3');
  await begin(page);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(async () => {
    const w = window.game.world, pl = w.player, step = (n) => { for (let i = 0; i < n; i++) w.update(1 / 60); };
    const out = { journey: !!w.journey, boost0: w.hasBoost, charge0: pl.boost, free0: w.freeFall, lives0: w.lives, toasts: [] };
    { const say = w.toast.bind(w); w.toast = (text, ...rest) => { out.toasts.push(text); return say(text, ...rest); }; }
    // a few landings: none of them fills the boost
    step(400);
    out.charge1 = pl.boost; out.m1 = Math.round(pl.maxY / 100);
    // a fall out of the picture
    pl.x = 0; pl.y = w.cam.y - 300; pl.prevY = pl.y; pl.vy = -900; pl.landedOn = null; pl.setState('falling');
    step(240);
    out.held = w.held; out.livesAfter = w.lives; out.chargeHeld = pl.boost;
    if (w.held) { for (let i = 0; i < 300 && !w.fairyWaits; i++) w.update(1 / 60); w.fairyLetGo(); step(30); }
    out.on = !w.held && pl.alive; out.chargeAfter = pl.boost;
    // onto her balcony
    w.level.generateUpTo(9000);
    const bw = w.platforms.find((q) => q.kind === 'bower');
    out.bower = bw ? Math.round(bw.y / 100) : null;
    if (bw) { pl.x = bw.x; pl.y = bw.y + 60; pl.prevY = pl.y; pl.vy = -50; pl.vx = 0; pl.setState('falling'); w.cam.y = pl.y - 520; w.cam.target = w.cam.y; step(60); }
    out.tops = w.tops; out.gift = w.topGift; out.boostAfter = w.hasBoost; out.chargeTop = pl.boost; out.livesTop = w.lives;
    return out;
  });
  check('the first level: the boost is not his, a landing fills none', r.journey && !r.boost0 && r.charge0 === 0 && r.charge1 === 0 && r.m1 < 80, r);
  check('a fall in it costs no life: the good fairy brings him back, "Try again!"', r.free0 && r.held && r.livesAfter === r.lives0 && r.toasts.includes('Try again!') && r.on && r.chargeAfter === 0, { held: r.held, lives: [r.lives0, r.livesAfter], toasts: r.toasts, on: r.on, charge: r.chargeAfter });
  check('on her first balcony Rapunzel gives the boost: his from there, full', r.bower > 70 && r.bower < 90 && r.tops === 1 && r.gift && r.gift.boost && r.boostAfter && r.chargeTop === 3 && r.livesTop === r.lives0, { bower: r.bower, tops: r.tops, gift: r.gift, boost: r.boostAfter, charge: r.chargeTop });
  await page.close();
}

// As the app starts (it tells the opening story at every start, story.js STORY.again): the story's own world is
// built before the round's. The story is skipped, PLAY and CLIMB, a few seconds of the round, and what is laid in
// the first level is looked at as the round lays it. (2026-12-15: a value kept for the whole game was set by
// whichever world was built last, and in the app the quiet start was gone; no check began as the app does.)
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/?splash=0&fx=off&music=0`);
  await page.evaluate(() => localStorage.setItem('bouncealot.web.v1', JSON.stringify({ origin: 1, story: 1, storyAt: Date.now(), ctl: 1, learned: 1 })));
  await page.goto(`${GAME}/?story=1&fx=off&music=0`);
  await page.waitForFunction(() => window.game && window.game.gfx && window.game.mode === 'intro', null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  for (let i = 0; i < 40 && (await page.evaluate(() => window.game.mode)) !== 'title'; i++) { await page.mouse.click(195, 420); await page.waitForTimeout(500); }
  const told = await page.evaluate(() => window.game.mode === 'title');
  await page.waitForTimeout(400);
  await begin(page, 40000);
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async (laidSrc) => {
    const laid = eval(laidSrc), w = window.game.world;
    const { JOURNEY } = await import('/src/journey.js');
    w.update(1 / 120);
    w.level.generateUpTo(JOURNEY.from.fall);
    const f = laid(w, JOURNEY.from.fall);
    return { journey: !!w.journey, boost: w.hasBoost, charge: w.player.boost, low: Object.keys(f).filter((k) => k !== 'sun' && k !== 'heart'), top: w.level.top && Math.round(w.level.top.due / 100) };
  }, laid);
  check('as the app starts, the opening story told first: the first level is as harmless, her balcony due at 75 m', told && r.journey && !r.boost && r.charge === 0 && r.low.length === 0 && r.top === 75, { told, ...r });
  await page.close();
}

// pictures: the first three levels
for (const [m, name] of [[40, '1'], [130, '2'], [300, '3']]) {
  const page = await open(`at=${m}`);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/level_${name}.png` });
  await page.close();
}

await browser.close();
if (errors.length) { failed++; console.log('ERRORS: ' + [...new Set(errors)].slice(0, 5).join(' | ')); }
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
