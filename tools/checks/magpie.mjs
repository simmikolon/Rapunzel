// The magpie (web/src/enemies.js Magpie), in the browser, the world stepped by hand. With ?spawn=magpie an arc of
// suns hangs a bounce above the prince and she is after it: she shows herself at the picture's edge and calls,
// flies along the arc and takes every sun, and then flaunts the last of them in her beak, to and fro at the arc's
// height. A pogo on her back gives everything back doubled (the suns fly to him), and so does the boost through
// her, with the punch's three on top; flying into her from below is nothing at all (no heart, and she keeps what
// she has). If nobody catches her she flies up out of the picture to a branch, where her nest is from then on:
// she sits on it, what she took lies over it with a stone of her own, and when he lands there it is his and she
// flutters off. If he has the arc before her she does not come at all. Above the trees there is no branch: she is
// gone with it. And the plan: the endless tower outside has its first magpie between 25 and 45 m and then one
// every 60 to 100 m (more often in two woods of the journey, journey.js), the inside has none, and the first tower has exactly one. Pictures.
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
// A round with her above the start; the game's own clock stopped, the prince waiting where he is (nothing touches
// him, he takes nothing), nobody else about. `__run(until, max)` steps the world until she is in that state.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(async () => {
    const w = window.game.world;
    window.game.update = () => {};
    // (the round has run for a moment already: her arc and she are put there anew, as ?spawn=magpie does it)
    const { spawnNear } = await import('/src/dev.js');
    w.level.nextPowerY = 1e9; w.level.nextMagpieY = 1e9;
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.magpieSaid = false;
    w.player.frozen = true;
    spawnNear(w, 'magpie');
    window.__m = () => w.enemies.find((e) => e.kind === 'magpie');
    window.__state = () => { const m = window.__m(); return m ? { state: m.state, loot: m.loot, x: Math.round(m.x), y: Math.round(m.y), dead: m.dead, arc: m.suns.filter((s) => s.alive).length } : null; };
    window.__run = (until, max = 20) => {
      let t = 0;
      for (; t < max; t += 1 / 120) { const m = window.__m(); if (!m || m.state === until || m.dead) break; w.update(1 / 120); w.enemies = w.enemies.filter((e) => e.kind === 'magpie'); }
      return { ...window.__state(), t: +t.toFixed(2) };
    };
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter((e) => e.kind === 'magpie'); } return window.__state(); };
    // he comes down on her from above, or up into her from below
    window.__onto = (from) => { const m = window.__m(), pl = w.player; pl.frozen = false; pl.x = m.x; pl.vx = 0; pl.setState(from > 0 ? 'falling' : 'jumping'); pl.y = from > 0 ? m.y + 60 : m.y - 300; pl.prevY = pl.y; pl.vy = from > 0 ? -500 : 900; };
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/magpie_${name}.png` }); };

// --- she comes, takes the arc, flaunts it; a pogo gives it back doubled ---
{
  const page = await open('at=60&spawn=magpie');
  await start(page);
  const first = await page.evaluate(() => window.__state());
  check('an arc of four suns and a magpie waiting for it', first && first.state === 'wait' && first.arc === 4, first);
  const call = await page.evaluate(() => window.__run('call', 2));
  await page.evaluate(() => window.__step(0.45));
  const said = await page.evaluate(() => window.game.world.toasts.map((t) => t.text));
  const atEdge = await page.evaluate(() => window.__state());
  check('the arc in view: she shows herself at the edge and calls, and it is said what she is after', call.state === 'call' && Math.abs(atEdge.x) < 384 && Math.abs(atEdge.x) > 300 && said.some((t) => /magpie/i.test(t)), { call, atEdge, said });
  await shot(page, '1_call');
  await page.evaluate(() => window.__run('sweep', 2));
  const mid = await page.evaluate(() => { let s; for (let i = 0; i < 400; i++) { s = window.__step(1 / 120); if (s.loot === 2) break; } return s; });
  await shot(page, '2_sweep');
  const flaunt = await page.evaluate(() => window.__run('flaunt', 6));
  check('she takes every sun of the arc and flaunts the last', mid.loot === 2 && flaunt.state === 'flaunt' && flaunt.loot === 4 && flaunt.arc === 0, { mid, flaunt });
  const span = await page.evaluate(() => { let lo = 1e9, hi = -1e9, ylo = 1e9, yhi = -1e9; const m = window.__m(); for (let i = 0; i < 540; i++) { window.__step(1 / 120); lo = Math.min(lo, m.x); hi = Math.max(hi, m.x); ylo = Math.min(ylo, m.y); yhi = Math.max(yhi, m.y); } m.stateT = 0; return { lo: Math.round(lo), hi: Math.round(hi), ylo: Math.round(ylo - m.arcY), yhi: Math.round(yhi - m.arcY), state: m.state }; });
  check('to and fro across the picture at the arc\'s height', span.state === 'flaunt' && span.lo < -200 && span.hi > 200 && span.ylo > -60 && span.yhi < 60, span);
  await shot(page, '3_flaunt');
  // from below: nothing at all
  const below = await page.evaluate(() => { const w = window.game.world, pl = w.player, h = pl.hearts; window.__onto(-1); let met = false; for (let i = 0; i < 60; i++) { const m = window.__m(); pl.x = m.x; w.update(1 / 120); if (Math.abs(pl.y + 110 - m.y) < 60) met = true; } pl.frozen = true; return { met, hearts: [h, pl.hearts], ...window.__state() }; });
  check('flying into her from below costs nothing and she keeps what she has', below.met && below.hearts[0] === below.hearts[1] && !below.dead && below.loot === 4, below);
  // from above: a pogo, and everything comes back doubled
  const pogo = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, suns = w.suns; let stomps = 0; const was = w.onPlayerStomp.bind(w); w.onPlayerStomp = (a, e) => { stomps++; was(a, e); };
    window.__onto(1);
    let n = 0; while (!window.__m().dead && n++ < 120) { pl.x = window.__m().x; w.update(1 / 120); }
    const flying = w.pickups.filter((k) => k.kind === 'sun' && k.alive && k.pulled).length + w.suns - suns, up = pl.vy > 0;      // (one may have reached him at once)
    return { stomps, flying, up, suns, dead: window.__m().dead };
  });
  await shot(page, '4_caught');
  const back = await page.evaluate(() => { const w = window.game.world; window.__step(2); return { suns: w.suns, toasts: w.toasts.map((t) => t.text) }; });
  check('a pogo on her back knocks her out and eight suns fly to him', pogo.dead && pogo.stomps === 1 && pogo.up && pogo.flying === 8 && back.suns === pogo.suns + 8, { pogo, back });
  await page.close();
}

// --- nobody catches her: she carries it to a branch above, her nest is there, and it is his when he lands on it ---
{
  const page = await open('at=60&spawn=magpie');
  await start(page);
  await page.evaluate(() => window.__run('flaunt', 8));
  const flee = await page.evaluate(() => window.__run('flee', 8));
  check('after a while she is off with it, toward a branch above the picture', flee.state === 'flee' && flee.t > 5 && flee.t < 6 && flee.loot === 4, flee);
  await page.evaluate(() => window.__step(0.5));
  await shot(page, '5_flee');
  const roost = await page.evaluate(() => {
    const s = window.__run('roost', 6), w = window.game.world, m = window.__m(), b = m.nest;
    const over = w.pickups.filter((k) => Math.abs(k.x - b.nest) < 40 && k.y > b.y + 90 && k.y < b.y + 230);
    return { ...s, branch: b && { kind: b.kind, len: b.len, dry: b.dry, y: Math.round(b.y), nest: Math.round(b.nest), left: Math.round(b.left), right: Math.round(b.right) }, top: Math.round(w.cam.top), suns: over.filter((k) => k.kind === 'sun').length, gems: over.filter((k) => k.kind === 'treasure').length };
  });
  check('her nest is on a healthy branch above the picture, by the trunk; she sits on it, and what she took lies over it with a stone',
    roost.state === 'roost' && roost.loot === 0 && roost.branch && !roost.branch.dry && roost.branch.y > roost.top && roost.branch.nest > roost.branch.left && roost.branch.nest < roost.branch.right && roost.suns === 4 && roost.gems === 1, roost);
  // the picture goes up to it
  await page.evaluate(() => { const w = window.game.world, pl = w.player, b = window.__m().nest; w.cam.y = b.y - 560; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y; pl.landedOn = null; pl.y = b.y + 300; pl.prevY = pl.y; pl.x = b.x + b.def.dir * 420; window.__step(1 / 60); });
  await shot(page, '6_nest');
  const landed = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, m = window.__m(), b = m.nest, suns = w.suns;
    pl.frozen = false; pl.x = b.nest + b.def.dir * 10; pl.vx = 0; pl.y = b.y + 150; pl.prevY = pl.y; pl.vy = -200; pl.setState('falling');      // (from under the row above)
    let n = 0, off = null; while (pl.state !== 'bouncing' && n++ < 200) { w.update(1 / 120); if (!off && m.state === 'off') off = n; }
    const on = pl.landedOn === b;
    for (let i = 0; i < 120; i++) { pl.x = b.nest; w.update(1 / 120); }
    return { on, off, got: w.suns - suns, nestStays: b.nest != null, bird: m.alive ? m.state : 'gone' };
  });
  await shot(page, '7_taken');
  check('he lands by the nest: she flutters off, the four suns and the stone (three) are his, the nest stays', landed.on && landed.off && landed.got === 7 && landed.nestStays && landed.bird !== 'roost', landed);
  await page.close();
}

// --- the boost through her; he has the arc before her; above the trees ---
{
  const page = await open('at=60&spawn=magpie');
  await start(page);
  await page.evaluate(() => window.__run('flaunt', 8));
  const punch = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, suns = w.suns;
    window.__onto(-1); pl.shield = 1;
    let n = 0; while (!window.__m().dead && n++ < 120) { pl.x = window.__m().x; pl.shield = 1; w.update(1 / 120); }
    const dead = window.__m().dead; pl.shield = 0;
    window.__step(2);
    return { dead, got: w.suns - suns, hearts: pl.hearts };
  });
  check('the boost through her knocks her out too: eight suns back and the punch\'s three', punch.dead && punch.got === 11 && punch.hearts === 3, punch);
  await page.close();
}
{
  const page = await open('at=60&spawn=magpie');
  await start(page);
  const none = await page.evaluate(() => { const w = window.game.world; for (const k of w.pickups) if (k.kind === 'sun') k.alive = false; window.__step(1.5); return { magpie: window.__state(), toasts: w.toasts.length }; });
  check('he has the arc before her: she does not come', none.magpie === null && none.toasts === 0, none);
  await page.close();
}
{
  const page = await open('at=3600&spawn=magpie');      // (above the trees: they end at 3405 m on the endless tower's journey, journey.js)
  await start(page);
  await page.evaluate(() => window.__run('flee', 10));
  const gone = await page.evaluate(() => { const w = window.game.world; let lost = -1; w.onMagpieGone = (e, loot) => { lost = loot; }; window.__step(4); return { magpie: window.__state(), lost, nests: w.platforms.filter((p) => p.nest != null).length }; });
  check('above the trees there is no branch: she is gone with what she took', gone.magpie === null && gone.lost === 4 && gone.nests === 0, gone);
  await page.close();
}

// --- the plan ---
{
  const page = await open('place=outside');
  const plan = await page.evaluate(() => {
    const w = window.game.world, out = [];
    w.level.gates = false;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      w.reset(seed, 'outside');
      w.level.nextFlockY = w.level.nextCutY = Infinity;      // (built ahead of a prince who is not there, their plans would never be done)
      const first = w.level.nextMagpieY;
      w.level.generateUpTo(110000);
      const ys = w.enemies.filter((e) => e.kind === 'magpie').map((e) => Math.round(e.arcY / 100)).sort((a, b) => a - b);
      out.push({ first: Math.round(first / 100), ys, sides: w.enemies.filter((e) => e.kind === 'magpie').map((e) => e.side) });
    }
    w.reset(1, 'inside'); w.level.generateUpTo(60000);
    const inside = w.enemies.filter((e) => e.kind === 'magpie').length;
    w.level.gates = true; w.reset(1, 'outside');
    return { out, inside };
  });
  const gaps = plan.out.flatMap((o) => o.ys.slice(1).map((y, i) => y - o.ys[i]));
  // (On the endless tower's journey nobody but crows lives in its first chapter, and she comes with the lantern wood,
  // the second of the second chapter, at 180 m: journey.js. Her first has been due since 25 to 45 m, so it is there at once.)
  check('the endless tower outside: none before the lantern wood (180 m), the first at its first arc, then one every 60 to 100 m, a little more often in the sunny glade and the falling leaves (journey.js: every 46 m at the least) and none in a wood that does not name her; none inside',
    plan.out.every((o) => o.first >= 25 && o.first <= 45 && o.ys[0] >= 180 && o.ys[0] < 205 && o.ys.length >= 6 && o.ys.length <= 13) && Math.min(...gaps) >= 46 && Math.max(...gaps) < 310 && plan.inside === 0,      // (the mossy giants have none, and without the doors that have to be gone through the room's stretch before them is that wood once more: 180 m without her, and her next turn up to 100 m on)
    { first: plan.out.map((o) => o.first), ys: plan.out.map((o) => o.ys.join(' ')), gaps: [Math.min(...gaps), Math.max(...gaps)], inside: plan.inside });
  check('she comes from either side', plan.out.some((o) => o.sides.includes(-1)) && plan.out.some((o) => o.sides.includes(1)), {});
  await page.close();
}
{
  const page = await open('stages=1');
  await begin(page);
  const tower = await page.evaluate(() => {
    const w = window.game.world;
    window.game.update = () => {};
    w.level.generateUpTo(7000);
    const st = w.level.stage;
    return { stage: st && st.key, len: st && Math.round((st.to - st.from) / 100), magpies: w.enemies.filter((e) => e.kind === 'magpie').map((e) => Math.round(e.arcY / 100)) };
  });
  check('the first tower has one magpie, 15 to 60 m up', tower.magpies.length === 1 && tower.magpies[0] >= 15 && tower.magpies[0] <= 60, tower);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
