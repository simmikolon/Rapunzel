// The witch's fourth spell, the squirrel in the hollow tree (web/src/spells.js SPELLS.squirrel; hollow.js Hollow;
// level.js planHollow, makeSpellRow; player.js FIGURES.squirrel, updateRunner, leapTo; world.js beginSpell,
// drawHollow, fairySpot, `walls`; finale.js `spell`, `rescue`, ACORN, ACORN_LINES, acornTop, acornBack,
// squirrelRescue; art/hollow.js; hud.js; web/dev/sim.js leapUp), in the browser.
// A table in the roll's place (a climb rolls which spell is cast where since 2026-12-11, spell.mjs; this check sets
// the table of old, Simon's order of 2026-12-10): the squirrel at her second balcony, the son at her third, the frog
// at her fourth, the fairy at her sixth; forced, it is cast where trees stand, her first five balconies, and not at her sixth, above them. The numbers: the squirrel is a runner, 96 px high, the shaft 384
// px wide. The art: the squirrel on a wall, in a leap, on its haunches, the acorn he is (small and big), the nut.
// The plan, built ahead on fixed seeds with the spell forced: at her first balcony it is cast, a balcony of its own
// after it; the tree 130 m at the least; what sits on its walls from the lowest: stag beetles first (four that sit
// still), a woodpecker not in the first eighth, resin not in the first quarter, never two woodpeckers or two
// patches of resin running; from a thing's top to the next one's underside 280 px at the least; three owls at
// the top, the first awake, one asleep; every thing has a wall to pass it on (the owl awake: said when it flies);
// rows of three acorns across the middle, each where a leap takes it: one that is due lies in the window in which
// that leap is safe; two hearts at the most; nothing of the tower's in there, no platform, nobody, nothing to take.
// Then stepped by hand: the scene in which it is cast (her word, the acorn on the rail, the squirrel out of the
// trees, "Mine!", it has him, off the rail, down on the floor, the run for its tree) and the round after it: the
// squirrel at the foot of a wall, in its tree, the picture lower, the HUD's word "leap", the card LEAP, the music's
// mood its own (music.js `hollow`) and the tower's again after it; it runs up
// by itself and steering moves nothing; a press is the leap to the other wall, in 0.3 s, and it climbs on in it; a
// press at the leap's end is the next leap, one earlier is none; a side newly held is a leap, held on it is none;
// it cannot fall; a beetle costs a heart and throws it across, and nothing more for a moment; passed on the other
// wall it costs none; the woodpecker's hole is harmless, it knocks when the squirrel is near, then the beak is
// through and costs a heart; resin holds it, three presses tear it free, and left alone the woodpecker's beak
// comes; a leap through a row of acorns takes all three, a sun each; where a heart is missing the middle one of a
// heart's row is one; an owl awake hoots, makes for the wall the squirrel is on, and the other wall is the way
// past; an owl asleep stays where it is; the last heart: the good fairy's bubble waits in the shaft, the boost is
// a leap out of it; at the top the picture goes over into light and the squirrel is on Rapunzel's balcony.
// The scene at the end: the squirrel over the rail with the acorn, Rapunzel sees the crown, holds out a nut, the
// trade, the prince, the squirrel off with its nut; the witch's trick is one of her five. Then the prince climbs
// again: all his hearts, no life, the picture as ever. A tap skips both scenes. ?spell=0: none. A climb as it
// comes: none at her first balcony; by the table the squirrel's at her second. The simulator: the bots leap up the
// tree, the report names the squirrel, and by the table they meet it at her second balcony. Pictures.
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
// (Which spell is cast at which of her balconies is a climb's roll now, spell.mjs. For what is said of a table this
// check sets the one of old, in which the squirrel's is cast at her second balcony.)
const TABLE = [null, 'squirrel', 'son', 'frog', null, 'fairy'];
const start = async (page, table = TABLE) => {
  await begin(page);
  await page.evaluate(async (table) => {
    const g = window.game;
    g.heldUpdate = g.update; g.update = () => {};
    { const L = g.world.level; if (L.cutPlan) L.cutDone(); if (L.flockPlan) L.flockDone(); L.flockNext = false; L.nextCutY = L.nextFlockY = Infinity; }
    window.step = (n = 1) => { for (let i = 0; i < n; i++) g.heldUpdate.call(g, 1 / 60); };
    const [flow, finale, spells, player, config, music] = await Promise.all([import('/src/flow.js'), import('/src/finale.js'), import('/src/spells.js'), import('/src/player.js'), import('/src/config.js'), import('/src/music.js')]);
    window.M = { FLOW: flow.FLOW, ACORN: finale.ACORN, ACORN_LINES: finale.ACORN_LINES, SPELLS: spells.SPELLS, spellAt: spells.spellAt, FIGURES: player.FIGURES, C: config, moodOf: music.moodOf };
    window.toasts = []; { const w = g.world, say = w.toast; w.toast = function (text, ...more) { window.toasts.push(text); return say.call(this, text, ...more); }; }      // (what the round says, written down)
    window.hurts = []; { const w = g.world, hurt = w.onPlayerHurt; w.onPlayerHurt = function (pl, src) { window.hurts.push(src && src.kind); return hurt.call(this, pl, src); }; }
    window.texts = () => { g.draw(); const out = []; for (const L of g.gfx.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) out.push(t.text); return out; };
    window.put = (x, y, vy = -200) => { const pl = g.world.player; pl.landedOn = null; pl.setState('falling'); pl.x = x; pl.y = y; pl.prevY = y + 10; pl.vy = vy; pl.vx = 0; };
    // one frame of the round with what the player does in it: the boost pressed, a side held (as keys)
    window.frame = (press = false, axis = 0) => {
      const K = g.input.keys;
      K.delete('ArrowLeft'); K.delete('ArrowRight');
      if (axis) K.add(axis > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (press) g.input.boostQueued++;
      g.input.poll(1 / 60); window.step(1);
    };
    // up the tower by hand to the row under her balcony, nothing in his way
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
    window.toBalcony = () => { const w = g.world, b = w.level.top.end.door; window.put(b.x + 40, b.y + 60, -300); let n = 0; while (!g.scene && n++ < 300) window.step(1); return !!g.scene; };
    // the scene on to a time of its own
    window.to = (t) => { let n = 0; while (g.scene && g.scene.t < t && n++ < 3000) window.step(1); return g.scene ? g.scene.t : null; };
    // the squirrel at a height on a wall of its tree, nothing held, the picture with it
    window.at = (y, side) => { const w = g.world, pl = w.player, sp = w.spell, R = pl.run; R.side = side; R.leap = null; R.stuck = null; R.lift = 0; R.queued = false; R.held = false; pl.x = side * sp.K.at; pl.y = y; pl.prevY = y; pl.invuln = 0; w.cam.jumpTo(y - sp.K.offset); w.said = null; };
    window.sq = () => { const w = g.world, pl = w.player, R = pl.run, sp = w.spell; return { x: Math.round(pl.x), y: Math.round(pl.y), side: R && R.side, leap: !!(R && R.leap), stuck: !!(R && R.stuck), hearts: pl.hearts, lives: w.lives, suns: w.suns, invuln: +pl.invuln.toFixed(2), state: pl.state, inside: !!(sp && sp.inside) }; };
    spells.SPELLS.at = table;
  }, table);
};
const shot = async (page, name) => { await page.evaluate(() => window.game.draw()); await page.screenshot({ path: `${OUT}/squirrel-${name}.png` }); };

// --- the table, the numbers, the art ---
const first = await open('at=240&spell=squirrel');
await start(first);
{
  const r = await first.evaluate(() => {
    const { SPELLS, spellAt, FIGURES, C } = window.M, S = SPELLS.squirrel, A = window.game.art.hollow, size = (s) => [s.w / 4, s.h / 4];
    const forced = SPELLS.force; SPELLS.force = null;
    const table = [0, 1, 2, 3, 4, 5].map((i) => spellAt(i));
    SPELLS.force = forced;
    return { table, at: SPELLS.at, forced: [0, 1, 2].map((i) => spellAt(i)), who: S.who, trick: S.trick, forest: S.forest, life: S.life, min: S.min, half: S.hollow.half, at2: S.hollow.at,
      fig: { h: FIGURES.squirrel.h, runner: FIGURES.squirrel.runner, art: FIGURES.squirrel.art, rocket: FIGURES.squirrel.rocket }, W: C.W,
      art: { run: size(A.squirrel.runA), stuck: size(A.squirrel.stuck), leap: size(A.squirrel.leap), bound: size(A.squirrel.bound), sit: size(A.squirrel.sit.none), sits: Object.keys(A.squirrel.sit).sort().join(), life: !!A.life,
        prince: size(A.prince[0]), big: size(A.big[0]), bigs: A.big.length, acorn: size(A.acorn), walnut: size(A.walnut), wall: A.wall.length, back: A.back.length, bits: Object.keys(A.bits).length, far: Object.keys(A.far).length, beetle: size(A.beetle[0]), beak: size(A.beak[0]), resin: size(A.resin[0]), owl: size(A.owl[0]), owlFly: A.owlFly.length } };
  });
  check('by the table the check sets: the squirrel at her second balcony, the son at her third, the frog at her fourth, none at her fifth, the fairy at her sixth', r.table.join() === ',squirrel,son,frog,,fairy' && r.at.indexOf('squirrel') === 1, { table: r.table, at: r.at });
  check('?spell=squirrel casts it at every balcony where it may be', r.forced.join() === 'squirrel,squirrel,squirrel', r.forced);
  check('its numbers: the squirrel is who is played, the trick `acorn`, among the trees only, no life at its end, 130 m at the least; a shaft 384 px wide, the squirrel\'s middle 30 px from a wall', r.who === 'squirrel' && r.trick === 'acorn' && r.forest === true && r.life === false && r.min === 13000 && r.half === 192 && r.at2 === 162, r);
  check('the squirrel is a runner, 96 px high, with no rocket', r.fig.runner === true && r.fig.h === 96 && r.fig.art === 'hollow' && !r.fig.rocket, r.fig);
  check('the art: on a wall 24 x 30 art px (two steps and stuck), in a leap 34 x 18 (with him and without), on its haunches 26 x 24 (three), a head for the lives; the acorn he is 12 x 16 and, for the scenes, 18 x 24; an acorn 7 x 10, the nut 9 x 9; four walls, four backs, thirteen pieces for the walls\' faces and ten for the back, the beetle, the beak, the resin, the owl and its flight',
    r.art.run.join() === '24,30' && r.art.stuck.join() === '24,30' && r.art.leap.join() === '34,18' && r.art.bound.join() === '34,18' && r.art.sit.join() === '26,24' && r.art.sits === 'glad,none,prince' && r.art.life && r.art.prince.join() === '12,16' && r.art.big.join() === '18,24' && r.art.bigs === 2 && r.art.acorn.join() === '7,10' && r.art.walnut.join() === '9,9' && r.art.wall === 4 && r.art.back === 4 && r.art.bits === 13 && r.art.far === 10 && r.art.owlFly === 2, r.art);
}

// --- the plan ---
// The endless tower from the lawn to `top` px on `N` seeds, outside all the way, the squirrel's spell forced: up to
// each of her balconies, onto it, on the floor again, and on.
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
      const sp = L.spell ? { kind: L.spell.kind, from: L.spell.from, to: L.spell.to, rows: L.spell.rows.map((r) => ({ ...r })) } : null;
      while (!tp.end && head < top) { head += 500; cam(head - 1500); L.generateUpTo(head); }
      if (!tp.end) break;
      const E = tp.end, r = { i: tp.i, extra: tp.extra || null, floorY: E.floorY, doorY: E.door.y, cast: L.spellDue() };
      if (sp && sp.kind === 'squirrel') {
        r.sub = { from: sp.from, to: sp.to, rows: sp.rows,
          on: w.platforms.filter((q) => q.landable && q.y > sp.from + 100 && q.y < E.floorY - 40).length,
          who: w.enemies.filter((e) => e.y > sp.from + 100 && e.y < E.floorY).length,
          picks: w.pickups.filter((k) => k.y > sp.from + 400 && k.y < sp.to - 40).map((k) => `${k.kind}@${Math.round(k.y - sp.from)}`),
          floor: w.platforms.filter((q) => q.landable && Math.abs(q.y - E.floorY) < 16).length };
      }
      cam(E.floorY - F.shown); pl.x = E.door.x; pl.y = E.door.y; pl.prevY = pl.y; pl.maxY = Math.max(pl.maxY, E.door.y);
      w.tops++;      // (as a landing counts it: world.js giveTop)
      w.passTop();
      r.after = { who: pl.fig.art, spell: w.spell ? w.spell.kind : null, inside: !!(w.spell && w.spell.inside), offset: w.cam.offset, walls: w.walls };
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

const N = 6, TOP = 175000;
{
  const cast = await walk(first, N, TOP);
  const S = await first.evaluate(() => { const S = window.M.SPELLS.squirrel; return { K: S.hollow, min: S.min }; });
  const K = S.K, A = K.acorns;
  const marks = cast.map((s) => s.tops.map((t) => (t.extra ? 'sq' : t.i)).join(' '));
  check('forced, it is cast at her first balconies, among the trees, each with a balcony of the spell\'s own after it (walked to 1750 m: three trees climbed, the fourth begun at about 1610 m)', marks.every((m) => m === '0 sq 1 sq 2 sq 3'), marks);
  const own = cast.map((s) => s.tops.filter((t) => !t.extra)), subs = cast.flatMap((s) => s.tops.filter((t) => t.extra === 'squirrel'));
  check('where it is cast the squirrel is who climbs from there, in its tree: the world\'s walls are the shaft\'s, the picture has it lower', own.every((o) => o.length === 4 && o.every((t) => t.cast === 'squirrel' && t.after.who === 'hollow' && t.after.spell === 'squirrel' && t.after.inside && t.after.offset === K.offset && t.after.walls === K.half)), own.map((o) => o.slice(0, 4).map((t) => [t.cast, t.after.who, t.after.walls])));
  check('the tree is 130 m at the least and 200 m at the most, to a balcony of its own, where the prince climbs on, out of it', subs.length === 3 * N && subs.every((t) => t.sub && t.sub.to - t.sub.from >= S.min && t.sub.to - t.sub.from <= 20000 && Math.abs(t.floorY - t.sub.to) < 1 && t.after.who === 'prince' && t.after.spell === null && t.after.offset === null && !t.after.walls), subs.map((t) => [Math.round((t.sub.to - t.sub.from) / 100), t.after.who, t.after.walls]));
  check('nothing of the tower\'s is in there: nothing to land on up to its last floor, nobody, and nothing to take above where the balcony stood that it was cast at', subs.every((t) => t.sub.on === 0 && t.sub.who === 0 && t.sub.picks.length === 0 && t.sub.floor > 0), subs.map((t) => [t.sub.on, t.sub.who, t.sub.picks.join(' '), t.sub.floor]));
  const things = subs.map((t) => t.sub.rows.filter((r) => ['beetle', 'pecker', 'resin', 'owl'].includes(r.form)));
  const frac = (t, y) => (y - t.sub.from) / (t.sub.to - K.top - t.sub.from);
  check('what sits on its walls: 24 to 40 things, the first four stag beetles that sit still, then beetles that walk, woodpeckers and resin', things.every((T) => T.length >= 24 && T.length <= 40 && T.slice(0, K.easy).every((r) => r.form === 'beetle' && !r.roam) && T.some((r) => r.form === 'beetle' && r.roam > 0) && T.some((r) => r.form === 'pecker') && T.some((r) => r.form === 'resin')), things.map((T) => [T.length, T.filter((r) => r.form === 'beetle').length, T.filter((r) => r.form === 'pecker').length, T.filter((r) => r.form === 'resin').length, T.filter((r) => r.form === 'owl').length]));
  check('no woodpecker in the first eighth of the tree, no resin in its first quarter, and never two of a kind running', subs.every((t, n) => things[n].every((r, i, T) => (r.form !== 'pecker' || frac(t, r.lo) >= K.since.pecker - 0.01) && (r.form !== 'resin' || frac(t, r.lo) >= K.since.resin - 0.01) && !(i && r.form !== 'beetle' && r.form !== 'owl' && T[i - 1].form === r.form))), subs.map((t, n) => [Math.min(...things[n].filter((r) => r.form === 'pecker').map((r) => +frac(t, r.lo).toFixed(2))), Math.min(...things[n].filter((r) => r.form === 'resin').map((r) => +frac(t, r.lo).toFixed(2)))]));
  const gaps = things.map((T) => T.slice(1).map((r, i) => r.lo - T[i].hi));
  check('from a thing\'s top to the next one\'s underside 280 px at the least and 480 px at the most, wider low down than high up', gaps.every((G) => Math.min(...G) >= K.gap[1] - K.jitter - 1 && Math.max(...G.slice(0, -3)) <= K.gap[0] + K.jitter + 1 && G.slice(0, 5).reduce((a, b) => a + b) > G.slice(-8, -3).reduce((a, b) => a + b)), gaps.map((G) => [Math.round(Math.min(...G)), Math.round(Math.max(...G))]));
  check('every thing below the owls has a wall to pass it on, the one it is not on, and is on a wall', things.every((T) => T.filter((r) => r.form !== 'owl').every((r) => Math.abs(r.side) === 1 && r.safe === -r.side)), things.map((T) => T.filter((r) => r.form !== 'owl' && r.safe !== -r.side).length));
  check('three owls at the top, the first awake, one of the others asleep: awake it has no wall to pass it on beforehand, asleep the one it is not on', things.every((T) => { const O = T.filter((r) => r.form === 'owl'); return O.length === K.owl.perches && T.slice(-K.owl.perches).every((r) => r.form === 'owl') && O[0].awake && O[0].safe === 0 && O.filter((r) => !r.awake).length === 1 && O.every((r) => (r.awake ? r.safe === 0 : r.safe === -r.side)); }), things.map((T) => T.filter((r) => r.form === 'owl').map((r) => [r.awake, r.safe])));
  // the rows of acorns: where the leap that takes one begins, and what is on the walls there
  const rowsOf = subs.map((t) => t.sub.rows.filter((r) => r.form === 'acorns'));
  const at = (t, y) => Math.min(1, Math.max(0, frac(t, y)));
  const fits = subs.map((t, n) => rowsOf[n].map((a) => {
    const i = t.sub.rows.indexOf(a), last = t.sub.rows.slice(0, i).reverse().find((r) => r.form !== 'acorns'), next = t.sub.rows.slice(i + 1).find((r) => r.form !== 'acorns');
    const sp = (y) => (K.speed[0] + (K.speed[1] - K.speed[0]) * at(t, y)) * K.air * K.leap;
    // (the leap's feet at y0: it lands at y0 + its climb; the row is its middle's height halfway)
    let y0 = a.y - K.arc - K.tall / 2; for (let k = 0; k < 4; k++) y0 = a.y - sp(y0) / 2 - K.arc - K.tall / 2;
    const lands = y0 + sp(y0);
    return { due: a.due, n: a.n, heart: !!a.heart, clear: lands - last.hi, before: next.lo - K.tall - y0, sameWall: last.safe === a.safe, turn: last.safe !== next.safe };
  }));
  check('rows of acorns: 12 to 30 in a tree, three in each, across the middle; 2 hearts among them at the most', rowsOf.every((R) => R.length >= 12 && R.length <= 30 && R.every((a) => a.n === A.n && a.x === 0) && R.filter((a) => a.heart).length <= 2), rowsOf.map((R) => [R.length, R.filter((a) => a.due).length, R.filter((a) => a.heart).length]));
  check('a row where a leap is due hangs where that leap is safe: it lands above the thing it has passed and is off its wall before the next one', fits.every((F) => F.filter((f) => f.due).every((f) => f.turn && f.clear >= K.pad - 1 && f.before >= K.pad - 1)), fits.map((F) => [Math.round(Math.min(...F.filter((f) => f.due).map((f) => f.clear))), Math.round(Math.min(...F.filter((f) => f.due).map((f) => f.before)))]));
  check('a row with no leap due (there and back) leaves room to be back: 100 px of wall at the least after the landing', fits.every((F) => F.filter((f) => !f.due).every((f) => !f.turn && f.before - (f.clear >= 0 ? 0 : 0) >= 100)), fits.map((F) => F.filter((f) => !f.due).map((f) => Math.round(f.before))));
}
await first.close();

// --- the scene in which it is cast, and the tree ---
{
  const page = await open('at=240&spell=squirrel');
  await start(page);
  const up = await page.evaluate(() => { const ok = window.climb(); const w = window.game.world; return { ok, lives: w.lives, due: w.level.spellDue(), scene: ok && window.toBalcony() }; });
  const sc = await page.evaluate(() => { const s = window.game.scene, A = window.M.ACORN; return s && { spell: s.spell, rescue: s.rescue, trick: s.trick, word: s.word, words: window.M.ACORN_LINES.word, zap: s.F.zap, grow: s.F.grow, cut: s.cut, more: A.more, back: A.back }; });
  check('at her first balcony (about 260 m) the squirrel\'s spell is cast: the scene is the cast\'s, the trick `acorn`, the witch\'s word her own, and the tower grows 0.6 s later than else', up.ok && up.due === 'squirrel' && up.scene && sc && sc.spell === 'squirrel' && !sc.rescue && sc.trick === 'acorn' && sc.words.includes(sc.word) && Math.abs(sc.grow - 8.7) < 0.01, { up, sc });
  const zap = sc.zap, cut = sc.cut;
  const look = (t) => page.evaluate((t) => { window.to(t); const s = window.game.scene, P = s.prince, Q = s.sq, B = 56; return { t: +s.t.toFixed(2), form: P.form, pu: Math.round(P.u), behind: P.behind, wide: !!P.wide, on: Q.on, pose: Q.pose, hold: Q.hold, qx: Math.round(Q.x), qu: Math.round(Q.u), face: Q.face, land: s.land && Math.round(s.land.u), mine: s.line('mine'), texts: window.texts() }; }, t);
  const a = await look(zap + 0.15); await shot(page, 'cast-1-word');
  check('her word: a flash, and he is himself still', a.form === 'prince' && !a.on && a.texts.includes(sc.word), a);
  const b = await look(zap + 0.8); await shot(page, 'cast-2-acorn');
  check('he is an acorn, his crown on its cap, up on the rail, its eyes wide', b.form === 'acorn' && b.pu === 56 && !b.behind && b.wide && !b.on, b);
  const c = await look(zap + 1.1); await shot(page, 'cast-3-leap');
  check('a squirrel comes leaping out of the trees, from outside the picture, with nothing in its paws', c.on && c.pose === 'leap' && c.hold === null && c.qx < -200 && c.qu > 56 && c.form === 'acorn', c);
  const d = await look(zap + 1.6); await shot(page, 'cast-4-mine');
  check('it sits on the rail beside him and says "Mine!"', d.pose === 'sit' && d.qu === 56 && Math.abs(d.qx - (-76 - 70)) < 2 && d.hold === null && d.texts.includes(d.mine), d);
  const e = await look(zap + 2.05); await shot(page, 'cast-5-has-him');
  check('it has him: the acorn is in its paws, and no acorn is on the rail', e.hold === 'prince' && e.form === 'none', e);
  const f = await look(zap + 2.6);
  check('it is off the rail with him, in a leap', f.pose === 'leap' && f.hold === 'prince' && f.form === 'none', f);
  const h = await look(zap + 3.8); await shot(page, 'cast-6-floor');
  check('it sits on the floor under where the balcony was, him held fast', h.pose === 'sit' && h.hold === 'prince' && h.land != null && h.qu === h.land && h.land < 0, h);
  const i = await look(cut + 0.5); await shot(page, 'cast-7-runs');
  check('when the tower stands it runs for its tree at the picture\'s side', i.pose === 'leap' && i.face === -1 && i.qx < h.qx - 60 && i.hold === 'prince', i);
  const dusk = await page.evaluate((t) => { window.to(t); const g = window.game; g.draw(); const s = g.scene; return { t: +s.t.toFixed(2), end: +(s.cut + window.M.ACORN.back).toFixed(2) }; }, cut + sc.back - 0.05);
  await shot(page, 'cast-8-dusk');
  // the round is the squirrel's
  const j = await page.evaluate(() => { const g = window.game; let n = 0; while (g.scene && n++ < 300) window.step(1); window.step(1); const w = g.world, pl = w.player, sp = w.spell, S = window.M.SPELLS.squirrel; return { mode: g.mode, scene: !!g.scene, who: pl.fig.art, runner: !!pl.run, spell: sp && sp.kind, inside: sp && sp.inside, veil: sp && +sp.veil.toFixed(2), offset: w.cam.offset, walls: w.walls, x: Math.round(pl.x), foot: Math.round(pl.y - sp.floorY), side: pl.run && pl.run.side, first: sp.things[0] && sp.things[0].side, toasts: window.toasts.slice(-3), said: w.said && w.said.text, hello: S.hello, lives: w.lives, hearts: pl.hearts, len: Math.round((sp.exitY - sp.floorY) / 100), things: sp.things.length }; });
  check('then the round is the squirrel\'s, in its tree: at the foot of the wall the first thing is not on, the picture dark at first, the world\'s walls the shaft\'s, the picture lower; "Up the squirrel\'s tree!", and it says where it is off to', j.mode === 'playing' && !j.scene && j.who === 'hollow' && j.runner && j.spell === 'squirrel' && j.inside && j.veil > 0.7 && j.offset === 300 && j.walls === 192 && Math.abs(j.x) === 162 && j.side === -j.first && j.foot >= 70 && j.foot < 80 && j.toasts.includes("Up the squirrel's tree!") && j.hello.includes(j.said), j);
  check('Rapunzel gave him his hearts and a life at the balcony it was cast at, as ever', j.hearts === 3 && j.lives === up.lives + 1, { lives: j.lives, was: up.lives });
  await page.evaluate(() => window.step(40));
  await shot(page, 'tree-1-foot');
  const k = await page.evaluate(() => { const g = window.game, w = g.world; const t = window.texts(); return { tune: window.M.moodOf(w), veil: +w.spell.veil.toFixed(2), leap: t.includes('leap'), card: t.includes('LEAP'), how: t.filter((x) => /leap across|space/.test(x)), tip: w.spell.tip && w.spell.tip.kind }; });
  check('the picture has come up out of the dark; the HUD\'s word for the boost is "leap", and a card says LEAP and how', k.veil === 0 && k.leap && k.card && k.how.length === 1, k);
  check('the music\'s mood in the tree is the squirrel\'s own (music.js moodOf, `hollow`: the scamper)', k.tune === 'hollow', k.tune);

  // it runs up by itself; steering moves nothing
  const run = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run;
    window.at(sp.floorY + 400, 1);
    const y0 = pl.y; for (let n = 0; n < 30; n++) window.frame(false, 0);
    const y1 = pl.y, x1 = pl.x; R.held = true;      // (a side held from before: no press)
    for (let n = 0; n < 30; n++) window.frame(false, -1);
    return { up: Math.round(y1 - y0), up2: Math.round(pl.y - y1), x1, x2: pl.x, side: R.side, speed: Math.round(sp.speedAt(pl.y)), table: sp.K.speed.join(), state: pl.state };
  });
  check('the squirrel runs up its wall by itself, some 390 px/s at the foot (460 at the top), and a side held on does not move it', run.up > 170 && run.up < 215 && run.up2 > 170 && run.x1 === 162 && run.x2 === 162 && run.side === 1 && run.table === '390,460', run);
  // the leap
  const leap = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, K = sp.K;
    window.at(sp.floorY + 500, 1);
    const y0 = pl.y, leaps0 = sp.leaps;
    window.frame(true, 0);
    const began = !!R.leap, to = R.leap && R.leap.to;
    let n = 1, top = 0, mid = null; while (R.leap && n++ < 60) { window.frame(false, 0); top = Math.max(top, R.lift); if (mid == null && R.leap && R.leap.t >= R.leap.dur / 2) mid = Math.round(pl.x); }
    const r = { began, to, frames: n, x: pl.x, side: R.side, up: Math.round(pl.y - y0), lift: Math.round(top), mid, leaps: sp.leaps - leaps0, card: sp.card && sp.card.burn };
    // a press early in a leap is none; one at its end is the next leap
    window.at(sp.floorY + 500, 1); window.frame(true, 0); window.frame(true, 0); window.frame(false, 0);
    let m = 0; while (R.leap && m++ < 60) window.frame(false, 0);
    r.early = { side: R.side, leap: !!R.leap };
    window.at(sp.floorY + 500, 1); window.frame(true, 0);
    while (R.leap && R.leap.dur - R.leap.t > K.buffer - 0.02) window.frame(false, 0);
    window.frame(true, 0);
    let q = 0; while (R.leap && R.leap.to === -1 && q++ < 60) window.frame(false, 0);
    r.late = { side: R.side, leap: !!R.leap, to: R.leap && R.leap.to };
    while (R.leap) window.frame(false, 0);
    r.back = R.side;
    return r;
  });
  check('a press is its leap to the other wall: across in 0.3 s (18 frames), over the middle halfway, an arc of 44 px, and it climbs on in it', leap.began && leap.to === -1 && leap.frames >= 18 && leap.frames <= 20 && leap.x === -162 && leap.side === -1 && Math.abs(leap.mid) < 30 && leap.lift >= 40 && leap.lift <= 44 && leap.up > 85 && leap.up < 140 && leap.leaps === 1, leap);
  check('a press early in a leap is none; a press as it lands is the next leap, back again', leap.early.side === -1 && !leap.early.leap && leap.late.side === -1 && leap.late.leap && leap.late.to === 1 && leap.back === 1, { early: leap.early, late: leap.late, back: leap.back });
  const side = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run;
    window.at(sp.floorY + 500, 1);
    window.frame(false, 0); window.frame(false, -1);
    const a = { leap: !!R.leap, to: R.leap && R.leap.to };
    let n = 0; while (R.leap && n++ < 60) window.frame(false, -1);
    for (let i = 0; i < 20; i++) window.frame(false, -1);
    const b = { side: R.side, leap: !!R.leap };
    window.frame(false, 0); window.frame(false, 1);      // (let go, and the other side: a leap again, whichever side it is)
    const c = { leap: !!R.leap, to: R.leap && R.leap.to };
    while (R.leap) window.frame(false, 0);
    window.frame(false, 0); window.frame(false, 1);
    const d = { leap: !!R.leap, to: R.leap && R.leap.to };
    while (R.leap) window.frame(false, 0);
    return { a, b, c, d };
  });
  check('a side newly held is a leap too, whichever side: to the other wall; held on, it is no second one', side.a.leap && side.a.to === -1 && side.b.side === -1 && !side.b.leap && side.c.leap && side.c.to === 1 && side.d.leap && side.d.to === -1, side);
  const fall = await page.evaluate(() => { const w = window.game.world, pl = w.player, sp = w.spell; window.at(sp.floorY + 300, -1); let low = pl.y, n = 0; const y0 = pl.y; for (; n < 90; n++) { window.frame(n % 30 === 5, 0); low = Math.min(low, pl.y); } return { low: Math.round(low - y0), up: Math.round(pl.y - y0), over: w.over, held: !!w.held, hearts: pl.hearts }; });
  check('it cannot fall: leaping or not, it is never lower than it was', fall.low === 0 && fall.up > 350 && !fall.over && !fall.held, fall);

  // a beetle
  const beetle = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, th = sp.things[0];
    const r = { kind: th.kind, roam: th.roam };
    // passed on the other wall
    window.at(th.lo - 200, -th.side); pl.hearts = 3;
    let n = 0; while (pl.y < th.hi + 60 && n++ < 200) window.frame(false, 0);
    r.past = { hearts: pl.hearts, side: R.side };
    // run into
    window.at(th.lo - 200, th.side); window.hurts.length = 0;
    n = 0; while (pl.hearts === 3 && n++ < 200) window.frame(false, 0);
    r.hit = { hearts: pl.hearts, by: window.hurts.slice(), leap: !!R.leap, hurt: R.leap && R.leap.hurt, to: R.leap && R.leap.to, invuln: +pl.invuln.toFixed(1), said: w.said && w.said.text, hits: sp.hits };
    window.game.draw();
    return r;
  });
  await shot(page, 'tree-2-beetle');
  check('a stag beetle passed on the other wall costs nothing; run into, it costs a heart, throws the squirrel across to the other wall, and it squeaks', beetle.kind === 'beetle' && beetle.past.hearts === 3 && beetle.hit.hearts === 2 && beetle.hit.by.join() === 'beetle' && beetle.hit.leap && beetle.hit.hurt && beetle.hit.invuln >= 1.5 && beetle.hit.hits === 1, beetle);
  const again = await page.evaluate(() => { const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, th = sp.things[0]; window.at(th.lo - 60, th.side); pl.invuln = 1.2; pl.hearts = 2; let n = 0; while (pl.y < th.hi + 40 && n++ < 120) window.frame(false, 0); return { hearts: pl.hearts, side: R.side }; });
  check('nothing costs it a second heart in the moment after', again.hearts === 2, again);

  // the woodpecker
  const peck = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, K = sp.K, P = K.pecker, th = sp.things.find((q) => q.kind === 'pecker');
    const r = { state0: th.state, box0: !!th.box(K, sp.half) };
    window.at(th.y - P.near - pl.h - 200, -th.side); pl.hearts = 3;
    let n = 0; while (th.state === 'idle' && n++ < 200) window.frame(false, 0);
    r.knockAt = Math.round(th.y - (pl.y + pl.h)); r.state1 = th.state; r.box1 = !!th.box(K, sp.half);
    n = 0; while (th.state === 'knock' && n++ < 200) window.frame(false, 0);
    r.knockT = n; r.state2 = th.state; r.box2 = th.box(K, sp.half) && Array.from(th.box(K, sp.half)).map(Math.round); r.half = sp.half; r.side = th.side;
    window.game.draw();
    return r;
  });
  await shot(page, 'tree-3-woodpecker');
  check('the woodpecker\'s hole is in the wall from the start and harmless; it knocks when the squirrel is 800 px under it, for 0.85 s, and then its beak is through, 96 px into the shaft', peck.state0 === 'idle' && !peck.box0 && peck.state1 === 'knock' && !peck.box1 && Math.abs(peck.knockAt - 800) < 12 && peck.knockT >= 50 && peck.knockT <= 53 && peck.state2 === 'out' && peck.box2 && Math.abs(peck.box2[1] - peck.box2[0]) === 96, peck);
  const beak = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, K = sp.K, th = sp.things.find((q) => q.kind === 'pecker');
    // on its wall with the beak out: a heart; and with the beak drawn back, past it for nothing
    th.set('out'); window.at(th.y - 20 - pl.h, th.side); pl.hearts = 3; window.hurts.length = 0;
    let n = 0; while (pl.hearts === 3 && n++ < 30) window.frame(false, 0);
    const hit = { hearts: pl.hearts, by: window.hurts.slice(), to: R.leap && R.leap.to, side: th.side };
    while (R.leap) window.frame(false, 0);
    th.set('back'); th.t = -9; window.at(th.y - 60 - pl.h, th.side); pl.hearts = 3; pl.invuln = 0;      // (drawn back, and it stays so)
    n = 0; while (pl.y < th.y + 80 && n++ < 120) window.frame(false, 0);
    return { hit, past: { hearts: pl.hearts, state: th.state } };
  });
  check('its beak costs a heart and throws the squirrel across; while it is drawn back the squirrel runs past the hole for nothing', beak.hit.hearts === 2 && beak.hit.by.join() === 'pecker' && beak.hit.to === -beak.hit.side && beak.past.hearts === 3, beak);

  // resin
  const resin = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, K = sp.K, all = sp.things.filter((q) => q.kind === 'resin'), th = all[0];
    const r = { n: all.length };
    window.at(th.lo - 80 - pl.h, th.side); pl.hearts = 3; window.toasts.length = 0;
    let n = 0; while (!R.stuck && n++ < 120) window.frame(false, 0);
    const y = pl.y; for (let i = 0; i < 20; i++) window.frame(false, 0);
    r.stuck = { stuck: R.stuck === th, still: pl.y === y, toast: window.toasts.slice(), hearts: pl.hearts, stucks: sp.stucks };
    window.game.draw();
    return r;
  });
  await shot(page, 'tree-4-resin');
  const resin2 = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, K = sp.K, all = sp.things.filter((q) => q.kind === 'resin'), th = all[0];
    const r = {};
    window.frame(true, 0); r.one = !!R.stuck; window.frame(false, 0); window.frame(true, 0); r.two = !!R.stuck; window.frame(false, 0); window.frame(true, 0);
    r.three = { stuck: !!R.stuck, spent: th.spent, leap: !!R.leap, hearts: pl.hearts };
    const y = pl.y; for (let i = 0; i < 20; i++) window.frame(false, 0);
    r.on = { up: pl.y > y, box: !!th.box(K, sp.half) };
    // a second patch, and nothing done: the woodpecker's beak
    const th2 = all[1];
    if (th2) {
      window.at(th2.lo - 80 - pl.h, th2.side); pl.hearts = 3; pl.invuln = 0; window.hurts.length = 0;
      let n = 0; while (!R.stuck && n++ < 120) window.frame(false, 0);
      n = 0; while (R.stuck && n++ < 200) window.frame(false, 0);
      r.left = { frames: n, hearts: pl.hearts, by: window.hurts.slice(), to: R.leap && R.leap.to, side: th2.side };
    }
    return r;
  });
  check('resin holds the squirrel where it is, and "Tap to tear free!" is said', resin.n >= 2 && resin.stuck.stuck && resin.stuck.still && resin.stuck.toast.includes('Tap to tear free!') && resin.stuck.hearts === 3, resin);
  check('three presses tear it free, at no cost, and no leap: it runs on, and that resin holds nothing more', resin2.one && resin2.two && !resin2.three.stuck && resin2.three.spent && !resin2.three.leap && resin2.three.hearts === 3 && resin2.on.up && !resin2.on.box, resin2);
  check('left in the resin for 1.8 s, the woodpecker\'s beak comes through the wall there: a heart, and thrown across', resin2.left && resin2.left.frames >= 106 && resin2.left.frames <= 110 && resin2.left.hearts === 2 && resin2.left.by.join() === 'resin' && resin2.left.to === -resin2.left.side, resin2.left);

  // acorns
  const nuts = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, K = sp.K, rows = w.level.spell.rows;
    const under = (y) => sp.speedAt(y) * K.air * K.leap / 2 + K.arc + K.tall / 2;
    const take = (row) => { window.at(row.y - under(row.y) - 4, row.safe); const suns = w.suns, nuts = sp.nuts, hearts = pl.hearts; window.frame(false, 0); window.frame(true, 0); let n = 0; while (R.leap && n++ < 60) window.frame(false, 0); const of = sp.acorns.filter((a) => a.y === row.y); return { taken: of.filter((a) => a.taken).length, of: of.length, suns: w.suns - suns, nuts: sp.nuts - nuts, hearts: pl.hearts - hearts, xs: of.map((a) => a.x) }; };
    const due = rows.find((r) => r.form === 'acorns' && r.due && !r.heart), heart = rows.find((r) => r.form === 'acorns' && r.heart);
    pl.hearts = 3; pl.invuln = 9;
    const a = take(due);
    // a heart's row, a heart missing as it comes into the picture: the middle one is a heart
    let b = null;
    if (heart) { pl.hearts = 2; for (const q of sp.acorns) if (q.y === heart.y) q.heart = q.x === 0 ? null : false; window.at(heart.y - 700, heart.safe); window.frame(false, 0); pl.hearts = 2; b = take(heart); }
    window.game.draw();
    return { a, b };
  });
  check('a leap through a row of acorns takes all three, a sun each', nuts.a.taken === 3 && nuts.a.of === 3 && nuts.a.suns === 3 && nuts.a.nuts === 3 && nuts.a.xs.join() === '-84,0,84', nuts.a);
  check('with a heart missing, the middle one of a heart\'s row is a heart: two acorns and the heart', nuts.b && nuts.b.taken === 3 && nuts.b.suns === 2 && nuts.b.hearts === 1, nuts.b);
  {
    const p = await page.evaluate(() => { const w = window.game.world, pl = w.player, sp = w.spell, rows = w.level.spell.rows, row = rows.filter((r) => r.form === 'acorns' && r.due && !r.heart)[2]; window.at(row.y - 330, row.safe); pl.invuln = 0; window.frame(false, 0); window.game.draw(); return row.y; });
    await shot(page, 'tree-5-acorns');
  }

  // the owls
  const owl = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, K = sp.K, O = K.owl, owls = sp.things.filter((q) => q.kind === 'owl'), a = owls.find((q) => q.awake), z = owls.find((q) => !q.awake);
    const r = { n: owls.length, top: sp.things.slice(-3).every((q) => q.kind === 'owl') };
    // the one awake: it sees it, and makes for its wall
    window.at(a.y - O.sees - 200, -a.side); pl.hearts = 3;
    let n = 0; while (!a.hooted && n++ < 200) { pl.invuln = 9; window.frame(false, 0); }      // (whatever else is on that wall on the way is not what is looked at)
    r.sees = Math.round(a.y - pl.y); r.state1 = a.state;
    n = 0; while (a.state === 'sit' && n++ < 200) { pl.invuln = 9; window.frame(false, 0); }
    r.swoops = Math.round(a.y - pl.y); r.to = a.to; r.mine = R.side; r.safe = a.safe; r.state2 = a.state;
    return r;
  });
  await page.evaluate(() => { for (let i = 0; i < 26; i++) { window.game.world.player.invuln = 9; window.frame(false, 0); } window.game.draw(); });
  await shot(page, 'tree-6-owl');
  const owl2 = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, K = sp.K, O = K.owl, owls = sp.things.filter((q) => q.kind === 'owl'), a = owls.find((q) => q.awake), z = owls.find((q) => !q.awake);
    const r = { state: a.state, wall: a.wall, mine: R.side };
    // the leap away, and past it
    pl.invuln = 0; pl.hearts = 3;
    window.frame(true, 0); let n = 0; while (pl.y < a.y + O.h + 160 && n++ < 300) window.frame(false, 0);
    r.past = { hearts: pl.hearts, state: a.state, side: R.side };
    // the one asleep: it stays; past it on the other wall for nothing, into it a heart, and it is awake
    // (an owl under it has been passed by then: set down over it, the squirrel would be what it makes for)
    for (const q of owls) if (q !== z && q.y < z.y) q.state = 'after';
    window.at(z.y - O.sees - 100, -z.side); pl.hearts = 3; pl.invuln = 0;
    n = 0; while (pl.y < z.y + O.h + 60 && n++ < 400) window.frame(false, 0);
    r.asleep = { hearts: pl.hearts, state: z.state, awake: z.awake };
    window.at(z.y - 200, z.side); pl.hearts = 3; pl.invuln = 0; window.hurts.length = 0;
    n = 0; while (pl.hearts === 3 && n++ < 200) window.frame(false, 0);
    r.woken = { hearts: pl.hearts, by: window.hurts.slice(), awake: z.awake, state: z.state };
    return r;
  });
  check('three owls at the top; the one awake sees the squirrel 1000 px under it and, 600 px under it, makes for the wall the squirrel is on: the other wall is the way past', owl.n === 3 && owl.top && Math.abs(owl.sees - 1000) < 12 && owl.state1 === 'sit' && Math.abs(owl.swoops - 600) < 12 && owl.to === owl.mine && owl.safe === -owl.mine && (owl.state2 === 'fly' || owl.state2 === 'wait'), owl);
  check('it waits at that wall with its wings out; a leap away, and the squirrel is past it for nothing', owl2.state === 'wait' && owl2.wall === owl2.mine && owl2.past.hearts === 3 && owl2.past.side === -owl2.mine && owl2.past.state === 'after', owl2);
  check('the owl asleep stays on its stub: past it on the other wall for nothing; run into, it costs a heart and is awake, on its stub still', owl2.asleep.hearts === 3 && owl2.asleep.state === 'sit' && owl2.asleep.awake === false && owl2.woken.hearts === 2 && owl2.woken.by.join() === 'owl' && owl2.woken.awake === true && owl2.woken.state === 'sit', { asleep: owl2.asleep, woken: owl2.woken });

  // the last heart: the good fairy
  const fay = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, K = sp.K, th = sp.things[1];
    window.at(th.lo - 120 - pl.h, th.side); pl.hearts = 1; pl.invuln = 0;
    const lives = w.lives;
    let n = 0; while (!w.held && n++ < 300) window.frame(false, 0);
    const r = { held: !!w.held, lives: w.lives - lives };
    n = 0; while (!w.fairyWaits && n++ < 600) window.frame(false, 0);
    r.waits = !!w.fairyWaits; r.x = Math.round(pl.x); r.inPicture = pl.y > w.cam.y + 200 && pl.y < w.cam.y + window.M.C.H - 200; r.hearts = pl.hearts; r.over = w.over;
    window.game.draw();
    return r;
  });
  await shot(page, 'tree-7-fairy');
  const fay2 = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, sp = w.spell, R = pl.run, leaps = sp.leaps;
    window.frame(true, 0);
    const r = { held: !!w.held, leap: !!R.leap, to: R.leap && R.leap.to, free: sp.freeSide(pl.y) };
    let n = 0; while (R.leap && n++ < 60) window.frame(false, 0);
    r.side = R.side; r.x = Math.round(pl.x); r.counted = sp.leaps - leaps; r.invuln = pl.invuln > 1; r.inside = sp.inside; r.who = pl.fig.art;
    const y = pl.y; for (let i = 0; i < 20; i++) window.frame(false, 0); r.up = pl.y > y;
    return r;
  });
  check('its last heart costs a life, and the good fairy\'s bubble waits with it in the middle of the shaft, in the picture, all its hearts back', fay.held && fay.lives === -1 && fay.waits && fay.x === 0 && fay.inPicture && fay.hearts === 3 && !fay.over, fay);
  check('the boost lets it go: a leap out of the bubble to the wall that is free, and it runs on, the squirrel still', !fay2.held && fay2.leap && fay2.to === fay2.free && Math.abs(fay2.x) === 162 && fay2.counted === 0 && fay2.inside && fay2.who === 'hollow' && fay2.up, fay2);

  // the way out
  const out = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, sp = w.spell, K = sp.K;
    window.at(sp.exitY - 500, 1); pl.hearts = 2; pl.invuln = 9;
    g.draw();
    return { rim: Math.round(sp.rimY - sp.exitY), top: Math.round(w.level.spell.to - sp.exitY) };
  });
  await shot(page, 'tree-8-top');
  const out2 = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, sp = w.spell, K = sp.K;
    let n = 0; while (sp.leaving < 0 && n++ < 300) window.frame(false, 0);
    const r = { at: Math.round(pl.y - sp.exitY), bower: !!sp.bower, veil0: +sp.veil.toFixed(2) };
    n = 0; while (sp.inside && n++ < 60) window.frame(false, 0);
    r.frames = n; r.inside = sp.inside; r.on = pl.landedOn && pl.landedOn.kind; r.topReached = w.topReached; r.offset = w.cam.offset; r.walls = w.walls; r.hearts = pl.hearts;
    n = 0; while (!g.scene && n++ < 60) window.step(1);
    const s = g.scene;
    r.scene = s && { spell: s.spell, rescue: s.rescue, trick: s.trick, landT: +s.landT.toFixed(2), witch: s.F.witch, wait: window.M.ACORN.wait };
    return r;
  });
  check('at the tree\'s top the picture goes over into light in 0.3 s, and the squirrel is on Rapunzel\'s balcony, out of its tree: the tower\'s world again, and she fills its hearts', out2.at >= 0 && out2.at < 12 && out2.bower && out2.frames >= 17 && out2.frames <= 20 && !out2.inside && out2.on === 'bower' && out2.topReached && out2.offset === null && !out2.walls && out2.hearts === 3, { out, out2 });

  // --- the scene at the end ---
  const R = out2.scene;
  check('the scene there is the rescue\'s: the squirrel\'s, the witch\'s trick one of her five, what follows 2.9 s later than else', R && !R.spell && R.rescue === 'squirrel' && ['bubble', 'shove', 'frog', 'bolt', 'poof'].includes(R.trick) && Math.abs(R.witch - 3.4 - R.wait) < 0.01, R);
  const see = (t) => page.evaluate((t) => { window.to(t); const s = window.game.scene, P = s.prince, Q = s.sq; return { t: +s.t.toFixed(2), form: P.form, pu: Math.round(P.u), px: Math.round(P.x), on: Q.on, pose: Q.pose, hold: Q.hold, qx: Math.round(Q.x), qu: Math.round(Q.u), offer: +s.offer.toFixed(2), toss: s.toss == null ? null : +s.toss.toFixed(2), rap: s.rap.pose, witch: s.witch.seen, hearts: s.hearts.length, texts: window.texts(), lines: s.line && { oh: s.line('oh'), swap: s.line('swap'), deal: s.line('deal'), hero: s.line('hero'), halt: s.line('halt'), bye: s.line('bye') } }; }, t);
  const L = R.landT;
  const s1 = await see(0.2); await shot(page, 'rescue-1-light');
  check('it comes up over the rail with the acorn he is, out of the light', s1.on && s1.pose === 'leap' && s1.hold === 'prince' && s1.form === 'none', s1);
  const s2 = await see(L + 0.9); await shot(page, 'rescue-2-crown');
  check('it sits on the rail with him, and Rapunzel sees the crown', s2.pose === 'sit' && s2.qu === 56 && s2.qx === -140 && s2.hold === 'prince' && s2.texts.includes(s2.lines.oh) && s2.offer === 0, s2);
  const s3 = await see(L + 1.9); await shot(page, 'rescue-3-nut');
  check('she holds out a nut and offers the trade', s3.offer === 1 && s3.texts.includes(s3.lines.swap) && s3.hold === 'prince', s3);
  const s4 = await see(L + 2.72); await shot(page, 'rescue-4-trade');
  check('"Deal!": the acorn flies over the rail and the nut to the squirrel, whose paws are empty', s4.toss > 0 && s4.toss < 1 && s4.hold === null && s4.form === 'none' && s4.texts.includes(s4.lines.deal) && s4.offer === 0, s4);
  const s5 = await see(L + 3.5); await shot(page, 'rescue-5-prince');
  check('a puff, and the prince is himself again behind the rail and hops for joy; the squirrel has its nut', s5.form === 'prince' && s5.px === -76 && s5.hold === 'nut' && s5.toss === null && s5.pose === 'sit', s5);
  const s6 = await see(L + 4.3); await shot(page, 'rescue-6-glad');
  check('Rapunzel is glad and says so, hearts between them', s6.rap === 'cheer' && s6.texts.includes(s6.lines.hero) && s6.hearts > 0, s6);
  const s7 = await see(R.witch + 0.9); await shot(page, 'rescue-7-bye');
  check('when the witch has come the squirrel says goodbye', s7.witch && s7.on && s7.hold === 'nut' && s7.texts.includes(s7.lines.bye), s7);
  const s8 = await see(R.witch + 2.6); await shot(page, 'rescue-8-witch');
  check('... and is off the rail with its nut before her trick; the witch says what she thinks of it', !s8.on && s8.form === 'prince', s8);
  const end = await page.evaluate(() => { const g = window.game; let n = 0; while (g.scene && n++ < 1500) window.step(1); window.step(3); const w = g.world, pl = w.player; return { mode: g.mode, scene: !!g.scene, tune: window.M.moodOf(w), who: pl.fig.art, run: !!pl.run, spell: w.spell, offset: w.cam.offset, walls: w.walls, hearts: pl.hearts, lives: w.lives, tops: w.tops, y: Math.round(pl.y / 100) }; });
  check('then the prince climbs on from the floor under that balcony, about 180 m higher: himself, all his hearts, no life more, the picture and the world as ever', end.mode === 'playing' && !end.scene && end.who === 'prince' && !end.run && end.spell === null && end.offset === null && !end.walls && end.hearts === 3 && end.lives === j.lives - 1 && end.tops === 2 && end.y > 420 && end.y < 470, { end, lives: j.lives });
  check('... and the music\'s mood is the tower\'s again', end.tune === 'outside', end.tune);
  await shot(page, 'after');
  await page.close();
}

