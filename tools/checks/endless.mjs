// The endless climb, which is the game, on the screen behind PLAY (web/src/title.js drawEndless, main.js
// `endless`, setEndless; stages.js TOWERS).
// Since 2026-12-08 the towers are out of the menu: the screen has no switch under its head any more (it stood on
// the endless climb or on the towers, and a choice of the towers was kept), and a device that had chosen the
// towers comes up with the endless climb, what it has climbed of them kept as it was. A visit that asks for the
// towers has them (?stages=1, the key T), their chart on the screen and no switch, and nothing of it is kept.
// The title names no mode (the word ENDLESS stood over PLAY until 2026-12-09): over PLAY is his best, once he
// has one.
// The screen's picture has Rapunzel's balconies on the way and its board says how often he has reached her in
// one climb at the most (flow.js `top`). It shows one choice: the weather it is climbed in (as it comes, or one
// kind all the way), which is in the world at once and kept; CLIMB begins such a round, MENU out of it leads
// back to the screen as it was. The tower's doors are no choice any more (they were one until 2026-12-08): they
// are always open, a room behind each (flow.js `visit`; visits.mjs), and a save that had them shut has them
// open. Where it starts is no choice either (it was one until 2026-12-05): it starts on the lawn, the best
// shown is that start's, and a start inside that a device has kept is not taken up. A visit with a helper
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
    gates: w.level.gates, gate: !!w.level.legs || isFinite(w.level.nextGateY) /* (a door stands where the leg's row says, flow.js `legs`; without them by chance) */, best: g.best, h: w.heightM, kept: (JSON.parse(localStorage.getItem(SAVE) || '{}').en) || null, tw: (JSON.parse(localStorage.getItem(SAVE) || '{}').tw) || null, zones: g.input.buttonZones.map((z) => z.id), texts };
}, SAVE);
const tap = async (page, id) => {
  const at = await page.evaluate((id) => { const g = window.game; g.hud.layout(g.mode); const z = g.input.buttonZones.find((q) => q.id === id); if (!z) return null; const r = g.canvas.getBoundingClientRect(), k = r.width / 768; return [r.left + (z.x + z.w / 2) * k, r.top + (z.y + z.h / 2) * k]; }, id);
  if (!at) return false;
  await page.mouse.click(at[0], at[1]);
  await page.waitForTimeout(350);
  return true;
};
const reopen = async (page) => { await page.reload(); await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 }); await page.waitForTimeout(900); };
const noSwitch = (z) => !z.zones.some((id) => id.startsWith('tab.')) && !z.zones.some((id) => id.startsWith('en.gates')) && !z.texts.includes('TOWERS') && !z.texts.includes('DOORS');
{
  // a first start: the title and the screen are the endless climb's, with no switch and no towers, nothing climbed and nothing kept. Its board, and its choice in the world at once
  const page = await open();
  const t0 = await state(page);
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const a = await state(page);
  await page.screenshot({ path: `${OUT}/endless_first.png` });
  report('a first start: the title and the screen behind PLAY are the endless climb\'s (the title names no mode and no best yet), no switch and no towers on it, and nothing is kept yet',
    t0.mode === 'title' && !t0.staged && t0.on && !t0.route && t0.place === 'outside' && !t0.texts.includes('ENDLESS') && !t0.texts.some((x) => /^best /.test(x)) && !t0.texts.some((x) => /^TOWER \d/.test(x))
    && a.mode === 'towers' && noSwitch(a) && !a.zones.includes('tower1') && a.zones.includes('en.weather.auto') && a.open && !a.staged && a.on && !a.kept
    && a.texts.includes('up to Rapunzel, again and again') && a.texts.includes('RAPUNZEL IN ONE CLIMB') && a.texts.includes('not yet') && !page.errors.length,
    JSON.stringify({ t0: [t0.mode, t0.staged, t0.on, t0.route, t0.texts], a: [a.mode, a.open, a.staged, a.on, a.kept, a.zones], texts: a.texts, errors: page.errors }));
  // (his best, and how often he has reached her in one climb)
  await page.evaluate(() => { const g = window.game; g.allBests.prince.outside = 236; g.allBests.prince.inside = 987; g.allBests.prince.tops = 3; });
  await page.waitForTimeout(300);
  const c = await state(page);
  await page.screenshot({ path: `${OUT}/endless_best.png` });
  report('the board says his best and how often he has reached Rapunzel in one climb', c.texts.includes('236 m') && c.texts.includes('RAPUNZEL IN ONE CLIMB') && c.texts.includes('3 times') && !c.texts.includes('not yet'), JSON.stringify(c.texts));
  report('no start to choose: no START on the board, no button for one, the best is the one from the lawn (a best from a start inside is not shown)',
    !c.texts.includes('START') && !c.zones.some((id) => id.startsWith('en.place')) && c.set.place === undefined && c.texts.includes('236 m') && !c.texts.includes('987 m'), JSON.stringify({ zones: c.zones, set: c.set, texts: c.texts }));
  report('the board: the weather to choose and nothing else, the endless tower outside as it comes, its doors open', c.open && !c.staged && c.on && c.climb === 'outside' && c.place === 'outside' && !c.route && c.weather === null && c.gates && c.gate
    && ['en.weather.auto', 'en.weather.storm', 'en.weather.golden', 'play', 'back'].every((id) => c.zones.includes(id)) && c.zones.length === 9 && !c.zones.includes('tower1') && noSwitch(c) && c.set.gates === undefined
    && c.texts.includes('WEATHER') && c.texts.includes('as it comes') && !c.texts.includes('a room behind each door') && !c.kept && !page.errors.length,
    JSON.stringify({ c: [c.staged, c.on, c.place, c.weather, c.gates, c.gate, c.zones, c.texts, c.kept, c.set], errors: page.errors }));
  await tap(page, 'en.weather.storm');
  const d = await state(page);
  await page.screenshot({ path: `${OUT}/endless_storm.png` });
  report('the choice is in the world at once and kept: a storm all the way, the doors open as ever', d.weather === 'storm' && d.now === 'storm' && d.place === 'outside' && d.gates && d.gate && d.texts.includes('a storm all the way: hard')
    && d.kept.p === undefined && d.kept.w === 'storm' && d.kept.g === undefined && d.kept.on === undefined && !page.errors.length, JSON.stringify({ d: [d.weather, d.now, d.place, d.gates, d.gate, d.texts, d.kept], errors: page.errors }));
  // CLIMB begins such a round; MENU out of it leads back to the screen as it was
  await tap(page, 'play');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  await page.waitForTimeout(800);
  const up = await state(page);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  await tap(page, 'menu');
  await page.waitForTimeout(700);
  const back = await state(page);
  report('CLIMB begins the round as set up, and MENU leads back to the screen', up.mode === 'playing' && !up.route && up.place === 'outside' && up.gates && up.gate && up.weather === 'storm' && back.mode === 'towers' && !back.staged && noSwitch(back) && back.zones.includes('en.weather.storm') && back.set.weather === 'storm' && !page.errors.length,
    JSON.stringify({ up: [up.mode, up.route, up.place, up.gates, up.weather], back: [back.mode, back.staged, back.set, back.zones], errors: page.errors }));
  await page.close();
}
{
  // the next start: the weather is as it was left, and there is still nothing to switch
  const page = await open();
  const a = await state(page);
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const b = await state(page);
  report('the next start has the weather again, the endless climb and no switch', !a.staged && a.on && !a.route && a.place === 'outside' && a.set.weather === 'storm' && a.weather === 'storm' && a.gates && a.gate && b.mode === 'towers' && !b.staged && noSwitch(b) && !b.zones.includes('tower1')
    && b.texts.includes('a storm all the way: hard') && !page.errors.length, JSON.stringify({ a: [a.staged, a.on, a.place, a.set, a.gates], b: [b.mode, b.staged, b.zones], errors: page.errors }));
  await page.close();
}
{
  // a device that had chosen the towers, and had shut the endless climb's doors (a save from before 2026-12-08):
  // it comes up with the endless climb, its doors open; what it climbed of the towers is kept as it was
  const page = await open();
  const TW = { n: 3, b: [60, 150], s: [3, 2], t: [80, 200], u: [40, 90] };
  await page.evaluate(({ SAVE, TW }) => { localStorage.setItem(SAVE, JSON.stringify({ best: 412, tops: 1, tw: TW, en: { on: 0, w: 'rain', g: 0 }, story: 1, origin: 1 })); }, { SAVE, TW });
  await reopen(page);
  const a = await state(page);
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const b = await state(page);
  await page.screenshot({ path: `${OUT}/endless_was_towers.png` });
  await tap(page, 'en.weather.golden');
  const c = await state(page), T = await page.evaluate(() => ({ pick: window.game.pick, open: window.game.towers.open, stars: window.game.towers.stars.join() }));
  await tap(page, 'play');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  await page.waitForTimeout(600);
  const up = await state(page);
  report('a device that had chosen the towers and shut the doors: the title and the screen are the endless climb\'s, with its weather and his best, the doors open, no switch; CLIMB begins the endless climb',
    a.mode === 'title' && !a.staged && a.on && !a.route && !a.texts.includes('ENDLESS') && a.texts.includes('best 412 m') && !a.texts.some((x) => /^TOWER \d/.test(x)) && a.set.weather === 'rain' && a.weather === 'rain' && a.best === 412 && a.gates && a.gate
    && b.mode === 'towers' && !b.staged && noSwitch(b) && !b.zones.includes('tower1') && b.texts.includes('412 m') && b.texts.includes('once')
    && up.mode === 'playing' && !up.route && up.place === 'outside' && up.gates && up.gate && up.weather === 'golden' && !page.errors.length,
    JSON.stringify({ a: [a.mode, a.staged, a.on, a.route, a.set, a.best, a.gates, a.gate, a.texts], b: [b.mode, b.staged, b.zones], up: [up.mode, up.route, up.gates, up.weather], errors: page.errors }));
  report('what it had climbed of the towers is kept as it was, and nothing of the switch or the doors is kept any more', T.open === 3 && T.stars === '3,2' && JSON.stringify(c.tw) === JSON.stringify(TW) && c.kept.w === 'golden' && c.kept.on === undefined && c.kept.g === undefined,
    JSON.stringify({ T, tw: c.tw, kept: c.kept }));
  await page.close();
}
{
  // a visit that asks for the towers (they are for trying things out): the title and the screen are theirs, the
  // chart and no switch, CLIMB begins a tower's stage; nothing of it is kept, and the next plain start is the
  // endless climb
  const page = await open('stages=1');
  const a = await state(page);
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const b = await state(page);
  await page.screenshot({ path: `${OUT}/endless_towers_visit.png` });
  await tap(page, 'tower1');
  await tap(page, 'play');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  await page.waitForTimeout(500);
  const up = await state(page);
  report('a visit with ?stages=1 has the towers: their line on the title, their chart on the screen and no switch, and CLIMB begins a tower',
    a.mode === 'title' && a.staged && a.route && a.texts.some((x) => /^TOWER \d/.test(x)) && b.mode === 'towers' && b.staged && b.zones.includes('tower1') && b.zones.includes('tower7') && !b.zones.some((id) => id.startsWith('tab.') || id.startsWith('en.'))
    && b.texts.includes('reach Rapunzel') && up.mode === 'playing' && up.route && up.kept.on === undefined && !page.errors.length, JSON.stringify({ a: [a.mode, a.staged, a.route], b: [b.mode, b.staged, b.zones, b.texts], up: [up.mode, up.route, up.kept], errors: page.errors }));
  await page.close();
  const next = await open();
  const n = await state(next);
  report('and the start after it is the endless climb again', n.mode === 'title' && !n.staged && n.on && !n.route && n.set.weather === 'golden' && !next.errors.length, JSON.stringify({ n: [n.mode, n.staged, n.on, n.route, n.set], errors: next.errors }));
  // (the key T on the title: the towers for the visit; O: the endless tower as it comes)
  await next.keyboard.press('t'); await next.waitForTimeout(400);
  const t = await state(next);
  await next.keyboard.press('o'); await next.waitForTimeout(400);
  const o = await state(next);
  report('the key T has the towers for the visit, O the endless tower as it comes', t.staged && t.route && t.texts.some((x) => /^TOWER \d/.test(x)) && !o.staged && !o.route && o.direct && o.place === 'outside' && o.kept.on === undefined && !next.errors.length,
    JSON.stringify({ t: [t.staged, t.route], o: [o.staged, o.route, o.direct, o.place, o.kept], errors: next.errors }));
  await next.close();
}
{
  // a visit with a helper: PLAY begins at once, as the endless tower comes, whatever the choice is; and nothing of it is kept
  const page = await open('place=outside');
  const a = await state(page);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  const b = await state(page);
  report('a visit with ?place= begins at once and has none of the choices in it', a.direct && !a.staged && a.place === 'outside' && a.gates && a.weather === null && b.mode === 'playing' && b.gates && b.gate && b.weather === null && b.kept.p === undefined && b.kept.w === 'golden' && !page.errors.length,      // (what is kept is as the visit before left it: the golden hour)
    JSON.stringify({ a: [a.direct, a.staged, a.place, a.gates, a.weather], b: [b.mode, b.gates, b.weather, b.kept], errors: page.errors }));
  await page.close();
}
{
  // a device that had kept a start inside (the choice there was until 2026-12-05): it is not taken up. The climb
  // begins on the lawn, and the next thing kept has no start in it
  const page = await open();
  await page.evaluate((SAVE) => { const s = JSON.parse(localStorage.getItem(SAVE) || '{}'); s.en = { on: 1, p: 'inside', w: 'auto', g: 1 }; localStorage.setItem(SAVE, JSON.stringify(s)); }, SAVE);
  await reopen(page);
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
