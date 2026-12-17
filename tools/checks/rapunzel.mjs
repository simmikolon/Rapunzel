// Rapunzel in the endless tower (web/src/flow.js `top`; level.js topDue, topPlan, passTop, topGuess; world.js
// onTopEnd, atTopEnd, reachTop, giveTop, passTop; finale.js `again`, AGAIN, AGAIN_LINES; main.js; hud.js), in the
// browser.
// The plan, built ahead on fixed seeds from the lawn to 3200 m: her balcony stands six times on the way, over
// floors at about 255, 615, 1065, 1605, 2235 and 2955 m, each the first rest's floor from the height it is due
// at (further apart every time); the floor goes across the width (two long branches under the trees' end, three
// clouds above), has no gift of its own and nobody on it; her balcony stands over it in the middle, within a
// boost's reach, with no row above it; no door stands from 15 m under the due height on; the picture stays
// with the floor; and once he has been up there the rows go on from that floor, the next top is planned, no
// door right above. Then the world stepped by hand: the HUD's line says how high she is; "To Rapunzel!"; a
// fall under her balcony is a ride back up; the landing with a heart missing fills his hearts and gives nothing
// more, and the scene begins
// (the shorter one, the round's own world behind it); what is said and shown; the picture does not move while
// the tower's top goes up out of it, and its next rows are built as it begins to: what of them is in the picture
// is not there at once but pops up, one thing after another from the floor upwards, a plop for each, all of it
// standing before the tower does (world.js growTop, popIn, POP; a thing drawn since the renderer's mark() is set
// smaller as a whole); then the round is on again: he is on the floor, her balcony gone, the
// picture free, the next height said. Six times in one climb: the witch angrier each time, other lines each
// time, her five tricks in turn (each to its end, and he on the floor after it, on branches and on clouds);
// at most three lives: a life only for one who lands with all his hearts and has lost one, suns for one with
// three lives and all his hearts, his hearts and nothing more for one with a heart missing; a tap skips, and nothing pops then; a climb of one life gets suns and no life; a door under a
// balcony that stands; the round's summary has a row for her. And who has other rules: `top` null (the tower
// as it was), the tower without its waves (a top still), ?flow=0, a tower's stage, a round begun inside; the
// simulator. Pictures.
import { launch, GAME, OUT, begin } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query, wait = 'title') => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?prologue=0&legs=0&fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&${query}`);      // (legs=0: the tower as it was laid before its legs, flow.js; what stands where with them is legs.mjs)
  await page.waitForFunction((mode) => window.game && window.game.gfx && window.game.mode === mode, wait, { timeout: 60000 });
  await page.waitForTimeout(400);
  return page;
};
// A round begun, the game's own clock stopped: the world is stepped by hand from here on (window.step), and
// what the page needs of the game's modules is at hand (window.M).
const start = async (page) => {
  await begin(page);
  await page.evaluate(async () => {
    const g = window.game;
    g.heldUpdate = g.update; g.update = () => {};
    // (no flock and no braid cut on the way: he is put from row to row and whoever is about is taken away, so their plans would never be done)
    { const L = g.world.level; if (L.cutPlan) L.cutDone(); if (L.flockPlan) L.flockDone(); L.flockNext = false; L.nextCutY = L.nextFlockY = Infinity; }
    window.step = (n = 1) => { for (let i = 0; i < n; i++) g.heldUpdate.call(g, 1 / 60); };
    const [flow, finale, hud, world] = await Promise.all([import('/src/flow.js'), import('/src/finale.js'), import('/src/hud.js'), import('/src/world.js')]);
    // (Rapunzel on the way as she is without the witch's spells, spells.js: with them every second of her balconies
    // has another scene and a sub-stage after it, which tools/checks/spell.mjs goes through)
    (await import('/src/spells.js')).SPELLS.on = false;
    window.M = { FLOW: flow.FLOW, AGAIN: finale.AGAIN, AGAIN_LINES: finale.AGAIN_LINES, summaryPlan: hud.summaryPlan, POP: world.POP };
    // what is on screen in words
    window.texts = () => { g.draw(); const out = []; for (const L of g.gfx.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) out.push(t.text); return out; };
    // he is put somewhere, in the air and coming down
    window.put = (x, y, vy = -200) => { const pl = g.world.player; pl.landedOn = null; pl.setState('falling'); pl.x = x; pl.y = y; pl.prevY = y + 10; pl.vy = vy; pl.vx = 0; };
    // climb by hand: put him over what is next above, until her balcony stands (nothing bites on the way)
    window.climb = (most = 900) => {
      const w = g.world, pl = w.player;
      let n = 0;
      while (!(w.level.top && w.level.top.end) && n++ < most) {
        const up = w.platforms.filter((p) => p.landable && p.y > pl.y + 40 && !p.def.gate && p.kind !== 'bower').sort((a, b) => a.y - b.y)[0];
        pl.invuln = 9; w.enemies.length = 0;
        if (!up) { window.step(10); continue; }
        window.put(Math.max(up.left + 30, Math.min(up.right - 30, up.x)), up.y + 30);
        window.step(12);
      }
      return !!(w.level.top && w.level.top.end);
    };
    // he comes down on the floor under her balcony, and bounces there
    window.toFloor = (frames = 50) => {
      // (at its left, clear of her balcony: a bounce under that one would take him up onto it)
      const w = g.world, pl = w.player, at = (p) => Math.max(p.left + 50, Math.min(p.right - 50, -240));
      const f = w.platforms.filter((p) => p.under && Math.abs(p.y - w.level.top.end.floorY) < 80).sort((p, q) => at(p) - at(q))[0];
      window.put(at(f), f.y + 30);
      w.enemies.length = 0; window.step(frames);
    };
    // what he comes down on first, from now on (null: nothing within `frames`)
    window.firstLanding = (frames = 240) => { const pl = g.world.player; for (let i = 0; i < frames; i++) { window.step(1); if (pl.landedOn) return pl.landedOn; } return null; };
    // he comes down on her balcony: the scene
    window.toBalcony = () => {
      const w = g.world, pl = w.player, b = w.level.top.end.door;
      window.put(b.x + 40, b.y + 60, -300);
      let n = 0; while (!g.scene && n++ < 120) window.step(1);
      return !!g.scene;
    };
  });
};
const shot = async (page, name) => { await page.evaluate(() => window.game.draw()); await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/rapunzel_${name}.png` }); };
const m = (px) => Math.round(px / 100);
const CYCLE = 9000, REST = 7500;

