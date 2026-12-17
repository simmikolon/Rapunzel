// Christmas (web/src/weather.js CHRISTMAS, web/src/art/xmas.js): when it is, and what is put up for it.
//   node tools/checks/christmas.mjs
// - by the date it is from the first of December to Epiphany, and not a day before or after; but the date does not
//   put it up for now (weather.js SEASON.byDate): the settings' CHRISTMAS does, and then the title's lawn is green
//   (no snow, no snowman) and it snows from the countdown on;
// - `?season=christmas` is the snowed-in lawn with the fir, its parcels and the snowman on it, a string of lights
//   in its colours above the gate with snow on its bulbs, the prince's cap, and a garland along the title's sign;
//   up the tower there are garlands with their bows;
// - where it is night a sleigh crosses the moon now and then, and its bells are heard once a ride;
// - inside the tower a fir stands in the hall, garlands hang on the walkways' rails, a star hangs in the windows,
//   and the parlour has its fir; nothing of the outside's is drawn in there;
// - `?season=winter` is the snow without any of it, `?season=summer` neither; Lord Springalot has no cap.
// Each frame is counted with a spy on the renderer's blit: which of the Christmas sprites it draws. Pictures.
import { launch, begin, GAME, OUT } from './lib.mjs';
const browser = await launch();
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const errors = [];
// What a visit draws: the page is loaded, a round begun where `begin` says so, a frame drawn and counted.
async function visit(query, { begin = false, shot = null, time = null } = {}) {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
  await page.goto(`${GAME}/?fx=off&story=0&prologue=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  if (begin) { await page.keyboard.press('Space'); await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 }); }
  await page.waitForTimeout(600);
  const r = await page.evaluate((time) => {
    const game = window.game, w = game.world, X = game.art.xmas, g = game.gfx;
    game.update = () => {};
    if (time != null) w.time = time;
    const names = new Map([[X.tree, 'tree'], [X.gifts, 'gifts'], [X.snowman, 'snowman'], [X.wreath, 'wreath'], [X.swag, 'swag'], [X.swagDry, 'swag'], [X.bow, 'bow'],
      [X.inside.swag, 'swagIn'], [X.inside.bow, 'bowIn'], [X.inside.fir, 'firIn'], [X.star, 'star'], [X.bulbSnow, 'bulbSnow'], [X.sleigh[0], 'sleigh'], [X.sleigh[1], 'sleigh']]);
    for (const s of Object.values(X.caps)) names.set(s, 'cap');
    const count = {}, blit = g.blit;
    g.blit = function (s, ...rest) { const n = names.get(s); if (n) count[n] = (count[n] || 0) + 1; return blit.call(this, s, ...rest); };
    game.draw();
    g.blit = blit;
    // the sleigh's bells: heard once as a ride begins where it is night, and not again in that ride
    let bells = 0;
    const jingle = w.audio.jingle;
    w.audio.jingle = () => { bells++; };
    w.bg.sleighHeard = -1;
    if (!w.place.inside) for (let i = 0; i < 3; i++) w.bg.updateAtmosphere(1 / 60, w.cam, 5.5 + i / 60, w);
    w.audio.jingle = jingle;
    const s0 = w.bg.lights.stringAt(0);
    return { count, bells, hasJingle: typeof jingle === 'function', christmas: w.christmas, winter: w.winter, festive: w.bg.festive, kind: w.bg.weather.kind, caps: w.bg.weather.has('caps'), string0: s0 ? s0.style : null, strings: [0, 1, 2, 3, 4, 5, 6, 7].filter((j) => w.bg.lights.stringAt(j)).length, who: w.player.who, inside: !!w.place.inside };
  }, time);
  if (shot) await page.screenshot({ path: `${OUT}/christmas_${shot}.png` });
  await page.close();
  return r;
}

// --- when it is
{
  const page = await browser.newPage();
  await page.goto(`${GAME}/dev/sprites.html`);
  const days = await page.evaluate(async () => {
    const { isChristmas } = await import('/src/weather.js');
    const on = (m, d) => isChristmas(new Date(2026, m - 1, d));
    return { nov30: on(11, 30), dec1: on(12, 1), dec24: on(12, 24), dec31: on(12, 31), jan6: on(1, 6), jan7: on(1, 7), jul1: on(7, 1) };
  });
  check(days.dec1 && days.dec24 && days.dec31 && days.jan6 && !days.nov30 && !days.jan7 && !days.jul1, `by the date it is Christmas from the first of December to Epiphany (${JSON.stringify(days)})`);
  await page.close();
}

// what is Christmas's own in a frame's count (snow on the bulbs is the weather's: it lies there in any snow)
const own = (c) => Object.keys(c).filter((k) => k !== 'bulbSnow');

// --- the date does not put it up; the settings do, and the snow is the round's only
{
  const ctx = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2 });      // (one storage for both starts)
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`settings: ${e.message}`));
  await page.goto(`${GAME}/?fx=off&story=0`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(600);
  const look = () => page.evaluate(() => { const w = window.game.world; return { christmas: w.christmas, winter: w.winter, festive: w.bg.festive, kind: w.bg.weather.kind, caps: w.bg.weather.has('caps'), phase: w.phase }; });
  const plain = await look();
  check(!plain.christmas && !plain.winter && !plain.festive && plain.kind === 'clear', `whatever the date, nothing is put up and nothing snows unless the settings say so (${JSON.stringify(plain)})`);
  await page.evaluate(() => { const S = window.game.settings; S.show(); window.game.input.buttonHits.push('set.xmas'); });
  await page.waitForTimeout(400);
  const on = await look();
  const kept = await page.evaluate(() => (JSON.parse(localStorage.getItem('bouncealot.web.v1') || '{}').set) || null);
  await page.evaluate(() => { window.game.settings.open = false; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/christmas_setting_title.png` });
  check(on.christmas && on.festive && !on.winter && on.kind === 'clear' && kept && kept.xmas === true, `CHRISTMAS in the settings puts it up at once and is kept, and the title's lawn stays green (${JSON.stringify(on)}, ${JSON.stringify(kept)})`);
  await begin(page);
  await page.waitForTimeout(2500);
  const play = await look();
  await page.screenshot({ path: `${OUT}/christmas_setting_round.png` });
  check(play.christmas && play.winter && play.kind === 'snow' && play.caps > 0.5, `... and in a round it snows and the snow lies (${JSON.stringify(play)})`);
  await page.close();
  const again = await ctx.newPage();
  await again.goto(`${GAME}/?fx=off&story=0`);
  await again.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  const next = await again.evaluate(() => { const w = window.game.world; return { christmas: w.christmas, winter: w.winter, xmas: window.game.settings.v.xmas }; });
  check(next.xmas && next.christmas && !next.winter, `the next start has it again, the lawn green until a round (${JSON.stringify(next)})`);
  await ctx.close();
}

