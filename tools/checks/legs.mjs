// The endless tower's legs on the table of levels (web/src/flow.js `legs`; journey.js `door`, legRow, legOf, outAt,
// heightAt, useDetours, `legs`; level.js legAt, enterDetour, leaveDetour, legsAbout, topAbout, legGuess, startLegs,
// planFrom, makeRow `inRow`, spellDue; world.js onDoorEnd, atDoorEnd), in the browser.
// The table: a leg is a level, what lies between two of Rapunzel's balconies; none of the first two has a door, the
// third has one, the fourth to the seventh two each, and above the table one more with every second leg up to
// five; the rooms 60, 70, 90, 100, 120 m and 10 m more a leg up to 150 m; one of the witch's games at every
// balcony from her third on.
// The plan, walked on fixed seeds from the lawn through every door and over every balcony up to her ninth:
// every leg is made of exactly what its row says, in that order (the witch's game, the stretches outside, a door
// after those the row names, her balcony over the last one's floor); a door stands over a rest's floor across the
// width, 270 px over it, nothing above it, no row built beyond it, the picture kept with the floor: no way past
// it; the room behind it is as long as the row says within a tenth, one of the gentle ones in the third and
// fourth level, a dark one from the sixth on at the earliest, never the same twice running; out of it he is
// outside again at the foot of the next stretch, in the table's next row, the picture free, and no door stands
// by chance; what is inside comes on top: the climb outside (journey.js outAt) goes on from where it was after
// one of the witch's games, the woods are the table's rows without those that were a game's, in their order,
// and the trees end with her eighth balcony; the witch's games take turns (the squirrel, the son, the frog, the
// fairy, the squirrel, and above the trees the frog and the fairy in turn), each 180 m; her balconies stand about
// where level.js topAbout says, and the HUD's line says the next one's height within 10 m.
// And what the table says comes in with a stretch comes in with that stretch of the climb outside, however much
// lay between below it: nothing of `from` and nobody of a row's `debut` under its row.
// Then the world stepped by hand at the first door: "To the door!" is said once; bouncing on the floor the picture
// stays; a fall there is a ride back up, no life lost; through the door the room's name is said; out of it the
// wood's. And who has other rules: `?legs=0` (the tower of the table alone: doors by chance, her balconies by the
// table's `top`, the games by spells.js `at` on the rows marked `game`), `?rapunzel=0` (no legs without her
// balconies), a round begun inside, a tower's stage, `?at=` (a start at a height: the legs below it as they lie
// about). Pictures.
// And twelve climbs of a good bot in the simulator: each made of exactly what the table says, though a flock or a
// braid cut was being built over a rest now and then (the door or balcony then stands over the next free row).
import { launch, GAME, OUT, begin } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query, wait = 'title') => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&${query}`);
  await page.waitForFunction((mode) => window.game && window.game.gfx && window.game.mode === mode, wait, { timeout: 60000 });
  await page.waitForTimeout(400);
  return page;
};
// A round begun, the game's own clock stopped: the world is stepped by hand from here on.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(async () => {
    window.game.update = () => {};
    const [flow, journey, level, platforms, spells] = await Promise.all([import('/src/flow.js'), import('/src/journey.js'), import('/src/level.js'), import('/src/platforms.js'), import('/src/spells.js')]);
    window.M = { ...flow, ...journey, legsAbout: level.legsAbout, topAbout: level.topAbout, levelAbout: level.levelAbout, woodAbout: level.woodAbout, wavePacing: level.wavePacing, Platform: platforms.Platform, SPELLS: spells.SPELLS };
    window.pin = (y) => { const w = window.game.world; w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
  });
};
const shot = async (page, name) => { await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/legs_${name}.png` }); };
const m = (px) => Math.round(px / 100);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const told = (list) => list.filter((t) => !/^\d+ m$|magpie|Boost to|lives left|Last life/.test(t));

