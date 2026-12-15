// What can be come down on, and what a hit does to his jump, in the endless tower (web/src/flow.js `pogo` and
// `hurt`), in the browser. The world's meeting rules are asked by hand (world.collide, nothing moves): the
// prince is put on a creature coming down, or under it going up, and what became of his hearts, his jump and
// the creature is read. Whoever bites and had no head to land on is beaten by a pogo from above: the witch on
// her broom (thrown off her course, as by the boost), the witch with her scissors (and the braid is saved), a
// window guard's pike, thrust (he pulls it in) or only levelled (it goes back up), a flowerpot on its railing
// or in the air (shards), a flask in the air (it bursts). Each of them met from below costs a heart as before.
// Two keep their own rule: the hedgehog pricks from above too, and so does the snapping plant's open mouth.
// By the old rules (FLOW.on false, and `pogo` false by itself) each of the five costs a heart from above; a
// tower's stages and a visit with ?flow=0 have the old rules. The throw: a hit leaves him what he had of the
// way up and gives him a hop if he had less, and throws him aside at `hurt.side`; by the old rules it stops
// him in the air (a hop of 900) and throws him aside at 380. Pictures.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&prologue=0&music=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
// A round begun, the game's own clock stopped: the world is asked by hand from here on.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(() => { window.game.update = () => {}; });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/pogo_${name}.png` }); };
// The prince put on `e` (or at `at`) coming down, or under it going up, and the world asked what that is.
const tools = (page) => page.evaluate(async () => {
  const E = await import('/src/enemies.js');
  const { FLOW } = await import('/src/flow.js');
  const w = window.game.world, pl = w.player;
  w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity; w.nextWitchY = Infinity;
  window.__E = E; window.__FLOW = FLOW;
  window.__meet = (e, from, at, vy) => {
    w.enemies = [e]; w.pickups.length = 0;
    pl.frozen = false; pl.carried = null; pl.heldBy = null; pl.landedOn = null;
    pl.invuln = 0; pl.shield = 0; pl.power = null; pl.hearts = 3;
    pl.chain = 0;      // each meeting by itself: two in a row with no landing in between are a chain (chain.mjs)
    pl.x = at ? at.x : e.x; pl.vx = 0;
    const y = at ? at.y : e.y;
    if (from === 'above') { pl.y = y - 2; pl.vy = vy || -700; pl.setState('falling'); }
    else { pl.y = y - 120; pl.vy = vy || 700; pl.setState('jumping'); }
    pl.prevY = pl.y;
    w.collide();
    return { hearts: pl.hearts, vy: Math.round(pl.vy), vx: Math.round(pl.vx), state: pl.state };
  };
  // the five, each made anew where the prince is (a window guard is the round's own: __g)
  const here = () => ({ x: 0, y: pl.maxY + 300 });
  window.__make = {
    witch: () => { const e = new E.Witch(pl, -1, 1), p = here(); e.phase = 'dive'; e.x = p.x; e.y = p.y; e.vx = 0; e.vy = 0; return e; },
    scissors: () => { const p = here(), e = new E.Scissors(-1, p.y, p.y, pl); e.phase = 'approach'; e.hurtful = true; e.x = p.x; e.y = p.y; return e; },
    pot: (state) => { const p = here(), e = new E.Flowerpot({ x: p.x, y: p.y, side: 'R', alive: true, landable: true }); e.y = p.y; e.state = state; e.hurtful = state === 'fall'; return e; },
    flask: () => { const p = here(), e = new E.Flask(p.x, p.y, 0, 0, p.y - 2000); e.t = 1; return e; },
  };
  window.__pike = (state) => {
    const e = window.__g;
    e.state = state; e.stateT = 0.3; e.cooldown = 0; e.punishT = 0; e.aim = 0;
    if (state === 'grab') { e.ext = 1; e.ang = 0; e.hurtful = true; } else { e.ext = 0; e.ang = Math.PI / 2 * (1 - FLOW.grabber.level); e.hurtful = false; }
    e.x = (e.gripX + e.tipX) / 2;
    return { x: e.x, y: (e.gripY + e.tipY) / 2 };
  };
});