// --- the plan ---
// The endless tower from the lawn to `top` px on `N` seeds, outside all the way (no flocks and no braid cuts:
// built ahead of a prince who is not there, their plans would never be done): up to her balcony, onto it, on
// the floor again, and on.
const walk = (page, N, top) => page.evaluate(({ N, top }) => {
  const w = window.game.world, L = w.level, pl = w.player, F = window.M.FLOW.top, out = [];
  const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
  for (let seed = 1; seed <= N; seed++) {
    w.reset(seed, 'outside');
    L.nextFlockY = L.nextCutY = Infinity;
    const tops = [];
    let head = 2000;
    for (;;) {
      const tp = L.top;
      if (!tp) break;
      const guess = L.topGuess(), goal = w.topGoalM;
      while (!tp.end && head < top) { head += 500; cam(head - 1500); L.generateUpTo(head); }
      if (!tp.end) break;
      const E = tp.end, rows = w.platforms;
      const floor = rows.filter((q) => Math.abs(q.y - E.floorY) < 40 && q.kind !== 'ribbon' && q.kind !== 'bow');
      const r = { seed, n: tp.n, i: tp.i, due: tp.due, floorY: E.floorY, doorY: E.door.y, door: E.door.kind, doorX: Math.round(E.door.x), guess, goal,
        floor: floor.map((q) => `${q.kind}:${q.len || ''}${q.under ? ':under' : ''}${q.dry ? ':dry' : ''}`).sort(),
        span: [Math.round(Math.min(...floor.map((q) => q.left))), Math.round(Math.max(...floor.map((q) => q.right)))],
        gift: L.gifts.some((g) => Math.abs(g.y - E.floorY) < 40),
        doorRow: rows.filter((q) => Math.abs(q.y - E.door.y) < 30).map((q) => q.kind),
        above: rows.filter((q) => q.y > E.door.y + 40).length,
        doorsNear: rows.filter((q) => q.kind === 'gate' && q.y >= tp.due - F.late).length,
        who: w.enemies.filter((e) => e.y > E.floorY - 60 && e.y < E.door.y + 400).map((e) => e.kind),
        cap: w.cam.cap, top: w.bg.top ? { balcony: !!w.bg.top.balcony } : null, nextY: L.nextY, said: goal === Math.round(L.topGuess() / 100) };
      cam(E.floorY - F.shown); pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, E.door.y);
      w.passTop();
      const nx = L.top;
      r.after = { pops: !!w.pops, grown: !!w.topGrown, cap: w.cam.cap, top: !!w.bg.top, bower: w.platforms.some((q) => q.kind === 'bower'), next: { n: nx.n, i: nx.i, due: nx.due, end: !!nx.end }, gate: L.nextGateY - E.floorY, nextY: L.nextY - E.floorY, y: pl.y - E.floorY, frozen: pl.frozen };
      tops.push(r);
      head = E.floorY + 500;
      w.platforms = w.platforms.filter((q) => q.kind === 'ground' || q.y > E.floorY - 1500);
      w.enemies.length = 0; w.pickups = w.pickups.filter((k) => k.y > E.floorY - 1500);
    }
    out.push({ seed, tops });
  }
  w.reset(1, 'outside');
  return out;
}, { N, top });

const DUE = [0, 1, 2, 3, 4, 5].map((i) => 25000 + i * 35000 + 9000 * i * (i - 1) / 2);      // FLOW.top: first, gap, more (250, 600, 1040, 1570, 2190, 2900 m)
const N = 6, TOP = 320000;
{
  const page = await open('at=20&weather=clear');
  await start(page);
  const towers = await walk(page, N, TOP);
  const tops = towers.flatMap((t) => t.tops);
  check('from the lawn to 3200 m her balcony stands six times on the way, on every seed', towers.every((t) => t.tops.length === 6), towers.map((t) => t.tops.length));
  check('due at 250, 600, 1040, 1570, 2190 and 2900 m: further apart every time', tops.every((r) => r.due === DUE[r.i] && r.n === r.i + 1), [...new Set(tops.map((r) => m(r.due)))]);
  check('each stands over the first rest\'s floor from its height on: the floor at about 255, 615, 1065, 1605, 2235, 2955 m',
    tops.every((r) => r.floorY >= r.due && r.floorY < r.due + CYCLE + 300 && r.floorY % CYCLE >= REST) && [258, 617, 1065, 1605, 2238, 2957].every((v, i) => towers.every((t) => Math.abs(m(t.tops[i].floorY) - v) <= 4)), towers[0].tops.map((r) => [m(r.floorY), r.floorY % CYCLE]));
  // (the trees end at 1605 m on the endless tower's journey, journey.js: her first three balconies are in the forest, the fourth is where the trees end)
  const low = tops.filter((r) => r.floorY < 149000), high = tops.filter((r) => r.floorY >= 160000);
  check('the floor goes across the width: two long branches under the trees\' end (her first three balconies), three clouds from there on, each a place to be set down on',
    low.length === 3 * N && high.length === 3 * N && low.every((r) => r.floor.join() === 'branchL:long:under,branchR:long:under') && high.every((r) => r.floor.length === 3 && r.floor.every((f) => /^cloud:.*:under$/.test(f)))
      && tops.every((r) => r.span[0] <= -250 && r.span[1] >= 250), { low: low[0] && low[0].floor, high: high[0] && high[0].floor, spans: [...new Set(tops.map((r) => r.span.join('..')))].slice(0, 6) });
  check('it has no gift of its own (hers is the gift) and nobody stands on it or about her balcony', tops.every((r) => !r.gift && r.who.length === 0), { gifts: tops.filter((r) => r.gift).length, who: [...new Set(tops.flatMap((r) => r.who))] });
  check('her balcony stands over it in the middle, an easy jump above it (on the wall\'s courses, as a tower\'s), and nothing above: the tower ends there',
    tops.every((r) => r.door === 'bower' && r.doorX === 0 && r.doorY - r.floorY > 170 && r.doorY - r.floorY < 370 && r.doorRow.join() === 'bower' && r.above === 0 && !isFinite(r.nextY)),
    { gaps: [Math.round(Math.min(...tops.map((r) => r.doorY - r.floorY))), Math.round(Math.max(...tops.map((r) => r.doorY - r.floorY)))], above: tops.filter((r) => r.above).length, x: [...new Set(tops.map((r) => r.doorX))], rows: [...new Set(tops.map((r) => r.doorRow.join()))], doors: [...new Set(tops.map((r) => r.door))] });
  check('no door into the tower from 15 m under her height on', tops.every((r) => r.doorsNear === 0), tops.filter((r) => r.doorsNear).length);
  check('the picture stays with the floor, and the tower has its top there', tops.every((r) => r.cap === r.floorY - 110 && r.top && r.top.balcony), tops.slice(0, 2).map((r) => [r.cap - r.floorY, r.top]));
  check('what the HUD says before she is in sight is where she then stands, to a few metres', tops.every((r) => r.goal > 0 && Math.abs(r.guess - r.doorY) <= 700), tops.slice(0, 6).map((r) => [r.goal, m(r.doorY)]));
  check('once he has been up there: her balcony is gone, the picture free, the rows go on from the floor, he is on it',
    tops.every((r) => r.after.cap === null && !r.after.top && !r.after.bower && r.after.nextY > 0 && r.after.nextY < 4000 && r.after.y > -40 && r.after.y < 60 && !r.after.frozen), { first: tops[0].after, y: [Math.round(Math.min(...tops.map((r) => r.after.y))), Math.round(Math.max(...tops.map((r) => r.after.y)))], nextY: [Math.min(...tops.map((r) => r.after.nextY)), Math.max(...tops.map((r) => r.after.nextY))] });
  check('where nobody shows the tower growing (here, and in the simulator) its next rows are simply there: nothing pops up', tops.every((r) => !r.after.pops && !r.after.grown), tops.length);
  check('the next one is planned, further above, and no door stands right over the floor',
    tops.every((r) => r.after.next.n === r.n + 1 && r.after.next.i === r.i + 1 && !r.after.next.end && r.after.next.due > r.floorY + 20000 && r.after.gate >= 2000), tops.slice(0, 3).map((r) => [r.after.next, r.after.gate]));

  // --- who has other rules (in the plan) ---
  const none = await page.evaluate(({ top }) => {
    const w = window.game.world, L = w.level, FLOW = window.M.FLOW, was = FLOW.top, wave = FLOW.wave, out = {};
    const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
    const build = () => { L.nextFlockY = L.nextCutY = Infinity; for (let h = 2000; h < top; h += 500) { cam(h - 1500); L.generateUpTo(h); if (L.top && L.top.end) break; } };
    FLOW.top = null; w.reset(1, 'outside'); build();
    out.off = { plan: L.top, goal: w.topGoalM, bowers: w.platforms.filter((q) => q.kind === 'bower').length, under: w.platforms.filter((q) => q.under).length, gifts: L.gifts.length, cap: w.cam.cap, top: !!w.bg.top };
    FLOW.top = was; FLOW.wave = null; w.reset(1, 'outside'); build();
    const tp = L.top;
    out.flat = tp && tp.end ? { due: tp.due, floorY: tp.end.floorY, phase: tp.end.floorY % 9000, floor: w.platforms.filter((q) => q.under).map((q) => q.kind), above: w.platforms.filter((q) => q.y > tp.end.door.y + 40).length } : null;
    FLOW.wave = wave; w.reset(1, 'outside');
    return out;
  }, { top: 60000 });
  check('`top` null is the tower as it was: no balcony on the way, a rest\'s floor with its gift at 255 m, nothing said of her',
    none.off.plan === null && none.off.goal === 0 && none.off.bowers === 0 && none.off.under === 0 && none.off.gifts >= 2 && none.off.cap === null && !none.off.top, none.off);
  check('the tower without its waves has her all the same: over a floor made for her in the first rest from her height on',
    !!none.flat && none.flat.floorY >= none.flat.due && none.flat.floorY < none.flat.due + 9000 && none.flat.phase >= REST && none.flat.floor.length >= 2 && none.flat.above === 0, none.flat);
  await page.close();
}

