// A first climb with its hints on (web/src/tips.js, the tutorial), measured: the simulator's bot climbs the
// endless tower as a device that has not been taught, and presses when a card waits for it. Card by card: in how
// many climbs it is asked and passed, when and how high; when her first balcony is reached; and the longest a
// card ever waited (a round that stands for good shows here). The simulator's bot boosts by itself too, so a card
// may be passed without being asked ("what he does by himself is not asked for").
//
//   python3 tools/serve.py &                          (the game, port 8000)
//   node tools/firstclimb.mjs [runs] [skill] [policy] [seconds at the most]
//   node tools/firstclimb.mjs 40 kid cautious 150     a beginner's first two and a half minutes
import { createRequire } from 'module';
const require = createRequire('/opt/node-tools/node_modules/');
const { chromium } = require('playwright');
const [,, runs = '40', skill = 'kid', policy = 'cautious', maxTime = '150'] = process.argv;
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto((process.env.GAME_URL || 'http://localhost:8000') + '/dev/sim.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.__simReady, null, { timeout: 15000 });
const out = await page.evaluate(async ([runs, skill, policy, maxTime]) => {
  const { runOne } = await import('/dev/sim.js');
  const res = [];
  for (let seed = 1; seed <= runs; seed++) {
    const r = { asked: {}, done: {}, waited: 0, top: null };
    let on = false, held = 0;
    const st = runOne({ seed, skill, policy, cap: 3000, maxTime, lives: 3, watch: (w, stats, t) => {
      if (!on) { on = true; w.hints({}); }      // (a device that has passed none of them)
      const n = w.tips.now, m = Math.round(w.player.maxY / 100);
      if (n && n.state === 'ask' && !(n.kind in r.asked)) r.asked[n.kind] = [t, m];
      for (const k of Object.keys(w.tips.done || {})) if (w.tips.done[k] && !(k in r.done)) r.done[k] = [t, m];
      if (w.tops > 0 && !r.top) r.top = [t, m];
      if (w.tips.holding) { held += 1 / 120; if (held > 0.5) w.input.boostQueued = 1; r.waited = Math.max(r.waited, held); }      // (half a second to read it, then the press)
      else held = 0;
    } });
    res.push({ ...r, h: st.height, t: st.time, cause: st.cause });
  }
  return res;
}, [+runs, skill, policy, +maxTime]);
await browser.close();
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? Math.round(s[Math.floor(s.length / 2)]) : '-'; };
const KINDS = { steer: 'STEER', boost: 'BOOST', punch: 'BOOST THROUGH ENEMIES', pogo: 'BOUNCE ON ENEMIES', fall: 'FALLING? BOOST!' };
console.log(`${out.length} first climbs with the hints on, ${skill} ${policy}, three lives, ${maxTime} s at the most`);
for (const k of Object.keys(KINDS)) {
  const a = out.filter((r) => r.asked[k]), d = out.filter((r) => r.done[k]);
  console.log(`  ${KINDS[k].padEnd(22)} asked in ${String(a.length).padStart(2)} (median ${med(a.map((r) => r.asked[k][0]))} s, ${med(a.map((r) => r.asked[k][1]))} m)   passed in ${String(d.length).padStart(2)} (median ${med(d.map((r) => r.done[k][0]))} s, ${med(d.map((r) => r.done[k][1]))} m)`);
}
const four = out.filter((r) => ['steer', 'boost', 'punch', 'pogo'].every((k) => r.done[k])).length, tops = out.filter((r) => r.top);
console.log(`  the four passed in ${four}, all five in ${out.filter((r) => Object.keys(KINDS).every((k) => r.done[k])).length}; her first balcony in ${tops.length}, at a median of ${med(tops.map((r) => r.top[0]))} s`);
console.log(`  height: median ${med(out.map((r) => r.h))} m; the longest a card waited: ${Math.max(...out.map((r) => r.waited)).toFixed(2)} s; ends ${JSON.stringify(out.reduce((o, r) => (o[r.cause] = (o[r.cause] || 0) + 1, o), {}))}`);
if (errors.length) { console.log('errors:', errors); process.exit(1); }