// --- a tap skips both scenes; ?spell=0 ---
{
  const page = await open('at=240&spell=squirrel');
  await start(page);
  const r = await page.evaluate(() => {
    const g = window.game, w = g.world;
    window.climb(); window.toBalcony();
    window.to(3); g.scene.skip();
    let n = 0; while (g.scene && n++ < 200) window.step(1);
    const a = { frames: n, scene: !!g.scene, spell: w.spell && w.spell.kind, inside: w.spell && w.spell.inside, who: w.player.fig.art };
    // up the tree at once, and the rescue skipped
    const sp = w.spell; window.at(sp.exitY - 60, 1); w.player.invuln = 9;
    n = 0; while (!g.scene && n++ < 200) window.frame(false, 0);
    const got = !!g.scene && g.scene.rescue;
    window.to(1); g.scene.skip();
    n = 0; while (g.scene && n++ < 200) window.step(1);
    window.step(3);
    return { a, got, b: { frames: n, scene: !!g.scene, spell: w.spell, who: w.player.fig.art, hearts: w.player.hearts, state: w.player.state } };
  });
  check('a tap skips the scene in which it is cast: the round is the squirrel\'s in its tree', !r.a.scene && r.a.frames < 60 && r.a.spell === 'squirrel' && r.a.inside && r.a.who === 'hollow', r.a);
  check('a tap skips the rescue too: the prince climbs on', r.got === 'squirrel' && !r.b.scene && r.b.frames < 60 && r.b.spell === null && r.b.who === 'prince' && r.b.hearts === 3, r);
  await page.close();
}
{
  const page = await open('at=240&spell=0');
  await start(page);
  const r = await page.evaluate(() => { const g = window.game, w = g.world; const ok = window.climb(); const due = w.level.spellDue(); window.toBalcony(); const s = g.scene; const sc = s && { spell: s.spell, rescue: s.rescue }; let n = 0; s.skip(); while (g.scene && n++ < 200) window.step(1); return { ok, due, sc, spell: w.spell, who: w.player.fig.art }; });
  check('?spell=0: nothing is cast at her balcony, and the prince climbs on', r.ok && r.due == null && r.sc && !r.sc.spell && !r.sc.rescue && r.spell === null && r.who === 'prince', r);
  await page.close();
}
{
  // (above the trees, which end at her sixth balcony, no tree to climb)
  const page = await open('at=2900&reached=5&spell=squirrel');
  await start(page);
  const r = await page.evaluate(() => { const g = window.game, w = g.world; const ok = window.climb(); return { ok, i: w.level.top.i, at: Math.round(w.level.top.end.door.y / 100), due: w.level.spellDue(), force: window.M.SPELLS.force }; });
  check('above the trees it is not cast, even asked for (?spell=squirrel at her sixth balcony, about 2960 m)', r.ok && r.i === 5 && r.due == null && r.force === 'squirrel' && r.at > 2930 && r.at < 2990, r);
  await page.close();
}
{
  // (the roll, no table)
  const page = await open('at=240');
  await start(page, null);
  const r = await page.evaluate(() => { const g = window.game, w = g.world; const ok = window.climb(); return { ok, due: w.level.spellDue(), force: window.M.SPELLS.force, at: window.M.SPELLS.at }; });
  check('a climb as it comes: nothing is cast at her first balcony', r.ok && r.due == null && r.force == null && r.at == null, r);
  await page.close();
}
{
  // (her second balcony, about 620 m, in the falling leaves' wood: trees stand all the way up the tree's 180 m)
  const page = await open('at=600&reached=1');
  await start(page);
  const r = await page.evaluate(() => {
    const g = window.game, w = g.world; const ok = window.climb(); const due = w.level.spellDue(), at = Math.round(w.level.top.end.door.y / 100), force = window.M.SPELLS.force;
    const scene = ok && window.toBalcony(), s = g.scene, sc = s && { spell: s.spell, trick: s.trick };
    if (s) s.skip(); let n = 0; while (g.scene && n++ < 300) window.step(1); window.step(1);
    const sp = w.spell, pl = w.player;
    return { ok, due, at, force, scene, sc, spell: sp && sp.kind, inside: sp && sp.inside, who: pl.fig.art, foot: sp && Math.round(sp.floorY / 100), len: sp && Math.round((sp.exitY - sp.floorY) / 100), mood: window.M.moodOf(w) };
  });
  check('... and at her second, about 620 m, the squirrel\'s spell is cast, by a table (a climb rolls which, spell.mjs): the scene is the cast\'s, and the round after it the squirrel\'s in its tree, 130 m of it at the least, its own music', r.ok && r.due === 'squirrel' && r.force == null && r.at > 610 && r.at < 635 && r.scene && r.sc && r.sc.spell === 'squirrel' && r.sc.trick === 'acorn' && r.spell === 'squirrel' && r.inside === true && r.who === 'hollow' && r.len >= 130 && r.mood === 'hollow', r);
  await page.close();
}

