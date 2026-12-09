// The witch's spell, the son to the rescue (web/src/spells.js SPELLS, spellAt, Chase; level.js spellDue,
// spellEnd, planSpell, makeSpellRow, passTop, topGuess; world.js beginSpell, spellRoof, endSpell, giveTop,
// climber; finale.js `spell`, `rescue`, SON, SON_LINES; player.js land; hud.js; main.js keepTops; web/dev/sim.js),
// in the browser.
// The rule: a spell is cast at every second of Rapunzel's balconies on the way from the second on (at about
// 620, 1610 and 2960 m), never at the first; none with SPELLS.on false, one at every balcony with `force`. The
// spells take turns (SPELLS.order: the frog, the son, the frog): the frog has a check of its own (frog.mjs), and
// this one, the son's and the frame's, has the son at every balcony where one is due (`order` set to him alone).
// The plan, built ahead on fixed seeds from the lawn to 3200 m, with the spells and without: her six balconies
// on the way stand where they stood, and after the second, the fourth and the sixth comes a balcony of the
// spell's own, where the next stretch's rest begins (60 to 150 m on). Between the two the chase: rows no
// further apart than a missed flight allows and beyond a bounce on average, every third a floor across the
// width counted down from the last, the others one long perch at a side, the sides in turn; nothing else to
// stand on, no door, no power-up, nobody but crows and those not before the fifth row; suns along the way.
// What is said of her height is the spell's balcony while the chase lasts, and the next one's after it.
// Then the world stepped by hand: the scene in which it is cast (her trick is the bubble, her word the
// spell's, the bubble goes up out of the picture with the tower's top, the prince calls, his son comes up on
// his rocket), and the round after it: Lord Springalot climbs, the HUD has his head and his rocket, a card (up once his word is said)
// says what the rocket is for until he has burned it, a landing fills his tank, the bubble with the prince
// waits over a row and floats on to the next when he has come up to it, one station at a time, and at the end
// it hangs by Rapunzel's roof; a floor has a heart when he is missing one; a fall costs a life and the good
// fairy brings the son back. The scene at the chase's end (he lands on the balcony, his rocket takes him up to
// the bubble, it bursts, father and son on the balcony; her hearts and suns, no life; the son says goodbye and
// is off; the witch's trick is not the bubble) and the round after it: the prince climbs again, nothing of the
// spell is left, her next balcony is the one that was due. The counts: she is reached each time, and the
// balconies on the way are counted apart for the picture's stars. A tap skips both scenes. And who has none:
// ?spell=0, Lord Springalot himself, ?flow=0, a tower's stage; ?spell=son casts it at the first balcony. The
// simulator: the bots climb the chase as the son, and the report says so. Pictures.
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
// (`own`: the spells in the game's own order; otherwise the son wherever one is due, which is asked at the landing)
const start = async (page, own = false) => {
  await begin(page);
  await page.evaluate(async (own) => {
    const g = window.game;
    g.heldUpdate = g.update; g.update = () => {};
    { const L = g.world.level; if (L.cutPlan) L.cutDone(); if (L.flockPlan) L.flockDone(); L.flockNext = false; L.nextCutY = L.nextFlockY = Infinity; }
    window.step = (n = 1) => { for (let i = 0; i < n; i++) g.heldUpdate.call(g, 1 / 60); };
    const [flow, finale, spells, player] = await Promise.all([import('/src/flow.js'), import('/src/finale.js'), import('/src/spells.js'), import('/src/player.js')]);
    window.M = { FLOW: flow.FLOW, AGAIN: finale.AGAIN, SON: finale.SON, SON_LINES: finale.SON_LINES, SPELLS: spells.SPELLS, spellAt: spells.spellAt, FIGURES: player.FIGURES };
    if (!own) window.M.SPELLS.order = ['son'];
    window.toasts = []; { const w = g.world, say = w.toast; w.toast = function (text, ...more) { window.toasts.push(text); return say.call(this, text, ...more); }; }      // (what the round says, written down)
    window.texts = () => { g.draw(); const out = []; for (const L of g.gfx.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) out.push(t.text); return out; };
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
    // he comes down on her balcony: the scene
    window.toBalcony = () => {
      const w = g.world, b = w.level.top.end.door;
      window.put(b.x + 40, b.y + 60, -300);
      let n = 0; while (!g.scene && n++ < 120) window.step(1);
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
    // up the rest of the chase, row by row, to the floor under her balcony
    window.toEnd = () => {
      const w = g.world, rows = w.level.spell.rows;
      for (let k = 0; k < rows.length - 1; k++) { if (rows[k].y < w.player.y + 60) continue; window.onRow(k, 0); window.step(20); }
      w.level.generateUpTo(rows[rows.length - 1].y + 1600);
      window.toFloor();
    };
    // the scene to its end
    window.sceneOut = (most = 1500) => { let n = 0; while (g.scene && n++ < most) window.step(1); return !g.scene; };
    // he comes down on row `k` of the chase (level.js planSpell), `dx` beside its middle
    window.onRow = (k, dx = 0) => {
      const w = g.world, row = w.level.spell.rows[k];
      w.level.generateUpTo(row.y + 1600);
      const p = w.platforms.filter((q) => q.landable && Math.abs(q.y - row.y) < 16).sort((a, c) => Math.abs(a.x - row.x) - Math.abs(c.x - row.x))[0];
      window.put(Math.max(p.left + 30, Math.min(p.right - 30, (row.floor ? 0 : p.x) + dx)), p.y + 40);
      w.enemies.length = 0;
      let n = 0; while (!w.player.landedOn && n++ < 40) window.step(1);
      return !!w.player.landedOn && Math.abs(w.player.landedOn.y - row.y) < 30;
    };
  }, own);
};
const shot = async (page, name) => { await page.evaluate(() => window.game.draw()); await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/spell_${name}.png` }); };
const m = (px) => Math.round(px / 100);
const CYCLE = 9000, REST = 7500;

// --- the rule ---
const first = await open('at=20&weather=clear');
await start(first, true);
{
  const r = await first.evaluate(() => {
    const { SPELLS, spellAt } = window.M, at = () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(spellAt);
    const as = at(); SPELLS.on = false; const off = at(); SPELLS.on = true; SPELLS.force = 'son'; const forced = at(); SPELLS.force = null;
    const was = SPELLS.order; SPELLS.order = ['son']; const one = at(); SPELLS.order = was;
    return { as, off, forced, one, order: SPELLS.order, son: { who: SPELLS.son.who, trick: SPELLS.son.trick, row: SPELLS.son.row, life: SPELLS.son.life, refill: SPELLS.son.refill } };
  });
  check('a spell is cast at every second of her balconies from the second on, never at the first', r.as.every((k, i) => !!k === (i % 2 === 1)), r.as);
  check('the spells take turns, the frog first: the frog, the son, the frog, the son', JSON.stringify(r.order) === JSON.stringify(['frog', 'son']) && [1, 3, 5, 7, 9].map((i) => r.as[i]).join() === 'frog,son,frog,son,frog', { order: r.order, as: r.as });
  check('with the son alone in the order (as this check has it from here on) it is his every time', r.one.every((k, i) => k === (i % 2 === 1 ? 'son' : null)), r.one);
  check('none with the spells off, one at every balcony when forced', r.off.every((k) => k === null) && r.forced.every((k) => k === 'son'), { off: r.off, forced: r.forced });
  check('the son\'s spell: Lord Springalot climbs, after the bubble; its rows just beyond a bounce (648 px) and within what a missed flight allows (714 px)', r.son.who === 'lord' && r.son.trick === 'bubble' && r.son.row > 648 && r.son.row + 12 < 714 && r.son.refill >= 3, r.son);
}

// --- the plan ---
// The endless tower from the lawn to `top` px on `N` seeds, outside all the way: up to each of her balconies,
// onto it, on the floor again, and on; with the spells (`on`) or without.
const walk = (page, N, top, on) => page.evaluate(({ N, top, on }) => {
  const w = window.game.world, L = w.level, pl = w.player, F = window.M.FLOW.top, out = [], order = window.M.SPELLS.order;
  window.M.SPELLS.on = on; window.M.SPELLS.order = ['son'];
  const cam = (y) => { w.cam.y = y; w.cam.target = y; w.cam.maxY = y; };
  for (let seed = 1; seed <= N; seed++) {
    w.reset(seed, 'outside');
    L.nextFlockY = L.nextCutY = Infinity;
    const tops = [];
    let head = 2000;
    for (;;) {
      const tp = L.top;
      if (!tp) break;
      const sp = L.spell ? { from: L.spell.from, to: L.spell.to, rows: L.spell.rows.map((r) => ({ y: r.y, floor: r.floor, side: r.side })) } : null;
      const guess = L.topGuess(), goal = w.topGoalM;
      while (!tp.end && head < top) { head += 500; cam(head - 1500); L.generateUpTo(head); }
      if (!tp.end) break;
      const E = tp.end, r = { i: tp.i, extra: tp.extra || null, due: tp.due, floorY: E.floorY, doorY: E.door.y, door: E.door.kind, doorX: Math.round(E.door.x), guess, goal, cast: L.spellDue(),
        above: w.platforms.filter((q) => q.y > E.door.y + 40).length, under: w.platforms.filter((q) => Math.abs(q.y - E.floorY) < 40 && q.under).length, cap: w.cam.cap != null };
      if (sp) {
        const P = w.platforms.filter((q) => q.y > sp.from + 100 && q.y < E.door.y - 40);
        r.chase = { from: sp.from, to: sp.to,
          rows: sp.rows.map((row) => { const at = P.filter((q) => Math.abs(q.y - row.y) < 16); return { y: row.y, floor: row.floor, side: row.side, kinds: at.map((q) => q.kind).sort().join('+'), left: Math.round(Math.min(...at.map((q) => q.left))), right: Math.round(Math.max(...at.map((q) => q.right))), frail: at.some((q) => q.crumbles || q.def.crumble || q.small) }; }),
          strays: P.filter((q) => !sp.rows.some((row) => Math.abs(q.y - row.y) < 16)).map((q) => q.kind),
          who: w.enemies.filter((e) => e.y > sp.from + 100).map((e) => ({ kind: e.kind, y: Math.round(e.y) })),
          suns: w.pickups.filter((k) => k.kind === 'sun' && k.y > sp.from + 100 && k.y < sp.to).length,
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
  window.M.SPELLS.on = true; window.M.SPELLS.order = order;
  w.reset(1, 'outside');
  return out;
}, { N, top, on });

const N = 6, TOP = 320000;
{
  const plain = await walk(first, N, TOP, false), cast = await walk(first, N, TOP, true);
  const own = cast.map((s) => s.tops.filter((t) => !t.extra)), extra = cast.map((s) => s.tops.filter((t) => t.extra));
  check('without the spells her balcony stands six times on the way, as it did', plain.every((s) => s.tops.length === 6 && s.tops.every((t, i) => t.i === i && !t.extra && !t.cast && !t.chase)), plain.map((s) => s.tops.map((t) => m(t.floorY))));
  check('with them: nine times, the six on the way and three of the spell\'s own', cast.every((s) => s.tops.length === 9) && own.every((o) => o.length === 6 && o.every((t, i) => t.i === i)) && extra.every((x) => x.length === 3 && x.every((t) => t.extra === 'son')),
    cast.map((s) => s.tops.map((t) => `${m(t.floorY)}${t.extra ? '*' : ''}`).join(' ')));
  check('the order: the spell\'s balcony follows the second, the fourth and the sixth', cast.every((s) => s.tops.map((t) => (t.extra ? 'x' : t.i)).join('') === '01x23x45x'), cast[0].tops.map((t) => (t.extra ? 'x' : t.i)).join(''));
  check('her six balconies on the way stand where they stood: each on the same rest\'s floor as without the spells',
    own.every((o, s) => o.every((t, i) => Math.floor((t.floorY - REST) / CYCLE) === Math.floor((plain[s].tops[i].floorY - REST) / CYCLE) && Math.abs(t.floorY - plain[s].tops[i].floorY) < 800)),
    own.map((o, s) => o.map((t, i) => t.floorY - plain[s].tops[i].floorY)));
  check('a spell is due at the second, the fourth and the sixth of them, and at no other', own.every((o) => o.every((t, i) => (t.cast === 'son') === (i % 2 === 1))) && extra.every((x) => x.every((t) => !t.cast)), own[0].map((t) => t.cast));
  const chases = extra.flatMap((x) => x.map((t) => t.chase)), xs = extra.flat();
  check('the chase begins on the floor under the balcony the spell was cast at and ends where the next stretch\'s rest begins, 60 to 150 m on',
    xs.every((t) => t.chase && t.chase.to % CYCLE === REST && t.chase.to - t.chase.from >= 6000 && t.chase.to - t.chase.from < 15000 && t.floorY === t.chase.to) && cast.every((s) => s.tops.every((t, k) => !t.extra || Math.abs(t.chase.from - s.tops[k - 1].floorY) < 2)),
    xs.map((t) => [m(t.chase.from), m(t.chase.to)]));
  const gaps = chases.flatMap((c) => c.rows.map((r, k) => r.y - (k ? c.rows[k - 1].y : c.from)));
  check('its rows are no further apart than a missed flight allows (714 px), and beyond a bounce (648 px) but for a few', Math.max(...gaps) <= 712 && Math.min(...gaps) > 600 && gaps.filter((d) => d > 648).length > gaps.length * 0.9, { n: gaps.length, min: Math.round(Math.min(...gaps)), max: Math.round(Math.max(...gaps)), mean: Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) });
  check('every third row is a floor, counted down from the last; the last is the floor under her balcony', chases.every((c) => c.rows.every((r, k) => r.floor === ((c.rows.length - 1 - k) % 3 === 0))) && xs.every((t) => t.under >= 2), chases[0].rows.map((r) => (r.floor ? 'F' : r.side < 0 ? 'L' : 'R')).join(''));
  const floors = chases.flatMap((c) => c.rows.filter((r) => r.floor)), perches = chases.flatMap((c) => c.rows.filter((r) => !r.floor));
  check('a floor goes across the width: two long branches under the trees\' end, three clouds above', floors.every((r) => r.left < -280 && r.right > 280 && (r.kinds === 'branchL+branchR' || r.kinds === 'cloud+cloud+cloud')), [...new Set(floors.map((r) => r.kinds))]);
  check('the other rows are one long perch at a side, the sides in turn', perches.every((r) => (r.kinds === 'branchL' || r.kinds === 'branchR' || r.kinds === 'cloud') && r.right - r.left > 250 && (r.side < 0 ? r.left < -150 : r.right > 150)) && chases.every((c) => { const s = c.rows.filter((r) => !r.floor).map((r) => r.side); return s.every((v, k) => !k || v === -s[k - 1]); }),
    { kinds: [...new Set(perches.map((r) => r.kinds))], narrowest: Math.round(Math.min(...perches.map((r) => r.right - r.left))) });
  check('nothing else to stand on in a chase: no ribbon, no door, nothing small and nothing that crumbles', chases.every((c) => c.strays.length === 0 && c.rows.every((r) => !r.frail)), chases.map((c) => c.strays));
  check('nobody in it but crows, none before the fifth row and none by its end', chases.every((c) => c.who.every((e) => e.kind === 'crow' && e.y > c.rows[4].y && e.y < c.to - 600)) && chases.some((c) => c.who.length > 0), chases.map((c) => c.who.length));
  check('suns along the way from row to row, and nothing else to pick up (no power-up, no heart for whoever has three)', chases.every((c) => c.suns >= (c.rows.length - 2) * 5 && c.picks.join() === 'sun'), chases.map((c) => [c.suns, c.picks.join()]));
  check('her balcony stands over the chase\'s last floor in the middle, nothing above it, the picture kept', xs.every((t) => t.door === 'bower' && Math.abs(t.doorX) < 4 && t.doorY - t.floorY > 150 && t.doorY - t.floorY < 420 && t.above === 0 && t.cap), xs.map((t) => t.doorY - t.floorY));
  check('at the balcony it is cast at, the next height said is the spell\'s balcony; after the chase, the one that was due',
    cast.every((s) => s.tops.every((t, k) => (!t.cast || (t.after.spell === 'son' && t.after.who === 'lord' && t.after.plan && t.after.next.extra === 'son' && Math.abs(t.after.goal - m(s.tops[k + 1].doorY)) <= 1))
      && (!t.extra || (t.after.spell === null && t.after.who === 'prince' && !t.after.plan && !t.after.next.extra && t.after.next.i === s.tops[k - 1].i + 1)))),
    cast[0].tops.map((t) => [t.cast || t.extra || '-', t.after.who, t.after.goal]));
  check('no door right above a balcony, cast or not', cast.every((s) => s.tops.every((t) => t.after.gate >= 2000)), cast[0].tops.map((t) => Math.round(t.after.gate)));
}
await first.close();

// --- the round, stepped by hand ---
const state = (page) => page.evaluate(() => {
  const g = window.game, w = g.world, pl = w.player, sp = w.spell, L = w.level, s = g.scene;
  return { mode: g.mode, scene: s ? { spell: s.spell, rescue: s.rescue, trick: s.trick, word: s.word, t: +s.t.toFixed(2), P: { x: Math.round(s.prince.x), u: Math.round(s.prince.u), bubble: s.prince.bubble, knock: !!s.prince.knock }, S: { form: s.son.form, x: Math.round(s.son.x), u: Math.round(s.son.u), burn: s.son.burn } } : null,
    who: pl.fig.art, climber: w.climber, rocket: !!pl.fig.rocket, y: Math.round(pl.y), boost: +pl.boost.toFixed(2), hearts: pl.hearts, lives: w.lives, suns: w.suns, tops: w.tops, way: w.topsWay,
    spell: sp ? { kind: sp.kind, at: sp.at, n: sp.stations.length, x: Math.round(sp.x), y: Math.round(sp.y), line: sp.line && sp.line.text, card: sp.card.state, hidden: sp.hidden } : null,
    plan: L.spell ? { from: Math.round(L.spell.from), to: L.spell.to, n: L.spell.rows.length } : null,
    top: L.top ? { i: L.top.i, extra: L.top.extra || null, due: Math.round(L.top.due), end: !!L.top.end } : null,
    due: L.spellDue(), goal: w.topGoalM, hint: w.hint, tip: w.tip, gift: w.topGift, held: w.held, weather: w.weatherKind ? w.weatherKind() : null };
});
{
  // (under her second balcony, having reached her once: the game's own rule casts one here; `start` makes it the son's)
  const page = await open('at=600&weather=clear&reached=1');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const before = await state(page);
  check('under her second balcony the prince climbs, and a spell is due there', before.who === 'prince' && before.climber === 'prince' && before.due === 'son' && before.top.i === 1 && !before.top.extra && before.spell === null, { who: before.who, due: before.due, top: before.top });
  await shot(page, 'balcony');
  const landed = await page.evaluate(() => window.toBalcony());
  const s0 = await state(page);
  check('the landing begins the scene in which it is cast: her trick is the bubble, her word the spell\'s', landed && s0.scene && s0.scene.spell === 'son' && !s0.scene.rescue && s0.scene.trick === 'bubble' && s0.tops === 2 && s0.gift && s0.gift.life === 1,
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
  check('the lives and the hearts are his father\'s; Rapunzel gave a life as at any balcony on the way', a.lives === before.lives + 1 && a.hearts === 3 && a.tops === 2, { lives: [before.lives, a.lives], hearts: a.hearts, tops: a.tops });
  const hello = await page.evaluate(() => window.M.SPELLS.son.hello), word = await page.evaluate(() => { const q = window.game.world.said; return q && q.text; });
  check('it is said who comes, and he has a word; the card is not up yet', texts.includes(await page.evaluate(() => window.M.SPELLS.son.toast)) && hello.includes(word) && a.spell.card === 'wait' && a.tip === null && a.hint === null && !texts.includes('ROCKET'),
    { word, card: a.spell.card, tip: a.tip, hint: a.hint, texts: texts.filter((t) => /ROCKET|hold|rescue|rocket/i.test(t)) });
  check('the HUD\'s line is the spell\'s balcony, 60 to 150 m up', a.goal > m(a.plan.from) + 55 && a.goal < m(a.plan.from) + 160 && texts.includes(`Rapunzel ${a.goal} m`), { goal: a.goal, from: m(a.plan.from) });
  const st = await page.evaluate(() => window.game.world.spell.stations.map((s) => ({ x: Math.round(s.x), y: Math.round(s.y), floor: Math.round(s.floor) })));
  const floorsY = await page.evaluate(() => window.game.world.level.spell.rows.filter((r, k, all) => (r.floor || !k) && k < all.length - 1).map((r) => Math.round(r.y)));
  check('the bubble\'s stations: over the chase\'s first row and over each of its floors, at a side, and one at the end', st.length === floorsY.length + 1 && floorsY.every((y, k) => st[k].floor === y && st[k].y - y > 300 && st[k].y - y < 650 && Math.abs(st[k].x) > 100), { st, floorsY });
  check('it waits over the first row, the prince in it, while his son is still below', a.spell.at === 0 && Math.abs(a.spell.y - st[0].y) < 30, a.spell);
  await page.evaluate(() => window.step(8));
  await shot(page, 'chase_start');
  // the card: up once his word is said, until he has burned the rocket for a moment
  const after = await page.evaluate(() => window.M.SPELLS.son.card.after);
  await page.evaluate((n) => window.step(n), Math.round(after * 60));
  const carded = await state(page), cardTexts = await page.evaluate(() => window.texts());
  check(`after ${after} s the card says what the rocket is for, with the boost\'s picture and "hold"; his word is over, the bubble still waits`, carded.tip && carded.tip.kind === 'rocket' && carded.tip.state === 'show' && carded.hint === 'boost' && cardTexts.includes('ROCKET') && cardTexts.some((t) => /^hold/.test(t)) && !cardTexts.includes(word) && carded.spell.at === 0,
    { tip: carded.tip, hint: carded.hint, at: carded.spell.at, texts: cardTexts.filter((t) => /ROCKET|hold|rescue|rocket|Dad|this/i.test(t)) });
  await shot(page, 'chase_card');
  await page.evaluate(() => { const pl = window.game.world.player; let n = 0; while (!(pl.vy > 200 && pl.vy < 1400) && n++ < 200) window.step(1); });
  await page.keyboard.down('Space');
  await page.evaluate(() => window.step(34));
  const burned = await state(page), cheer = await page.evaluate(() => window.texts());
  await page.keyboard.up('Space');
  await shot(page, 'chase_rocket');
  await page.evaluate(() => window.step(90));
  const later = await state(page);
  check('held, the boost is his rocket: it burns the tank, and the card says "That\'s it!" and goes', burned.boost < 2.6 && burned.tip && burned.tip.state === 'cheer' && cheer.includes('That\'s it!') && burned.hint === null && later.tip === null, { boost: burned.boost, tip: burned.tip, later: later.tip });
  // a landing fills the tank (on the lowest row of the chase that is still in the picture)
  const rows = await page.evaluate(() => window.game.world.level.spell.rows.map((r) => ({ y: r.y, floor: r.floor })));
  const k0 = await page.evaluate(() => { const w = window.game.world; return w.level.spell.rows.findIndex((r) => r.y > w.cam.y + 40 && w.platforms.some((q) => q.landable && Math.abs(q.y - r.y) < 16)); });
  const tank = await page.evaluate((k) => { const pl = window.game.world.player; pl.boost = 0.2; const ok = window.onRow(k); return { k, ok, boost: pl.boost }; }, k0);
  check('a landing in the chase fills his tank', k0 >= 0 && k0 <= 2 && tank.ok && tank.boost === 3, tank);
  // the bubble: a moment after he has come up to the row it waits over, it floats on to the next station
  await page.evaluate(() => window.step(8));
  await shot(page, 'chase_bubble');
  await page.evaluate(() => window.step(50));
  const b1 = await state(page);
  check('a moment after he has come up to the first row the bubble floats on to the next station, one and no more, and the prince calls from it', b1.spell.at === 1 && b1.spell.y > st[0].y + 60, b1.spell);
  await shot(page, 'chase_away');
  // from row to row: a floor, the perches, no further than one station a landing
  const trail = [];
  for (let k = k0 + 1; k < rows.length - 1; k++) {
    const ok = await page.evaluate((k) => window.onRow(k, k % 2 ? 40 : -40), k);
    await page.evaluate(() => window.step(46));
    const s = await state(page);
    trail.push({ k, ok, at: s.spell.at, boost: s.boost, who: s.who });
    if (k === 3 || k === 5) await shot(page, `chase_row${k}`);
  }
  check('from row to row he is the son with a full tank, and the bubble keeps ahead of him, a station at a time', trail.every((t) => t.ok && t.who === 'lord' && t.boost === 3) && trail.every((t, i) => t.at >= (i ? trail[i - 1].at : 1) && t.at <= (i ? trail[i - 1].at : 1) + 1) && trail[trail.length - 1].at === st.length - 1, trail.map((t) => t.at));
  // a fall costs a life, and the good fairy brings the son back
  const livesWas = (await state(page)).lives;
  await page.evaluate(() => { const w = window.game.world; w.player.invuln = 0; window.put(-300, w.cam.y - 260, -900); let n = 0; while (!w.held && n++ < 400) window.step(1); window.step(60); });
  const fell = await state(page);
  check('a fall in the chase costs a life, and the good fairy brings back the son, not the prince', fell.held && fell.lives === livesWas - 1 && fell.who === 'lord' && fell.spell && fell.spell.kind === 'son', { held: fell.held, lives: [livesWas, fell.lives], who: fell.who });
  await shot(page, 'chase_fairy');
  await page.evaluate(() => { const w = window.game.world; let n = 0; while (!w.fairyWaits && n++ < 900) window.step(1); window.step(20); w.input.boostQueued = 1; window.step(30); });      // (the boost's key, or its button, once her bubble waits)
  const on = await state(page);
  check('his boost takes him on', !on.held && on.who === 'lord', { held: on.held });
  // the chase's end: her balcony, the bubble by its roof
  await page.evaluate(() => window.toEnd());
  const end = await state(page), endTexts = await page.evaluate(() => window.toasts);
  const roof = await page.evaluate(() => { const w = window.game.world, b = w.level.top.end.door, s = w.spell.stations[w.spell.stations.length - 1], R = window.M.SPELLS.son.bubble.roof; return { dx: Math.round(Math.abs(s.x - b.x)), dy: Math.round(s.y - b.y), R, bx: Math.round(Math.abs(w.spell.x - b.x)), by: Math.round(w.spell.y - b.y) }; });
  check('at the chase\'s end her balcony stands, and the bubble hangs by its roof and waits', end.top.end && end.top.extra === 'son' && end.spell.at === end.spell.n - 1 && roof.dx === roof.R[0] && roof.dy === roof.R[1] && Math.abs(roof.bx - roof.R[0]) < 40 && Math.abs(roof.by - roof.R[1]) < 60, { top: end.top, roof });
  check('"To Rapunzel!" is said there too', endTexts.includes('To Rapunzel!'), endTexts.filter((t) => /Rapunzel/.test(t)));
  await shot(page, 'chase_end');
  // the rescue
  const sunsWas = end.suns;
  const landed2 = await page.evaluate(() => window.toBalcony());
  const r0 = await state(page);
  check('his landing on her balcony begins the rescue: the prince in the bubble by the roof, the witch\'s trick another one', landed2 && r0.scene && r0.scene.rescue === 'son' && !r0.scene.spell && r0.scene.trick !== 'bubble' && r0.scene.P.bubble === 1 && r0.scene.P.knock && r0.scene.P.u > 200 && r0.spell.hidden,
    { scene: r0.scene && { rescue: r0.scene.rescue, trick: r0.scene.trick, P: r0.scene.P }, hidden: r0.spell && r0.spell.hidden });
  check('Rapunzel is reached: her hearts and suns, and no life at this one', r0.tops === 3 && r0.way === 1 && r0.gift && r0.gift.life === 0 && r0.gift.suns > 0 && r0.suns === sunsWas + r0.gift.suns && r0.lives === on.lives && r0.hearts === 3, { tops: r0.tops, way: r0.way, gift: r0.gift, lives: [on.lives, r0.lives], suns: [sunsWas, r0.suns], hearts: r0.hearts });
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
  check('her next balcony is the one that was due, her third on the way at about 1070 m; no spell is due there', z.top.i === 2 && !z.top.extra && z.goal > 1040 && z.goal < 1090 && zTexts.includes(`Rapunzel ${z.goal} m`), { top: z.top, goal: z.goal });
  check('the counts: reached three times in this climb, two of her balconies on the way', z.tops === 3 && z.way === 1, { tops: z.tops, way: z.way });
  await shot(page, 'after');
  await page.close();
}

