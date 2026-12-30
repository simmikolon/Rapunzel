// Fewer branches in the endless tower from level 3 on (web/src/flow.js `thin`; level.js thinAt, makeRow, chanceOf;
// journey.js `from.thin`, `from.alone`). On the simulator's page, 24 climbs built up to the end of level 7 with the rule
// and without: under the stretch it begins in every thing is the same; from there on fewer branches, as many ribbons as
// before, not many fewer creatures; every row still within a bounce of the one under it, and a ribbon that hangs alone no
// further over a branch than it may (config.js LAYER_GAP_CAP), none alone in a planned cut of the braid; as it was by
// ?thin=0. Pictures of the same tower with and without.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const listen = (page) => { page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); };
const built = async (query, off) => {
  const page = await browser.newPage(); listen(page);
  await page.goto(`${GAME}/dev/sim.html?rapunzel=0${query}`);
  const r = await page.evaluate(async (off) => {
    const { World } = await import('/src/world.js'), { FLOW } = await import('/src/flow.js'), J = await import('/src/journey.js'), C = await import('/src/config.js'), { buildAllArt } = await import('/src/art/index.js');
    if (off) FLOW.thin = null;
    const art = buildAllArt(), rows = J.JOURNEY.woods.length, L = J.JOURNEY.stretch, from = J.JOURNEY.from.thin, N = 24, QUIET = { magpie: 1, web: 1, flask: 1 };
    const at = Array.from({ length: rows }, () => ({ br: 0, rib: 0, foe: 0 })), low = [], bad = { gap: 0, alone: 0, cut: 0 }; let alone = 0, most = 0;
    for (let s = 1; s <= N; s++) {
      const w = new World({ art, input: { axis: 0 }, best: 0 }), P = new Set(), E = new Set(), cuts = []; w.endlessLives = 1; w.level.gates = false; w.reset(s, 'outside');
      for (let y = 1000; y < rows * L + 1000; y += 800) {
        w.cam.y = y; w.player.maxY = y; const V = w.level;
        if (V.cutPlan && y > V.cutPlan.until) V.cutDone(); if (V.flockPlan && y > V.flockPlan.to) V.flockDone();
        V.generateUpTo(y + 2400); if (V.cutPlan && !cuts.includes(V.cutPlan)) cuts.push(V.cutPlan);
        w.platforms.forEach((p) => P.add(p)); w.enemies.forEach((e) => E.add(e));
      }
      const ps = [...P].filter((p) => p.kind !== 'ground' && p.y < rows * L).sort((a, b) => a.y - b.y);
      for (const p of ps) { const d = at[Math.floor(p.y / L)]; if (/^(branch|willow)/.test(p.kind)) d.br++; else if (p.kind === 'ribbon') d.rib++; if (p.y < from - 1000) low.push(`${s}${p.kind}${Math.round(p.x)},${Math.round(p.y)}`); }
      for (const e of E) { const d = at[Math.floor(e.y / L)]; if (d && !QUIET[e.kind]) d.foe++; }
      // row by row: whatever is within 60 px in height is one
      const R = []; for (const p of ps) { const r = R[R.length - 1]; if (r && p.y - r.y < 60) r.ps.push(p); else R.push({ y: p.y, ps: [p] }); }
      for (let i = 1; i < R.length; i++) {
        const a = R[i - 1], b = R[i], g = b.y - a.y; if (b.y < from || b.ps.some((p) => p.fig) || a.ps.some((p) => p.fig)) continue;
        if (g > 600) bad.gap++;      // (a bounce is 648 px; over 540 now and then with the rule and without: a balcony hangs on the slower layer)
        if (b.ps.length > 1 || b.ps[0].kind !== 'ribbon' || !a.ps.some((p) => /^(branch|willow)/.test(p.kind))) continue;
        alone++; most = Math.max(most, Math.round(g)); if (g > (a.ps.every((p) => p.dry) ? C.LAYER_GAP_CAP_DRY : C.LAYER_GAP_CAP) + 40) bad.alone++;      // (a row's things lie up to 16 px over and under it)
        if (cuts.some((c) => b.y > c.from + 100 && b.y < c.until - 100)) bad.cut++;
      }
    }
    const per = (f, a, b) => at.slice(a, b).reduce((n, d) => n + d[f], 0) / N / ((b - a) * L / 10000), k = Math.round(from / L), l4 = J.JOURNEY.woods.findIndex((w) => w.lv === 4), one = (x) => +x.toFixed(1), sum = (a, b) => ({ branches: one(per('br', a, b)), ribbons: one(per('rib', a, b)), creatures: one(per('foe', a, b)) });
    return { rule: FLOW.thin, below: sum(0, k), level3: sum(k, l4), above: sum(l4, rows), alone: alone / N, most, bad, low: low.join(' ') };
  }, off);
  await page.close(); return r;
};
const [on, was, url] = await Promise.all([built('', false), built('', true), built('&thin=0', false)]);
const show = ({ below, level3, above }) => ({ below, level3, above }), near = (a, b, d) => Math.abs(a - b) <= d * b;
check('levels 1 and 2 are as they were, thing for thing', on.low === was.low && on.low.length > 1000, { things: on.low.split(' ').length });
check('fewer branches from level 3 on, and from level 4 on a sixth fewer', on.level3.branches < was.level3.branches * 0.92 && on.above.branches < was.above.branches * 0.85, { with: show(on), without: show(was) });
check('as many ribbons as before, and not many fewer creatures', near(on.level3.ribbons, was.level3.ribbons, 0.1) && near(on.above.ribbons, was.above.ribbons, 0.1) && near(on.level3.creatures, was.level3.creatures, 0.2) && near(on.above.creatures, was.above.creatures, 0.15), { with: [on.level3.creatures, on.above.creatures], without: [was.level3.creatures, was.above.creatures] });
check('every row within a bounce of the last, a ribbon alone no further over a branch than it may, none alone in a cut', on.alone > 20 && !on.bad.gap && !on.bad.alone && !on.bad.cut, { aloneInAClimb: on.alone, mostOverABranch: on.most, bad: on.bad, without: was.bad });
check('?thin=0 is the tower as it was', url.rule === null && url.level3.branches === was.level3.branches && url.above.creatures === was.above.creatures, show(url));

for (const [name, q] of [['with', ''], ['without', '&thin=0']]) {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) }); listen(page);
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&ctl=1&at=280&weather=clear${q}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 }); await page.waitForTimeout(400);
  await page.keyboard.press('Space'); await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(() => { window.game.update = () => {}; }); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/fewer_branches_${name}.png` }); await page.close();
}
await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