// --- the plan, through every door on the way ---
// The same on four seeds with every door into the tower taken (the rooms behind the doors, flow.js `visit`): she
// never stands inside, a balcony that stood over a door he took is gone and built again outside, and one that
// was due while he was in a room stands over the first rest's floor after it.
{
  const page = await open('at=20&weather=clear');
  await start(page);
  const towers = await page.evaluate(({ N, top }) => {
    const w = window.game.world, L = w.level, pl = w.player, out = [];
    const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
    const prune = (y) => { w.platforms = w.platforms.filter((q) => q.kind === 'ground' || q.y > y - 1500); w.enemies.length = 0; w.pickups = w.pickups.filter((k) => k.y > y - 1500); };
    for (let seed = 1; seed <= N; seed++) {
      w.reset(seed, 'outside');
      L.nextFlockY = L.nextCutY = Infinity;
      const tops = [], rooms = [];
      let head = 2000, last = 0;
      for (;;) {
        let gate = null;
        while (!gate && !(L.top && L.top.end) && head < top) {
          head += 500; cam(head - 1500); L.generateUpTo(head);
          gate = w.platforms.find((q) => q.kind === 'gate' && !q.gold && !q.used && q.y > last + 50) || null;
        }
        if (gate) {
          // in by the door (her balcony may stand above it already), up the room to its end, out by its door
          const stood = !!(L.top && L.top.end);
          cam(gate.y - 600); pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.maxY = Math.max(pl.maxY, gate.y);
          w.switchPlace(gate);
          const v = L.visit, r = { from: gate.y, stood, inside: w.place.inside, endGone: !(L.top && L.top.end), topGone: !w.bg.top, cap: w.cam.cap, due: L.top && L.top.due };
          if (!v) { rooms.push(r); break; }
          let h = gate.y + 1000;
          while (!v.end && h < v.due + 9000) { h += 500; cam(h - 1500); L.generateUpTo(h); }
          if (!v.end) { r.noEnd = true; rooms.push(r); break; }
          r.to = v.end.door.y; r.bowers = w.platforms.filter((q) => q.kind === 'bower').length; r.under = w.platforms.filter((q) => q.under && q.y > gate.y).length; r.topInside = !!(L.top && L.top.end);
          cam(v.end.floorY - 110); pl.x = v.end.door.x; pl.y = v.end.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, pl.y);
          w.switchPlace(v.end.door);
          r.outside = !w.place.inside;
          rooms.push(r);
          last = r.to; head = last + 1000; prune(last);
          continue;
        }
        const tp = L.top;
        if (!tp || !tp.end) break;
        const E = tp.end;
        const room = rooms.length ? rooms[rooms.length - 1] : null;
        tops.push({ seed, n: tp.n, i: tp.i, due: tp.due, floorY: E.floorY, phase: E.floorY % 9000, inside: w.place.inside, above: w.platforms.filter((q) => q.y > E.door.y + 40).length,
          inRoomWhenDue: !!room && room.from < tp.due && room.to > tp.due, lastRoomTo: room ? room.to : 0, cap: w.cam.cap === E.floorY - 110, top: !!w.bg.top });
        cam(E.floorY - 110); pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, E.door.y);
        w.passTop();
        last = E.floorY; head = last + 500; prune(last);
      }
      out.push({ seed, tops, rooms });
    }
    w.reset(1, 'outside');
    return out;
  }, { N: 4, top: TOP });
  const tops = towers.flatMap((t) => t.tops), rooms = towers.flatMap((t) => t.rooms);
  check('through every door on the way she still stands five times or more by 3200 m, outside every time, over a rest\'s floor at or above her height, nothing above',
    towers.every((t) => t.tops.length >= 5) && tops.every((r) => !r.inside && r.floorY >= r.due && r.phase >= REST && r.above === 0 && r.cap && r.top),
    { tops: towers.map((t) => t.tops.map((r) => m(r.floorY))), rooms: towers.map((t) => t.rooms.length) });
  check('in a room nothing of her stands, whatever her height: no balcony, no floor of hers, the picture the room\'s', rooms.length > 20 && rooms.every((r) => r.inside && !r.noEnd && r.endGone && r.topGone && r.bowers === 0 && r.under === 0 && !r.topInside && r.outside),
    { rooms: rooms.length, broken: rooms.filter((r) => !(r.inside && !r.noEnd && r.endGone && r.topGone && r.bowers === 0 && r.under === 0 && !r.topInside && r.outside)).slice(0, 2) });
  const late = tops.filter((r) => r.inRoomWhenDue);
  check('one that was due while he was in a room stands over the first rest\'s floor outside after it', late.length > 0 && late.every((r) => r.floorY > r.lastRoomTo && r.floorY < r.lastRoomTo + CYCLE + 300),
    late.slice(0, 4).map((r) => ({ due: m(r.due), roomTo: m(r.lastRoomTo), floor: m(r.floorY) })));
  // a door taken while her balcony already stands above (a door some way under it, the top built ahead of him):
  // what stood of it is gone, and it is built again outside when he comes out of the room
  const under = await page.evaluate(({ top }) => {
    const w = window.game.world, L = w.level, pl = w.player;
    const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
    w.reset(2, 'outside'); L.nextFlockY = L.nextCutY = Infinity;
    for (let h = 2000; h < top && !(L.top && L.top.end); h += 500) { cam(h - 1500); L.generateUpTo(h); }
    const E = L.top.end, gate = w.platforms.filter((q) => q.kind === 'gate' && !q.gold && !q.used).sort((p, q) => q.y - p.y)[0];
    if (!gate) return { gate: false };
    const a = { gate: true, gateBelow: Math.round((E.floorY - gate.y) / 100), stoodAt: Math.round(E.floorY / 100), cap: w.cam.cap === E.floorY - 110, top: !!w.bg.top };
    cam(gate.y - 600); pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.maxY = Math.max(pl.maxY, gate.y);
    w.switchPlace(gate);
    const v = L.visit;
    a.inside = w.place.inside; a.endGone = !L.top.end; a.topGone = !w.bg.top; a.capGone = w.cam.cap === null; a.plan = [L.top.n, L.top.due]; a.bowers = w.platforms.filter((q) => q.kind === 'bower').length;
    let h = gate.y + 1000;
    while (!v.end && h < v.due + 9000) { h += 500; cam(h - 1500); L.generateUpTo(h); }
    cam(v.end.floorY - 110); pl.x = v.end.door.x; pl.y = v.end.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, pl.y);
    const out = v.end.door.y;
    w.switchPlace(v.end.door);
    for (h = out + 500; h < out + 12000 && !(L.top && L.top.end); h += 500) { cam(h - 1500); L.generateUpTo(h); }
    a.outAt = Math.round(out / 100); a.again = L.top.end ? Math.round(L.top.end.floorY / 100) : null; a.againTop = !!w.bg.top; a.n = L.top.n;
    w.reset(1, 'outside');
    return a;
  }, { top: 60000 });
  check('a door taken with her balcony already standing above: what stood of it is gone, the picture the room\'s, and it is built again outside, above where he comes out',
    under.gate && under.cap && under.top && under.inside && under.endGone && under.topGone && under.capGone && under.bowers === 0 && under.again > under.outAt && under.again <= under.outAt + 95 && under.againTop && under.n === 1, under);
  check('the next one is never nearer than 210 m to the last', towers.every((t) => t.tops.every((r, i) => i === 0 || r.floorY >= t.tops[i - 1].floorY + 21000)), towers[0].tops.map((r) => m(r.floorY)));
  await page.close();
}