// --- the table ---
{
  const page = await open('at=20&weather=clear');
  await start(page);
  const t = await page.evaluate(() => {
    const { legRow, legOf, FLOW } = window.M;
    const rows = []; for (let n = 0; n < 12; n++) { const r = legRow(n); rows.push([r.out, (r.doors || []).join(''), r.room || 0, !!r.game]); }
    const of = []; for (let s = 0; s < 24; s++) { const L = legOf(s); of.push(`${L.n}.${L.j}`); }
    const A = window.M.legsAbout(7);
    // (a room's pacing at its arc's peak, eased and not: level.js wavePacing)
    const arc = (ease) => ({ n: 1, cycle: 7500, climb: 6000, intro: 1000, peakAt: 3600, calm: 0.6, hush: 500, ease, mean: 0.7 });
    const at = (ease) => { const p = window.M.wavePacing(13600, 1, { from: 10000, arc: arc(ease) }); return [+(p.enemy).toFixed(3), p.gap, p.long, p.dry]; };
    const ease = []; for (let n = 0; n < 8; n++) ease.push(legRow(n).ease || 0);
    return { rows, of: of.join(' '), about: A.tops.map((y) => Math.round(y / 100)), legs: !!window.game.world.level.legs, order: FLOW.legs.order, ease, easeEnemy: FLOW.legs.ease.enemy, plain: at(0), eased: at(1), half: at(0.5) };
  });
  check('a climb\'s first rooms are gentler in how they are built: the third level\'s wholly (like a rest: rows closer, more long ledges, nothing crumbling or short), the fourth level\'s by half, from the fifth a room is a room; as many live in them as in any (flow.js `legs.ease.enemy` 1: a room is as hard as its level)',
    same(t.ease, [0, 0, 1, 0.5, 0, 0, 0, 0]) && Math.abs(t.eased[0] - t.plain[0] * t.easeEnemy) < 0.002 && t.easeEnemy === 1 && t.eased[1] === 0.85 && t.eased[2] === 1.6 && t.eased[3] === 0 && t.plain[1] === 1 && t.plain[2] === 1 && t.plain[3] > 0
    && Math.abs(t.half[0] - t.plain[0] * (1 + t.easeEnemy) / 2) < 0.002 && t.half[1] < 1 && t.half[1] > 0.85, { ease: t.ease, plain: t.plain, eased: t.eased, half: t.half });
  check('the table: a leg is a level (1, 2, 2, 3, 3, 3, 3 stretches); no door in the first two, one in the third, two from the fourth; rooms of 60, 70, 90, 100, 120 m; a game of the witch\'s at every balcony from her third on',
    same(t.rows.slice(0, 7), [[1, '', 0, false], [2, '', 0, false], [2, '1', 6000, false], [3, '12', 7000, true], [3, '12', 9000, true], [3, '12', 10000, true], [3, '12', 12000, true]]) && t.legs, t.rows.slice(0, 7));
  check('above the table a door more with every second leg up to five, one stretch more than doors, the rooms 10 m longer a leg up to 150 m',
    same(t.rows.slice(7), [[4, '123', 13000, true], [4, '123', 14000, true], [5, '1234', 15000, true], [5, '1234', 15000, true], [6, '12345', 15000, true]]), t.rows.slice(7));
  check('a stretch outside belongs to a leg and is its how-manieth', t.of.startsWith('0.1 1.1 1.2 2.1 2.2 3.1 3.2 3.3 4.1 4.2 4.3 5.1 5.2 5.3 6.1 6.2 6.3 7.1 7.2 7.3 7.4 8.1'), t.of);
  check('her balconies stand at about 76, 256, 489, 1066, 1682, 2318, 2995 m when every room is as long as its row says', same(t.about, [76, 256, 489, 1066, 1682, 2318, 2995]), t.about);

  // --- the plan ---
  const N = +(process.env.SEEDS || 5), TOPS = 9;
  const plan = await page.evaluate(({ N, TOPS }) => {
    const w = window.game.world, L = w.level, pl = w.player, M = window.M, F = M.FLOW, out = [];
    const pin = window.pin;
    for (let seed = 1; seed <= N; seed++) {
      w.reset(seed, 'outside');
      w.started = true;
      L.nextFlockY = L.nextCutY = Infinity; L.vaults = false;
      L.fromDue = L.fromDue.filter((d) => d[0] !== 'flock' && d[0] !== 'cut');      // (nor do they come with their stretch: nobody is there to fly by, and a flock's plan would stay open over every rest)
      const ev = [], woods = [];
      let head = 2000, tops = 0, guard = 0, lastWood = null, from = 0;      // (`from`: where he came out last; under it the wood he left is read)
      const wood = (y) => { const z = L.zone(y).name; if (z !== lastWood) { woods.push(z); lastWood = z; } };
      while (tops < TOPS && guard++ < 400) {
        const tp = L.top;
        // build on until her balcony or a leg's door stands
        let n = 0;
        while (!(tp && tp.end) && !(L.doorIn && L.doorIn.end) && n++ < 80) { head += 500; pin(head - 1500); pl.maxY = Math.max(pl.maxY, head - 1500); L.generateUpTo(head); if (!L.spell) wood(Math.max(head - 1500, from)); }
        if (L.doorIn && L.doorIn.end) {
          const D = L.doorIn, E = D.end, lg = L.legAt(E.floorY - 10), o = M.outAt(E.floorY);
          const rows = w.platforms, floor = rows.filter((q) => Math.abs(q.y - E.floorY) < 40 && q.kind !== 'ribbon' && q.kind !== 'bow' && q.kind !== 'gate');
          const r = { what: 'door', leg: lg.n, j: lg.j, s: lg.s, floorY: E.floorY, phase: o - lg.s * 9000, cap: w.cam.cap, nextY: L.nextY, side: E.door.side,
            doorUp: M.Platform.layerToWorld(E.door.ly, E.door.layer, w.cam.cap) - E.floorY,
            span: floor.length ? [Math.round(Math.min(...floor.map((q) => q.left))), Math.round(Math.max(...floor.map((q) => q.right)))] : null,
            above: rows.filter((q) => q.y > E.floorY + 600).length, who: w.enemies.filter((e) => e.y > E.floorY - 60 && e.y < E.floorY + 700).map((e) => e.kind),
            doors: rows.filter((q) => q.kind === 'gate' && !q.gold && q.y > E.floorY - 2000).length, guess: L.topGuess(), woodIn: L.zone(E.floorY - 10).wood || L.zone(E.floorY - 10).name };
          pin(w.cam.cap); pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, pl.y);
          const gateY = E.door.y;
          w.switchPlace(E.door);
          const v = L.visit;
          if (!v) { r.noRoom = true; ev.push(r); break; }
          r.key = v.key; r.len = v.due - v.from; r.want = lg.row.room; r.place = w.placeName; r.capIn = w.cam.cap; r.open = L.inDetour; r.dark = !!v.dark;
          let h = gateY + 1000; n = 0;
          while (!v.end && n++ < 80) { h += 500; pin(h - 1500); L.generateUpTo(h); }
          if (!v.end) { r.noEnd = true; ev.push(r); break; }
          const X = v.end;
          r.long = X.door.y - gateY; r.guessIn = L.topGuess();
          pin(X.floorY - 110); pl.x = X.door.x; pl.y = X.door.y; pl.prevY = pl.y; pl.maxY = X.door.y;
          w.switchPlace(X.door);
          r.after = { place: w.placeName, visit: !!L.visit, cap: w.cam.cap, out: M.outAt(X.door.y), gate: L.nextGateY, wood: L.zone(X.door.y + 10).wood || L.zone(X.door.y + 10).name, open: L.inDetour, doorIn: !!L.doorIn };
          ev.push(r);
          head = X.door.y + 500; from = X.door.y + 10; wood(from);
          w.platforms = w.platforms.filter((q) => q.kind === 'ground' || q.y > X.door.y - 1500);
          w.enemies.length = 0; w.pickups = w.pickups.filter((k) => k.y > X.door.y - 1500);
          continue;
        }
        if (!tp || !tp.end) { ev.push({ what: 'nothing', head }); break; }
        const E = tp.end, o = M.outAt(E.floorY), lg = tp.extra ? null : L.legAt(E.floorY - 10);
        const r = { what: tp.extra ? 'game end' : 'top', kind: tp.extra || null, n: tp.n, i: tp.i, floorY: E.floorY, out: o, leg: lg ? lg.n : null, j: lg ? lg.j : null, outOf: lg ? lg.row.out : null, cap: w.cam.cap,
          about: tp.extra ? null : M.topAbout(tp.i), treeline: M.SCENE.treeline, from: L.spell ? L.spell.from : null, to: L.spell ? L.spell.to : null, guess: L.topGuess() };
        pin(E.floorY - F.top.shown); pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, E.door.y);
        w.passTop();
        const nx = L.top;
        r.after = { extra: nx.extra || null, out: M.outAt(E.floorY + 10), open: L.inDetour, spell: L.spell ? { kind: L.spell.kind, len: L.spell.to - L.spell.from } : null, who: pl.figure ? pl.figure.key || null : null, guess: L.topGuess(), treeline: M.SCENE.treeline };
        ev.push(r);
        if (!tp.extra) tops++;
        head = E.floorY + 500; from = E.floorY + 10;
        w.platforms = w.platforms.filter((q) => q.kind === 'ground' || q.y > E.floorY - 1500);
        w.enemies.length = 0; w.pickups = w.pickups.filter((k) => k.y > E.floorY - 1500);
      }
      out.push({ seed, ev, woods, detours: L.detours.map((d) => [Math.round(d.y0), Math.round(d.o0), Math.round(d.y1), Math.round(d.o1)]) });
    }
    return out;
  }, { N, TOPS });
  const rows = [[1], [2], [2, [1], 6000], [3, [1, 2], 7000, 1], [3, [1, 2], 9000, 1], [3, [1, 2], 10000, 1], [3, [1, 2], 12000, 1], [4, [1, 2, 3], 13000, 1], [4, [1, 2, 3], 14000, 1]];
  // what a climb is made of, by the table: 'top' at a leg's end, 'game' at its beginning, 'door' after a stretch
  const want = [];
  rows.forEach(([out, doors = [], room, game], n) => { if (game) want.push(`game ${n}`); for (let j = 1; j <= out; j++) { if (j === out) want.push(`top ${n}`); else if (doors.includes(j)) want.push(`door ${n}.${j}`); } });
  const seq = (t) => { const o = []; let leg = 0; for (const e of t.ev) { if (e.what === 'top') { o.push(`top ${e.leg}`); leg = e.leg + 1; } else if (e.what === 'game end') o.push(`game ${leg}`); else if (e.what === 'door') o.push(`door ${e.leg}.${e.j}`); else o.push(e.what); } return o; };
  // (a game is told where it ends: it stands before its leg's first stretch, so it is put there)
  const order = (list) => { const o = []; for (const x of list) o.push(x); return o.join(', '); };
  check(`on ${N} seeds every leg is made of what its row says, in that order: a game of the witch's, a door after the stretches the row names, her balcony over the last one's floor`,
    plan.every((t) => order(seq(t)) === order(want)), plan.filter((t) => order(seq(t)) !== order(want)).map((t) => ({ seed: t.seed, is: order(seq(t)) })).concat(plan.length ? [{ want: order(want) }] : []).slice(0, 2));
  const doors = plan.flatMap((t) => t.ev.filter((e) => e.what === 'door').map((e) => ({ ...e, seed: t.seed })));
  const tops = plan.flatMap((t) => t.ev.filter((e) => e.what === 'top').map((e) => ({ ...e, seed: t.seed })));
  const games = plan.flatMap((t) => t.ev.filter((e) => e.what === 'game end').map((e) => ({ ...e, seed: t.seed })));
  check(`${doors.length} doors: each over the floor a stretch's rest begins with (the rest's first row: within 5 m of its beginning), across the width, nobody on it`,
    doors.length === N * 15 && doors.every((d) => d.phase >= 7500 && d.phase < 8000 && d.span && d.span[0] <= -250 && d.span[1] >= 250 && d.who.length === 0),
    doors.filter((d) => !(d.phase >= 7500 && d.phase < 8000 && d.span && d.span[0] <= -250 && d.span[1] >= 250 && d.who.length === 0)).slice(0, 3).map((d) => ({ seed: d.seed, leg: d.leg, j: d.j, phase: d.phase, span: d.span, who: d.who })));
  check('the door stands 270 px over that floor, at one side or the other, nothing above it, no row built beyond it, no other door near, and the picture stays with the floor (110 px above its lower edge): no way past it',
    doors.every((d) => Math.abs(d.doorUp - 270) < 2 && d.above === 0 && d.nextY === Infinity && d.doors === 1 && Math.abs(d.cap - (d.floorY - 110)) < 1) && new Set(doors.map((d) => d.side)).size === 2,
    doors.filter((d) => !(Math.abs(d.doorUp - 270) < 2 && d.above === 0 && d.nextY === Infinity && d.doors === 1 && Math.abs(d.cap - (d.floorY - 110)) < 1)).slice(0, 3).map((d) => ({ seed: d.seed, leg: d.leg, up: d.doorUp, above: d.above, nextY: d.nextY, doors: d.doors, cap: d.cap - d.floorY })));
  check('the room behind it is as long as its leg\'s row says within a tenth (its last floor the first row from there on: the door out 3 to 8 m further)',
    doors.every((d) => !d.noRoom && !d.noEnd && d.len >= d.want * 0.9 - 1 && d.len <= d.want * 1.1 + 1 && d.long - d.len >= 270 && d.long - d.len <= 900 && d.place === 'inside' && d.capIn === null && d.open),
    doors.filter((d) => !(d.len >= d.want * 0.9 - 1 && d.len <= d.want * 1.1 + 1 && d.long - d.len >= 270 && d.long - d.len <= 900)).slice(0, 4).map((d) => ({ seed: d.seed, leg: d.leg, len: Math.round(d.len), want: d.want, over: Math.round(d.long - d.len) })));
  const GENTLE = ['greenhouse', 'kitchen', 'hall', 'library'];
  const gentle = await page.evaluate(() => ({ gentle: window.M.FLOW.visit.gentle, themes: window.M.FLOW.visit.themes }));
  check('in the third and fourth level a room is one of the gentle ones, a dark one comes from the sixth level on at the earliest, and no room is the same twice running',
    doors.every((d) => (d.leg > 3 || gentle.gentle.includes(d.key)) && (d.leg >= 5 || !d.dark)) && plan.every((t) => { const k = t.ev.filter((e) => e.what === 'door').map((e) => e.key); return k.every((x, i) => i === 0 || x !== k[i - 1]); }) && new Set(doors.map((d) => d.key)).size >= 8,
    { gentle: gentle.gentle, early: [...new Set(doors.filter((d) => d.leg <= 3).map((d) => d.key))], all: [...new Set(doors.map((d) => d.key))], dark: doors.filter((d) => d.dark).map((d) => d.leg) });
  check('out of the room he is outside again at the foot of the next stretch, in the table\'s next row, the picture free, and no door stands by chance',
    doors.every((d) => d.after.place === 'outside' && !d.after.visit && d.after.cap === null && d.after.out === (d.s + 1) * 9000 && d.after.gate === Infinity && !d.after.open && !d.after.doorIn && (d.after.wood !== d.woodIn || d.leg >= 7)),
    doors.filter((d) => !(d.after.place === 'outside' && d.after.out === (d.s + 1) * 9000 && d.after.gate === Infinity && (d.after.wood !== d.woodIn || d.leg >= 7))).slice(0, 3).map((d) => ({ seed: d.seed, leg: d.leg, s: d.s, ...d.after, woodIn: d.woodIn })));
  check(`${tops.length} balconies of hers: each over the last floor of its leg, within 4 % of where topAbout says (${tops.filter((t) => t.seed === 1).map((t) => m(t.floorY)).join(', ')} m on seed 1)`,
    tops.length === N * TOPS && tops.every((t) => t.j === t.outOf && t.i === t.leg && Math.abs(t.floorY - t.about) <= t.about * 0.04 + 300),
    tops.filter((t) => !(t.j === t.outOf && t.i === t.leg && Math.abs(t.floorY - t.about) <= t.about * 0.04 + 300)).slice(0, 4).map((t) => ({ seed: t.seed, i: t.i, leg: t.leg, j: t.j, floor: m(t.floorY), about: m(t.about) })));
  const kinds = plan.map((t) => t.ev.filter((e) => e.what === 'game end').map((e) => e.kind).join(' '));
  check('the witch\'s games take turns: the squirrel, the son, the frog, the fairy, the squirrel, and where the trees end the frog', kinds.every((k) => k === 'squirrel son frog fairy squirrel frog'), kinds[0]);
  check('a game is 180 m, and what is inside comes on top: after it the climb outside goes on from the floor it began on',
    games.length === N * 6 && games.every((g) => Math.abs(g.to - g.from - 18000) < 1 && Math.abs(g.floorY - g.to) < 400 && g.after.out - g.out < 20 && !g.after.open)
    && tops.every((t) => (t.leg >= 2 ? !!t.after.extra && t.after.open && !!t.after.spell && Math.abs(t.after.spell.len - 18000) < 1 : !t.after.extra)),
    games.slice(0, 5).map((g) => ({ kind: g.kind, len: g.to - g.from, floor: m(g.floorY), out: m(g.out), after: m(g.after.out) })));
  const journey = await page.evaluate(() => ({ woods: window.M.JOURNEY.woods.map((x) => [x.key, x.name, !!x.game]) }));
  const wantWoods = journey.woods.filter(([, , game]) => !game).map(([, n]) => n).filter((n, i, a) => i === 0 || n !== a[i - 1]);
  check(`the woods are the table's rows without those that were a game's (${journey.woods.filter(([, , game]) => game).map(([k]) => k).join(', ')}), in their order: ${wantWoods.length} names, then the birches and the sky`,
    plan.every((t) => same(t.woods.filter((x) => wantWoods.includes(x)), wantWoods)), { seed1: plan[0].woods });
  const t8 = tops.filter((t) => t.i === 7);
  check('the trees end with her eighth balcony: within 6 m under its floor (where that stretch\'s rest begins)', t8.length === N && t8.every((t) => t.treeline <= t.floorY && t.treeline >= t.floorY - 600),
    t8.map((t) => ({ floor: m(t.floorY), treeline: m(t.treeline) })));
  check('the HUD\'s line: at a leg\'s doors, in its rooms and after its game the next balcony\'s height is said within 10 m (a room\'s length is said by its stretch, not rolled at its door)',
    plan.every((t) => { let ok = true; const ev = t.ev; for (let i = 0; i < ev.length; i++) { const e = ev[i]; const nextTop = ev.slice(i).find((x) => x.what === 'top'); if (!nextTop) continue; if (e.what === 'door') ok = ok && Math.abs(e.guess - 270 - nextTop.floorY) < 1000 && Math.abs(e.guessIn - 270 - nextTop.floorY) < 1000; if (e.what === 'game end') ok = ok && Math.abs(e.after.guess - 270 - nextTop.floorY) < 1000; } return ok; }),
    { doors: plan.flatMap((t) => t.ev.map((e, i) => ({ e, top: t.ev.slice(i).find((x) => x.what === 'top') })).filter((x) => x.top && x.e.what === 'door').map((x) => [x.e.leg, Math.round(x.e.guess - 270 - x.top.floorY), Math.round(x.e.guessIn - 270 - x.top.floorY)])).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4),
      games: plan.flatMap((t) => t.ev.map((e, i) => ({ e, top: t.ev.slice(i).find((x) => x.what === 'top') })).filter((x) => x.top && x.e.what === 'game end').map((x) => [x.e.kind, Math.round(x.e.after.guess - 270 - x.top.floorY)])).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4) });
  await page.close();
}

