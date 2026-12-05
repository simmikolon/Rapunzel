// The endless tower's guard on his balcony or gallery (web/src/flow.js `guard`, enemies.js Guard, world.js
// meetGuard), in the browser, the world stepped by hand. His body hurts nobody: the prince goes up through the
// floor where he stands and loses no heart. He sees the prince from further below than he did, steps back and
// levels his halberd at him with a "!", turns with him, and holds it levelled; out of his sight for a while he
// stands down, and a prince under the cloak he does not see at all. The thrust comes when the prince is before
// the halberd at its height and no sooner than `windup` after the "!": up through the floor in front of him it
// costs a heart, and from the side. From above he wins: a pogo on the helmet beats the guard as ever, and the
// halberd, levelled, is thrust as he comes down on it and takes the pogo (a clank, no heart, and the guard has
// to gather himself for `parried` seconds). The boost knocks him out as he stands. The gallery's guard inside
// has the same rule. By the old rules (FLOW.guard off, FLOW.on false, a tower's stage) his body costs a heart
// and the thrust comes 0.35 s after the "!", wherever the prince is. Pictures.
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
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/guard_${name}.png` }); };
// A round begun with a guard in it, the game's own clock stopped; the world is stepped by hand with nobody in it
// but him, the camera held on his floor.
const stage = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  return page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    window.game.update = () => {};
    const w = window.game.world, pl = w.player;
    w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity; w.nextWitchY = Infinity;
    const g = w.enemies.find((q) => q.kind === 'guard'), pf = g.platform;
    window.__FLOW = FLOW; window.__g = g;
    window.__pin = pf.y - 470;
    window.__step = (s) => {
      for (let t = 0; t < s - 1e-9; t += 1 / 120) {
        w.update(1 / 120);
        w.enemies = w.enemies.filter((q) => q === g); w.platforms = w.platforms.filter((q) => q === pf); w.pickups.length = 0; w.toasts.length = 0; w.fields.length = 0;      // (nothing else to land on, whatever round it is)
        w.cam.y = window.__pin; w.cam.target = window.__pin; w.cam.maxY = window.__pin;
      }
    };
    // the guard as he stands, in the middle of his floor, the prince far off; then the prince put somewhere
    window.__calm = () => {
      pl.frozen = true; pl.landedOn = null; pl.carried = null; pl.heldBy = null; pl.invuln = 0; pl.shield = 0; pl.power = null; pl.hearts = 3; pl.vx = 0; pl.vy = 0;
      pl.x = -300; pl.y = pf.y + 900; pl.prevY = pl.y;
      g.dead = false; g.alive = true; g.sink = 0; g.state = 'stand'; g.stateT = 0; g.standFor = 99; g.cooldown = 0; g.step = 0; g.lost = 0; g.x = pf.x; g.dir = pf.side === 'L' ? 1 : -1;
      if (!w.enemies.includes(g)) w.enemies.push(g);
      window.__step(2 / 120);
    };
    // `front`: px before his middle on the side he faces (negative: behind him); `up`: his feet above the floor
    window.__put = (front, up, vy, held) => {
      pl.landedOn = null; pl.frozen = !!held; pl.invuln = 0; pl.hearts = 3;
      pl.x = g.x + g.dir * front; pl.y = pf.y + up; pl.prevY = pl.y; pl.vx = 0; pl.vy = vy || 0; pl.setState(vy < 0 ? 'falling' : 'jumping');
    };
    window.__read = () => ({ state: g.state, t: +g.stateT.toFixed(2), dir: g.dir, hurtful: g.hurtful, dead: g.dead, frame: g.frame, step: +g.step.toFixed(2), cooldown: +g.cooldown.toFixed(2), hearts: pl.hearts, up: Math.round(pl.y - pf.y), vy: Math.round(pl.vy), prince: pl.state });
    window.__calm();
    return { flow: w.flow, soft: g.soft, rule: FLOW.guard, kind: pf.kind, inside: !!w.place.inside };
  });
};

// --- outside: a balcony's guard ---
{
  const page = await open('at=560&spawn=guard&weather=clear');
  const st = await stage(page);
  check('the endless tower\'s guard has the rule: only his halberd hurts (flow.js `guard`)', st.flow && st.soft && st.kind === 'balcony' && st.rule && st.rule.windup >= 0.6 && st.rule.below > 100, st);

  // his body
  const through = await page.evaluate(() => {
    const o = {};
    // from far below at a climb's speed: through him before he is ready
    window.__calm(); window.__put(12, -380, 1650);
    let n = 0, least = 9; while (n++ < 80) { window.__step(1 / 120); const r = window.__read(); if (r.up > -200 && r.up < 150) least = Math.min(least, r.hearts); if (r.up > 220) break; }
    o.fast = { ...window.__read(), least };
    // standing, walking: put into him
    for (const s of ['stand', 'walk']) {
      window.__calm(); const g = window.__g; g.state = s; g.stateT = 0; g.walkFor = 9; g.cooldown = 9;
      window.__put(0, 60, 300); window.__step(6 / 120);
      o[s] = window.__read();
    }
    return o;
  });
  check('his body hurts nobody: up through the floor where he stands, at a climb\'s speed, and no heart is lost', through.fast.least === 3 && through.fast.hearts === 3 && through.fast.up > 200 && !through.fast.dead, through.fast);
  check('nor does it standing or walking, the prince put right into him', through.stand.hearts === 3 && through.walk.hearts === 3 && !through.stand.hurtful && !through.walk.hurtful, { stand: through.stand, walk: through.walk });

  // seen, levelled, turned with
  const seen = await page.evaluate(() => {
    const o = {}, F = window.__FLOW.guard, g = window.__g;
    window.__calm(); window.__put(150, -F.below - 60, 0, true); window.__step(0.3); o.tooLow = window.__read();
    window.__calm(); window.__put(150, -F.below + 40, 0, true); window.__step(4 / 120); o.below = window.__read();
    window.__step(0.5); o.levelled = window.__read();
    window.__put(-150, 300, 0, true); window.__step(4 / 120); o.turned = window.__read();
    window.__put(-150, 300, 0, true); window.__step(1.5); o.held = window.__read();      // (nobody before the halberd: he holds it levelled and does not thrust)
    window.__put(-300, 1200, 0, true); window.__step(F.lose - 0.2); o.stillLevelled = window.__read();
    window.__step(0.4); o.stoodDown = window.__read();
    // under the cloak he is not seen
    window.__calm(); const pl = window.game.world.player; window.__put(100, 100, 0, true); pl.power = 'cloak'; pl.powerT = 9; window.__step(0.5); o.cloak = { ...window.__read(), puzzled: g.puzzled };
    pl.power = null; pl.powerT = 0;
    return o;
  });
  check('he sees the prince from `below` px under his floor on, and not from further down', seen.tooLow.state === 'stand' && seen.below.state === 'windup', { tooLow: seen.tooLow.state, below: seen.below.state });
  check('seen, he steps back and levels the halberd at him (the thrust\'s picture, a "!"), and does not hurt yet', seen.levelled.state === 'windup' && seen.levelled.frame === 3 && seen.levelled.step === -1 && !seen.levelled.hurtful, seen.levelled);
  check('he turns with the prince and holds it levelled for as long as he is about', seen.turned.dir === -seen.levelled.dir && seen.held.state === 'windup' && seen.held.t > 1.5 && !seen.held.hurtful, { levelled: seen.levelled.dir, turned: seen.turned.dir, held: seen.held });
  check('out of his sight for `lose` seconds, he stands down', seen.stillLevelled.state === 'windup' && seen.stoodDown.state === 'stand', { before: seen.stillLevelled.state, after: seen.stoodDown.state });
  check('a prince under the cloak he does not see: no halberd levelled, a "?"', seen.cloak.state === 'stand' && seen.cloak.puzzled && seen.cloak.hearts === 3, seen.cloak);

  // the thrust
  const thrust = await page.evaluate(() => {
    const o = {}, F = window.__FLOW.guard, g = window.__g, read = window.__read;
    // before the halberd from the moment he is seen: nothing until `windup` is over, then the thrust
    window.__calm(); window.__put(70, 40, 0, true); window.__step(F.windup - 0.1); o.early = read();
    window.__step(0.15); o.due = read();
    // up through the floor before a guard who has had it levelled
    window.__calm(); window.__put(150, 300, 0, true); window.__step(F.windup + 0.3);
    window.__put(70, -330, 1300);
    let n = 0; while (window.game.world.player.hearts === 3 && n++ < 60) window.__step(1 / 120);
    o.frombelow = read();
    // from the side, low
    window.__calm(); window.__put(150, 300, 0, true); window.__step(F.windup + 0.3);
    window.__put(170, 30, 200);
    n = 0; while (window.game.world.player.hearts === 3 && n++ < 30) { window.game.world.player.x -= g.dir * 4; window.__step(1 / 120); }      // (carried sideways toward him, his feet under the blade)
    o.fromside = { ...read(), front: Math.round((window.game.world.player.x - g.x) * g.dir) };
    // behind him and beyond the halberd he does not thrust
    window.__calm(); window.__put(150, 300, 0, true); window.__step(F.windup + 0.3);
    window.__put(190, 30, 0, true); window.__step(0.3); o.beyond = read();
    return o;
  });
  check('no thrust sooner than `windup` after the "!", even at a prince who is before the halberd all the time', thrust.early.state === 'windup' && thrust.early.hearts === 3 && thrust.due.state === 'thrust', { early: thrust.early, due: thrust.due });
  check('up through the floor before a levelled halberd: the thrust, and a heart', thrust.frombelow.hearts === 2 && thrust.frombelow.state === 'thrust' && thrust.frombelow.prince === 'hurt', thrust.frombelow);
  check('into it from the side, low: the thrust, and a heart', thrust.fromside.hearts === 2 && thrust.fromside.state === 'thrust' && thrust.fromside.front > 80, thrust.fromside);
  check('beyond its reach he holds it and does not thrust', thrust.beyond.state === 'windup' && thrust.beyond.hearts === 3, thrust.beyond);
  await page.evaluate(() => { window.__calm(); window.__put(150, 300, 0, true); window.__step(window.__FLOW.guard.windup + 0.2); });
  await shot(page, '1_levelled');
  await page.evaluate(() => { window.__put(70, -330, 1300); let n = 0; while (window.game.world.player.hearts === 3 && n++ < 60) window.__step(1 / 120); window.__step(3 / 120); window.game.world.player.frozen = true; });
  await shot(page, '2_thrust');

  // from above he wins
  const above = await page.evaluate(() => {
    const o = {}, F = window.__FLOW.guard, read = window.__read, pl = window.game.world.player;
    // down on the levelled halberd: he thrusts as the prince arrives, and it takes the pogo
    window.__calm(); window.__put(150, 300, 0, true); window.__step(F.windup + 0.3);
    window.__put(86, 330, -700);
    let n = 0, thrustSeen = false; while (pl.vy < 0 && pl.hearts === 3 && n++ < 80) { window.__step(1 / 120); if (window.__g.state === 'thrust') thrustSeen = true; }
    o.halberd = { ...read(), thrustSeen };
    window.__step(F.parried - 0.3); o.gathering = read();
    pl.frozen = true; window.__put(150, 300, 0, true); window.__step(0.5); o.ready = read();
    // on the helmet, as ever: standing, and with the halberd levelled
    window.__calm(); window.__put(0, 330, -700);
    n = 0; while (pl.vy < 0 && n++ < 80) window.__step(1 / 120);
    o.helmet = read();
    window.__calm(); window.__put(150, 300, 0, true); window.__step(F.windup + 0.3);
    window.__put(-4, 330, -700);
    n = 0; while (pl.vy < 0 && n++ < 80) window.__step(1 / 120);
    o.helmetLevelled = read();
    // the boost, as he stands
    window.__calm(); window.__put(0, -200, 1500); pl.shield = 0.6;
    n = 0; while (!window.__g.dead && n++ < 60) window.__step(1 / 120);
    o.boost = read(); pl.shield = 0;
    // with `pogo` off the halberd is not to be come down on
    window.__FLOW.pogo = false;
    window.__calm(); window.__put(150, 300, 0, true); window.__step(F.windup + 0.3);
    window.__put(86, 330, -700);
    n = 0; while (pl.vy < 0 && pl.hearts === 3 && n++ < 80) window.__step(1 / 120);
    o.noPogo = read();
    window.__FLOW.pogo = true;
    return o;
  });
  check('coming down before him onto the levelled halberd: he thrusts, it takes the pogo, no heart, and the guard is not beaten', above.halberd.hearts === 3 && above.halberd.vy === 1500 && above.halberd.thrustSeen && above.halberd.state === 'stand' && !above.halberd.dead, above.halberd);
  check('he has to gather himself for `parried` seconds before he levels it again', above.gathering.state !== 'windup' && above.gathering.cooldown > 0 && above.ready.state === 'windup', { gathering: above.gathering, ready: above.ready });
  check('a pogo on the helmet beats him as ever, standing and with the halberd levelled', above.helmet.dead && above.helmet.hearts === 3 && above.helmet.vy === 1500 && above.helmetLevelled.dead && above.helmetLevelled.hearts === 3, { standing: above.helmet, levelled: above.helmetLevelled });
  check('the boost knocks him out as he stands, though he hurts nobody then', above.boost.dead && above.boost.hearts === 3, above.boost);
  check('with `pogo` off (flow.js) the thrust halberd costs a heart from above too', above.noPogo.hearts === 2, above.noPogo);
  await page.evaluate(() => {
    const F = window.__FLOW.guard, pl = window.game.world.player;
    window.game.world.particles.items.length = 0;
    window.__calm(); window.__put(150, 300, 0, true); window.__step(F.windup + 0.3);
    window.__put(86, 330, -700);
    let n = 0; while (pl.vy < 0 && n++ < 80) window.__step(1 / 120);
    window.__step(4 / 120); pl.frozen = true;
  });
  await shot(page, '3_parried');

  // what he says (flow.js `say`): a word in a speech bubble as he levels the halberd, where the "!" was
  const says = await page.evaluate(() => {
    const o = {}, F = window.__FLOW, S = F.say, g = window.__g;
    const read = () => ({ state: g.state, say: g.say, k: +g.sayK.toFixed(2), out: +g.sayOut.toFixed(2) });
    window.__calm(); window.__step(S.fade + 0.1); o.calm = read();
    window.__put(150, 300, 0, true); window.__step(2 / 120); o.begun = read();
    window.__step(S.pop); o.up = read();
    window.__step(0.3); o.held = read();
    window.__calm(); o.going = read();                     // (he stands again: it fades)
    window.__step(S.fade + 0.05); o.gone = read();
    window.__put(150, 300, 0, true); window.__step(0.3); o.again = read();
    F.say = null; window.__calm(); window.__put(150, 300, 0, true); window.__step(0.3); o.off = read(); F.say = S;
    window.__calm(); window.__step(S.fade + 0.1); window.__put(150, 300, 0, true); window.__step(0.4);      // (for the picture)
    return { ...o, words: S.guard, pop: S.pop, fade: S.fade };
  });
  check('he says a word in a speech bubble as he levels the halberd (flow.js `say`): none while he stands, one of his words as he sees the prince, popped up within `pop` and held while he holds the halberd',
    says.calm.out === 0 && says.begun.state === 'windup' && says.words.includes(says.begun.say) && says.begun.k > 0 && says.begun.k < 1 && says.up.k === 1 && says.up.out === 1 && says.held.say === says.begun.say && says.held.out === 1, says);
  check('it fades within `fade` once he stands down, the next time he says another word, and with `say` off there is none (the "!" as it was)',
    says.going.out < 1 && says.going.out > 0 && says.gone.out === 0 && says.again.state === 'windup' && says.words.includes(says.again.say) && says.again.say !== says.begun.say && says.off.state === 'windup' && says.off.say === null, { going: says.going, gone: says.gone, again: says.again, off: says.off });
  await shot(page, '4_says');

  // the old rules
  const old = await page.evaluate(() => {
    const o = {}, F = window.__FLOW, rule = F.guard, read = window.__read, g = window.__g, pl = window.game.world.player;
    F.guard = null;
    window.__calm(); g.hurtful = true; window.__put(12, -380, 1650);
    let n = 0; while (pl.hearts === 3 && n++ < 80) window.__step(1 / 120);
    o.body = { ...read(), soft: g.soft };
    window.__calm(); g.hurtful = true; window.__put(150, -200, 0, true); window.__step(0.2); o.notSeen = read();
    window.__calm(); g.hurtful = true; window.__put(150, 300, 0, true); window.__step(0.3); o.windup = { ...read(), w: g.rect.w };
    window.__step(0.1); o.thrust = { ...read(), w: g.rect.w };
    F.guard = rule; F.on = false;
    window.__calm(); g.hurtful = true; window.__put(12, -380, 1650);
    n = 0; while (pl.hearts === 3 && n++ < 80) window.__step(1 / 120);
    o.off = { ...read(), flow: window.game.world.flow };
    F.on = true;
    return o;
  });
  check('by the old rules (FLOW.guard off) his body costs a heart, he sees no further down than 100 px, and thrusts 0.35 s after the "!" wherever the prince is, 90 px past his body', old.body.hearts === 2 && !old.body.soft && old.notSeen.state === 'stand' && old.windup.state === 'windup' && old.windup.frame === 0 && old.thrust.state === 'thrust' && old.thrust.w === 170, old);
  check('and with FLOW.on false', old.off.hearts === 2 && old.off.flow === false, old.off);
  await page.close();
}

// --- inside: a gallery's guard ---
{
  const page = await open('place=inside&at=150&spawn=guard');
  const st = await stage(page);
  const inside = await page.evaluate(() => {
    const o = {}, F = window.__FLOW.guard, pl = window.game.world.player;
    window.__calm(); window.__put(12, -380, 1650);
    let n = 0; while (n++ < 80) { window.__step(1 / 120); if (pl.y - window.__g.platform.y > 220) break; }
    o.through = window.__read();
    window.__calm(); window.__put(150, 300, 0, true); window.__step(F.windup + 0.3);
    window.__put(70, -330, 1300);
    n = 0; while (pl.hearts === 3 && n++ < 60) window.__step(1 / 120);
    o.thrust = window.__read();
    return o;
  });
  check('the gallery\'s guard inside has the same rule: through him no heart, up into the levelled halberd a heart', st.inside && st.soft && st.kind === 'gallery' && inside.through.hearts === 3 && inside.thrust.hearts === 2 && inside.thrust.state === 'thrust', { st: { kind: st.kind, soft: st.soft }, ...inside });
  await page.close();
}

// --- a tower's stage keeps the old guard ---
{
  const page = await open('tower=2');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const tower = await page.evaluate(async () => {
    const E = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player;
    const pf = { x: 0, y: pl.y + 3000, left: -120, right: 120, side: 'L', landable: true, alive: true };
    const g = new E.Guard(pf);
    g.update(1 / 120, w);
    return { route: !!w.route, flow: w.flow, soft: g.soft, hurtful: g.hurtful };
  });
  check('a tower\'s stages keep the old guard: his body hurts', tower.route && tower.flow === false && tower.soft === false && tower.hurtful === true, tower);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
