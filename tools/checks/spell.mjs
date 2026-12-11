// The witch's spell, the son to the rescue: a flight through the forest (web/src/spells.js SPELLS, spellAt,
// Chase; level.js spellDue, treesUp, spellEnd, planSpell, planFlight, makeSpellRow, passTop, topGuess;
// platforms.js boughL, boughR, BOUGH_LEN; enemies.js GreatWeb; world.js beginSpell, meetBough, meetWeb,
// fairyAir, spellRoof, endSpell, giveTop, climber; player.js updateRocket, prick, turnBack; finale.js `spell`,
// `rescue`, SON, SON_LINES; hud.js; main.js keepTops; web/dev/sim.js), in the browser.
// The rule: a climb rolls its spells (SPELLS.roll; level.js spellRoll): none at her first balcony; from her
// second one is cast with a chance of 0.7, and for certain at the balcony after one that had none. Which: where
// trees stand all the way up it (her first five balconies, the forest reaches up to her sixth), the next out
// of a shuffled bag of three, the squirrel (squirrel.mjs), the frog (frog.mjs) and the son, none again before
// all three have been and never the same twice running; in the sky the fairy's (catch.mjs), which the first
// balcony up there casts for certain. A table in place of the roll (SPELLS.at: a visit's, the simulator's, and
// these checks' for what is stepped by hand) says at which balcony which is cast, and beyond it one at every
// third, the frog's; none with SPELLS.on false, one at every balcony with `force`. And the son's only where
// trees stand all the way up his flight (`forest`): forced, he comes at her first five balconies and not at
// her sixth. The frog has a check of its own (frog.mjs); this one is the son's and the frame's.
// The plan, built ahead on fixed seeds from the lawn to 3200 m, without the spells, as the game has them and
// with the son's forced: her six balconies on the way stand where they stood, and after each one a spell is
// cast at comes a balcony of the spell's own, where a stretch's rest begins (130 to 220 m on). Between the two
// the flight: a row every 600 px or so; every sixth a floor across the width counted down from the last, two
// long branches; the first row and the row after a floor with nothing in them; in every other something of the
// forest's in his way: boughs out of the two trunks (or out of one) with a gap between them, as wide as the
// table says and narrower toward the end, the first four without thorns and more and more of them with a
// bramble after; or a great web between the trees with a way past on either side, never two running and none
// at the beginning. The way through winds, no further to a side than he can steer on the way up. A bough is
// its tree's own (the wood's style). Nothing else to stand on, no door, no power-up, nobody but crows (none by
// a web); suns along the way through.
// Then the world stepped by hand: the scene in which it is cast (her trick is the bubble, her word the
// spell's, the bubble goes up out of the picture with the tower's top, the prince calls, his son comes up on
// his rocket), and the round after it: Lord Springalot climbs, the HUD has his head and his rocket, the bubble
// with the prince waits over the floor and floats on as he sets out; a card says what the rocket is for until
// he has burned it; the rocket's tank does not run down and it pushes him no faster than the flight's pace;
// the flame out, he sinks and does not drop. What is in his way: from under a bough he is turned back, at no
// cost; a bramble under it costs a heart, and none right after one; its tip forgives and pushes him aside,
// thorns or none; on top of it he lands and hops low. A great web holds him, the rocket burning; three taps
// tear it and toss him up, and torn it holds nobody; who waits is bitten; the star goes through. From floor to
// floor the bubble keeps ahead, a station at a time; a floor has a heart when he is missing one; a fall costs
// a life and the good fairy's bubble waits in the air, under the way on. The scene at the flight's end (he
// lands on the balcony, his rocket takes him up to the bubble, it bursts, father and son on the balcony; her
// hearts and suns, no life; the son says goodbye and is off; the witch's trick is not the bubble) and the
// round after it: the prince climbs again, nothing of the spell is left, her next balcony is the one that was
// due. A tap skips both scenes. And who has none: ?spell=0, Lord Springalot himself, ?flow=0, a tower's
// stage, a balcony above the trees; ?spell=son casts it at the first balcony. The simulator: the bots fly it
// as the son, and the report says so. Pictures.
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
// A round begun, the game's own clock stopped: the world is stepped by hand from here on (window.step).
const TABLE = [null, 'squirrel', 'son', 'frog', null, 'fairy'];
const start = async (page, table = null) => {
  await begin(page);
  await page.evaluate(async (table) => {
    const g = window.game;
    g.heldUpdate = g.update; g.update = () => {};
    { const L = g.world.level; if (L.cutPlan) L.cutDone(); if (L.flockPlan) L.flockDone(); L.flockNext = false; L.nextCutY = L.nextFlockY = Infinity; }
    window.step = (n = 1) => { for (let i = 0; i < n; i++) g.heldUpdate.call(g, 1 / 60); };
    const [flow, finale, spells, player, enemies, platforms, altitude, fairy] = await Promise.all([import('/src/flow.js'), import('/src/finale.js'), import('/src/spells.js'), import('/src/player.js'), import('/src/enemies.js'), import('/src/platforms.js'), import('/src/altitude.js'), import('/src/fairy.js')]);
    window.M = { FLOW: flow.FLOW, AGAIN: finale.AGAIN, SON: finale.SON, SON_LINES: finale.SON_LINES, SPELLS: spells.SPELLS, spellAt: spells.spellAt, spellRolled: spells.spellRolled, FIGURES: player.FIGURES,
      GreatWeb: enemies.GreatWeb, GREAT_WEB: enemies.GREAT_WEB, BOUGH_LEN: platforms.BOUGH_LEN, KIND: platforms.KIND, styleAt: altitude.treeStyleIndexAt, cloudAmount: altitude.cloudAmount, FAIRY: fairy.FAIRY };
    window.toasts = []; { const w = g.world, say = w.toast; w.toast = function (text, ...more) { window.toasts.push(text); return say.call(this, text, ...more); }; }      // (what the round says, written down)
    window.texts = () => { g.draw(); const out = []; for (const L of g.gfx.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) out.push(t.text); return out; };
    window.put = (x, y, vy = -200) => { const pl = g.world.player; pl.landedOn = null; pl.heldBy = null; pl.shoved = 0; pl.setState(vy > 0 ? 'jumping' : 'falling'); pl.x = x; pl.y = y; pl.prevY = y - vy / 60; pl.vy = vy; pl.vx = 0; };
    // ... and the picture with him, his feet `under` above its lower edge
    window.at = (x, y, vy = 0, under = 420) => { const c = g.world.cam; window.put(x, y, vy); c.y = y - under; c.target = c.y; c.maxY = Math.max(c.maxY, c.y); };
    // a frame of the round with the keys held: steering toward x (null: no steering), the boost held or not
    window.frame = (x, burn) => {
      const pl = g.world.player, K = g.input.keys;
      K.delete('ArrowLeft'); K.delete('ArrowRight');
      if (x != null && Math.abs(x - pl.x) > 10) K.add(x > pl.x ? 'ArrowRight' : 'ArrowLeft');
      if (burn) K.add('Space'); else K.delete('Space');
      g.input.poll(1 / 60);      // (the keys are read by the page's own loop, which does not run between these steps)
      window.step(1);
    };
    window.keysUp = () => { const K = g.input.keys; K.delete('ArrowLeft'); K.delete('ArrowRight'); K.delete('Space'); g.input.poll(1 / 60); };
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
    // he comes down on her balcony: the scene
    window.toBalcony = () => {
      const w = g.world, b = w.level.top.end.door;
      window.put(b.x + 40, b.y + 60, -300);
      let n = 0; while (!g.scene && n++ < 300) window.step(1);      // (five seconds: put there from below he may come down past it and land on it out of the floor's bounce, as in catch.mjs)
      return !!g.scene;
    };
    // he comes down on the floor under her balcony, at its left, clear of the balcony (a bounce under that one
    // would take him up onto it), and bounces there
    window.toFloor = (frames = 50) => {
      const w = g.world, at = (p) => Math.max(p.left + 50, Math.min(p.right - 50, -240));
      const f = w.platforms.filter((p) => p.under && Math.abs(p.y - w.level.top.end.floorY) < 80).sort((p, q) => at(p) - at(q))[0];
      window.put(at(f), f.y + 30);
      w.enemies.length = 0; window.step(frames);
    };
    // the flight's rows (level.js planFlight), and row k built: what stands in it
    window.rows = () => g.world.level.spell.rows;
    window.built = (k) => { const w = g.world, row = window.rows()[k]; w.level.generateUpTo(row.y + 1600); return { row, boughs: w.platforms.filter((q) => q.def.bough && Math.abs(q.y - row.y) < 2), web: w.enemies.find((e) => e.great && Math.abs(e.y - row.y) < 2) || null, floor: w.platforms.filter((q) => q.landable && !q.def.bough && Math.abs(q.y - row.y) < 16) }; };
    // he comes down on the floor that is row `k` of the flight, `dx` beside its middle
    window.onFloor = (k, dx = 0) => {
      const w = g.world, B = window.built(k), p = B.floor.sort((a, c) => Math.abs(a.x - dx) - Math.abs(c.x - dx))[0];
      window.at(Math.max(p.left + 30, Math.min(p.right - 30, dx)), p.y + 40, -200, 300);
      w.enemies.length = 0; window.keysUp();
      let n = 0; while (!w.player.landedOn && n++ < 40) window.step(1);
      return !!w.player.landedOn && Math.abs(w.player.landedOn.y - B.row.y) < 30;
    };
    // up the rest of the flight, from floor to floor, to the floor under her balcony
    window.toEnd = () => {
      const w = g.world, rows = window.rows();
      for (let k = 0; k < rows.length - 1; k++) { if (!rows[k].floor || rows[k].y < w.player.y + 60) continue; window.onFloor(k); window.step(50); }
      w.level.generateUpTo(rows[rows.length - 1].y + 1600);
      window.toFloor(280);      // (the bubble is on its way to her roof for that long)
    };
    // the scene to its end
    window.sceneOut = (most = 1500) => { let n = 0; while (g.scene && n++ < most) window.step(1); return !g.scene; };
    if (table) spells.SPELLS.at = table;      // (a table in place of the roll: the part stepped by hand wants its spell at a balcony it knows)
  }, table);
};
const shot = async (page, name) => { await page.evaluate(() => window.game.draw()); await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/spell_${name}.png` }); };
const m = (px) => Math.round(px / 100);
const CYCLE = 9000, REST = 7500;

// --- the rule ---
const first = await open('at=20&weather=clear');
await start(first);
{
  const r = await first.evaluate((table) => {
    const { SPELLS, spellAt, spellRolled } = window.M, at = () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(spellAt);
    const own = { at: SPELLS.at, as: at(), rolled: spellRolled(), roll: SPELLS.roll };
    SPELLS.at = table; const rolledT = spellRolled();
    const as = at(); SPELLS.on = false; const off = at(), rolledOff = spellRolled(); SPELLS.on = true; SPELLS.force = 'son'; const forced = at(), rolledF = spellRolled(); SPELLS.force = null;
    SPELLS.at = null;
    const S = SPELLS.son;
    return { own, rolledT, rolledOff, rolledF, as, off, forced, table, every: SPELLS.every, order: SPELLS.order, son: { who: S.who, trick: S.trick, forest: S.forest, min: S.min, row: S.row, floors: S.floors, life: S.life, flight: S.flight }, jump: { lord: window.M.FIGURES.lord.jump, prince: window.M.FIGURES.prince.jump } };
  }, TABLE);
  check('a climb rolls its spells: no table; none before her second balcony, then with a chance of 0.7; in the forest a bag of the squirrel, the frog and the son, in the sky the fairy',
    r.own.at === null && r.own.rolled === true && r.own.as.every((k) => k === null) && r.own.roll.from === 1 && r.own.roll.chance === 0.7 && r.own.roll.forest.slice().sort().join() === 'frog,son,squirrel' && r.own.roll.sky.join() === 'fairy', r.own);
  check('no roll with a table, with the spells off or with one forced', r.rolledT === false && r.rolledOff === false && r.rolledF === false, [r.rolledT, r.rolledOff, r.rolledF]);
  check('a table in place of the roll: no spell at her first balcony, the squirrel at her second, the son at her third, the frog at her fourth, none at her fifth, the fairy at her sixth', r.as.slice(0, 6).join() === ',squirrel,son,frog,,fairy', { as: r.as, table: r.table });
  check('beyond a table every third of them casts one', r.every === 3 && r.as.slice(6).every((k, i) => !!k === ((i + 1) % 3 === 0)) && r.as[8] === r.order[0] && r.as[11] === r.order[1 % r.order.length], { as: r.as.slice(6), order: r.order });
  check('none with the spells off, one at every balcony when forced', r.off.every((k) => k === null) && r.forced.every((k) => k === 'son'), { off: r.off, forced: r.forced });
  check('the son\'s spell: Lord Springalot climbs, after the bubble, only where the trees stand; 130 m at the least, something every 600 px, every sixth a floor', r.son.who === 'lord' && r.son.trick === 'bubble' && r.son.forest === true && r.son.min === 13000 && r.son.row === 600 && r.son.floors === 6 && r.son.life === false, { ...r.son, flight: undefined });
  check('Lord Springalot jumps as high as the prince', r.jump.lord === 1 && r.jump.prince === 1, r.jump);
  const F = r.son.flight;
  check('his flight: a rocket tamer than the tower\'s (1500 px/s), a sink and no drop, gaps of 296 px at first and 240 at the end (he is 40 wide), a bump that is no knock', F.maxVy > 600 && F.maxVy < 1000 && F.sink < F.maxVy && F.fall < 1 && F.gap[0] > F.gap[1] && F.gap[1] >= 200 && F.bump > F.knock && F.knock < 0 && F.thorny[0] < F.thorny[1] && F.forms.gate > F.forms.web, F);
}

// --- the plan ---
// The endless tower from the lawn to `top` px on `N` seeds, outside all the way: up to each of her balconies,
// onto it, on the floor again, and on; without the spells ('off'), as the game has them ('own'), or with the
// son's at every balcony that can have it ('son').
const walk = (page, N, top, mode) => page.evaluate(({ N, top, mode }) => {
  const w = window.game.world, L = w.level, pl = w.player, F = window.M.FLOW.top, S = window.M.SPELLS, out = [];
  S.on = mode !== 'off'; S.force = mode === 'son' ? 'son' : null;
  const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
  for (let seed = 1; seed <= N; seed++) {
    w.reset(seed, 'outside');
    L.nextFlockY = L.nextCutY = Infinity;
    const tops = [];
    let head = 2000;
    for (;;) {
      const tp = L.top;
      if (!tp) break;
      const sp = L.spell ? { kind: L.spell.kind, from: L.spell.from, to: L.spell.to, rows: L.spell.rows.map((r) => ({ ...r })) } : null;
      const guess = L.topGuess(), goal = w.topGoalM;
      while (!tp.end && head < top) { head += 500; cam(head - 1500); L.generateUpTo(head); }
      if (!tp.end) break;
      const E = tp.end, r = { i: tp.i, extra: tp.extra || null, due: tp.due, floorY: E.floorY, doorY: E.door.y, door: E.door.kind, doorX: Math.round(E.door.x), guess, goal, cast: L.spellDue(), table: tp.extra ? null : window.M.spellAt(tp.i),
        trees: window.M.cloudAmount(E.floorY) <= 0, above: w.platforms.filter((q) => q.y > E.door.y + 40).length, under: w.platforms.filter((q) => Math.abs(q.y - E.floorY) < 40 && q.under).length, cap: w.cam.cap != null };
      if (sp) {
        const P = w.platforms.filter((q) => q.y > sp.from + 100 && q.y < E.door.y - 40);
        r.chase = { kind: sp.kind, from: sp.from, to: sp.to,
          rows: sp.rows.map((row) => {
            const at = P.filter((q) => Math.abs(q.y - row.y) < 16);
            return { y: row.y, floor: row.floor, form: row.form, x: row.x, gap: row.gap, plan: row.boughs || null, web: row.web || null, ways: row.ways || null,
              kinds: at.map((q) => q.kind).sort().join('+'), left: Math.round(Math.min(...at.map((q) => q.left))), right: Math.round(Math.max(...at.map((q) => q.right))), frail: at.some((q) => q.crumbles || q.def.crumble || q.small || q.dry),
              boughs: at.filter((q) => q.def.bough).map((q) => ({ side: q.def.dir > 0 ? -1 : 1, tip: q.tip, reach: q.reach, thorny: q.thorny, style: q.style, tree: window.M.styleAt(q.y), under: q.y - q.bottom, bounce: q.def.bounce })) };
          }),
          strays: P.filter((q) => !sp.rows.some((row) => Math.abs(q.y - row.y) < 16)).map((q) => q.kind),
          who: w.enemies.filter((e) => e.y > sp.from + 100).map((e) => ({ kind: e.great ? 'great web' : e.kind, x: Math.round(e.x), y: Math.round(e.y) })),
          suns: w.pickups.filter((k) => k.kind === 'sun' && k.y > sp.from + 450 && k.y < sp.to).length,
          picks: [...new Set(w.pickups.filter((k) => k.y > sp.from + 450 && k.y < sp.to).map((k) => k.kind))] };      // (from above the balcony it was cast at: a power-up may hang under that one, as under any)
      }
      cam(E.floorY - F.shown); pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, E.door.y);
      w.tops++;      // (as a landing counts it: world.js giveTop)
      w.passTop();
      r.after = { who: pl.fig.art, spell: w.spell ? w.spell.kind : null, plan: !!L.spell, next: { i: L.top.i, extra: L.top.extra || null, due: L.top.due }, goal: w.topGoalM, gate: L.nextGateY - E.floorY };
      tops.push(r);
      head = E.floorY + 500;
      w.platforms = w.platforms.filter((q) => q.kind === 'ground' || q.y > E.floorY - 1500);
      w.enemies.length = 0; w.pickups = w.pickups.filter((k) => k.y > E.floorY - 1500);
    }
    out.push({ seed, tops });
  }
  S.on = true; S.force = null;
  w.reset(1, 'outside');
  return out;
}, { N, top, mode });

const N = 6, TOP = 320000, mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
{
  const plain = await walk(first, N, TOP, 'off'), game = await walk(first, N, TOP, 'own'), cast = await walk(first, N, TOP, 'son');
  const F = await first.evaluate(() => ({ ...window.M.SPELLS.son.flight, row: window.M.SPELLS.son.row, jitter: window.M.SPELLS.son.jitter, floors: window.M.SPELLS.son.floors, suns: window.M.SPELLS.son.suns, crowFrom: window.M.SPELLS.son.crowFrom, R: window.M.GREAT_WEB.r, trunk: -window.M.KIND.boughL.root, lens: window.M.BOUGH_LEN.map((b) => b.box) }));
  const tag = (s) => s.tops.map((t) => (t.extra ? (t.extra === 'son' ? 's' : t.extra === 'fairy' ? 'a' : t.extra === 'squirrel' ? 'q' : 'f') : t.i)).join('');
  check('without the spells her balcony stands six times on the way, as it did', plain.every((s) => s.tops.length === 6 && s.tops.every((t, i) => t.i === i && !t.extra && !t.cast && !t.chase)), plain.map((s) => s.tops.map((t) => m(t.floorY))));
  // as the game has them
  const gown = game.map((s) => s.tops.filter((t) => !t.extra));
  // (the roll: which of her balconies cast one and which, a climb's own; what holds in every climb is the rule)
  const kinds = game.map((s) => gown[game.indexOf(s)].map((t) => { const x = s.tops[s.tops.indexOf(t) + 1]; return x && x.extra ? x.extra : null; }));
  check('as the game has them, rolled: none at her first balcony; from her second one at most of them, and never two balconies running without; a balcony of the spell\'s own after each',
    game.every((s) => /^01[qfs]?2[qfs]?3[qfs]?4[qfs]?5a$/.test(tag(s))) && kinds.every((k) => k[0] === null && k.every((v, i) => i < 2 || v || k[i - 1])) && gown.every((o, s) => o.every((t, i) => (t.cast || null) === kinds[s][i])),
    game.map(tag));
  const woods = kinds.map((k) => k.slice(1, 5).filter(Boolean)), casts = woods.flat().length;
  check('in the forest, up to her fifth balcony, the squirrel\'s, the frog\'s and the son\'s out of a shuffled bag: none again before all three have been, never the same twice running, another order from climb to climb',
    woods.every((k) => new Set(k.slice(0, 3)).size === Math.min(3, k.length) && k.every((v, i) => !i || v !== k[i - 1]) && k.every((v) => ['squirrel', 'frog', 'son'].includes(v))) && new Set(woods.map((k) => k.join())).size > 1 && new Set(woods.map((k) => k[0])).size > 1,
    woods.map((k) => k.map((v) => v[0]).join('')));
  check('about three of four of those balconies cast one (0.7, and for certain after one without)', casts > 0.6 * 4 * N && casts < 4 * N, { casts, of: 4 * N });
  check('her sixth balcony, the first in the sky, casts the fairy\'s for certain; no spell of the forest up there', kinds.every((k) => k[5] === 'fairy') && gown.every((o) => !o[5].trees && o.slice(0, 5).every((t) => t.trees)), gown[0].map((t) => [m(t.floorY), t.trees ? 'trees' : 'sky']));
  check('her six balconies on the way stand where they stood: each on the same rest\'s floor as without the spells',
    gown.every((o, s) => o.length === 6 && o.every((t, i) => Math.floor((t.floorY - REST) / CYCLE) === Math.floor((plain[s].tops[i].floorY - REST) / CYCLE) && Math.abs(t.floorY - plain[s].tops[i].floorY) < 800)),
    gown.map((o, s) => o.map((t, i) => t.floorY - plain[s].tops[i].floorY)));
  const sons = game.flatMap((s) => s.tops.filter((q) => q.extra === 'son').map((t) => ({ t, at: s.tops[s.tops.indexOf(t) - 1] })));
  check('the son\'s flight in a climb: from the floor of the balcony it is cast at, among the trees, up to a balcony of its own 130 to 220 m on, its boughs the wood\'s own',
    sons.length >= N / 2 && sons.every(({ t, at }) => t.chase.kind === 'son' && at.trees && Math.abs(t.chase.from - at.floorY) < 2 && t.chase.to - t.chase.from >= 13000 && t.chase.to - t.chase.from < 22000 && t.chase.rows.every((r) => r.boughs.every((b) => b.style === b.tree))),
    sons.map(({ t, at }) => [at.i, m(t.chase.from), m(t.chase.to)]));
  // the son's at every balcony that can have it
  const own = cast.map((s) => s.tops.filter((t) => !t.extra)), extra = cast.map((s) => s.tops.filter((t) => t.extra));
  check('forced, the son\'s is cast at her first five balconies, where trees stand all the way up it, and not at her sixth, in the sky: eleven times', cast.every((s) => tag(s) === '0s1s2s3s4s5') && own.every((o) => o.every((t, i) => t.table === 'son' && (t.cast === 'son') === (i < 5))) && extra.every((x) => x.every((t) => !t.cast)), { tops: cast.map(tag), cast: own[0].map((t) => t.cast), at: own[0].map((t) => m(t.floorY)) });
  const chases = extra.flatMap((x) => x.map((t) => t.chase)), xs = extra.flat();
  check('the flight begins on the floor under the balcony the spell was cast at and ends where a stretch\'s rest begins, 130 to 220 m on',
    xs.length === 5 * N && xs.every((t) => t.chase && t.chase.to % CYCLE === REST && t.chase.to - t.chase.from >= 13000 && t.chase.to - t.chase.from < 22000 && t.floorY === t.chase.to) && cast.every((s) => s.tops.every((t, k) => !t.extra || Math.abs(t.chase.from - s.tops[k - 1].floorY) < 2)),
    xs.map((t) => [m(t.chase.from), m(t.chase.to)]));
  const gaps = chases.flatMap((c) => c.rows.map((r, k) => r.y - (k ? c.rows[k - 1].y : c.from)));
  check('a row every 600 px or so, give or take the jitter', Math.max(...gaps) <= F.row + 2 * F.jitter && Math.min(...gaps) >= F.row - 60 - 2 * F.jitter, { n: gaps.length, min: Math.round(Math.min(...gaps)), max: Math.round(Math.max(...gaps)), mean: Math.round(mean(gaps)) });
  check('every sixth row is a floor, counted down from the last; the last is the floor under her balcony', chases.every((c) => c.rows.every((r, k) => r.floor === ((c.rows.length - 1 - k) % F.floors === 0) && r.floor === (r.form === 'floor'))) && xs.every((t) => t.under >= 2), chases[0].rows.map((r) => r.form[0]).join(''));
  const floors = chases.flatMap((c) => c.rows.filter((r) => r.floor)), gates = chases.flatMap((c) => c.rows.filter((r) => r.form === 'gate')), webs = chases.flatMap((c) => c.rows.filter((r) => r.form === 'web')), opens = chases.flatMap((c) => c.rows.filter((r) => r.form === 'open'));
  check('a floor goes across the width: two long branches', floors.every((r) => r.left < -280 && r.right > 280 && r.kinds === 'branchL+branchR'), [...new Set(floors.map((r) => r.kinds))]);
  check('the first row and the row after every floor have nothing in them, and no other', chases.every((c) => c.rows.every((r, k) => (r.form === 'open') === (!r.floor && (k === 0 || c.rows[k - 1].floor)))) && opens.every((r) => r.kinds === ''), { open: opens.length, of: chases.reduce((n, c) => n + c.rows.length, 0) });
  check('in every other row something of the forest\'s is in his way: boughs with a gap far more often than a great web', gates.length > 3 * webs.length && webs.length >= chases.length && chases.every((c) => c.rows.every((r) => ['floor', 'open', 'gate', 'web'].includes(r.form))), { gates: gates.length, webs: webs.length, 'a flight': +(webs.length / chases.length).toFixed(1) });
  // boughs
  const gapOf = (r) => { const l = r.boughs.find((b) => b.side < 0), q = r.boughs.find((b) => b.side > 0); return { gap: (q ? q.tip : F.trunk) - (l ? l.tip : -F.trunk), c: ((q ? q.tip : F.trunk) + (l ? l.tip : -F.trunk)) / 2 }; };
  check('a gate is a bough out of each trunk, or out of one alone: as planned, each from its trunk to its tip, 88 to 280 px long', gates.every((r) => r.boughs.length >= 1 && r.boughs.length <= 2 && r.boughs.length === r.plan.length && new Set(r.boughs.map((b) => b.side)).size === r.boughs.length && r.boughs.every((b) => F.lens[b.reach] === F.trunk - Math.abs(b.tip) && Math.sign(b.tip) === b.side || b.tip === 0)),
    { one: gates.filter((r) => r.boughs.length === 1).length, two: gates.filter((r) => r.boughs.length === 2).length, reaches: [0, 1, 2, 3, 4].map((k) => gates.reduce((n, r) => n + r.boughs.filter((b) => b.reach === k).length, 0)) });
  check('the gap between them is where the plan has it, and its middle is the way through', gates.every((r) => { const q = gapOf(r); return q.gap === r.gap && Math.abs(q.c - r.x) <= 1; }), gates.slice(0, 6).map((r) => [r.gap, r.x]));
  const wide = chases.flatMap((c) => c.rows.map((r, k) => ({ r, t: (k + 1) / c.rows.length })).filter((q) => q.r.form === 'gate'));
  check('a gap is as wide as the table says: 296 px at the flight\'s beginning and 240 at its end at the least, and no wider than that by more than 80', wide.every((q) => { const want = Math.round(F.gap[0] + (F.gap[1] - F.gap[0]) * q.t); return q.r.gap >= want && q.r.gap <= want + F.slack; }) && mean(wide.filter((q) => q.t < 0.34).map((q) => q.r.gap)) > mean(wide.filter((q) => q.t > 0.66).map((q) => q.r.gap)) + 20,
    { min: Math.min(...gates.map((r) => r.gap)), max: Math.max(...gates.map((r) => r.gap)), early: Math.round(mean(wide.filter((q) => q.t < 0.34).map((q) => q.r.gap))), late: Math.round(mean(wide.filter((q) => q.t > 0.66).map((q) => q.r.gap))) });
  const things = chases.map((c) => c.rows.filter((r) => r.form === 'gate' || r.form === 'web'));
  const thorny = (rs) => rs.flatMap((r) => r.boughs || []).filter((b) => b.thorny).length / Math.max(1, rs.flatMap((r) => r.boughs || []).length);
  const firstHalf = chases.flatMap((c) => c.rows.filter((r, k) => r.form === 'gate' && k < c.rows.length / 2)), lastHalf = chases.flatMap((c) => c.rows.filter((r, k) => r.form === 'gate' && k >= c.rows.length / 2));
  check('the first four things in his way are boughs without thorns; after that a bough has a bramble under it more and more often', things.every((t) => t.slice(0, F.easy).every((r) => r.form === 'gate' && r.boughs.every((b) => !b.thorny))) && thorny(firstHalf) > 0.05 && thorny(lastHalf) > thorny(firstHalf) + 0.15 && thorny(lastHalf) < 0.85,
    { firstHalf: +thorny(firstHalf).toFixed(2), lastHalf: +thorny(lastHalf).toFixed(2) });
  check('a bramble hangs 20 px under its bough: what pricks is lower than what bumps', gates.every((r) => r.boughs.every((b) => b.under === (b.thorny ? 66 : 46))), [...new Set(gates.flatMap((r) => r.boughs.map((b) => b.under)))]);
  check('a bough is its tree\'s own there: the wood\'s style, oaks and giants low down, birches from 1080 m', gates.every((r) => r.boughs.every((b) => b.style === b.tree)) && new Set(gates.flatMap((r) => r.boughs.map((b) => b.style))).size >= 3, [...new Set(gates.flatMap((r) => r.boughs.map((b) => b.style)))].sort());
  check('on top of it one stands, and it gives: a hop of 760 px/s, under half the pogo\'s bounce', gates.every((r) => r.boughs.every((b) => b.bounce === 760)), 760);
  // webs
  check('a great web hangs between the trees, its middle within 70 px of the picture\'s, and the plan has it', webs.every((r) => r.web && Math.abs(r.web.x) <= F.webX && r.kinds === '') && chases.every((c) => c.rows.filter((r) => r.form === 'web').every((r) => c.who.some((e) => e.kind === 'great web' && e.x === r.web.x && Math.abs(e.y - r.y) < 2)) && c.who.filter((e) => e.kind === 'great web').length === c.rows.filter((r) => r.form === 'web').length), webs.slice(0, 6).map((r) => r.web.x));
  check('a way past it on either side, 110 px wide at the least (he is 40), and the way on is the nearer', webs.every((r) => r.web.x - F.R + F.trunk >= 110 && F.trunk - r.web.x - F.R >= 110 && r.ways.some((v) => Math.abs(v - r.x) <= 1)), { narrowest: Math.min(...webs.map((r) => Math.min(r.web.x - F.R + F.trunk, F.trunk - r.web.x - F.R))) });
  check('never two webs running, and none in the flight\'s first fifth', things.every((t) => t.every((r, k) => !(k && r.form === 'web' && t[k - 1].form === 'web'))) && chases.every((c) => c.rows.every((r, k) => r.form !== 'web' || (k + 1) / c.rows.length >= F.webFrom)), things[0].map((r) => r.form[0]).join(''));
  // the way through
  const turns = things.flatMap((t) => t.slice(1).map((r, k) => ({ dx: Math.abs(r.x - t[k].x), dy: r.y - t[k].y, web: r.form === 'web' || t[k].form === 'web' })));
  check('the way through winds: from one thing to the next it is to the side by 70 px on average, and by no more than he steers on the way up (560 px/s at 820)', mean(turns.map((q) => q.dx)) > 70 && turns.every((q) => q.dx <= 560 / 820 * q.dy) && turns.filter((q) => !q.web).every((q) => q.dx <= F.shift * (F.row + 2 * F.jitter)),
    { n: turns.length, mean: Math.round(mean(turns.map((q) => q.dx))), max: Math.max(...turns.map((q) => q.dx)), steepest: +Math.max(...turns.map((q) => q.dx / q.dy)).toFixed(2), straight: turns.filter((q) => q.dx < 20).length });
  // nothing else
  check('nothing else to stand on in a flight: no ribbon, no perch, no door, nothing small and nothing that crumbles', chases.every((c) => c.strays.length === 0 && c.rows.every((r) => !r.frail && ['', 'branchL+branchR', 'boughL', 'boughR', 'boughL+boughR'].includes(r.kinds))), [...new Set(chases.flatMap((c) => c.rows.map((r) => r.kinds)))]);
  const crows = chases.flatMap((c) => c.who.filter((e) => e.kind === 'crow').map((e) => ({ e, c })));
  check('nobody in it but crows and the webs\' spiders; no crow before the third row, by a web or near the end', chases.every((c) => c.who.every((e) => e.kind === 'crow' || e.kind === 'great web')) && crows.length > 0 && crows.every(({ e, c }) => { const k = c.rows.findIndex((r) => r.y > e.y); return e.y > c.rows[F.crowFrom - 2].y && e.y < c.to - 600 && c.rows[k].form !== 'web' && c.rows[k - 1].form !== 'web'; }), { crows: crows.length, 'a flight': +(crows.length / chases.length).toFixed(1) });
  check('suns along the way through, four from every row up to the next, and nothing else to pick up (no power-up, no heart for whoever has three)', chases.every((c) => c.suns === (c.rows.length - 1) * F.suns && c.picks.join() === 'sun'), chases.map((c) => [c.suns, c.picks.join()]));
  check('her balcony stands over the flight\'s last floor in the middle, nothing above it, the picture kept', xs.every((t) => t.door === 'bower' && Math.abs(t.doorX) < 4 && t.doorY - t.floorY > 150 && t.doorY - t.floorY < 420 && t.above === 0 && t.cap), xs.map((t) => t.doorY - t.floorY));
  check('at the balcony it is cast at, the next height said is the spell\'s balcony; after the flight, the one that was due',
    cast.every((s) => s.tops.every((t, k) => (!t.cast || (t.after.spell === 'son' && t.after.who === 'lord' && t.after.plan && t.after.next.extra === 'son' && Math.abs(t.after.goal - m(s.tops[k + 1].doorY)) <= 1))
      && (!t.extra || (t.after.spell === null && t.after.who === 'prince' && !t.after.plan && !t.after.next.extra && t.after.next.i === s.tops[k - 1].i + 1)))),
    cast[0].tops.map((t) => [t.cast || t.extra || '-', t.after.who, t.after.goal]));
  check('above the trees the witch has her own trick at a balcony, and the prince climbs on', cast.every((s) => s.tops.filter((t) => !t.extra && t.i >= 5).every((t) => !t.trees && !t.cast && t.after.who === 'prince' && !t.after.plan) && s.tops.some((t) => !t.extra && t.i >= 5)), cast[0].tops.filter((t) => !t.extra).map((t) => [m(t.floorY), t.trees ? 'trees' : 'sky', t.cast || '-']));
  check('no door right above a balcony, cast or not', cast.every((s) => s.tops.every((t) => t.after.gate >= 2000)), cast[0].tops.map((t) => Math.round(t.after.gate)));
}
await first.close();

// --- the round, stepped by hand ---
const state = (page) => page.evaluate(() => {
  const g = window.game, w = g.world, pl = w.player, sp = w.spell, L = w.level, s = g.scene;
  return { mode: g.mode, scene: s ? { spell: s.spell, rescue: s.rescue, trick: s.trick, word: s.word, t: +s.t.toFixed(2), P: { x: Math.round(s.prince.x), u: Math.round(s.prince.u), bubble: s.prince.bubble, knock: !!s.prince.knock }, S: { form: s.son.form, x: Math.round(s.son.x), u: Math.round(s.son.u), burn: s.son.burn } } : null,
    who: pl.fig.art, climber: w.climber, rocket: !!pl.fig.rocket, x: Math.round(pl.x), y: Math.round(pl.y), vy: Math.round(pl.vy), boost: +pl.boost.toFixed(2), hearts: pl.hearts, lives: w.lives, suns: w.suns, tops: w.tops, way: w.topsWay,
    spell: sp ? { kind: sp.kind, at: sp.at, n: sp.stations.length, x: Math.round(sp.x), y: Math.round(sp.y), line: sp.line && sp.line.text, card: sp.card.state, hidden: sp.hidden } : null,
    plan: L.spell ? { from: Math.round(L.spell.from), to: L.spell.to, n: L.spell.rows.length } : null,
    top: L.top ? { i: L.top.i, extra: L.top.extra || null, due: Math.round(L.top.due), end: !!L.top.end } : null,
    due: L.spellDue(), goal: w.topGoalM, hint: w.hint, tip: w.tip, gift: w.topGift, held: w.held, weather: w.weatherKind ? w.weatherKind() : null };
});
{
  // (under her third balcony, having reached her twice; a table in the roll's place casts the son's here)
  const page = await open('at=1040&weather=clear&reached=2');
  await start(page, TABLE);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const before = await state(page);
  check('under her third balcony the prince climbs, and the son\'s spell is due there', before.who === 'prince' && before.climber === 'prince' && before.due === 'son' && before.top.i === 2 && !before.top.extra && before.spell === null, { who: before.who, due: before.due, top: before.top });
  await shot(page, 'balcony');
  const landed = await page.evaluate(() => window.toBalcony());
  const s0 = await state(page);
  check('the landing begins the scene in which it is cast: her trick is the bubble, her word the spell\'s', landed && s0.scene && s0.scene.spell === 'son' && !s0.scene.rescue && s0.scene.trick === 'bubble' && s0.tops === 3 && s0.gift && s0.gift.life === 1,
    { scene: s0.scene && { spell: s0.scene.spell, trick: s0.scene.trick, word: s0.scene.word }, tops: s0.tops, gift: s0.gift });
  const words = await page.evaluate(() => ({ word: window.M.SON_LINES.word, cry: window.M.SON_LINES.cry, F: { zap: window.game.scene.F.zap, grow: window.game.scene.F.grow }, cut: window.game.scene.cut }));
  check('... one of its own lines', words.word.includes(s0.scene.word), s0.scene.word);
  // the bubble closes round him and lifts him off the balcony
  await page.evaluate((F) => window.step(Math.round((F.grow - 0.15) * 60) - Math.round(window.game.scene.t * 60)), words.F);
  const lifted = await state(page), said1 = await page.evaluate(() => window.texts());
  check('the bubble has him and lifts him off the balcony; he knocks on its wall and calls for his son', lifted.scene.P.bubble > 0.9 && lifted.scene.P.knock && lifted.scene.P.u > 120 && lifted.scene.S.form === 'none' && words.cry.some((c) => said1.includes(c)), { P: lifted.scene.P, said: said1.filter((t) => words.cry.includes(t)) });
  await shot(page, 'cast_bubble');
  // the tower grows: the bubble goes up with its top, out of the picture, and does not come down
  await page.evaluate((cut) => window.step(Math.round((cut - 0.4) * 60) - Math.round(window.game.scene.t * 60)), words.cut);
  const gone = await state(page);
  check('the tower grows and the bubble goes up with its top, out of the picture: it does not set him down', gone.scene.P.u > 1500 && gone.scene.P.bubble > 0.9, gone.scene.P);
  // ... and his son comes up from under the picture on his rocket
  const fly = [];
  for (let k = 0; k < 14; k++) { await page.evaluate(() => window.step(6)); const st = await state(page); if (!st.scene) break; fly.push(st.scene.S); if (k === 5) await shot(page, 'cast_son'); }
  const seen = fly.filter((f) => f.form !== 'none');
  check('his son comes up from under the picture on his rocket, and comes down on the floor', seen.length >= 4 && seen[0].u < seen[seen.length - 1].u - 200 && seen.some((f) => f.burn) && !seen[seen.length - 1].burn, seen.map((f) => [f.u, f.burn ? 1 : 0]));
  const out = await page.evaluate(() => window.sceneOut());
  const a = await state(page), texts = await page.evaluate(() => window.texts());
  check('the round is on again, and Lord Springalot climbs: his figure, his rocket, the tank full', out && a.mode === 'playing' && a.who === 'lord' && a.climber === 'lord' && a.rocket && a.boost === 3 && a.spell && a.spell.kind === 'son' && a.plan && a.top.extra === 'son', { mode: a.mode, who: a.who, boost: a.boost, plan: a.plan, top: a.top });
  check('the lives and the hearts are his father\'s; Rapunzel gave a life as at any balcony on the way', a.lives === before.lives + 1 && a.hearts === 3 && a.tops === 3, { lives: [before.lives, a.lives], hearts: a.hearts, tops: a.tops });
  const hello = await page.evaluate(() => window.M.SPELLS.son.hello), word = await page.evaluate(() => { const q = window.game.world.said; return q && q.text; });
  check('it is said who comes, and he has a word; the card is not up yet', texts.includes(await page.evaluate(() => window.M.SPELLS.son.toast)) && hello.includes(word) && a.spell.card === 'wait' && a.tip === null && a.hint === null && !texts.includes('ROCKET'),
    { word, card: a.spell.card, tip: a.tip, hint: a.hint, texts: texts.filter((t) => /ROCKET|hold|rescue|rocket/i.test(t)) });
  check('the HUD\'s line is the spell\'s balcony, 130 to 220 m up', a.goal > m(a.plan.from) + 125 && a.goal < m(a.plan.from) + 230 && texts.includes(`Rapunzel ${a.goal} m`), { goal: a.goal, from: m(a.plan.from) });
  const B = await page.evaluate(() => window.M.SPELLS.son.bubble), F = await page.evaluate(() => window.M.SPELLS.son.flight);
  const st = await page.evaluate(() => window.game.world.spell.stations.map((s) => ({ x: Math.round(s.x), y: Math.round(s.y), floor: Math.round(s.floor) })));
  const floorsY = await page.evaluate(() => window.rows().filter((r, k, all) => r.floor && k < all.length - 1).map((r) => Math.round(r.y)));
  check('the bubble\'s stations: over the floor the flight begins on, over each of its floors on the way, at a side, and one at the end',
    st.length === floorsY.length + 2 && st[0].y === a.plan.from + B.first[0] && st[0].floor === a.plan.from + B.first[1] && floorsY.every((y, k) => st[k + 1].floor === y && st[k + 1].y - y === B.over) && st.slice(0, -1).every((s) => Math.abs(s.x) === B.x), { st, floorsY });
  check('it waits over the floor he sets out from, the prince in it', a.spell.at === 0 && Math.abs(a.spell.y - st[0].y) < 30, a.spell);
  await page.evaluate(() => window.step(8));
  await shot(page, 'flight_start');
  // he bounces as the prince does; the bubble floats on once he has been up there for a moment
  const hop = await page.evaluate(() => { const w = window.game.world, pl = w.player; let y0 = null, top = 0, n = 0, at = null; while (n++ < 150) { window.step(1); if (y0 === null && pl.landedOn) y0 = pl.landedOn.y; if (y0 !== null) top = Math.max(top, pl.y - y0); if (at === null && w.spell.at === 1) at = n; } return { top: Math.round(top), at, station: w.spell.at }; });
  check('on the floor he bounces as high as the prince does (648 px, less what a frame takes), and the bubble floats on to its next station, one and no more, once he has been up for a moment', hop.top > 620 && hop.top < 650 && hop.station === 1 && hop.at > 10, hop);
  // the card: up once his word is said, until he has burned the rocket for a moment
  const carded = await state(page), cardTexts = await page.evaluate(() => window.texts());
  check('the card says what the rocket is for, with the boost\'s picture and "hold"', carded.tip && carded.tip.kind === 'rocket' && carded.tip.state === 'show' && carded.hint === 'boost' && cardTexts.includes('ROCKET') && cardTexts.some((t) => /^hold/.test(t)) && !cardTexts.includes(word),
    { tip: carded.tip, hint: carded.hint, texts: cardTexts.filter((t) => /ROCKET|hold|rescue|rocket|Dad|this/i.test(t)) });
  await shot(page, 'flight_card');
  // the rocket, held: the tank does not run down, and it is no faster than the flight's pace
  const burn = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, rows = window.rows(), F = window.M.SPELLS.son.flight;
    let n = 0; while (!(pl.vy > 100 && pl.vy < 600 && pl.y > w.level.spell.from + 300) && n++ < 200) window.step(1);
    const way = () => { const r = rows.find((q) => q.form !== 'open' && !q.floor && q.y > pl.y - 10); return r ? r.x : null; };
    let low = 9, fast = 0, lit = 0, cheer = false; const y0 = pl.y, hearts = pl.hearts;
    for (let k = 0; k < 120; k++) { pl.invuln = 1; window.frame(way(), true); low = Math.min(low, pl.boost); if (k > 40) fast = Math.max(fast, pl.vy); if (pl.thrusting) lit++; if (k === 45) cheer = window.texts().includes('That\'s it!'); }
    const tip = w.tip;
    // ... and the flame out: he sinks, he does not drop
    let sink = 0; for (let k = 0; k < 62; k++) { pl.invuln = 1; window.frame(way(), false); sink = Math.min(sink, pl.vy); if (pl.landedOn) break; }
    window.keysUp();
    return { alive: pl.alive && !w.held, low, fast: Math.round(fast), lit, up: Math.round(pl.y - y0), hearts: [hearts, pl.hearts], sink: Math.round(sink), F: [F.maxVy, F.sink], cheer, tip };
  });
  check('held, the boost is his rocket, and its tank does not run down: 2 s of flame, and it is as full as before', burn.lit >= 112 && burn.low === 3, { lit: burn.lit, boost: burn.low });
  check('it pushes him no faster than the flight\'s pace (820 px/s; 1500 where he climbs the tower himself)', burn.fast > burn.F[0] - 60 && burn.fast <= burn.F[0] + 12, { fast: burn.fast, maxVy: burn.F[0] });
  check('the flame out, he sinks and does not drop: no faster than 520 px/s', burn.alive && burn.sink < -200 && burn.sink >= -burn.F[1] - 12, { sink: burn.sink, most: burn.F[1], alive: burn.alive });
  await shot(page, 'flight_rocket');

  // --- from floor to floor ---
  const rows = await page.evaluate(() => window.rows().map((r) => ({ y: r.y, floor: r.floor, form: r.form })));
  const floorK = rows.map((r, k) => (r.floor && k < rows.length - 1 ? k : -1)).filter((k) => k >= 0), lastK = floorK[floorK.length - 1], fromK = floorK[floorK.length - 2];
  const trail = [];
  const floorTo = async (k) => {
    const ok = await page.evaluate((k) => { window.game.world.player.boost = 0.2; return window.onFloor(k, k % 2 ? 60 : -60); }, k);
    await page.evaluate(() => window.step(50));
    const s = await state(page);
    trail.push({ k, ok, at: s.spell.at, boost: s.boost, who: s.who });
  };
  for (const k of floorK.slice(0, -1)) {
    await floorTo(k);
    if (k !== floorK[0]) continue;
    await shot(page, 'flight_floor');
    await page.evaluate(() => window.step(40));
    const later = await state(page);
    check('the card said "That\'s it!" and is gone', burn.cheer && later.tip === null && later.hint === null, { cheer: burn.cheer, later: later.tip });
  }

  // --- what is in his way: in the stretch between the last two floors on the way ---
  // (its first row has nothing in it, `open`; a gate of the plan above that for the boughs; the webs are the plan's if it
  // has one there, or hung by hand in the open row)
  const G = await page.evaluate(({ fromK, lastK }) => {
    const rows = window.rows(); let k = -1;
    for (let i = fromK + 2; i < lastK; i++) if (rows[i].form === 'gate') { k = i; break; }
    const B = window.built(k), p = B.boughs.sort((a, c) => c.reach - a.reach)[0];
    window.G = { k, p, was: p.thorny };
    return { k, open: rows[fromK + 1].form, reach: p.reach, kind: p.kind, tip: p.tip, y: p.y, n: B.boughs.length };
  }, { fromK, lastK });
  check('between two floors: a row with nothing in it, then things in his way; a gate\'s longer bough is long enough to get under', G.open === 'open' && G.k > fromK + 1 && G.reach >= 1, G);
  const under = (thorny, again) => page.evaluate(({ thorny, again }) => {
    const g = window.game, w = g.world, pl = w.player, p = window.G.p;
    p.thorny = thorny;
    const x = p.tip - p.def.dir * 70;
    w.enemies = w.enemies.filter((e) => e.great); window.keysUp();
    window.at(x, p.bottom - pl.h - 170, 400);
    pl.invuln = 0; pl.boost = 3;
    const h0 = pl.hearts; let n = 0;
    while (pl.state !== 'bonk' && n++ < 90) window.frame(x, true);
    const one = { n, hearts: [h0, pl.hearts], vy: Math.round(pl.vy), head: Math.round(p.bottom - pl.headY), state: pl.state, shook: p.state, invuln: pl.invuln > 0, boost: pl.boost, lives: w.lives };
    if (again) {      // (straight up under it once more, while he still blinks: the rocket does not burn with his head just bumped)
      let j = 0; while (pl.state === 'bonk' && j++ < 60) window.frame(x, true);
      one.bumped = j;
      j = 0; while (pl.state !== 'bonk' && j++ < 120) window.frame(x, true);
      one.again = { hearts: pl.hearts, vy: Math.round(pl.vy), state: pl.state, blinking: pl.invuln > 0 };
    }
    window.keysUp();
    return one;
  }, { thorny, again });
  // (a bump at speed is half a frame before the frame's end: gravity has had him for that long)
  const back = (vy, v) => vy <= v && vy > v - 20;
  const bump = await under(false, false);
  await shot(page, 'bough_bump');
  check('from under a bough there is no getting through: he is turned back, down again, and the bough shakes', bump.state === 'bonk' && back(bump.vy, F.bump) && bump.head >= 0 && bump.head < 8 && bump.shook === 'bottomHit', bump);
  check('... at no cost: no heart, and nothing of the tank', bump.hearts[0] === bump.hearts[1] && !bump.invuln && bump.boost === 3, { hearts: bump.hearts, boost: bump.boost });
  await page.evaluate(() => window.step(30));
  const prick = await under(true, true);
  await shot(page, 'bough_prick');
  check('a bramble under it pricks: a heart, and he is knocked back harder', prick.state === 'bonk' && prick.hearts[1] === prick.hearts[0] - 1 && back(prick.vy, F.knock) && prick.invuln, prick);
  check('... and none right after one: under it again while he blinks, it is a bump', prick.again && prick.again.hearts === prick.hearts[1] && prick.again.state === 'bonk' && prick.again.blinking && back(prick.again.vy, F.bump), prick.again);
  // its tip: into it from the side
  const tip = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, p = window.G.p, dir = p.def.dir;
    p.thorny = true;
    window.keysUp(); window.step(40);
    window.at(p.tip + dir * (pl.bodyW / 2 + 34), p.y - 70, 0);
    pl.invuln = 0;
    const h0 = pl.hearts, into = p.tip - dir * 120; let n = 0, pushed = null;
    while (n++ < 40 && !pushed) { window.frame(into, false); if (pl.shoved > 0) pushed = { n, x: Math.round(pl.x), vx: Math.round(pl.vx), free: Math.round((pl.x - p.tip) * dir - pl.bodyW / 2), state: pl.state }; }
    const held = [0, 0, 0, 0, 0, 0].map(() => { window.frame(into, false); return Math.round((pl.x - p.tip) * dir - pl.bodyW / 2); });
    window.keysUp();
    return { dir, pushed, hearts: [h0, pl.hearts], held, band: [Math.round(pl.y - p.y), Math.round(pl.headY - p.bottom)] };
  });
  await shot(page, 'bough_tip');
  check('a bough\'s tip forgives: steered into it from the side he is pushed aside past it, thorns or none, and no heart is lost', tip.pushed && tip.pushed.free >= 0 && tip.pushed.vx === tip.dir * F.aside && tip.hearts[0] === tip.hearts[1], tip);
  check('... and for a moment he cannot steer back into it', tip.held.every((d) => d >= 0) && tip.held[5] > tip.held[0], tip.held);
  // on top of it
  const land = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, p = window.G.p, x = p.tip - p.def.dir * 60;
    p.thorny = true;
    window.keysUp();
    window.at(x, p.y + 150, -100);
    pl.invuln = 0;
    const h0 = pl.hearts; let n = 0, landed = 0, squash = 0;
    while (n++ < 200 && landed < 2) { const was = pl.state; window.frame(x, false); squash = Math.max(squash, p.squash); if (was !== 'bouncing' && pl.state === 'bouncing' && pl.landedOn === p) landed++; }
    let hop = 0; for (let i = 0; i < 40; i++) { window.frame(x, false); hop = Math.max(hop, pl.y - p.y); }
    window.keysUp();
    p.thorny = window.G.was;
    return { landed, hop: Math.round(hop), hearts: [h0, pl.hearts], squash: +squash.toFixed(2), bounce: p.def.bounce };
  });
  await shot(page, 'bough_on');
  check('on top of a bough he stands, thorns under it or none: it holds him, gives a little, and he hops low (a fifth of his bounce)', land.landed === 2 && land.hop > 100 && land.hop < 180 && land.hearts[0] === land.hearts[1] && land.squash > 0, land);

  // a fall costs a life, and the good fairy brings the son back: her bubble waits in the air, under the way on
  const fall = await page.evaluate(({ k }) => {
    const g = window.game, w = g.world, pl = w.player, rows = window.rows();
    window.built(k + 1);
    w.enemies.length = 0; window.keysUp(); window.step(30);
    window.at(rows[k].x, rows[k].y - 380, 0, 500);
    pl.invuln = 0; window.step(2);
    const lives = w.lives, bottom = w.cam.y, floors = w.platforms.filter((q) => q.landable && !q.def.bough && q.y > bottom && q.y < bottom + 1364).length;
    window.put(-300, w.cam.y - 260, -900);
    let i = 0; while (!w.held && i++ < 400) window.step(1);
    window.step(60);
    const c = pl.carried, to = c && c.platform, C = window.M.FAIRY.clear, waits = to ? to.y - window.M.FAIRY.under : 0, things = rows.filter((r) => r.form === 'gate' || r.form === 'web');
    const next = things.find((r) => r.y >= waits + C[1]), over = things.find((r) => waits === r.y + C[0]);
    return { k, form: rows[k].form, wayX: rows[k].x, rowY: rows[k].y, bottom: Math.round(bottom), floors, held: w.held, lives: [lives, w.lives], who: pl.fig.art, spell: w.spell && w.spell.kind, to: to && { kind: to.kind, x: Math.round(to.x), waits: Math.round(waits), landable: !!to.landable }, air: window.M.FAIRY.air, clear: C,
      next: next && { x: next.x, above: Math.round(next.y - waits) }, over: over ? over.form : null, free: things.every((r) => waits >= r.y + C[0] || r.y - waits >= C[1]) };
  }, { k: G.k });
  check('a fall in the flight costs a life, and the good fairy brings back the son, not the prince', fall.held && fall.lives[1] === fall.lives[0] - 1 && fall.who === 'lord' && fall.spell === 'son', { held: fall.held, lives: fall.lives, who: fall.who });
  check('nothing in the picture holds him there: her bubble waits in the air, 400 px over the picture\'s lower edge or 230 over a thing it would be in, under the way through the next thing above it', fall.floors === 0 && fall.to && fall.to.kind === 'air' && !fall.to.landable && fall.free && fall.next && fall.to.x === fall.next.x && (fall.to.waits === fall.bottom + fall.air || (fall.over && fall.to.waits > fall.bottom + fall.air)), fall);
  await page.evaluate(() => { const w = window.game.world; let n = 0; while (!w.fairyWaits && n++ < 900) window.step(1); window.step(20); });
  await shot(page, 'flight_fairy');
  const on = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, rows = window.rows(), y0 = pl.y, h0 = pl.hearts;
    const way = () => { const r = rows.find((q) => q.form !== 'open' && !q.floor && q.y > pl.y - 10); return r ? r.x : null; };
    g.input.boostQueued = 1; window.step(2);
    const free = !w.held; let bumped = false;
    for (let i = 0; i < 50; i++) { window.frame(way(), true); bumped = bumped || pl.state === 'bonk'; }
    window.keysUp();
    return { free, bumped, who: pl.fig.art, up: Math.round(pl.y - y0), hearts: [h0, pl.hearts], lives: w.lives, held: w.held };
  });
  check('his boost takes him on, and the rocket carries him up through the gap', on.free && !on.held && !on.bumped && on.who === 'lord' && on.up > 400 && on.hearts[0] === on.hearts[1], on);

  // a great web: the plan's in this stretch (or, `hung`, one hung by hand in its open row)
  const webAt = (hung = false) => page.evaluate(({ hung, fromK, lastK }) => {
    const g = window.game, w = g.world, pl = w.player, rows = window.rows();
    let k = -1, e;
    if (!hung) for (let i = fromK + 2; i < lastK; i++) if (rows[i].form === 'web') { k = i; break; }
    const own = k >= 0, row = own ? rows[k] : rows[fromK + 1];
    window.keysUp(); window.step(30);
    if (own) e = window.built(k).web;
    if (!e) { e = new window.M.GreatWeb(own ? row.web.x : 30, row.y); w.enemies.push(e); }      // (what is under the picture is gone: hung again where it was)
    w.enemies = w.enemies.filter((q) => q === e);
    window.at(e.x + 20, e.y - window.M.GREAT_WEB.r - pl.h - 140, 500);
    pl.invuln = 0;
    window.web = e;
    return { k, own, x: Math.round(e.x), r: window.M.GREAT_WEB.r, threads: window.M.GREAT_WEB.threads.length };
  }, { hung, fromK, lastK });
  const web1 = await webAt();
  const caught = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, e = window.web; let n = 0, lit = false; const h0 = pl.hearts; window.toasts.length = 0;
    while (!pl.heldBy && n++ < 120) { window.frame(e.x, true); lit = lit || (pl.thrusting && pl.shielded); }
    const at = { n, lit, held: pl.heldBy === e, state: pl.state, tugs: e.tugs, torn: e.torn, hearts: [h0, pl.hearts], in: Math.round(Math.hypot(pl.x - e.x, pl.y + pl.h * 0.62 - e.y)) };
    window.keysUp(); window.step(20);
    at.spider = e.spider; at.says = window.toasts.slice(); at.still = pl.heldBy === e && Math.abs(pl.vy) < 1;
    return at;
  });
  await shot(page, 'web_caught');
  check('a great web between the trees holds him, the rocket burning and its shield up: he hangs in it, and the spider sets out', caught.held && caught.lit && caught.state === 'held' && caught.still && !caught.torn && caught.spider === 'come' && caught.hearts[0] === caught.hearts[1], { web: web1, ...caught });
  check('"Tap to tear free!" is said', caught.says.includes('Tap to tear free!'), caught.says);
  const torn = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, e = window.web, out = [], h0 = pl.hearts;
    for (let k = 0; k < 3; k++) { g.input.boostQueued++; window.step(1); out.push({ tugs: e.tugs, torn: e.torn, held: pl.heldBy === e, vy: Math.round(pl.vy) }); if (k < 2) window.step(6); }
    const y0 = pl.y; let again = false;
    for (let k = 0; k < 24; k++) { window.frame(e.x, true); again = again || !!pl.heldBy; }
    window.keysUp();
    return { out, toss: window.M.GREAT_WEB.toss, hearts: [h0, pl.hearts], through: Math.round(pl.y + pl.h * 0.62 - e.y), up: Math.round(pl.y - y0), again, boost: pl.boost };
  });
  await shot(page, 'web_torn');
  check('three taps tear it: two tugs, and with the third he is free and tossed up, no heart lost and nothing of the tank spent', torn.out[0].tugs === 1 && torn.out[0].held && torn.out[1].tugs === 2 && torn.out[1].held && torn.out[2].torn && !torn.out[2].held && torn.out[2].vy >= torn.toss - 40 && torn.hearts[0] === torn.hearts[1] && torn.boost === 3, torn);
  check('torn, it holds nobody: he flies on through it', !torn.again && torn.through > 60 && torn.up > 200, { through: torn.through, up: torn.up });
  // who waits is bitten
  const web2 = await webAt(true);
  const bitten = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, e = window.web, G = window.M.GREAT_WEB; let n = 0; const h0 = pl.hearts;
    while (!pl.heldBy && n++ < 120) window.frame(e.x, true);
    window.keysUp();
    let f = 0, near = null; while (pl.heldBy === e && f++ < 400) { window.step(1); if (f === Math.round(G.bite * 60) - 20) near = Math.round(Math.hypot(e.spX - pl.x, e.spY - pl.y - pl.h * 0.8)); }
    return { caught: n <= 120, frames: f, bite: G.bite, near, hearts: [h0, pl.hearts], torn: e.torn, vy: Math.round(pl.vy), held: !!pl.heldBy, alive: pl.alive };
  });
  await shot(page, 'web_bitten');
  check('who hangs in it and waits is bitten: the spider is there after 2.4 s, a heart, and the web lets go', bitten.caught && Math.abs(bitten.frames - bitten.bite * 60) <= 3 && bitten.near < 120 && bitten.hearts[1] === bitten.hearts[0] - 1 && bitten.torn && !bitten.held && bitten.alive, { web: web2, ...bitten });
  // the star goes through
  const web3 = await webAt(true);
  const star = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, e = window.web; let n = 0; const s0 = w.suns;
    pl.hearts = 3; w.givePower('star');
    while (!e.torn && !pl.heldBy && n++ < 120) window.frame(e.x, true);
    const out = { n, torn: e.torn, held: !!pl.heldBy, suns: w.suns - s0, spider: e.spider };
    window.keysUp(); pl.endPower ? pl.endPower() : (pl.power = null);
    return out;
  });
  check('with the star he goes through it: torn, the spider knocked out of it, suns for it', star.torn && !star.held && star.suns >= 3 && star.spider === 'out', { web: web3, ...star });

  // ... and the last floor on the way
  await floorTo(lastK);
  check('a floor every sixth row, to draw breath on: he lands on each, the son, and a landing fills what there is to fill of his tank', trail.length >= 3 && trail.every((t) => t.ok && t.who === 'lord' && t.boost === 3), trail);
  check('the bubble keeps ahead of him, a station at a time: it has left a floor a moment after he has come up to it, and from the last one on the way it goes to her roof', trail.every((t, i) => t.at === i + 2) && trail[trail.length - 1].at === st.length - 1, trail.map((t) => t.at));
  // the flight's end: her balcony, the bubble by its roof
  await page.evaluate(() => window.toEnd());
  const end = await state(page), endTexts = await page.evaluate(() => window.toasts);
  const roof = await page.evaluate(() => { const w = window.game.world, b = w.level.top.end.door, s = w.spell.stations[w.spell.stations.length - 1], R = window.M.SPELLS.son.bubble.roof; return { dx: Math.round(Math.abs(s.x - b.x)), dy: Math.round(s.y - b.y), R, bx: Math.round(Math.abs(w.spell.x - b.x)), by: Math.round(w.spell.y - b.y) }; });
  check('at the flight\'s end her balcony stands, and the bubble hangs by its roof and waits', end.top.end && end.top.extra === 'son' && end.spell.at === end.spell.n - 1 && roof.dx === roof.R[0] && roof.dy === roof.R[1] && Math.abs(roof.bx - roof.R[0]) < 40 && Math.abs(roof.by - roof.R[1]) < 60, { top: end.top, roof });
  check('"To Rapunzel!" is said there too', endTexts.includes('To Rapunzel!'), endTexts.filter((t) => /Rapunzel/.test(t)));
  await shot(page, 'flight_end');
  // the rescue
  const sunsWas = end.suns;
  const landed2 = await page.evaluate(() => window.toBalcony());
  const r0 = await state(page);
  check('his landing on her balcony begins the rescue: the prince in the bubble by the roof, the witch\'s trick another one', landed2 && r0.scene && r0.scene.rescue === 'son' && !r0.scene.spell && r0.scene.trick !== 'bubble' && r0.scene.P.bubble === 1 && r0.scene.P.knock && r0.scene.P.u > 200 && r0.spell.hidden,
    { scene: r0.scene && { rescue: r0.scene.rescue, trick: r0.scene.trick, P: r0.scene.P }, hidden: r0.spell && r0.spell.hidden });
  check('Rapunzel is reached: her hearts and suns, and no life at this one', r0.tops === 4 && r0.gift && r0.gift.life === 0 && r0.gift.suns > 0 && r0.suns === sunsWas + r0.gift.suns && r0.lives === on.lives && r0.hearts === 3, { tops: r0.tops, way: r0.way, gift: r0.gift, lives: [on.lives, r0.lives], suns: [sunsWas, r0.suns], hearts: r0.hearts });
  const T = await page.evaluate(() => { const s = window.game.scene, N = window.M.SON; return { land: s.landT, pop: s.landT + N.look + N.up, down: s.landT + N.look + N.up + N.drop, witch: s.F.witch, off: s.F.witch + N.off, got: window.M.SON_LINES.got, bye: window.M.SON_LINES.bye, hero: window.M.SON_LINES.hero, halt: window.M.SON_LINES.halt }; });
  const to = (t) => page.evaluate((t) => window.step(Math.max(0, Math.round(t * 60) - Math.round(window.game.scene.t * 60))), t);
  await to(T.pop - 0.12);
  const up = await state(page);
  check('his rocket takes him up to the bubble', up.scene.S.burn && up.scene.S.u > 120 && up.scene.P.bubble === 1, up.scene.S);
  await shot(page, 'rescue_rocket');
  await to(T.pop + 0.2);
  const pop = await state(page);
  await to(T.pop + 0.5);
  const popTexts = await page.evaluate(() => window.texts());
  check('the bubble bursts, and he says so', pop.scene.P.bubble === 0 && !pop.scene.P.knock && T.got.some((l) => popTexts.includes(l)), { P: pop.scene.P, said: popTexts.filter((t) => T.got.includes(t)) });
  await shot(page, 'rescue_pop');
  await to(T.down + 0.9);
  const both = await state(page);
  check('father and son are on the balcony, side by side', both.scene.S.form === 'prince' && Math.abs(both.scene.P.x - both.scene.S.x) > 60 && both.scene.P.u < 130 && both.scene.S.u < 130, { P: both.scene.P, S: both.scene.S });
  await to(T.down + 1.4);
  const heroTexts = await page.evaluate(() => window.texts());
  check('Rapunzel has a word for the two of them', T.hero.some((l) => heroTexts.includes(l)), heroTexts.filter((t) => T.hero.includes(t)));
  await shot(page, 'rescue_both');
  await to(T.witch + 1.75);
  const haltTexts = await page.evaluate(() => window.texts());
  check('and so has the witch', T.halt.some((l) => haltTexts.includes(l)), haltTexts.filter((t) => T.halt.includes(t)));
  await to(T.witch + 2.15);
  const byeTexts = await page.evaluate(() => window.texts());
  check('the son says goodbye', T.bye.some((l) => byeTexts.includes(l)), byeTexts.filter((t) => T.bye.includes(t)));
  await shot(page, 'rescue_bye');
  await to(T.off + 0.25);
  const off = await state(page);
  check('... and his rocket takes him off', off.scene.S.burn && off.scene.S.u > 100, off.scene.S);
  await shot(page, 'rescue_off');
  await to(T.off + 1.2);
  const left = await state(page);
  check('he is gone before her trick', left.scene.S.form === 'none', left.scene.S);
  const out2 = await page.evaluate(() => window.sceneOut());
  await page.evaluate(() => window.step(20));
  const z = await state(page), zTexts = await page.evaluate(() => window.texts());
  check('the round is on again and the prince climbs: nothing of the spell is left', out2 && z.mode === 'playing' && z.who === 'prince' && z.climber === 'prince' && !z.rocket && z.spell === null && z.plan === null && z.tip === null, { mode: z.mode, who: z.who, spell: z.spell, plan: z.plan });
  check('her next balcony is the one that was due, her fourth on the way at about 1610 m; the spell due there is the frog\'s', z.top.i === 3 && !z.top.extra && z.due === 'frog' && z.goal > 1580 && z.goal < 1640 && zTexts.includes(`Rapunzel ${z.goal} m`), { top: z.top, due: z.due, goal: z.goal });
  check('the counts: reached four times in this climb, and one of those was no balcony of hers on the way', z.tops === 4 && z.way === r0.way && z.way === before.way + 1, { tops: z.tops, way: [before.way, r0.way, z.way] });
  await shot(page, 'after');
  await page.close();
}

// --- a heart on a floor, a tap that skips, the first balcony forced ---
{
  const page = await open('at=240&weather=clear&spell=son');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  check('?spell=son: the spell is due at her first balcony too, among the oaks', due.due === 'son' && due.top.i === 0, { due: due.due, top: due.top });
  await page.evaluate(() => { window.toBalcony(); window.step(90); });
  await page.keyboard.press('Space');
  const t0 = await page.evaluate(() => window.game.scene && window.game.scene.t);
  const out = await page.evaluate(() => { let n = 0; while (window.game.scene && n++ < 120) window.step(1); return { out: !window.game.scene, n }; });
  const a = await state(page);
  check('a tap skips the scene in which it is cast, and the son climbs all the same', out.out && out.n < 100 && a.who === 'lord' && a.spell && a.boost === 3, { t0, out, who: a.who });
  await page.evaluate(() => window.step(30));
  await shot(page, 'oaks_start');
  // he is missing a heart: the next floor that is built has one, on the side away from the way on
  const heart = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player;
    pl.hearts = 2;
    const rows = L.spell.rows, k = rows.findIndex((r, i) => r.floor && i >= L.spell.i && i < rows.length - 1);
    const was = w.pickups.filter((p) => p.pad).length;
    L.generateUpTo(rows[k].y + 400);
    const h = w.pickups.filter((p) => p.pad && Math.abs(p.y - rows[k].y) < 200);
    return { k, was, n: h.length, x: h[0] && Math.round(h[0].x), kind: h[0] && h[0].kind, way: Math.round(rows[k].x), pad: window.M.SPELLS.son.pad, pads: w.platforms.filter((q) => q.pad && Math.abs(q.y - rows[k].y) < 16).length };
  });
  check('a floor of the flight has a heart for whoever is missing one, beside its middle on the side away from the way on', heart.k > 0 && heart.was === 0 && heart.n === 1 && heart.kind === 'heart' && Math.abs(heart.x) === heart.pad && (heart.way > 0 ? heart.x < 0 : heart.x > 0) && heart.pads >= 2, heart);
  // a picture of a stretch of it among the oaks
  await page.evaluate(() => { const w = window.game.world, pl = w.player, rows = window.rows(), k = rows.findIndex((r) => r.form === 'gate' && r.boughs.length === 2 && r.y > pl.y + 600); window.built(k + 1); w.enemies = w.enemies.filter((e) => e.great); pl.invuln = 9; window.at(rows[k].x, rows[k].y - 330, 300, 430); window.frame(rows[k].x, true); window.keysUp(); });
  await shot(page, 'oaks_boughs');
  // to the end, and a tap skips the rescue too
  await page.evaluate(() => { window.toEnd(); window.toBalcony(); window.step(60); });
  const r = await state(page);
  await page.keyboard.press('Space');
  const out2 = await page.evaluate(() => { let n = 0; while (window.game.scene && n++ < 120) window.step(1); window.step(10); return { out: !window.game.scene, n }; });
  const z = await state(page);
  check('a tap skips the rescue, and the prince climbs all the same', r.scene && r.scene.rescue === 'son' && out2.out && out2.n < 100 && z.who === 'prince' && z.spell === null && z.plan === null && z.top.i === 1 && z.due === 'son', { out2, who: z.who, top: z.top, due: z.due });
  await page.close();
}

// --- who has none ---
{
  const page = await open('at=1040&weather=clear&reached=2&spell=0');
  await start(page, TABLE);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  await page.evaluate(() => window.toBalcony());
  const s = await state(page);
  await page.evaluate(() => window.sceneOut());
  const a = await state(page);
  check('?spell=0: no spell at her third balcony; the scene as ever, and the prince climbs on', due.due === null && s.scene && !s.scene.spell && !s.scene.rescue && a.who === 'prince' && a.spell === null && a.plan === null && a.top.i === 3, { due: due.due, who: a.who, top: a.top });
  await page.close();
}
{
  const page = await open('at=2900&weather=clear&reached=5&spell=son');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  await page.evaluate(() => window.toBalcony());
  const s = await state(page);
  await page.evaluate(() => window.sceneOut());
  const a = await state(page);
  check('above the trees he does not come, even asked for (?spell=son at her sixth balcony, 2960 m): no boughs up there', due.top.i === 5 && due.due === null && s.scene && !s.scene.spell && a.who === 'prince' && a.spell === null && a.plan === null, { due: due.due, top: due.top, who: a.who });
  await page.close();
}
{
  const page = await open('at=1040&weather=clear&reached=2&who=lord');
  await start(page, TABLE);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  check('Lord Springalot himself has none: nobody to come for him', due.who === 'lord' && due.due === null, { who: due.who, due: due.due });
  await page.close();
}
{
  const page = await open('place=outside&at=1040&flow=0');
  await start(page);
  const off = await state(page);
  check('?flow=0, the tower as it was, has no balcony on the way and so no spell', off.top === null && off.due === null && off.spell === null, { top: off.top, due: off.due });
  await page.close();
}
{
  const page = await open('stages=1&tower=2');
  await start(page);
  const st = await state(page);
  check('a tower\'s stage has none', st.top === null && st.due === null && st.spell === null, { top: st.top, due: st.due });
  await page.close();
}

// --- the simulator ---
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/dev/sim.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__simReady, null, { timeout: 30000 });
  const sim = await page.evaluate((table) => {
    const run = (o) => { const r = window.runSims({ runs: 6, skill: 'good', policy: 'bold', cap: 1300, seedBase: 1, startM: 1000, lives: 3, tune: { spells: { at: table } }, ...o }); return { spells: r.spells, kinds: { squirrel: r.spellsSquirrel, frog: r.spellsFrog, son: r.spellsSon, fairy: r.spellsFairy }, done: r.spellsDone, cut: r.cutInSpell, fairy: r.spellFairy, ended: r.endedInSpell, tops: r.tops, at: r.topAt, text: (window.formatReport(r).split('\n').find((l) => /^the witch's spells/.test(l)) || '').slice(0, 110) }; };
    return { played: run({}), kid: run({ skill: 'kid', policy: 'cautious' }), off: run({ tune: { spells: { on: false } } }), lord: run({ who: 'lord' }), rolled: run({ runs: 8, startM: 300, tune: null }) };
  }, TABLE);
  check('as played the simulator rolls them: from 300 m to 1300 m, past her second and third balcony, most runs meet one or two, of more than one kind, and none is the fairy\'s',
    sim.rolled.spells >= 8 && sim.rolled.spells <= 16 && sim.rolled.done + sim.rolled.cut >= sim.rolled.spells - 1 && sim.rolled.done >= sim.rolled.spells / 2 && Object.values(sim.rolled.kinds).filter((n) => n > 0).length >= 2 && !sim.rolled.kinds.fairy, sim.rolled);
  check('by a table the simulator\'s bots are put under the spell at 1070 m and fly it as the son: to its balcony at about 1250 m', sim.played.spells >= 5 && sim.played.done >= sim.played.spells - 1 && sim.played.ended <= 1 && /^the witch's spells: \d+ cast/.test(sim.played.text) && /the son \d/.test(sim.played.text) && sim.played.at.some((h) => h >= 1240 && h <= 1256), sim.played);
  check('a kid\'s bot flies it too (a flight begun after a room on the way may be cut short by this run\'s cap)', sim.kid.spells >= 3 && sim.kid.done + sim.kid.cut >= sim.kid.spells - 1 && sim.kid.done >= 3, sim.kid);
  check('`spells: { on: false }`: the tower without them, and the report says nothing of them', sim.off.spells === 0 && sim.off.text === '', sim.off);
  check('a bot that climbs as Lord Springalot is under none', sim.lord.spells === 0, sim.lord);
  await page.close();
}

check('no errors on the way', errors.length === 0, errors.slice(0, 5));
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
