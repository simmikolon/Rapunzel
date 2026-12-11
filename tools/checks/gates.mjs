// The gates between the outside and the inside of the endless tower, all the way up (web/src/level.js GATE_FROM,
// GATE_EVERY, gateLayout; world.js twin, switchPlace). They ended at the trees' end, 400 m: whoever was inside
// there stayed inside for the rest of the round. Now the plan has them at every height: built ahead on fixed
// seeds, outside and inside, the first from 120 m and then one after another with no long stretch
// without; opposite the landing a branch below the trees, above them (where no trunk stands) a cloud that stays
// where it is, inside a ledge. And through one at 1700 m, both ways, in the browser: the place is the other one,
// what was under him is its like there (a ledge a cloud out in the sky, a cloud a ledge in the tower), and coming
// out up there it is the sky that is named. (The trees end at 2955 m since the endless climb's progression, journey.js:
// they hand over to the clouds from about 2607 m, and the first door outside stands from 105 m, `doorsFrom`; so the
// plan is built to 3900 m and the gate in the sky is stepped at 3500 m. Coming out, the wood he is in is said, or
// the part of the sky.) A tower's stages have no gate but the door at their end. Pictures.
// (Since 2026-12-05 a door from outside leads into a room, which has one door out, at its end: flow.js `visit`,
// visits.mjs. Here that is the room's name said on the way in; the inside with doors all the way up is a round
// begun inside by a helper, the tower as it was.)
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&rapunzel=0&doors=0&${query}`);      // (rapunzel=0: the tower without her balconies on the way, which end the plan built ahead; rapunzel.mjs has those)
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(() => { window.game.update = () => {}; });
};
const shot = async (page, name) => { await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/gates_${name}.png` }); };

// --- the plan: the tower built ahead to `top` px on `N` seeds, every gate with what stands in its row ---
const plan = (page, place, N, top) => page.evaluate(({ place, N, top }) => {
  const w = window.game.world, L = w.level, out = [];
  for (let seed = 1; seed <= N; seed++) {
    w.reset(seed, place);
    L.vaults = false;
    L.nextFlockY = L.nextCutY = Infinity;      // (built ahead of a prince who is not there, their plans would never be done)
    for (let y = 2000; y <= top; y += 2000) L.generateUpTo(y);
    for (const g of w.platforms.filter((q) => q.kind === 'gate' && !q.gold)) {
      const row = w.platforms.filter((q) => q !== g && Math.abs(q.y - g.y) < 40 && q.kind !== 'ribbon' && q.kind !== 'bow');
      out.push({ seed, y: Math.round(g.y), side: g.side, row: row.map((q) => ({ kind: q.kind, x: Math.round(q.x), cloud: q.cloud || null, size: q.size, dry: q.dry, drift: !!q.drift })) });
    }
  }
  L.vaults = true; w.reset(1, 'outside');
  return out;
}, { place, N, top });
const N = 6, TOP = 390000, HAND = 324000, TREES_END = 344000;      // (the trees hand over to the clouds from HAND, and no branch stands above TREES_END: altitude.js cloudAmount on the journey)
const FROM = { outside: 10500, inside: 12000 };      // (the first door: on the journey outside in its second chapter, journey.js `doorsFrom`; a round begun inside as it was, level.js GATE_FROM)
{
  const page = await open('at=20&weather=clear');
  await start(page);
  for (const place of ['outside', 'inside']) {
    const gates = await plan(page, place, N, TOP);
    const bySeed = (s) => gates.filter((g) => g.seed === s).map((g) => g.y).sort((a, b) => a - b);
    const first = [], last = [], gaps = [], counts = [];
    for (let s = 1; s <= N; s++) { const ys = bySeed(s); first.push(ys[0]); last.push(ys[ys.length - 1]); counts.push(ys.length); for (let i = 1; i < ys.length; i++) gaps.push(ys[i] - ys[i - 1]); }
    const high = gates.filter((g) => g.y >= 40000).length;
    check(`${place}: the first gate from ${FROM[place] / 100} m (within 50 m, or a little later where a dark stretch is in its way), and gates all the way up: some above 400 m in every tower, the last within 300 m of the top built`,
      first.every((y) => y >= FROM[place] && y < FROM[place] + 8000) && last.every((y) => y > TOP - 30000) && high >= 6 * N, { first: first.map((y) => Math.round(y / 100)), last: last.map((y) => Math.round(y / 100)), counts, above400: high });
    check(`${place}: one after another, 100 m apart at the least and never 300 m without one`, Math.min(...gaps) >= 10000 && Math.max(...gaps) < 30000, { least: Math.round(Math.min(...gaps) / 100), most: Math.round(Math.max(...gaps) / 100) });
    const opp = (g) => g.row.filter((q) => (q.x < 0 ? 'L' : 'R') !== g.side);
    const bad = [];
    for (const g of gates) {
      const o = opp(g);
      const want = place === 'inside' || g.y < HAND ? 'branch' : g.y > TREES_END ? 'cloud' : null;      // (between them the trees hand over to the clouds)
      if (o.length !== 1 || g.row.length !== 1) { bad.push({ y: g.y, row: g.row.map((q) => q.kind) }); continue; }
      const q = o[0];
      if (want === 'branch' && !(q.kind.startsWith('branch') && !q.dry)) bad.push({ y: g.y, kind: q.kind, dry: q.dry });
      if (want === 'cloud' && !(q.kind === 'cloud' && q.cloud === 'thick' && q.size !== 'small' && !q.dry && !q.drift)) bad.push({ y: g.y, kind: q.kind, cloud: q.cloud, size: q.size, drift: q.drift });
    }
    check(place === 'inside' ? 'inside: opposite the landing a healthy ledge, at every height, and nothing else in the row'
      : 'outside: opposite the landing a healthy branch below the trees, above them a cloud that is thick, not small, and stays where it is (no lantern, no storm cloud); nothing else in the row',
      bad.length === 0, { gates: gates.length, bad: bad.slice(0, 6), high: gates.filter((g) => g.y > TREES_END).slice(0, 3).map((g) => `${Math.round(g.y / 100)} m: ${g.row.map((q) => q.kind).join()}`) });
  }
  await page.close();
}

