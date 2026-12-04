// The good fairy and the endless climb's lives (web/src/fairy.js, world.js fairyRescue), in the browser, the
// world stepped by hand. An endless climb has three lives. He drops out of the picture: that costs one, and Lady
// Sparkalot comes: the treasury's bubble has him under the picture, he is himself again in it with all his hearts
// and the boost full, she flies in and keeps by it, and it lets him go over the lowest thing in the picture that
// will hold him: not a dry branch, not one somebody stands on. Nothing can touch him in the bubble nor for a
// moment after it; then it can. She says her word, the lives left are said, and she is gone. A last heart lost is
// a life too: the bubble has him in the air, and sinks to where it lets him go. The life she brings is his last:
// she says so. With none left the round is over, as it always was. `?lives=1` is a climb without her. In the
// towers a life lost is still the door, and in the treasury the bubble is still the room's own and costs nothing.
// The simulator: with three lives a run is the one-life run as far as that got, and goes on from there. Pictures.
import { launch, GAME, OUT, begin } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query, size = { width: 432, height: 768 }) => {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.gfx && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
// A round under way, the game's own clock stopped: `__step(s)` steps the world and says how things are,
// `__scene(rows)` clears the picture and builds what is to stand in it (heights above the picture's bottom edge),
// `__drop()` lets him fall out of it, `__lastHeart()` takes his last heart.
const start = async (page) => {
  await begin(page);
  await page.evaluate(async () => {
    const g = window.game, w = g.world, pl = w.player;
    const { Platform } = await import('/src/platforms.js');
    const { FAIRY } = await import('/src/fairy.js');
    window.FAIRY = FAIRY;
    g.update = () => {};
    w.level.nextPowerY = 1e9;
    window.__landed = [];
    const land = w.onPlayerLand.bind(w); w.onPlayerLand = (p, q) => { window.__landed.push(q); land(p, q); };
    window.__fairy = [];
    w.onFairy = (p, to, cause) => window.__fairy.push({ kind: to.kind, dry: to.dry, y: Math.round(to.y - w.cam.y), x: Math.round(to.x), cause });
    window.__state = () => ({ lives: w.lives, alive: pl.alive, carried: !!pl.carried, hearts: pl.hearts, boost: pl.boost, inv: +pl.invuln.toFixed(2), y: Math.round(pl.y - w.cam.y), x: Math.round(pl.x), over: w.over,
      fairy: w.fairy.phase, fx: Math.round(w.fairy.x), fy: Math.round(w.fairy.y - w.cam.y), line: w.fairy.line, toasts: w.toasts.map((t) => t.text), retry: !!(w.passage && w.passage.retry) });
    window.__step = (s) => { for (let t = 0; t < s - 1e-9; t += 1 / 120) w.update(1 / 120); return window.__state(); };
    window.__quiet = () => { w.enemies.length = 0; w.pickups.length = 0; w.fields.length = 0; };
    window.__scene = (rows) => {
      window.__quiet();
      w.platforms = w.platforms.filter((p) => p.kind === 'ground' || p.y > w.cam.top + 40);
      return rows.map(([kind, up, o]) => { const p = new Platform(kind, w.cam.y + up, o || {}); w.platforms.push(p); return p; });
    };
    window.__drop = (x = 150) => { pl.frozen = false; pl.invuln = 0; pl.x = x; pl.y = w.cam.y - 300; pl.prevY = pl.y; pl.vx = 0; pl.vy = -900; pl.landedOn = null; pl.setState('falling'); };
    window.__lastHeart = () => { pl.invuln = 0; pl.shield = 0; pl.hearts = 1; pl.hit({ x: pl.x + 10, kind: 'crow' }); };
    window.__foe = (x, y) => { const e = { kind: 'crow', alive: true, dead: false, hurtful: true, x, y, w: 60, h: 60, update() {}, draw() {}, get rect() { return { x: this.x - 30, y: this.y - 30, w: 60, h: 60 }; } }; w.enemies.push(e); return e; };
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/fairy_${name}.png` }); };

{
  const page = await open('at=150');
  await start(page);
  const first = await page.evaluate(() => { const w = window.game.world; window.__step(0.6); return { lives: w.lives, of: w.endlessLives, route: w.route, game: window.FAIRY.lives }; });
  check('an endless climb has three lives', first.lives === 3 && first.of === 3 && first.game === 3 && first.route === null, first);

  // --- a fall ---
  const fall = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    // a dry branch lowest, a branch somebody stands on, a branch that holds; a ribbon's row above
    const [dry, taken, good] = window.__scene([['branchL', 200, { dry: true }], ['branchR', 330], ['branchL', 520], ['branchR', 900]]);
    window.__foe(taken.x, taken.y + 40);
    pl.hearts = 1; pl.boost = 0;
    window.__drop(150);
    const died = window.__step(1 / 120);                  // out of the picture: a life is lost
    let s = died, n = 0;
    while (!s.carried && n++ < 60) s = window.__step(1 / 120);
    window.__good = good; window.__taken = taken; window.__dry = dry;
    return { died, taken: s, after: +(n / 120).toFixed(2), spot: window.__fairy[0], good: Math.round(good.y - w.cam.y), min: window.FAIRY.min };
  });
  check('he drops out of the picture: a life is lost, and in a moment the bubble has him, himself again, with all his hearts and the boost full',
    !fall.died.alive && fall.died.lives === 3 && fall.taken.carried && fall.taken.alive && fall.taken.lives === 2 && fall.taken.hearts === 3 && fall.taken.boost === 3 && fall.taken.y < 0 && fall.after < 0.4 && !fall.taken.over, fall);
  check('it is going to the lowest thing in the picture that will hold him: not the dry branch, not the one somebody stands on',
    fall.spot && fall.spot.kind === 'branchL' && !fall.spot.dry && fall.spot.y === fall.good && fall.spot.cause === 'fell' && fall.spot.y >= fall.min, fall.spot);
  check('Lady Sparkalot is said once', fall.taken.toasts.some((t) => /Sparkalot/.test(t)), fall.taken.toasts);
  const lead = await page.evaluate(() => window.__step(0.45));
  check('she flies in and keeps by the bubble, in the picture', lead.fairy === 'lead' && Math.abs(lead.fx) < 384 && lead.fy > 100 && lead.fy < 1300 && lead.carried, lead);
  await shot(page, '1_bubble');
  const safe = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__foe(pl.x, pl.y + 100);
    let s;
    for (let i = 0; i < 12; i++) { e.x = pl.x; e.y = pl.y + 100; s = window.__step(1 / 120); }
    w.enemies = w.enemies.filter((q) => q !== e);
    return s;
  });
  check('nothing can touch him in the bubble', safe.hearts === 3 && safe.carried && safe.alive, safe);
  await shot(page, '2_led');
  const down = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    let s = window.__state(), n = 0;
    while (s.carried && n++ < 480) s = window.__step(1 / 120);
    const let_go = { ...s, over: Math.round(pl.y - window.__good.y), dx: Math.round(pl.x - window.__good.x), after: +(n / 120).toFixed(2) };
    // right after it: somebody in his way takes no heart
    const e = window.__foe(pl.x, pl.y + 100);
    for (let i = 0; i < 6; i++) { e.x = pl.x; e.y = pl.y + 100; window.__step(1 / 120); }
    w.enemies = w.enemies.filter((q) => q !== e);
    const grace = window.__state();
    window.__landed.length = 0;
    n = 0;
    while (!window.__landed.length && n++ < 240) window.__step(1 / 120);
    return { let_go, grace, landedOn: window.__landed[0] === window.__good, grace_s: window.FAIRY.grace };
  });
  check('the bubble lets him go over it, and he lands on it', !down.let_go.carried && down.let_go.over > 100 && down.let_go.over < 140 && Math.abs(down.let_go.dx) < 12 && down.let_go.after < 4 && down.landedOn, down.let_go);
  check('nothing can touch him for a moment more', down.grace.hearts === 3 && down.let_go.inv > down.grace_s - 0.1 && down.let_go.inv <= down.grace_s, { inv: down.let_go.inv, hearts: down.grace.hearts });
  check('she says her word, and the lives left are said', down.let_go.fairy === 'stay' && down.let_go.line === "Don't give up!" && down.let_go.toasts.includes('2 lives left'), { fairy: down.let_go.fairy, line: down.let_go.line, toasts: down.let_go.toasts });
  await page.evaluate(() => window.__step(0.3));
  await shot(page, '3_word');
  const gone = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    let s = window.__state(), n = 0, went = false, kept = true;
    while (s.fairy !== 'off' && n++ < 720) { s = window.__step(1 / 120); if (s.fairy === 'go') went = true; if (s.fairy === 'stay' && s.fy < 150) kept = false; }
    // the grace is over: now a creature in his way costs a heart
    pl.invuln = 0;
    const e = window.__foe(pl.x, pl.y + 100);
    let h = pl.hearts; n = 0;
    while (pl.hearts === h && n++ < 30) { e.x = pl.x; e.y = pl.y + 100; window.__step(1 / 120); }
    w.enemies = w.enemies.filter((q) => q !== e);
    return { fairy: s.fairy, went, kept, after: +(n / 120).toFixed(2), hearts: pl.hearts, lives: w.lives };
  });
  check('she keeps in the picture while she speaks, flies off and is gone', gone.fairy === 'off' && gone.went && gone.kept, gone);
  check('and after that a creature costs a heart again', gone.hearts === 2 && gone.lives === 2, gone);

  // --- a last heart ---
  const caught = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    window.__quiet();
    // (he is hit low in the picture, so that it does not climb with him; the lowest branch is under where he tumbles)
    const [low] = window.__scene([['branchR', 165], ['branchL', 700]]);
    pl.frozen = false; pl.x = -40; pl.y = w.cam.y + 400; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0; pl.setState('falling');
    window.__lastHeart();
    const hit = window.__state();
    let s = hit, n = 0;
    while (!s.carried && n++ < 240) s = window.__step(1 / 120);
    const taken = { ...s, after: +(n / 120).toFixed(2), above: Math.round(pl.y - low.y) };
    n = 0;
    while (s.carried && n++ < 480) s = window.__step(1 / 120);
    return { hit, taken, let_go: { ...s, over: Math.round(pl.y - low.y) }, spot: window.__fairy[1], catch: window.FAIRY.catch };
  });
  check('a last heart lost is a life: he tumbles, and the bubble has him in the air, with all his hearts',
    !caught.hit.alive && caught.hit.hearts === 0 && caught.taken.carried && Math.abs(caught.taken.after - caught.catch) < 0.05 && caught.taken.y > 0 && caught.taken.hearts === 3 && caught.taken.lives === 1 && caught.spot.cause === 'caught', { hit: caught.hit, taken: caught.taken });
  check('it sinks to the lowest thing that holds and lets him go there; the life she brings is his last, and she says so',
    caught.taken.above > 135 && !caught.let_go.carried && caught.let_go.over > 100 && caught.let_go.over < 140 && caught.let_go.line === 'Careful now!' && caught.let_go.toasts.includes('Last life!'), { above: caught.taken.above, let_go: caught.let_go });
  await page.evaluate(() => window.__step(0.25));
  await shot(page, '4_last_life');

  // --- and no more ---
  const end = await page.evaluate(() => {
    const w = window.game.world;
    window.__step(4);
    window.__quiet();
    window.__drop(-100);
    let s = window.__state(), n = 0;
    while (!s.over && n++ < 480) s = window.__step(1 / 120);
    return { ...s, after: +(n / 120).toFixed(2), spots: window.__fairy.length };
  });
  check('with none left a fall is the round\'s end, and nobody comes', end.over && !end.alive && end.lives === 1 && end.fairy === 'off' && end.spots === 2 && end.after < 1, end);
  await page.close();
}

// Where nothing better is in reach she takes what there is; a gate is never it.
{
  const page = await open('at=150');
  await start(page);
  const any = await page.evaluate(() => {
    const w = window.game.world;
    window.__step(0.6);
    window.__scene([['gate', 220, { side: 'L' }], ['branchL', 420, { dry: true }]]);
    window.__drop(0);
    let s = window.__state(), n = 0;
    while (!s.carried && n++ < 60) s = window.__step(1 / 120);
    return { s, spot: window.__fairy[0] };
  });
  check('with nothing better in the picture she takes the dry branch, and never a gate', any.s.carried && any.spot.kind === 'branchL' && any.spot.dry, any.spot);
  await page.close();
}

// Inside the tower, where the lights are out: she is a light, and so is the bubble.
{
  const page = await open('place=inside&at=200&spawn=dark');
  await start(page);
  const dark = await page.evaluate(() => {
    const w = window.game.world;
    let n = 0;
    while (w.darkness < 0.6 && n++ < 1500) window.__step(1 / 120);
    window.__quiet();
    window.__drop(100);
    let s = window.__state(); n = 0;
    while (!s.carried && n++ < 60) s = window.__step(1 / 120);
    s = window.__step(0.7);
    return { dark: +w.darkness.toFixed(2), s, spot: window.__fairy[0] };
  });
  check('inside, in the dark: she comes there too', dark.dark > 0.5 && dark.s.fairy === 'lead' && dark.s.lives === 2, dark);
  await shot(page, '5_dark');
  await page.close();
}

// Lord Springalot has his mum too.
{
  const page = await open('at=420&who=lord&weather=clear');
  await start(page);
  const lord = await page.evaluate(() => {
    const w = window.game.world;
    window.__step(0.6); window.__quiet(); window.__drop(-120);
    let s = window.__state(), n = 0;
    while (!s.carried && n++ < 60) s = window.__step(1 / 120);
    s = window.__step(0.8);
    return { who: w.who, s };
  });
  check('Lord Springalot is brought back as the prince is', lord.who === 'lord' && lord.s.lives === 2 && lord.s.fairy === 'lead' && lord.s.alive, lord);
  await shot(page, '6_lord');
  await page.close();
}

// ?lives=1: a climb without her.
{
  const page = await open('at=150&lives=1');
  await start(page);
  const one = await page.evaluate(() => {
    const w = window.game.world;
    window.__step(0.6); window.__quiet(); window.__drop(0);
    let s = window.__state(), n = 0;
    while (!s.over && n++ < 240) s = window.__step(1 / 120);
    return { of: w.endlessLives, s, spots: window.__fairy.length };
  });
  check('?lives=1: one life, and a fall is the end', one.of === 1 && one.s.over && one.s.fairy === 'off' && one.spots === 0, one);
  await page.close();
}

// In the towers a life lost is the door, as it was.
{
  const page = await open('tower=2');
  await start(page);
  const door = await page.evaluate(() => {
    const w = window.game.world;
    window.__step(1.5); window.__quiet(); window.__drop(0);
    let s = window.__state(), n = 0;
    while (!s.retry && !s.over && n++ < 240) s = window.__step(1 / 120);
    return { route: !!w.route, s, spots: window.__fairy.length };
  });
  check('in the towers a life lost leads back to the door, and she does not come', door.route && door.s.retry && door.s.lives === 2 && door.s.fairy === 'off' && door.spots === 0, door);
  await page.close();
}

// In the treasury the bubble is the room's own: it costs no life, and she does not come.
{
  const page = await open('place=inside&at=50&spawn=vault');
  await start(page);
  const vault = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    const gate = w.platforms.find((p) => p.kind === 'gate' && p.gold === 'in');
    if (!gate) return { gate: false };
    w.enterVault(gate);
    window.__step(0.5);
    pl.frozen = false; pl.y = w.cam.y - 300; pl.prevY = pl.y; pl.vy = -900; pl.landedOn = null; pl.setState('falling');
    let s = window.__state(), n = 0;
    while (!s.carried && n++ < 60) s = window.__step(1 / 120);
    return { gate: true, vault: !!w.vault, s, spots: window.__fairy.length };
  });
  check('in the treasury a fall is the room\'s own bubble: no life lost, no fairy', vault.gate && vault.vault && vault.s.carried && vault.s.lives === 3 && vault.s.fairy === 'off' && vault.spots === 0, vault);
  await page.close();
}

// The simulator: the tower is measured by one life; with three, a run is that run as far as it got and goes on.
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/dev/sim.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__simReady, null, { timeout: 15000 });
  const sim = await page.evaluate(async () => {
    const { runOne } = await import('/dev/sim.js');
    const rows = [];
    for (const seed of [5, 6, 7, 8]) {
      const one = runOne({ seed, skill: 'kid', policy: 'bold', cap: 900, gates: false }), def = runOne({ seed, skill: 'kid', policy: 'bold', cap: 900, gates: false, lives: 1 });
      const three = runOne({ seed, skill: 'kid', policy: 'bold', cap: 900, gates: false, lives: 3 });
      rows.push({ seed, one: one.height, cause: one.cause, same: def.height === one.height && def.time === one.time, three: three.height, firstLost: three.fairyAt[0], fairy: three.fairy, causes: three.fairyCauses });
    }
    const r = window.runSims({ runs: 3, skill: 'kid', policy: 'bold', cap: 300, seedBase: 5, gates: false, lives: 3 });
    const plain = window.formatReport(window.runSims({ runs: 2, skill: 'kid', policy: 'bold', cap: 200, seedBase: 5, gates: false }));
    return { rows, line: window.formatReport(r).split('\n').find((l) => /good fairy/.test(l)) || null, cfg: r.cfg, plainHasNone: !/fairy/.test(plain) };
  });
  const died = sim.rows.filter((r) => r.cause !== 'cap');
  check('the simulator: a run with one life is the run it always was, and with three it is that run as far as it got, and goes on',
    sim.rows.every((r) => r.same && r.three >= r.one) && died.length > 0 && died.every((r) => r.firstLost === r.one && r.fairy >= 1 && r.fairy <= 2), sim.rows);
  check('its report says what she did only when a run has lives', !!sim.line && sim.cfg.lives === 3 && sim.plainHasNone, { line: sim.line });
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
