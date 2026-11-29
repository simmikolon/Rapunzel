// A tower's finale (web/src/finale.js; ?scene=finale shows it by itself): he lands on Rapunzel's balcony, she
// comes out to him; the witch comes and gets him off it with one of her tricks, the tower grows and the picture
// goes up with its top; the picture opens on the lawn, he arrives as her trick left him, the braid comes down
// again; the title follows. A tap skips to the lawn. The scene is another one from tower to tower.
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
  const P = s.prince, f = s.fig2;
  return { t: +s.t.toFixed(2), lawn: s.lawn, rise: Math.round(s.rise), camRise: Math.round(s.show.cam.rise), camUp: Math.round(s.show.cam.y - s.cam0), metres: s.metres, rapunzel: s.rap.pose, behind: P.behind, bubble: P.bubble > 0, form: P.form, rot: +P.rot.toFixed(2), tint: P.tint, witch: s.witch.seen,
    popped: s.popped, y: Math.round(pl.y), fig: f ? { form: f.form, y: Math.round(f.y), pose: f.pose, tint: f.tint, dizzy: f.dizzy, bubble: f.bubble > 0 } : null, loose: !!cut.loose, done: s.done, texts: eval(texts) };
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
  g.showFinale({ tower: s.tower, at: s.at, trick: g.dev.trick });
});
// What the scene's clock goes by: FINALE and TRICKS, and when this scene's picture closes and he lands.
const clock = (page) => page.evaluate(async () => { const { FINALE, TRICKS } = await import('/src/finale.js'); const s = window.game.scene; return { F: FINALE, cut: s.cut, land: TRICKS[s.trick].land, trick: s.trick, m: s.m, grow: s.growPx }; });
const fx = process.env.FX || 'off';
{
  // the moments, one picture each
  const page = await open(`${GAME}/?scene=finale&fx=${fx}`);
  await fromTheStart(page);
  const { F, cut, land, grow } = await clock(page), lawn = cut + F.black;
  const at = { up: 0.4, reached: 2.8, witch: F.path[1][0], halt: F.halt[0] + 0.6, bubble: F.zap + 0.5, spell: F.growSay[0] + 0.4, rising: F.grow + F.growT * 0.5, stands: F.grow + F.growT + 0.6, down: lawn + 1.0, board: lawn + land + 0.4, braid: lawn + F.braid[1] - 0.3, answer: lawn + F.answer + 0.5 };
  const told = {};
  for (const [name, t] of Object.entries(at)) {
    told[name] = await stepTo(page, t);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/finale_${name}.png` });
  }
  const q = told, says = (m, text) => m.texts.includes(text);
  report('he comes up over the rail and lands on her balcony', !q.up.behind && q.reached.behind && !q.reached.bubble && !q.up.lawn, JSON.stringify([q.up, q.reached].map((m) => [m.t, m.behind])));
  report('Rapunzel comes out to him and is glad', q.up.rapunzel === 'stand' && q.reached.rapunzel === 'cheer' && says(q.reached, 'My hero!') && says(q.reached, 'climbed!'), JSON.stringify(q.reached));
  report('the witch comes and stops them', !q.reached.witch && q.witch.witch && q.witch.rapunzel === 'fright' && says(q.halt, 'Not so fast!') && !q.halt.bubble, JSON.stringify(q.halt));
  report('her trick puts him in a bubble', q.bubble.bubble && q.bubble.form === 'prince' && q.bubble.rise === 0 && says(q.bubble, 'Bubble!') && says(q.spell, 'Grow, tower, grow!'), JSON.stringify([q.bubble, q.spell].map((m) => [m.t, m.rise, m.bubble, m.texts])));
  // (the tower's top goes up by what the next tower is higher, and the picture with it: it is in the picture when it stands)
  report('the tower grows, and the picture goes up with its top', q.rising.rise > 1000 && q.rising.camRise === q.rising.rise && q.rising.camUp > 1000 && q.rising.camUp < grow && q.rising.metres > 60 && q.rising.metres < 150 && q.rising.rapunzel === 'call' && says(q.rising, 'Rescue me!')
    && q.stands.metres === 150 && says(q.stands, '150 m') && Math.abs(q.stands.camUp - grow) < 20 && Math.abs(q.stands.rise - grow * 0.9) < 2 && !q.stands.behind,
    JSON.stringify({ grow, rising: [q.rising.t, q.rising.rise, q.rising.camUp, q.rising.metres], stands: [q.stands.t, q.stands.rise, q.stands.camUp, q.stands.metres, q.stands.texts] }));
  report('the picture opens on the lawn, and the bubble sets him down', q.down.lawn && !q.down.popped && q.down.fig.bubble && q.down.fig.y > 200 && q.down.loose && q.board.popped && q.board.y < 200 && says(q.board, 'TOWER 2'), JSON.stringify([q.down, q.board].map((m) => [m.t, m.lawn, m.popped, m.y, m.fig, m.texts])));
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
  await fromTheStart(page);
  const { F, cut, land } = await clock(page);
  const a = await stepTo(page, 2.8);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/finale_tower5_reached.png` });
  const b = await stepTo(page, cut + F.black + land + 0.4);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/finale_tower5_board.png` });
  const who = await page.evaluate(() => ({ fig: window.game.scene.fig.art, who: window.game.world.who, at: window.game.scene.at, next: window.game.scene.next }));
  const heights = await page.evaluate(async () => { const { STAGES, towerHeight } = await import('/src/stages.js'); return STAGES.towers.map((_, t) => towerHeight(STAGES, t)); });
  report('the fifth tower, climbed by Lord Springalot', who.fig === 'lord' && who.who === 'lord' && who.at === heights[4] && who.next === heights[5] && a.texts.includes('My hero!') && b.texts.includes('TOWER 6') && b.texts.includes(`now ${heights[5]} m high`) && !page.errors.length, JSON.stringify({ who, a: a.texts, b: b.texts, errors: page.errors }));
  await page.close();
}
{
  // The witch's tricks, each by itself (the second tower's picture, which is the first one's mirrored): what it makes
  // of him at the top, and how he arrives on the lawn and is the round's own again.
  const want = {
    shove: { top: (q) => q.form === 'prince' && q.rot !== 0 && !q.behind, word: 'Shoo!', lawn: (f) => f.form === 'prince' && f.pose === 'hurt' && f.dizzy && f.y === 0 },
    frog: { top: (q) => q.form === 'frog', word: 'Ribbit!', lawn: (f) => f.form === 'frog' },
    bolt: { top: (q) => q.form === 'prince' && !!q.tint, word: 'Zap!', lawn: (f) => f.form === 'prince' && !!f.tint && f.tint !== '#ffffff' && f.y === 0 },
    poof: { top: (q) => q.form === 'none', word: 'Begone!', lawn: (f) => f.form === 'prince' && f.y > 0 },
  };
  for (const [trick, w] of Object.entries(want)) {
    const page = await open(`${GAME}/?scene=finale&tower=2&trick=${trick}&fx=${fx}`);
    await fromTheStart(page);
    const { F, cut, land, m } = await clock(page), lawn = cut + F.black;
    const top = await stepTo(page, F.zap + 0.75);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/finale_${trick}_top.png` });
    const down = await stepTo(page, lawn + land - 0.12);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/finale_${trick}_lawn.png` });
    const after = await stepTo(page, lawn + land + 0.6);
    report(`her trick: ${trick}`, m === -1 && w.top(top) && top.texts.includes(w.word) && down.lawn && !down.popped && w.lawn(down.fig) && after.popped && after.y >= 0 && after.y < 300 && !page.errors.length, JSON.stringify({ top: [top.form, top.rot, top.tint, top.texts], down: down.fig, after: [after.popped, after.y], errors: page.errors }));
    await page.close();
  }
}
{
  // From tower to tower it is another scene: her trick, the side they stand on, what is said
  const page = await open(`${GAME}/?scene=finale&fx=${fx}`);
  const scenes = await page.evaluate(() => { const g = window.game, out = []; g.update = () => {}; for (let n = 1; n <= 7; n++) { g.showFinale({ tower: n }); const s = g.scene; out.push([s.trick, s.m, s.line('hero'), s.line('halt'), s.line('grow'), s.line('call'), s.line('answer')].join('|')); } return out; });
  const tricks = scenes.map((q) => q.split('|')[0]), sides = scenes.map((q) => +q.split('|')[1]);
  report('another scene from tower to tower', new Set(scenes).size === 7 && new Set(tricks.slice(0, 5)).size === 5 && tricks[0] === 'bubble' && sides.every((v, i) => v === (i % 2 ? -1 : 1)) && scenes.every((q, i) => i === 0 || q.split('|').slice(2).every((line, k) => line !== scenes[i - 1].split('|')[k + 2])) && !page.errors.length, JSON.stringify({ scenes, errors: page.errors }));
  await page.close();
}
{
  // In a round: the first tower's only stage ends at Rapunzel's balcony under the roof; landing on it is the tower
  // climbed, and the finale takes the round's world over; the lawn it opens on is the second tower's, its
  // countdown follows, and the round goes on: the height begins anew (it is the height in the tower he climbs),
  // with all his hearts and lives.
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +process.env.DSF || 1 });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.goto(`${GAME}/?stages=1&story=0&fx=${fx}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 });
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 20000 });
  // (the game's clock held and stepped by hand from here on) the tower built to its end, he over its last floor, a life lost on the way
  const top = await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player;
    g.heldUpdate = g.update; g.update = () => {};
    w.level.generateUpTo(1e6);
    const st = w.level.stage, end = st.end, b = end.door;
    w.cam.jumpTo(w.cam.cap); w.cam.target = w.cam.cap;
    for (const p of w.platforms) p.update(0, w.time, (ly) => w.bg.braidX(ly, w.time), w.cam);
    pl.x = 0; pl.y = end.floorY + 40; pl.prevY = pl.y; pl.vy = 0; pl.maxY = pl.y; pl.setState('falling'); pl.landedOn = null;
    w.enemies.length = 0; w.lives = 2;
    const T = w.bg.top;
    return { key: st.key, tower: st.tower, top: st.top, kind: b.kind, x: b.x, gap: Math.round(b.y - end.floorY), exit: !!b.exit, above: w.platforms.filter((p) => p.y > b.y + 40).length, roof: !!T && T.balcony, tile: T ? T.ly / 192 : null, below: T ? T.ly - T.sill : null, onBower: Math.abs(T.sill - b.ly) < 1 };
  });
  const step = (n) => page.evaluate((n) => { const g = window.game; for (let i = 0; i < n && g.mode !== 'gameover'; i++) g.heldUpdate.call(g, 1 / 60); g.draw(); const w = g.world, pl = w.player, s = g.scene; return { mode: g.mode, h: w.heightM, all: w.climbM, live: !!s && s.live, lawn: !!s && s.lawn, t: s ? +s.t.toFixed(2) : null, tower: w.level.stage.tower, key: w.level.stage.key, started: w.started, lives: w.lives, hearts: pl.hearts, y: Math.round(pl.y), roof: !!w.bg.top, rise: w.cam.rise, platforms: w.platforms.filter((p) => p.kind === 'bower').length }; }, n);
  const until = async (f, max = 60) => { let r; for (let i = 0; i < max; i++) { r = await step(10); if (f(r)) break; } return r; };
  await step(30);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/finale_round_top.png` });
  report('a tower ends at her balcony under the roof', top.key === 'glade' && top.tower === 0 && top.top && top.kind === 'bower' && top.x === 0 && !top.exit && top.above === 0 && top.gap >= 160 && top.gap <= 390 && top.roof && Number.isInteger(top.tile) && top.below === 432 && top.onBower, JSON.stringify(top));
  const landed = await until((r) => r.mode === 'scene');
  const h0 = landed.h;
  await step(100);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/finale_round_reached.png` });
  report('landing on it is the tower climbed: the finale takes the round over', landed.mode === 'scene' && landed.live && !landed.lawn && landed.tower === 0 && landed.started && landed.platforms === 0 && h0 >= 60 && !page.errors.length, JSON.stringify({ landed, errors: page.errors }));
  const lawn = await until((r) => r.lawn, 120);
  await step(150);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/finale_round_lawn.png` });
  report('the lawn it opens on is the next tower\'s', lawn.lawn && lawn.tower === 1 && lawn.key === 'wood' && !lawn.started && !lawn.roof && lawn.rise === 0 && lawn.lives === 3 && lawn.hearts === 3 && lawn.h === 0 && lawn.all >= h0, JSON.stringify(lawn));
  const count = await until((r) => r.mode === 'countdown', 80);
  const title = await page.evaluate(() => { const g = window.game.gfx; for (const L of g.all) for (const pool of L.texts.values()) for (const t of pool.list) if (t.visible && /PLAY|TOWER|OUTSIDE/.test(t.text)) return t.text; return null; });
  await page.screenshot({ path: `${OUT}/finale_round_count.png` });
  const play = await until((r) => r.mode === 'playing', 60);
  const on = await step(120);
  report('its countdown follows, and the round goes on, the height beginning anew', count.mode === 'countdown' && !title && play.mode === 'playing' && play.started && on.tower === 1 && on.h > 0 && on.h < 40 && on.all > h0 && on.lives === 3 && !page.errors.length, JSON.stringify({ count, title, play, on, errors: page.errors }));
  await page.close();
}
{
  // ?tower=3 begins at that tower's foot, with what the two before it are long
  const page = await browser.newPage({ viewport: { width: 432, height: 768 } });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`${GAME}/?tower=3&story=0&fx=${fx}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 40000 });
  const at = await page.evaluate(async () => { const { STAGES, towerHeight } = await import('/src/stages.js'); const w = window.game.world, st = w.level.stage; return { tower: st.tower, key: st.key, first: st.first, h: w.heightM, all: w.climbM, want: towerHeight(STAGES, 0) + towerHeight(STAGES, 1), y: Math.round(w.player.y), climb: window.game.climb, pick: window.game.pick }; });
  report('?tower=3 begins at the third tower\'s foot', at.tower === 2 && at.first && at.pick === 3 && at.h <= 3 && at.all >= at.want && at.all <= at.want + 3 && at.y < 300 && at.climb === 'stages' && !page.errors.length, JSON.stringify({ at, errors: page.errors }));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
