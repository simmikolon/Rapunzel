// How it began (web/src/origin.js; ?scene=origin shows it): the story behind the game on a lawn of its own. No
// tower at first; Emma runs in with her drawing and tells dad who he is; the drawing goes into the lawn and the
// tower's top comes up out of it, and no further; they go, ten years are counted, a winter among them; they come
// back with Mats, dad is the prince and Mats is Lord Springalot, the tower comes up to its height, the braid comes
// down; whom it is for is written over the picture; the title follows. A tap skips it.
// Pictures of its moments go to check-out/ (the scene's clock is stepped by hand for them).
//   node tools/checks/origin.mjs      (needs tools/serve.py; FX=full DSF=2 for pictures to show)
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
let bad = 0;
const report = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
const TEXTS = `(() => { const g = window.game.gfx, out = []; for (const L of g.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible) out.push(t.text); return out; })()`;
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +process.env.DSF || 1 });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.goto(`${GAME}/?scene=origin&fx=${process.env.FX || 'off'}`);
  await page.waitForFunction(() => window.game && window.game.scene, null, { timeout: 40000 });
  return page;
};
// The scene from its first moment, its clock held, and stepped to `t` by hand: where it is then.
const fromTheStart = (page) => page.evaluate(() => { const g = window.game; if (!g.heldUpdate) { g.heldUpdate = g.update; g.update = () => {}; } g.seenOrigin = false; g.showOrigin(); });
const stepTo = (page, t) => page.evaluate(([t, texts]) => {
  const g = window.game, s = g.scene;
  while (s.t < t && !s.done) s.update(1 / 60);
  g.draw();
  const w = s.show, d = s.drawing(s.t);
  return { t: +s.t.toFixed(2), down: Math.round(-w.cam.rise), dad: s.dad(s.t), emma: s.emma(s.t), teen: s.teen(s.t), mats: s.mats(s.t), drawing: d ? (d.small ? 'small' : 'big') : 'none', weather: w.bg.weather.kind,
    braid: w.braidCut.ly, loose: !!w.braidCut.loose, things: w.platforms.length + w.enemies.length + w.pickups.length, done: s.done, texts: eval(texts) };
}, [t, TEXTS]);
{
  const page = await open();
  await fromTheStart(page);
  const { O, sunk, little, total } = await page.evaluate(async () => { const { ORIGIN } = await import('/src/origin.js'); const s = window.game.scene; return { O: ORIGIN, sunk: s.sunk, little: s.little, total: s.total }; });
  const at = { lawn: 0.8, runs: 1.5, look: O.look[0] + 0.8, prince: O.prince[0] + 0.8, touched: O.heart + 0.6, game: O.game[0] + 0.8, plant: O.plant + 0.3, comes: (O.proto[0] + O.proto[1]) / 2, little: O.proto[1] + 0.8, busy: O.busy[0] + 2.2, alone: O.leave[1] + 0.6,
    winter: O.snow[0] + 2.4, years: O.years[1] - 0.1, back: O.back[1] + 0.2, mats: O.mats[0] + 0.8, finish: O.finish[0] + 0.8, poof: O.poof + 0.3, grows: (O.grow[0] + O.grow[1]) / 2, stands: O.grow[1] + 0.2, braid: O.braid[1] + 0.2, call: O.call[0] + 0.8, answer: O.answer[0] + 0.8, card: O.card + 3.2 };
  const q = {};
  for (const [name, t] of Object.entries(at)) {
    q[name] = await stepTo(page, t);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/origin_${name}.png` });
  }
  const says = (m, text) => m.texts.includes(text);
  report('a lawn with no tower on it and nothing to play on, dad alone', q.lawn.down === sunk && q.lawn.things === 1 && q.lawn.dad.form === 'dad' && q.lawn.braid > 1e6 && says(q.lawn, 'Over ten years ago ...'), JSON.stringify([q.lawn.down, sunk, q.lawn.things, q.lawn.texts]));
  report('Emma runs in from the right with her drawing in her hand', q.runs.emma.x > O.emmaX + 40 && /^run/.test(q.runs.emma.pose) && q.runs.drawing === 'small' && q.look.emma.x === O.emmaX && says(q.look, 'Daddy, look!'), JSON.stringify([q.runs.emma, q.look.texts]));
  report('the drawing is seen big, and she tells him who he is', q.prince.drawing === 'big' && says(q.prince, "You're the prince!") && q.prince.dad.pose === 'awe' && q.touched.dad.pose === 'touched', JSON.stringify([q.prince.dad.pose, q.touched.dad.pose, q.prince.texts]));
  report('they make a game of it', says(q.game, "Let's make it a game!") && q.game.dad.pose === 'cheer' && q.game.emma.pose === 'cheer', JSON.stringify(q.game.texts));
  report('the drawing goes into the lawn and the tower\'s top comes up out of it, and no further', q.plant.drawing === 'big' && q.comes.drawing === 'none' && q.comes.down < sunk && q.comes.down > little && q.little.down === little && q.busy.down === little && says(q.little, 'We began to build it ...'), JSON.stringify([sunk, q.comes.down, q.little.down, little]));
  report('life gets busy: they go, he to the left and she to the right', says(q.busy, '... but life got busy.') && q.busy.dad.x < O.dadX && q.busy.dad.flip && q.busy.emma.x > O.emmaX && !q.alone.emma.seen && q.alone.dad.x < -400, JSON.stringify([q.busy.dad.x, q.busy.emma.x, q.alone.dad.x]));
  report('ten years are counted over the little tower, a winter among them', q.winter.weather === 'snow' && /years later$/.test(q.winter.texts.join('|')) && says(q.years, '10 years later') && q.years.weather === 'clear' && q.years.down === little, JSON.stringify([q.winter.weather, q.winter.texts, q.years.texts]));
  report('they come back, and Mats with them', q.back.teen.seen && q.back.mats.seen && q.back.mats.form === 'mats' && q.back.dad.form === 'dad' && q.back.dad.x > -200 && says(q.mats, 'Can I play too?') && says(q.finish, "Let's finish it!"), JSON.stringify([q.back.dad.x, q.back.mats.x, q.back.teen.x, q.mats.texts, q.finish.texts]));
  report('dad is the prince and Mats is Lord Springalot', q.poof.dad.form === 'prince' && q.poof.mats.form === 'lord' && q.finish.dad.form === 'dad', JSON.stringify([q.poof.dad.form, q.poof.mats.form]));
  report('the tower comes up out of the lawn to its height', q.poof.down === little && q.grows.down < little && q.grows.down > 0 && q.stands.down === 0, JSON.stringify([little, q.grows.down, q.stands.down]));
  report('the braid comes down, she calls and he answers', q.stands.braid > 1e6 && q.braid.braid < -1e6 && !q.braid.loose && says(q.call, 'Rescue me!') && says(q.answer, 'On my way!'), JSON.stringify([q.stands.braid, q.braid.braid, q.call.texts, q.answer.texts]));
  report('whom it is for is written over the picture', says(q.card, "This one's for you,") && says(q.card, 'Emma and Mats.') && says(q.card, 'Love, Dad') && !says(q.card, 'tap to skip'), JSON.stringify(q.card.texts));
  // to its end: the title follows, on the game's own lawn with its own prince
  await page.evaluate(() => { const g = window.game; g.update = g.heldUpdate; g.heldUpdate = null; });
  const ended = await page.waitForFunction(() => window.game.mode === 'title' && !window.game.scene, null, { timeout: 30000 }).then(() => true, () => false);
  const after = await page.evaluate(() => { const g = window.game, w = g.world; return { mode: g.mode, top: w.bg.top, rise: w.cam.rise, y: Math.round(w.player.y), things: w.platforms.length }; });
  report('the title follows, the game\'s own world untouched', ended && after.top == null && after.rise === 0 && after.y > -10 && after.things > 1, JSON.stringify([total, after]));
  // told again: "tap to skip" is offered, and a tap ends it
  await page.evaluate(() => { const g = window.game; g.heldUpdate = g.update; g.update = () => {}; g.showOrigin(); });
  const again = await stepTo(page, 3);
  await page.evaluate(() => { const g = window.game; g.scene.skip(); for (let i = 0; i < 40 && g.scene && !g.scene.done; i++) g.scene.update(1 / 60); });
  const skipped = await page.evaluate(() => ({ done: window.game.scene.done, t: window.game.scene.t }));
  report('told again it offers "tap to skip", and a tap ends it', says(again, 'tap to skip') && skipped.done, JSON.stringify([again.texts, skipped]));
  report('no errors', !page.errors.length, page.errors.join(' | '));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
