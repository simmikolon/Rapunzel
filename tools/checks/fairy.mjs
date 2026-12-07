// The good fairy and a climb's lives (web/src/fairy.js, world.js fairyRescue and updateHeld), in the browser, the
// world stepped by hand. An endless climb has three lives, as a tower has. He drops out of the picture: that costs
// one, and Lady Sparkalot comes, and time stands still: no clock of the round runs and nothing of the tower moves.
// The treasury's bubble has him under the picture, he is himself again in it with all his hearts and the boost
// full, she flies in and keeps by it, and it waits under the lowest thing in the picture that will hold him (not a
// dry branch, not one somebody stands on, not one too low). She says her word, the lives left are said, and the
// picture says what to do: a boost. A press before she is ready is not kept, and she waits for as long as it
// takes. The boost bursts the bubble and throws him up, at no cost; nothing can touch him for a moment; he comes
// down on what the bubble waited under, and she is gone. A last heart lost is a life too: the bubble has him in
// the air. The life she brings is his last: she says so. With none left the round is over, as it always was.
// `?lives=1` is a climb without her. She comes in the towers too (and without her, FAIRY.towers off, or with
// nothing in the picture to hold him, a life lost there is the door, as it was). In the treasury the bubble is
// still the room's own and costs nothing. The simulator: with three lives a run is the one-life run as far as
// that got, and goes on from there; in the towers its bots are brought back, or go on from a door. Pictures.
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
// `__drop()` lets him fall out of it, `__lastHeart()` takes his last heart, `__boost()` presses the boost.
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
    window.__state = () => ({ lives: w.lives, alive: pl.alive, carried: !!pl.carried, held: w.held, hearts: pl.hearts, boost: pl.boost, inv: +pl.invuln.toFixed(2), y: Math.round(pl.y - w.cam.y), x: Math.round(pl.x), over: w.over,
      fairy: w.fairy.phase, fx: Math.round(w.fairy.x), fy: Math.round(w.fairy.y - w.cam.y), line: w.fairy.line, toasts: w.toasts.map((t) => t.text), retry: !!(w.passage && w.passage.retry) });
    window.__step = (s) => { for (let t = 0; t < s - 1e-9; t += 1 / 120) w.update(1 / 120); return window.__state(); };
    window.__quiet = () => { w.enemies.length = 0; w.pickups.length = 0; w.fields.length = 0; };
    window.__scene = (rows) => {
      window.__quiet();
      w.platforms = w.platforms.filter((p) => p.kind === 'ground' || p.y > w.cam.top + 40);
      return rows.map(([kind, up, o]) => { const p = new Platform(kind, w.cam.y + up, o || {}); w.platforms.push(p); return p; });
    };
    window.__drop = (x = 150) => { pl.frozen = false; pl.invuln = 0; pl.x = x; pl.y = w.cam.y - 300; pl.prevY = pl.y; pl.vx = 0; pl.vy = -900; pl.landedOn = null; pl.setState('falling'); };
    window.__boost = () => { w.input.boostQueued = 1; };      // (the boost's key, or its button)
    window.__lastHeart = () => { pl.invuln = 0; pl.shield = 0; pl.hearts = 1; pl.hit({ x: pl.x + 10, kind: 'crow' }); };
    window.__foe = (x, y) => { const e = { kind: 'crow', alive: true, dead: false, hurtful: true, x, y, w: 60, h: 60, updates: 0, update() { this.updates++; }, draw() {}, get rect() { return { x: this.x - 30, y: this.y - 30, w: 60, h: 60 }; } }; w.enemies.push(e); return e; };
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
    // a branch that holds but is too low, a dry one, one somebody stands on, one that holds; another above
    const [low, dry, taken, good] = window.__scene([['branchR', 300], ['branchL', 620, { dry: true }], ['branchR', 760], ['branchL', 900], ['branchR', 1200]]);
    window.__foe(taken.x, taken.y + 40);
    pl.hearts = 1; pl.boost = 0;
    window.__drop(150);
    const died = window.__step(1 / 120);                  // out of the picture: a life is lost
    let s = died, n = 0;
    while (!s.carried && n++ < 60) s = window.__step(1 / 120);
    window.__good = good;
    return { died, taken: s, after: +(n / 120).toFixed(2), spot: window.__fairy[0], good: Math.round(good.y - w.cam.y), min: window.FAIRY.min };
  });
  check('he drops out of the picture: a life is lost, and in a moment the bubble has him, himself again, with all his hearts and the boost full',
    !fall.died.alive && fall.died.lives === 3 && fall.taken.carried && fall.taken.held && fall.taken.alive && fall.taken.lives === 2 && fall.taken.hearts === 3 && fall.taken.boost === 3 && fall.taken.y < 0 && fall.after < 0.4 && !fall.taken.over, fall);
  check('it is going under the lowest thing in the picture that will hold him: not the one too low, not the dry branch, not the one somebody stands on',
    fall.spot && fall.spot.kind === 'branchL' && !fall.spot.dry && fall.spot.y === fall.good && fall.spot.cause === 'fell' && fall.spot.y >= fall.min, fall.spot);
  check('Lady Sparkalot is said once', fall.taken.toasts.some((t) => /Sparkalot/.test(t)), fall.taken.toasts);
  const still = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__foe(pl.x, pl.y + 100);
    const was = { time: w.time, t: w.tally.t, cam: w.cam.y, plats: w.platforms.length, toast: w.toasts[0] && w.toasts[0].life, clock: w.clock };
    let s;
    for (let i = 0; i < 54; i++) { e.x = pl.x; e.y = pl.y + 100; s = window.__step(1 / 120); }
    const now = { time: w.time, t: w.tally.t, cam: w.cam.y, plats: w.platforms.length, toast: w.toasts[0] && w.toasts[0].life, clock: w.clock };
    const moved = e.updates;
    w.enemies = w.enemies.filter((q) => q !== e);
    return { was, now, moved, s };
  });
  check('time stands still: the round\'s clocks, the picture and whoever is about; he, she and what is said go on',
    still.now.time === still.was.time && still.now.t === still.was.t && still.now.cam === still.was.cam && still.now.plats === still.was.plats && still.moved === 0 && still.now.toast < still.was.toast && still.now.clock > still.was.clock + 0.4
    && still.s.hearts === 3 && still.s.carried, { was: still.was, now: still.now, moved: still.moved });
  check('she flies in and keeps by the bubble, in the picture', still.s.fairy === 'lead' && Math.abs(still.s.fx) < 384 && still.s.fy > 100 && still.s.fy < 1300, still.s);
  await shot(page, '1_bubble');
  const wait = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    let s = window.__state(), n = 0;
    while (s.fairy !== 'wait' && n++ < 480) s = window.__step(1 / 120);
    const there = { ...s, under: Math.round(window.__good.y - pl.y), dx: Math.round(pl.x - window.__good.x), after: +(n / 120).toFixed(2), hint: w.hint, waits: w.fairyWaits };
    // a thumb that was still hammering as she came: not kept
    window.__boost();
    const early = window.__step(1 / 120);
    const on = window.__step(window.FAIRY.ready + 0.1);
    const long = window.__step(6);
    return { there, early, on: { ...on, waits: w.fairyWaits }, long: { ...long, hint: w.hint, waits: w.fairyWaits, time: w.time }, under: window.FAIRY.under };
  });
  check('the bubble waits under it, she says her word, the lives left are said, and the picture says: boost',
    wait.there.carried && wait.there.held && Math.abs(wait.there.under - wait.under) < 3 && Math.abs(wait.there.dx) < 12 && wait.there.after < 4
    && wait.there.line === "Don't give up!" && wait.there.toasts.includes('2 lives left') && wait.there.hint === 'go', wait.there);
  check('a press before she is ready is not kept, and she waits for as long as it takes',
    !wait.there.waits && wait.early.held && wait.on.held && wait.on.waits && wait.long.held && wait.long.carried && wait.long.fairy === 'wait' && wait.long.hint === 'go' && wait.long.hearts === 3, { early: wait.early.held, on: wait.on.held, long: wait.long });
  await shot(page, '2_waits');
  const off = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, t0 = w.time;
    window.__boost();
    const s = window.__step(1 / 120);
    const let_go = { ...s, vy: Math.round(pl.vy), state: pl.state, shield: +pl.shield.toFixed(2) };
    // right after it: somebody in his way takes no heart (the boost's shield would knock him away: without it, too)
    pl.shield = 0;
    const e = window.__foe(pl.x, pl.y + 100);
    for (let i = 0; i < 6; i++) { e.x = pl.x; e.y = pl.y + 100; window.__step(1 / 120); }
    w.enemies = w.enemies.filter((q) => q !== e);
    const grace = window.__state();
    let_go.moving = w.time > t0 + 0.04;
    return { let_go, grace, grace_s: window.FAIRY.grace };
  });
  check('a boost bursts the bubble and throws him up, and it costs him none; the tower goes on',
    !off.let_go.carried && !off.let_go.held && off.let_go.vy > 1400 && off.let_go.boost === 3 && off.let_go.state === 'boosting' && off.let_go.shield > 0.4 && off.let_go.moving && off.let_go.fairy === 'stay', off.let_go);
  check('nothing can touch him for a moment more', off.grace.hearts === 3 && off.let_go.inv > off.grace_s - 0.1 && off.let_go.inv <= off.grace_s, { inv: off.let_go.inv, hearts: off.grace.hearts });
  await page.evaluate(() => window.__step(0.1));
  await shot(page, '3_off');
  const down = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    window.__landed.length = 0;
    let n = 0, top = -1e9;
    while (!window.__landed.length && n++ < 360) { window.__step(1 / 120); top = Math.max(top, pl.y - window.__good.y); }
    return { landedOn: window.__landed[0] === window.__good, top: Math.round(top), inPicture: Math.round(window.__good.y - w.cam.y), after: +(n / 120).toFixed(2), lives: w.lives };
  });
  check('he goes up through what the bubble waited under and, doing nothing, comes down on it, in the picture', down.landedOn && down.top > 150 && down.inPicture > 120 && down.lives === 2, down);
  const gone = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    let s = window.__state(), n = 0;
    while (s.fairy !== 'off' && n++ < 720) s = window.__step(1 / 120);
    // the grace is over: now a creature in his way costs a heart
    pl.invuln = 0; pl.shield = 0;
    const e = window.__foe(pl.x, pl.y + 100);
    let h = pl.hearts; n = 0;
    while (pl.hearts === h && n++ < 30) { e.x = pl.x; e.y = pl.y + 100; window.__step(1 / 120); }
    w.enemies = w.enemies.filter((q) => q !== e);
    return { fairy: s.fairy, after: +(n / 120).toFixed(2), hearts: pl.hearts, lives: w.lives, hint: w.hint };
  });
  check('she is gone, and after that a creature costs a heart again', gone.fairy === 'off' && gone.hearts === 2 && gone.lives === 2 && gone.hint === null, gone);

  // --- a last heart ---
  const caught = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    window.__quiet();
    // (he is hit low in the picture, so that it does not climb with him)
    const [, high] = window.__scene([['branchR', 165], ['branchL', 700]]);
    pl.frozen = false; pl.x = -40; pl.y = w.cam.y + 400; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0; pl.setState('falling');
    window.__lastHeart();
    const hit = window.__state();
    let s = hit, n = 0;
    while (!s.carried && n++ < 240) s = window.__step(1 / 120);
    const taken = { ...s, after: +(n / 120).toFixed(2) };
    n = 0;
    while (s.fairy !== 'wait' && n++ < 480) s = window.__step(1 / 120);
    const there = { ...s, under: Math.round(high.y - pl.y) };
    window.__step(window.FAIRY.ready + 0.1);
    window.__high = high;
    return { hit, taken, there, spot: window.__fairy[1], catch: window.FAIRY.catch, under: window.FAIRY.under };
  });
  check('a last heart lost is a life: he tumbles, and the bubble has him in the air, with all his hearts',
    !caught.hit.alive && caught.hit.hearts === 0 && caught.taken.carried && caught.taken.held && Math.abs(caught.taken.after - caught.catch) < 0.05 && caught.taken.y > 0 && caught.taken.hearts === 3 && caught.taken.lives === 1 && caught.spot.cause === 'caught', { hit: caught.hit, taken: caught.taken });
  check('it waits under the lowest thing that holds; the life she brings is his last, and she says so',
    caught.there.held && Math.abs(caught.there.under - caught.under) < 3 && caught.there.line === 'Careful now!' && caught.there.toasts.includes('Last life!'), caught.there);
  await shot(page, '4_last_life');

  // --- and no more ---
  const end = await page.evaluate(() => {
    const w = window.game.world;
    window.__boost();
    window.__landed.length = 0;
    let s = window.__step(1 / 120), n = 0;
    while (!window.__landed.length && n++ < 360) s = window.__step(1 / 120);
    const on = window.__landed[0] === window.__high;
    window.__step(3);
    window.__quiet();
    window.__drop(-100);
    s = window.__state(); n = 0;
    while (!s.over && n++ < 480) s = window.__step(1 / 120);
    return { ...s, on, after: +(n / 120).toFixed(2), spots: window.__fairy.length };
  });
  check('with none left a fall is the round\'s end, and nobody comes', end.on && end.over && !end.alive && end.lives === 1 && !end.held && end.fairy === 'off' && end.spots === 2 && end.after < 1, end);
  await page.close();
}

