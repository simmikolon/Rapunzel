// How it began (web/src/origin.js; ?scene=origin shows it): the story behind the game on a lawn of its own. No
// tower at first; Emma runs in with her drawing and tells dad who he is; the drawing goes into the lawn and the
// tower's top comes up out of it, and no further; they go, ten years are counted, a winter among them; they come
// back with Mats, and mum comes over the lawn and wants to play too; each is who the game has them be (dad the
// prince, Mats Lord Springalot, mum the good fairy Lady Sparkalot, Emma Rapunzel at the tower's window, which
// was empty until then), the fairy raises her wand, the tower comes up to its height and takes Rapunzel with it,
// the braid comes down; whom it is for is written over the picture; the title follows. A tap skips it. A device's first plain start tells it, in the opening story's
// place (which is told at the start after it); the title's STORY board tells it again.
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
  return { t: +s.t.toFixed(2), down: Math.round(-w.cam.rise), dad: s.dad(s.t), emma: s.emma(s.t), teen: s.teen(s.t), mats: s.mats(s.t), mum: s.mum(s.t), drawing: d ? (d.small ? 'small' : 'big') : 'none', weather: w.bg.weather.kind, nobody: !!w.bg.top.nobody,
    braid: w.braidCut.ly, loose: !!w.braidCut.loose, things: w.platforms.length + w.enemies.length + w.pickups.length, done: s.done, texts: eval(texts) };
}, [t, TEXTS]);
{
  const page = await open();
  await fromTheStart(page);
  const { O, sunk, little, total } = await page.evaluate(async () => { const { ORIGIN } = await import('/src/origin.js'); const s = window.game.scene; return { O: ORIGIN, sunk: s.sunk, little: s.little, total: s.total }; });
  const at = { lawn: 0.8, runs: 1.5, look: O.look[0] + 0.8, prince: O.prince[0] + 0.8, touched: O.heart + 0.6, game: O.game[0] + 0.8, plant: O.plant + 0.3, comes: (O.proto[0] + O.proto[1]) / 2, little: O.proto[1] + 0.8, busy: O.busy[0] + 2.2, alone: O.leave[1] + 0.6,
    winter: O.snow[0] + 2.4, years: O.years[1] - 0.1, back: O.back[1] + 0.2, mats: O.mats[0] + 0.8, mumComes: (O.mumIn[0] + O.mumIn[1]) / 2, mum: O.mum[0] + 0.8, finish: O.finish[0] + 0.8, poof: O.poof + 0.3, window: O.window + 0.3, grows: (O.grow[0] + O.grow[1]) / 2, stands: O.grow[1] + 0.2, braid: O.braid[1] + 0.2, call: O.call[0] + 0.8, answer: O.answer[0] + 0.8, card: O.card + 3.2 };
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
  report('the drawing goes into the lawn and the tower\'s top comes up out of it, and no further', q.plant.drawing === 'big' && q.comes.drawing === 'none' && q.comes.down < sunk && q.comes.down > little && q.little.down === little && q.busy.down === little && says(q.little, 'We began to build it ...') && q.little.nobody && q.years.nobody, JSON.stringify([sunk, q.comes.down, q.little.down, little, q.little.nobody]));
  report('life gets busy: they go, he to the left and she to the right', says(q.busy, '... but life got busy.') && q.busy.dad.x < O.dadX && q.busy.dad.flip && q.busy.emma.x > O.emmaX && !q.alone.emma.seen && q.alone.dad.x < -400, JSON.stringify([q.busy.dad.x, q.busy.emma.x, q.alone.dad.x]));
  report('ten years are counted over the little tower, a winter among them', q.winter.weather === 'snow' && /years later$/.test(q.winter.texts.join('|')) && says(q.years, '10 years later') && q.years.weather === 'clear' && q.years.down === little, JSON.stringify([q.winter.weather, q.winter.texts, q.years.texts]));
  report('they come back, and Mats with them', q.back.teen.seen && q.back.mats.seen && q.back.mats.form === 'mats' && q.back.dad.form === 'dad' && q.back.dad.x > -200 && says(q.mats, 'Can I play too?') && says(q.finish, "Let's finish it!"), JSON.stringify([q.back.dad.x, q.back.mats.x, q.back.teen.x, q.mats.texts, q.finish.texts]));
  report('mum comes over the lawn from the left and wants to play too, and dad turns to her', !q.back.mum.seen && q.mumComes.mum.seen && q.mumComes.mum.x < O.mumX && /^walk|stand/.test(q.mumComes.mum.pose) && q.mum.mum.x === O.mumX && q.mum.mum.pose === 'wave' && says(q.mum, 'I want to play too!') && q.mum.dad.flip && !q.finish.dad.flip && q.finish.mum.pose === 'cheer' && q.mum.mum.x < q.mum.dad.x - 90, JSON.stringify([q.mumComes.mum, q.mum.mum, q.mum.dad.flip, q.mum.texts]));
  report('each is who the game has them be: dad the prince, Mats Lord Springalot, mum the good fairy', q.finish.dad.form === 'dad' && q.finish.mats.form === 'mats' && q.finish.mum.form === 'mum' && q.poof.dad.form === 'prince' && q.poof.mats.form === 'lord' && q.poof.mum.form === 'fairy' && /^fly[AB]$/.test(q.poof.mum.pose) && q.window.mum.u > 10 && q.card.mum.form === 'fairy', JSON.stringify([q.poof.dad.form, q.poof.mats.form, q.poof.mum, q.window.mum.u]));
  report('and Emma is Rapunzel: gone from the lawn, at the tower\'s window, where nobody was', q.finish.teen.seen && q.finish.nobody && !q.poof.teen.seen && q.poof.nobody && !q.window.teen.seen && !q.window.nobody && !q.card.nobody, JSON.stringify([q.finish.teen.seen, q.finish.nobody, q.poof.teen.seen, q.poof.nobody, q.window.nobody]));
  report('the fairy raises her wand and the tower comes up out of the lawn to its height', q.window.down === little && /^fly/.test(q.window.mum.pose) && q.grows.down < little && q.grows.down > 0 && /^cast[AB]$/.test(q.grows.mum.pose) && q.stands.down === 0 && /^fly/.test(q.braid.mum.pose), JSON.stringify([little, q.grows.down, q.stands.down, q.window.mum.pose, q.grows.mum.pose, q.braid.mum.pose]));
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
{
  // When it is told. A device's first plain start tells it, without the offer to skip, and keeps that it has; a
  // visit that says where it begins (?story=0, a helper) does not, and does not use the first start up. The start
  // after it tells the opening story (story.js), the one after that neither (a browser). ?origin=1 tells it on a
  // visit, and the title's STORY board tells it again: then a tap is offered.
  const context = await browser.newContext({ viewport: { width: 432, height: 768 } });
  const errors = [];
  const visit = async (query = '') => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`${GAME}/${query}`);
    await page.waitForFunction(() => window.game && (window.game.scene || window.game.story || window.game.mode === 'title'), null, { timeout: 40000 });
    return page;
  };
  const what = (page) => page.evaluate((texts) => { const g = window.game, s = g.scene; return { mode: g.mode, origin: !!(s && 'sunk' in s), story: !!g.story, first: s ? s.first : null, kept: JSON.parse(localStorage.getItem('bouncealot.web.v1') || '{}').origin || 0, hint: eval(texts).includes('tap to skip') }; }, TEXTS);
  const title = (page) => page.waitForFunction(() => window.game.mode === 'title' && !window.game.scene && !window.game.story, null, { timeout: 40000 }).then(() => true, () => false);
  let page = await visit('?story=0&fx=off');
  await title(page);
  const noStory = await what(page);
  await page.close();
  page = await visit('?at=20&fx=off');
  const helper = await what(page);
  await page.close();
  report('a visit that says where it begins does not tell it, and does not use the first start up', !noStory.origin && !noStory.kept && !helper.origin && !helper.kept, JSON.stringify({ noStory, helper }));
  page = await visit('?fx=off');
  await page.waitForFunction(() => window.game.scene && window.game.scene.t > 2.5, null, { timeout: 40000 }).catch(() => {});
  const firstStart = await what(page);
  await page.keyboard.press('Space');      // a tap skips it all the same
  const t0 = Date.now(), over = await title(page), took = (Date.now() - t0) / 1000;
  const afterIt = await what(page);
  await page.close();
  report('a first plain start tells it, in the opening story\'s place, and keeps that it has', firstStart.origin && firstStart.mode === 'scene' && !firstStart.story && firstStart.first && !firstStart.hint && firstStart.kept === 1, JSON.stringify(firstStart));
  report('a tap skips it, and the title follows (no opening story after it)', over && took < 8 && afterIt.mode === 'title' && !afterIt.story, JSON.stringify({ took, afterIt }));
  page = await visit('?fx=off');
  const second = await what(page);
  await page.waitForFunction(() => window.game.seenStory, null, { timeout: 5000 }).catch(() => {});
  await page.close();
  page = await visit('?fx=off');
  await title(page);
  const third = await what(page);
  report('the start after it tells the opening story, the one after that neither', !second.origin && second.story && !third.origin && !third.story && third.mode === 'title', JSON.stringify({ second, third }));
  // the title's STORY board: a tap on it (the board's own place in the picture) tells it again
  await page.waitForTimeout(600);
  const board = await page.evaluate(async () => { const { ZONES } = await import('/src/hud.js'); const z = ZONES.origin, c = document.querySelector('canvas').getBoundingClientRect(), k = c.width / 768; return { x: c.left + (z.x + z.w / 2) * k, y: c.top + (z.y + z.h / 2) * k, w: z.w }; });
  await page.mouse.click(board.x, board.y);
  await page.waitForFunction(() => window.game.scene && window.game.scene.t > 2.5, null, { timeout: 20000 }).catch(() => {});
  const told = await what(page);
  await page.screenshot({ path: `${OUT}/origin_again.png` });
  await page.keyboard.press('Space');
  const back = await title(page);
  report('the title\'s STORY board tells it again, with the offer to skip, and the title follows', told.origin && told.mode === 'scene' && !told.first && told.hint && back, JSON.stringify({ board, told, back }));
  await page.close();
  page = await visit('?origin=1&fx=off');
  const asked = await what(page);
  await page.close();
  page = await visit('?origin=0&fx=off');
  const refused = await what(page);
  await page.close();
  report('?origin=1 tells it on a visit, ?origin=0 does not', asked.origin && !refused.origin, JSON.stringify({ asked, refused }));
  report('no errors on the way', !errors.length, errors.join(' | '));
  await context.close();
}
{
  // An app that was there before (a save without it): its next start tells it once.
  const context = await browser.newContext({ viewport: { width: 432, height: 768 } });
  await context.addInitScript(() => { if (!localStorage.getItem('bouncealot.web.v1')) localStorage.setItem('bouncealot.web.v1', JSON.stringify({ best: 120, story: 1, storyAt: Date.now() })); });
  const page = await context.newPage();
  await page.goto(`${GAME}/?fx=off`);
  await page.waitForFunction(() => window.game && (window.game.scene || window.game.mode === 'title'), null, { timeout: 40000 });
  const old = await page.evaluate(() => { const g = window.game; return { origin: !!(g.scene && 'sunk' in g.scene), best: g.allBests.prince.outside, kept: JSON.parse(localStorage.getItem('bouncealot.web.v1')) }; });
  report('a device that had the game before is told it once at its next start, its save as it was', old.origin && old.best === 120 && old.kept.origin === 1 && old.kept.best === 120 && old.kept.story === 1, JSON.stringify(old));
  await context.close();
}
await browser.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