// --- stepped by hand: up to her, the scene, and on ---
{
  const page = await open('at=240&weather=clear');
  await start(page);
  const before = await page.evaluate(() => { const w = window.game.world; return { goal: w.topGoalM, texts: window.texts().filter((t) => /Rapunzel/.test(t)), plan: w.level.top && { n: w.level.top.n, due: w.level.top.due }, lives: w.lives, cap: w.cam.cap }; });
  check('a climb begun under her first height: the HUD says how high she is', before.goal >= 255 && before.goal <= 265 && before.texts.join() === `Rapunzel ${before.goal} m` && before.plan.n === 1 && before.lives === 3, before);
  const up = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, said = [];
    const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); };
    window.said = said;
    const stands = window.climb();
    const tp = w.level.top, E = tp.end;
    window.toFloor(50);
    const a = { stands, floorY: E && E.floorY, doorY: E && E.door.y, cap: w.cam.cap, top: w.bg.top && !!w.bg.top.balcony, goal: w.topGoalM, said: said.filter((t) => /Rapunzel/.test(t)), atEnd: w.atTopEnd, x: Math.round(pl.x), balcony: [Math.round(E.door.left), Math.round(E.door.right)] };
    // he bounces on the floor: the picture does not climb past it
    let camMax = -Infinity; for (let i = 0; i < 120; i++) { window.step(1); camMax = Math.max(camMax, w.cam.y); }
    a.camMax = camMax; a.mode = g.mode;
    return a;
  });
  check('her balcony comes into the plan as he climbs: the picture is capped at the floor, the tower has its top, "To Rapunzel!"',
    up.stands && up.cap === up.floorY - 110 && up.top && up.said.join() === 'To Rapunzel!' && up.atEnd && up.goal === m(up.doorY), up);
  check('on the floor beside her balcony he bounces as long as he likes: the picture does not climb on, and nothing begins', up.camMax <= up.cap + 1 && up.mode === 'playing' && up.x < up.balcony[0] - 40, { camMax: up.camMax, cap: up.cap, mode: up.mode, x: up.x, balcony: up.balcony });
  await shot(page, '1_floor');
  // a fall there is a ride back up
  const fall = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, lives = w.lives, hearts = pl.hearts;
    window.put(-240, w.cam.y - 200, -900);
    let carried = false; for (let i = 0; i < 240 && !carried; i++) { window.step(1); carried = !!pl.carried; }
    for (let i = 0; i < 600 && pl.carried; i++) window.step(1);
    return { carried, alive: pl.alive, over: w.over, lives: w.lives === lives, hearts: pl.hearts === hearts, above: pl.y > w.cam.y };
  });
  check('a fall out of the picture under her balcony is a ride back up: no life and no heart lost', fall.carried && fall.alive && !fall.over && fall.lives && fall.hearts && fall.above, fall);
  // the landing
  const land = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player;
    pl.carried = null; pl.hearts = 1; pl.boost = 0; w.suns = 7;
    window.toFloor(20);
    const cam = w.cam.y;
    window.floorY0 = w.level.top.end.floorY;
    window.plops = 0;
    const plop = w.audio.plop.bind(w.audio); w.audio.plop = (...x) => { window.plops++; return plop(...x); };
    const scene = window.toBalcony(), s = g.scene;
    return { scene, mode: g.mode, again: s && s.again, hearts: pl.hearts, boost: pl.boost, lives: w.lives, suns: w.suns, tops: w.tops, gift: w.topGift, frozen: pl.frozen, enemies: w.enemies.length, cam, camNow: w.cam.y,
      trick: s && s.trick, anger: s && s.anger, at: s && s.at, next: s && s.next, total: s && +(s.cut + s.F.back[s.trick]).toFixed(2),
      lines: s && ['hero', 'halt', 'grow', 'call', 'answer'].map((r) => s.line(r)), first: s && ['hero', 'halt', 'grow'].map((r) => window.M.AGAIN_LINES[r][0].includes(s.line(r))) };
  });
  check('landing on her balcony begins the scene, the shorter one, and the round waits', land.scene && land.mode === 'scene' && land.again === 1 && land.frozen && land.enemies === 0 && land.total > 8 && land.total < 12, { mode: land.mode, again: land.again, trick: land.trick, total: land.total });
  check('he landed with a heart missing: she fills his hearts and his boost, and gives nothing more (no life, no suns)', land.hearts === 3 && land.boost === 3 && land.lives === 3 && land.suns === 7 && land.tops === 1
    && land.gift && land.gift.n === 1 && land.gift.life === 0 && land.gift.suns === 0 && land.gift.hearts === true && land.gift.only === true, { hearts: land.hearts, boost: land.boost, lives: land.lives, gift: land.gift });
  check('the first time: she greets him, the witch is not angry yet, and what they say is the first time\'s', land.anger === 0 && land.first.every(Boolean) && land.at === m(up.doorY) && land.next > land.at + 300 && land.next < land.at + 420, { lines: land.lines, at: land.at, next: land.next });
  // the scene's moments
  const to = (t) => page.evaluate((t) => { const g = window.game, s = g.scene, w = g.world; while (s.t < t && !s.done) s.update(1 / 60); return { t: +s.t.toFixed(2), done: s.done, rise: Math.round(s.rise), cam: w.cam.y, mode: g.mode, ly: w.bg.top && Math.round(w.bg.top.ly), texts: window.texts() }; }, t);
  const t1 = await to(2.4);
  await shot(page, '2_reached');
  check('the ribbon says where he reached her, and under it her hearts alone (no life, no suns)', t1.texts.includes(`reached at ${land.at} m!`) && !t1.texts.some((t) => /life|suns/.test(t)) && !t1.texts.includes('+') && t1.texts.includes(land.lines[0]) && t1.rise === 0, t1.texts);
  const t2 = await to(5.3);
  await shot(page, '3_witch');
  check('the witch has come and says her line', t2.texts.includes(land.lines[1]) && t2.rise === 0, t2.texts);
  // the tower's next rows: built as it begins to grow, and what of them is in the picture pops up from the floor upwards
  const rowsAt = (t) => page.evaluate((t) => {
    const g = window.game, s = g.scene, w = g.world, floorY = window.floorY0;
    while (s.t < t && !s.done) s.update(1 / 60);
    const q = w.pops, above = [...w.platforms, ...w.enemies, ...w.pickups].filter((o) => o.y > floorY + 150 && o.kind !== 'bower');      // (a ribbon on the braid or a sun of the floor's own row may be up there from the start)
    const balcony = w.platforms.find((p) => p.kind === 'bower');
    const r = { t: +s.t.toFixed(2), grown: !!w.topGrown, above: above.length, over: balcony ? above.filter((o) => o.y > balcony.y + 40).length : -1, overKinds: balcony ? above.filter((o) => o.y > balcony.y + 40).map((o) => `${o.kind} ${Math.round(o.y - balcony.y)}`) : [], all: w.platforms.length + w.enemies.length + w.pickups.length, plan: w.level.top && { n: w.level.top.n, end: !!w.level.top.end }, bower: w.platforms.some((p) => p.kind === 'bower'), top: !!w.bg.top, plops: window.plops,
      seen: above.filter((o) => o.y < w.cam.top + 60 && Math.abs(o.x) < 444).length, hidden: above.filter((o) => w.popOf(o) <= 0).length, half: above.filter((o) => w.popOf(o) > 0 && w.popOf(o) < 1).length,
      pops: q && { n: q.list.length, next: q.next, at: q.list.map((o) => +o.popAt.toFixed(3)), y: q.list.map((o) => Math.round(o.y - floorY)), plat: q.list.map((o) => w.platforms.includes(o)), shown: q.list.map((o) => +w.popOf(o).toFixed(2)) } };
    // what has come into the world since the first look (the next rows): all that is to pop up is of it, and of what
    // of it is well inside the picture nothing is left out (by what they are, not by a count at a height: a sun
    // bobs and a creature flies across any line)
    const things = [...w.platforms, ...w.enemies, ...w.pickups, ...w.fields];
    if (!window.had) window.had = new Set(things);
    const fresh = things.filter((o) => !window.had.has(o)), inside = fresh.filter((o) => o.y > w.cam.y + 20 && o.y < w.cam.top - 20 && Math.abs(o.x) < 360 && o.kind !== 'ground' && o.kind !== 'bower');
    r.fresh = fresh.length; r.inside = inside.length; r.listNew = !q || q.list.every((o) => fresh.includes(o)); r.missed = q ? inside.filter((o) => !q.list.includes(o)).length : inside.length;
    // what a frame draws with them hidden, and with all of them there
    if (q) { g.draw(); r.drawn = g.gfx.count.sprites; w.pops = null; g.draw(); r.drawnAll = g.gfx.count.sprites; w.pops = q; g.draw(); }
    return r;
  }, t);
  const r0 = await rowsAt(8.0);
  // (what is the floor's own, a ribbon on the braid, an arc of suns, is under her balcony: how many is the seed's)
  check('until the tower begins to grow its next rows are not there (nothing above her balcony, and between it and the floor only what is the floor\'s own), and nothing is planned to pop up', !r0.grown && r0.over === 0 && r0.above <= 6 && !r0.pops && r0.plan.n === 1 && r0.plan.end && r0.bower, { t: r0.t, over: r0.over, overKinds: r0.overKinds, above: r0.above, plan: r0.plan });
  const r1 = await rowsAt(8.2), P1 = r1.pops || { n: 0, at: [], y: [], plat: [], shown: [] };
  check('as it begins to grow its next rows are built, the plan is the next top\'s, and her balcony still goes up with the top', r1.grown && r1.above > 5 && r1.plan.n === 2 && !r1.plan.end && r1.bower && r1.top, { above: r1.above, plan: r1.plan });
  check('what of them is in the picture is not there yet: every thing has its time, none is drawn, no plop',
    P1.n >= 3 && r0.fresh === 0 && r1.fresh >= P1.n && r1.listNew && r1.missed === 0 && r1.inside >= 3 && P1.next === 0 && r1.hidden === P1.n && r1.half === 0 && r1.plops === 0 && P1.shown.every((k) => k === 0) && r1.drawnAll - r1.drawn >= P1.n, { n: P1.n, fresh: r1.fresh, inside: r1.inside, missed: r1.missed, hidden: r1.hidden, sprites: [r1.drawn, r1.drawnAll] });
  const F = await page.evaluate(() => ({ pop: window.M.AGAIN.pop, POP: window.M.POP }));
  const upward = P1.y.every((y, i) => P1.y.slice(0, i).every((v) => v <= y + 220)), plats = P1.y.filter((y, i) => P1.plat[i]);
  const order = { apart: P1.at.every((v, i) => i === 0 || v > P1.at[i - 1] + 0.01), from: P1.at[0] >= F.pop[0] - 0.001, to: P1.at[P1.n - 1] <= F.pop[1] + 0.001, upward, plats: plats.every((y, i) => i === 0 || y >= plats[i - 1]), when: F.pop.join() === '0.55,1.85' };
  check('one after another from the floor upwards: no two at once, what one stands on in the order of its height, between 0.55 and 1.85 s after the tower begins to grow',
    Object.values(order).every(Boolean), { ...order, at: P1.at, y: P1.y, plat: P1.plat.map(Number).join('') });
  const t3 = await to(8.4);
  const r2 = await rowsAt(9.3), P2 = r2.pops || { n: 0, next: 0, shown: [], y: [] };
  const half = { some: P2.next > 0 && P2.next < P2.n, inOrder: P2.shown.every((k, i) => (i < P2.next ? k > 0 : k === 0)), plops: r2.plops === P2.next, hidden: r2.hidden === P2.n - P2.next, kept: r2.all === r1.all,
    lower: Math.max(...P2.y.slice(0, P2.next)) <= Math.min(...P2.y.slice(P2.next)) + 220 };      // (within 220 px: who stands on a thing comes a moment after it)
  check('halfway: the lower things are there, the upper ones not yet, a plop for each that has come', Object.values(half).every(Boolean), { ...half, next: P2.next, n: P2.n, shown: P2.shown, y: P2.y });
  const t4 = await to(9.6);
  await shot(page, '4_grows');
  const r3 = await rowsAt(10.25);
  check('all of it stands before the tower does: nothing hidden, nothing half there, as many plops as things, and none made or lost on the way',
    r3.t < land.total - 0.05 && !r3.pops && r3.hidden === 0 && r3.half === 0 && r3.plops === P1.n && r3.all === r1.all, { t: r3.t, stands: 10.3, plops: r3.plops, things: [r1.all, r3.all] });
  // (the renderer: what is drawn since a mark is one thing, set smaller about a point)
  const sc = await page.evaluate(() => {
    const G = window.game.gfx; G.layer('world'); const L = G.cur, n = L.ns;
    G.mark(); G.rect(140, 200, 40, 20, '#ffffff'); G.rect(100, 240, 8, 8, '#ffffff', 1, { glow: 0.5 }); const g1 = G.layers.glow.ns;
    G.scaleSince(100, 200, 0.5);
    const a = L.sprites[n], b = L.sprites[n + 1], c = G.layers.glow.sprites[g1 - 1];
    return { a: [a.position.x, a.position.y, a.scale.x, a.scale.y], b: [b.position.x, b.position.y, b.scale.x, b.scale.y], glow: [c.position.x, c.position.y, c.scale.x, c.scale.y] };
  });
  check('a thing that pops up is drawn as ever and set smaller as a whole about the point it grows from, its glow with it', sc.a.join() === '120,200,10,5' && sc.b.join() === '100,220,2,2' && sc.glow.join() === '100,220,2,2', sc);
  check('"' + land.lines[2] + '": the tower\'s top goes up out of the picture, and the picture stays where it is',
    t3.texts.includes(land.lines[2]) && t4.rise > t3.rise && t4.rise > 400 && t4.ly > t2.ly + 100 && t1.cam === land.camNow && t4.cam === land.camNow, { rise: [t3.rise, t4.rise], ly: [t2.ly, t4.ly], cam: [land.camNow, t4.cam] });
  check('the metres count up to the next height as it goes', t4.texts.some((t) => /^\d+ m$/.test(t) && +t.split(' ')[0] > land.at && +t.split(' ')[0] <= land.next), t4.texts.filter((t) => /\d+ m/.test(t)));
  const end = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, floorY = window.floorY0;
    let n = 0; while (g.scene && !g.scene.done && n++ < 900) g.scene.update(1 / 60);
    const t = g.scene ? +g.scene.t.toFixed(2) : null;
    window.said.length = 0;
    window.step(1);
    const nx = w.level.top;
    const a = { t, mode: g.mode, scene: !!g.scene, frozen: pl.frozen, y: Math.round(pl.y - floorY), top: !!w.bg.top, cap: w.cam.cap, bower: w.platforms.some((p) => p.kind === 'bower'), lives: w.lives, hearts: pl.hearts,
      next: nx && { n: nx.n, due: nx.due, end: !!nx.end }, rows: w.platforms.filter((p) => p.y > floorY + 200).length, said: w.said && w.said.text, answer: w.said && window.M.AGAIN_LINES.answer.includes(w.said.text),
      toasts: w.toasts.map((t) => t.text), goal: w.topGoalM, invuln: +pl.invuln.toFixed(1), texts: window.texts().filter((t) => /Rapunzel/.test(t)) };
    const on = window.firstLanding();
    a.later = { alive: pl.alive, over: w.over, on: on ? !!on.under && Math.abs(on.y - floorY) < 80 : null, y: Math.round(pl.y - floorY), mode: g.mode };
    window.step(60);
    // and he climbs on: the picture goes with him again
    const cam0 = w.cam.y;
    for (let i = 0; i < 8; i++) { const up = w.platforms.filter((p) => p.landable && p.y > pl.y + 40 && !p.def.gate).sort((p, q) => p.y - q.y)[0]; if (!up) break; pl.invuln = 9; w.enemies.length = 0; window.put(Math.max(up.left + 30, Math.min(up.right - 30, up.x)), up.y + 30); window.step(14); }
    a.climbed = Math.round(w.cam.y - cam0);
    return a;
  });
  await shot(page, '5_on');
  check('the scene ends after about ten seconds and the round is on again: he is over the floor, the round\'s own, nothing can touch him for a moment',
    end.t > 8 && end.t < 12 && end.mode === 'playing' && !end.scene && !end.frozen && end.y >= 0 && end.y < 500 && end.invuln >= 1.9 && end.lives === 3 && end.hearts === 3, { t: end.t, mode: end.mode, scene: end.scene, frozen: end.frozen, y: end.y, invuln: end.invuln, lives: end.lives, hearts: end.hearts });
  check('her balcony has gone up with the tower: no top in the picture, the picture free, rows above', !end.top && end.cap === null && !end.bower && end.rows > 3, { top: end.top, cap: end.cap, bower: end.bower, rows: end.rows });
  check('the next height is planned and said, in a toast and on the HUD, and he answers her in a bubble',
    end.next.n === 2 && end.next.due === 60000 && !end.next.end && end.goal > 600 && end.goal < 640 && end.toasts.join() === `Rapunzel: ${end.goal} m now!` && end.texts.includes(`Rapunzel ${end.goal} m`) && end.answer, { next: end.next, toasts: end.toasts, texts: end.texts, said: end.said });
  check('he comes down on the floor and climbs on, the picture with him', end.later.alive && !end.later.over && end.later.on === true && end.later.mode === 'playing' && end.climbed > 300, { later: end.later, climbed: end.climbed });

  // --- six times in a climb: her tricks in turn, the witch angrier, other lines, and what she gives by his hearts and
  // lives as he lands (hearts, lives): a life lost and all hearts, a life; three and all hearts, suns; a heart
  // missing, nothing more; a life lost and all hearts, a life; three and all hearts, suns ---
  const more = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, L = w.level, out = [];
    for (let k = 2; k <= 6; k++) {
      // (the next one is brought near: over the next rest's floor)
      L.top.due = pl.maxY + 300;
      const stands = window.climb(1200);
      if (!stands) { out.push({ k, stands, lines: [], y: Math.round(pl.y), plan: L.top && [L.top.n, L.top.due] }); break; }
      const E = L.top.end, kinds = w.platforms.filter((p) => p.under).map((p) => p.kind);
      window.toFloor(30);
      const set = [null, null, [3, 2], [3, 3], [2, 2], [3, 1], [3, 3]][k];
      pl.hearts = set[0]; w.lives = set[1];
      const lives = w.lives, suns = w.suns;
      const scene = window.toBalcony(), s = g.scene;
      if (!s) { out.push({ k, stands, scene, lines: [], y: Math.round(pl.y), carried: !!pl.carried }); break; }
      const r = { k, floor: Math.round(E.floorY / 100), kinds: [...new Set(kinds)].join(), again: s.again, trick: s.trick, anger: s.anger, hint: s.hint, lines: ['hero', 'halt', 'grow', 'call', 'answer'].map((row) => s.line(row)),
        life: w.lives - lives, suns: w.suns - suns, lives: w.lives, hearts: pl.hearts, gift: w.topGift && [w.topGift.life, w.topGift.suns], only: w.topGift && w.topGift.only };
      // the witch's line, and how angry she looks
      while (s.t < 2.4 && !s.done) s.update(1 / 60);
      const shown = window.texts();
      r.ribbon = shown.find((t) => /^reached/.test(t)); r.gave = shown.filter((t) => /^1 life$|^\d+ suns$/.test(t)).join(); r.skip = shown.includes('tap to skip');
      while (s.t < 5.3 && !s.done) s.update(1 / 60);
      r.halt = window.texts().includes(r.lines[1]);
      let n = 0; while (!s.done && n++ < 900) s.update(1 / 60);
      r.t = +s.t.toFixed(2);
      window.step(1);
      r.mode = g.mode; r.y = Math.round(pl.y - E.floorY); r.top = !!w.bg.top; r.cap = w.cam.cap; r.said = w.said && w.said.text === r.lines[4];
      const on = window.firstLanding();
      r.on = on ? !!on.under && Math.abs(on.y - E.floorY) < 80 : null; r.alive = pl.alive && !w.over; r.x = Math.round(pl.x);
      window.step(60);
      out.push(r);
    }
    return out;
  });
  const all = [{ k: 1, trick: land.trick, anger: land.anger, lines: land.lines }, ...more];
  const A = await page.evaluate(() => ({ lines: window.M.AGAIN_LINES, anger: window.M.AGAIN.anger }));
  check('five times more in the same climb, each a scene to its end and he on the floor after it', more.length === 5 && more.every((r) => r.again === r.k && r.t > 8 && r.t < 12 && r.mode === 'playing' && !r.top && r.cap === null && r.alive && r.on === true && r.y > -40 && r.y < 500),
    more.map((r) => [r.k, r.floor, r.kinds, r.trick, r.t, r.y, r.on]));
  check('her five tricks in turn', new Set(all.slice(0, 5).map((r) => r.trick)).size === 5 && all[5].trick === all[0].trick, all.map((r) => r.trick));
  check('on the forest\'s branches each of these times (the floors above the trees\' end are clouds: the plan, above)', more.every((r) => /^branch/.test(r.kinds)), more.map((r) => [r.floor, r.kinds]));
  check('the witch is angrier each time, up to the fifth', all.map((r) => r.anger).join() === '0,1,2,3,4,4', all.map((r) => r.anger));
  check('what she says is by her anger, and another line each time; so with what Rapunzel says, and he',
    all.every((r) => r.anger != null && A.lines.halt[r.anger].includes(r.lines[1]) && A.lines.grow[r.anger].includes(r.lines[2])) && new Set(all.map((r) => r.lines[1])).size === 6 && new Set(all.map((r) => r.lines[2])).size >= 5
      && new Set(all.map((r) => r.lines[0])).size >= 4 && new Set(all.map((r) => r.lines[3])).size === 6 && new Set(all.map((r) => r.lines[4])).size === 6 && more.every((r) => r.halt && r.said), all.map((r) => r.lines));
  check('angry she is red, shakes and steams (none of it the first time)', A.anger.tint[0] === 0 && A.anger.shake[0] === 0 && A.anger.steam[0] === 0 && A.anger.marks[0] === 0
    && [1, 2, 3, 4].every((i) => A.anger.tint[i] > A.anger.tint[i - 1] && A.anger.steam[i] > A.anger.steam[i - 1] && A.anger.marks[i] >= A.anger.marks[i - 1]), A.anger);
  check('the ribbon counts: "reached 2 times!" and so on, with the height', more.every((r) => new RegExp(`^reached ${r.k} times! \\d+ m$`).test(r.ribbon) && Math.abs(+r.ribbon.split(' ')[3] - r.floor - 3) <= 2), more.map((r) => r.ribbon));
  check('a life only with all hearts and a life lost, never more than three; suns with three and all hearts; a heart missing, her hearts alone; his hearts filled every time',
    more.map((r) => r.lives).join() === '3,3,2,2,3' && more.map((r) => r.life).join() === '1,0,0,1,0' && more.map((r) => r.gift.join(':')).join() === '1:0,0:10,0:0,1:0,0:10'
    && more.map((r) => !!r.only).join() === 'false,false,true,false,false' && more.every((r) => r.hearts === 3) && more.map((r) => r.gave).join('|') === '1 life|10 suns||1 life|10 suns', more.map((r) => [r.lives, r.life, r.suns, r.only, r.gave]));
  check('"tap to skip" is offered from the second one seen', more.every((r) => r.hint && r.skip), more.map((r) => [r.hint, r.skip]));
  await shot(page, '6_sixth');
  // --- the stats, and a plain round ---
  // This visit began with a helper (?at=): nothing of it is counted or kept. A plain start is the endless climb
  // from the lawn (main.js endlessOn): there every landing on her balcony is one more in the stats (stats.js,
  // RAPUNZEL REACHED), how often in one climb at the most is kept with the bests (main.js keepTops), and each
  // scene is the next one, as on this visit: one step each time, not two.
  const helped = await page.evaluate(() => { const g = window.game; return { on: g.stats.on, stats: g.stats.v.tops, most: g.bests.tops, tops: g.world.tops }; });
  const plainPage = await open('');
  await start(plainPage);
  const plain = await plainPage.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, L = w.level, read = (key) => JSON.parse(localStorage.getItem(key) || '{}').tops;
    const out = { on: g.stats.on, staged: g.staged, route: !!w.route, from: Math.round(pl.y / 100), was: [g.stats.v.tops, g.bests.tops], scenes: [] };
    for (let k = 1; k <= 3; k++) {
      L.top.due = pl.maxY + 300;      // (the next one is brought near)
      if (!window.climb(1200)) break;
      window.toFloor(30);
      if (!window.toBalcony()) break;
      const s = g.scene;
      out.scenes.push({ again: s.again, trick: s.trick, m: s.m, lines: ['call', 'answer'].map((row) => s.line(row)), stats: g.stats.v.tops, most: g.bests.tops, saved: [read('bouncealot.web.v1.stats'), read('bouncealot.web.v1')] });
      let n = 0; while (!s.done && n++ < 900) s.update(1 / 60);
      window.step(1); window.firstLanding(); window.step(60);
    }
    return out;
  });
  check('a visit with a helper counts none of it; a plain round, the endless climb from the lawn, counts every landing on her balcony in the stats and keeps how often in one climb at the most, both written at once',
    !helped.on && helped.stats === 0 && helped.most === 0 && helped.tops === 6 && plain.on && !plain.staged && !plain.route && plain.from < 5 && plain.was.join() === '0,0' && plain.scenes.length === 3
      && plain.scenes.map((r) => [r.again, r.stats, r.most, ...r.saved].join()).join(' ') === '1,1,1,1,1 2,2,2,2,2 3,3,3,3,3', { helped, plain: [plain.on, plain.staged, plain.from, plain.was, plain.scenes.map((r) => [r.again, r.stats, r.most, r.saved])] });
  check('and each scene there is the next one, as here: her tricks in turn, the picture turned each time, the next lines',
    plain.scenes.map((r) => r.trick).join() === all.slice(0, 3).map((r) => r.trick).join() && plain.scenes.map((r) => r.m).join() === '1,-1,1'
      && plain.scenes.map((r) => r.lines.join('/')).join('|') === all.slice(0, 3).map((r) => r.lines.slice(3).join('/')).join('|'), { plain: plain.scenes.map((r) => [r.trick, r.m, r.lines]), here: all.slice(0, 3).map((r) => [r.trick, r.lines.slice(3)]) });
  await plainPage.close();

  // the round's summary has a row for her
  const sum = await page.evaluate(() => {
    const w = window.game.world, plan = window.M.summaryPlan(w, false), tops = w.tops;
    w.tops = 0; const none = window.M.summaryPlan(w, false); w.tops = tops;
    const row = (p) => (p.rows || []).find((r) => r.key === 'rapunzel' || r.id === 'rapunzel' || r.name === 'rapunzel');
    return { tops, row: row(plan) || null, extra: plan.extra, none: row(none) || null, noExtra: none.extra || 0, keys: (plan.rows || []).map((r) => r.key || r.id || r.name) };
  });
  check('the round\'s summary has a row for her, and none when he did not reach her', sum.tops === 6 && !!sum.row && sum.extra === 1 && !sum.none && sum.noExtra === 0, sum);
  await page.close();
}