// Where nothing better is in reach she takes what there is; a gate is never it.
{
  const page = await open('at=150');
  await start(page);
  const any = await page.evaluate(() => {
    const w = window.game.world;
    window.__step(0.6);
    window.__scene([['gate', 640, { side: 'L' }], ['branchL', 820, { dry: true }]]);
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
    while (s.fairy !== 'wait' && n++ < 600) s = window.__step(1 / 120);
    s = window.__step(0.5);
    return { dark: +w.darkness.toFixed(2), s, spot: window.__fairy[0] };
  });
  check('inside, in the dark: she comes there too', dark.dark > 0.5 && dark.s.fairy === 'wait' && dark.s.held && dark.s.lives === 2, dark);
  await shot(page, '5_dark');
  await page.close();
}

// Lord Springalot has his mum too: a tap, and none of his rocket's tank.
{
  const page = await open('at=420&who=lord&weather=clear');
  await start(page);
  const lord = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    window.__step(0.6); window.__quiet(); window.__drop(-120);
    let s = window.__state(), n = 0;
    while (s.fairy !== 'wait' && n++ < 600) s = window.__step(1 / 120);
    s = window.__step(window.FAIRY.ready + 0.2);
    window.__lordWaits = { ...s, hint: w.hint };
    return { who: w.who, s: window.__lordWaits };
  });
  await shot(page, '6_lord');
  const lordOff = await page.evaluate(() => {
    const pl = window.game.world.player;
    window.__boost();
    const s = window.__step(1 / 120);
    return { ...s, vy: Math.round(pl.vy), tank: pl.boost };
  });
  check('Lord Springalot is brought back as the prince is', lord.who === 'lord' && lord.s.lives === 2 && lord.s.fairy === 'wait' && lord.s.hint === 'go' && lord.s.alive && !lordOff.held && lordOff.vy > 1400 && lordOff.tank === 3, { lord: lord.s, off: lordOff });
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

