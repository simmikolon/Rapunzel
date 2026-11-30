// The stats (web/src/stats.js): what is done in all the rounds is counted as it happens and kept on the device,
// and the title's STATS board leads to a screen that shows it. A first start has nothing counted and a screen of
// shadows; in a round the world's hooks count (a bounce, a boost, an enemy beaten by its kind, a heart lost by
// what took it, a life, a fall, what is collected, the metres and the suns the round got), a pause writes it, and
// the next start has it again; a visit with a helper that makes the round another one (?at=) counts nothing; a
// save that cannot be read is nothing counted, not an error. Pictures go to check-out/.
//   node tools/checks/stats.mjs      (needs tools/serve.py; DSF=2 for pictures to show)
import { launch, begin, GAME, OUT } from './lib.mjs';
const browser = await launch();
let bad = 0;
const report = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
const context = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +process.env.DSF || 1 });
const KEY = 'bouncealot.web.v1.stats';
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
const state = (page) => page.evaluate((KEY) => {
  const g = window.game;
  g.hud.layout(g.mode);
  const texts = []; for (const L of g.gfx.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) texts.push(t.text);
  return { mode: g.mode, on: g.stats.on, v: JSON.parse(JSON.stringify(g.stats.v)), kept: (() => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return 'unreadable'; } })(), zones: g.input.buttonZones.map((z) => z.id), texts };
}, KEY);
const tap = async (page, id) => {
  const at = await page.evaluate((id) => { const g = window.game; g.hud.layout(g.mode); const z = g.input.buttonZones.find((q) => q.id === id); if (!z) return null; const r = g.canvas.getBoundingClientRect(), k = r.width / 768; return [r.left + (z.x + z.w / 2) * k, r.top + (z.y + z.h / 2) * k]; }, id);
  if (!at) return false;
  await page.mouse.click(at[0], at[1]);
  await page.waitForTimeout(350);
  return true;
};
// What a round does, by the world's own hooks (the game's clock held): two bounces, a boost, a crow stomped, the
// scissors and a hand out of a window knocked away, a squirrel's and a web's bite, a fall, a heart, a lantern, a
// sun, a star, a door, a chest, and 25 m up.
const play = (page) => page.evaluate(() => {
  const g = window.game, w = g.world, pl = w.player;
  if (!g.heldUpdate) { g.heldUpdate = g.update; g.update = () => {}; }
  const m0 = w.climbM, suns0 = w.suns, at = { x: pl.x, y: pl.y };
  const branch = w.platforms.find((p) => p.kind === 'branchL' || p.kind === 'branchR') || { kind: 'ledge' };
  w.onPlayerLand(pl, branch); w.onPlayerLand(pl, branch); w.onPlayerLand(pl, w.platforms.find((p) => p.kind === 'ground'));
  w.onPlayerBoost(pl);
  w.onPlayerStomp(pl, { kind: 'crow', ...at });
  w.onBoostPunch(pl, { kind: 'scissors', ...at }); w.onBoostPunch(pl, { kind: 'grabber', ...at });
  w.onPlayerHurt(pl, { kind: 'squirrel' }); w.onPlayerHurt(pl, { kind: 'web' }); w.onPlayerHurt(pl, { kind: 'squirrel' });
  w.onPlayerDie(pl, 'fell'); w.onPlayerDie(pl, 'caught');
  w.collect({ kind: 'heart', ...at }); w.collect({ kind: 'lantern', ...at }); w.collect({ kind: 'sun', ...at });
  w.givePower('star');
  w.onGatePass(pl, null); w.onChest(pl, null); w.onVaultEnter(pl, { suns: 0 });
  pl.maxY += 2500;
  for (let i = 0; i < 120; i++) g.stats.tick(1 / 60);
  const got = { m: w.climbM - m0, suns: w.suns - suns0 };
  g.setMode('paused');
  return got;
});
{
  // a first start: the title has the board, nothing is counted, nothing is kept; the screen is a sign with nothing
  // of the game behind it, and BACK is the title
  const page = await open();
  const a = await state(page);
  await tap(page, 'stats');
  await page.waitForTimeout(900);
  const b = await state(page);
  const drawn = await page.evaluate(() => { const L = window.game.gfx.layers; return { world: L.world.ns, bg: L.bg.ns, hud: L.hud.ns }; });
  await page.screenshot({ path: `${OUT}/stats_first.png` });
  await tap(page, 'back');
  await page.waitForTimeout(400);
  const c = await state(page);
  const none = (v) => v.rounds === 0 && v.m === 0 && v.suns === 0 && v.lives === 0 && !Object.keys(v.beaten).length && !Object.keys(v.hits).length && !Object.keys(v.powers).length;
  report('a first start: the title\'s STATS board, nothing counted, a screen of its own and BACK', a.zones.includes('stats') && a.on && none(a.v) && a.kept === null && b.mode === 'stats' && b.zones.join() === 'back'
    && drawn.world === 0 && drawn.bg === 0 && drawn.hud > 100 && b.texts.includes('ROUNDS') && b.texts.includes('not yet') && b.texts.includes('collected') && b.texts.includes('beaten') && c.mode === 'title' && !page.errors.length,
    JSON.stringify({ a: [a.zones, a.on, a.kept], b: [b.mode, b.zones, b.texts], drawn, c: c.mode, errors: page.errors }));

  // a round: what happens is counted, and a pause writes it
  await begin(page);
  const got = await play(page);
  const d = await state(page), v = d.v, k = d.kept || {};
  report('a round is counted by what happens in it, and a pause writes it', v.rounds === 1 && v.bounces === 2 && v.boosts === 1 && v.beaten.crow === 1 && v.beaten.witch === 1 && v.beaten.guard === 1 && v.hits.squirrel === 2 && v.hits.spider === 1
    && v.lives === 2 && v.falls === 1 && v.hearts === 1 && v.lanterns === 1 && v.powers.star === 1 && v.doors === 1 && v.chests === 1 && v.vaults === 1 && got.m >= 24 && v.m === got.m && got.suns >= 1 && v.suns === got.suns && Math.abs(v.time - 2) < 0.01
    && k.rounds === 1 && k.m === v.m && k.suns === v.suns && k.time === 2 && k.beaten && k.beaten.witch === 1 && k.hits && k.hits.squirrel === 2 && !page.errors.length, JSON.stringify({ v, got, kept: k, errors: page.errors }));
  await page.close();
}
{
  // the next start has it again, and the screen shows it; a second round adds to it
  const page = await open();
  const a = await state(page);
  await tap(page, 'stats');
  await page.waitForTimeout(900);
  const b = await state(page);
  await page.screenshot({ path: `${OUT}/stats_kept.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  const c = await state(page);
  await begin(page);
  await play(page);
  const d = await state(page);
  report('the next start has it again, the screen shows it, and a second round adds to it', a.v.rounds === 1 && a.v.beaten.witch === 1 && a.v.hits.squirrel === 2 && a.v.m >= 24 && b.mode === 'stats' && b.texts.includes(`${a.v.m} m`) && b.texts.includes('squirrels')
    && b.texts.includes('25 m') && c.mode === 'title' && d.v.rounds === 2 && d.v.beaten.crow === 2 && d.v.m >= 48 && d.kept.rounds === 2 && !page.errors.length, JSON.stringify({ a: a.v, b: b.texts, c: c.mode, d: d.v, errors: page.errors }));
  await page.close();
}
{
  // a visit with a helper that makes the round another one counts nothing
  const page = await open('at=150');
  const a = await state(page);
  await begin(page);
  await play(page);
  const b = await state(page);
  report('a visit with ?at= counts nothing', !a.on && b.v.rounds === 2 && b.v.beaten.crow === 2 && b.kept.rounds === 2 && b.v.m === a.v.m && !page.errors.length, JSON.stringify({ on: a.on, v: b.v, errors: page.errors }));
  await page.close();
}
{
  // a save that cannot be read: nothing counted, and no error
  const page = await open();
  await page.evaluate((KEY) => localStorage.setItem(KEY, '{"rounds":"x","m":-5,"beaten":7,"hits":{"crow":"many","bat":3}'), KEY);
  await page.reload();
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 });
  const a = await state(page);
  await page.evaluate((KEY) => localStorage.setItem(KEY, '{"rounds":"x","m":-5,"beaten":7,"hits":{"crow":"many","bat":3}}'), KEY);
  await page.reload();
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 });
  const b = await state(page);
  report('a save that cannot be read is nothing counted; one with nonsense in it keeps what is a number', a.v.rounds === 0 && a.v.m === 0 && b.v.rounds === 0 && b.v.m === 0 && !Object.keys(b.v.beaten).length && b.v.hits.bat === 3 && b.v.hits.crow === undefined && !page.errors.length,
    JSON.stringify({ a: a.v, b: b.v, errors: page.errors }));
  // far on, on a tall screen: the sign is as high as the screen and everything is on it
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    Object.assign(window.game.stats.v, { rounds: 87, m: 12480, time: 11520, bounces: 15203, boosts: 1204, doors: 31, vaults: 2, chests: 4, tops: 5, suns: 13412, hearts: 38, lanterns: 61, lives: 143, falls: 96,
      powers: { star: 9, cloak: 4, spring: 12, magnet: 7 }, beaten: { squirrel: 112, crow: 64, spider: 23, bat: 8, guard: 5, pot: 2, cat: 1, witch: 3 }, hits: { crow: 41, squirrel: 30, spider: 12, lightning: 4, witch: 2, other: 3 } });
  });
  await page.waitForTimeout(600);
  await tap(page, 'stats');
  await page.waitForTimeout(900);
  const c = await state(page);
  const fits = await page.evaluate(async () => { const { statsLayout } = await import('/src/stats.js'); const { H } = await import('/src/config.js'); const L = statsLayout(); return { H, top: L.sign.y, bottom: L.sign.y + L.sign.h, lost: L.lost }; });
  await page.screenshot({ path: `${OUT}/stats_far.png` });
  report('far on, on a tall screen: the sign is as high as the screen, the numbers are on it', c.mode === 'stats' && fits.H > 1500 && fits.top >= 0 && fits.bottom <= fits.H && fits.bottom > fits.H - 120 && fits.lost + 172 < fits.bottom
    && c.texts.includes('12,480 m') && c.texts.includes('3 h 12 min') && c.texts.includes('5 times') && c.texts.includes('13k') && c.texts.includes('112') && c.texts.includes('92') && c.texts.includes('crows') && !page.errors.length,
    JSON.stringify({ c: c.texts, fits, errors: page.errors }));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