// --- the five, by the endless tower's rule and by the old ones ---
{
  const page = await open('at=260&spawn=grabber');
  await start(page);
  await tools(page);
  const rule = await page.evaluate(() => ({ flow: window.game.world.flow, pogo: window.game.world.pogo, set: window.__FLOW.pogo }));
  check('the endless tower has the rule: whoever bites can be come down on', rule.flow && rule.pogo && rule.set === true, rule);
  // the round's own window guard, stepped once so that he knows where his window is
  await page.evaluate(() => { const w = window.game.world, e = w.enemies.find((q) => q.kind === 'grabber'); window.__g = e; w.player.frozen = true; e.update(1 / 120, w); });

  const five = (page) => page.evaluate(() => {
    const M = window.__make, meet = window.__meet, o = {};
    let e;
    e = M.witch(); o.witchAbove = { ...meet(e, 'above'), phase: e.phase, thrown: !!e.deflected };
    e = M.witch(); o.witchBelow = { ...meet(e, 'below'), phase: e.phase, thrown: !!e.deflected };
    const w = window.game.world, cut = w.cutBraid; let cuts = 0; w.cutBraid = () => { cuts++; };
    e = M.scissors(); o.scissorsAbove = { ...meet(e, 'above'), phase: e.phase, thrown: !!e.deflected, aborted: !!e.aborted, cut: e.cut };
    e = M.scissors(); o.scissorsBelow = { ...meet(e, 'below'), phase: e.phase, thrown: !!e.deflected };
    w.cutBraid = cut; o.cuts = cuts;
    e = M.pot('sit'); o.potSits = { ...meet(e, 'above'), there: e.alive };
    e = M.pot('fall'); o.potFallsAbove = { ...meet(e, 'above'), there: e.alive };
    e = M.pot('fall'); o.potFallsBelow = { ...meet(e, 'below'), there: e.alive };
    e = M.flask(); o.flaskAbove = { ...meet(e, 'above'), there: e.alive };
    e = M.flask(); o.flaskBelow = { ...meet(e, 'below'), there: e.alive };
    const g = window.__g;
    let at = window.__pike('grab'); o.pikeThrustAbove = { ...meet(g, 'above', at), guard: g.state, punish: g.punishT, hurtful: g.hurtful };
    at = window.__pike('grab'); o.pikeThrustBelow = { ...meet(g, 'below', at), guard: g.state };
    at = window.__pike('peek'); o.pikeLevelAbove = { ...meet(g, 'above', at), guard: g.state, cooldown: g.cooldown, hurtful: g.hurtful };
    return o;
  });
  const up = (r) => r.hearts === 3 && r.vy === 1500 && r.state === 'jumping';      // a pogo: no heart, thrown up as off any head
  const hit = (r) => r.hearts === 2 && r.state === 'hurt';
  const now = await five(page);
  check('a pogo on the witch from above throws her off her course, as the boost does, and costs no heart', up(now.witchAbove) && now.witchAbove.phase === 'leave' && now.witchAbove.thrown, now.witchAbove);
  check('flown into from below she costs a heart as before', hit(now.witchBelow) && !now.witchBelow.thrown, now.witchBelow);
  check('a pogo on the witch with her scissors throws her off before the snip: the braid is saved', up(now.scissorsAbove) && now.scissorsAbove.thrown && now.scissorsAbove.aborted && !now.scissorsAbove.cut && now.cuts === 0, { ...now.scissorsAbove, cuts: now.cuts });
  check('from below she costs a heart as before', hit(now.scissorsBelow) && !now.scissorsBelow.thrown, now.scissorsBelow);
  check('a pogo on a window guard\'s pike while he thrusts: a clank, he pulls it in and keeps his head down', up(now.pikeThrustAbove) && now.pikeThrustAbove.guard === 'retract' && now.pikeThrustAbove.punish === 5 && !now.pikeThrustAbove.hurtful, now.pikeThrustAbove);
  check('the thrust pike met from below costs a heart as before', hit(now.pikeThrustBelow), now.pikeThrustBelow);
  check('a pogo on the pike while he only levels it: it goes back up and he waits five seconds', up(now.pikeLevelAbove) && now.pikeLevelAbove.guard === 'hidden' && now.pikeLevelAbove.cooldown === 5 && !now.pikeLevelAbove.hurtful, now.pikeLevelAbove);
  check('a pogo smashes a flowerpot, on its railing and in the air', up(now.potSits) && !now.potSits.there && up(now.potFallsAbove) && !now.potFallsAbove.there, { sits: now.potSits, falls: now.potFallsAbove });
  check('a falling pot from below costs a heart as before', hit(now.potFallsBelow) && !now.potFallsBelow.there, now.potFallsBelow);
  check('a pogo on a flask in the air bursts it', up(now.flaskAbove) && !now.flaskAbove.there, now.flaskAbove);
  check('a flask from below costs a heart as before', hit(now.flaskBelow) && !now.flaskBelow.there, now.flaskBelow);

  // pictures: the prince on the witch and on the pike, the world stepped a few frames on
  await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__make.witch();
    e.y = pl.y + 420; window.__meet(e, 'above');
    pl.frozen = false;
    for (let i = 0; i < 9; i++) { w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e); w.pickups.length = 0; }
    pl.frozen = true;
  });
  await shot(page, '1_witch');
  await page.evaluate(() => {
    const w = window.game.world, pl = w.player, g = window.__g;
    w.particles.items.length = 0;
    const at = window.__pike('grab'); window.__meet(g, 'above', at);
    w.cam.y = g.armY - 420; w.cam.target = w.cam.y;
    pl.frozen = false;
    for (let i = 0; i < 9; i++) { w.update(1 / 120); w.enemies = [g]; w.pickups.length = 0; }
    pl.frozen = true;
  });
  await shot(page, '2_pike');

  const old = await page.evaluate(() => { window.__FLOW.on = false; return { flow: window.game.world.flow, pogo: window.game.world.pogo }; });
  const was = await five(page);
  await page.evaluate(() => { window.__FLOW.on = true; });
  check('by the old rules (FLOW.on false) each of them costs a heart from above too, and a pot on its railing and a levelled pike are nothing', !old.flow && !old.pogo && hit(was.witchAbove) && hit(was.scissorsAbove) && hit(was.pikeThrustAbove) && hit(was.potFallsAbove) && hit(was.flaskAbove) && was.potSits.hearts === 3 && was.potSits.there && was.potSits.vy === -700 && was.pikeLevelAbove.hearts === 3 && was.pikeLevelAbove.vy === -700,
    { witch: was.witchAbove, scissors: was.scissorsAbove, pike: was.pikeThrustAbove, pot: was.potFallsAbove, flask: was.flaskAbove, potSits: was.potSits, pikeLevel: was.pikeLevelAbove });
  await page.evaluate(() => { window.__FLOW.pogo = false; });
  const off = await five(page);
  await page.evaluate(() => { window.__FLOW.pogo = true; });
  check('`pogo` false by itself is the old rule for the five', hit(off.witchAbove) && hit(off.scissorsAbove) && hit(off.pikeThrustAbove) && hit(off.potFallsAbove) && hit(off.flaskAbove), { witch: off.witchAbove, pike: off.pikeThrustAbove });

  // --- the throw ---
  const thrown = await page.evaluate(() => {
    const F = window.__FLOW, M = window.__make, meet = window.__meet, o = { hurt: { ...F.hurt } };
    o.risingFast = meet(M.witch(), 'below', null, 1500);
    o.risingSlowly = meet(M.witch(), 'below', null, 300);
    const e = M.pot('fall'); e.x += 30; o.comingDown = meet(e, 'below', { x: e.x - 30, y: e.y }, -800);
    F.on = false;
    o.oldFast = meet(M.witch(), 'below', null, 1500);
    o.oldSlowly = meet(M.witch(), 'below', null, 300);
    F.on = true;
    return o;
  });
  check('a hit leaves him what he had of the way up (rising at 1500 he still is), and gives him a hop of 900 if he had less or was coming down', thrown.hurt.keep === 1 && thrown.risingFast.hearts === 2 && thrown.risingFast.vy === 1500 && thrown.risingSlowly.vy === thrown.hurt.hop && thrown.comingDown.vy === thrown.hurt.hop && thrown.hurt.hop === 900, thrown);
  check('it throws him aside less than it did (hurt.side, 380 by the old rules)', Math.abs(thrown.risingFast.vx) === thrown.hurt.side && thrown.hurt.side < 380 && Math.abs(thrown.comingDown.vx) === thrown.hurt.side && Math.abs(thrown.oldFast.vx) === 380, { now: thrown.risingFast.vx, down: thrown.comingDown.vx, old: thrown.oldFast.vx });
  check('by the old rules a hit stops him in the air: a hop of 900 whatever he had', thrown.oldFast.vy === 900 && thrown.oldSlowly.vy === 900 && thrown.oldFast.hearts === 2, { fast: thrown.oldFast, slowly: thrown.oldSlowly });
  await page.close();
}