// --- the lawn, and the title's sign
const title = await visit('season=christmas', { shot: 'title' });
check(title.christmas && title.winter && title.festive && title.kind === 'snow' && title.caps > 0.9, `?season=christmas: it is Christmas, and the lawn is snowed in (${title.kind})`);
check(title.count.tree === 1 && title.count.gifts === 1 && title.count.snowman === 1, `the fir, its parcels and the snowman stand on the lawn (${JSON.stringify(title.count)})`);
check(title.count.cap === 1, 'the prince has his cap on');
check(title.string0 && title.string0.every((c) => [0, 5, 6, 7].includes(c)) && title.strings >= 4, `a string of lights hangs above the gate in Christmas's colours, and more up the trees (bulbs ${JSON.stringify(title.string0)}, ${title.strings} strings in the first eight slots)`);
check(title.count.bulbSnow >= 8, `snow lies on its bulbs (${title.count.bulbSnow})`);
{
  // the sign's garland is eight swags and seven bows; what is left is the tower's, five swags and four bows each
  const sw = title.count.swag - 8, bw = title.count.bow - 7;
  check(sw >= 0 && sw % 5 === 0 && bw === sw / 5 * 4, `a garland hangs along the title's sign, eight swags with a bow between each two (${title.count.swag} swags and ${title.count.bow} bows in the picture, the tower's among them)`);
}

