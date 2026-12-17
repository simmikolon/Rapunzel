// The endless tower's prologue (web/src/journey.js `prologue`, Simon 2026-12-15: the game builds up slowly), in
// the browser. Built ahead on fixed seeds (?rapunzel=0, the plan would end at her balcony): below 270 m nobody at
// all, no power-up, no lantern, no door, nothing but suns and hearts; above it the first wood with the crow and the
// spider, the lanterns, the first power-up a spring, the next kinds one at a time (none of feather, magnet, star,
// cloak before its wood), the magpie and the witch's apprentice a wood and two later. The wall in it: one recipe
// that is not rolled, nothing hung on it, no landmark. Its weather clear. The table: the prologue's row under the
// woods, the woods from 270 m, three empty stretches before the casts; her balconies at 250, 520, 870, 1310,
// 1840 m (the ones of before moved up by it), the trees' end at the one after the forest, and each of the witch's
// games one balcony later (none at the first two). With ?prologue=0 all as it was. And a picture of the prologue
// and of the first wood.
import { launch, begin, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&ctl=1&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};

{
  const page = await open('rapunzel=0');
  const r = await page.evaluate(async () => {
    const w = window.game.world;
    const { lawnAt } = await import('/src/journey.js');
    const { POWER_FROM } = await import('/src/level.js');
    const low = {}, firstOf = {}, bad = [];
    const P = 27000;
    for (let seed = 1; seed <= 12; seed++) {
      w.reset(seed, 'outside');
      w.level.generateUpTo(P + 50000);
      const seen = (k, y) => { if (y < P) low[k] = (low[k] || 0) + 1; else if (firstOf[k] == null || y < firstOf[k]) firstOf[k] = y; };
      for (const e of w.enemies) seen(e.kind, e.y);
      for (const p of w.pickups) {
        const k = p.kind === 'power' ? 'power:' + p.power : p.kind;
        seen(k, p.y);
        if (p.power && POWER_FROM[p.power] != null && p.y < P + POWER_FROM[p.power]) bad.push({ seed, power: p.power, m: Math.round(p.y / 100) });
      }
      for (const p of w.platforms) if (p.gate || /gate|door/.test(p.kind || '')) seen('door', p.y);
    }
    return { lawn: lawnAt(), low, firstOf: Object.fromEntries(Object.entries(firstOf).map(([k, y]) => [k, Math.round(y / 100)])), bad };
  });
  const lowKinds = Object.keys(r.low).filter((k) => k !== 'sun' && k !== 'heart');
  check('below 270 m nobody at all, no power-up, no lantern, no door: only suns (and hearts)', r.lawn === 27000 && lowKinds.length === 0, { low: r.low });
  const f = r.firstOf, powers = Object.keys(f).filter((k) => k.startsWith('power:'));
  check('above it the first wood: the crow and the spider in it, lanterns, a power-up', f.crow < 360 && f.spider < 360 && f.lantern < 360 && powers.length > 0, f);
  check('the power-ups come in one at a time, none before its wood (spring, feather, magnet, star, cloak)', r.bad.length === 0, { bad: r.bad.slice(0, 5), powers: powers.map((k) => [k, f[k]]) });
  check('the magpie a wood later, the witch\'s apprentice two', (f.magpie == null || f.magpie >= 360) && (f.apprentice == null || f.apprentice >= 450), { magpie: f.magpie, apprentice: f.apprentice });
  // the wall: one recipe, nothing on it
  const wall = await page.evaluate(async () => {
    const w = window.game.world, plan = w.bg.wallNow;
    const { TILE_H } = await import('/src/art/tiles.js');
    const { PARALLAX_TOWER } = await import('/src/config.js');
    const { WINDOW_FIRST, WINDOW_STOREY } = await import('/src/windows.js');
    const recipes = new Set(), things = [];
    const top = Math.floor(27000 * PARALLAX_TOWER / TILE_H) - 3;
    for (let k = 12; k < top; k++) { const s = plan.sectionAt(k); if (s) recipes.add(`${s.skin}+${s.growth}`); }
    const storeys = Math.floor((27000 * PARALLAX_TOWER - WINDOW_FIRST) / WINDOW_STOREY) - 2;
    for (let i = 0; i < storeys; i++) for (const [n, f] of [['hung', 'hungAt'], ['edge', 'edgeAt'], ['mark', 'markAt'], ['course', 'courseAt']]) { const c = plan[f](i); if (c) things.push([n, i, c.kind]); }
    return { recipes: [...recipes], things: things.slice(0, 6), n: things.length };
  });
  check('the prologue\'s wall: one recipe all the way, nothing hung on it, no landmark', wall.recipes.length === 1 && wall.n === 0, wall);
  await page.close();
}
{
  // (legs=0: her balconies and the witch's games by their tables of old; with the tower's legs, flow.js, what stands
  // where is the legs' table's, and legs.mjs goes through it)
  const page = await open('legs=0');
  const t = await page.evaluate(async () => {
    const { lawnAt, woodAt, debutTable, SCENE, nameAt } = await import('/src/journey.js');
    const { topDue } = await import('/src/level.js');
    const { spellAt } = await import('/src/spells.js');
    const { frontAt } = await import('/src/weather.js');
    const weather = new Set();
    for (let seed = 1; seed <= 20; seed++) for (let y = 0; y < 26000; y += 1500) weather.add(frontAt(seed, y, false, true));
    return {
      lawn: lawnAt(), woods: [50, 260, 280, 380, 470, 560].map((m) => (woodAt(m * 100) || {}).key), name: nameAt(5000),
      debut: debutTable().slice(0, 4), tops: [0, 1, 2, 3, 4].map((i) => Math.round(topDue(i) / 100)), treeline: Math.round(SCENE.treeline / 100),
      spells: [0, 1, 2, 3, 4, 5, 6].map((i) => spellAt(i)), weather: [...weather],
    };
  });
  check('the prologue\'s row under the woods, the woods from 270 m, nobody comes in in its three stretches', t.lawn === 27000 && t.woods.join() === 'prologue,prologue,edge,oaks,deep,mist' && t.debut.slice(0, 3).every((d) => d.length === 0) && t.debut[3].includes('crow'), t);
  check('her balconies without the legs: the prologue\'s at 250 m, then those of before moved up by it; the trees end at the one after the forest', t.tops.join() === '250,520,870,1310,1840' && t.treeline === 1875, { tops: t.tops, treeline: t.treeline });
  check('without the legs each of the witch\'s games one balcony later: none at the first two, the squirrel, the son, the frog, the fairy at the seventh', t.spells.join() === ',,squirrel,son,frog,,fairy', t.spells);
  check('the prologue\'s weather is clear', t.weather.length === 1 && String(t.weather[0]).includes('clear'), t.weather);
  await page.close();
}
{
  const page = await open('prologue=0');
  const t = await page.evaluate(async () => {
    const { lawnAt, woodAt } = await import('/src/journey.js');
    const { topDue } = await import('/src/level.js');
    const { spellAt } = await import('/src/spells.js');
    return { lawn: lawnAt(), wood: (woodAt(5000) || {}).key, tops: [0, 1, 2].map((i) => Math.round(topDue(i) / 100)), spell: spellAt(1) };
  });
  check('?prologue=0: the woods from the lawn, her balconies and the games where they were', t.lawn === 0 && t.wood === 'edge' && t.tops.join() === '250,600,1040' && t.spell === 'squirrel', t);
  await page.close();
}
// As the app starts (it tells the opening story at every start, story.js STORY.again): the story's own world is
// built first and sets its own reading of a height; the round must keep its quiet start all the same (until
// 2026-12-15 the story's world took it away, journey.js useLawn). The story is skipped, PLAY and CLIMB, a few
// seconds of the round, and what is laid below 270 m is looked at as the round lays it.
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${GAME}/?splash=0&fx=off&music=0`);
  await page.evaluate(() => localStorage.setItem('bouncealot.web.v1', JSON.stringify({ origin: 1, story: 1, storyAt: Date.now(), ctl: 1, learned: 1 })));
  await page.goto(`${GAME}/?story=1&fx=off&music=0`);
  await page.waitForFunction(() => window.game && window.game.gfx && window.game.mode === 'intro', null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  for (let i = 0; i < 40 && (await page.evaluate(() => window.game.mode)) !== 'title'; i++) { await page.mouse.click(195, 420); await page.waitForTimeout(500); }
  const told = await page.evaluate(() => window.game.mode === 'title');
  await page.waitForTimeout(400);
  await begin(page, 40000);
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async () => {
    const w = window.game.world;
    const { lawnAt } = await import('/src/journey.js');
    w.update(1 / 120);      // (the round's own step: its reading is its own again, whatever else was built)
    w.level.generateUpTo(27000 + 2000);
    const low = {};
    for (const e of w.enemies) if (e.y < 27000) low[e.kind] = (low[e.kind] || 0) + 1;
    for (const k of w.pickups) if (k.y < 27000 && k.kind !== 'sun' && k.kind !== 'heart') { const n = k.kind === 'power' ? 'power:' + k.power : k.kind; low[n] = (low[n] || 0) + 1; }
    return { lawn: lawnAt(), low };
  });
  check('as the app starts, the opening story told first: the round still has its quiet start, nobody and no power-up below 270 m', told && r.lawn === 27000 && Object.keys(r.low).length === 0, { told, ...r });
  await page.close();
}
// pictures: in the prologue, and in the first wood
for (const [m, name] of [[120, 'prologue'], [300, 'first_wood']]) {
  const page = await open(`at=${m}`);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/prologue_${name}.png` });
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