// --- who keeps a rule of its own ---
{
  const page = await open('at=150&spawn=hedgehog');
  await start(page);
  await tools(page);
  const hog = await page.evaluate(() => {
    const w = window.game.world, e = w.enemies.find((q) => q.kind === 'hedgehog');
    e.state = 'walk';
    return { ...window.__meet(e, 'above'), state: e.state, pogo: w.pogo };
  });
  check('the hedgehog is not to be landed on, by this rule either: from above he costs a heart', hog.pogo && hog.hearts === 2 && hog.state !== 'over', hog);
  await page.close();
}
{
  const page = await open('place=inside&room=greenhouse&at=50&spawn=snapper');
  await start(page);
  await tools(page);
  const snap = await page.evaluate(() => {
    const w = window.game.world, e = w.enemies.find((q) => q.kind === 'snapper');
    e.state = 'open'; e.stateT = 0; e.hurtful = true;
    const open = window.__meet(e, 'above');
    e.state = 'shut'; e.stateT = 0; e.hurtful = false;
    const shut = window.__meet(e, 'above');
    return { open, shut, pogo: w.pogo };
  });
  check('nor is the snapping plant\'s open mouth: open it bites from above, shut it is a spring', snap.pogo && snap.open.hearts === 2 && snap.shut.hearts === 3 && snap.shut.vy > 1500, snap);
  await page.close();
}

// --- who has the old rules ---
{
  const page = await open('tower=2');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const tower = await page.evaluate(() => { const w = window.game.world; return { route: !!w.route, flow: w.flow, pogo: w.pogo }; });
  check('a tower\'s stages keep the old rules: no pogo on the five, and a hit\'s throw as it was', tower.route && tower.flow === false && tower.pogo === false, tower);
  await page.close();
}
{
  const page = await open('at=200&flow=0');
  await start(page);
  await tools(page);
  const off = await page.evaluate(() => {
    const w = window.game.world;
    const above = window.__meet(window.__make.witch(), 'above');
    const fast = window.__meet(window.__make.witch(), 'below', null, 1500);
    return { flow: w.flow, pogo: w.pogo, above, fast };
  });
  check('?flow=0 is a visit by the old rules: the witch costs a heart from above, and a hit stops him in the air', !off.flow && !off.pogo && off.above.hearts === 2 && off.fast.vy === 900 && Math.abs(off.fast.vx) === 380, off);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