// --- the simulator ---
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/dev/sim.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__simReady, null, { timeout: 30000 });
  const sim = await page.evaluate((table) => {
    const run = (o) => { const r = window.runSims({ runs: 6, skill: 'good', policy: 'bold', cap: 470, seedBase: 1, startM: 200, lives: 3, tune: { spells: { force: 'squirrel' } }, ...o }); return { spells: r.spells, squirrel: r.spellsSquirrel, done: r.spellsDone, cut: r.cutInSpell, ended: r.endedInSpell, leaps: r.leaps, acorns: r.acorns, stucks: r.stucks, hits: r.spellHits, time: r.spellsDone ? Math.round(r.spellTime / r.spellsDone) : 0, line: window.formatReport(r).split('\n').find((l) => l.startsWith("the witch's spells")) }; };
    const plain = window.runSims({ runs: 6, skill: 'good', policy: 'bold', cap: 470, seedBase: 1, startM: 200, lives: 3 });
    // (by a table: from 560 m, her second balcony at about 620 m)
    const second = window.runSims({ runs: 6, skill: 'good', policy: 'bold', cap: 860, seedBase: 1, startM: 560, lives: 3, tune: { spells: { at: table } } });
    return { played: run({}), kid: run({ skill: 'kid', policy: 'cautious' }), plain: { spells: plain.spells, squirrel: plain.spellsSquirrel },
      second: { spells: second.spells, squirrel: second.spellsSquirrel, frog: second.spellsFrog, done: second.spellsDone, ended: second.endedInSpell, at: second.topAt } };
  }, TABLE);
  check('the simulator\'s bots are made acorns of at 260 m and leap up the tree to its top: every tree begun is climbed, in about 43 s, some 20 to 30 leaps and 40 to 70 acorns each, and the report names the squirrel', sim.played.squirrel === 6 && sim.played.done + sim.played.cut === sim.played.spells && sim.played.done >= 6 && sim.played.ended === 0 && sim.played.time > 35 && sim.played.time < 55 && sim.played.leaps / sim.played.squirrel > 15 && sim.played.leaps / sim.played.squirrel < 40 && sim.played.acorns / sim.played.squirrel > 30 && /the squirrel 6:/.test(sim.played.line || ''), sim.played);
  check('a cautious kid\'s bot gets up it too, with fewer acorns', sim.kid.squirrel > 0 && sim.kid.done + sim.kid.cut + sim.kid.ended === sim.kid.spells && sim.kid.ended === 0 && sim.kid.acorns / sim.kid.squirrel < sim.played.acorns / sim.played.squirrel, sim.kid);
  check('as the game is, nothing is cast at her first balcony: the same climbs without the spell forced cast none', sim.plain.spells === 0 && sim.plain.squirrel === 0, sim.plain);
  check('... and by a table the bots meet the squirrel\'s at her second: climbs from 560 m cast it there and no frog\'s, and every tree is climbed', sim.second.squirrel === 6 && sim.second.spells === 6 && !sim.second.frog && sim.second.done === 6 && sim.second.ended === 0, sim.second);
  await page.close();
}

check('no errors on the way', errors.length === 0, errors.slice(0, 5));
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