// --- up the tower
const up = await visit('season=christmas&at=60', { begin: true, shot: 'tower' });
check(up.count.swag >= 5 && up.count.swag % 5 === 0 && up.count.bow === up.count.swag / 5 * 4, `up the tower a garland hangs under a string course, five swags and four bows (${JSON.stringify(up.count)})`);
check(up.count.cap >= 1 && !up.count.tree && !up.count.sleigh, 'he has his cap on up there, the lawn is out of the picture, and by day no sleigh is about');
const high = await visit('season=christmas&at=520', { begin: true });
check(high.count.swag >= 5, `above the trees the garlands go on (${JSON.stringify(high.count)})`);

// --- the night sky
// (in the endless tower night falls in its sixth leg, flow.js `legs`: at about 2600 m without the quiet start)
const night = await visit('season=christmas&at=2700', { begin: true, time: 12, shot: 'night' });
check(night.count.sleigh === 1, `at night the sleigh is on its way across the moon (${JSON.stringify(night.count)})`);
check(night.hasJingle && night.bells === 1, `its bells are heard once as the ride begins (${night.bells})`);
const between = await visit('season=christmas&at=2400', { begin: true, time: 40 });
check(!between.count.sleigh, 'between two rides the sky is empty');
check(up.bells === 0, 'and where it is day no bells are heard');

// --- inside the tower
const hall = await visit('season=christmas&place=inside', { shot: 'hall' });
check(hall.inside && hall.count.firIn === 1 && hall.count.gifts === 1 && hall.count.cap === 1, `inside, a fir stands in the hall with its parcels (${JSON.stringify(hall.count)})`);
check(hall.count.swag === 8 && hall.count.bow === 7, 'the title\'s sign has its garland in there too');
const inside = await visit('season=christmas&place=inside&at=150', { begin: true, shot: 'inside' });
check(inside.count.swagIn >= 6 && inside.count.swagIn % 6 === 0 && inside.count.bowIn === inside.count.swagIn / 6 * 7, `garlands hang on the walkways' rails, six swags and seven bows each (${JSON.stringify(inside.count)})`);
check(inside.count.star >= 1 && inside.count.cap >= 1, 'a star hangs in the windows, and he has his cap on');
check(!inside.count.tree && !inside.count.snowman && !inside.count.wreath && !inside.count.swag && !inside.count.sleigh, 'nothing of the outside\'s is drawn in there');
{
  // the parlour's fir is on every second storey: one of two heights a storey apart has it in the picture
  const a = await visit('season=christmas&place=inside&at=600&room=parlour', { begin: true, shot: 'parlour' }), b = await visit('season=christmas&place=inside&at=606&room=parlour', { begin: true });
  check((a.count.firIn || 0) + (b.count.firIn || 0) >= 1 && a.count.swagIn >= 6, `the parlour has its fir on a walkway (${JSON.stringify(a.count)}, ${JSON.stringify(b.count)})`);
}

// --- without it
const winter = await visit('season=winter', { shot: 'winter' });
check(winter.winter && !winter.christmas && !winter.festive && own(winter.count).length === 0 && winter.kind === 'snow', `?season=winter: the snow without any of it (${JSON.stringify(winter.count)})`);
const forest = await visit('season=winter&at=60', { begin: true });
check(own(forest.count).length === 0, `... up the tower too (${JSON.stringify(forest.count)})`);
const winterNight = await visit('season=winter&at=2400', { begin: true, time: 12 });
check(own(winterNight.count).length === 0 && winterNight.bells === 0, '... and no sleigh at night, and no bells');
const winterIn = await visit('season=winter&place=inside&at=150', { begin: true });
check(own(winterIn.count).length === 0, `... and nothing inside (${JSON.stringify(winterIn.count)})`);
const summer = await visit('season=summer');
check(!summer.winter && !summer.christmas && own(summer.count).length === 0 && summer.kind === 'clear', `?season=summer: neither (${summer.kind})`);

// --- who has a cap
const lord = await visit('season=christmas&who=lord');
check(lord.who === 'lord' && !lord.count.cap && lord.count.tree === 1, 'Lord Springalot has no cap (the lawn is decorated all the same)');

check(errors.length === 0, `no error in the page${errors.length ? ': ' + errors.join(' | ') : ''}`);
await browser.close();
if (fails.length) { console.log(`\n${fails.length} failed`); process.exit(1); }
console.log('\nchristmas: all fine');
