// The rooms behind the endless tower's doors (web/src/flow.js `visit`; level.js VISITS, enterVisit, leaveVisit,
// pickVisit; world.js switchPlace, onVisitEnd, atVisitEnd), in the browser.
// The plan, walked on fixed seeds from the lawn to 6000 m through every door: a door from outside leads into a
// room and its name is said; which room, a shuffled bag says (ten of them, none again before all have been,
// never the same twice running; below 1080 m only the gentle three, the dark rooms from 1800 m on, as the
// journey's chapters say, journey.js `rooms`; the first door stands from 645 m); a room is its
// zone and its painter's floor at whatever height it stands, and its own creature lives in it and nowhere else;
// no door leads out on the way; it is a stretch of its own, whatever height its door stands at (its length
// rolled, 80 to 170 m; one arc up to 120 m, two beyond with a rest's floor and its gift between; its cast of
// those who live in it; nobody of the cast in its first 5 m, somebody in its first 25 m, hardly a climb of 45 m
// with nobody, as many in its first third as half its fullest, and a round's first room not empty); it ends
// with a floor across the width where its last arc does; the door out stands 270 px over that floor, nothing
// above it, the picture stays with the floor; through it he is outside again at that height, the picture free,
// the next door 100 to 160 m above. The dark rooms have their lights out from just inside for 90 m at the most and on again
// before the end; a golden door stands in about one room of three, never in the dark ones, and low enough for
// the treasury to let him out below the room's end. Then the world stepped by hand: in by a door, "To the
// door!" at the room's end, the picture that does not climb past the floor, a fall there that is a ride back up
// and one lower down that costs a life; out by the door; a treasury in a room, entered when the room's end
// already stands (it is built again above where he comes out). And who has other rules: `visit` null (the
// tower as it was: "Into the tower!", doors out on the way), `visit.arc` null (a room on the height's
// stretches, as the rooms were at first), ?flow=0, a round begun inside by a helper, a
// tower's stage. (The towers' screen's endless board, which has no start to choose any more, is endless.mjs.)
// Pictures.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query, wait = 'title') => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&rapunzel=0&doors=0&${query}`);      // (rapunzel=0: the tower without her balconies on the way, which end the plan built ahead; rapunzel.mjs has those)
  await page.waitForFunction((mode) => window.game && window.game.mode === mode, wait, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
// A round begun, the game's own clock stopped: the world is stepped by hand from here on.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(() => { window.game.update = () => {}; });
};
const shot = async (page, name) => { await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/visits_${name}.png` }); };
const m = (px) => Math.round(px / 100);
// what is said of doors and rooms (a round that runs also says the 100 m marks and names whom he meets first)
const told = (list) => list.filter((t) => !/^\d+ m$|magpie|Boost to|Boost refilled|lives left|Last life/.test(t));

// --- the plan ---
// The endless tower from the lawn to `top` px on `N` seeds, through every door (no flocks and no braid cuts:
// built ahead of a prince who is not there, their plans would never be done): outside up to the next door,
// through it, the room up to its end, through its door, and on.
const walk = (page, N, top, { vaults = false } = {}) => page.evaluate(({ N, top, vaults }) => {
  const w = window.game.world, L = w.level, pl = w.player, out = [];
  const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
  const said = []; const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); };
  for (let seed = 1; seed <= N; seed++) {
    w.reset(seed, 'outside');
    L.vaults = vaults;
    L.nextFlockY = L.nextCutY = Infinity;
    const rooms = [], outside = [];
    let head = 2000, last = 0;
    for (;;) {
      let gate = null;
      while (!gate && head < top) {
        head += 1000; cam(head - 1500); L.generateUpTo(head);
        gate = w.platforms.find((q) => q.kind === 'gate' && !q.gold && !q.used && q.y > last + 50);
      }
      if (!gate) break;
      for (const e of w.enemies) if (e.y > last && e.y < gate.y) outside.push(e.kind);
      cam(gate.y - 600); pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.maxY = Math.max(pl.maxY, gate.y);
      said.length = 0;
      w.switchPlace(gate);
      const v = L.visit;
      if (!v) { rooms.push({ none: true, place: w.placeName, said: said.slice() }); break; }
      const r = { seed, key: v.key, n: v.n, name: v.name, from: gate.y, due: v.due, place: w.placeName, said: said.slice(), sinceLast: last ? gate.y - last : null,
        darks: L.darks.map((d) => [d.from - gate.y, d.to - gate.y, v.due - d.to]), vaultAt: L.nextVaultY === Infinity ? null : L.nextVaultY - gate.y, gatePlan: L.nextGateY };
      let h = gate.y + 1000;
      while (!v.end && h < v.due + 9000) { h += 500; cam(h - 1500); L.generateUpTo(h); }
      if (!v.end) { r.noEnd = true; rooms.push(r); break; }
      const E = v.end, mid = (gate.y + v.due) / 2;
      const inRoom = w.platforms.filter((q) => q.y > gate.y + 60);
      r.floorY = E.floorY; r.doorY = E.door.y; r.side = E.door.side; r.leave = !!E.door.leave;
      r.floor = inRoom.filter((q) => Math.abs(q.y - E.floorY) < 30 && q.kind !== 'ribbon' && q.kind !== 'bow').map((q) => `${q.kind}:${q.len || ''}${q.rest ? ':rest' : ''}${q.dry ? ':dry' : ''}`).sort();
      r.gift = L.gifts.some((g) => g.y === E.floorY);
      r.doorRow = inRoom.filter((q) => Math.abs(q.y - E.door.y) < 30).map((q) => q.kind);
      r.above = inRoom.filter((q) => q.y > E.door.y + 40).length;
      r.doorsOnTheWay = inRoom.filter((q) => q.kind === 'gate' && !q.gold && q !== E.door).length;
      r.golden = inRoom.filter((q) => q.kind === 'gate' && q.gold).map((q) => q.y - gate.y);
      r.zones = [...new Set([gate.y + 400, mid, v.due - 300, E.floorY].map((y) => L.zone(y).name))];
      r.floorKey = L.floorKey; r.room = L.room;
      r.enemies = [...new Set(w.enemies.filter((e) => e.y > gate.y).map((e) => e.kind))];
      // the room as a stretch of its own: its arcs, the rest's floors on the way and their gifts, who stands where, and the casts
      r.arc = v.arc ? { n: v.arc.n, cycle: v.arc.cycle, climb: v.arc.climb } : null;
      r.rests = inRoom.filter((q) => q.rest && q.y < E.floorY - 100).map((q) => Math.round(q.y - gate.y)).sort((a, b) => a - b).filter((y, i, a) => i === 0 || y - a[i - 1] > 40);      // (a floor's two ledges are a few px apart)
      r.midGifts = L.gifts.filter((g) => g.y > gate.y && g.y < E.floorY - 100).length;
      r.who = w.enemies.filter((e) => e.y > gate.y - 50).map((e) => [e.kind, Math.round(e.y - gate.y)]);
      r.casts = [...L.casts.entries()].filter(([k]) => k.startsWith('inside:')).map(([k, c]) => ({ key: k, cast: c.cast.slice(), home: c.cast.every((kind) => L.livesAt(kind, v.arc ? gate.y + (+k.split(':')[2] || 0) * v.arc.cycle + 0.7 * v.arc.climb : gate.y + 1000) > 0) }));      // (at home where the cast is made: seven tenths up its arc, level.js stretchHome; on the journey a ghost, a guard and the hand in the hatch are in a room only from a height, journey.js `rooms.from`)
      r.nextY = L.nextY; r.cap = w.cam.cap; r.lit = !L.inDark(E.floorY) && !L.inDark(E.door.y);
      cam(E.floorY - 110); pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.maxY = E.door.y;
      said.length = 0;
      w.switchPlace(E.door);
      r.after = { place: w.placeName, visit: !!L.visit, cap: w.cam.cap, said: said.slice(), next: L.nextGateY - E.door.y, zone: L.zone(E.door.y).name, darks: L.darks.length };
      rooms.push(r);
      last = E.door.y; head = last + 1000;
      w.platforms = w.platforms.filter((q) => q.kind === 'ground' || q.y > last - 1500);
      w.enemies.length = 0; w.pickups = w.pickups.filter((k) => k.y > last - 1500);
      if (last > top) break;
    }
    out.push({ seed, rooms, outside: [...new Set(outside)] });
  }
  w.toast = toast; L.vaults = true; w.reset(1, 'outside');
  return out;
}, { N, top, vaults });

const THEMES = ['hall', 'guards', 'library', 'belfry', 'dark', 'greenhouse', 'kitchen', 'parlour', 'potions', 'observatory'];
const GENTLE = ['hall', 'kitchen', 'greenhouse'], GENTLE_TO = 108000, DARK_FROM = 180000;      // (journey.js `rooms`: which rooms the journey's chapters have behind their doors)
const ZONE = { hall: 'the hall', guards: 'the guard rooms', dark: 'the guard rooms', library: 'the library', belfry: 'the belfry', greenhouse: 'the greenhouse', kitchen: 'the kitchen', parlour: 'the parlour', potions: 'the potion room', observatory: 'the observatory' };
const NAME = { ...ZONE, dark: 'the dark rooms' };
const FLOOR = { hall: 'hall', guards: 'guards', dark: 'guards', library: 'library', belfry: 'belfry', greenhouse: 'greenhouse', kitchen: 'kitchen', parlour: 'parlour', potions: 'potions', observatory: 'observatory' };
const OWN = { snapper: 'greenhouse', gingerbread: 'kitchen', cuckoo: 'parlour', broom: 'potions', starsprite: 'observatory' };
const N = 6, TOP = 600000;
{
  const page = await open('at=20&weather=clear');
  await start(page);
  const towers = await walk(page, N, TOP);
  const rooms = towers.flatMap((t) => t.rooms);
  const whole = rooms.filter((r) => !r.none && !r.noEnd);
  check('from the lawn to 6000 m every door from outside leads into a room, and every room has its end: a score of rooms to a tower',
    rooms.length === whole.length && towers.every((t) => t.rooms.length >= 16) && whole.every((r) => r.place === 'inside'), { rooms: towers.map((t) => t.rooms.length), broken: rooms.filter((r) => r.none || r.noEnd).slice(0, 3) });
  check('the room\'s name is said on the way in, and nothing else', whole.every((r) => r.said.length === 1 && r.said[0] === NAME[r.key][0].toUpperCase() + NAME[r.key].slice(1)), [...new Set(whole.map((r) => r.said.join('|')))]);
  // the bag
  const bags = [], twice = [], lowBad = [], darkBad = [];
  for (const t of towers) {
    const keys = t.rooms.map((r) => r.key);
    for (let i = 0; i + 10 <= keys.length; i += 10) bags.push([...new Set(keys.slice(i, i + 10))].length);
    for (let i = 1; i < keys.length; i++) if (keys[i] === keys[i - 1]) twice.push({ seed: t.seed, i, key: keys[i] });
    for (const r of t.rooms) { if (r.from < GENTLE_TO && !GENTLE.includes(r.key)) lowBad.push({ seed: t.seed, m: m(r.from), key: r.key }); if (r.key === 'dark' && r.from < DARK_FROM) darkBad.push({ seed: t.seed, m: m(r.from) }); }
  }
  check('the bag: every ten rooms of a tower are the ten, each once (none again before all have been; nine where the dark rooms could not be yet, below 1800 m), and never the same twice running',
    bags.length >= N && bags.every((n) => n >= 9) && twice.length === 0 && whole.every((r) => THEMES.includes(r.key)), { tens: bags, twice, first: towers.map((t) => t.rooms.slice(0, 4).map((r) => r.key).join(' ')) });
  check('below 1080 m only the gentle three (hall, kitchen, greenhouse), and the dark rooms only from 1800 m on',
    lowBad.length === 0 && darkBad.length === 0 && whole.filter((r) => r.from < GENTLE_TO).length >= N && whole.some((r) => r.key === 'dark'), { low: whole.filter((r) => r.from < GENTLE_TO).map((r) => `${m(r.from)} m ${r.key}`).slice(0, 8), lowBad, darkBad, dark: whole.filter((r) => r.key === 'dark').map((r) => m(r.from)) });
  const counts = Object.fromEntries(THEMES.map((k) => [k, whole.filter((r) => r.key === k).length]));
  check('and each of the ten comes about as often as the others', Math.min(...Object.values(counts)) >= N && Math.max(...Object.values(counts)) <= Math.min(...Object.values(counts)) + N, counts);
  // a room is its zone and its floor at any height
  const wrong = whole.filter((r) => r.zones.length !== 1 || r.zones[0] !== ZONE[r.key] || r.floorKey !== FLOOR[r.key] || r.name !== NAME[r.key]);
  const high = whole.filter((r) => r.key === 'hall' && r.from > 100000).length, low = whole.filter((r) => OWN_ROOMS().includes(r.key) && r.from < GENTLE_TO).length;
  function OWN_ROOMS() { return Object.values(OWN); }
  check('a room is its zone and its painter\'s floor wherever it stands: the hall above 1000 m, the witch\'s rooms (her kitchen, her greenhouse) below 1080 m',
    wrong.length === 0 && high >= 1 && low >= 3, { wrong: wrong.slice(0, 4).map((r) => ({ key: r.key, zones: r.zones, floor: r.floorKey })), hallAbove1000: high, witchRoomsBelow900: low });
  const astray = [], met = {};
  for (const r of whole) for (const k of r.enemies) if (OWN[k]) { if (OWN[k] !== r.key) astray.push({ kind: k, in: r.key }); else met[k] = (met[k] || 0) + 1; }
  const outOwn = towers.flatMap((t) => t.outside.filter((k) => OWN[k]));
  check('each of the witch\'s rooms has its own creature, in that room and nowhere else (nor outside)', astray.length === 0 && outOwn.length === 0 && Object.keys(OWN).every((k) => met[k] >= 1), { met, astray: astray.slice(0, 4), outside: outOwn });
  // lengths
  const len = whole.map((r) => r.doorY - r.from), toFloor = whole.map((r) => r.floorY - r.from);
  const mean = len.reduce((a, b) => a + b, 0) / len.length;
  const sorted = len.slice().sort((a, b) => a - b), spreadOf = (t) => { const l = t.rooms.map((r) => r.doorY - r.from); return Math.max(...l) - Math.min(...l); };
  check('a room is 80 m at the least from the way in to its last floor and 180 m at the most to its door, and the lengths differ: 50 m or more between a tower\'s shortest and longest',
    Math.min(...toFloor) >= 8000 && Math.max(...len) <= 18000 && towers.every((t) => spreadOf(t) >= 5000), { least: m(Math.min(...len)), most: m(Math.max(...len)), mean: m(mean), quartiles: [0.25, 0.5, 0.75].map((q) => m(sorted[Math.floor(q * sorted.length)])), spread: towers.map((t) => m(spreadOf(t))) });
  // a stretch of its own
  const rolled = whole.map((r) => r.due - r.from), one = whole.filter((r) => r.arc && r.arc.n === 1), two = whole.filter((r) => r.arc && r.arc.n === 2);
  const badArc = whole.filter((r) => !r.arc || r.due - r.from < 8000 || r.due - r.from > 17000 || r.arc.n !== (r.due - r.from >= 12000 ? 2 : 1) || Math.abs(r.arc.n * r.arc.cycle - 1500 - (r.due - r.from)) > 1 || r.rests.length !== r.arc.n - 1 || r.midGifts !== r.arc.n - 1
    || (r.arc.n === 2 && (r.rests[0] < r.arc.climb - 20 || r.rests[0] > r.arc.climb + 700)));      // (a ledge's own height is a few px off its row's)
  check('a room is a stretch of its own, whatever height its door stands at: its length rolled (80 to 170 m to where the last floor is due), one arc up to 120 m, two beyond with a rest\'s floor and its gift between, where the first arc\'s climb ends',
    badArc.length === 0 && one.length >= N && two.length >= N && Math.min(...rolled) < 9000 && Math.max(...rolled) > 16000, { rooms: whole.length, oneArc: one.length, twoArcs: two.length, least: m(Math.min(...rolled)), most: m(Math.max(...rolled)),
      phasesOfTheDoors: [0, 1, 2, 3, 4, 5].map((i) => whole.filter((r) => Math.floor((r.from % 9000) / 1500) === i).length), bad: badArc.slice(0, 4).map((r) => ({ key: r.key, from: m(r.from), len: r.due - r.from, arc: r.arc, rests: r.rests, gifts: r.midGifts })) });
  // who is in it: the cast is of those who live there, they stand from its beginning on, and no long climb is empty
  const FREE = new Set(['gingerbread', 'broom']);
  const bite = (r) => r.who.filter((e) => !FREE.has(e[0])).map((e) => e[1]).filter((y) => y >= 0).sort((a, b) => a - b);
  const astrayCast = whole.filter((r) => !r.casts.length || r.casts.some((c) => !c.home || !/^inside:v\d+:[01]$/.test(c.key)) || r.casts.length > r.arc.n);
  const hallOdd = whole.filter((r) => r.key === 'hall' && r.who.some((e) => ['ghost', 'cat', 'grabber'].includes(e[0])));
  check('its cast is of those who live in it, one cast to an arc (in the hall never a ghost, the cat or a pike from a hatch: they led the room by the height\'s table)',
    astrayCast.length === 0 && hallOdd.length === 0 && whole.filter((r) => r.key === 'hall').length >= N, { halls: whole.filter((r) => r.key === 'hall').length, astray: astrayCast.slice(0, 3).map((r) => ({ key: r.key, from: m(r.from), casts: r.casts })), hallOdd: hallOdd.length,
      firstRooms: towers.map((t) => `${t.rooms[0].key}: ${t.rooms[0].casts.map((c) => c.cast.join('+')).join(' / ')}`) });
  const early = whole.filter((r) => r.who.some((e) => e[1] < 480 && e[1] >= 0 && !Object.keys(OWN).includes(e[0]))), firstAt = whole.map((r) => (r.who.map((e) => e[1]).filter((y) => y >= 0).sort((a, b) => a - b)[0] ?? 1e9));
  const soon = firstAt.filter((y) => y <= 2500).length / whole.length;
  const longest = whole.map((r) => { const pts = [0, ...bite(r), r.floorY - r.from]; let g = 0; for (let i = 1; i < pts.length; i++) g = Math.max(g, pts[i] - pts[i - 1]); return g; });
  const empty = longest.filter((g) => g >= 4500).length / whole.length;
  check('nobody of the cast stands in its first 5 m, somebody does in its first 25 m (in nine rooms of ten), and a climb of 45 m with nobody who bites is in fewer than one room of ten',
    early.length === 0 && soon >= 0.9 && empty < 0.1, { cast5m: early.length, early: early.slice(0, 5).map((r) => ({ key: r.key, from: m(r.from), who: r.who.filter((e) => e[1] < 480 && e[1] >= 0) })), within25m: +soon.toFixed(2), firstAtMedian: m(firstAt.slice().sort((a, b) => a - b)[firstAt.length >> 1]), emptyFor45m: +empty.toFixed(3), longestMedian: m(longest.slice().sort((a, b) => a - b)[longest.length >> 1]), longest: m(Math.max(...longest)) });
  const thirds = [0, 0, 0], span = [0, 0, 0];
  for (const r of whole) { const L = r.floorY - r.from; for (let i = 0; i < 3; i++) { span[i] += L / 3; thirds[i] += bite(r).filter((y) => y >= i * L / 3 && y < (i + 1) * L / 3).length; } }
  const per = thirds.map((n, i) => n / span[i] * 10000), firsts = towers.map((t) => t.rooms[0]).map((r) => bite(r).length / (r.floorY - r.from) * 10000);
  check('a room is inhabited from its door to its end: its first third has half as many as its fullest or more; and a round\'s first room (its door from 645 m on the journey) has 3 or more who bite to 100 m, 4.5 or more on average',
    per[0] >= 0.5 * Math.max(...per) && Math.min(...firsts) >= 3 && firsts.reduce((a, b) => a + b, 0) / firsts.length >= 4.5, { per100mByThirds: per.map((v) => +v.toFixed(1)), firstRoomsPer100m: firsts.map((v) => +v.toFixed(1)) });
  // the end
  const badFloor = whole.filter((r) => r.floor.join() !== 'branchL:long:rest,branchR:long:rest' || !r.gift || r.floorY < r.due || r.floorY > r.due + 700);
  check('it ends where its last arc does: the first row from there on a floor of two long ledges across the width, sound, the rest\'s gift noted for it',
    badFloor.length === 0, { rooms: whole.length, bad: badFloor.slice(0, 4).map((r) => ({ key: r.key, from: m(r.from), floor: r.floor, gift: r.gift, due: r.due, floorY: r.floorY })) });
  const badDoor = whole.filter((r) => r.doorY - r.floorY !== 270 || !r.leave || r.doorRow.join() !== 'gate' || r.above !== 0 || r.nextY !== Infinity || r.cap !== r.floorY - 110 || !r.lit);
  check('the door out 270 px over that floor at one side or the other, alone in its row, nothing built above it, the picture kept with the floor 110 px above its lower edge',
    badDoor.length === 0 && whole.some((r) => r.side === 'L') && whole.some((r) => r.side === 'R'), { left: whole.filter((r) => r.side === 'L').length, right: whole.filter((r) => r.side === 'R').length, bad: badDoor.slice(0, 4).map((r) => ({ key: r.key, gap: r.doorY - r.floorY, leave: r.leave, row: r.doorRow, above: r.above, nextY: r.nextY, cap: r.cap, floorY: r.floorY })) });
  check('no door leads out on the way, and none is planned', whole.every((r) => r.doorsOnTheWay === 0 && r.gatePlan === Infinity), { most: Math.max(...whole.map((r) => r.doorsOnTheWay)) });
  // outside again
  const badOut = whole.filter((r) => r.after.place !== 'outside' || r.after.visit || r.after.cap != null || r.after.next < 10000 || r.after.next > 16000 || r.after.darks !== 0);
  // (what is said on the way out: the place he comes out into, by its name on the endless tower's journey, journey.js:
  // one of its twenty-five woods up to 2250 m, the birch wood from there, and above the trees' end at 2955 m the sky)
  const WOODS = ['The edge of the forest', 'The acorn wood', 'The lantern wood', 'The deep forest', 'The falling leaves', 'The misty wood', 'The rainy wood', 'The mossy giants', 'The sunny glade', 'The twilight wood',
    'The whispering wood', 'The bramble thicket', "The witch's wood", 'The cobweb wood', 'The winter wood', 'The high wood', "The imps' wood", 'The watchful wall', 'The stormy wood', 'The old keep', 'The dark wood', 'The autumn wood', 'The old oaks'];
  const SKIES = ['Above the trees', 'The evening sky', 'The night sky'];
  const saidOut = [...new Set(whole.map((r) => (r.doorY < 259000 ? 'low ' : r.doorY > 345000 ? 'high ' : 'between ') + r.after.said.join('|')))].sort();
  const namedRight = (s) => (s.startsWith('low ') ? WOODS.includes(s.slice(4)) : s.startsWith('high ') ? SKIES.includes(s.slice(5)) : true);
  const gaps = whole.filter((r) => r.sinceLast != null).map((r) => r.sinceLast);
  check('through it he is outside again at that height, no room, the picture free, the next door planned 100 to 160 m above (and met there: none sooner than 100 m, none later than 200 m)',
    badOut.length === 0 && Math.min(...gaps) >= 10000 && Math.max(...gaps) <= 20000, { bad: badOut.slice(0, 4).map((r) => r.after), least: m(Math.min(...gaps)), most: m(Math.max(...gaps)) });
  check('and the place he comes out into is said: a wood of the journey below 2590 m, the sky above the trees\' end', saidOut.every(namedRight) && saidOut.filter((s) => s.startsWith('low ')).length >= 6 && saidOut.some((s) => s.startsWith('high ')), saidOut);
  // the dark rooms
  const darkRooms = whole.filter((r) => r.key === 'dark'), others = whole.filter((r) => r.key !== 'dark');
  // (a height far up the tower minus another: 90 m and 12 m but for the float's last digits)
  const darkOk = (r) => r.darks.length === 1 && Math.abs(r.darks[0][0] - 300) < 0.01 && r.darks[0][1] - r.darks[0][0] <= 9000.01 && r.darks[0][1] - r.darks[0][0] >= 5000 && r.darks[0][2] >= 1199.99;
  check('the dark rooms: the lights out from 3 m inside, for 90 m at the most, and on again 12 m or more before the room\'s end; no other room is dark',
    darkRooms.length >= N && darkRooms.every(darkOk) && others.every((r) => r.darks.length === 0),
    { rooms: darkRooms.length, wrong: darkRooms.filter((r) => !darkOk(r)).map((r) => r.darks), dark: darkRooms.map((r) => (r.darks.length === 1 ? `from ${r.darks[0][0] / 100} m in for ${m(r.darks[0][1] - r.darks[0][0])} m, lit ${(r.darks[0][2] / 100).toFixed(1)} m before the end` : `${r.darks.length} dark stretches`)), others: others.filter((r) => r.darks.length).length });
  // the treasury
  const withVaults = (await walk(page, N, TOP, { vaults: true })).flatMap((t) => t.rooms);
  const lit = withVaults.filter((r) => r.key !== 'dark'), planned = lit.filter((r) => r.vaultAt != null), built = lit.filter((r) => r.golden.length);
  const share = planned.length / lit.length;
  check('a golden door is planned in about one room of three (0.35), from 15 m inside, never in the dark rooms, one to a room, and so low that the treasury (41 m high as the level plans it) lets him out 6 m or more below the room\'s end',
    share > 0.22 && share < 0.48 && withVaults.filter((r) => r.key === 'dark').every((r) => r.vaultAt == null && r.golden.length === 0) && withVaults.every((r) => r.golden.length <= 1 && !r.noEnd && !r.none)
      && planned.every((r) => r.vaultAt >= 1500) && built.length >= planned.length * 0.6 && built.every((r) => r.from + r.golden[0] + 4100 + 600 < r.due + 1),
    { rooms: lit.length, planned: planned.length, share: +share.toFixed(2), built: built.length, highest: built.length ? m(Math.max(...built.map((r) => r.due - (r.from + r.golden[0])))) + ' to ' + m(Math.min(...built.map((r) => r.due - (r.from + r.golden[0])))) + ' m under the end' : null });
  await page.close();
}

// --- a room, the world stepped by hand ---
// The library behind a door at 150 m: in by the door, up to the room's end, a fall there and one lower down,
// out by the door.
{
  const page = await open('at=150&weather=clear&visit=library');
  await start(page);
  const a = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player;
    w.reset(7, 'outside');
    w.started = true;
    L.vaults = false; L.nextPowerY = 1e9; w.nextWitchY = Infinity; L.nextCutY = L.nextFlockY = Infinity;
    L.nextGateY = 15000;
    for (let y = 2000; y <= 18000; y += 1000) L.generateUpTo(y);
    const gate = w.platforms.find((q) => q.kind === 'gate' && q.y >= 15000);
    const said = []; const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); };
    window.__s = { gate, said };
    window.__pin = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
    window.__pin(gate.y - 330);
    pl.x = gate.x * 0.4; pl.y = gate.y - 120; pl.prevY = pl.y; pl.maxY = pl.y; pl.vx = 0; pl.vy = 0; pl.frozen = true;
    for (let i = 0; i < 30; i++) { window.__pin(gate.y - 330); w.update(1 / 120); }
    return { gateM: Math.round(gate.y / 100), forced: L.forceVisit, lives: w.lives };
  });
  await shot(page, '1_door_outside');
  const b = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, gate = window.__s.gate;
    pl.frozen = false; pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.landedOn = gate; pl.vy = 0;
    w.enterGate(gate);
    let n = 0; while (w.passage && n++ < 600) w.update(1 / 120);
    for (let i = 0; i < 60; i++) w.update(1 / 120);
    const v = L.visit;
    return { place: w.placeName, key: v && v.key, said: window.__s.said.slice(), floor: w.floorName, zone: L.zone(pl.y).name, hearts: pl.hearts, gateStays: w.platforms.includes(gate), len: v && Math.round((v.due - v.from) / 100) };
  });
  await shot(page, '2_inside');
  check('?visit=library: the door at 150 m leads into the library ("The library"), on the same landing, no heart lost', a.forced === 'library' && b.place === 'inside' && b.key === 'library' && told(b.said).join() === 'The library' && b.zone === 'the library' && b.hearts === 3 && b.gateStays, { ...a, ...b });
  const c = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, v = L.visit, said = window.__s.said;
    said.length = 0;
    // up to the room's end: the level builds it, the prince is put under its last floor and then on it
    pl.frozen = true;
    for (let y = pl.y; y <= v.due + 5000 && !v.end; y += 500) { window.__pin(y - 700); pl.y = y - 600; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, pl.y); L.generateUpTo(y + 2000); }
    const E = v.end;
    if (!E) return { end: null };
    window.__s.end = E;
    const cap = w.cam.cap;
    w.enemies.length = 0;
    // 8 m under the floor nothing is said yet; 6 m under it, it is
    window.__pin(E.floorY - 1300); pl.x = -60; pl.y = E.floorY - 800; pl.prevY = pl.y; pl.maxY = pl.y; pl.vx = 0; pl.vy = 0;
    w.update(1 / 120);
    const saidEarly = said.slice();
    pl.y = E.floorY - 600; pl.prevY = pl.y; pl.maxY = pl.y;
    w.update(1 / 120); w.update(1 / 120);
    const saidNear = said.slice();
    // on the floor, bouncing for five seconds: the picture does not climb past it
    w.enemies.length = 0;
    pl.frozen = false; pl.x = E.door.side === 'L' ? 220 : -220; pl.y = E.floorY + 4; pl.prevY = pl.y + 4; pl.maxY = pl.y; pl.vy = -50; pl.vx = 0;
    let top = -Infinity, highest = -Infinity;
    for (let i = 0; i < 600; i++) { w.update(1 / 120); w.enemies.length = 0; top = Math.max(top, w.cam.y); highest = Math.max(highest, pl.y); }
    return { floorM: Math.round(E.floorY / 100), cap, camTop: Math.round(top), princeUp: Math.round(highest - E.floorY), saidEarly, saidNear, saidAll: said.slice(), gifts: w.pickups.filter((k) => k.rest).map((k) => k.kind), atEnd: w.atVisitEnd, alive: pl.alive, len: Math.round((E.door.y - v.from) / 100) };
  });
  await shot(page, '3_end');
  check('at the room\'s end "To the door!" is said once, from 7 m under its last floor on', c.end !== null && told(c.saidEarly).length === 0 && told(c.saidNear).join() === 'To the door!' && c.saidAll.filter((t) => t === 'To the door!').length === 1, { early: told(c.saidEarly), near: told(c.saidNear), all: told(c.saidAll) });
  check('bouncing on that floor for five seconds, the picture stays with it (110 px above its lower edge) though he jumps well over the door, and the rest\'s gift lies on it',
    c.atEnd && c.camTop <= c.cap + 1 && c.camTop >= c.cap - 1 && c.princeUp > 270 && c.gifts.length === 1, c);
  // a fall at the room's end: a ride back up, no life lost; a fall lower down costs one
  const d = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, E = window.__s.end, lives0 = w.lives;
    let rescued = 0; const onRescue = w.onRescue.bind(w); w.onRescue = (p, to) => { rescued++; onRescue(p, to); };
    pl.x = E.door.side === 'L' ? 330 : -330; pl.y = w.cam.y - 200; pl.prevY = pl.y + 5; pl.vy = -600; pl.vx = 0; pl.setState('falling');
    let n = 0; while (!rescued && pl.alive && n++ < 240) w.update(1 / 120);
    const carried = !!pl.carried;
    n = 0; while (pl.carried && n++ < 1200) w.update(1 / 120);
    for (let i = 0; i < 240; i++) { w.update(1 / 120); w.enemies.length = 0; }
    return { rescued, carried, lives: w.lives, lives0, alive: pl.alive, y: Math.round(pl.y - E.floorY), held: !!w.held, hearts: pl.hearts };
  });
  check('who drops out of the picture there is carried back up in a bubble: no life lost, no heart', d.rescued === 1 && d.carried && d.lives === d.lives0 && d.alive && d.hearts === 3 && d.y >= -40, d);
  await shot(page, '4_end_after_fall');
  const e = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, E = window.__s.end, gate = E.door, said = window.__s.said;
    said.length = 0;
    w.enemies.length = 0;
    pl.frozen = false; pl.carried = null; pl.x = gate.x; pl.y = gate.y + 60; pl.prevY = pl.y + 4; pl.vx = 0; pl.vy = -300; pl.setState('falling');
    let n = 0; while (!w.passage && n++ < 300) { w.update(1 / 120); w.enemies.length = 0; }
    const entered = !!w.passage;
    n = 0; while (w.passage && n++ < 600) w.update(1 / 120);
    const under = w.platforms.filter((q) => q !== gate && q.y < gate.y - 30 && q.y > gate.y - 400).map((q) => q.kind);      // (read at once: a bow over the door may throw him up, and the picture with him)
    for (let i = 0; i < 40; i++) { w.update(1 / 120); w.enemies.length = 0; }
    return { entered, place: w.placeName, visit: !!L.visit, cap: w.cam.cap, said: said.slice(), y: Math.round(pl.y - gate.y), gateStays: w.platforms.includes(gate), used: !!gate.used, under, next: Math.round((L.nextGateY - gate.y) / 100), above: w.platforms.filter((q) => q.y > gate.y + 100).length, hearts: pl.hearts, zone: L.zone(pl.y).name };
  });
  await shot(page, '5_outside_again');
  check('landing on the door\'s step takes him through: outside again at that height (the wood he comes out into is said), the picture free, the room\'s floor under him as two branches, the forest\'s rows above, the next door 100 to 160 m on',
    e.entered && e.place === 'outside' && !e.visit && e.cap == null && e.said.some((t) => /^The (acorn wood|lantern wood|deep forest)$/.test(t)) && e.gateStays && e.under.join() === 'branchL,branchR' && e.above >= 3 && e.next >= 100 && e.next <= 160 && e.hearts === 3, e);
  await page.close();
}
// a fall lower down in a room costs a life, as everywhere (the good fairy brings him back)
{
  const page = await open('at=150&weather=clear&visit=kitchen');
  await start(page);
  const f = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player;
    w.reset(3, 'outside');
    w.started = true;
    L.vaults = false; L.nextPowerY = 1e9; w.nextWitchY = Infinity; L.nextCutY = L.nextFlockY = Infinity; L.nextGateY = 15000;
    for (let y = 2000; y <= 18000; y += 1000) L.generateUpTo(y);
    const gate = w.platforms.find((q) => q.kind === 'gate' && q.y >= 15000);
    w.cam.y = gate.y - 330; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y;
    pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.maxY = gate.y; pl.landedOn = gate; pl.vy = 0;
    w.enterGate(gate);
    let n = 0; while (w.passage && n++ < 600) w.update(1 / 120);
    for (let i = 0; i < 30; i++) { w.update(1 / 120); w.enemies.length = 0; }
    const lives0 = w.lives, key = L.visit && L.visit.key, zone = L.zone(pl.y).name, room = L.room;
    pl.x = 0; pl.y = w.cam.y - 200; pl.prevY = pl.y + 5; pl.vy = -600; pl.vx = 0; pl.setState('falling');
    n = 0; while (w.lives === lives0 && n++ < 600) w.update(1 / 120);
    return { key, zone, room, atEnd: w.atVisitEnd, lives0, lives: w.lives, held: !!w.held, visit: !!L.visit };
  });
  check('a fall lower down in a room costs a life as everywhere (the good fairy has him, the room goes on); the kitchen at 150 m is the kitchen', f.key === 'kitchen' && f.zone === 'the kitchen' && f.room === 'kitchen' && !f.atEnd && f.lives === f.lives0 - 1 && f.visit, f);
  await shot(page, '6_kitchen_at_150');
  await page.close();
}

// --- a treasury in a room ---
// A golden door forced into the room's rows near its end, so that the end already stands when he goes in: what
// stood of the end goes with the room's rows, the picture is free in the treasury, and out of it the room goes
// on from there, with no second golden door and its end built again above (the rest's floor with its gift).
{
  const page = await open('at=150&weather=clear&visit=greenhouse');
  await start(page);
  const t = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player;
    w.reset(5, 'outside');
    w.started = true;
    L.nextPowerY = 1e9; w.nextWitchY = Infinity; L.nextCutY = L.nextFlockY = Infinity; L.nextGateY = 15000;
    L.vaults = false;
    for (let y = 2000; y <= 18000; y += 1000) L.generateUpTo(y);
    const gate = w.platforms.find((q) => q.kind === 'gate' && q.y >= 15000);
    const pin = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
    pin(gate.y - 330);
    pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.maxY = gate.y; pl.landedOn = gate; pl.vy = 0;
    L.vaults = true;
    w.switchPlace(gate);
    const v = L.visit, due = v.due;
    // the golden door as high as it may stand: the treasury lets him out 6 m under the room's end
    L.nextVaultY = due - 600 - 4100 - 1200;
    pl.frozen = true;
    let gold = null;
    for (let y = gate.y + 500; y <= due + 5000 && !v.end; y += 500) { pin(y - 700); L.generateUpTo(y + 2000); }
    gold = w.platforms.find((q) => q.kind === 'gate' && q.gold === 'in');
    if (!gold || !v.end) return { gold: !!gold, end: !!v.end, due, next: L.nextVaultY };
    const end0 = { floorY: v.end.floorY, cap: w.cam.cap };
    pin(gold.y - 500);
    pl.frozen = false; pl.x = gold.x; pl.y = gold.y; pl.prevY = gold.y; pl.maxY = gold.y; pl.landedOn = gold; pl.vy = 0;
    w.switchPlace(gold);
    const inVault = { vault: !!w.vault, place: w.placeName, visit: !!L.visit, end: !!L.visit.end, cap: w.cam.cap };
    const out = w.platforms.find((q) => q.kind === 'gate' && q.gold === 'out');
    if (!out) return { inVault, out: false };
    pl.x = out.x; pl.y = out.y; pl.prevY = out.y; pl.maxY = Math.max(pl.maxY, out.y); pl.landedOn = out;
    pin(out.y - 500);
    w.switchPlace(out);
    const back = { place: w.placeName, visit: L.visit && L.visit.key, zone: L.zone(pl.y).name, noVaultNext: L.nextVaultY === Infinity, underEnd: Math.round((due - out.y) / 100) };
    for (let y = out.y + 500; y <= due + 5000 && !v.end; y += 500) { pin(y - 700); L.generateUpTo(y + 2000); }
    const E = v.end;
    const floor = E ? w.platforms.filter((q) => Math.abs(q.y - E.floorY) < 30 && q.kind !== 'ribbon').map((q) => `${q.kind}:${q.len}${q.rest ? ':rest' : ''}`).sort() : null;
    return { gold: true, goldUnderEnd: Math.round((due - gold.y) / 100), end0, inVault, back, end: E && { floorY: E.floorY, door: E.door.y - E.floorY, leave: !!E.door.leave, cap: w.cam.cap, floor, gift: L.gifts.some((g) => g.y === E.floorY), golden: w.platforms.filter((q) => q.kind === 'gate' && q.gold === 'in' && q.y > out.y).length }, due };
  });
  check('a golden door in a room, as high as it may stand (some 55 m under its end): through it he is in the treasury, what stood of the room\'s end is gone and the picture is free',
    t.gold && t.end0 && t.end0.cap === t.end0.floorY - 110 && t.inVault.vault && t.inVault.visit && !t.inVault.end && t.inVault.cap == null, { goldUnderEnd: t.goldUnderEnd, end0: t.end0, inVault: t.inVault, t: t.end ? undefined : t });
  check('out of the treasury he is in the same room again, under its end; no second golden door, and the end is built again: the rest\'s floor with its gift, the door over it, the picture kept',
    !!t.back && t.back.place === 'inside' && t.back.visit === 'greenhouse' && t.back.zone === 'the greenhouse' && t.back.noVaultNext && t.back.underEnd >= 6
      && !!t.end && t.end.floorY >= t.due && t.end.floorY < t.due + 700 && t.end.door === 270 && t.end.leave && t.end.cap === t.end.floorY - 110 && t.end.floor.join() === 'branchL:long:rest,branchR:long:rest' && t.end.gift && t.end.golden === 0, { back: t.back, end: t.end });
  await page.close();
}

// --- the dark rooms, and a room above the trees ---
{
  const page = await open('at=3600&weather=clear&visit=dark');      // (above the trees: they end at 3405 m on the endless tower's journey)
  await start(page);
  const k = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player;
    w.reset(2, 'outside');
    w.started = true;
    L.vaults = false; L.nextPowerY = 1e9; w.nextWitchY = Infinity; L.nextCutY = L.nextFlockY = Infinity; L.nextGateY = 360000;
    w.cam.y = 309000; w.cam.target = 309000; w.cam.maxY = 309000;
    for (let y = 4000; y <= 363000; y += 1000) L.generateUpTo(y);
    const gate = w.platforms.find((q) => q.kind === 'gate' && q.y >= 360000);
    const row = w.platforms.filter((q) => q !== gate && Math.abs(q.y - gate.y) < 40 && q.kind !== 'ribbon' && q.kind !== 'bow').map((q) => q.kind);
    const pin = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
    pin(gate.y - 330);
    pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.maxY = gate.y; pl.landedOn = gate; pl.vy = 0;
    const said = []; const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); };
    w.enterGate(gate);
    let n = 0; while (w.passage && n++ < 600) w.update(1 / 120);
    const v = L.visit, d = L.darks[0], from = v.from;
    // 20 m up the room, in its dark
    pl.frozen = true;
    const at = gate.y + 2000;
    for (let y = gate.y + 500; y <= at + 1500; y += 500) L.generateUpTo(y + 1500);
    pl.x = 0; pl.y = at; pl.prevY = at; pl.maxY = at;
    for (let i = 0; i < 240; i++) { pin(at - 500); w.update(1 / 120); w.enemies.length = 0; }
    window.__s = { gate, v, pin, said };
    return { row, key: v && v.key, said: said.slice(), dark: d && [Math.round((d.from - from) / 100), Math.round((d.to - from) / 100)], inDark: L.inDark(at), gloom: +w.darkness.toFixed(2), zone: L.zone(at).name, room: L.room, floor: L.floorKey };
  });
  await shot(page, '7_dark_rooms');
  check('?visit=dark at 3600 m: a cloud opposite the door\'s landing; behind it the dark rooms ("The dark rooms"), the guard rooms with the lights out from 3 m inside ("The lights are out!"), and it is dark there',
    k.row.join() === 'cloud' && k.key === 'dark' && told(k.said)[0] === 'The dark rooms' && told(k.said)[1] === 'The lights are out!' && k.dark && k.dark[0] === 3 && k.inDark && k.gloom > 0.5 && k.zone === 'the guard rooms' && k.floor === 'guards', k);
  const o = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, { v, pin, said } = window.__s;
    for (let y = pl.y; y <= v.due + 5000 && !v.end; y += 500) { pin(y - 700); L.generateUpTo(y + 2000); }
    const E = v.end;
    if (!E) return { end: null };
    w.enemies.length = 0;
    pl.x = -60; pl.y = E.floorY; pl.prevY = pl.y; pl.maxY = pl.y;
    for (let i = 0; i < 360; i++) { pin(w.cam.cap); w.update(1 / 120); w.enemies.length = 0; }
    const gloom = +w.darkness.toFixed(2), lit = !L.inDark(E.floorY) && !L.inDark(E.door.y);
    said.length = 0;
    pl.frozen = false; pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.landedOn = E.door; pl.vy = 0;
    w.enterGate(E.door);
    let n = 0; while (w.passage && n++ < 600) w.update(1 / 120);
    for (let i = 0; i < 40; i++) { w.update(1 / 120); w.enemies.length = 0; }
    const under = w.platforms.filter((q) => q !== E.door && q.y < E.door.y - 30 && q.y > E.door.y - 400).map((q) => q.kind);
    return { gloom, lit, len: Math.round((E.door.y - v.from) / 100), place: w.placeName, said: said.slice(), under, above: [...new Set(w.platforms.filter((q) => q.y > E.door.y + 100).map((q) => q.kind))].join(), darks: L.darks.length };
  });
  await shot(page, '8_out_into_the_sky');
  check('the room\'s end is lit; out by its door above the trees the sky is named ("Above the trees", or higher "The evening sky"), the room\'s floor under him as clouds and the sky\'s rows above',
    o.end !== null && o.lit && o.gloom < 0.2 && o.place === 'outside' && o.said.some((t) => t === 'Above the trees' || t === 'The evening sky') && o.under.length >= 2 && o.under.every((q) => q === 'cloud') && !/branch|gallery|chandelier/.test(o.above) && o.darks === 0, o);
  await page.close();
}

// --- who has other rules ---
{
  const page = await open('at=150&weather=clear');
  await start(page);
  const old = await page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    const w = window.game.world, L = w.level, pl = w.player, was = FLOW.visit;
    FLOW.visit = null;
    w.reset(7, 'outside');
    w.started = true;
    L.vaults = false; L.nextCutY = L.nextFlockY = Infinity; L.nextGateY = 15000;
    for (let y = 2000; y <= 18000; y += 1000) L.generateUpTo(y);
    const gate = w.platforms.find((q) => q.kind === 'gate' && q.y >= 15000);
    w.cam.y = gate.y - 330; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y;
    pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.maxY = gate.y;
    const said = []; const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); };
    w.switchPlace(gate);
    const next = L.nextGateY - gate.y;
    let leave = 0, gates = 0;
    for (let y = gate.y + 1000; y <= gate.y + 60000; y += 1000) { w.cam.y = y - 1500; L.generateUpTo(y); }
    for (const q of w.platforms) if (q.kind === 'gate' && !q.gold && q !== gate) { gates++; if (q.leave) leave++; }
    const out = { place: w.placeName, visit: L.visit, said, next: Math.round(next / 100), gates, leave, cap: w.cam.cap, zones: [16000, 30000, 45000, 70000].map((y) => L.zone(y).name) };
    w.toast = toast; FLOW.visit = was; w.reset(1, 'outside');
    return out;
  });
  check('`visit` null is the tower as it was: "Into the tower!", the inside by its height and without end, doors out on the way',
    old.place === 'inside' && old.visit === null && old.said.join() === 'Into the tower!' && old.next >= 100 && old.next <= 160 && old.gates >= 3 && old.leave === 0 && old.cap == null && old.zones.join() === 'the guard rooms,the library,the belfry,the kitchen', old);
  // `visit.arc` null (and `base` null): a room on the height's stretches, as the rooms were at first
  await page.evaluate(async () => { const { FLOW } = await import('/src/flow.js'); window.__arc = [FLOW.visit.arc, FLOW.visit.base]; FLOW.visit.arc = null; FLOW.visit.base = null; });
  const grid = (await walk(page, 2, 150000)).flatMap((t) => t.rooms);
  await page.evaluate(async () => { const { FLOW } = await import('/src/flow.js'); [FLOW.visit.arc, FLOW.visit.base] = window.__arc; });
  check('`visit.arc` null is a room on the height\'s stretches, as the rooms were at first: no arcs of its own, its end the first rest\'s floor of the height 80 m or more above the way in, its casts the height\'s',
    grid.length >= 8 && grid.every((r) => !r.none && !r.noEnd && r.arc === null && r.floorY % 9000 >= 7500 && r.due % 9000 === 7500 && r.due - r.from >= 8000 && r.due - r.from < 17000 && r.casts.every((c) => /^inside:\d+$/.test(c.key))),
    { rooms: grid.length, lengths: grid.slice(0, 8).map((r) => m(r.due - r.from)), casts: grid[0] && grid[0].casts.map((c) => c.key + '=' + c.cast.join('+')) });
  await page.close();
}
{
  const page = await open('at=150&weather=clear&flow=0');
  await start(page);
  const off = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player;
    w.reset(7, 'outside');
    w.started = true;
    L.vaults = false; L.nextCutY = L.nextFlockY = Infinity; L.nextGateY = 15000;
    for (let y = 2000; y <= 18000; y += 1000) L.generateUpTo(y);
    const gate = w.platforms.find((q) => q.kind === 'gate' && q.y >= 15000);
    w.cam.y = gate.y - 330; pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.maxY = gate.y;
    const said = []; const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); };
    w.switchPlace(gate);
    return { flow: w.flow, place: w.placeName, visit: L.visit, said, next: Math.round((L.nextGateY - gate.y) / 100) };
  });
  check('?flow=0 too: through a door he is in the tower, in no room, the next door planned', !off.flow && off.place === 'inside' && off.visit === null && off.said.join() === 'Into the tower!' && off.next >= 100 && off.next <= 160, off);
  await page.close();
}
{
  // a round begun inside by a helper: the inside as it was (by its height, doors on the way) until he goes out
  // by one; from then on a door leads into a room
  const page = await open('place=inside&at=150');
  await start(page);
  const helper = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player;
    w.reset(4, 'inside');
    w.started = true;
    L.vaults = false; L.nextCutY = L.nextFlockY = Infinity; L.nextGateY = 15000;
    const pin = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
    for (let y = 2000; y <= 18000; y += 1000) { pin(y - 1500); L.generateUpTo(y); }
    const gate = w.platforms.find((q) => q.kind === 'gate' && !q.gold && q.y >= 15000);
    const before = { place: w.placeName, visit: L.visit, zones: [5000, 16000, 30000].map((y) => L.zone(y).name), leave: !!gate.leave };
    pin(gate.y - 330); pl.x = gate.x; pl.y = gate.y; pl.prevY = gate.y; pl.maxY = gate.y;
    w.switchPlace(gate);
    const outside = { place: w.placeName, visit: L.visit };
    let head = gate.y, next = null;
    while (!next && head < gate.y + 30000) { head += 1000; pin(head - 1500); L.generateUpTo(head); next = w.platforms.find((q) => q.kind === 'gate' && !q.gold && !q.used && q.y > gate.y + 50); }
    if (!next) return { before, outside, next: null };
    pin(next.y - 330); pl.x = next.x; pl.y = next.y; pl.prevY = next.y; pl.maxY = next.y;
    w.switchPlace(next);
    return { before, outside, next: Math.round((next.y - gate.y) / 100), then: { place: w.placeName, room: L.visit && L.visit.key } };
  });
  check('a round begun inside by a helper is the inside as it was (by its height, a door out on the way) until he has gone out by one; the next door outside leads into a room',
    helper.before.place === 'inside' && helper.before.visit === null && helper.before.zones.join() === 'the hall,the guard rooms,the library' && !helper.before.leave && helper.outside.place === 'outside' && helper.outside.visit === null && !!helper.then && helper.then.place === 'inside' && !!helper.then.room, helper);
  await page.close();
}
{
  const page = await open('tower=3');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const tower = await page.evaluate(() => { const w = window.game.world, L = w.level; return { route: !!w.route, flow: w.flow, visit: L.visit, atEnd: w.atVisitEnd }; });
  check('a tower\'s stage knows no room behind a door', tower.route && !tower.flow && tower.visit === null && !tower.atEnd, tower);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
