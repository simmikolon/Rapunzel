// The doors that have to be gone through (web/src/journey.js `doors`, level.js planMust), and the wall that comes
// in a chapter at a time (journey.js BARE, a wood's `wall`), in the browser.
// The table: no room in the first two chapters, one in the third, two in the fourth, three in the fifth and in
// every one above the woods; a chapter from the third on begins with the two stretches of the witch's spell and
// has four woods beside its rooms; a room is never a chapter's last stretch (Rapunzel's balcony stands in its
// rest) and never one of its first three; her balconies 25 m under a chapter's end. The plan, built ahead on
// fixed seeds from the lawn: no door at all below the first that has to be gone through; that one over a floor
// across the width in the rest of the misty wood, nothing above it, the picture kept. Then stepped by hand:
// "To the door!", a fall there that is a ride back up, through the door into a room, its name said, the room a
// stretch long with its own door at its end, out again in the rest of the room's stretch, the next door planned
// (the next room's), no door by chance in between; from 1300 m the same with the fourth chapter's first. A
// start above a door plans the next one. Who has none: `?doors=0` (doors by chance as they were), a round begun
// inside, a tower's stage, `?flow=0`. The wall on fixed seeds: nothing grows and nothing hangs on the first
// chapter's wall; in the second only ivy and moss, and lanterns from the lantern wood on; no timber, slates,
// wisteria or masons' site below the fourth chapter, no frieze below the winter wood, no gargoyle and no
// landmark below the fifth; all of it above the woods. And the strings of lights: none before the lantern wood.
import { launch, GAME } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=off&music=0&story=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(() => { window.game.update = () => {}; });
};

// --- the table ---
{
  const page = await open('place=outside');
  const t = await page.evaluate(async () => {
    const J = await import('/src/journey.js'), { topDue } = await import('/src/level.js');
    const rooms = []; for (let k = 0; k < 60; k++) if (J.roomStretch(k)) rooms.push(k);
    const chapters = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const from = J.chapterFrom(i), n = J.chapterLen(i), mine = rooms.filter((k) => k >= from && k < from + n); return { from, n, rooms: mine.map((k) => k - from) }; });
    return { rooms, chapters, tops: [0, 1, 2, 3, 4, 5].map((i) => topDue(i)), woods: J.JOURNEY.woods.length, again: J.JOURNEY.woods.filter((w) => w.again).map((w) => w.key), keys: new Set(J.JOURNEY.woods.map((w) => w.key)).size, treeline: J.JOURNEY.upper.treeline };
  });
  check('no room in the first two chapters, one in the third, two in the fourth, three in the fifth and above', t.chapters.map((c) => c.rooms.length).join() === '0,0,1,2,3,3,3,3', t.chapters);
  check('a chapter from the third on has four woods beside its two spell stretches and its rooms (up to the fifth), a room is none of its first three stretches and not its last',
    t.chapters.slice(2, 5).every((c) => c.n - 2 - c.rooms.length === 4) && t.chapters.every((c) => c.rooms.every((r) => r >= 3 && r < c.n - 1)), t.chapters);
  check('Rapunzel\'s balconies are due 25 m under a chapter\'s end: 65, 425, 1055, 1775, 2585, 3395 m; the trees end 10 m above her sixth', t.tops.join() === '6500,42500,105500,177500,258500,339500' && t.treeline === 340500, t);
  check('the table has a stretch for every room (the wood after it once more, under a key of its own), 29 in all', t.woods === 29 && t.again.length === 6 && t.keys === 29, { woods: t.woods, again: t.again });
  await page.close();
}

