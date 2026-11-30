// Christmas (web/src/weather.js CHRISTMAS, web/src/art/xmas.js): when it is, and what is put up for it.
//   node tools/checks/christmas.mjs
// - by the date it is from the first of December to Epiphany, and not a day before or after;
// - `?season=christmas` is the snowed-in lawn with the fir, its parcels and the snowman on it, a string of lights
//   in its colours above the gate, and the prince's cap; up the tower there are garlands with their bows;
// - `?season=winter` is the snow without any of it, `?season=summer` neither;
// - Lord Springalot has no cap, and inside the tower nothing is put up but the prince's cap.
// Each frame is counted with a spy on the renderer's blit: which of the Christmas sprites it draws. Pictures.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const errors = [];
// What a visit draws: the page is loaded, a round begun where `begin` says so, a frame drawn and counted.
async function visit(query, { begin = false, shot = null } = {}) {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
  await page.goto(`${GAME}/?fx=off&story=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  if (begin) { await page.keyboard.press('Space'); await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 }); }
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => {
    const game = window.game, w = game.world, X = game.art.xmas, g = game.gfx;
    game.update = () => {};
    const names = new Map([[X.tree, 'tree'], [X.gifts, 'gifts'], [X.snowman, 'snowman'], [X.wreath, 'wreath'], [X.swag, 'swag'], [X.bow, 'bow']]);
    for (const s of Object.values(X.caps)) names.set(s, 'cap');
    const count = {}, blit = g.blit;
    g.blit = function (s, ...rest) { const n = names.get(s); if (n) count[n] = (count[n] || 0) + 1; return blit.call(this, s, ...rest); };
    game.draw();
    g.blit = blit;
    const s0 = w.bg.lights.stringAt(0);
    return { count, christmas: w.christmas, winter: w.winter, festive: w.bg.festive, kind: w.bg.weather.kind, caps: w.bg.weather.has('caps'), string0: s0 ? s0.style : null, strings: [0, 1, 2, 3, 4, 5, 6, 7].filter((j) => w.bg.lights.stringAt(j)).length, who: w.player.who, inside: !!w.place.inside };
  });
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

// --- the lawn
const title = await visit('season=christmas', { shot: 'title' });
check(title.christmas && title.winter && title.festive && title.kind === 'snow' && title.caps > 0.9, `?season=christmas: it is Christmas, and the lawn is snowed in (${title.kind})`);
check(title.count.tree === 1 && title.count.gifts === 1 && title.count.snowman === 1, `the fir, its parcels and the snowman stand on the lawn (${JSON.stringify(title.count)})`);
check(title.count.cap === 1, 'the prince has his cap on');
check(title.string0 && title.string0.every((c) => [0, 5, 6, 7].includes(c)) && title.strings >= 4, `a string of lights hangs above the gate in Christmas's colours, and more up the trees (bulbs ${JSON.stringify(title.string0)}, ${title.strings} strings in the first eight slots)`);

// --- up the tower
const up = await visit('season=christmas&at=60', { begin: true, shot: 'tower' });
check(up.count.swag >= 5 && up.count.swag % 5 === 0 && up.count.bow === up.count.swag / 5 * 4, `up the tower a garland hangs under a string course, five swags and four bows (${JSON.stringify(up.count)})`);
check(up.count.cap >= 1 && !up.count.tree, 'he has his cap on up there, and the lawn is out of the picture');
const high = await visit('season=christmas&at=520', { begin: true });
check(high.count.swag >= 5, `above the trees the garlands go on (${JSON.stringify(high.count)})`);

// --- without it
const winter = await visit('season=winter', { shot: 'winter' });
check(winter.winter && !winter.christmas && !winter.festive && Object.keys(winter.count).length === 0 && winter.kind === 'snow', `?season=winter: the snow without any of it (${JSON.stringify(winter.count)})`);
const forest = await visit('season=winter&at=60', { begin: true });
check(Object.keys(forest.count).length === 0, `... up the tower too (${JSON.stringify(forest.count)})`);
const summer = await visit('season=summer');
check(!summer.winter && !summer.christmas && Object.keys(summer.count).length === 0 && summer.kind === 'clear', `?season=summer: neither (${summer.kind})`);

// --- who has a cap, and where it is put up
const lord = await visit('season=christmas&who=lord');
check(lord.who === 'lord' && !lord.count.cap && lord.count.tree === 1, 'Lord Springalot has no cap (the lawn is decorated all the same)');
const inside = await visit('season=christmas&place=inside&at=50', { begin: true, shot: 'inside' });
check(inside.inside && inside.count.cap >= 1 && Object.keys(inside.count).length === 1, `inside the tower nothing is put up but his cap (${JSON.stringify(inside.count)})`);

check(errors.length === 0, `no error in the page${errors.length ? ': ' + errors.join(' | ') : ''}`);
await browser.close();
if (fails.length) { console.log(`\n${fails.length} failed`); process.exit(1); }
console.log('\nchristmas: all fine');
