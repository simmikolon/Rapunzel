// How the snow's flakes move (web/src/weather.js SNOW): the weather's own drawing is called with a recorder in
// place of the renderer, at instants a fifth of a second apart, and the flakes' speeds are read off.
//   node tools/checks/snow.mjs
// - a flake falls as fast ten minutes into a round as ten seconds into it, in a snowfall and in a blizzard (its
//   place is the snow's own clocks times its speed, not the round's clock times a speed that the wind changes);
// - the camera's climb moves it straight down, not sideways along the wind's lean;
// - far to near the bands go by faster, and the near one no more than a little faster than the prince's plane;
// - what the tower hides of the bands behind it is not drawn.
import { launch, GAME } from './lib.mjs';
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 432, height: 768 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${GAME}/?at=150&fx=off&weather=snow`);
await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
const out = await page.evaluate(() => {
  const game = window.game, wx = game.world.bg.weather;
  game.update = () => {}; game.draw = () => {};
  const BANDS = ['deep', 'far', 'mid', 'near'], dt = 1 / 60, N = 12, CLIMB = 1400;
  const recorder = () => { const list = []; return { list, rect(x, y, w) { list.push([x, y, w]); }, blit(s, x, y, o) { list.push([x, y, s.w * ((o && o.sx) || 1)]); }, halo() {}, beam() {}, line() {} }; };
  const camAt = (y) => ({ y, ox: 0, oy: 0, rise: 0, layerY(f) { return -100 + (y + 100) * f; } });
  const median = (v) => v.slice().sort((a, b) => a - b)[Math.floor(v.length / 2)];
  let clock = 0;
  const runTo = (t) => { for (; clock < t - 1e-9; clock += dt) wx.update(dt, clock + dt, null); };
  // a band's flakes over a fifth of a second, the camera climbing at `c` px/s: the median of their speeds down the
  // picture and sideways (px/s)
  const speeds = (band, k, c) => {
    const draw = (y) => { const g = recorder(); wx.snow(g, band, camAt(y), clock, k); return g.list; };
    const a = draw(15000), t0 = clock;
    runTo(t0 + N * dt);
    const b = draw(15000 + c * N * dt), vy = [], vx = [];
    for (let i = 0; i < a.length; i++) { const dy = b[i][1] - a[i][1], dx = b[i][0] - a[i][0]; if (Math.abs(dy) < 600 && Math.abs(dx) < 400) { vy.push(dy / (N * dt)); vx.push(dx / (N * dt)); } }
    return { vy: median(vy), vx: median(vx) };
  };
  const res = { fall: {}, side: {}, climb: {}, hidden: {} };
  for (const kind of ['snow', 'blizzard']) {
    wx.want(kind, true); wx.reset(); clock = 0; wx.fallen = 0; wx.blown = 0; wx.slant = 0;
    const k = kind === 'blizzard' ? 1.6 : 1, fall = res.fall[kind] = {};
    for (const band of BANDS) fall[band] = { early: [], late: [] };
    // eight instants across the breeze's period, early in a round and ten minutes into it
    for (const [when, t0] of [['early', 10], ['late', 600]]) for (let i = 0; i < 8; i++) for (const band of BANDS) { runTo(Math.max(clock, t0 + i * 2.1)); fall[band][when].push(speeds(band, k, 0).vy); }
    if (kind === 'snow') for (const band of BANDS) { const still = speeds(band, k, 0), up = speeds(band, k, CLIMB); res.side[band] = { still: still.vx, climbing: up.vx }; res.climb[band] = { still: still.vy, climbing: up.vy }; }
  }
  // what the passes behind the tower draw where the wall is (its middle 360 px of 440), and the pass before it
  wx.want('snow', true);
  const inWall = (name) => { const g = recorder(); wx[name](g, camAt(15000), clock, 0); return g.list.filter((q) => q[2] <= 24 && q[0] > 204 && q[0] < 564).length; };
  res.hidden = { deep: inWall('drawDeep'), far: inWall('drawFar'), mid: inWall('drawMid') };
  return { res, CLIMB };
});
const { res, CLIMB } = out, fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
for (const kind of ['snow', 'blizzard']) for (const [band, f] of Object.entries(res.fall[kind])) {
  const all = [...f.early, ...f.late], lo = Math.min(...all), hi = Math.max(...all), most = kind === 'snow' ? 1.35 : 2.6;
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  check(lo > 0 && hi <= Math.max(lo * most, lo + 15), `${kind}, ${band}: falls at ${lo.toFixed(0)} to ${hi.toFixed(0)} px/s, never upward, whatever the round's clock`);
  check(Math.abs(mean(f.late) - mean(f.early)) <= Math.max(10, mean(f.early) * 0.25), `${kind}, ${band}: as fast ten minutes into a round (${mean(f.late).toFixed(0)}) as ten seconds into it (${mean(f.early).toFixed(0)})`);
}
for (const [band, v] of Object.entries(res.side)) check(Math.abs(v.climbing - v.still) <= 10, `${band}: the camera's climb moves no flake sideways (${v.still.toFixed(0)} px/s still, ${v.climbing.toFixed(0)} climbing)`);
const up = Object.values(res.climb).map((v) => v.climbing);
check(up.every((v, i) => i === 0 || v > up[i - 1]), `far to near the bands go by faster when the camera climbs (${up.map((v) => v.toFixed(0)).join(', ')} px/s at ${CLIMB})`);
const near = res.climb.near, against = near.climbing - CLIMB;
check(against > near.still && against <= near.still * 2.5, `the near flakes fall at ${near.still.toFixed(0)} px/s and at ${against.toFixed(0)} against the prince's plane while the camera climbs: faster, and no more than 2.5 times`);
check(res.hidden.deep === 0 && res.hidden.far === 0 && res.hidden.mid > 20, `behind the tower's wall nothing of the far bands is drawn (deep ${res.hidden.deep}, far ${res.hidden.far}; before it ${res.hidden.mid})`);
check(errors.length === 0, `no error in the page${errors.length ? ': ' + errors.join(' | ') : ''}`);
await browser.close();
if (fails.length) { console.log(`\n${fails.length} failed`); process.exit(1); }
console.log('\nsnow: all fine');