// --- the world stepped by hand at the first door ---
{
  const page = await open('at=336&weather=clear');
  await start(page);
  const a = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, pin = window.pin;
    L.nextFlockY = L.nextCutY = Infinity; L.nextPowerY = 1e9; w.nextWitchY = Infinity; L.vaults = false;
    const said = []; const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); };
    window.__s = { said };
    let h = pl.y + 500, n = 0;
    while (!(L.doorIn && L.doorIn.end) && n++ < 40) { h += 500; pin(h - 1500); L.generateUpTo(h); }
    const D = L.doorIn;
    if (!D || !D.end) return { none: true };
    const E = D.end; window.__s.E = E;
    w.enemies.length = 0;
    // 8 m under the floor nothing is said yet; 6 m under it, it is
    pl.frozen = true;
    pin(E.floorY - 1300); pl.x = -60; pl.y = E.floorY - 800; pl.prevY = pl.y; pl.maxY = pl.y; pl.vx = 0; pl.vy = 0;
    w.update(1 / 120);
    const early = said.slice();
    pl.y = E.floorY - 600; pl.prevY = pl.y; pl.maxY = pl.y;
    w.update(1 / 120); w.update(1 / 120);
    const near = said.slice();
    // on the floor, bouncing for five seconds: the picture does not climb past it
    // (set down on the floor itself, a hand's breadth over its ledge on the side away from the door: a ledge lies a
    // few px over the row's height, and a start under it is a fall through the floor; and no power-up lies about,
    // the stretch's own may be on this floor: a spring's leap is not what is looked at here)
    pl.frozen = false; pl.x = E.door.side === 'L' ? 220 : -220;
    const ledge = w.platforms.filter((q) => q.rest && Math.abs(q.y - E.floorY) < 40 && Math.sign(q.x) === Math.sign(pl.x)).reduce((a, q) => Math.max(a, q.y), E.floorY);
    pl.y = ledge + 4; pl.prevY = pl.y + 4; pl.maxY = pl.y; pl.vy = -50; pl.vx = 0;
    w.pickups = w.pickups.filter((k) => k.kind !== 'power');
    const cap = w.cam.cap;
    let given = 0; const onRest = w.onRest.bind(w); w.onRest = (k, g) => { if (Math.abs(g.y - E.floorY) < 40) given++; onRest(k, g); };
    let top = -Infinity, highest = -Infinity; const guess0 = L.topGuess(); let gLo = Infinity, gHi = -Infinity;
    for (let i = 0; i < 600; i++) { w.update(1 / 120); w.enemies.length = 0; top = Math.max(top, w.cam.y); highest = Math.max(highest, pl.y); const g = L.topGuess(); gLo = Math.min(gLo, g); gHi = Math.max(gHi, g); }
    return { guess: [Math.round(guess0 / 100), Math.round(gLo / 100), Math.round(gHi / 100)], floorM: Math.round(E.floorY / 100), leg: L.legAt(E.floorY - 10).n, cap, camTop: Math.round(top), up: Math.round(highest - E.floorY), early, near, all: said.slice(), atEnd: w.atDoorEnd, alive: pl.alive, gifts: given, wood: L.zone(E.floorY - 10).wood };
  });
  await shot(page, '1_door');
  check('?at=336: the third level\'s door stands at about 347 m; "To the door!" is said once, from 7 m under its floor on', !a.none && a.leg === 2 && Math.abs(a.floorM - 347) <= 2 && told(a.early).length === 0 && told(a.near).join() === 'To the door!' && a.all.filter((t) => t === 'To the door!').length === 1, { floorM: a.floorM, leg: a.leg, early: told(a.early || []), near: told(a.near || []) });
  check('bouncing on that floor for five seconds the picture stays with it though he jumps well over the door, and the rest\'s gift lies on it', a.atEnd && Math.abs(a.camTop - a.cap) <= 1 && a.up > 270 && a.gifts === 1 && a.alive, { cap: a.cap, camTop: a.camTop, up: a.up, gifts: a.gifts });
  check('the HUD\'s line says her balcony at the same height all the while (about 489 m: the room behind the door is still to come, however high he bounces)', Math.abs(a.guess[0] - 489) <= 10 && a.guess[2] - a.guess[1] <= 1 && Math.abs(a.guess[1] - a.guess[0]) <= 1, a.guess);
  const b = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, E = window.__s.E, lives0 = w.lives;
    let rescued = 0; const onRescue = w.onRescue.bind(w); w.onRescue = (p, to) => { rescued++; onRescue(p, to); };
    pl.x = E.door.side === 'L' ? 330 : -330; pl.y = w.cam.y - 200; pl.prevY = pl.y + 5; pl.vy = -600; pl.vx = 0; pl.setState('falling');
    let n = 0; while (!rescued && pl.alive && n++ < 240) w.update(1 / 120);
    const carried = !!pl.carried;
    n = 0; while (pl.carried && n++ < 1200) w.update(1 / 120);
    pl.frozen = true;      // (set down over the floor: held there, or he might bounce into the door, which is the next step's)
    return { rescued, carried, lives: w.lives, lives0, alive: pl.alive, y: Math.round(pl.y - E.floorY), hearts: pl.hearts, entered: !!E.door.used };
  });
  check('who drops out of the picture there is carried back up in a bubble: no life lost, no heart', b.rescued === 1 && b.carried && b.lives === b.lives0 && b.alive && b.hearts === 3 && b.y >= -40 && !b.entered, b);
  const c = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, E = window.__s.E, said = window.__s.said;
    said.length = 0;
    pl.frozen = false; pl.x = E.door.x; pl.y = E.door.y; pl.prevY = E.door.y; pl.landedOn = E.door; pl.vy = 0;
    w.enterGate(E.door);
    let n = 0; while (w.passage && n++ < 600) w.update(1 / 120);
    for (let i = 0; i < 60; i++) w.update(1 / 120);
    const v = L.visit;
    return { place: w.placeName, key: v && v.key, said: said.slice(), cap: w.cam.cap, len: v && Math.round((v.due - v.from) / 100), hearts: pl.hearts, doorIn: !!L.doorIn };
  });
  await shot(page, '2_room');
  check('through the door: a room, its name said, about 60 m long, the picture free again', c.place === 'inside' && !!c.key && told(c.said).length >= 1 && /^The /.test(told(c.said)[0]) && c.cap === null && c.len >= 54 && c.len <= 66 && !c.doorIn && c.hearts === 3, c);
  const d = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, v = L.visit, said = window.__s.said, pin = window.pin;
    pl.frozen = true;
    for (let y = pl.y; y <= v.due + 5000 && !v.end; y += 500) { pin(y - 700); pl.y = y - 600; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, pl.y); L.generateUpTo(y + 2000); }
    const X = v.end;
    if (!X) return { end: null };
    w.enemies.length = 0; said.length = 0;
    pin(X.floorY - 110);
    pl.frozen = false; pl.x = X.door.x; pl.y = X.door.y; pl.prevY = X.door.y; pl.maxY = Math.max(pl.maxY, pl.y); pl.landedOn = X.door; pl.vy = 0;
    w.enterGate(X.door);
    let n = 0; while (w.passage && n++ < 600) w.update(1 / 120);
    for (let i = 0; i < 60; i++) { w.update(1 / 120); w.enemies.length = 0; }
    const D = L.detours[L.detours.length - 1];
    return { place: w.placeName, said: said.slice(), wood: L.zone(pl.y).wood, name: L.zone(pl.y).name, out: D.o1, closed: D.y1 !== Infinity, leg: L.legAt(pl.y).n, j: L.legAt(pl.y).j, goal: w.topGoalM };
  });
  await shot(page, '3_out');
  check('out by the room\'s door: outside at the foot of the level\'s second stretch, the table\'s next row, the wood\'s name said, her balcony at about 489 m',
    d.place === 'outside' && d.out === 36000 && d.closed && d.leg === 2 && d.j === 2 && a.wood === 'oaks' && d.wood === 'lights' && told(d.said).some((t) => t.toLowerCase() === d.name) && Math.abs(d.goal - 489) <= 15, { ...d, woodIn: a.wood });
  // The lanterns (flow.js `lantern`): one to a section, on its rest's floor. What a rest's floor gives, said by hand.
  const g = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, F = window.M.FLOW;
    const give = (hearts, mid, rule) => {
      const keep = F.lantern, n0 = w.pickups.length;
      if (rule !== undefined) F.lantern = rule;
      pl.hearts = hearts; L.gifts.length = 0; L.gifts.push({ x: 150, y: w.cam.top - 400, mid });
      w.giveRest();
      const got = w.pickups.slice(n0).map((k) => [k.kind, Math.round(k.x), k.vy || 0, !!k.rest]);
      w.pickups.length = n0; F.lantern = keep; pl.hearts = 3;
      return got;
    };
    return { rule: F.lantern, full: give(3, false), hurt: give(2, false), midFull: give(3, true), midHurt: give(2, true), oldFull: give(3, false, null), oldHurt: give(2, false, null) };
  });
  check('the lanterns: none on the way (`rows` 0), the section\'s one stands on its rest\'s floor whatever his hearts, and a heart on the floor\'s other side if he is missing one; a room\'s floor half way has a heart or nothing; without the rule a heart or else a lantern, as it was',
    g.rule && g.rule.rows === 0 && g.rule.rest === true && g.rule.flock === 1
    && same(g.full, [['lantern', 150, 0, true]]) && same(g.hurt, [['heart', 150, 0, true], ['lantern', -150, 0, true]]) && same(g.midFull, []) && same(g.midHurt, [['heart', 150, 0, true]])
    && same(g.oldFull, [['lantern', 150, 0, true]]) && same(g.oldHurt, [['heart', 150, 0, true]]), g);
  await page.close();
}

