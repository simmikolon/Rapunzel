// Game Center (web/src/gamecenter.js, platform.js `gc`; the app's side is ios/App/GameCenter.swift). The page is
// given a stand-in for the iOS shell (window.webkit.messageHandlers.native and window.__native, as the shell
// injects them), and what it sends is caught. In a browser there is no Game Center: no button, nothing sent. In the
// app: nothing before he is signed in; once he is, the boards get his kept bests and the achievements what is kept
// (a best height from the boards above this device's is taken as his best); in a round a height past an
// achievement's number earns it at once, a spell's game ended and a chain of three do; the round's end sends its
// scores; a visit with a helper (?at=) sends nothing from its round. The stats' screen has the button (a cup) only
// while there is Game Center, and a tap on it asks the shell to open it. Pictures go to check-out/.
//   node tools/checks/gamecenter.mjs      (needs tools/serve.py; DSF=2 for pictures to show)
import { launch, begin, GAME, OUT } from './lib.mjs';
const browser = await launch();
let bad = 0;
const report = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
const context = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +process.env.DSF || 1 });
const H = 'bouncealot.height', R = 'bouncealot.rapunzel', A = (id) => 'bouncealot.' + id;
// the shell, as ios/App/NativeBridge.swift is to the page: the saved values at document start, messages caught
const shell = (saved) => {
  window.__sent = [];
  window.webkit = { messageHandlers: { native: { postMessage: (m) => window.__sent.push(JSON.parse(JSON.stringify(m))) } } };
  window.__native = { platform: 'ios', storage: saved, tilt: { available: false }, safe: { top: 0, bottom: 0, left: 0, right: 0 } };
};
const open = async (query = '', saved = {}, native = true) => {
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  if (native) await page.addInitScript(shell, saved);
  await page.goto(`${GAME}/?story=0&fx=off${query ? '&' + query : ''}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 });
  await page.waitForTimeout(600);
  return page;
};
const sent = (page) => page.evaluate(() => { const s = (window.__sent || []).filter((m) => m.type.startsWith('gc.')); window.__sent && (window.__sent.length = 0); return s; });
const zones = (page) => page.evaluate(() => { const g = window.game; g.hud.layout(g.mode); return g.input.buttonZones.map((z) => z.id); });
const tap = async (page, id) => {
  const at = await page.evaluate((id) => { const g = window.game; g.hud.layout(g.mode); const z = g.input.buttonZones.find((q) => q.id === id); if (!z) return null; const r = g.canvas.getBoundingClientRect(), k = r.width / 768; return [r.left + (z.x + z.w / 2) * k, r.top + (z.y + z.h / 2) * k]; }, id);
  if (!at) return false;
  await page.mouse.click(at[0], at[1]);
  await page.waitForTimeout(350);
  return true;
};
const signIn = (page, best = {}) => page.evaluate((best) => window.__nativeGC({ available: true, signedIn: true, best }), best);
const ach = (list, id) => { const m = list.filter((x) => x.type === 'gc.achieve' && x.id === A(id)); return m.length ? m[m.length - 1].percent : null; };
const score = (list, board) => { const m = list.filter((x) => x.type === 'gc.score' && x.board === board); return m.length ? m[m.length - 1].value : null; };
// A round's moments, by the world's hooks (the game's clock held): up to `m` metres, a spell's game ended, a chain.
const climb = (page, m) => page.evaluate((m) => {
  const g = window.game, w = g.world, pl = w.player;
  if (!g.heldUpdate) { g.heldUpdate = g.update; g.update = () => {}; }
  pl.maxY += m * 100 - w.heightM * 100 + 50;
  g.gc.tick(w);
  return w.heightM;
}, m);

{
  // a browser: no Game Center, no button, nothing in the way
  const page = await open('', {}, false);
  const a = await page.evaluate(() => ({ state: window.game.gc.available, signed: window.game.gc.signedIn }));
  await tap(page, 'stats');
  await page.waitForTimeout(700);
  const z = await zones(page);
  report('a browser: no Game Center, no button on the stats\' screen', !a.state && !a.signed && z.join() === 'back' && !page.errors.length, JSON.stringify({ a, z, errors: page.errors }));
  await page.close();
}
{
  // the app, not signed in: nothing sent, no button; then a sign-in to show: the button, and a tap asks for it
  const saved = { 'bouncealot.web.v1': JSON.stringify({ best: 640, tops: 2, way: 2 }), 'bouncealot.web.v1.stats': JSON.stringify({ rounds: 5, tops: 3, beaten: { crow: 40, squirrel: 30 }, spells: { squirrel: 1 }, most: { chain: 2, suns: 120 } }) };
  const page = await open('', saved);
  const a = await sent(page);
  await tap(page, 'stats');
  await page.waitForTimeout(700);
  const z0 = await zones(page);
  await page.evaluate(() => window.__nativeGC({ available: true, signedIn: false }));
  await page.waitForTimeout(300);
  const z1 = await zones(page);
  const b = await sent(page);
  await tap(page, 'gc');
  const c = await sent(page);
  await page.screenshot({ path: `${OUT}/gamecenter_stats.png` });
  report('the app, not signed in: nothing sent; the button once there is a sign-in to show, and a tap asks to open it', !a.length && z0.join() === 'back' && z1.join() === 'back,gc' && !b.length && c.length === 1 && c[0].type === 'gc.open' && !page.errors.length,
    JSON.stringify({ a, z0, z1, b, c, errors: page.errors }));

  // signed in, with a best on the boards above this device's: it is taken, and everything kept is sent
  await signIn(page, { [H]: 1234, [R]: 1 });
  const d = await sent(page);
  const best = await page.evaluate(() => ({ outside: window.game.allBests.prince.outside, tops: window.game.allBests.prince.tops, kept: JSON.parse(window.__native.storage['bouncealot.web.v1']).best }));
  report('signed in: his best from the boards is taken, the boards and the achievements get what is kept',
    best.outside === 1234 && best.tops === 2 && best.kept === 1234 && score(d, H) === 1234 && score(d, R) === 2
    && ach(d, 'height_100') === 100 && ach(d, 'height_1000') === 100 && ach(d, 'height_2000') === 61 && ach(d, 'rapunzel_1') === 100 && ach(d, 'rapunzel_3') === 66
    && ach(d, 'spell_squirrel') === 100 && ach(d, 'spell_frog') === null && ach(d, 'chain_3') === 66 && ach(d, 'suns_100') === 100 && ach(d, 'beaten_100') === 70 && ach(d, 'beaten_every') === 9 && !page.errors.length,
    JSON.stringify({ best, d, errors: page.errors }));

  // a round: past 2000 m the achievement comes at once; a spell's game, a chain of three; the round's end its scores
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await begin(page);
  await sent(page);
  const h1 = await climb(page, 1500);
  const e = await sent(page);
  const h2 = await climb(page, 2010);
  const f = await sent(page);
  await page.evaluate(() => { const w = window.game.world, pl = w.player; w.onSpellEnd(pl, 'frog'); w.onChain(pl, 2); w.onChain(pl, 3); });
  const k = await sent(page);
  await page.evaluate(() => { const g = window.game; g.recordBest(); });
  const l = await sent(page);
  const v = await page.evaluate(() => window.game.stats.v);
  report('a round: a height past an achievement\'s number earns it at once, a spell\'s game and a chain too, the round\'s end its scores',
    h1 >= 1500 && !e.length && h2 >= 2010 && ach(f, 'height_2000') === 100 && ach(f, 'height_3000') === 67 && f.length === 2 && ach(k, 'spell_frog') === 100 && ach(k, 'chain_3') === 100 && k.length === 2
    && score(l, H) === h2 && score(l, R) === null && l.length === 1 && v.spells.frog === 1 && v.most.chain === 3 && !page.errors.length,
    JSON.stringify({ h1, e, h2, f, k, l, spells: v.spells, most: v.most, errors: page.errors }));
  await page.close();
}
{
  // a visit with a helper: signed in, what is kept is sent, but nothing from its round
  const page = await open('at=150', { 'bouncealot.web.v1': JSON.stringify({ best: 300 }) });
  await signIn(page, {});
  const a = await sent(page);
  await begin(page);
  await climb(page, 600);
  await page.evaluate(() => { const w = window.game.world, pl = w.player; w.onSpellEnd(pl, 'son'); w.onChain(pl, 3); window.game.recordBest(); });
  const b = await sent(page);
  report('a visit with ?at=: what is kept is sent, nothing from its round', score(a, H) === 300 && ach(a, 'height_100') === 100 && !b.length && !page.errors.length, JSON.stringify({ a, b, errors: page.errors }));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
