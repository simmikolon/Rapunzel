// The title and the towers' screen (web/src/title.js, main.js `towers` and `pick`). The title is a small sign over
// the lawn, which is not dimmed: the name, PLAY with a line that says how far he is, the settings and sound;
// nothing to choose a mode or a climber with. PLAY leads to the towers' screen, a sign as high as the screen with
// nothing of the game behind it: the chart of the seven, where a tap on a tower he may climb chooses it (left and
// right too) and a tap on one to come does not, and what there is to say of the one chosen; BACK is the title,
// CLIMB begins the round; MENU out of a round leads back to it. A first start has the first tower only; a tower climbed opens the next one and has its stars, its
// time and its suns, which are kept; the next start is at that one's foot; a round that is over begins again at
// the tower he was in; the height is the height in that tower. (The visits ask for the towers with ?stages=1: a
// plain start is the endless climb since 2026-12-07, endless.mjs.) Pictures go to check-out/.
//   node tools/checks/towers.mjs      (needs tools/serve.py; DSF=2 for pictures to show)
import { launch, begin, GAME, OUT } from './lib.mjs';
const browser = await launch();
let bad = 0;
const report = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
const context = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +process.env.DSF || 1 });
const open = async (query = '') => {
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.goto(`${GAME}/?story=0&fx=off&stages=1${query ? '&' + query : ''}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 });
  await page.waitForTimeout(900);
  return page;
};
const state = (page) => page.evaluate(() => {
  const g = window.game, w = g.world, st = w.level.stage;
  g.hud.layout(g.mode);
  const texts = []; for (const L of g.gfx.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) texts.push(t.text);
  return { mode: g.mode, climb: g.climb, who: g.who, open: g.towers.open, best: g.towers.best.slice(), pick: g.pick, tower: st ? st.tower + 1 : 0, key: st && st.key, h: w.heightM, all: w.climbM, shown: g.best, zones: g.input.buttonZones.map((z) => z.id), texts };
});
const tap = async (page, id) => {
  const at = await page.evaluate((id) => { const g = window.game; g.hud.layout(g.mode); const z = g.input.buttonZones.find((q) => q.id === id); if (!z) return null; const r = g.canvas.getBoundingClientRect(), k = r.width / 768; return [r.left + (z.x + z.w / 2) * k, r.top + (z.y + z.h / 2) * k]; }, id);
  if (!at) return false;
  await page.mouse.click(at[0], at[1]);
  await page.waitForTimeout(350);
  return true;
};
{
  // a first start with the towers: the small sign, the first tower; no boards for a mode or a climber, no chart on it
  const page = await open();
  const a = await state(page);
  await page.screenshot({ path: `${OUT}/towers_title_first.png` });
  const sign = await page.evaluate(async () => { const { SIGNS } = await import('/src/hud.js'); return { h: SIGNS.title.h, rows: Object.keys(SIGNS.title.at) }; });
  report('a first start: a small sign, PLAY and the first tower', a.climb === 'stages' && a.who === 'prince' && a.open === 1 && a.pick === 1 && a.tower === 1 && a.key === 'glade' && sign.h < 600 && a.zones.join() === 'play,sound,origin,stats,settings,story'
    && a.texts.includes('TOWER 1') && a.texts.includes('STATS') && a.texts.includes('SETTINGS') && !page.errors.length, JSON.stringify({ a, sign, errors: page.errors }));
  // PLAY leads to the towers' screen: the world behind it is not drawn; a tower to come cannot be chosen; BACK
  await tap(page, 'play');
  await page.waitForTimeout(900);
  const b = await state(page);
  const drawn = await page.evaluate(() => { const g = window.game, L = g.gfx.layers; return { world: L.world.ns, bg: L.bg.ns, hud: L.hud.ns }; });
  await page.screenshot({ path: `${OUT}/towers_screen_first.png` });
  await tap(page, 'tower3');
  const c = await state(page);
  await tap(page, 'back');
  await page.waitForTimeout(400);
  const d = await state(page);
  report('the towers\' screen: the chart, nothing of the game behind it, and BACK', b.mode === 'towers' && b.zones.filter((id) => /^tower\d$/.test(id)).length === 7 && b.zones.includes('back') && b.zones.includes('play') && drawn.world === 0 && drawn.bg === 0 && drawn.hud > 100
    && b.texts.includes('HEIGHT') && b.texts.includes('60 m') && b.texts.includes('reach Rapunzel') && c.pick === 1 && d.mode === 'title' && !page.errors.length, JSON.stringify({ b: [b.mode, b.zones, b.texts], drawn, c: c.pick, d: d.mode, errors: page.errors }));
  // CLIMB on the towers' screen begins the round
  await tap(page, 'play');
  await page.waitForTimeout(700);
  const on = await state(page);
  await tap(page, 'play');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  report('PLAY leads to the towers\' screen, and CLIMB there begins the round', on.mode === 'towers' && !page.errors.length, JSON.stringify({ on: on.mode, errors: page.errors }));
  // he climbs the first tower (the round's clock held: onto its balcony), without a hit
  await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player;
    g.heldUpdate = g.update; g.update = () => {};
    w.level.generateUpTo(1e6);
    const end = w.level.stage.end;
    w.cam.jumpTo(w.cam.cap); w.cam.target = w.cam.cap;
    for (const p of w.platforms) p.update(0, w.time, (ly) => w.bg.braidX(ly, w.time), w.cam);
    pl.x = 0; pl.y = end.floorY + 40; pl.prevY = pl.y; pl.vy = 0; pl.maxY = pl.y; pl.setState('falling'); pl.landedOn = null;
    w.enemies.length = 0;
    for (let i = 0; i < 600 && g.mode !== 'scene'; i++) g.heldUpdate.call(g, 1 / 60);
  });
  const e = await page.evaluate(() => { const g = window.game, T = g.towers; return { mode: g.mode, open: T.open, best: T.best.slice(), stars: T.stars.slice(), time: T.time.slice(), suns: T.suns.slice(), pick: g.pick, shown: g.scene && g.scene.stars }; });
  report('a tower climbed opens the next one and has its stars', e.mode === 'scene' && e.open === 2 && e.best[0] === 60 && e.stars[0] === 3 && e.time[0] >= 1 && e.pick === 2 && e.shown === 3 && !page.errors.length, JSON.stringify({ e, errors: page.errors }));
  await page.close();
}
{
  // the next start: it is kept, and the second tower's foot is behind the sign
  const page = await open();
  const a = await state(page);
  await page.screenshot({ path: `${OUT}/towers_title_second.png` });
  const kept = await page.evaluate(() => { const T = window.game.towers; return { stars: T.stars.slice(), time: T.time.slice() }; });
  report('it is kept: the next start is at the second tower', a.open === 2 && a.best[0] === 60 && kept.stars[0] === 3 && kept.time[0] >= 1 && a.pick === 2 && a.tower === 2 && a.key === 'wood' && a.h <= 3 && a.all >= 60 && a.texts.includes('TOWER 2') && !page.errors.length, JSON.stringify({ a, kept, errors: page.errors }));
  // on the towers' screen: a tap on the first one chooses it again; right is the second
  await tap(page, 'play');
  await page.waitForTimeout(700);
  await tap(page, 'tower1');
  const b = await state(page);
  await page.screenshot({ path: `${OUT}/towers_screen_second.png` });
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300);
  const c = await state(page);
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300);
  const d = await state(page);
  report('a tap on a tower he may climb chooses it, and left and right do', b.pick === 1 && b.tower === 1 && b.key === 'glade' && b.all <= 3 && b.texts.includes('climbed') && c.pick === 2 && c.tower === 2 && d.pick === 2 && !page.errors.length, JSON.stringify({ b: [b.pick, b.tower, b.texts], c: [c.pick, c.tower], d: d.pick, errors: page.errors }));
  // a round in the second tower that ends: its best height is that tower's, and TRY AGAIN begins at its foot
  // (the height is the one at the round's end: felled on his way up, he rises on for a moment)
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  await begin(page);
  await page.waitForTimeout(2500);
  const up = await state(page);
  await page.evaluate(() => { const w = window.game.world; w.lives = 1; w.player.die('fell'); });
  await page.waitForFunction(() => window.game.mode === 'gameover', null, { timeout: 15000 });
  const over = await state(page);
  await page.evaluate(() => { const g = window.game; g.modeT = 30; });
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'countdown' || window.game.mode === 'playing', null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  const again = await state(page);
  report('a round that is over begins again at the tower he was in', up.tower === 2 && up.h > 2 && up.h < 60 && over.h >= up.h && over.best[1] === over.h && over.shown === over.h && over.open === 2 && (again.mode === 'countdown' || again.mode === 'playing') && again.tower === 2 && again.h <= 3 && !page.errors.length,
    JSON.stringify({ up: [up.tower, up.h, up.all], over: [over.best, over.shown, over.open, over.h], again: [again.mode, again.tower, again.h], errors: page.errors }));
  // MENU out of a round (the pause's sign) leads to the towers' screen, and BACK from there to the title
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await tap(page, 'menu');
  await page.waitForTimeout(600);
  const hub = await state(page);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  const home = await state(page);
  report('MENU out of a round leads to the towers\' screen', hub.mode === 'towers' && hub.pick === 2 && hub.tower === 2 && home.mode === 'title' && !page.errors.length, JSON.stringify({ hub: [hub.mode, hub.pick, hub.tower], home: home.mode, errors: page.errors }));
  await page.close();
}
{
  // far on: five towers climbed, the sixth begun, the third chosen on the towers' screen; a tall phone's screen
  const page = await open();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await page.evaluate(() => { const g = window.game; g.towers = { open: 6, best: [60, 150, 279, 460, 680, 310], stars: [3, 2, 3, 1, 2], time: [31, 97, 205, 371, 590], suns: [38, 74, 131, 190, 266] }; g.setPick(3); g.setMode('towers'); });
  await page.waitForTimeout(900);
  const a = await state(page);
  const fits = await page.evaluate(async () => { const { towersLayout } = await import('/src/hud.js'); const { H } = await import('/src/config.js'); const L = towersLayout(); return { H, top: L.sign.y, bottom: L.sign.y + L.sign.h, chart: L.chart.h }; });
  await page.screenshot({ path: `${OUT}/towers_screen_far.png` });
  report('far on, on a tall screen: the sign is as high as the screen, any tower climbed can be chosen', a.mode === 'towers' && a.pick === 3 && a.tower === 3 && a.key === 'lawn' && a.all >= 210 && a.texts.includes('3:25') && a.texts.includes('131') && fits.H > 1600 && fits.top >= 0 && fits.bottom <= fits.H && fits.chart > 600 && !page.errors.length,
    JSON.stringify({ a: [a.mode, a.pick, a.tower, a.key, a.all, a.texts], fits, errors: page.errors }));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