// --- a tap skips ---
{
  const page = await open('at=240&weather=clear&reached=3&trick=shove');
  await start(page);
  const r = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, L = w.level;
    window.climb();
    const E = L.top.end, a = { tops: w.tops };
    window.toFloor(30);
    window.toBalcony();
    const s = g.scene;
    a.again = s.again; a.anger = s.anger; a.trick = s.trick; a.halt = s.line('halt'); a.hint = s.hint;
    while (s.t < 2) s.update(1 / 60);
    s.skip();
    let n = 0; a.popped = 0; while (!s.done && n++ < 600) { s.update(1 / 60); if (w.pops) a.popped++; }
    a.frames = n; a.t = +s.t.toFixed(2);
    window.step(1);
    a.mode = g.mode; a.y = Math.round(pl.y - E.floorY); a.top = !!w.bg.top; a.cap = w.cam.cap; a.lives = w.lives; a.next = [L.top.i, !!L.top.end];
    const on = window.firstLanding();
    a.on = on ? !!on.under && Math.abs(on.y - E.floorY) < 80 : null; a.alive = pl.alive && !w.over;
    window.step(60);
    return a;
  });
  check('?reached=3 is a climb in which he has reached her three times: the fourth, the witch as angry, the trick asked for', r.tops === 3 && r.again === 4 && r.anger === 3 && r.trick === 'shove', { tops: r.tops, again: r.again, anger: r.anger, trick: r.trick, halt: r.halt });
  check('a tap skips to the scene\'s end: the round is on within two seconds, he on the floor, the tower grown', r.frames < 120 && r.mode === 'playing' && !r.top && r.cap === null && r.alive && r.on === true && r.lives === 3 && r.next.join() === '1,false', r);
  check('skipped before the tower grew, nothing pops up: the picture opens on all of it', r.popped === 0, r.popped);
  await page.close();
}
// (and a tap while the things are popping up: they are all there when the picture has closed)
{
  const page = await open('at=240&weather=clear&trick=bubble');
  await start(page);
  const r = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, L = w.level;
    window.climb();
    const floorY = L.top.end.floorY;
    window.toFloor(30);
    window.toBalcony();
    const s = g.scene, a = {};
    while (s.t < 9.1) s.update(1 / 60);
    const q = w.pops;
    a.mid = q ? [q.next, q.list.length] : null;
    s.skip();
    let n = 0; while (s.skipT != null && s.skipT < s.F.skipFade && n++ < 120) s.update(1 / 60);      // (until the picture is shut)
    s.update(1 / 60);
    a.shut = { pops: !!w.pops, left: q ? q.list.filter((o) => o.popAt != null).length : -1, t: +s.t.toFixed(2) };
    n = 0; while (!s.done && n++ < 600) s.update(1 / 60);
    window.step(1);
    a.mode = g.mode; a.y = Math.round(pl.y - floorY); a.pops = !!w.pops;
    return a;
  });
  check('a tap while they pop up: when the picture is shut they are all there, and the round goes on', r.mid && r.mid[0] > 0 && r.mid[0] < r.mid[1] && !r.shut.pops && r.shut.left === 0 && r.mode === 'playing' && !r.pops && r.y >= 0, r);
  await page.close();
}