// --- the plan built ahead, and a door stepped through ---
for (const [at, k, name] of [[0, 8, 'the first'], [1300, 15, 'the fourth chapter\'s first']]) {
  const page = await open(`place=outside&rapunzel=0&spell=0&lives=inf${at ? '&at=' + at : ''}`);
  await start(page);
  const r = await page.evaluate(({ k }) => {
    const w = window.game.world, L = w.level, o = {};
    L.nextFlockY = L.nextCutY = Infinity;
    o.must = L.must && { k: L.must.k, due: L.must.due }; o.gateY = L.nextGateY;
    L.generateUpTo(k * 9000 + 3000);
    const gates = w.platforms.filter((q) => q.kind === 'gate'), door = gates.find((q) => q.must);
    o.gates = gates.length; o.door = door && Math.round(door.y); o.floorY = L.must && Math.round(L.must.floorY);
    o.floor = w.platforms.filter((q) => L.must && Math.abs(q.y - L.must.floorY) < 20 && q.landable).map((q) => [Math.round(q.x), Math.round(q.w)]);
    o.above = w.platforms.filter((q) => door && q.y > door.y + 40).length; o.nextY = L.nextY; o.cap = w.cam.cap;
    if (!door) return o;
    const pl = w.player, put = (y) => { pl.x = door.x * 0.2; pl.y = y; pl.prevY = y + 8; pl.vy = -100; pl.maxY = Math.max(pl.maxY, y); w.cam.y = L.must.floorY - 110; w.cam.target = w.cam.y; };
    // onto the floor under the door: the word is said, and who drops out of the picture is carried back up
    put(L.must.floorY + 60); w.toasts.length = 0;
    for (let i = 0; i < 30; i++) w.update(1 / 60);
    o.said = w.toasts.map((t) => t.text); o.atEnd = w.atVisitEnd;
    pl.y = w.cam.y - 200; pl.prevY = pl.y + 8; pl.vy = -900;
    for (let i = 0; i < 20; i++) w.update(1 / 60);
    o.alive = pl.alive; o.carried = !!pl.carried; o.lives = w.lives;
    for (let i = 0; i < 400 && pl.carried; i++) w.update(1 / 60);
    // through the door
    pl.x = door.x; pl.y = door.y + 40; pl.prevY = pl.y + 8; pl.vy = -200;
    w.toasts.length = 0;
    for (let i = 0; i < 400 && !(L.visit && !w.passage); i++) w.update(1 / 60);
    for (let i = 0; i < 120; i++) w.update(1 / 60);
    const v = L.visit;
    o.place = w.placeName; o.room = v && { key: v.key, from: Math.round(v.from), due: v.due, n: v.arc && v.arc.n }; o.named = w.toasts.map((t) => t.text); o.capIn = w.cam.cap; o.mustIn = L.must; o.gateIn = L.nextGateY;
    if (!v) return o;
    L.nextFlockY = L.nextCutY = Infinity; L.nextVaultY = Infinity;
    L.generateUpTo(v.due + 3000);
    const ex = w.platforms.find((q) => q.leave);
    o.exit = ex && Math.round(ex.y); o.doorsIn = w.platforms.filter((q) => q.kind === 'gate' && !q.gold && q !== ex && q.y > v.from + 100).length;
    if (!ex) return o;
    pl.x = ex.x; pl.y = ex.y + 40; pl.prevY = pl.y + 8; pl.vy = -200; pl.maxY = pl.y; w.cam.y = ex.y - 500; w.cam.target = w.cam.y;
    for (let i = 0; i < 400 && L.visit; i++) w.update(1 / 60);
    for (let i = 0; i < 120; i++) w.update(1 / 60);
    o.out = w.placeName; o.outY = Math.round(pl.maxY); o.next = L.must && { k: L.must.k, due: L.must.due }; o.gateOut = L.nextGateY; o.capOut = w.cam.cap;
    L.nextFlockY = L.nextCutY = Infinity;
    L.generateUpTo(o.next ? o.next.due - 3000 : pl.y + 9000);
    o.between = w.platforms.filter((q) => q.kind === 'gate' && q.y > ex.y + 100).length;
    return o;
  }, { k });
  const due = k * 9000 - 1500;
  check(`${name} door that has to be gone through is planned from the start: the room is stretch ${k}, no door by chance`, r.must && r.must.k === k && r.must.due === due && r.gateY === Infinity, { must: r.must, gateY: r.gateY });
  check(`${name}: no door below it, and it stands over a floor across the width in the rest of the stretch before, nothing above, the picture kept`,
    r.gates === 1 && r.floorY >= due && r.floorY < due + 1500 && r.door > r.floorY + 200 && r.door < k * 9000 && r.floor.length >= 2 && r.above === 0 && r.nextY === Infinity && Math.abs(r.cap - (r.floorY - 110)) < 2, r);
  check(`${name}: "To the door!" on its floor, and a fall there is a ride back up and no life`, r.said.includes('To the door!') && r.atEnd && r.alive && r.carried, { said: r.said, atEnd: r.atEnd, alive: r.alive, carried: r.carried });
  check(`${name}: through it into a room, its name said, the picture free again, no other door planned`, r.place === 'inside' && !!r.room && r.named.some((t) => /^The /.test(t)) && r.capIn == null && r.mustIn == null && r.gateIn === Infinity, { place: r.place, room: r.room, named: r.named });
  check(`${name}: the room ends where its stretch's rest begins (one arc), its own door over a floor there and no other door in it`, !!r.room && r.room.due === (k + 1) * 9000 - 1500 && r.room.n === 1 && r.exit > r.room.due && r.exit < (k + 1) * 9000 && r.doorsIn === 0, { room: r.room, exit: r.exit, doorsIn: r.doorsIn });
  check(`${name}: out again in the rest of the room's stretch, about 90 m above the way in, the next room's door planned and none in between`,
    r.out === 'outside' && r.outY >= (k + 1) * 9000 - 1500 && r.outY < (k + 1) * 9000 + 300 && Math.abs(r.exit - r.door - 9000) < 600 && !!r.next && r.next.k > k + 1 && r.gateOut === Infinity && r.between === 0, { out: r.out, outY: r.outY, next: r.next, between: r.between, climbed: r.exit - r.door });
  await page.close();
}

