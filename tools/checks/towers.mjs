// The towers on the title (web/src/title.js, main.js `towers` and `pick`): its sign shows the chart of the seven
// towers and nothing to choose a mode or a climber with; a first start has the first tower only; a tower climbed
// opens the next one and is kept, and the next start is at that one's foot; a tap on a tower he may climb chooses
// it (left and right too), a tap on one to come does not; a round that is over begins again at the tower he was
// in; the height is the height in that tower. Pictures of the title go to check-out/.
//   node tools/checks/towers.mjs      (needs tools/serve.py; DSF=2 for pictures to show)
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
let bad = 0;
const report = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
const context = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +process.env.DSF || 1 });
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
  // a first start: the first tower, the chart, PLAY; no boards for a mode or a climber
  const page = await open();
  const a = await state(page);
  await page.screenshot({ path: `${OUT}/towers_title_first.png` });
  const towers = a.zones.filter((id) => /^tower\d$/.test(id)).length;
  report('a first start offers the first tower', a.climb === 'stages' && a.who === 'prince' && a.open === 1 && a.pick === 1 && a.tower === 1 && a.key === 'glade' && towers === 7 && a.zones.includes('play') && a.zones.includes('settings') && a.zones.includes('sound')
    && !a.zones.some((id) => /^place|^who/.test(id)) && a.texts.some((t) => /^TOWER 1: 60 m$/.test(t)) && !page.errors.length, JSON.stringify({ a, errors: page.errors }));
  // a tower to come cannot be chosen
  await tap(page, 'tower3');
  const b = await state(page);
  report('a tower to come cannot be chosen', b.pick === 1 && b.tower === 1, JSON.stringify([b.pick, b.tower]));
  // he climbs the first tower (the round's clock held: onto its balcony, through the finale by a tap)
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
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
  const c = await state(page);
  report('a tower climbed opens the next one', c.mode === 'scene' && c.open === 2 && c.best[0] === 60 && c.pick === 2 && !page.errors.length, JSON.stringify({ c: [c.mode, c.open, c.best, c.pick], errors: page.errors }));
  await page.close();
}
{
  // the next start: it is kept, and the second tower's foot is behind the sign
  const page = await open();
  const a = await state(page);
  await page.screenshot({ path: `${OUT}/towers_title_second.png` });
  report('it is kept: the next start is at the second tower', a.open === 2 && a.best[0] === 60 && a.pick === 2 && a.tower === 2 && a.key === 'wood' && a.h <= 3 && a.all >= 60 && a.texts.some((t) => /^TOWER 2: 150 m$/.test(t)) && !page.errors.length, JSON.stringify({ a, errors: page.errors }));
  // a tap on the first one chooses it again; right is the second
  await tap(page, 'tower1');
  const b = await state(page);
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300);
  const c = await state(page);
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300);
  const d = await state(page);
  report('a tap on a tower he may climb chooses it, and left and right do', b.pick === 1 && b.tower === 1 && b.key === 'glade' && b.all <= 3 && b.texts.some((t) => /^TOWER 1: 60 m, climbed$/.test(t)) && c.pick === 2 && c.tower === 2 && d.pick === 2 && !page.errors.length, JSON.stringify({ b: [b.pick, b.tower, b.texts], c: [c.pick, c.tower], d: d.pick, errors: page.errors }));
  // a round in the second tower that ends: its best height is that tower's, and TRY AGAIN begins at its foot
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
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
  report('a round that is over begins again at the tower he was in', up.tower === 2 && up.h > 2 && up.h < 60 && over.best[1] === up.h && over.shown === up.h && over.open === 2 && (again.mode === 'countdown' || again.mode === 'playing') && again.tower === 2 && again.h <= 3 && !page.errors.length,
    JSON.stringify({ up: [up.tower, up.h, up.all], over: [over.best, over.shown, over.open], again: [again.mode, again.tower, again.h], errors: page.errors }));
  await page.close();
}
{
  // far on: the chart with five towers climbed, the sixth begun, the third chosen
  const page = await open();
  await page.evaluate(() => { const g = window.game; g.towers = { open: 6, best: [60, 150, 279, 460, 680, 310] }; g.setPick(3); });
  await page.waitForTimeout(900);
  const a = await state(page);
  await page.screenshot({ path: `${OUT}/towers_title_far.png` });
  report('far on: any tower climbed can be chosen', a.pick === 3 && a.tower === 3 && a.key === 'lawn' && a.all >= 210 && a.texts.some((t) => /^TOWER 3: 279 m, climbed$/.test(t)) && !page.errors.length, JSON.stringify({ a: [a.pick, a.tower, a.key, a.all, a.texts], errors: page.errors }));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
