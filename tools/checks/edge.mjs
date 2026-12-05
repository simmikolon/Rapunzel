// The endless tower's forgiving edge (web/src/flow.js `edge`; world.js collide), in the browser, the world stepped
// by hand with one thing to land on. Coming down past its end by no more than `reach` px (16), he lands on its
// end all the same: set onto it, with a puff of dust. Further out he falls past it, as he did; over it he lands
// where he is, as ever; and a thing he is over is taken before one he is only near. On the way up nothing
// catches him. By the old rules (FLOW.edge off, FLOW.on false, a tower's stage) he lands only where his body is
// over it. Pictures.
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
const shot = async (page, name) => { await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/edge_${name}.png` }); };
// A round's world with one branch kept (and what the check adds), nobody in it; the prince dropped from above
// its free end, `out` px past it (his body's near side to the branch's end; negative: over it).
const stage = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  return page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    window.game.update = () => {};
    const w = window.game.world, pl = w.player;
    w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity; w.nextWitchY = Infinity;
    window.__FLOW = FLOW;
    // (a healthy branch: a dry one gives way under the first landing and holds nobody after it)
    const pf = w.platforms.filter((q) => q.landable && !q.dry && (q.kind === 'branchL' || q.kind === 'branchR') && q.y > pl.y + 200).sort((a, b) => a.y - b.y)[0];
    const free = pf.kind === 'branchL' ? 1 : -1;      // the side its free end is on
    window.__pf = pf; window.__keep = [pf];
    let edges = []; w.onEdge = (p, q, gap) => { edges.push(Math.round(gap)); };
    window.__step = () => {
      w.pickups.length = 0;
      w.update(1 / 120);
      w.enemies.length = 0; w.platforms = window.__keep.slice(); w.fields.length = 0;
      w.cam.y = pf.y - 420; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y;
    };
    // drop him from 260 px above the branch, `out` px past its free end; until he has landed or is 200 px under it
    window.__drop = (out, vy = -200, on = pf) => {
      edges = [];
      const end = free > 0 ? on.right : on.left;
      pl.frozen = false; pl.landedOn = null; pl.carried = null; pl.heldBy = null; pl.invuln = 0; pl.shield = 0; pl.power = null; pl.hearts = 3;
      pl.x = end + free * (out + pl.bodyW / 2); pl.y = on.y + 260; pl.prevY = pl.y; pl.vx = 0; pl.vy = vy; pl.setState('falling');
      w.platforms = window.__keep.slice(); w.enemies.length = 0;
      const x0 = pl.x;
      let k = 0, landed = null;
      while (k++ < 400 && pl.y > on.y - 200) { window.__step(); if (pl.landedOn) { landed = pl.landedOn; break; } }
      const past = free > 0 ? pl.bodyLeft - landedEnd(landed || on) : landedEnd(landed || on) - pl.bodyRight;
      return { landed: !!landed, on: landed === on, moved: Math.round((pl.x - x0) * free), past: Math.round(past), under: Math.round(on.y - pl.y), edges: edges.slice(), state: pl.state };
    };
    const landedEnd = (q) => (free > 0 ? q.right : q.left);
    window.__free = free;
    return { flow: w.flow, rule: FLOW.edge, kind: pf.kind, w: Math.round(pf.right - pf.left) };
  });
};

{
  const page = await open('at=150&weather=clear');
  const st = await stage(page);
  check('the endless tower\'s edge forgives (flow.js `edge`)', st.flow && st.rule && st.rule.reach >= 8 && st.rule.reach <= 24, st);
  const R = st.rule.reach;

  const d = await page.evaluate((R) => ({
    over: window.__drop(-12),
    just: window.__drop(-1),
    near: window.__drop(R - 6),
    edge: window.__drop(R - 1),
    out: window.__drop(R + 4),
    far: window.__drop(R + 40),
    fast: window.__drop(R - 6, -1800),
  }), R);
  check('over it he lands where he is, as ever (nothing forgiven, not moved)', d.over.landed && d.over.moved === 0 && !d.over.edges.length && d.just.landed && d.just.moved === 0 && !d.just.edges.length, { over: d.over, just: d.just });
  check(`past its end by less than ${R} px he lands on its end all the same: set onto it, his body 2 px over it`, d.near.landed && d.near.on && d.near.moved === -(R - 6 + 2) && d.near.past === -2 && d.near.edges.join() === String(R - 6) && d.edge.landed && d.edge.moved === -(R - 1 + 2) && d.edge.edges.length === 1, { near: d.near, edge: d.edge });
  check('further out he falls past it, as he did', !d.out.landed && d.out.under >= 200 && !d.out.edges.length && !d.far.landed, { out: d.out, far: d.far });
  check('and it holds at a fall\'s full speed', d.fast.landed && d.fast.edges.length === 1, d.fast);
  await page.evaluate((R) => { window.__drop(R - 4); }, R);
  await shot(page, '1_caught');

  // on the way up nothing catches him
  const up = await page.evaluate((R) => {
    const w = window.game.world, pl = w.player, pf = window.__pf, free = window.__free;
    const end = free > 0 ? pf.right : pf.left;
    pl.landedOn = null; pl.x = end + free * (R - 6 + pl.bodyW / 2); pl.y = pf.y - 300; pl.prevY = pl.y; pl.vx = 0; pl.vy = 1500; pl.setState('jumping');
    let k = 0, landed = false, top = pl.y;
    while (k++ < 60) { window.__step(); if (pl.landedOn) landed = true; top = Math.max(top, pl.y); if (pl.vy < 200) break; }
    return { landed, above: Math.round(top - pf.y), vy: Math.round(pl.vy) };
  }, R);
  check('on the way up it does not catch him: he passes the end', !up.landed && up.above > 0, up);

  // what he is over is taken before what he is only near
  const two = await page.evaluate((R) => {
    const pf = window.__pf, free = window.__free, pl = window.game.world.player;
    const other = Object.create(Object.getPrototypeOf(pf), Object.getOwnPropertyDescriptors(pf));
    const end = free > 0 ? pf.right : pf.left;
    other.x = end + free * (30 + (pf.right - pf.left) / 2);      // a second thing at the same height, its near end 30 px past the branch's
    window.__keep = [pf, other];
    const d = window.__drop(R - 6);                               // his body R - 6 px past the branch's end, and over the other by a little
    window.__keep = [pf];
    return { ...d, onOther: pl.landedOn === other };
  }, R);
  check('what he is over is taken before what he is only near: no forgiving, not moved', two.landed && two.onOther && two.moved === 0 && !two.edges.length, two);

  // the old rules
  const old = await page.evaluate((R) => {
    const F = window.__FLOW, rule = F.edge, o = {};
    F.edge = null; o.none = window.__drop(R - 6);
    F.edge = { reach: 0 }; o.zero = window.__drop(R - 6);
    F.edge = rule; F.on = false; o.off = window.__drop(R - 6); o.flow = window.game.world.flow; o.over = window.__drop(-12);
    F.on = true; o.back = window.__drop(R - 6);
    return o;
  }, R);
  check('by the old rules (FLOW.edge off or its reach 0, FLOW.on false) he falls past the end he was not over, and lands where he is over it', !old.none.landed && !old.zero.landed && !old.off.landed && old.flow === false && old.over.landed && old.back.landed, old);
  await page.evaluate((R) => { window.__FLOW.edge = null; window.__drop(R - 4); }, R);
  await shot(page, '2_past');
  await page.close();
}

// --- inside: a ledge's end ---
{
  const page = await open('place=inside&at=150');
  const st = await stage(page);
  const d = await page.evaluate((R) => ({ near: window.__drop(R - 6), out: window.__drop(R + 6) }), st.rule.reach);
  check('inside a ledge\'s end forgives the same', d.near.landed && d.near.edges.length === 1 && !d.out.landed, { kind: st.kind, ...d });
  await page.close();
}

// --- a tower's stage: no forgiving ---
{
  const page = await open('tower=2');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const tower = await page.evaluate(async () => {
    window.game.update = () => {};
    const w = window.game.world, pl = w.player;
    const pf = w.platforms.filter((q) => q.landable && !q.dry && (q.kind === 'branchL' || q.kind === 'branchR') && q.y > pl.y + 200).sort((a, b) => a.y - b.y)[0];
    if (!pf) return { route: !!w.route, flow: w.flow, none: true };
    const free = pf.kind === 'branchL' ? 1 : -1, end = free > 0 ? pf.right : pf.left;
    let edges = 0; w.onEdge = () => { edges++; };
    const was = w.started; w.started = true;
    pl.frozen = false; pl.landedOn = null; pl.x = end + free * (10 + pl.bodyW / 2); pl.y = pf.y + 260; pl.prevY = pl.y; pl.vx = 0; pl.vy = -200; pl.setState('falling');
    let k = 0, landed = false;
    while (k++ < 300 && pl.y > pf.y - 150) { w.update(1 / 120); w.enemies.length = 0; w.platforms = [pf]; w.cam.y = pf.y - 420; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y; if (pl.landedOn) { landed = true; break; } }
    w.started = was;
    return { route: !!w.route, flow: w.flow, landed, edges, under: Math.round(pf.y - pl.y) };
  });
  check('a tower\'s stages keep the old edge: 10 px past its end he falls past it', tower.route && tower.flow === false && !tower.none && !tower.landed && tower.edges === 0, tower);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