// --- a start at a height: the legs below it as they lie about ---
{
  const page = await open('at=1050&weather=clear');
  await start(page);
  const r = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player, lg = L.legAt(pl.y);
    return { leg: lg.n, j: lg.j, what: lg.what, top: { i: L.top.i }, detours: L.detours.length, games: L.games, last: L.gameLast, due: L.spellDue(), goal: w.topGoalM, wood: L.zone(pl.y).name };
  });
  check('?at=1050: under her fourth balcony, the fourth level\'s last stretch; four things lay between below it (a game, three rooms), and the son is next', r.leg === 3 && r.j === 3 && r.what === 'top' && r.top.i === 3 && r.detours === 4 && r.games === 1 && r.last === 'squirrel' && r.due === 'son' && Math.abs(r.goal - 1069) <= 6, r);
  await page.close();
}

// --- who has other rules ---
{
  const page = await open('legs=0&at=20&weather=clear');
  await start(page);
  const r = await page.evaluate(async () => {
    const w = window.game.world, L = w.level, { topDue } = await import('/src/level.js');
    w.reset(3, 'outside');
    L.nextFlockY = L.nextCutY = Infinity;
    for (let y = 2000; y <= 60000; y += 1000) { window.pin(y - 1500); L.generateUpTo(y); if (L.top && L.top.end) break; }
    return { legs: !!L.legs, detours: L.detours, gate: L.nextGateY !== Infinity, due: L.top && L.top.due, topDue: topDue(0), about: window.M.topAbout(2), dueTwo: topDue(2), woods: window.M.JOURNEY.woods.length, game: window.M.woodFrom('oaks3'), spell: (await import('/src/spells.js')).spellAt(2) };
  });
  check('?legs=0: the tower of the table alone: no legs, doors by chance, her balconies by the table\'s `top` (her third at 435 m, where the squirrel\'s game is cast), every row of the table', !r.legs && r.detours === null && r.gate && r.due === r.topDue && r.about === r.dueTwo && r.dueTwo === 43500 && r.game === 45000 && r.spell === 'squirrel', r);
  await page.close();
}
{
  const page = await open('rapunzel=0&at=20&weather=clear');
  await start(page);
  const r = await page.evaluate(() => { const L = window.game.world.level; return { legs: !!L.legs, detours: L.detours, gate: L.nextGateY !== Infinity, game: window.M.woodFrom('oaks3') }; });
  check('?rapunzel=0: no legs without her balconies (doors by chance, every row of the table)', !r.legs && r.detours === null && r.gate && r.game === 45000, r);
  await page.close();
}
{
  const page = await open('place=inside&at=240');
  await start(page);
  const r = await page.evaluate(() => { const L = window.game.world.level; return { legs: !!L.legs, detours: L.detours }; });
  check('a round begun inside: no legs', !r.legs && r.detours === null, r);
  await page.close();
}
{
  const page = await open('stages=1&tower=2');
  await begin(page);
  const r = await page.evaluate(() => { const L = window.game.world.level; return { legs: !!L.legs, detours: L.detours, route: !!window.game.world.route }; });
  check('a tower\'s stage: no legs', r.route && !r.legs && r.detours === null, r);
  await page.close();
}

