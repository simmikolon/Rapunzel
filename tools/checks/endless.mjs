// The endless climb on the towers' screen (web/src/title.js drawEndless, main.js `endless`, setTab, setEndless).
// The screen has a switch under its head: the towers, or the endless climb, which is not open before the second
// tower is climbed (a tap on it then changes nothing). Open, it shows a board of choices: where the climb starts
// (outside, inside), the weather it is climbed in (as it comes, or one kind all the way) and whether the tower's
// doors are open; each is in the world at once, CLIMB begins such a round, MENU out of it leads back to the
// screen as it was, and the next start has the switch and the choices again. The towers are a tap away and are
// as they were. A visit with a helper (?place=) begins at once from the title and has none of the choices in it.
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
  // a first start: the switch is there, the endless climb is not open, and a tap on it changes nothing
  const page = await open();
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const a = await state(page);
  await tap(page, 'tab.endless');
  const b = await state(page);
  await page.screenshot({ path: `${OUT}/endless_locked.png` });
  report('a first start: the switch is there, and the endless climb is not open', a.mode === 'towers' && a.zones.includes('tab.stages') && a.zones.includes('tab.endless') && a.zones.includes('tower1') && !a.open && a.staged
    && b.staged && !b.on && b.kept === null && !b.zones.some((id) => id.startsWith('en.')) && b.texts.includes('Opens when the second tower is climbed') && !page.errors.length, JSON.stringify({ a: [a.mode, a.open, a.zones], b: [b.staged, b.on, b.kept, b.texts], errors: page.errors }));
  // two towers climbed: it is open. Its board, and each choice in the world at once
  await page.evaluate(() => { const g = window.game; g.towers = { open: 3, best: [60, 150, 40], stars: [3, 2], time: [38, 122], suns: [41, 96] }; g.allBests.prince.inside = 236; g.noticeT = 0; g.save(); });
  await tap(page, 'tab.endless');
  await page.waitForTimeout(300);
  const c = await state(page);
  await page.screenshot({ path: `${OUT}/endless_first.png` });
  report('open once the second tower is climbed: the board of choices, the endless tower outside as it comes', c.open && !c.staged && c.on && c.climb === 'outside' && c.place === 'outside' && !c.route && c.weather === null && c.gates && c.gate
    && ['en.place.outside', 'en.place.inside', 'en.weather.auto', 'en.weather.storm', 'en.weather.golden', 'en.gates.open', 'en.gates.shut', 'play', 'back'].every((id) => c.zones.includes(id)) && !c.zones.includes('tower1')
    && c.texts.includes('START') && c.texts.includes('WEATHER') && c.texts.includes('DOORS') && c.texts.includes('as it comes') && c.texts.includes('in and out on the way') && c.kept && c.kept.on === 1 && !page.errors.length,
    JSON.stringify({ c: [c.staged, c.on, c.place, c.weather, c.gates, c.gate, c.zones, c.texts, c.kept], errors: page.errors }));
  await tap(page, 'en.weather.storm');
  const d = await state(page);
  await tap(page, 'en.place.inside');
  const e = await state(page);
  await tap(page, 'en.gates.shut');
  const f = await state(page);
  await page.screenshot({ path: `${OUT}/endless_inside_shut.png` });
  report('a choice is in the world at once: a storm all the way, a start inside, the doors shut', d.weather === 'storm' && d.now === 'storm' && d.place === 'outside' && d.texts.includes('a storm all the way: hard')
    && e.place === 'inside' && e.weather === 'storm' && e.now === 'clear' && e.gates && e.gate && e.best === 236 && e.texts.includes('236 m') && f.place === 'inside' && !f.gates && !f.gate && f.texts.includes('no weather inside the tower') && f.texts.includes('inside all the way')
    && f.kept.p === 'inside' && f.kept.w === 'storm' && f.kept.g === 0 && !page.errors.length, JSON.stringify({ d: [d.weather, d.now, d.place], e: [e.place, e.weather, e.now, e.gates, e.gate, e.best], f: [f.place, f.gates, f.gate, f.texts, f.kept], errors: page.errors }));
  // CLIMB begins such a round; MENU out of it leads back to the screen as it was
  await tap(page, 'play');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  await page.waitForTimeout(800);
  const up = await state(page);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  await tap(page, 'menu');
  await page.waitForTimeout(700);
  const back = await state(page);
  report('CLIMB begins the round as set up, and MENU leads back to the screen', up.mode === 'playing' && !up.route && up.place === 'inside' && !up.gates && !up.gate && up.weather === 'storm' && back.mode === 'towers' && !back.staged && back.zones.includes('en.gates.shut') && back.set.place === 'inside' && !page.errors.length,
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
  report('the next start has the switch and the choices again, and the towers are a tap away', !a.staged && a.on && a.place === 'inside' && a.set.weather === 'storm' && a.weather === 'storm' && !a.set.gates && !a.gates && !a.gate && b.mode === 'towers' && !b.staged && b.zones.includes('en.place.inside')
    && c.staged && !c.on && c.route && c.place === 'outside' && c.weather === null && c.gates && c.zones.includes('tower3') && !c.zones.some((id) => id.startsWith('en.')) && c.kept.on === undefined && c.kept.p === 'inside' && !page.errors.length,
    JSON.stringify({ a: [a.staged, a.on, a.place, a.set, a.gates], b: [b.mode, b.staged], c: [c.staged, c.on, c.route, c.place, c.weather, c.gates, c.kept], errors: page.errors }));
  await page.close();
}
{
  // a visit with a helper: PLAY begins at once, as the endless tower comes, whatever the choices are; and nothing of it is kept
  const page = await open('place=outside');
  const a = await state(page);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  const b = await state(page);
  report('a visit with ?place= begins at once and has none of the choices in it', a.direct && !a.staged && a.place === 'outside' && a.gates && a.weather === null && b.mode === 'playing' && b.gates && b.gate && b.weather === null && b.kept.p === 'inside' && b.kept.on === undefined && !page.errors.length,
    JSON.stringify({ a: [a.direct, a.staged, a.place, a.gates, a.weather], b: [b.mode, b.gates, b.weather, b.kept], errors: page.errors }));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