// In the towers she comes too: no door, the stage goes on where he is.
{
  const page = await open('tower=2');
  await start(page);
  const tower = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    window.__step(1.5); window.__quiet();
    const stage = w.level.stage.n, cam = w.cam.y;
    window.__drop(0);
    let s = window.__state(), n = 0;
    while (!s.carried && !s.retry && !s.over && n++ < 240) s = window.__step(1 / 120);
    const taken = s;
    n = 0;
    while (s.fairy !== 'wait' && n++ < 600) s = window.__step(1 / 120);
    window.__step(window.FAIRY.ready + 0.1);
    window.__boost();
    const off = window.__step(1 / 120);
    return { route: !!w.route, towers: window.FAIRY.towers, taken, off, sameStage: w.level.stage.n === stage, sameCam: w.cam.y >= cam, spots: window.__fairy.length, retries: w.retries };
  });
  check('in the towers a life lost is hers too: the bubble, the wait, the boost, and the stage goes on where he is',
    tower.route && tower.towers && tower.taken.carried && tower.taken.held && !tower.taken.retry && tower.taken.lives === 2 && tower.spots === 1 && !tower.off.held && !tower.off.retry && tower.sameStage && tower.sameCam && tower.retries === 1, tower);
  await page.close();
}
// Without her there (FAIRY.towers off), and with nothing in the picture to hold him, it is the door, as it was.
{
  const page = await open('tower=2');
  await start(page);
  const door = await page.evaluate(() => {
    const w = window.game.world;
    window.FAIRY.towers = false;
    window.__step(1.5); window.__quiet(); window.__drop(0);
    let s = window.__state(), n = 0;
    while (!s.retry && !s.carried && !s.over && n++ < 240) s = window.__step(1 / 120);
    const without = { ...s, spots: window.__fairy.length };
    // (back at the door; now with her, and nothing in the picture)
    n = 0;
    while ((s.retry || !s.alive) && n++ < 600) s = window.__step(1 / 120);
    window.FAIRY.towers = true;
    window.__step(1.2);
    window.__scene([]);
    window.__drop(0);
    s = window.__state(); n = 0;
    while (!s.retry && !s.carried && !s.over && n++ < 240) s = window.__step(1 / 120);
    return { route: !!w.route, without, nothing: { ...s, spots: window.__fairy.length } };
  });
  check('without her in the towers a life lost leads back to the door, as it was; and so it does with nothing in the picture to hold him',
    door.route && door.without.retry && !door.without.held && door.without.lives === 2 && door.without.fairy === 'off' && door.without.spots === 0
    && door.nothing.retry && !door.nothing.held && door.nothing.lives === 1 && door.nothing.spots === 0, door);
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
// In the towers its bots are brought back by her, and without her go on from a door.
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/dev/sim.html?rapunzel=0`, { waitUntil: 'load' });      // (the tower without Rapunzel's balconies on the way: she gives lives too, rapunzel.mjs)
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
    const towers = window.runSims({ runs: 6, skill: 'kid', policy: 'cautious', cap: 260, seedBase: 1, stages: true });
    const doors = window.runSims({ runs: 6, skill: 'kid', policy: 'cautious', cap: 260, seedBase: 1, stages: true, tune: { fairy: { towers: false } } });
    const { FAIRY } = await import('/src/fairy.js');
    return { rows, line: window.formatReport(r).split('\n').find((l) => /good fairy/.test(l)) || null, cfg: r.cfg, plainHasNone: !/fairy/.test(plain),
      towers: { fairy: towers.fairy, doors: towers.retries, line: /good fairy/.test(window.formatReport(towers)) }, doors: { fairy: doors.fairy, doors: doors.retries, tune: doors.cfg.tune }, back: FAIRY.towers };
  });
  const died = sim.rows.filter((r) => r.cause !== 'cap');
  check('the simulator: a run with one life is the run it always was, and with three it is that run as far as it got, and goes on',
    sim.rows.every((r) => r.same && r.three >= r.one) && died.length > 0 && died.every((r) => r.firstLost === r.one && r.fairy >= 1 && r.fairy <= 2), sim.rows);
  check('its report says what she did only when a run has lives', !!sim.line && sim.cfg.lives === 3 && sim.plainHasNone, { line: sim.line });
  check('the simulator\'s towers: its bots are brought back by her and boost on; without her (tune) they go on from a door',
    sim.towers.fairy > 0 && sim.towers.doors === 0 && sim.towers.line && sim.doors.fairy === 0 && sim.doors.doors > 0 && sim.back === true, { towers: sim.towers, doors: sim.doors });
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
