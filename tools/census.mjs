// The census of the endless climb: what is built where, and what it does to a bot. It is the measure the climb's
// build-up is tuned by (web/src/journey.js, the table of levels): stretch by stretch (90 m) who is met for the
// first time and how many of them there are to 100 m of climb outside, what he stands on, what he gets, how long
// it takes, where lives are lost and where he is hit; then her balconies (when, and how many runs get there),
// the rooms behind the doors by the level they are in (their creatures to 100 m against the level's outside),
// and a verdict against the targets below. A stretch is one of the climb outside (journey.js outAt): with the legs
// a room or one of the witch's games lies between two and is none (a life lost in one is its stretch's).
//
//   python3 tools/serve.py &                          (the game, port 8000)
//   node tools/census.mjs [runs] [skill] [policy] [cap m] [lives|inf] [seedBase]
//   node tools/census.mjs 30 kid cautious 1500 3      a beginner with three lives
//   node tools/census.mjs 30 good bold 3500 3         a good player, the game as played
//   node tools/census.mjs 12 good bold 2000 inf       what is built, whoever plays (nobody's climb ends)
//   TUNE='{"journey":{...},"flow":{...},"fall":{...}}' before it tries other numbers (JOURNEY, its `from`, FLOW, FALL_LINE).
//
// The targets (Simon, 2026-12-15: the game builds up slowly, set your own measures):
//   - a level brings one new creature at a time: no stretch with more than two kinds never met before
//   - the creatures to 100 m rise by no more than 3 from one stretch to the next (2 until 2026-12-21: the table
//     is steeper since, and a level begins with a step)
//   - a level's rooms have about as many creatures to 100 m as its climb outside (2026-12-21)
//   - the first level costs no life, and nobody is met in it
//   - a beginner (kid cautious, 3 lives): 95 % reach her first balcony, 75 % her second
//   - a good player (good bold, 3 lives): the median climb about 3000 m
import { createRequire } from 'module';
const require = createRequire('/opt/node-tools/node_modules/');
const { chromium } = require('playwright');
const [,, runsArg = '20', skill = 'good', policy = 'bold', capArg = '1500', livesArg = '3', seedArg = '1'] = process.argv;
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto((process.env.GAME_URL || 'http://localhost:8000') + '/dev/sim.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.__simReady, null, { timeout: 15000 });
const out = await page.evaluate(async ({ runs, skill, policy, cap, lives, seedBase, tune }) => {
  const sim = await import('/dev/sim.js');
  const flow = await import('/src/flow.js'), spells = await import('/src/spells.js'), journey = await import('/src/journey.js'), config = await import('/src/config.js'), level = await import('/src/level.js');
  if (tune) { if (tune.flow) Object.assign(flow.FLOW, tune.flow); if (tune.spells) Object.assign(spells.SPELLS, tune.spells); if (tune.fall) Object.assign(config.FALL_LINE, tune.fall); if (tune.journey) { const { from, ...rest } = tune.journey; Object.assign(journey.JOURNEY, rest); if (from) Object.assign(journey.JOURNEY.from, from); } }
  const BAND = journey.JOURNEY.stretch;
  const B = [];      // by stretch
  // (by the climb outside: the world leaves its round's detours set, journey.js useDetours)
  const get = (y) => { const b = Math.max(0, Math.floor(journey.outAt(y) / BAND)); return B[b] || (B[b] = { reached: 0, e: {}, p: {}, k: {}, hits: {}, lost: 0, free: 0, secs: 0, out: 0 }); };
  const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
  // (and the rooms behind the doors, by the level they are in: what stands in them is counted by itself)
  const R = [], room = (y) => { const lv = journey.levelAt(y); return R[lv] || (R[lv] = { lv, rooms: 0, m: 0, secs: 0, e: {}, k: {}, hits: {}, lost: 0 }); };
  // (and the witch's games, in the order they are played in a climb: which, how hard, and what it cost)
  const G = [], game = (n) => G[n] || (G[n] = { n, kinds: {}, by: {}, hard: 0, began: 0, done: 0, secs: 0, hits: 0, lost: 0 });
  const tops = [], heights = [], firstLoss = [], times = [], ends = {}, topAt = [], topT = [];
  for (let i = 0; i < runs; i++) {
    const seenE = new Set(), seenP = new Set(), seenK = new Set(), reached = new Set();
    let step = 0, lastFairy = 0, lastFree = 0, lastT = 0, lastMax = 0, nTops = 0, lastVisit = null, lastIn = 0, lastGame = 0; const lastHits = {}, tt = [];
    const s = sim.runOne({ seed: seedBase + i, skill, policy, cap, lives: lives === 'inf' ? Infinity : +lives, maxTime: 3600, watch: (w, st, t) => {
      const pl = w.player, V = w.level.visit, outside = !V && !w.spell && !w.vault, here = get(pl.y), b = Math.floor(Math.max(0, journey.outAt(pl.maxY)) / BAND);
      const inside = !!V && !w.spell && !w.vault, rm = inside ? room(V.from) : null;
      const gm = w.spell ? game(w.level.games) : null;
      if (gm && lastGame !== gm.n) { gm.began++; inc(gm.kinds, w.spell.kind); gm.hard = w.level.spellHard || 0; }
      if (!gm && lastGame && !w.over) game(lastGame).done++;
      lastGame = gm ? gm.n : 0;
      if (gm) gm.secs += t - lastT;
      if (outside) { here.secs += t - lastT; if (pl.maxY > lastMax) get(lastMax).out += pl.maxY - lastMax; }
      if (inside) { if (V !== lastVisit) { lastVisit = V; lastIn = V.from; rm.rooms++; } rm.secs += t - lastT; if (pl.maxY > lastIn) { rm.m += Math.min(pl.maxY, V.due) - Math.min(lastIn, V.due); lastIn = pl.maxY; } }
      lastT = t; lastMax = Math.max(lastMax, pl.maxY);
      if (!reached.has(b)) { reached.add(b); get(pl.maxY).reached++; }
      for (const k in st.hits) if (st.hits[k] > (lastHits[k] || 0)) { inc(here.hits, k, st.hits[k] - (lastHits[k] || 0)); if (rm) inc(rm.hits, k, st.hits[k] - (lastHits[k] || 0)); if (gm) { gm.hits += st.hits[k] - (lastHits[k] || 0); inc(gm.by, k, st.hits[k] - (lastHits[k] || 0)); } lastHits[k] = st.hits[k]; }
      // (a life by how far he had come: a fall from a level's first rows ends under them)
      if (st.fairy > lastFairy) { get(pl.maxY).lost += st.fairy - lastFairy; if (rm) rm.lost += st.fairy - lastFairy; if (gm) gm.lost += st.fairy - lastFairy; lastFairy = st.fairy; }
      if ((st.freeFalls || 0) > lastFree) { get(pl.maxY).free += st.freeFalls - lastFree; lastFree = st.freeFalls; }
      if (st.tops.length > nTops) { nTops = st.tops.length; tt.push(Math.round(t)); }
      if (step++ % 20) return;
      if (inside) {
        for (const e of w.enemies) if (!seenE.has(e)) { seenE.add(e); inc(rm.e, e.kind); }
        for (const k of w.pickups) if (!seenK.has(k)) { seenK.add(k); inc(rm.k, k.kind === 'power' ? k.power : k.kind); }
      }
      if (!outside) return;      // (the outside's own rows only)
      for (const e of w.enemies) if (!seenE.has(e)) { seenE.add(e); inc(get(e.y != null ? e.y : pl.y).e, e.kind); }
      for (const p of w.platforms) if (!seenP.has(p)) { seenP.add(p); inc(get(p.y).p, p.kind.replace(/[LR]$/, '') + (p.dry ? ':dry' : p.len && p.len !== 'normal' ? ':' + p.len : '')); }
      for (const k of w.pickups) if (!seenK.has(k)) { seenK.add(k); inc(get(k.y).k, k.kind === 'power' ? k.power : k.kind); }
    } });
    tops.push(s.tops.length); topAt.push(s.tops.slice()); topT.push(tt);
    heights.push(Math.round(s.height)); times.push(Math.round(s.time)); inc(ends, s.cause);
    firstLoss.push(s.fairyAt.length ? Math.round(s.fairyAt[0]) : null);
  }
  // (the rows' names: the table as this climb has it, by the climb outside)
  const legs = level.legsOn();
  journey.useDetours(legs ? [] : null);
  const rows = B.map((g, b) => { const w = journey.woodAt(b * BAND + 1) || {}; return g && { ...g, m: b * BAND / 100, lv: journey.levelAt(b * BAND + 1), wood: w.key || 'above', n: w.n != null ? w.n : journey.lineAt(b * BAND + 1) }; });
  return { rows, rooms: R.filter(Boolean), games: G.filter(Boolean), tops, topAt, topT, heights, firstLoss, times, ends, legs, due: legs ? level.legsAbout(12).tops.map((y) => Math.round(y / 100)) : Array.from({ length: 12 }, (_, i) => Math.round(journey.topAt(i) / 100)),
    // (with the legs, what he comes to in order: a balcony of hers on the way, or the one a game of the witch's ends at)
    marks: legs ? ((A) => [...A.tops.map((y, i) => ({ y, i: i + 1 })), ...A.detours.filter((d) => d.game).map((d) => ({ y: d.y1, game: true }))].sort((a, b) => a.y - b.y))(level.legsAbout(12)) : null };
}, { runs: +runsArg, skill, policy, cap: +capArg, lives: livesArg, seedBase: +seedArg, tune: process.env.TUNE ? JSON.parse(process.env.TUNE) : null });

const runs = +runsArg, med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const QUIET = ['magpie', 'gingerbread', 'web', 'flask'];      // (who does not bite by itself, or is somebody's own thing)
const fmt = (o, n, d = 1) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / n).toFixed(d)}`).join(', ');
console.log(`census: ${runs} runs, ${skill} ${policy}, cap ${capArg} m, lives ${livesArg}, seeds from ${seedArg}. Per run that reached the stretch${out.legs ? ' (of the climb outside: rooms and the witch\'s games lie between)' : ''}; creatures to 100 m of climb outside.`);
const met = new Set(), had = new Set(), got = new Set(), verdict = [];
let prev = null;
const byLevel = {};      // (a level's climb outside: its creatures and its metres, for the rooms to be held against)
for (const g of out.rows) {
  if (!g || !g.reached) continue;
  const n = g.reached, outM = g.out / n / 100, biters = Object.entries(g.e).filter(([k]) => !QUIET.includes(k)).reduce((a, [, v]) => a + v, 0);
  const per = outM > 15 ? biters / n / outM * 100 : null, hits = Object.values(g.hits).reduce((a, v) => a + v, 0);
  const fresh = (o, seen, min) => Object.entries(o).filter(([k, v]) => v / n >= min && !seen.has(k)).map(([k]) => { seen.add(k); return k; });
  const newE = fresh(g.e, met, 0.2), newP = fresh(g.p, had, 0.3), newK = fresh(g.k, got, 0.15);
  console.log(`\n${String(g.m).padStart(5)} m  L${g.lv} ${g.wood.padEnd(10)} ${String(n).padStart(3)} runs  ${(g.secs / n).toFixed(0).padStart(3)} s  ${outM.toFixed(0).padStart(3)} m outside  creatures ${per == null ? '  - ' : per.toFixed(1).padStart(4)}/100 m (table ${(+g.n).toFixed(1)})  hits ${(hits / n).toFixed(2)}  lives lost ${(g.lost / n).toFixed(2)}${g.free ? `  free falls ${(g.free / n).toFixed(2)}` : ''}`);
  if (newE.length || newP.length || newK.length) console.log(`   NEW:   ${[...newE.map((k) => k.toUpperCase()), ...newP, ...newK].join(', ')}`);
  if (Object.keys(g.e).length) console.log(`   who:   ${fmt(g.e, n)}`);
  console.log(`   on:    ${fmt(g.p, n)}`);
  if (Object.keys(g.k).length) console.log(`   gets:  ${fmt(g.k, n)}`);
  if (hits) console.log(`   hit by: ${fmt(g.hits, n, 2)}`);
  const biting = newE.filter((k) => !QUIET.includes(k));
  if (biting.length > 2) verdict.push(`${g.m} m: ${biting.length} creatures new at once (${biting.join(', ')})`);
  if (per != null && prev != null && per - prev > 3 && n >= runs / 3) verdict.push(`${g.m} m: the creatures to 100 m step up by ${(per - prev).toFixed(1)} (${prev.toFixed(1)} to ${per.toFixed(1)})`);
  if (per != null) prev = per;
  if (per != null) { const L = byLevel[g.lv] || (byLevel[g.lv] = { c: 0, m: 0 }); L.c += biters / n; L.m += outM; }
  if (g.lv === 1 && (biters || g.lost)) verdict.push(`${g.m} m: the first level is not harmless (${biters} creatures, ${g.lost} lives lost in ${n} runs)`);
}
// The rooms behind the doors, level by level: how many creatures to 100 m of room, against the level's own outside.
if (out.rooms.length) {
  console.log(`\nthe rooms behind the doors, by the level they are in (per room; creatures to 100 m of room, and the level's outside beside it):`);
  for (const r of out.rooms) {
    if (!r.rooms) continue;
    const n = r.rooms, m = r.m / n / 100, biters = Object.entries(r.e).filter(([k]) => !QUIET.includes(k)).reduce((a, [, v]) => a + v, 0);
    const per = m > 15 ? biters / n / m * 100 : null, hits = Object.values(r.hits).reduce((a, v) => a + v, 0), L = byLevel[r.lv], outPer = L && L.m > 15 ? L.c / L.m * 100 : null;
    console.log(`  L${r.lv}  ${String(n).padStart(3)} rooms  ${(r.secs / n).toFixed(0).padStart(3)} s  ${m.toFixed(0).padStart(3)} m  creatures ${per == null ? '  - ' : per.toFixed(1).padStart(4)}/100 m (outside ${outPer == null ? '-' : outPer.toFixed(1)})  hits ${(hits / n).toFixed(2)}  lives lost ${(r.lost / n).toFixed(2)}`);
    if (Object.keys(r.e).length) console.log(`     who:   ${fmt(r.e, n)}`);
    if (Object.keys(r.k).length) console.log(`     gets:  ${fmt(r.k, n)}`);
    if (hits) console.log(`     hit by: ${fmt(r.hits, n, 2)}`);
    if (per != null && outPer != null && n >= runs / 3 && (per > outPer * 1.5 + 1 || per < outPer * 0.6 - 1)) verdict.push(`level ${r.lv}: its rooms have ${per.toFixed(1)} creatures to 100 m, its climb outside ${outPer.toFixed(1)}`);
  }
}
console.log(`\nher balconies (${out.legs ? 'about' : 'due'} at ${out.due.join(', ')} m${out.legs ? '; `game`: the balcony one of the witch\'s games ends at' : ''}):`);
for (let i = 0; i < 16; i++) {
  const got = out.topAt.filter((t) => t.length > i), mk = out.marks && out.marks[i];
  if (!got.length) break;
  console.log(`  ${(mk ? (mk.game ? 'game' : String(mk.i)) : String(i + 1)).padStart(4)}: ${String(Math.round(100 * got.length / runs)).padStart(3)} % of the runs, at ${med(got.map((t) => Math.round(t[i])))} m after ${med(out.topT.filter((t) => t.length > i).map((t) => t[i]))} s`);
}
// The witch's games, in the order a climb plays them: how hard each was cast (spells.js `harder`) and what it cost.
if (out.games.length) {
  console.log(`\nthe witch's games, in the order they are played (per game begun; \`came through\`: of those that began it):`);
  for (const g of out.games) {
    const n = g.began; if (!n) continue;
    console.log(`  ${String(g.n).padStart(2)}  ${fmt(g.kinds, n, 2).padEnd(26)} hardness ${g.hard.toFixed(2)}  ${String(n).padStart(3)} begun  ${(g.secs / n).toFixed(0).padStart(3)} s  hits ${(g.hits / n).toFixed(2)}  lives lost ${(g.lost / n).toFixed(2)}  came through ${String(Math.round(100 * g.done / n)).padStart(3)} %${g.hits ? '  hit by: ' + fmt(g.by, n, 2) : ''}`);
    if (n >= runs / 4 && g.lost / n > 1) verdict.push(`the witch's game number ${g.n} (${Object.keys(g.kinds).join(', ')}, hardness ${g.hard.toFixed(2)}) costs ${(g.lost / n).toFixed(2)} lives`);
  }
}
const lost = out.firstLoss.filter((x) => x != null);
console.log(`\nheight: median ${med(out.heights)} m (${Math.min(...out.heights)} to ${Math.max(...out.heights)}); time: median ${med(out.times)} s; first life lost at a median of ${lost.length ? med(lost) + ' m' : 'never'} (${lost.length} of ${runs} runs lost one); ends ${JSON.stringify(out.ends)}`);
console.log(verdict.length ? `\nagainst the targets:\n  ${verdict.join('\n  ')}` : '\nagainst the targets: nothing to say.');
if (errors.length) console.log('ERRORS:', errors.join(' | '));
await browser.close();