// --- a climb of one life ---
{
  const page = await open('at=240&weather=clear&lives=1&trick=frog');
  await start(page);
  const r = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player;
    window.climb();
    const E = w.level.top.end;
    window.toFloor(30);
    pl.hearts = 1; const suns = w.suns;
    window.toBalcony();
    const s = g.scene, a = { lives: w.lives, hearts: pl.hearts, suns: w.suns - suns, gift: w.topGift, trick: s.trick };
    while (s.t < 2.4) s.update(1 / 60);
    a.texts = window.texts().filter((t) => /life|suns|reached/.test(t));
    a.ribbit = false;
    let n = 0; while (!s.done && n++ < 900) { s.update(1 / 60); if (s.frogSat && !a.ribbit) a.ribbit = window.texts().includes('Ribbit!'); }
    window.step(1);
    a.mode = g.mode; a.livesAfter = w.lives; a.y = Math.round(pl.y - E.floorY);
    return a;
  });
  await shot(page, '7_one_life');
  check('a climb of one life (without the good fairy): her hearts and ten suns, and no life', r.lives === 1 && r.livesAfter === 1 && r.hearts === 3 && r.suns === 10 && r.gift.life === 0 && r.gift.suns === 10 && r.texts.includes('10 suns') && !r.texts.includes('1 life') && r.mode === 'playing', r);
  check('?trick=frog: the frog sits on the floor and says so', r.trick === 'frog' && r.ribbit, { trick: r.trick, ribbit: r.ribbit });
  await page.close();
}

