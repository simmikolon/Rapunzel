// The endless tower's waves (web/src/flow.js `wave`: a stretch as an arc, its rest's floor and its gift), in the
// browser.
// The plan, built ahead on fixed seeds, outside and inside: within a stretch (90 m) the creatures stand in an
// arc, few in its first 15 m (the quiet beginning: only the stretch's lead, never two in a row), most between
// 45 m and 67 m (the peak, at two thirds), fewer at the end, nobody in the rest; in four stretches of five the
// first to stand is the stretch's lead; above the height where the budget's line ends the peak is higher (than
// with `more` 0, and than by the old rule) and the beginning is not, and no ten metres have more than five
// (`heap`); the tower's first stretch has as few as it had. Every stretch's rest has a floor across the width,
// in its first row or, where a gate stands there, the next: two long branches under the trees, three clouds
// above them, two long ledges inside; and a gift is noted for it. No heart comes by chance in the rows
// (with `hearts` true and by the old rule they do). By the old rule (`wave` null) a stretch is the rise it was
// and has no floor. Then, the world stepped by hand: the gift is said when the floor comes into the picture, a
// heart if he is missing one, a lantern if not, and the lantern stays where it is; taken, the heart heals and
// the lantern fills the boost. The witch does not set out in a stretch's beginning, past its peak or in its
// rest, and does on its rise; crossing or taking aim when he comes into a rest, she flies on without a dive.
// And who has other rules: a tower's stage, and a visit with ?flow=0. Pictures.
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
// A round begun, the game's own clock stopped: the world is stepped by hand from here on.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(() => { window.game.update = () => {}; });
};
const shot = async (page, name) => { await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/waves_${name}.png` }); };

// --- the plan ---
// The endless tower built ahead to `top` px on `N` seeds (no flocks and no braid cuts: built ahead of a prince
// who is not there, their plans would never be done). `wave`: null is a stretch as it was, an object other
// numbers for it; `hearts`: how many the prince has while it is built.
const plan = (page, place, N, top, { wave, gates = false, hearts = 3, heap = 0 } = {}) => page.evaluate(async ({ place, N, top, wave, gates, hearts, heap }) => {
  const { FLOW } = await import('/src/flow.js');
  const { Heart } = await import('/src/pickups.js');
  const { JOURNEY, budgetAt } = await import('/src/journey.js');
  const w = window.game.world, L = w.level, was = FLOW.wave, heapWas = FLOW.heap, heapsWas = JOURNEY.heap;
  if (wave !== undefined) FLOW.wave = wave && { ...was, ...wave };
  if (heap) { FLOW.heap = heap; JOURNEY.heap = [[0, heap]]; }      // (on the journey's curve the heap is the journey's, journey.js `heap`)
  const FREE = ['magpie', 'gingerbread'], CYCLE = 9000;
  const out = { rows: [], creatures: [], floors: [], gifts: [], heartsInRows: 0, stretches: 0 };
  const make = L.makeRow;
  for (let seed = 1; seed <= N; seed++) {
    w.reset(seed, place);
    w.player.hearts = hearts;
    L.gates = gates; L.vaults = false;
    L.nextFlockY = L.nextCutY = Infinity;
    L.makeRow = function () {
      const y = this.nextY, n = w.enemies.length, np = w.platforms.length, nk = w.pickups.length;
      make.call(this);
      if (y >= top) return;
      const k = Math.floor(y / CYCLE), cast = this.flow ? this.castOf(y) : null;
      const mine = []; for (let i = n; i < w.enemies.length; i++) if (!FREE.includes(w.enemies[i].kind)) mine.push(w.enemies[i].kind);
      out.rows.push({ seed, y, n: mine.length });
      for (const kind of mine) out.creatures.push({ seed, y, kind, lead: !!cast && cast.lead === kind, known: this.flow ? this.rankOf(y, kind) != null : true });
      for (let i = nk; i < w.pickups.length; i++) if (w.pickups[i] instanceof Heart) out.heartsInRows++;
      const made = w.platforms.slice(np), rest = made.filter((q) => q.rest);
      if (rest.length) {
        // how much of the width the floor leaves open: the widest gap between its parts and to the picture's edges
        const parts = rest.map((q) => [q.left, q.right]).sort((a, b) => a[0] - b[0]);
        let gap = Math.max(0, parts[0][0] + 384), at = parts[0][1];
        for (const [l, r] of parts.slice(1)) { gap = Math.max(gap, l - at); at = Math.max(at, r); }
        gap = Math.max(gap, 384 - at);
        out.floors.push({ seed, y, k, phase: y % CYCLE, kinds: rest.map((q) => q.kind + (q.len ? ':' + q.len : q.size ? ':' + q.size : '')).join('+'), widestGap: Math.round(gap), creatures: mine.length, gate: made.some((q) => q.kind === 'gate') });
      }
    };
    for (let y = 2000; y <= top + 2000; y += 2000) L.generateUpTo(y);
    L.makeRow = make;
    out.gifts.push(...L.gifts.filter((g) => g.y < top).map((g) => ({ seed, x: Math.round(g.x), y: g.y })));
    out.stretches += Math.floor(top / CYCLE);
  }
  out.lineEnds = (FLOW.most - FLOW.base[place]) / FLOW.per100 * 100;      // m
  out.grow = FLOW.wave ? [10000, 150000, 200000, 240000].map((y) => +L.waveGrow(y).toFixed(2)) : null;
  out.wave = FLOW.wave ? { ...FLOW.wave } : null;
  out.curved = !!L.curved; out.budget = [225000, 297000, 378000, 478000].map((y) => +budgetAt(y).toFixed(1));
  FLOW.wave = was; FLOW.heap = heapWas; JOURNEY.heap = heapsWas; L.gates = true; L.vaults = true; w.reset(1, place);
  return out;
}, { place, N, top, wave, gates, hearts, heap });
// Creatures to 100 m of climb in a part of every stretch (`a` to `b` px into it), between two heights.
const density = (pl, N, a, b, from, to) => {
  const CYCLE = 9000, k0 = Math.ceil(from / CYCLE), k1 = Math.floor(to / CYCLE);
  const n = pl.creatures.filter((e) => { const k = Math.floor(e.y / CYCLE), ph = e.y % CYCLE; return k >= k0 && k < k1 && ph >= a && ph < b; }).length;
  return +(n / (N * (k1 - k0) * (b - a) / 10000)).toFixed(1);
};
const arc = (pl, N, from, to) => ({ beginning: density(pl, N, 0, 1500, from, to), rise: density(pl, N, 1500, 4500, from, to), peak: density(pl, N, 4500, 6750, from, to), end: density(pl, N, 6750, 7500, from, to), rest: density(pl, N, 7500, 9000, from, to), all: density(pl, N, 0, 9000, from, to) });

for (const place of ['outside', 'inside']) {
  const page = await open(`place=${place}`);
  await start(page);
  const N = 10, top = 261000, inside = place === 'inside';
  const pl = await plan(page, place, N, top), old = await plan(page, place, N, top, { wave: null }), flat = await plan(page, place, N, top, { wave: { more: 0 } }), loose = await plan(page, place, N, top, { heap: 99 });
  // (Outside the endless tower is on its journey's curve, journey.js: so few stand in its first two chapters that a
  // stretch's one certain lead is most of them, and the arc is measured from Rapunzel's third balcony to her fifth.)
  const lo = inside ? [27000, 108000] : [108000, 225000];
  const low = arc(pl, N, lo[0], lo[1]), high = arc(pl, N, 198000, 261000), was = arc(old, N, lo[0], lo[1]), wasHigh = arc(old, N, 198000, 261000), flatHigh = arc(flat, N, 198000, 261000);
  // (inside a wisp stands where the lights are out, in a rest too, and a room's own in a beginning: their place's own rule)
  check(`${place}, a stretch is an arc: few in its first 15 m, most between 45 m and 67 m, fewer at its end, nobody in its rest, and as many in all as by the old rule (which was a plateau)`,
    low.beginning <= (inside ? 0.75 : 0.6) * low.all && low.peak >= 1.5 * low.all && low.peak > low.rise && low.peak > low.end && low.rest <= (inside ? 1 : 0) && Math.abs(low.all - was.all) <= 0.15 * was.all && was.beginning >= 0.8 * was.all && was.peak <= 1.4 * was.all,
    { [inside ? 'to100mBetween270And1080m' : 'to100mBetween1080And2250m']: low, byTheOldRule: was });
  if (inside) check('above the height where the line ends the peaks are higher (than with `more` 0, and than by the old rule) and the beginnings are not',
    high.peak >= 1.2 * flatHigh.peak && high.peak >= 1.6 * wasHigh.peak && high.beginning <= flatHigh.beginning + 1.5 && high.beginning <= 0.7 * wasHigh.beginning && high.rest <= (inside ? 1 : 0) && pl.grow[0] === 1 && pl.grow[2] > 1.4 && pl.grow[3] > pl.grow[2],
    { lineEndsAtM: Math.round(pl.lineEnds), peakTimesAt100_1500_2000_2400m: pl.grow, to100mBetween1980And2610m: high, withMore0: flatHigh, byTheOldRule: wasHigh });
  // (On the journey the line does not end: how many stand is its curve's, which goes on rising beyond its last line,
  // so the peaks are not raised by `more` on top of that; they are higher than a plateau's as they are lower down.)
  else check('outside the journey\'s curve says how many stand, and it goes on rising beyond its last line; the peaks are not raised on top of that (`more` changes nothing) and are higher than by the old rule, the beginnings lower',
    pl.curved && pl.grow.every((g) => g === 1) && high.peak === flatHigh.peak && high.peak >= 1.2 * wasHigh.peak && high.beginning <= 0.7 * wasHigh.beginning && high.rest <= 0 && pl.budget[0] < pl.budget[1] && pl.budget[1] < pl.budget[2] && pl.budget[2] < pl.budget[3],
    { budgetTo100mAt2250_2970_3780_4780m: pl.budget, peakTimes: pl.grow, to100mBetween1980And2610m: high, withMore0: flatHigh, byTheOldRule: wasHigh });
  // the beginning: only the lead (and who stands by a rule of its own: a room's, the dark's), never two in a row
  const CY = 9000, begin = pl.creatures.filter((e) => e.y % CY < 1500 && e.y >= CY), astray = begin.filter((e) => e.known && !e.lead);
  const twos = pl.rows.filter((r) => r.y % CY < 1500 && pl.creatures.filter((e) => e.seed === r.seed && e.y === r.y && e.known).length >= 2).length;
  // who opens a stretch: the first of the casts' kinds to stand in it
  const opener = {}; for (const e of pl.creatures) { const key = e.seed + ':' + Math.floor(e.y / CY); if (e.known && e.y >= CY && opener[key] === undefined) opener[key] = e.lead; }
  const opened = Object.values(opener), byLead = opened.filter(Boolean).length / opened.length;
  check('in a stretch\'s beginning only its lead stands, never two in a row; and the first to stand in a stretch is its lead in four stretches of five', astray.length === 0 && twos === 0 && byLead >= 0.72,
    { othersOfTheCastsInABeginning: astray.slice(0, 5), rowsWithTwo: twos, stretchesTheirLeadOpens: +byLead.toFixed(2), ofStretches: opened.length });
  const first = density(pl, N, 0, 9000, 0, 9000), firstWas = density(old, N, 0, 9000, 0, 9000);
  check('the tower\'s first stretch has as few as it had', Math.abs(first - firstWas) <= 0.6 && first <= (inside ? 2 : 3.5), { to100m: first, byTheOldRule: firstWas });
  // no heap, all the way up: a sliding ten metres never hold more than `heap`
  const heapOf = (p) => { let most = 0; const by = {}; for (const e of p.creatures) (by[e.seed] = by[e.seed] || []).push(e.y); for (const k in by) { const ys = by[k].sort((a, b) => a - b); for (let i = 0, j = 0; i < ys.length; i++) { while (ys[i] - ys[j] >= 1000) j++; most = Math.max(most, i - j + 1); } } return most; };
  const heap = heapOf(pl), heapLoose = heapOf(loose);
  // (outside, on the journey's curve, the peaks up to 2600 m do not come to six by themselves: the guard is for further up)
  check(`no heap all the way up: no ten metres with more than five (${inside ? 'without `heap` the high peaks have six and more' : 'and no more without the guard either, up to 2600 m'})`, heap <= 5 && (inside ? heapLoose >= 6 : heapLoose >= heap), { mostInTenMetres: heap, withoutTheGuard: heapLoose });
  // the rest's floor
  const perStretch = {}; for (const f of pl.floors) perStretch[f.seed + ':' + f.k] = (perStretch[f.seed + ':' + f.k] || 0) + 1;
  const kinds = {}; for (const f of pl.floors) kinds[f.kinds] = (kinds[f.kinds] || 0) + 1;
  // (inside a ledge is a branch by its kind: two long ones, one from each pillar)
  const wide = pl.floors.every((f) => f.widestGap <= 150), firstRow = pl.floors.filter((f) => f.phase < 7500 + 500).length;
  const right = pl.floors.every((f) => (inside || f.y < 40000 ? /^branch\w:long\+branch\w:long$/ : /^(branch\w:long\+branch\w:long|cloud:normal\+cloud:normal\+cloud:normal)$/).test(f.kinds));
  check(`every stretch's rest begins with a floor across the width (${inside ? 'two long ledges' : 'two long branches under the trees, three clouds above them'}): one to a stretch, in the rest's first row nearly always, nobody on it`, pl.floors.length === pl.stretches && Object.values(perStretch).every((n) => n === 1) && pl.floors.every((f) => f.phase >= 7500 && f.creatures === 0) && firstRow >= 0.97 * pl.floors.length && wide && right,
    { floors: pl.floors.length, stretches: pl.stretches, inTheRestsFirstRow: firstRow, widestGapPx: Math.max(...pl.floors.map((f) => f.widestGap)), madeOf: kinds });
  const G = pl.wave.gift;
  check('and a gift is noted for each, to one side of the middle', pl.gifts.length === pl.floors.length && pl.gifts.every((g) => Math.abs(g.x) >= G[0] && Math.abs(g.x) <= G[1] && pl.floors.some((f) => f.seed === g.seed && f.y === g.y)) && pl.gifts.some((g) => g.x < 0) && pl.gifts.some((g) => g.x > 0),
    { gifts: pl.gifts.length, xFrom: Math.min(...pl.gifts.map((g) => Math.abs(g.x))), xTo: Math.max(...pl.gifts.map((g) => Math.abs(g.x))) });
  // with the doors open a gate may stand in the rest's first row: the floor is the next row then
  const gated = await plan(page, place, N, top, { gates: true }), late = gated.floors.filter((f) => f.phase >= 8000);
  check('with the tower\'s doors open every rest has its floor too, a row further up where a door stands in its first', gated.floors.length === gated.stretches && gated.floors.every((f) => f.phase >= 7500 && !f.gate) && late.length >= 1 && late.length <= gated.floors.length * 0.2,
    { floors: gated.floors.length, stretches: gated.stretches, aRowFurtherUp: late.length });
  // hearts
  const missing = await plan(page, place, N, 108000, { hearts: 2 }), chance = await plan(page, place, N, 108000, { hearts: 2, wave: { hearts: true } }), oldMissing = await plan(page, place, N, 108000, { hearts: 2, wave: null }), last = await plan(page, place, N, 108000, { hearts: 1 });
  check('no heart comes by chance in the rows while one is missing (with `hearts` true and by the old rule some do); down to his last, the one that is certain still comes', missing.heartsInRows === 0 && chance.heartsInRows >= N * 3 && oldMissing.heartsInRows >= N * 3 && last.heartsInRows >= N * 3,
    { missingOne: missing.heartsInRows, withHeartsTrue: chance.heartsInRows, byTheOldRule: oldMissing.heartsInRows, atHisLast: last.heartsInRows });
  check('by the old rule (`wave` null) a stretch has no floor and no gift', old.floors.length === 0 && old.gifts.length === 0 && old.grow === null, { floors: old.floors.length, gifts: old.gifts.length });
  await page.close();
}

// --- the gift ---
// The next rest's floor above the start, the camera held a little under it; the prince hangs frozen under the
// floor, so that nothing is taken until he is put onto the gift.
const toFloor = (page, hearts, boost) => page.evaluate(({ hearts, boost }) => {
  const w = window.game.world, pl = w.player, L = w.level;
  L.nextPowerY = 1e9; w.nextWitchY = Infinity; L.nextCutY = L.nextFlockY = Infinity; L.cutPlan = null; L.flockPlan = null;
  pl.hearts = hearts; pl.boost = boost;
  let floor = null;
  for (let k = 0; k < 40 && !floor; k++) { L.generateUpTo(w.cam.top + 900 + 500 * k); floor = w.platforms.find((q) => q.rest); }
  const before = w.pickups.filter((k) => k.rest).length, noted = L.gifts.length;
  window.__pin = floor.y - 1700;      // the floor is above the picture still
  window.__step = (n) => { for (let i = 0; i < n; i++) { w.cam.y = window.__pin; w.cam.target = window.__pin; w.cam.maxY = window.__pin; w.update(1 / 120); } };
  pl.frozen = true; pl.x = -40; pl.y = window.__pin + 300; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0; pl.setState('falling');
  window.__step(2);
  const early = w.pickups.filter((k) => k.rest).length;
  window.__pin = floor.y - 520;       // and now it is in it
  pl.y = floor.y - 330; pl.prevY = pl.y;
  window.__step(2);
  const gifts = w.pickups.filter((k) => k.rest), g = gifts[0];
  const y0 = g && g.y; window.__step(240);
  window.__floor = floor; window.__gift = g;
  return { floorM: +(floor.y / 100).toFixed(1), phaseM: Math.round(floor.y % 9000 / 100), noted, before, early, gifts: gifts.length, kind: g && g.kind, dx: g && Math.round(g.x), above: g && Math.round(y0 - floor.y), movedIn2s: g && Math.round(Math.abs(g.y - y0)), stillNoted: L.gifts.filter((q) => q.y === floor.y).length };
}, { hearts, boost });
const take = (page) => page.evaluate(() => {
  const w = window.game.world, pl = w.player, g = window.__gift, f = window.__floor;
  const was = { hearts: pl.hearts, boost: pl.boost };
  pl.frozen = false; pl.x = g.x; pl.y = g.y - 20; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0;
  window.__step(3);
  return { was, hearts: pl.hearts, boost: +pl.boost.toFixed(2), taken: !g.alive, onTheFloor: f.rest === true };
});
{
  const page = await open('place=outside&at=150&weather=clear');
  await start(page);
  const a = await toFloor(page, 2, 3);
  await shot(page, 'floor_heart');
  check('the gift is said when the floor comes into the picture, not before: missing a heart, it is a heart over the floor', a.noted >= 1 && a.before === 0 && a.early === 0 && a.gifts === 1 && a.kind === 'heart' && a.above > 60 && a.above < 140 && Math.abs(a.dx) >= 120 && Math.abs(a.dx) <= 200 && a.stillNoted === 0, a);
  const t = await take(page);
  check('taken, it heals him', t.taken && t.was.hearts === 2 && t.hearts === 3, t);
  await page.close();
}
{
  const page = await open('place=outside&at=150&weather=clear');
  await start(page);
  const a = await toFloor(page, 3, 0.4);
  await shot(page, 'floor_lantern');
  check('with all his hearts it is a lantern, and it stays where it is (a lantern elsewhere drifts up)', a.gifts === 1 && a.kind === 'lantern' && a.movedIn2s <= 2 && a.above > 60 && a.above < 140, a);
  const t = await take(page);
  check('taken, it fills the boost', t.taken && t.was.boost < 1 && t.boost === 3, t);
  await page.close();
}
// (above the trees: they end at 2955 m on the endless tower's journey, journey.js; and begun 45 m under the rest's floor, so that
// it comes into the picture with the hearts this step gives him, whatever met him at the start)
for (const [query, name] of [['place=outside&at=3600&weather=clear', 'floor_sky'], ['place=inside&at=330', 'floor_inside']]) {
  const page = await open(query);
  await start(page);
  const a = await toFloor(page, name === 'floor_sky' ? 3 : 2, 3);
  await shot(page, name);
  check(`${name === 'floor_sky' ? 'above the trees the floor is three clouds' : 'inside it is two long ledges'}, and its gift lies over it`, a.gifts === 1 && (name === 'floor_sky' ? a.kind === 'lantern' : a.kind === 'heart'), a);
  await page.close();
}

// --- the witch ---
{
  const page = await open('place=outside&at=400&weather=clear');
  await start(page);
  // The prince held at a height `ph` px into a stretch, the picture empty, the witch due: does she set out?
  const due = (ph, wave) => page.evaluate(async ({ ph, wave }) => {
    const { FLOW } = await import('/src/flow.js');
    const w = window.game.world, pl = w.player, was = FLOW.wave;
    if (wave === null) FLOW.wave = null;
    for (const e of w.enemies) e.alive = false; w.enemies.length = 0;
    const y = 45000 + ph;
    w.cam.y = y - 500; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y;
    pl.frozen = true; pl.x = 0; pl.y = y; pl.prevY = y; pl.maxY = y; pl.vx = 0; pl.vy = 0; pl.seen = true;
    w.level.nextCutY = w.level.nextFlockY = Infinity; w.level.cutPlan = null; w.level.flockPlan = null;
    w.nextWitchY = y - 100;
    for (const e of w.enemies) e.alive = false; w.enemies.length = 0;
    w.update(1 / 120);
    const witch = w.enemies.filter((e) => e.kind === 'witch').length, pace = w.level.pacingAt(y);
    for (const e of w.enemies) e.alive = false; w.enemies.length = 0;
    FLOW.wave = was;
    return { witch, inView: w.creaturesInView(), intro: !!pace.intro, late: !!pace.late, rest: !!pace.breather };
  }, { ph, wave });
  const at = { beginning: await due(600), rise: await due(3000), pastThePeak: await due(6600), rest: await due(8000) };
  const old = { beginning: await due(600, null), pastThePeak: await due(6600, null) };
  check('the witch does not set out in a stretch\'s beginning, past its peak or in its rest, and does on its rise (by the old rule she does in a beginning and at the end too)',
    at.beginning.witch === 0 && at.rise.witch === 1 && at.pastThePeak.witch === 0 && at.rest.witch === 0 && old.beginning.witch === 1 && old.pastThePeak.witch === 1, { ...at, byTheOldRule: old });
  // A witch about, the prince put into the rest: she flies on. `when`: the phase of hers he is put there in.
  const breaksOff = (when, restPh, wave) => page.evaluate(async ({ when, restPh, wave }) => {
    const { FLOW } = await import('/src/flow.js');
    const w = window.game.world, pl = w.player, was = FLOW.wave;
    for (const e of w.enemies) e.alive = false; w.enemies.length = 0;
    const base = 45000, put = (y) => { w.cam.y = y - 500; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y; pl.frozen = true; pl.x = 0; pl.y = y; pl.prevY = y; pl.maxY = y; pl.vx = 0; pl.vy = 0; pl.seen = true; pl.invuln = 0; };
    put(base + 3000);
    w.nextWitchY = base; w.update(1 / 120);
    const witch = w.enemies.find((e) => e.kind === 'witch');
    if (!witch) { return { none: true }; }
    w.nextWitchY = Infinity;
    const seen = []; let t = 0, dived = false, hurt = pl.hearts;
    const note = () => { if (seen[seen.length - 1] !== witch.phase) seen.push(witch.phase); if (witch.phase === 'dive') dived = true; };
    while (witch.alive && witch.phase !== when && t < 8) { put(base + 3000); w.update(1 / 120); t += 1 / 120; note(); }
    if (wave === null) FLOW.wave = null;
    const from = witch.phase;
    while (witch.alive && t < 16) { put(base + restPh); w.update(1 / 120); t += 1 / 120; note(); }
    FLOW.wave = was;
    return { from, phases: seen, dived, lost: !!witch.lost, gone: !witch.alive, hearts: pl.hearts, heartsWere: hurt };
  }, { when, restPh, wave });
  const cross = await breaksOff('cross', 8000), aim = await breaksOff('aim', 8000), begin = await breaksOff('cross', 600), oldCross = await breaksOff('cross', 8000, null);
  check('crossing or taking aim when he comes into a rest (or into the next beginning), she flies on and does not dive; by the old rule she dives',
    cross.from === 'cross' && !cross.dived && cross.lost && cross.gone && aim.from === 'aim' && !aim.dived && aim.lost && aim.gone && begin.lost && !begin.dived && oldCross.dived, { cross, aim, intoABeginning: begin, byTheOldRule: oldCross });
  await page.close();
}

// --- who has other rules ---
{
  const page = await open('stages=1&tower=2');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing' || window.game.mode === 'countdown', null, { timeout: 15000 }).catch(() => {});
  const tower = await page.evaluate(() => {
    window.game.update = () => {};
    const w = window.game.world, L = w.level;
    for (let y = 2000; y <= 16000; y += 2000) L.generateUpTo(y);
    return { route: !!w.route, flow: !!L.flow, floors: w.platforms.filter((q) => q.rest).length, gifts: L.gifts.length, restGifts: w.pickups.filter((k) => k.rest).length };
  });
  check('a tower\'s stage has no wave: no floor of a rest and no gift', tower.route && !tower.flow && tower.floors === 0 && tower.gifts === 0 && tower.restGifts === 0, tower);
  await page.close();
}
{
  const page = await open('place=outside&at=20&flow=0');
  await start(page);
  const off = await page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    const w = window.game.world, L = w.level;
    for (let y = 2000; y <= 40000; y += 2000) L.generateUpTo(y);
    const P = L.pacingAt(3000);
    return { on: FLOW.on, flow: !!L.flow, floors: w.platforms.filter((q) => q.rest).length, gifts: L.gifts.length, intro: P.intro === undefined, enemyAt30m: +P.enemy.toFixed(2) };
  });
  check('?flow=0 is a visit to the tower as it was: no floors, no gifts, a stretch the old rise', off.on === false && !off.flow && off.floors === 0 && off.gifts === 0 && off.intro && off.enemyAt30m === 0.93, off);
  await page.close();
}

await browser.close();
if (errors.length) console.log('PAGE ERRORS', [...new Set(errors)].join(' | '));
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