// --- through a gate at 1000 m, both ways ---
// The round's gate (built on until one comes, if a braid cut's stretch is at the start), the prince dropped onto
// its landing; what is under him before and after.
const through = async (query, name) => {
  const page = await open(query);
  await start(page);
  const before = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, L = w.level;
    L.nextPowerY = 1e9; L.nextFlockY = Infinity; w.nextWitchY = Infinity;
    // (a gate is on the tower's wall and its place in the prince's plane follows the camera: the camera is kept
    // where it is put, or the gate would be carried past him between two steps)
    window.__cam = null;
    window.__step = (n) => { for (let i = 0; i < n; i++) { if (window.__cam != null) { w.cam.y = window.__cam; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y; } w.update(1 / 120); w.enemies.length = 0; } };
    let gate = w.platforms.find((q) => q.kind === 'gate' && !q.gold);
    if (!gate) { L.nextCutY = Infinity; L.nextGateY = 0; for (let k = 0; k < 12 && !gate; k++) { L.cutPlan = null; L.flockPlan = null; L.generateUpTo(w.cam.top + 900 + 400 * (k + 1)); gate = w.platforms.find((q) => q.kind === 'gate' && !q.gold); } }
    if (!gate) return { none: true };
    window.__gate = gate;
    pl.frozen = true; pl.x = gate.x; pl.y = gate.y + 300; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0; pl.setState('falling');
    window.__cam = gate.y - 620;
    window.__step(1);
    L.generateUpTo(w.cam.top + 900);
    window.__step(1);
    // under the gate something of every kind that has a like, in the place of whatever the round has built there
    const P = gate.constructor;
    w.platforms = w.platforms.filter((q) => q === gate || q.y > gate.y - 60 || q.y < gate.y - 900);
    const add = (kind, dy, opts) => { const y = gate.y - dy, q = new P(kind, y, { ...opts, ly: P.worldToLayer(y, P.layerFactor(kind), w.cam.y) }); w.platforms.push(q); return q; };
    window.__under = w.placeName === 'outside'
      ? [add('cloud', 200, { x: -190, cloud: 'thick' }), add('cloud', 330, { x: 0, cloud: 'thick' }), add('cloud', 460, { x: 190, cloud: 'thick', size: 'wide' }), add('balcony', 590, { side: 'L', x: -210 }), add('skyLantern', 720, { x: 150 })]
      : [add('branchL', 200, { len: 'normal', style: 4 }), add('branchR', 330, { len: 'long', style: 4 }), add('gallery', 460, { side: 'L', x: -204 }), add('chandelier', 590)];
    window.__step(2);
    const opposite = w.platforms.filter((q) => q !== gate && Math.abs(q.y - gate.y) < 60 && q.kind !== 'ribbon' && q.kind !== 'bow').map((q) => q.kind);
    return { place: w.placeName, m: Math.round(gate.y / 100), opposite, under: window.__under.map((q) => q.kind) };
  });
  await shot(page, `${name}_1_before`);
  const after = before.none ? { likes: [], said: [] } : await page.evaluate(() => {
    const w = window.game.world, pl = w.player, gate = window.__gate;
    const said = []; const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); };
    pl.frozen = false; pl.x = gate.x; pl.y = gate.y + 60; pl.prevY = pl.y; pl.vx = 0; pl.vy = -300; pl.setState('falling');
    let n = 0; while (!w.passage && n++ < 200) window.__step(1);
    const entered = !!w.passage;
    n = 0; while (w.passage && n++ < 600) window.__step(1);
    window.__step(20);
    pl.frozen = true;
    window.__step(1);
    // what is now where each of them was (within 50 px: a thing on the wall is set by the camera)
    const like = (dy) => w.platforms.filter((q) => q !== gate && Math.abs(q.y - (gate.y - dy)) < 50).map((q) => `${q.kind}${q.kind === 'cloud' ? ':' + q.cloud + ':' + q.size : q.kind.startsWith('branch') ? ':' + q.len : ''}${q.kind === 'chandelier' || q.kind === 'ribbon' ? ' C' : q.x < -60 ? ' L' : q.x > 60 ? ' R' : ' C'}`).join('|');      // (what hangs on the chain or the braid is in the middle wherever its sway has it just now: up to 115 px up there)
    const above = w.platforms.filter((q) => q.y > gate.y + 100);
    return { entered, place: w.placeName, said, gateStays: w.platforms.includes(gate), hearts: pl.hearts, likes: [200, 330, 460, 590, 720].map(like), above: above.length, aboveKinds: [...new Set(above.map((q) => q.kind))].join() };
  });
  await shot(page, `${name}_2_after`);
  await page.close();
  return { before, after };
};
{
  const out = await through('at=3500&spawn=gate&weather=clear', 'sky_in');
  check('outside at 3500 m: a gate, a cloud opposite its landing', !out.before.none && out.before.place === 'outside' && out.before.m >= 3500 && out.before.opposite.join() === 'cloud', out.before);
  check('through it he is inside (in a room behind the door, whose name is said, and in the dark rooms that the lights are out), on the same landing, no heart lost, the tower\'s rows above him',
    out.after.entered && out.after.place === 'inside' && /^The [a-z ]+$/.test(out.after.said[0]) && out.after.said.slice(1).every((t) => t === 'The lights are out!' || t === 'Boost refilled!') && out.after.gateStays && out.after.hearts === 3 && out.after.above >= 3 && !/cloud|skyLantern|balcony|stork/.test(out.after.aboveKinds), out.after);
  check('and what was under him is its like in there: a cloud at a side a ledge on that side (a wide one a long ledge), a cloud in the middle a chandelier, a balcony a gallery, a sky lantern nothing',
    out.after.likes.join(';') === 'branchL:normal L;chandelier C;branchR:long R;gallery L;', out.after.likes);
}
{
  const out = await through('place=inside&at=3500&spawn=gate', 'sky_out');
  check('inside at 3500 m: a gate, a ledge opposite its landing', !out.before.none && out.before.place === 'inside' && out.before.m >= 3500 && /^branch[LR]$/.test(out.before.opposite.join()), out.before);
  check('through it he is outside, above the trees ("Above the trees" is said), the sky\'s rows above him',
    out.after.entered && out.after.place === 'outside' && out.after.said.includes('Above the trees') && !out.after.said.includes('Out into the forest!') && out.after.gateStays && out.after.hearts === 3 && out.after.above >= 3 && !/branch|gallery|chandelier/.test(out.after.aboveKinds), out.after);
  check('and what was under him is its like out there, where no trunk stands to carry a branch: a ledge a cloud (a long one a wide cloud), a gallery a cloud, a chandelier a ribbon on the braid',
    out.after.likes.join(';') === 'cloud:thick:normal L;cloud:thick:wide R;cloud:thick:normal L;ribbon C;', out.after.likes);
}
// below the trees it is as it was: a branch for a ledge, the forest named
{
  const out = await through('place=inside&at=200&spawn=gate', 'forest_out');
  check('below the trees it is as it was: a ledge is a branch out there, a gallery a branch, and it is the wood he comes out into that is said ("The lantern wood")',
    out.after.entered && out.after.place === 'outside' && out.after.said.includes('The lantern wood') && out.after.likes.join(';') === 'branchL:normal L;branchR:long R;branchL:normal L;ribbon C;', out.after);
}

// --- a tower's stage: no gate but the door at its end ---
{
  const page = await open('tower=3');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const tower = await page.evaluate(() => { const w = window.game.world; return { route: !!w.route, next: w.level.nextGateY, gates: w.platforms.filter((q) => q.kind === 'gate' && !q.gold && !q.exit && !q.used).length }; });
  check('a tower\'s stages have no gate on the way', tower.route && tower.next === Infinity, tower);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