// --- who has other rules ---
{
  const page = await open('place=outside&at=240&flow=0');
  await start(page);
  const off = await page.evaluate(() => { const w = window.game.world, L = w.level; const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; }; for (let h = 26000; h < 40000; h += 500) { cam(h - 1500); L.generateUpTo(h); }
    return { plan: L.top, goal: w.topGoalM, bowers: w.platforms.filter((q) => q.kind === 'bower').length, texts: window.texts().filter((t) => /Rapunzel/.test(t)) }; });
  check('?flow=0, the tower as it was, has no balcony on the way and says nothing of her', off.plan === null && off.goal === 0 && off.bowers === 0 && off.texts.length === 0, off);
  await page.close();
}
{
  const page = await open('stages=1&tower=2');
  await start(page);
  const st = await page.evaluate(() => { const w = window.game.world, L = w.level; return { route: !!w.route, plan: L.top, goal: w.topGoalM, texts: window.texts().filter((t) => /Rapunzel \d+ m/.test(t)) }; });
  check('a tower\'s stage has its own top and none on the way', st.route && st.plan === null && st.goal === 0 && st.texts.length === 0, st);
  await page.close();
}
{
  const page = await open('place=inside&at=240');
  await start(page);
  const ins = await page.evaluate(() => { const w = window.game.world, L = w.level; const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; }; for (let h = 26000; h < 40000; h += 500) { cam(h - 1500); L.generateUpTo(h); }
    return { inside: w.place.inside, planned: !!L.top, end: !!(L.top && L.top.end), bowers: w.platforms.filter((q) => q.kind === 'bower').length, under: w.platforms.filter((q) => q.under).length, cap: w.cam.cap }; });
  check('inside the tower no balcony stands: she waits outside', ins.inside && ins.planned && !ins.end && ins.bowers === 0 && ins.under === 0 && ins.cap === null, ins);
  await page.close();
}

