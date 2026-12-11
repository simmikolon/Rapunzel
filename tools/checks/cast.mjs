// The endless tower's flow (web/src/flow.js: a cast, a budget, seen first), in the browser.
// The plan, built ahead on fixed seeds, outside and inside: every stretch (90 m) has a cast, its lead is who
// comes into the tower there, two in the cast of the first three stretches and three from then on; nobody
// stands before its stretch; who stands is mostly the cast, and the lead in nearly every stretch of its own;
// how many stand follows the budget's line, rising with the height from stretch to stretch (within a stretch
// they stand in an arc: waves.mjs), with no heap (no ten metres with more than four, but where a room's own
// is the fifth) and nobody in a stretch's rest; a room's own creature stands in its room as often as its own
// rule says. With the old rules (FLOW.on false) the same seeds have seven kinds and more from 120 m and heaps of
// five and more: so the switch is seen to work. Then, the world stepped by hand: a crow flies to and fro
// between the trunks, never out of the picture, never faster than `crow.most`, at its own height whatever
// the prince does (with the old rules it leaves by one edge, comes back by the other and makes for his
// height); a window guard is there to be seen while he waits, his pike upright and harmless, levels it at the
// prince for `grabber.windup` before the thrust, harmless until then (with the old rules he is hidden, and
// half a second is all); the witch's first dive is due later (on the journey after Rapunzel's first balcony) and waits while more than one
// creature is in the picture. And who has other rules: a tower (its stages), and a visit with ?flow=0.
// Pictures.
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
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/cast_${name}.png` }); };

// --- the plan ---
// What stands in the endless tower built ahead to `top` px on `N` seeds, each creature with the row it was
// rolled in; `flow` false is the tower by its old rules.
const plan = (page, place, N, top, flow) => page.evaluate(async ({ place, N, top, flow }) => {
  const { FLOW } = await import('/src/flow.js');
  const w = window.game.world, L = w.level, was = FLOW.on;
  FLOW.on = flow;
  const FREE = ['magpie', 'gingerbread'], CYCLE = 9000, REST = 1500;
  const out = { casts: [], rows: [] };
  const make = L.makeRow;
  for (let seed = 1; seed <= N; seed++) {
    w.reset(seed, place);
    out.debut = L.debut.map((row) => row.slice());      // (who comes in when, as this tower has it: outside the journey's woods say, journey.js)
    L.gates = false; L.vaults = false;
    L.nextFlockY = L.nextCutY = Infinity;      // (built ahead of a prince who is not there, their plans would never be done)
    const mine = [];
    L.makeRow = function () { const y = this.nextY, n = w.enemies.length; make.call(this); for (let i = n; i < w.enemies.length; i++) mine.push({ seed, y, kind: w.enemies[i].kind, room: this.zone(y).room || null }); };
    for (let y = 2000; y <= top; y += 2000) L.generateUpTo(y);
    L.makeRow = make;
    out.rows.push(...mine.filter((e) => !FREE.includes(e.kind) && e.y < top));
    if (flow) for (let k = 0; k * CYCLE < top; k++) { const c = L.castOf(k * CYCLE + 100); out.casts.push({ seed, k, lead: c.lead, cast: c.cast.slice() }); }
  }
  L.gates = true; L.vaults = true; FLOW.on = was; w.reset(1, 'outside');
  out.cycle = CYCLE; out.rest = REST;
  out.line = { base: FLOW.base, per100: FLOW.per100, most: FLOW.most };
  return out;
}, { place, N, top, flow });
const read = (pl, N, top, place) => {
  const { rows, casts, debut, cycle, rest } = pl, K = Math.round(top / cycle);
  const debutOf = (kind) => debut.findIndex((row) => row.includes(kind));
  const castAt = (seed, k) => casts.find((c) => c.seed === seed && c.k === k);
  const r = {};
  // the casts
  r.leads = debut.map((row, k) => !row.length || casts.filter((c) => c.k === k).every((c) => c.lead === row[0]));      // (a stretch nobody comes in with has a lead of those known)
  r.sizes = [...new Set(casts.filter((c) => c.k < (place === 'outside' ? 1 : 3)).map((c) => c.cast.length))].join() + ' then ' + [...new Set(casts.filter((c) => c.k >= (place === 'outside' ? 1 : 3)).map((c) => c.cast.length))].join();
  r.chapters = [[0, 1], [1, 5], [5, 99]].map(([a, b]) => [...new Set(casts.filter((c) => c.k >= a && c.k < b).map((c) => c.cast.length))].join()).join(' ');      // (by the journey's first chapters: one stretch, four, and the rest)
  r.unknown = casts.filter((c) => c.cast.some((kind) => debutOf(kind) < 0 || debutOf(kind) > c.k)).length;
  r.sameLead = casts.filter((c) => c.k > 0 && c.cast.length > 1 && !(debut[c.k] || []).length && castAt(c.seed, c.k - 1).lead === c.lead).length;      // (where the cast is one kind alone, the journey's first chapter, it leads every time)
  // nobody before its stretch
  r.early = rows.filter((e) => debutOf(e.kind) >= 0 && e.y < debutOf(e.kind) * cycle).map((e) => `${e.kind}@${Math.round(e.y / 100)}`);
  // who stands: the cast's share of the casts' kinds, and the stretches without their lead
  const known = rows.filter((e) => debutOf(e.kind) >= 0);
  if (casts.length) {
    r.castShare = +(known.filter((e) => castAt(e.seed, Math.floor(e.y / cycle)).cast.includes(e.kind)).length / known.length).toFixed(2);
    r.noLead = +(casts.filter((c) => !rows.some((e) => e.seed === c.seed && Math.floor(e.y / cycle) === c.k && e.kind === c.lead)).length / casts.length).toFixed(2);
    r.leadOf = +(known.filter((e) => castAt(e.seed, Math.floor(e.y / cycle)).lead === e.kind).length / known.length).toFixed(2);
  }
  // how many: to every 100 m, in every whole stretch (creatures to 100 m of it: a stretch is an arc, flow.js
  // `wave`, so that 100 m of tower hold now a peak and now two), and in ten metres
  r.per100m = []; for (let b = 0; b * 10000 < top; b++) r.per100m.push(+(rows.filter((e) => Math.floor(e.y / 10000) === b).length / N).toFixed(1));
  r.perStretch = []; for (let k = 0; (k + 1) * cycle <= top; k++) r.perStretch.push(+(rows.filter((e) => Math.floor(e.y / cycle) === k).length / N / (cycle / 10000)).toFixed(1));
  const win = {}; for (const e of rows) { const key = e.seed + ':' + Math.floor(e.y / 1000); win[key] = (win[key] || 0) + 1; }
  const counts = Object.values(win), three = Object.keys(win).filter((key) => win[key] >= 3);
  const atPeak = three.filter((key) => { const ph = (+key.split(':')[1] * 1000) % cycle; return ph >= 3000 && ph < cycle - rest; });
  r.tenMetres = { most: Math.max(...counts), threeAndMore: +(counts.filter((c) => c >= 3).length / counts.length).toFixed(3), ofThemAtAPeak: three.length ? +(atPeak.length / three.length).toFixed(2) : 1, fiveAndMore: counts.filter((c) => c >= 5).length };
  // (a wisp where the lights are out inside is the dark's own: it is there in a rest too, as it was)
  r.inRest = rows.filter((e) => e.y % cycle >= cycle - rest && !(place === 'inside' && e.kind === 'wisp')).map((e) => `${e.kind}@${Math.round(e.y / 100)}`);
  // how many kinds are met between 120 m and 180 m (the old rules bring seven in at 120 m), and how many of them
  // are the casts' (the witch's apprentice comes by her own rule, wherever the tower is)
  r.kindsFrom120 = [...new Set(rows.filter((e) => e.y >= 12000 && e.y < 18000).map((e) => e.kind))].sort();
  r.castKindsFrom120 = r.kindsFrom120.filter((kind) => debutOf(kind) >= 0);
  r.K = K;
  return r;
};
{
  const page = await open('place=outside');
  const N = 12, top = 130000;
  const now = read(await plan(page, 'outside', N, top, true), N, top, 'outside'), old = read(await plan(page, 'outside', N, top, false), N, top, 'outside');
  // (On the journey, journey.js, the first chapter's one wood has crows and nobody else, the second chapter's four
  // the squirrel beside them, and from the third chapter on there are enough for a cast of three.)
  check('outside, a stretch has a cast: its lead is who comes into the tower there (on the journey a wood says who, journey.js), the crow alone in the first stretch, two in the cast of the next four and three from the third chapter on (two in its first two woods, the backdrop of the spell, where nobody new lives), all of them known by then, and where nobody comes in no lead twice running',
    now.leads.every(Boolean) && now.sizes === '1 then 2,3' && /^1 2 (2,)?3$/.test(now.chapters) && now.unknown === 0 && now.sameLead === 0, { leads: now.leads, sizes: now.sizes, chapters: now.chapters, unknown: now.unknown, sameLead: now.sameLead });
  check('nobody stands before its stretch', now.early.length === 0, now.early.slice(0, 8));
  check('who stands is mostly the cast, the lead more than a third of them, and few stretches are without their lead', now.castShare >= 0.7 && now.leadOf >= 0.34 && now.noLead <= 0.2, { castShare: now.castShare, leadOf: now.leadOf, stretchesWithoutLead: now.noLead });
  const p = now.perStretch, mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  // (the journey's curve, journey.js `curve`: one to 100 m at the lawn, two at Rapunzel's first balcony, four and a half at her second, eight and a half at her third)
  check('how many stand rises with the height, stretch by stretch: one to 100 m at the most in the first (the edge of the forest, the first chapter), three or four at the beginning of the second, about eight in the last five (from 810 m), never more than the curve\'s budget and a little, each third of the way more than the one before',
    p.length === 14 && p[0] <= 1.5 && p[1] >= 1.5 && p[2] <= 4 && mean(p.slice(9, 14)) >= 6.5 && Math.max(...p) <= 12 && mean(p.slice(0, 4)) < mean(p.slice(4, 9)) - 1 && mean(p.slice(4, 9)) < mean(p.slice(9, 14)) - 1, { toEvery100mOfAStretch: p });
  check('no heap: no ten metres with more than four, three in few of them and those at a stretch\'s peak, nobody in a stretch\'s rest', now.tenMetres.most <= 4 && now.tenMetres.threeAndMore <= 0.12 && now.tenMetres.ofThemAtAPeak >= 0.9 && now.inRest.length === 0, { ...now.tenMetres, inRest: now.inRest.slice(0, 6) });
  check('between 120 m and 180 m four kinds of the casts\' are met at the most (the first two stretches\' own; the witch\'s apprentice comes by her own rule)', now.castKindsFrom120.length <= 4 && now.kindsFrom120.length <= 5, now.kindsFrom120);
  check('the old rules on the same seeds (FLOW.on false): seven kinds and more from 120 m, heaps of five and more, and a step at 100 m',
    old.kindsFrom120.length >= 7 && old.tenMetres.fiveAndMore >= 3 && old.per100m[1] > old.per100m[0] * 2, { kinds: old.kindsFrom120, ...old.tenMetres, per100m: old.per100m });
  await page.close();
}
{
  const page = await open('place=inside');
  const N = 12, top = 130000;
  const pl = await plan(page, 'inside', N, top, true), now = read(pl, N, top, 'inside');
  check('inside the same: the cast of every stretch, nobody before its stretch, the cast are who stand', now.leads.every(Boolean) && now.sizes === '2 then 3' && now.unknown === 0 && now.sameLead === 0 && now.early.length === 0 && now.castShare >= 0.7 && now.noLead <= 0.2,
    { leads: now.leads, sizes: now.sizes, early: now.early.slice(0, 6), castShare: now.castShare, stretchesWithoutLead: now.noLead });
  const p = now.perStretch, mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  check('and the budget: a gentler start in the hall (about one to 100 m in the first stretch), rising with the height from third to third, no ten metres with more than four but where a room\'s own stands beside them (five then), nobody in a stretch\'s rest (but a wisp where the lights are out)',
    p.length === 14 && p[0] >= 0.5 && p[0] <= 2.8 && Math.max(...p) <= 18 && mean(p.slice(0, 4)) < mean(p.slice(4, 9)) - 1 && mean(p.slice(4, 9)) < mean(p.slice(9, 14)) - 1 && now.tenMetres.most <= 5 && now.tenMetres.fiveAndMore <= 4 && now.inRest.length === 0,
    { toEvery100mOfAStretch: p, ...now.tenMetres, inRest: now.inRest.slice(0, 6) });
  // a room's own stands by its own rule: some to every 100 m of its room, and nowhere else
  const own = { snapper: 'greenhouse', cuckoo: 'parlour', broom: 'potions', starsprite: 'observatory' }, per = {}, astray = [];
  for (const kind in own) {
    const mine = pl.rows.filter((e) => e.kind === kind);
    per[kind] = +(mine.length / N / 1.5).toFixed(2);
    astray.push(...mine.filter((e) => e.room !== own[kind]).map((e) => `${e.kind}@${Math.round(e.y / 100)}`));
  }
  check('a room\'s own creature stands in its room and nowhere else, one to five to every 100 m of it', Object.values(per).every((v) => v >= 1 && v <= 5) && astray.length === 0, { per100m: per, astray });
  await page.close();
}

// --- the crow ---
{
  const page = await open('at=60');
  await start(page);
  const crow = await page.evaluate(async () => {
    const { FLOW, crowTurn } = await import('/src/flow.js');
    const { Crow } = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player;
    w.level.nextPowerY = 1e9;
    const fly = (seconds, lift) => {
      w.enemies.length = 0; w.pickups.length = 0;
      pl.frozen = true; pl.landedOn = null; pl.invuln = 9; pl.x = 0; pl.vx = 0;
      const y0 = pl.y, c = new Crow(-200, y0 + 700, 1, 400, 1);
      w.enemies.push(c);
      const o = { minX: 0, maxX: 0, fastest: 0, turns: 0, jumps: 0, minY: 1e9, maxY: -1e9, base0: c.baseY };
      let dir = c.dir, x = c.x;
      for (let t = 0; t < seconds; t += 1 / 120) {
        if (lift && t > seconds / 2) { pl.y = y0 + lift; pl.prevY = pl.y; }
        w.update(1 / 120);
        if (!w.enemies.includes(c)) w.enemies.push(c);
        const d = c.x - x; x = c.x;
        if (Math.abs(d) > 300) o.jumps++; else o.fastest = Math.max(o.fastest, Math.abs(d) * 120);
        if (c.dir !== dir) { o.turns++; dir = c.dir; }
        o.minX = Math.min(o.minX, c.x); o.maxX = Math.max(o.maxX, c.x); o.minY = Math.min(o.minY, c.y - c.baseY); o.maxY = Math.max(o.maxY, c.y - c.baseY);
      }
      pl.y = y0; pl.prevY = y0;
      o.baseMoved = Math.round(c.baseY - o.base0); o.minX = Math.round(o.minX); o.maxX = Math.round(o.maxX); o.fastest = Math.round(o.fastest); o.minY = Math.round(o.minY); o.maxY = Math.round(o.maxY);
      return o;
    };
    const now = fly(12, 260);
    FLOW.on = false;
    const old = fly(12, 260);
    FLOW.on = true;
    return { flow: w.flow, now, old, turn: crowTurn(), most: FLOW.crow.most, half: 384 };
  });
  check('a crow flies to and fro between the trunks: it turns inside the picture\'s edge, never jumps from one edge to the other, and is never faster than crow.most',
    crow.flow && crow.now.maxX <= crow.turn + 1 && crow.now.minX >= -crow.turn - 1 && crow.turn < crow.half - 31 && crow.now.turns >= 3 && crow.now.jumps === 0 && crow.now.fastest <= crow.most + 2, crow.now);
  check('it keeps its own height (a bob of 16 px), whatever height the prince is at', crow.now.baseMoved === 0 && crow.now.minY >= -17 && crow.now.maxY <= 17, crow.now);
  check('by the old rules (FLOW.on false) the same crow leaves by one edge and comes back by the other, faster, and makes for his height', crow.old.jumps >= 2 && crow.old.maxX > crow.half && crow.old.fastest > crow.most + 60 && Math.abs(crow.old.baseMoved) > 40, crow.old);
  await page.evaluate(async () => {
    const { Crow } = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player;
    w.enemies.length = 0; w.enemies.push(new Crow(120, pl.y + 520, 1, 400, 1));
    for (let i = 0; i < 40; i++) w.update(1 / 120);
    w.draw(window.game.gfx);
  }).catch(() => {});
  await shot(page, '1_crow');
  await page.close();
}

// --- the window guard ---
{
  const page = await open('at=260&spawn=grabber');
  await start(page);
  await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = w.enemies.find((q) => q.kind === 'grabber');
    w.level.nextPowerY = 1e9;
    w.enemies = [e]; w.pickups.length = 0;
    window.__g = e;
    window.__state = () => ({ state: e.state, t: +e.stateT.toFixed(3), head: +e.head.toFixed(2), down: +((Math.PI / 2 - e.ang) / (Math.PI / 2 - e.aim || 1)).toFixed(2), ang: +e.ang.toFixed(3), hurtful: e.hurtful, hearts: pl.hearts });
    // the prince held in the air: far from the window (0) or in the pike's reach, a little below it (1)
    window.__put = (near) => { pl.frozen = true; pl.landedOn = null; pl.invuln = 0; pl.vx = 0; pl.x = near ? e.win.x + e.dir * 150 : e.win.x + e.dir * 520; pl.y = e.armY - 110 + (near ? -80 : -260); pl.prevY = pl.y; };
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = [e]; w.pickups.length = 0; } return window.__state(); };
    // steps until his state changes (4 s at the most), and says how long that took
    window.__until = (state) => { let t = 0; while (e.state !== state && t < 4) { w.update(1 / 120); w.enemies = [e]; t += 1 / 120; } return { ...window.__state(), took: +t.toFixed(3) }; };
    e.cooldown = 0;
    window.__put(0);
  });
  const far = await page.evaluate(() => window.__step(1.5));
  check('a window guard is seen while he waits: his head is up at the window, his pike upright beside him, and it does no harm', far.state === 'hidden' && far.head === 1 && Math.abs(far.ang - Math.PI / 2) < 0.001 && !far.hurtful, far);
  await shot(page, '2_guard_waits');
  const wind = await page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    const e = window.__g;
    window.__put(1);
    const seen = window.__until('peek');
    const mid = window.__step(FLOW.grabber.windup * 0.8);
    const midDown = (Math.PI / 2 - e.ang) / (Math.PI / 2);
    return { seen, mid, midDown: +midDown.toFixed(2), windup: FLOW.grabber.windup, level: FLOW.grabber.level };
  });
  check('the prince in his reach, he levels the pike at him: part of the way down by the end of the wind-up, and harmless yet', wind.seen.state === 'peek' && wind.mid.state === 'peek' && !wind.mid.hurtful && wind.midDown > 0.3 && wind.midDown < 0.8 && wind.mid.hearts === 3, wind);
  const says = await page.evaluate(async () => { const { FLOW } = await import('/src/flow.js'); const e = window.__g; return { say: e.say, k: e.sayK, out: e.sayOut, words: FLOW.say.grabber }; });
  check('and says a word in a speech bubble as he does (flow.js `say`), where the "!" was', says.words.includes(says.say) && says.k === 1 && says.out === 1, says);
  await shot(page, '3_guard_levels');
  const thrust = await page.evaluate(() => {
    const e = window.__g, before = e.stateT;
    const grab = window.__until('grab');
    const o = { windupTook: +(before + grab.took).toFixed(3) };
    let t = 0; while (!e.hurtful && t < 1) { window.__step(1 / 120); t += 1 / 120; }
    o.harmfulAfter = +(o.windupTook + t).toFixed(3);
    o.state = window.__state();
    return o;
  });
  check('the thrust comes when the wind-up is over (grabber.windup, 0.75 s), and only then the pike can hurt', Math.abs(thrust.windupTook - wind.windup) < 0.03 && thrust.harmfulAfter > wind.windup && thrust.state.state === 'grab', thrust);
  await shot(page, '4_guard_thrusts');
  const old = await page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    const e = window.__g;
    FLOW.on = false;
    window.__put(0);
    window.__until('hidden'); e.cooldown = 0;
    const far = window.__step(1.5);
    window.__put(1);
    window.__until('peek');
    const t0 = e.stateT, grab = window.__until('grab');
    FLOW.on = true;
    return { far, windupTook: +(t0 + grab.took).toFixed(3) };
  });
  check('by the old rules (FLOW.on false) he is not to be seen until he is about to thrust, and half a second is all the warning', old.far.state === 'hidden' && old.far.head === 0 && Math.abs(old.windupTook - 0.5) < 0.03, old);
  await page.close();
}

// --- the witch, and who has other rules ---
{
  const page = await open('place=outside');
  const witch = await page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    const { JOURNEY } = await import('/src/journey.js');
    const w = window.game.world;
    w.reset(3, 'outside');
    const now = w.nextWitchY;
    JOURNEY.on = false; w.reset(3, 'outside');
    const plain = w.nextWitchY;
    FLOW.on = false; w.reset(3, 'outside');
    const old = w.nextWitchY;
    FLOW.on = true; JOURNEY.on = true; w.reset(3, 'outside');
    return { now, plain, old, journey: JOURNEY.witchFrom, from: FLOW.witchFrom, calm: FLOW.witchCalm };
  });
  check('the witch\'s first dive is due from 1620 m, with the winter wood, in the journey\'s fourth chapter (journey.js; from 180 m without the journey, 120 m by the old rules)', witch.now === witch.journey && witch.journey === 162000 && witch.plain === witch.from && witch.from === 18000 && witch.old === 12000, witch);
  await page.close();
}
{
  const page = await open('at=200');
  await start(page);
  const calm = await page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    const { Crow } = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player;
    w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity;
    const about = () => w.enemies.filter((e) => e.kind === 'witch' || e.kind === 'scissors').length;
    const hold = (n, seconds) => {
      w.enemies.length = 0; w.pickups.length = 0;
      pl.frozen = true; pl.landedOn = null; pl.invuln = 9; pl.x = 0;
      // (a height that is not a stretch's rest, and her dive due)
      pl.y = 23000; pl.prevY = pl.y; pl.maxY = pl.y; w.cam.y = pl.y - 520; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y; w.nextWitchY = pl.y - 100;
      const crows = []; for (let i = 0; i < n; i++) crows.push(new Crow(-150 + 300 * i, pl.y + 600 + 80 * i, 1, 200, 0));
      w.enemies.push(...crows);
      // (nobody else: what the level builds as he is put there is taken out again)
      for (let t = 0; t < seconds; t += 1 / 120) { w.update(1 / 120); w.pickups.length = 0; w.enemies = w.enemies.filter((e) => e.kind === 'witch' || e.kind === 'scissors').concat(crows); }
      return { inView: w.creaturesInView() - about(), witch: about() };
    };
    const busy = hold(FLOW.witchCalm + 1, 3);
    const quiet = hold(FLOW.witchCalm, 3);
    return { flow: w.flow, calm: FLOW.witchCalm, busy, quiet };
  });
  check('she does not set out while more than one creature is in the picture, and does when it is calm', calm.flow && calm.busy.inView === calm.calm + 1 && calm.busy.witch === 0 && calm.quiet.witch === 1, calm);
  await page.close();
}
{
  const page = await open('tower=2');
  const tower = await page.evaluate(() => { const w = window.game.world; return { route: !!w.route, flow: w.flow, level: w.level.flow }; });
  check('a tower keeps its own rules: no cast and no budget in its stages', tower.route && tower.flow === false && tower.level === false, tower);
  await page.close();
}
{
  const page = await open('place=outside&flow=0');
  const off = await page.evaluate(async () => { const { FLOW } = await import('/src/flow.js'); const w = window.game.world; return { on: FLOW.on, flow: w.flow, witchFrom: w.nextWitchY }; });
  check('?flow=0 is a visit to the tower as it was', off.on === false && off.flow === false && off.witchFrom === 12000, off);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
