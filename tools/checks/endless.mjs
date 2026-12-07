// The endless climb on the towers' screen (web/src/title.js drawEndless, main.js `endless`, setTab, setEndless).
// The screen has a switch under its head: the endless climb, open from the start (until 2026-12-01 it waited for
// the second tower), or the towers. The switch stands on the endless climb on a device that has never set it
// (since 2026-12-07: it is what the game is unless the towers are chosen; a save from before, which kept only
// that it stood on the endless climb, counts as never set), and a choice of the towers is kept as one. Its
// picture has Rapunzel's balconies on the way and its board says how often he has reached her in one climb at
// the most (flow.js `top`). It shows a board of choices: the weather it is climbed in (as it
// comes, or one kind all the way) and whether the tower's doors are open (a room behind each, flow.js `visit`;
// visits.mjs); each is in the world at once, CLIMB begins such a round, MENU out of it leads back to the
// screen as it was, and the next start has the switch and the choices again. Where it starts is no choice any
// more (it was one until 2026-12-05): it starts on the lawn, the best shown is that start's, and a start inside
// that a device has kept is not taken up. The towers are a tap away and are as they were. A visit with a helper
// (?place=) begins at once from the title and has none of the choices in it.
// Pictures go to check-out/.
//   node tools/checks/endless.mjs      (needs tools/serve.py; DSF=2 for pictures to show)
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
let bad = 0;
const report = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
const context = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +process.env.DSF || 1 });
const SAVE = 'bouncealot.web.v1';
const open = async (query = '') => {
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.goto(`${GAME}/?story=0&fx=off${query ? '&' + query : ''}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 });
  await page.waitForTimeout(900);
  return page;
};
const state = (page) => page.evaluate((SAVE) => {
  const g = window.game, w = g.world;
  g.hud.layout(g.mode);
  const texts = []; for (const L of g.gfx.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) texts.push(t.text);
  return { mode: g.mode, staged: g.staged, climb: g.climb, open: g.endlessOpen, on: g.endlessOn, direct: g.direct, set: { ...g.endless }, place: w.placeName, route: !!w.route, weather: w.forceWeather || null, now: w.weatherKind(),
    gates: w.level.gates, gate: isFinite(w.level.nextGateY), best: g.best, h: w.heightM, kept: (JSON.parse(localStorage.getItem(SAVE) || '{}').en) || null, zones: g.input.buttonZones.map((z) => z.id), texts };
}, SAVE);
const tap = async (page, id) => {
  const at = await page.evaluate((id) => { const g = window.game; g.hud.layout(g.mode); const z = g.input.buttonZones.find((q) => q.id === id); if (!z) return null; const r = g.canvas.getBoundingClientRect(), k = r.width / 768; return [r.left + (z.x + z.w / 2) * k, r.top + (z.y + z.h / 2) * k]; }, id);
  if (!at) return false;
  await page.mouse.click(at[0], at[1]);
  await page.waitForTimeout(350);
  return true;
};
{
  // a first start: the switch is there and stands on the endless climb, nothing climbed and nothing kept. Its board, and each choice in the world at once
  const page = await open();
  const t0 = await state(page);
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const a = await state(page);
  const tabs = await page.evaluate(() => { const g = window.game; g.hud.layout(g.mode); const x = (id) => g.input.buttonZones.find((z) => z.id === id).x; return [x('tab.endless'), x('tab.stages')]; });
  await page.screenshot({ path: `${OUT}/endless_first.png` });
  report('a first start: the title and the screen are the endless climb\'s, the switch stands on it (the endless climb first, the towers beside it) and nothing is kept yet',
    t0.mode === 'title' && !t0.staged && t0.on && !t0.route && t0.place === 'outside' && t0.texts.includes('ENDLESS') && !t0.texts.some((x) => /^TOWER \d/.test(x))
    && a.mode === 'towers' && a.zones.includes('tab.stages') && a.zones.includes('tab.endless') && !a.zones.includes('tower1') && a.zones.includes('en.weather.auto') && a.open && !a.staged && a.on && !a.kept && tabs[0] < tabs[1]
    && a.texts.includes('up to Rapunzel, again and again') && a.texts.includes('RAPUNZEL IN ONE CLIMB') && a.texts.includes('not yet') && !page.errors.length,
    JSON.stringify({ t0: [t0.mode, t0.staged, t0.on, t0.route], a: [a.mode, a.open, a.staged, a.on, a.kept, a.zones], tabs, texts: a.texts, errors: page.errors }));
  // (his best, and how often he has reached her in one climb)
  await page.evaluate(() => { const g = window.game; g.allBests.prince.outside = 236; g.allBests.prince.inside = 987; g.allBests.prince.tops = 3; });
  await tap(page, 'tab.endless');
  await page.waitForTimeout(300);
  const c = await state(page);
  await page.screenshot({ path: `${OUT}/endless_best.png` });
  report('the board says his best and how often he has reached Rapunzel in one climb', c.texts.includes('236 m') && c.texts.includes('RAPUNZEL IN ONE CLIMB') && c.texts.includes('3 times') && !c.texts.includes('not yet'), JSON.stringify(c.texts));
  report('no start to choose: no START on the board, no button for one, the best is the one from the lawn (a best from a start inside is not shown)',
    !c.texts.includes('START') && !c.zones.some((id) => id.startsWith('en.place')) && c.set.place === undefined && c.texts.includes('236 m') && !c.texts.includes('987 m'), JSON.stringify({ zones: c.zones, set: c.set, texts: c.texts }));
  report('the board of choices, the endless tower outside as it comes', c.open && !c.staged && c.on && c.climb === 'outside' && c.place === 'outside' && !c.route && c.weather === null && c.gates && c.gate
    && ['en.weather.auto', 'en.weather.storm', 'en.weather.golden', 'en.gates.open', 'en.gates.shut', 'play', 'back'].every((id) => c.zones.includes(id)) && !c.zones.includes('tower1')
    && c.texts.includes('WEATHER') && c.texts.includes('DOORS') && c.texts.includes('as it comes') && c.texts.includes('a room behind each door') && !c.kept && !page.errors.length,
    JSON.stringify({ c: [c.staged, c.on, c.place, c.weather, c.gates, c.gate, c.zones, c.texts, c.kept], errors: page.errors }));
  await tap(page, 'en.weather.storm');
  const d = await state(page);
  await tap(page, 'en.gates.shut');
  const f = await state(page);
  await page.screenshot({ path: `${OUT}/endless_storm_shut.png` });
  report('a choice is in the world at once: a storm all the way, the doors shut', d.weather === 'storm' && d.now === 'storm' && d.place === 'outside' && d.gates && d.gate && d.texts.includes('a storm all the way: hard')
    && f.place === 'outside' && f.weather === 'storm' && f.now === 'storm' && !f.gates && !f.gate && f.texts.includes('a storm all the way: hard') && f.texts.includes('outside all the way')
    && f.kept.p === undefined && f.kept.w === 'storm' && f.kept.g === 0 && f.kept.on === 1 && !page.errors.length, JSON.stringify({ d: [d.weather, d.now, d.place, d.gates, d.gate], f: [f.place, f.gates, f.gate, f.texts, f.kept], errors: page.errors }));
  // CLIMB begins such a round; MENU out of it leads back to the screen as it was
  await tap(page, 'play');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  await page.waitForTimeout(800);
  const up = await state(page);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  await tap(page, 'menu');
  await page.waitForTimeout(700);
  const back = await state(page);
  report('CLIMB begins the round as set up, and MENU leads back to the screen', up.mode === 'playing' && !up.route && up.place === 'outside' && !up.gates && !up.gate && up.weather === 'storm' && back.mode === 'towers' && !back.staged && back.zones.includes('en.gates.shut') && !back.set.gates && back.set.weather === 'storm' && !page.errors.length,
    JSON.stringify({ up: [up.mode, up.route, up.place, up.gates, up.weather], back: [back.mode, back.staged, back.set], errors: page.errors }));
  await page.close();
}
{
  // the next start: the switch and the choices are as they were left; the towers are a tap away and as they were
  const page = await open();
  const a = await state(page);
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const b = await state(page);
  await tap(page, 'tab.stages');
  await page.waitForTimeout(300);
  const c = await state(page);
  await page.screenshot({ path: `${OUT}/endless_towers_again.png` });
  report('the next start has the switch and the choices again, and the towers are a tap away', !a.staged && a.on && a.place === 'outside' && a.set.weather === 'storm' && a.weather === 'storm' && !a.set.gates && !a.gates && !a.gate && b.mode === 'towers' && !b.staged && b.zones.includes('en.gates.shut')
    && c.staged && !c.on && c.route && c.place === 'outside' && c.weather === null && c.gates && c.zones.includes('tower1') && !c.zones.some((id) => id.startsWith('en.')) && c.kept.on === 0 && c.kept.p === undefined && c.kept.w === 'storm' && !page.errors.length,
    JSON.stringify({ a: [a.staged, a.on, a.place, a.set, a.gates], b: [b.mode, b.staged], c: [c.staged, c.on, c.route, c.place, c.weather, c.gates, c.kept], errors: page.errors }));
  await page.close();
}
{
  // the towers were chosen: the start after that has them, on the title and on the screen, and the endless climb is a tap away
  const page = await open();
  const a = await state(page);
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const b = await state(page);
  await tap(page, 'tab.endless');
  await page.waitForTimeout(300);
  const c = await state(page);
  report('a choice of the towers is kept: the next start has them, and the endless climb is a tap away', a.mode === 'title' && a.staged && !a.on && a.route && a.texts.some((x) => /^TOWER \d/.test(x)) && b.mode === 'towers' && b.staged && b.zones.includes('tower1')
    && !c.staged && c.on && !c.route && c.kept.on === 1 && c.set.weather === 'storm' && !page.errors.length, JSON.stringify({ a: [a.mode, a.staged, a.on, a.route], b: [b.mode, b.staged], c: [c.staged, c.on, c.route, c.kept], errors: page.errors }));
  await page.close();
}
{
  // a save from before the endless climb was what the switch stands on: it kept `on` only where the switch stood
  // on the endless climb, so one without it counts as never set, towers climbed or not
  const page = await open();
  await page.evaluate((SAVE) => { localStorage.setItem(SAVE, JSON.stringify({ best: 412, tw: { n: 3, b: [60, 150], s: [3, 2], t: [80, 200], u: [40, 90] }, en: { w: 'rain', g: 1 }, story: 1, origin: 1 })); }, SAVE);
  await page.reload();
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 });
  await page.waitForTimeout(900);
  const a = await state(page);
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const b = await state(page);
  await tap(page, 'tab.stages');
  await page.waitForTimeout(300);
  const c = await state(page), T = await page.evaluate(() => ({ pick: window.game.pick, open: window.game.towers.open, stars: window.game.towers.stars.join() }));
  report('a save from before, which never kept a choice of the towers: the endless climb with its choices and his best, and his towers are as they were',
    !a.staged && a.on && !a.route && a.set.weather === 'rain' && a.best === 412 && b.mode === 'towers' && !b.staged && b.texts.includes('412 m') && c.staged && c.zones.includes('tower3') && c.kept.on === 0 && T.pick === 3 && T.open === 3 && T.stars === '3,2' && !page.errors.length,
    JSON.stringify({ a: [a.staged, a.on, a.route, a.set, a.best], b: [b.mode, b.staged], c: [c.staged, c.kept], T, errors: page.errors }));
  await page.close();
}
{
  // a visit with a helper: PLAY begins at once, as the endless tower comes, whatever the choices are; and nothing of it is kept
  const page = await open('place=outside');
  const a = await state(page);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  const b = await state(page);
  report('a visit with ?place= begins at once and has none of the choices in it', a.direct && !a.staged && a.place === 'outside' && a.gates && a.weather === null && b.mode === 'playing' && b.gates && b.gate && b.weather === null && b.kept.p === undefined && b.kept.w === 'rain' && b.kept.on === 0 && !page.errors.length,      // (what is kept is as the visit before left it: the towers chosen, rain)
    JSON.stringify({ a: [a.direct, a.staged, a.place, a.gates, a.weather], b: [b.mode, b.gates, b.weather, b.kept], errors: page.errors }));
  await page.close();
}
{
  // a device that had kept a start inside (the choice there was until 2026-12-05): it is not taken up. The climb
  // begins on the lawn, and the next thing kept has no start in it
  const page = await open();
  await page.evaluate((SAVE) => { const s = JSON.parse(localStorage.getItem(SAVE) || '{}'); s.en = { on: 1, p: 'inside', w: 'auto', g: 1 }; localStorage.setItem(SAVE, JSON.stringify(s)); }, SAVE);
  await page.reload();
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 });
  await page.waitForTimeout(900);
  const a = await state(page);
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const b = await state(page);
  await page.screenshot({ path: `${OUT}/endless_kept_inside.png` });
  await tap(page, 'en.weather.snow');
  await tap(page, 'play');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  await page.waitForTimeout(600);
  const c = await state(page);
  report('a start inside that a device had kept is not taken up: the endless climb is outside on the title and on the board, CLIMB begins it on the lawn with a room behind its doors, and what is kept next has no start in it',
    a.on && !a.staged && a.place === 'outside' && a.set.place === undefined && b.mode === 'towers' && b.place === 'outside' && !b.zones.some((id) => id.startsWith('en.place')) && c.mode === 'playing' && c.place === 'outside' && !c.route && c.gates && c.gate && c.h < 20
    && c.kept.p === undefined && c.kept.w === 'snow' && !page.errors.length, JSON.stringify({ a: [a.on, a.staged, a.place, a.set], b: [b.mode, b.place], c: [c.mode, c.place, c.gates, c.gate, c.h, c.kept], errors: page.errors }));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