// As the app starts (it tells the opening story at every start, story.js STORY.again): the story's own world is
// built first and sets its own reading of a height; the round's is its own all the same (journey.js useDetours, as
// its scene: levels.mjs). The story is skipped, PLAY and CLIMB, a few seconds of the round.
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/?splash=0&fx=off&music=0`);
  await page.evaluate(() => localStorage.setItem('bouncealot.web.v1', JSON.stringify({ origin: 1, story: 1, storyAt: Date.now(), ctl: 1, learned: 1 })));
  await page.goto(`${GAME}/?story=1&fx=off&music=0`);
  await page.waitForFunction(() => window.game && window.game.gfx && window.game.mode === 'intro', null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  for (let i = 0; i < 40 && (await page.evaluate(() => window.game.mode)) !== 'title'; i++) { await page.mouse.click(195, 420); await page.waitForTimeout(500); }
  const told = await page.evaluate(() => window.game.mode === 'title');
  await page.waitForTimeout(400);
  await begin(page, 40000);
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async () => {
    const w = window.game.world, L = w.level;
    const { woodFrom, outAt } = await import('/src/journey.js');
    w.update(1 / 120);      // (the round's own step: its reading is its own again, whatever else was built)
    return { legs: !!L.legs, detours: L.detours && L.detours.length, game: woodFrom('oaks3'), mist: woodFrom('mist'), out: outAt(50000), goal: w.topGoalM, boost: w.hasBoost };
  });
  check('as the app starts, the opening story told first: the round is in legs (no row of a game\'s in it, the misty wood its eighth, her first balcony at about 78 m, the boost not his yet)', told && r.legs && r.detours === 0 && r.game === -1 && r.mist === 63000 && r.out === 50000 && Math.abs(r.goal - 78) <= 4 && !r.boost, { told, ...r });
  await page.close();
}

// --- bots' climbs: a leg is made of what its row says whatever else was being built ---
// The plan walked by hand above never has a flock's or a braid cut's plan open over a rest (nobody is there to fly
// by); a climb has, and then the rest has no floor (level.js makeRow `restRow`). What the stretch owed stands over
// the next row that nothing else has a claim to (`legOwed`, `overdue`). Before that rule a door or a balcony of hers
// was missing in 8 of 40 climbs of a good bot (the seeds 8, 16 and 30 among them: her fourth balcony between 1554
// and 2141 m).
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/dev/sim.html`);
  await page.waitForFunction(() => window.__simReady, null, { timeout: 15000 });
  const r = await page.evaluate(async () => {
    const sim = await import('/dev/sim.js');
    const { legOf, legRow, heightAt, outAt, since } = await import('/src/journey.js');
    const { SPELLS, spellHarden } = await import('/src/spells.js');
    const out = [], lanterns = [], games = [];
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 16, 29, 30, 37]) {
      const ev = []; let lastDoor = null, lastTop = null, lastVisit = null; const seenL = new Set();
      const s = sim.runOne({ seed, skill: 'good', policy: 'bold', cap: 3000, lives: 3, watch: (w) => {
        const L = w.level;
        if (L.doorIn && L.doorIn !== lastDoor) { lastDoor = L.doorIn; const g = legOf(L.doorIn.s); ev.push({ k: `door ${g.n}.${g.j}`, late: Math.round(L.doorIn.floorY - heightAt(L.doorIn.s * 9000 + 7500)) }); }
        if (L.top && L.top.end && L.top !== lastTop) {
          lastTop = L.top;
          if (L.top.extra) { ev.push({ k: `game ${L.top.i}`, late: 0 }); games.push({ seed, n: L.games, kind: L.top.extra, hard: L.spellHard, speed: SPELLS.squirrel.hollow.speed[0], drift: SPELLS.fairy.catch.drift, frog: SPELLS.frog.crow }); }
          else { let first = 0; for (let k = 0; k < L.top.i; k++) first += legRow(k).out; ev.push({ k: `top ${L.top.i}`, late: Math.round(L.top.floorY - heightAt((first + legRow(L.top.i).out - 1) * 9000 + 7500)) }); }
        }
        if (L.visit && L.visit !== lastVisit) { lastVisit = L.visit; ev.push({ k: 'in', late: 0 }); }
        // (the lanterns of the plain tower, outside and in its rooms: by the section they are in, a rest's by where its floor is, a metre under it: a late door's may stand just under the next stretch)
        if (!w.spell && !w.vault) for (const k of w.pickups) if (k.kind === 'lantern' && !seenL.has(k)) { seenL.add(k); lanterns.push({ seed, rest: !!k.rest, still: !k.vy, at: L.visit ? `room ${L.visit.n}` : `stretch ${Math.floor(outAt(k.y - (k.rest ? 110 : 0)) / 9000)}`, flock: since('flock', k.y) }); }
      } });
      out.push({ seed, h: Math.round(s.height), ev, rooms: lastVisit ? lastVisit.n : 0, stretches: Math.floor(outAt(s.height * 100) / 9000) });
    }
    const want = [];
    for (let n = 0; n < 8; n++) { const row = legRow(n); if (row.game) want.push(`game ${n}`); for (let j = 1; j <= row.out; j++) { if (j === row.out) want.push(`top ${n}`); else if ((row.doors || []).includes(j)) want.push(`door ${n}.${j}`, 'in'); } }
    // (and the games' numbers at a hardness, set by hand: spells.js spellHarden)
    const KINDS = ['squirrel', 'son', 'frog', 'fairy'];
    const read = () => ({ speed: SPELLS.squirrel.hollow.speed.slice(), gap: SPELLS.squirrel.hollow.gap.slice(), easy: SPELLS.squirrel.hollow.easy, sonGap: SPELLS.son.flight.gap.slice(), sonEasy: SPELLS.son.flight.easy,
      web: SPELLS.son.flight.forms.web, frog: SPELLS.frog.crow, frogFrom: SPELLS.frog.crowFrom, drift: SPELLS.fairy.catch.drift, cloud: SPELLS.fairy.catch.cloud });
    const at = (h) => { const got = KINDS.map((k) => spellHarden(k, h)); return { got, ...read() }; };
    const H = SPELLS.harder, hand = { h0: at(0), half: at(0.5), h1: at(1), far: at(9), back: at(0) };
    SPELLS.harder = null; spellHarden('squirrel', 1); hand.h1b = (SPELLS.harder = H, at(1)); SPELLS.harder = null; hand.off = at(1); SPELLS.harder = H;
    return { out, want, lanterns, games, hand, harder: H };
  });
  const off = r.out.filter((x) => x.ev.some((e, i) => e.k !== r.want[i])).map((x) => ({ seed: x.seed, is: x.ev.map((e) => e.k).join(', ') }));
  const all = r.out.flatMap((x) => x.ev.filter((e) => /^door|^top/.test(e.k)).map((e) => ({ ...e, seed: x.seed })));
  const lates = all.map((e) => e.late).sort((a, b) => a - b);
  check(`${r.out.length} climbs of a good bot (three lives, to ${Math.max(...r.out.map((x) => x.h))} m at most): each made of exactly what the table says as far as it got, no door and no balcony of hers left out`,
    off.length === 0 && r.out.every((x) => x.ev.length >= 6), off.length ? off : { things: r.out.map((x) => x.ev.length) });
  check(`its ${all.length} doors and balconies stand over their own rest's floor, or, where something else was being built all through that rest, no more than 25 m above its beginning`,
    all.length > 60 && lates[0] >= 0 && lates[lates.length - 1] <= 2500, { median: lates[lates.length >> 1], max: lates[lates.length - 1], late: all.filter((e) => e.late > 1500).map((e) => `${e.k} (seed ${e.seed}): ${e.late}`) });
  // The lanterns in those climbs: no lantern on the way, one to a section on its rest's floor (a balcony's floor has
  // none: she fills the boost), and one more only on the floor under a flock of starlings, from where flocks are.
  const rest = r.lanterns.filter((l) => l.rest), other = r.lanterns.filter((l) => !l.rest), per = {};
  for (const l of rest) { const k = `${l.seed}:${l.at}`; per[k] = (per[k] || 0) + 1; }
  const sections = r.out.reduce((a, x) => a + x.rooms + x.stretches, 0);
  check(`the lanterns in those climbs: ${rest.length} on rests' floors in about ${sections} sections, never two to a section; ${other.length} others, all standing still on a flock's floor`,
    rest.length > 60 && rest.length <= sections && Object.values(per).every((n) => n === 1) && other.every((l) => l.still && l.flock), { rest: rest.length, sections, twice: Object.entries(per).filter(([, n]) => n > 1).slice(0, 4), others: other.slice(0, 4) });
  // The witch's games in those climbs, harder the higher they are cast (spells.js `harder`): each a step harder
  // than the one before it in the climb, the first as it is first met, and the numbers are the table's. (How many there
  // are is up to how far the twelve climbs get: two to a climb are enough to tell; 31 before his momentum, 28 with it.)
  const HD = r.harder, near = (a, b) => Math.abs(a - b) < 1e-6, G = r.games;
  check(`the witch's games in those climbs: ${G.length} cast, the first as it is first met and each a quarter harder than the one before it (the squirrel 0, the son 0.25, the frog 0.5, the fairy 0.75), its numbers set as it is cast`,
    G.length > 24 && G.every((g) => near(g.hard, Math.min(HD.most, HD.step * (g.n - 1))) && g.kind === ['squirrel', 'son', 'frog', 'fairy'][(g.n - 1) % 4]) && G.some((g) => g.n >= 4)
      && G.filter((g) => g.kind === 'squirrel').every((g) => near(g.speed, Math.round(390 + 50 * g.hard))) && G.filter((g) => g.kind === 'fairy').every((g) => near(g.drift, Math.round(130 + 50 * g.hard))) && G.filter((g) => g.kind === 'frog').every((g) => near(g.frog, 0.2 + 0.2 * g.hard)),
    { games: G.length, hardest: Math.max(...G.map((g) => g.hard)), off: G.filter((g) => !near(g.hard, Math.min(HD.most, HD.step * (g.n - 1)))).slice(0, 4) });
  const hd = r.hand, same = (a, b) => JSON.stringify({ ...a, got: 0 }) === JSON.stringify({ ...b, got: 0 });
  check('a game\'s numbers at a hardness, by hand: 0 is the game as it is, 1 the table\'s, half way between at 0.5 (whole numbers rounded), no further than `most`, back at 0 as they were, and as they were where the table is null',
    hd.h0.speed[0] === 390 && hd.h0.easy === 4 && hd.h0.frogFrom === 5 && hd.h0.drift === 130 && near(hd.h0.web, 2.5)
      && hd.h1.speed[0] === 440 && hd.h1.speed[1] === 520 && hd.h1.gap[0] === 370 && hd.h1.easy === 2 && hd.h1.sonGap[0] === 256 && hd.h1.sonEasy === 2 && near(hd.h1.web, 4) && near(hd.h1.frog, 0.4) && hd.h1.frogFrom === 3 && hd.h1.drift === 180 && near(hd.h1.cloud, 0.12)
      && hd.half.speed[0] === 415 && hd.half.easy === 3 && hd.half.frogFrom === 4 && hd.half.drift === 155
      && hd.far.got.every((h) => h === HD.most) && hd.far.speed[0] === 390 + 50 * HD.most && hd.far.easy === 1
      && same(hd.back, hd.h0) && same(hd.h1b, hd.h1) && same(hd.off, hd.h0) && hd.off.got.every((h) => h === 0),
    { h0: hd.h0, half: hd.half, h1: hd.h1, far: hd.far });
  await page.close();
}

console.log(errors.length ? `PAGE ERRORS: ${errors.join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} FAILED` : 'ALL OK');
await browser.close();
process.exit(failed || errors.length ? 1 : 0);