// --- a heart on a floor, a tap that skips, the first balcony forced ---
{
  const page = await open('at=240&weather=clear&spell=son');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  check('?spell=son: the spell is due at her first balcony too', due.due === 'son' && due.top.i === 0, { due: due.due, top: due.top });
  await page.evaluate(() => { window.toBalcony(); window.step(90); });
  await page.keyboard.press('Space');
  const t0 = await page.evaluate(() => window.game.scene && window.game.scene.t);
  const out = await page.evaluate(() => { let n = 0; while (window.game.scene && n++ < 120) window.step(1); return { out: !window.game.scene, n }; });
  const a = await state(page);
  check('a tap skips the scene in which it is cast, and the son climbs all the same', out.out && out.n < 100 && a.who === 'lord' && a.spell && a.boost === 3, { t0, out, who: a.who });
  // he is missing a heart: the next floor that is built has one, on the side away from the perch above it
  const heart = await page.evaluate(() => {
    const w = window.game.world, L = w.level, pl = w.player;
    pl.hearts = 2;
    const rows = L.spell.rows, k = rows.findIndex((r, i) => r.floor && i >= L.spell.i && i < rows.length - 1);
    const was = w.pickups.filter((p) => p.pad).length;
    L.generateUpTo(rows[k].y + 400);
    const h = w.pickups.filter((p) => p.pad && Math.abs(p.y - rows[k].y) < 200);
    return { k, was, n: h.length, x: h[0] && Math.round(h[0].x), kind: h[0] && h[0].kind, next: rows[k + 1].side, pads: w.platforms.filter((q) => q.pad && Math.abs(q.y - rows[k].y) < 16).length };
  });
  check('a floor of the chase has a heart for whoever is missing one, on the side away from the perch above it', heart.k > 0 && heart.was === 0 && heart.n === 1 && heart.kind === 'heart' && Math.sign(heart.x) === -heart.next && heart.pads >= 2, heart);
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
  const page = await open('at=600&weather=clear&reached=1&spell=0');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  await page.evaluate(() => window.toBalcony());
  const s = await state(page);
  await page.evaluate(() => window.sceneOut());
  const a = await state(page);
  check('?spell=0: no spell at her second balcony; the scene as ever, and the prince climbs on', due.due === null && s.scene && !s.scene.spell && !s.scene.rescue && a.who === 'prince' && a.spell === null && a.plan === null && a.top.i === 2, { due: due.due, who: a.who, top: a.top });
  await page.close();
}
{
  const page = await open('at=600&weather=clear&reached=1&who=lord');
  await start(page);
  await page.evaluate(() => { window.climb(); window.step(30); });
  const due = await state(page);
  check('Lord Springalot himself has none: nobody to come for him', due.who === 'lord' && due.due === null, { who: due.who, due: due.due });
  await page.close();
}
{
  const page = await open('place=outside&at=600&flow=0');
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
  const sim = await page.evaluate(() => {
    const run = (o) => { const r = window.runSims({ runs: 6, skill: 'good', policy: 'bold', cap: 760, seedBase: 1, startM: 560, lives: 3, ...o }); return { spells: r.spells, done: r.spellsDone, fairy: r.spellFairy, ended: r.endedInSpell, tops: r.tops, at: r.topAt, text: (window.formatReport(r).split('\n').find((l) => /^the witch's spells/.test(l)) || '').slice(0, 90) }; };
    return { played: run({ tune: { spells: { order: ['son'] } } }), off: run({ tune: { spells: { on: false } } }), lord: run({ who: 'lord' }) };
  });
  check('the simulator\'s bots are put under the spell at 620 m and climb the chase as the son: to its balcony at about 705 m', sim.played.spells >= 5 && sim.played.done >= sim.played.spells - 1 && sim.played.ended <= 1 && /^the witch's spells: \d+ cast/.test(sim.played.text) && sim.played.at.some((h) => h >= 700 && h <= 712), sim.played);
  check('`spells: { on: false }`: the tower without them, and the report says nothing of them', sim.off.spells === 0 && sim.off.text === '', sim.off);
  check('a bot that climbs as Lord Springalot is under none', sim.lord.spells === 0, sim.lord);
  await page.close();
}

check('no errors on the way', errors.length === 0, errors.slice(0, 5));
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