// --- who has none ---
{
  const got = async (query, startIt = true) => { const page = await open(query); if (startIt) await start(page); const o = await page.evaluate(() => { const L = window.game.world.level; return { planned: L.planned, must: L.must && L.must.k, gateY: L.nextGateY }; }); await page.close(); return o; };
  const plain = await got('place=outside&at=30'), high = await got('place=outside&at=760'), off = await got('place=outside&at=30&doors=0'), inside = await got('place=inside&at=50'), old = await got('place=outside&at=30&flow=0'), stage = await got('stages=1&stage=2', false);
  check('a climb has them; a start above a door plans the next one', plain.planned && plain.must === 8 && high.must === 15, { plain, high });
  check('?doors=0: none, and doors by chance as they were', !off.planned && off.must == null && off.gateY < Infinity, off);
  check('none in a round begun inside, with ?flow=0 and in a tower\'s stage', !inside.planned && inside.must == null && !old.must && !stage.must, { inside, old, stage });
}

// --- the wall, a chapter at a time ---
{
  const page = await open('place=outside&rapunzel=0&doors=0');
  const wall = await page.evaluate(async () => {
    const J = await import('/src/journey.js');
    const { TILE_H } = await import('/src/art/tiles.js');
    const { PARALLAX_TOWER: par } = await import('/src/config.js');
    const { WINDOW_FIRST, WINDOW_STOREY } = await import('/src/windows.js');
    const { lightsAmount } = await import('/src/altitude.js');
    const w = window.game.world, S = J.JOURNEY.stretch, TOP = 400000;
    const chapterOf = (y) => (y < J.JOURNEY.woods.length * S ? J.chapterAt(y) : 5);
    const by = [0, 1, 2, 3, 4, 5].map(() => ({ skin: {}, growth: {}, hung: {}, edge: {}, course: {}, mark: {} }));
    const firstAt = {};
    const add = (part, kind, y) => { const c = by[chapterOf(y)][part]; c[kind] = (c[kind] || 0) + 1; if (firstAt[kind] == null || y < firstAt[kind]) firstAt[kind] = Math.round(y / 100); };
    for (let seed = 1; seed <= 40; seed++) {
      w.reset(seed, 'outside');
      const plan = w.bg.plan;
      plan.planUpTo(Math.ceil(TOP * par / TILE_H));
      for (const s of plan.sections) { const y = (Math.max(s.from, 0) * TILE_H) / par; if (y >= TOP) continue; if (s.skin && s.from > 4) add('skin', s.skin, y); if (s.growth) add('growth', s.growth, y); }
      for (let i = 0; ; i++) {
        const y = (WINDOW_FIRST + i * WINDOW_STOREY) / par; if (y >= TOP) break;
        const h = plan.hungAt(i), e = plan.edgeAt(i), c = plan.courseAt(i), m = plan.markAt(i);
        if (h && h.j === 0) add('hung', h.kind, y); if (e && e.j === 0) add('edge', e.kind, y); if (c && c.j === 0) add('course', c.kind, y); if (m && m.j === 0) add('mark', m.kind, y);
      }
    }
    w.reset(1, 'outside');
    return { by, firstAt, lights: J.JOURNEY.woods.map((q, k) => +lightsAmount(k * S + 3000).toFixed(2)) };
  });
  const B = wall.by, none = (o) => Object.keys(o).length === 0, only = (o, list) => Object.keys(o).every((k) => list.includes(k)), F = wall.firstAt;
  check('the first chapter\'s wall: plain and old stone, nothing grows on it, nothing hangs on it, no frieze, no gargoyle, no landmark (40 seeds)', only(B[0].skin, ['stone']) && none(B[0].growth) && none(B[0].hung) && none(B[0].edge) && none(B[0].course) && none(B[0].mark), B[0]);
  check('the second chapter: ivy and moss and nothing else grows, lanterns and nothing else hangs, and those from the lantern wood on; no frieze, gargoyle or landmark',
    only(B[1].skin, ['stone']) && only(B[1].growth, ['ivy', 'moss']) && B[1].growth.ivy > 0 && B[1].growth.moss > 0 && only(B[1].hung, ['lanterns']) && B[1].hung.lanterns > 0 && F.lanterns >= 165 && none(B[1].edge) && none(B[1].course) && none(B[1].mark), { ...B[1], lanternsFrom: F.lanterns });
  check('the third chapter brings the crumbling wall, torches, briar roses and banners; no timber, slates, wisteria or masons\' site yet, no niche, no frieze',
    only(B[2].skin, ['stone', 'worn']) && only(B[2].growth, ['ivy', 'moss', 'briar']) && B[2].growth.briar > 0 && only(B[2].hung, ['lanterns', 'torches', 'banners']) && B[2].hung.torches > 0 && B[2].hung.banners > 0 && none(B[2].course) && none(B[2].edge) && none(B[2].mark), B[2]);
  check('the fourth chapter brings slates, timber, the masons\' site, wisteria, niches and the first friezes; no gargoyle and no landmark yet',
    B[3].skin.slate > 0 && B[3].skin.timber > 0 && B[3].skin.mended > 0 && B[3].growth.wisteria > 0 && B[3].hung.niches > 0 && Object.keys(B[3].course).length > 0 && none(B[3].edge) && none(B[3].mark), B[3]);
  check('the fifth chapter brings the gargoyles, the arcade and the first landmarks (the gallery and the clock); above the woods everything, the oriel and the stair turret too',
    B[4].edge.gargoyles > 0 && B[4].course.arches > 0 && only(B[4].mark, ['ring', 'clock']) && B[4].mark.ring > 0 && B[5].mark.oriel > 0 && B[5].mark.turret > 0 && Object.keys(B[5].hung).length === 4 && Object.keys(B[5].course).length === 4, { five: B[4], above: B[5].mark });
  check('nothing comes in below its chapter (the height each thing is first met at, m, in 40 towers)', F.briar >= 450 && F.worn >= 450 && F.torches >= 440 && F.slate >= 1070 && F.timber >= 1070 && F.wisteria >= 1070 && F.gargoyles >= 1790 && F.ring >= 1790 && F.clock >= 1790 && F.oriel >= 3400, F);
  check('no strings of lights before the lantern wood (the first chapter and the acorn wood have none)', wall.lights[0] === 0 && wall.lights[1] === 0 && wall.lights[2] > 1, wall.lights.slice(0, 6));
  await page.close();
}

console.log(errors.length ? 'page errors: ' + errors.slice(0, 5).join(' | ') : 'no page errors');
console.log(failed || errors.length ? `FAILED (${failed})` : 'ALL OK');
await browser.close();
process.exit(failed || errors.length ? 1 : 0);