// --- the simulator ---
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/dev/sim.html?prologue=0&legs=0`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__simReady, null, { timeout: 30000 });
  const sim = await page.evaluate(() => {
    const run = (o) => { const r = window.runSims({ runs: 6, skill: 'good', policy: 'bold', cap: 700, seedBase: 1, ...o }); return { tops: r.tops, at: r.topAt, lives: r.topLives, hearts: r.topHearts, only: r.topOnly, suns: r.topSuns, text: (window.formatReport(r).split('\n').find((l) => /^Rapunzel reached/.test(l)) || '').slice(0, 60) }; };
    return { played: run({ lives: 3 }), one: run({}), off: run({ lives: 3, tune: { flow: { top: null } } }) };
  });
  check('the simulator\'s bots reach her and climb on: at about 260 m and 620 m; with three lives each landing a life, suns or her hearts alone',
    sim.played.tops.every((n) => n >= 1) && sim.played.at[0] >= 255 && sim.played.at[0] <= 265 && (sim.played.at[1] == null || (sim.played.at[1] >= 615 && sim.played.at[1] <= 625))
      && sim.played.lives + sim.played.only + sim.played.suns === sim.played.tops.reduce((a, b) => a + b, 0) && sim.played.only <= sim.played.hearts && /^Rapunzel reached/.test(sim.played.text), sim.played);
  check('by one life, as the baselines are measured, she gives no life, and suns each time, a heart missing or not', sim.one.tops.some((n) => n >= 1) && sim.one.lives === 0 && sim.one.only === 0 && sim.one.suns === sim.one.tops.reduce((a, b) => a + b, 0), sim.one);
  check('`top` null: the tower without her, as it was', sim.off.tops.every((n) => n === 0) && sim.off.text === '', sim.off);
  await page.close();
}

check('no errors on the way', errors.length === 0, errors.slice(0, 5));
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
