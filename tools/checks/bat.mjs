// The endless tower's bat (web/src/flow.js `bat`, enemies.js Bat), in the browser, the world stepped by hand. It
// bit in the moment it let go, and that was nearly all it did: the prince was at its roost then, at the top of
// his jump on the way onto its ledge. Now it wakes as ever (a squeak, a "!"), lets go and drops clear of its roost,
// down and to the side away from him, biting nobody; its pass begins where the drop ends, and it bites only once
// it has been clear of him. So a prince at its roost loses no heart when it lets go, and one it swoops at is
// bitten no sooner than the wake, the drop and the way to him take (one who stays at its roost is bitten by the
// pass, a good second after the squeak). Dropping or swooping it can be come down on, and the boost knocks it out. By the old rules (FLOW.bat off, FLOW.on false, a tower's stage) it swoops
// from its roost at once and bites at once. Pictures.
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
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/bat_${name}.png` }); };
// A round begun with a bat in it, the game's own clock stopped; the world is stepped by hand with nobody in it
// but the bat, under its ledge, the camera held on it.
const stage = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  return page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    window.game.update = () => {};
    const w = window.game.world, pl = w.player;
    w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity; w.nextWitchY = Infinity;
    const b = w.enemies.find((q) => q.kind === 'bat'), pf = b.platform;
    window.__FLOW = FLOW; window.__b = b;
    window.__pin = pf.y - 560;
    window.__step = (s) => {
      for (let t = 0; t < s - 1e-9; t += 1 / 120) {
        w.update(1 / 120);
        w.enemies = w.enemies.filter((q) => q === b); w.platforms = w.platforms.filter((q) => q === pf); w.pickups.length = 0; w.toasts.length = 0; w.fields.length = 0;
        w.cam.y = window.__pin; w.cam.target = window.__pin; w.cam.maxY = window.__pin;
      }
    };
    // the bat asleep at its roost, rested, the prince far off; then the prince put somewhere
    window.__calm = () => {
      pl.frozen = true; pl.landedOn = null; pl.carried = null; pl.heldBy = null; pl.invuln = 0; pl.shield = 0; pl.power = null; pl.hearts = 3; pl.vx = 0; pl.vy = 0;
      pl.x = b.roostX > 0 ? -340 : 340; pl.y = pf.y + 1400; pl.prevY = pl.y; pl.setState('jumping');
      b.dead = false; b.alive = true; b.state = 'hang'; b.stateT = 0; b.rest = 0; b.hurtful = false; b.spin = 0;
      if (!w.enemies.includes(b)) w.enemies.push(b);
      window.__step(2 / 120);
    };
    // `dx`: px beside the roost; `up`: his middle above the bat's
    window.__put = (dx, up, vy, held) => {
      pl.landedOn = null; pl.frozen = !!held; pl.invuln = 0; pl.hearts = 3;
      pl.x = b.roostX + dx; pl.y = b.roostY + up - 110; pl.prevY = pl.y; pl.vx = 0; pl.vy = vy || 0; pl.setState(vy < 0 ? 'falling' : 'jumping');
    };
    window.__read = () => ({ state: b.state, t: +b.stateT.toFixed(2), hurtful: b.hurtful, dead: b.dead, x: Math.round(b.x - b.roostX), y: Math.round(b.y - b.roostY), hearts: pl.hearts, vy: Math.round(pl.vy), prince: pl.state });
    // step until `until()` or `max` seconds; the time it took
    window.__till = (until, max) => { let n = 0; while (!until() && n < max * 120) { window.__step(1 / 120); n++; } return +(n / 120).toFixed(2); };
    window.__calm();
    return { flow: w.flow, rule: FLOW.bat, kind: pf.kind, inside: !!w.place.inside, hearing: Math.round(b.hearing) };
  });
};

for (const place of ['inside', 'outside']) {
  const page = await open(place === 'inside' ? 'place=inside&at=150&spawn=bat' : 'at=150&spawn=bat&weather=clear');
  const st = await stage(page);
  if (place === 'inside') check('the endless tower\'s bat has the rule: it drops clear before it swoops (flow.js `bat`)', st.flow && st.rule && st.rule.drop >= 0.2 && st.rule.fall >= 60 && st.rule.back >= 40, st);

  // at its roost when it lets go
  const roost = await page.evaluate(() => {
    const o = {}, b = window.__b, pl = window.game.world.player, F = window.__FLOW.bat, read = window.__read;
    window.__calm(); window.__put(20, 30, 0, true);                      // his middle at the bat, held there
    window.__step(2 / 120); o.woke = read();
    o.wake = window.__till(() => b.state !== 'wake', 1);
    o.letGo = read();
    let least = 3; const path = [];
    for (let i = 0; i < Math.round(F.drop * 120); i++) { window.__step(1 / 120); least = Math.min(least, pl.hearts); if (b.state === 'drop') path.push([b.x - b.roostX, b.y - b.roostY, b.hurtful]); }
    o.dropEnd = read(); o.dropped = path.length ? path[path.length - 1].map((v) => typeof v === 'number' ? Math.round(v) : v) : null;
    o.bitInDrop = path.some((q) => q[2]); o.side = b.side;
    window.__step(0.25); o.after = read(); o.least = Math.min(least, pl.hearts);
    return o;
  });
  check(`${place}: he at its roost, it wakes with a squeak for 0.45 s and then drops (not a swoop), ${place === 'inside' ? 'down and aside' : 'likewise'}, biting nobody`, roost.woke.state === 'wake' && Math.abs(roost.wake - 0.45) < 0.03 && roost.letGo.state === 'drop' && !roost.bitInDrop && roost.dropEnd.state === 'swoop' && roost.dropped && Math.abs(roost.dropped[1] + st.rule.fall) < 12 && Math.abs(Math.abs(roost.dropped[0]) - st.rule.back) < 8, roost);
  check(`${place}: and he loses no heart, held at its roost through the wake, the drop and a quarter of a second of its pass`, roost.least === 3 && roost.after.hearts === 3, { least: roost.least, after: roost.after });
  if (place === 'inside') {
    await page.evaluate(() => { const b = window.__b, pl = window.game.world.player; window.__calm(); window.__put(20, 30, 0, true); window.__till(() => b.state === 'drop', 1); window.__step(0.2); });
    await shot(page, '1_drop');
  }

  // the pass: at a prince who stays where he is, beside and below the roost
  const pass = await page.evaluate(() => {
    const o = {}, b = window.__b, pl = window.game.world.player, F = window.__FLOW.bat, read = window.__read;
    const side = b.roostX > 0 ? -1 : 1;
    window.__calm(); window.__put(side * 150, -90, 0, false); pl.frozen = false;
    // (not frozen: the world asks its meeting rule; he is held in place by hand)
    const hold = () => { pl.x = b.roostX + side * 150; pl.y = b.roostY - 90 - 110; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0; pl.landedOn = null; };
    let t = 0, armedAt = null, hitAt = null, state = [];
    while (t < 3 && hitAt == null) { hold(); window.__step(1 / 120); t += 1 / 120; if (b.hurtful && armedAt == null) armedAt = +t.toFixed(2); if (pl.hearts < 3) hitAt = +t.toFixed(2); if (!state.length || state[state.length - 1] !== b.state) state.push(b.state); }
    o.armedAt = armedAt; o.hitAt = hitAt; o.states = state.join(' '); o.dropSide = b.side; o.princeSide = side; o.read = read();
    return o;
  });
  check(`${place}: its pass is at him: it drops to the side away from him, bites only once clear of him, and takes his heart no sooner than the wake, the drop and the way to him`, pass.dropSide === -pass.princeSide && pass.hitAt != null && pass.hitAt >= 0.45 + st.rule.drop + 0.1 && pass.armedAt >= 0.45 + st.rule.drop - 0.02 && /wake drop swoop/.test(pass.states), pass);
  if (place === 'inside') {
    await page.evaluate(() => { const b = window.__b, pl = window.game.world.player; const side = b.roostX > 0 ? -1 : 1; window.__calm(); window.__put(side * 150, -90, 0, true); window.__till(() => b.state === 'swoop', 2); window.__step(0.12); });
    await shot(page, '2_pass');
  }

  // from above, and the boost
  const win = await page.evaluate(() => {
    const o = {}, b = window.__b, pl = window.game.world.player, read = window.__read;
    // come down on it as it drops
    window.__calm(); window.__put(20, 30, 0, true); window.__till(() => b.state === 'drop', 1);
    window.__put(b.x - b.roostX, (b.y - b.roostY) + 150, -500); window.__till(() => b.dead || pl.hearts < 3, 0.6);
    o.dropPogo = read();
    // the boost through it as it drops
    window.__calm(); window.__put(20, 30, 0, true); window.__till(() => b.state === 'drop', 1);
    window.__put(b.x - b.roostX, (b.y - b.roostY) - 120, 900); pl.shield = 0.5; window.__till(() => b.dead || pl.hearts < 3, 0.6);
    o.dropBoost = read(); pl.shield = 0;
    // come down on it in its pass
    const side = b.roostX > 0 ? -1 : 1;
    window.__calm(); window.__put(side * 150, -90, 0, true); window.__till(() => b.state === 'swoop' && b.hurtful, 2);
    window.__put(b.x - b.roostX, (b.y - b.roostY) + 150, -500);
    let n = 0; while (!b.dead && pl.hearts === 3 && n++ < 60) { pl.x = b.x; window.__step(1 / 120); }
    o.passPogo = read();
    return o;
  });
  check(`${place}: come down on, dropping or in its pass, it is beaten and he is thrown up; the boost knocks it out as it drops`, win.dropPogo.dead && win.dropPogo.hearts === 3 && win.dropPogo.vy > 1000 && win.dropBoost.dead && win.dropBoost.hearts === 3 && win.passPogo.dead && win.passPogo.hearts === 3, win);

  // nobody there: it goes back to its roost
  const home = await page.evaluate(() => {
    const o = {}, b = window.__b, pl = window.game.world.player, read = window.__read;
    window.__calm(); window.__put(20, 30, 0, true); window.__till(() => b.state === 'drop', 1);
    pl.x = b.roostX > 0 ? -340 : 340; pl.y = b.platform.y + 1400; pl.prevY = pl.y;
    o.took = window.__till(() => b.state === 'hang', 4); o.read = read(); o.rest = +b.rest.toFixed(1);
    return o;
  });
  check(`${place}: its pass done, it flies back to its roost, hangs, bites nobody and rests`, home.read.state === 'hang' && !home.read.hurtful && home.read.x === 0 && home.read.y === 0 && home.rest >= 2, home);

  // the old rules
  const old = await page.evaluate(() => {
    const o = {}, F = window.__FLOW, rule = F.bat, b = window.__b, pl = window.game.world.player, read = window.__read;
    F.bat = null;
    window.__calm(); window.__put(20, 30, 0, false);
    const hold = () => { pl.x = b.roostX + 20; pl.y = b.roostY + 30 - 110; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0; pl.landedOn = null; };
    let t = 0, hitAt = null, states = [];
    while (t < 1.2 && hitAt == null) { hold(); window.__step(1 / 120); t += 1 / 120; if (pl.hearts < 3) hitAt = +t.toFixed(2); if (!states.length || states[states.length - 1] !== b.state) states.push(b.state); }
    o.bat = { hitAt, states: states.join(' '), soft: b.soft };
    F.bat = rule; F.on = false;
    window.__calm(); window.__put(20, 30, 0, false);
    t = 0; hitAt = null; states = [];
    while (t < 1.2 && hitAt == null) { hold(); window.__step(1 / 120); t += 1 / 120; if (pl.hearts < 3) hitAt = +t.toFixed(2); if (!states.length || states[states.length - 1] !== b.state) states.push(b.state); }
    o.off = { hitAt, states: states.join(' '), flow: window.game.world.flow };
    F.on = true;
    // the same held prince by the rule: the heart is taken by the pass, if he is still there when it comes
    window.__calm(); window.__put(20, 30, 0, false);
    t = 0; hitAt = null;
    while (t < 2 && hitAt == null) { hold(); window.__step(1 / 120); t += 1 / 120; if (pl.hearts < 3) hitAt = +t.toFixed(2); }
    o.rule = { hitAt, state: b.state };
    return o;
  });
  check(`${place}: by the old rules (FLOW.bat off, FLOW.on false) it swoops from its roost at once and bites him there in the moment it lets go; by the rule one who stays there is bitten by the pass, after the wake, the drop and its way back to him`, old.bat.hitAt != null && old.bat.hitAt <= 0.5 && !/drop/.test(old.bat.states) && !old.bat.soft && old.off.hitAt != null && old.off.hitAt <= 0.5 && old.off.flow === false && old.rule.hitAt != null && old.rule.hitAt >= 0.45 + st.rule.drop + 0.08 && old.rule.hitAt >= old.bat.hitAt + 0.35, old);
  await page.close();
}

// --- a tower's stage keeps the old bat ---
{
  const page = await open('tower=2');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const tower = await page.evaluate(async () => {
    const E = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player;
    const pf = { x: 0, y: pl.y + 200, left: -120, right: 120, side: 'L', landable: true, alive: true };
    const b = new E.Bat(pf, 0, 0);
    b.rest = 0;
    const was = w.started; w.started = true;
    let states = [];
    for (let i = 0; i < 90; i++) { b.update(1 / 120, w); if (!states.length || states[states.length - 1] !== b.state) states.push(b.state); }
    w.started = was;
    return { route: !!w.route, flow: w.flow, soft: b.soft, states: states.join(' '), hurtful: b.hurtful };
  });
  check('a tower\'s stages keep the old bat: from the wake straight into the swoop, biting', tower.route && tower.flow === false && tower.soft === false && /wake swoop/.test(tower.states) && !/drop/.test(tower.states) && tower.hurtful, tower);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
