// A tower's finale (web/src/finale.js; ?scene=finale shows it by itself): he lands on Rapunzel's balcony, she
// comes out to him; the witch comes, he is in a bubble, the tower rises out of the picture; the picture opens on
// the lawn, the bubble sets him down, the braid comes down again; the title follows. A tap skips to the lawn.
// Pictures of its moments go to check-out/ (the scene's clock is stepped by hand for them, so they do not depend
// on this machine's speed).
//   node tools/checks/finale.mjs      (needs tools/serve.py; FX=full DSF=2 for pictures to show)
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
let bad = 0;
const report = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
const TEXTS = `(() => { const g = window.game.gfx, out = []; for (const L of g.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) out.push(t.text); return out; })()`;
// The scene's clock stepped to `t` by hand (the game's own waits), one picture drawn: where the scene is.
const stepTo = (page, t) => page.evaluate(([t, texts]) => {
  const g = window.game, s = g.scene;
  if (!s) return { t, over: true };
  if (!g.heldUpdate) { g.heldUpdate = g.update; g.update = () => {}; }
  while (s.t < t && !s.done) s.update(1 / 60);
  g.draw();
  const pl = g.world.player, cut = g.world.braidCut;
  return { t: +s.t.toFixed(2), lawn: s.lawn, rise: Math.round(s.rise), camRise: Math.round(s.show.cam.rise), rapunzel: s.rap.seen && s.rap.pose, behind: s.prince.behind, bubble: s.prince.bubble > 0, witch: s.witch.seen,
    popped: s.popped, y: Math.round(pl.y), loose: !!cut.loose, done: s.done, texts: eval(texts) };
}, [t, TEXTS]);
const release = (page) => page.evaluate(() => { const g = window.game; if (g.heldUpdate) { g.update = g.heldUpdate; g.heldUpdate = null; } });
const open = async (url) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +process.env.DSF || 1 });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.game && window.game.scene, null, { timeout: 40000 });
  return page;
};
// The scene from its first moment, its clock held (a slow machine is seconds into it before the page can be asked).
const fromTheStart = (page) => page.evaluate(() => {
  const g = window.game, s = g.scene;
  if (!g.heldUpdate) { g.heldUpdate = g.update; g.update = () => {}; }
  g.seenFinale = false;
  g.showFinale({ tower: s.tower, at: s.at });
});
const fx = process.env.FX || 'off';
{
  // the moments, one picture each
  const page = await open(`${GAME}/?scene=finale&fx=${fx}`);
  const F = await page.evaluate(async () => (await import('/src/finale.js')).FINALE);
  const lawn = F.cut + F.black;
  await fromTheStart(page);
  const at = { up: 0.4, reached: 2.8, witch: F.path[1][0], halt: F.notSoFast[0] + 0.6, bubble: F.zap + 0.5, spell: F.growSay[0] + 0.4, rising: F.call + 0.5, gone: F.cut - 0.5, down: lawn + 1.0, board: lawn + F.down[1] + 0.4, braid: lawn + F.braid[1] - 0.3, answer: lawn + F.answer + 0.5 };
  const told = {};
  for (const [name, t] of Object.entries(at)) {
    told[name] = await stepTo(page, t);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/finale_${name}.png` });
  }
  const q = told, says = (m, text) => m.texts.includes(text);
  report('he comes up over the rail and lands on her balcony', !q.up.behind && q.reached.behind && !q.reached.bubble && !q.up.lawn, JSON.stringify([q.up, q.reached].map((m) => [m.t, m.behind])));
  report('Rapunzel comes out to him and is glad', !q.up.rapunzel && q.reached.rapunzel === 'cheer' && says(q.reached, 'My hero!') && says(q.reached, 'climbed!'), JSON.stringify(q.reached));
  report('the witch comes and stops them', !q.reached.witch && q.witch.witch && q.witch.rapunzel === 'fright' && says(q.halt, 'Not so fast!') && !q.halt.bubble, JSON.stringify(q.halt));
  report('her spell puts him in a bubble, and the tower grows out of the picture', q.bubble.bubble && q.bubble.rise === 0 && says(q.spell, 'Grow, tower, grow!') && q.rising.rise > 100 && q.rising.camRise === q.rising.rise && q.rising.rapunzel === 'call' && says(q.rising, 'Rescue me!') && q.gone.rise > 1500 && !q.gone.behind,
    JSON.stringify([q.bubble, q.spell, q.rising, q.gone].map((m) => [m.t, m.rise, m.bubble, m.rapunzel])));
  report('the picture opens on the lawn, and the bubble sets him down', q.down.lawn && !q.down.popped && q.down.y > 200 && q.down.loose && q.board.popped && q.board.y < 200 && says(q.board, 'TOWER 2'), JSON.stringify([q.down, q.board].map((m) => [m.t, m.lawn, m.popped, m.y, m.texts])));
  report('the braid comes down again and he answers', q.braid.loose && !q.answer.loose && says(q.answer, 'On my way!') && !page.errors.length, JSON.stringify({ braid: q.braid.loose, answer: q.answer, errors: page.errors }));
  // let it run out: the title follows, on the lawn, the braid whole, he hopping
  await release(page);
  await page.waitForFunction(() => window.game.mode === 'title', null, { timeout: 30000 });
  const end = await page.evaluate(() => { const g = window.game, pl = g.world.player; return { scene: !!g.scene, braid: g.world.braidCut.ly, alive: pl.alive, frozen: pl.frozen, y: Math.round(pl.y), cam: g.world.cam.y, rise: g.world.cam.rise, started: g.world.started }; });
  report('and the title follows', !end.scene && end.braid === -Infinity && end.alive && !end.frozen && end.y < 300 && end.cam === -100 && end.rise === 0 && !end.started && !page.errors.length, JSON.stringify({ end, errors: page.errors }));
  // a round can be begun from there as ever
  await page.waitForTimeout(500);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  await page.waitForTimeout(1500);
  const round = await page.evaluate(() => ({ mode: window.game.mode, y: Math.round(window.game.world.player.maxY) }));
  report('and a round begins from there', round.mode === 'playing' && round.y > 100 && !page.errors.length, JSON.stringify({ round, errors: page.errors }));
  await page.close();
}
{
  // a tap skips to the lawn
  const page = await open(`${GAME}/?scene=finale&fx=${fx}`);
  await page.waitForTimeout(1200);
  await page.keyboard.press('Space');
  const t0 = Date.now();
  await page.waitForFunction(() => window.game.scene && window.game.scene.lawn, null, { timeout: 8000 }).catch(() => {});
  const skipped = (Date.now() - t0) / 1000;
  await page.waitForFunction(() => window.game.mode === 'title', null, { timeout: 30000 });
  report('a tap skips to the lawn', skipped < 4 && !page.errors.length, JSON.stringify({ skipped, errors: page.errors }));
  await page.close();
}
{
  // another tower's, with its top above the trees, and Lord Springalot the one who has climbed it
  const page = await open(`${GAME}/?scene=finale&tower=5&who=lord&fx=${fx}`);
  const F = await page.evaluate(async () => (await import('/src/finale.js')).FINALE);
  await fromTheStart(page);
  const a = await stepTo(page, 2.8);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/finale_tower5_reached.png` });
  const b = await stepTo(page, F.cut + F.black + F.down[1] + 0.4);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/finale_tower5_board.png` });
  const who = await page.evaluate(() => ({ fig: window.game.scene.fig.art, who: window.game.world.who, at: window.game.scene.at, next: window.game.scene.next }));
  report('the fifth tower, climbed by Lord Springalot', who.fig === 'lord' && who.who === 'lord' && who.at === F.heights[4] && who.next === F.heights[5] && a.texts.includes('My hero!') && b.texts.includes('TOWER 6') && b.texts.includes(`now ${F.heights[5]} m high`) && !page.errors.length, JSON.stringify({ who, a: a.texts, b: b.texts, errors: page.errors }));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
