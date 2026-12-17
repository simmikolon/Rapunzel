// The endless tower's journey (web/src/journey.js: a row of woods, one to a stretch of the flow, each with its own
// look, its own creatures, its weather and its wall), in the browser.
// The table: twelve woods, each with a key and a name of its own; three chapters that end at Rapunzel's first
// three balconies (the rests of the third, the seventh and the twelfth wood), the trees' end at her fourth; every
// kind that comes into the endless tower comes in with exactly one wood, lives in none before it and does live in
// that one. The scene (altitude.js setScene): a few leaves fall from the start and no fog is there, the deep
// forest has leaves and no fog, the misty wood fog and hardly a leaf, the sunny glade no canopy; nothing jumps
// on the way up (a wood goes over into the next in its rest); above the woods the tower of old at a slower pace:
// birches from 1080 m, the trees' end at 1605 m, night at 2250 m; with no scene a height is what it was. The
// world: the journey in a round of the endless tower, none with ?journey=0, ?flow=0, in a tower's stage and in
// the opening story's tower. The plan, built ahead on fixed seeds to 1700 m: nobody below the wood he comes in
// with and nobody in a wood that does not name him; balconies only in the two woods that say so and above the
// trees; no cloud below 1480 m and no branch above 1640 m; the witch's first dive due from 270 m. The weather: a
// wood's own shares of rain and golden hour, clear at the edge of the forest. The wall: a wood's own skins and
// what hangs on it and stands out from it. The name: said as he climbs into a wood, not at the round's start.
// The dark wood: its span the wood's climb, half as dark as the dark wood of old. And a picture of every wood.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query, wait = 'title') => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?prologue=0&legs=0&fx=${process.env.FX || 'off'}&music=0&${query}`);      // (legs=0: the journey's whole table, twelve woods at their heights; with the tower's legs two are left out and a height is read by the climb outside: legs.mjs)
  if (wait === 'title') await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  else await page.waitForFunction(() => window.game && window.game.gfx && window.game.story, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
// A round begun, the game's own clock stopped: the world is stepped by hand from here on.
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(() => { window.game.update = () => {}; });
};

// --- the table ---
{
  const page = await open('story=0&place=outside');      // (with her balconies: `rapunzel=0`, which the plans built ahead want, takes their heights away)
  const t = await page.evaluate(async () => {
    const { JOURNEY, debutTable } = await import('/src/journey.js');
    const { FLOW } = await import('/src/flow.js');
    const { topDue } = await import('/src/level.js');
    const W = JOURNEY.woods, L = JOURNEY.stretch;
    const old = [...new Set(FLOW.debut.outside.flat())].sort(), now = debutTable().flat();
    const early = [], absent = [];
    W.forEach((w, i) => { for (const k of w.debut || []) { if (!(w.mul[k] === undefined || w.mul[k] > 0)) absent.push(`${k} in ${w.key}`); for (let j = 0; j < i; j++) if (W[j].mul[k] !== 0) early.push(`${k} in ${W[j].key}`); } });
    return { n: W.length, keys: new Set(W.map((w) => w.key)).size, names: new Set(W.map((w) => w.name)).size, stretch: L, rest: JOURNEY.rest,
      tops: [0, 1, 2, 3].map((i) => Math.floor(topDue(i) / L)), treeline: JOURNEY.upper.treeline, old, now: [...now].sort(), twice: now.length - new Set(now).size, early, absent,
      quiet: W.filter((w) => !(w.debut || []).length).map((w) => w.key), witch: JOURNEY.witchFrom };
  });
  check('twelve woods, a key and a name each, one to a stretch of 90 m with a rest of 15 m',
    t.n === 12 && t.keys === 12 && t.names === 12 && t.stretch === 9000 && t.rest === 1500, { n: t.n, stretch: t.stretch, rest: t.rest });
  check('three chapters that end at Rapunzel\'s first three balconies (in the rests of the third, the seventh and the twelfth wood: the last wood ends at her third), and the trees end at her fourth, 1605 m',
    t.tops.join() === '2,6,11,17' && t.treeline === 17 * 9000 + 7500, { tops: t.tops, treeline: t.treeline });
  check('everybody who comes into the endless tower comes in with one wood, lives in none before it and does live in that one; three woods bring nobody new; the witch herself from 270 m, after her first balcony',
    t.old.join() === t.now.join() && t.twice === 0 && t.early.length === 0 && t.absent.length === 0 && t.quiet.join() === 'leaves,dark,high' && t.witch === 27000, { kinds: t.now, early: t.early, absent: t.absent, quiet: t.quiet });

  // --- the scene ---
  const s = await page.evaluate(async () => {
    const A = await import('/src/altitude.js');
    const { JOURNEY, SCENE, nameAt } = await import('/src/journey.js');
    const L = JOURNEY.stretch, mid = (key) => JOURNEY.woods.findIndex((w) => w.key === key) * L + 3000;
    const amounts = (y) => ({ fog: A.fogAmount(y), leaves: A.leafAmount(y), canopy: A.deepForestAmount(y), lights: A.lightsAmount(y), forest: A.forestAlpha(y), night: A.nightAlpha(y), clouds: A.cloudAmount(y), old: A.sceneY(y) });
    A.setScene(SCENE);
    const at = Object.fromEntries(['edge', 'deep', 'mist', 'glade', 'leaves', 'dark'].map((k) => [k, amounts(mid(k))]));
    const start = amounts(200);
    // nothing jumps: every amount in steps of half a metre, from the lawn to above the night's beginning
    const keys = ['fog', 'leaves', 'canopy', 'lights', 'forest', 'night', 'clouds'];
    let jump = 0, where = '', oldJump = 0, last = amounts(0);
    for (let y = 50; y <= 240000; y += 50) { const a = amounts(y); for (const k of keys) { const d = Math.abs(a[k] - last[k]); if (d > jump) { jump = d; where = `${k} at ${y / 100} m`; } } oldJump = Math.max(oldJump, Math.abs(a.old - last.old)); last = a; }
    // within a wood's climb nothing changes at all
    let still = true;
    for (let k = 0; k < 12; k++) { const a = amounts(k * L + 100), b = amounts(k * L + L - JOURNEY.rest - 100); for (const q of keys) if (a[q] !== b[q]) still = false; }
    const upper = { birch: nameAt(108500), treeline: A.treeline(), oldAtTreeline: Math.round(A.sceneY(160500)), cloudsBelow: A.cloudAmount(148000), cloudsAbove: A.cloudAmount(161000),
      nightAt2100: +A.nightAlpha(210000).toFixed(2), nightAt2260: +A.nightAlpha(226000).toFixed(2), names: [150000, 170000, 200000, 240000].map((y) => nameAt(y)), world: Math.round(SCENE.world(46000)) };
    A.setScene(null);
    const plain = { treeline: A.treeline(), leavesAtStart: A.leafAmount(200), fogDeep: A.fogAmount(18000), night: A.nightAlpha(70000), old: A.sceneY(12345) };
    return { at, start, jump: +jump.toFixed(3), where, oldJump: Math.round(oldJump), still, upper, plain };
  });
  check('a few leaves fall from the start, and no fog is there and no canopy',
    s.start.leaves > 0.1 && s.start.leaves < 0.4 && s.start.fog === 0 && s.start.canopy === 0, s.start);
  check('the deep forest has leaves and no fog, the misty wood fog and hardly a leaf, the sunny glade neither canopy nor lights, the falling leaves nearly twice the deep forest\'s, the dark wood no lights',
    s.at.deep.fog === 0 && s.at.deep.leaves === 1 && s.at.deep.canopy === 1 && s.at.mist.fog === 1 && s.at.mist.leaves < 0.2 && s.at.glade.canopy === 0 && s.at.glade.lights === 0 && s.at.leaves.leaves > 1.5 && s.at.dark.lights === 0,
    { deep: s.at.deep, mist: s.at.mist, glade: s.at.glade });
  check('nothing jumps on the way up (no amount by more than 0.1 in half a metre, the sky\'s height of old by no more than 15 m), and within a wood\'s climb nothing changes',
    s.jump < 0.1 && s.oldJump <= 1500 && s.still, { jump: s.jump, where: s.where, oldJump: s.oldJump, still: s.still });
  check('above the woods the tower of old at a slower pace: the birch wood from 1080 m, the trees\' end at 1605 m (no cloud below 1480 m), then above the trees, the evening sky, and night at 2260 m, not yet at 2100 m',
    s.upper.birch === 'the birch wood' && s.upper.treeline === 160500 && s.upper.oldAtTreeline === 46000 && s.upper.world === 160500 && s.upper.cloudsBelow === 0 && s.upper.cloudsAbove === 1
      && s.upper.nightAt2100 < 0.5 && s.upper.nightAt2260 === 1 && s.upper.names.join() === 'the birch wood,above the trees,the evening sky,the night sky', s.upper);
  check('with no scene a height is what it was: the trees end at 460 m, no leaf at the start, fog in the deep forest, night at 700 m',
    s.plain.treeline === 46000 && s.plain.leavesAtStart === 0 && s.plain.fogDeep > 0.9 && s.plain.night === 1 && s.plain.old === 12345, s.plain);
  await page.close();
}

// --- the world: who has the journey ---
{
  const state = () => { const w = window.game.world; return { journey: !!w.journey, scene: !!w.scene, flow: !!w.flow, route: !!w.route, witch: w.nextWitchY }; };
  const read = async (query, how = 'round') => {
    const page = await open(query, how === 'story' ? 'story' : 'title');
    let r;
    if (how === 'story') r = await page.evaluate(() => { const s = window.game.story.show; return { journey: !!s.journey, scene: !!s.scene, plain: !!s.plain, flow: !!s.flow }; });
    else { await start(page); r = await page.evaluate(state); r.treeline = await page.evaluate(async () => { const A = await import('/src/altitude.js'); window.game.world.draw(window.game.gfx); return A.treeline(); }).catch(() => -1); }
    await page.close();
    return r;
  };
  const on = await read('story=0&place=outside'), off = await read('story=0&place=outside&journey=0'), old = await read('story=0&place=outside&flow=0'), stage = await read('story=0&stages=1&stage=2'), inside = await read('story=0&place=inside'), story = await read('story=1', 'story');
  check('a round of the endless tower is the journey (the witch due from 270 m); ?journey=0 is the tower by its height (the witch from 180 m), ?flow=0 the tower as it was (120 m)',
    on.journey && on.scene && on.witch === 27000 && !off.journey && !off.scene && off.flow && off.witch === 18000 && !old.journey && !old.flow && old.witch === 12000, { on, off, old });
  check('a tower\'s stage has none (its trees end at 460 m), nor has the opening story\'s tower; a round begun inside has it for when he comes out',
    !stage.journey && !stage.scene && stage.route && stage.treeline === 46000 && !story.journey && !story.scene && story.plain && inside.journey, { stage, story, inside });
}

// --- the plan ---
{
  const page = await open('story=0&place=outside&rapunzel=0');
  const plan = await page.evaluate(async () => {
    const { JOURNEY, woodAt } = await import('/src/journey.js');
    const { WINDOW_FIRST, WINDOW_STOREY } = await import('/src/windows.js');
    const { PARALLAX_TOWER } = await import('/src/config.js');
    const w = window.game.world, L = w.level, S = JOURNEY.stretch, N = 8, TOP = 170000;
    // Where somebody is, in the prince's plane. A window guard and a gargoyle are kept by their place on the wall
    // (its layer): the height they are seen at, which is up to 5 m above their row for the one (his window) and
    // up to a storey below it for the other (his course), so they have a wider edge.
    const yOf = (e) => (e.kind === 'grabber' ? e.ly / e.f : e.kind === 'gargoyle' ? (WINDOW_FIRST + e.i * WINDOW_STOREY) / PARALLAX_TOWER : e.homeY ?? e.baseY ?? e.y);
    const edgeOf = (e) => (e.kind === 'grabber' || e.kind === 'gargoyle' ? 700 : 300);
    const kinds = ['squirrel', 'bat', 'wisp', 'hedgehog', 'imp', 'grabber', 'gargoyle', 'guard', 'pot', 'apprentice'];
    const from = {};      // the wood a kind is first at home in
    for (const k of kinds) from[k] = JOURNEY.woods.findIndex((q) => q.mul[k] !== 0);
    const early = [], foreign = [], inDebut = Object.fromEntries(kinds.map((k) => [k, 0])), perWood = JOURNEY.woods.map(() => 0);
    const balconies = [], clouds = [], branches = [];
    let witch = 0;
    L.gates = false;
    for (let seed = 1; seed <= N; seed++) {
      w.reset(seed, 'outside');
      witch = w.nextWitchY;
      L.nextFlockY = L.nextCutY = Infinity;      // (built ahead of a prince who is not there, their plans would never be done)
      for (let y = 4000; y <= TOP; y += 4000) L.generateUpTo(y);
      for (const e of w.enemies) {
        const y = yOf(e), i = Math.floor(y / S), EDGE = edgeOf(e);
        if (i < perWood.length && ['crow', 'spider', ...kinds].includes(e.kind)) perWood[i]++;
        if (!kinds.includes(e.kind)) continue;
        if (y < from[e.kind] * S - EDGE) early.push(`${e.kind} at ${Math.round(y / 100)} m`);
        const ph = y - i * S, wood = woodAt(y);
        if (wood && ph > EDGE && ph < S - EDGE && wood.mul[e.kind] === 0) foreign.push(`${e.kind} in ${wood.key}`);
        if (i === from[e.kind]) inDebut[e.kind]++;
      }
      for (const p of w.platforms) {
        if (p.kind === 'balcony') balconies.push(Math.round(p.y / 100));
        if (p.kind === 'cloud') clouds.push(Math.round(p.y / 100));
        if (p.kind === 'branchL' || p.kind === 'branchR') branches.push(Math.round(p.y / 100));
      }
    }
    L.gates = true; w.reset(1, 'outside');
    const wooded = balconies.filter((m) => m < 1400);
    return { early, foreign: [...new Set(foreign)], inDebut, perWood: perWood.map((n) => +(n / N).toFixed(1)), witch,
      balconies: { n: balconies.length, low: wooded.length, lowFrom: Math.min(...wooded), lowTo: Math.max(...wooded), between: balconies.filter((m) => m >= 1085 && m < 1480).length, high: balconies.filter((m) => m >= 1600).length },
      clouds: { n: clouds.length, lowest: Math.min(...clouds) }, branches: { highest: Math.max(...branches) } };
  });
  check('built ahead on eight seeds to 1700 m: nobody stands below the wood he comes in with, and nobody in a wood that does not name him',
    plan.early.length === 0 && plan.foreign.length === 0, { early: plan.early.slice(0, 8), foreign: plan.foreign });
  check('everybody is met in the wood he comes in with, and no wood is empty (who bites, to a wood, on average)',
    Object.values(plan.inDebut).every((n) => n > 0) && plan.perWood.every((n) => n >= 2), { inDebut: plan.inDebut, perWood: plan.perWood });
  check('balconies among the trees only in the witch\'s balconies and the high wood (900 to 1080 m), none among the birches, and above the trees as ever; no cloud below 1480 m, no branch above 1640 m',
    plan.balconies.low > 0 && plan.balconies.lowFrom >= 897 && plan.balconies.lowTo <= 1083 && plan.balconies.between === 0 && plan.balconies.high > 0 && plan.clouds.n > 0 && plan.clouds.lowest >= 1480 && plan.branches.highest <= 1640,
    { balconies: plan.balconies, clouds: plan.clouds, branches: plan.branches });
  await page.close();
}

// --- the weather ---
{
  const page = await open('story=0&place=outside&rapunzel=0');
  const r = await page.evaluate(async () => {
    const { frontAt } = await import('/src/weather.js');
    const { JOURNEY, SCENE } = await import('/src/journey.js');
    const A = await import('/src/altitude.js');
    const S = JOURNEY.stretch, N = 600;
    A.setScene(SCENE);
    // the weather: the front in the middle of a wood, on many seeds
    const weather = JOURNEY.woods.map((w, k) => {
      const n = { rain: 0, golden: 0, clear: 0 };
      for (let seed = 1; seed <= N; seed++) n[frontAt(seed * 7919, k * S + 4500, false, true)]++;
      return { key: w.key, rain: +(n.rain / N).toFixed(2), golden: +(n.golden / N).toFixed(2), wantRain: (w.weather || {}).rain || 0, wantGolden: (w.weather || {}).golden || 0 };
    });
    const upper = { rain: 0, golden: 0, clear: 0, snow: 0 };
    for (let seed = 1; seed <= N; seed++) upper[frontAt(seed * 7919, 13 * S + 4500, false, true)]++;
    const plainRain = (() => { let n = 0; for (let seed = 1; seed <= N; seed++) if (frontAt(seed * 7919, 4500 + S, false, false) === 'rain') n++; return +(n / N).toFixed(2); })();
    A.setScene(null);
    return { weather, upper, plainRain };
  });
  const near = (a, b) => Math.abs(a - b) <= 0.07;
  check('a wood has its own weather: its share of rain and of the golden hour (600 seeds each, within 0.07), clear at the edge of the forest, rain in the old keep more often than not; above the woods the upper tower\'s, and without the journey the height\'s',
    r.weather.every((w) => near(w.rain, w.wantRain) && near(w.golden, w.wantGolden)) && r.weather[0].rain === 0 && r.weather[0].golden === 0 && r.weather.find((w) => w.key === 'keep').rain > 0.5 && r.upper.rain > 0 && r.upper.snow === 0 && near(r.plainRain, 0.22),
    { weather: r.weather.map((w) => `${w.key} ${w.rain}/${w.golden}`).join(', '), upper: r.upper, plainRain: r.plainRain });
  await page.close();
}
{
  // --- the wall ---
  // As the round's own plan has it: what it is built of and what grows on it where he passes a wood.
  const page = await open('story=0&place=outside&rapunzel=0');
  const wall = await page.evaluate(async () => {
    const { JOURNEY } = await import('/src/journey.js');
    const { TILE_H } = await import('/src/art/tiles.js');
    const { PARALLAX_TOWER: par } = await import('/src/config.js');
    const w = window.game.world, S = JOURNEY.stretch;
    const skins = {}, growths = {};
    for (const q of JOURNEY.woods) { skins[q.key] = {}; growths[q.key] = {}; }
    for (let seed = 1; seed <= 80; seed++) {
      w.reset(seed, 'outside');
      const plan = w.bg.plan;
      plan.planUpTo(Math.ceil(110000 * par / TILE_H));
      for (const s of plan.sections) {
        const y = (s.from * TILE_H) / par, wood = JOURNEY.woods[Math.floor(y / S)];
        if (!wood) continue;
        if (s.skin) skins[wood.key][s.skin] = (skins[wood.key][s.skin] || 0) + 1;
        if (s.growth) growths[wood.key][s.growth] = (growths[wood.key][s.growth] || 0) + 1;
      }
    }
    w.reset(1, 'outside');
    // (a section is rolled at its skin's foot and may begin a few tiles lower with what grows on it: at a wood's
    // edge one in fifty is the next wood's)
    const allowed = (key, part, got) => { const want = (JOURNEY.woods.find((q) => q.key === key).wall || {})[part]; if (!want) return true; let ok = 0, all = 0; for (const k of Object.keys(got)) { all += got[k]; if (want[k] > 0) ok += got[k]; } return ok >= 0.93 * all; };
    return { par, skins, growths, ok: JOURNEY.woods.filter((q) => q.wall).every((q) => allowed(q.key, 'skin', skins[q.key]) && allowed(q.key, 'growth', growths[q.key])),
      sections: JOURNEY.woods.map((q) => Object.values(skins[q.key]).reduce((a, b) => a + b, 0) + Object.values(growths[q.key]).reduce((a, b) => a + b, 0)) };
  });
  check('a wood\'s wall is built of what it names (80 seeds, 93 of 100 sections whose foot is in it at the least: timber at the old oaks and in the glade, slates in the lantern wood and at the witch\'s balconies, worn stone and moss in the misty wood, the dark wood and the old keep), and every wood has sections of its own',
    wall.ok && wall.sections.every((n) => n > 20) && (wall.skins.oaks.timber || 0) > 0 && (wall.skins.lanterns.slate || 0) > 0 && (wall.skins.keep.worn || 0) > 0 && !wall.skins.keep.timber && !wall.skins.keep.slate && !wall.skins.deep.slate && (wall.growths.mist.moss || 0) > 0,
    { skins: wall.skins, growths: wall.growths, sections: wall.sections, par: wall.par });
  await page.close();
}

// --- the name said, and the dark wood ---
{
  const page = await open('story=0&at=80');
  await start(page);
  const r = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, said = [], heard = [];
    const toast = w.toast.bind(w); w.toast = (t, c, l) => { said.push(t); toast(t, c, l); };
    w.onWood = (p, name) => heard.push(name);
    for (let i = 0; i < 20; i++) w.update(1 / 120);
    const atStart = { name: w.woodName, said: [...said] };
    const lift = (y) => { pl.y = y; pl.prevY = y - 2; pl.maxY = Math.max(pl.maxY, y); pl.vy = 300; w.cam.y = y - 300; for (let i = 0; i < 6; i++) w.update(1 / 120); };
    lift(8900); const below = [...said];
    lift(9060); const first = [...said];
    lift(9300); lift(12000); const again = [...said];
    lift(18100);
    return { atStart, below, first, again, all: said.filter((t) => /wood|forest|oaks|glade|wall|keep|leaves|balconies/i.test(t)), heard, name: w.woodName };
  });
  check('the wood\'s name is not said at the round\'s start; climbing into the next wood says it once ("The old oaks" at 90 m, "The deep forest" at 180 m), and the world\'s hook hears it',
    r.atStart.name === 'the edge of the forest' && !r.atStart.said.some((t) => /edge of the forest/i.test(t)) && !r.below.includes('The old oaks') && r.first.includes('The old oaks') && r.again.filter((t) => t === 'The old oaks').length === 1
      && r.all.join() === 'The old oaks,The deep forest' && r.heard.join() === 'the old oaks,the deep forest', r);
  await page.close();
}
{
  const page = await open('story=0&wood=dark');
  await start(page);
  const r = await page.evaluate(async () => {
    const { JOURNEY } = await import('/src/journey.js');
    const w = window.game.world, k = JOURNEY.woods.findIndex((q) => q.dark), S = JOURNEY.stretch;
    return { at: Math.round(w.player.y / 100), k, span: w.woodSpan, depth: w.woodDepth, from: k * S, climbEnds: (k + 1) * S - JOURNEY.rest, name: w.woodName };
  });
  check('?wood=dark starts at the dark wood\'s foot (724 m); its dark is the wood\'s climb, begun 7 m in and over 5 m before its rest, and half as deep as the dark wood of old (0.5 for 0.84)',
    r.at >= 720 && r.at <= 730 && r.span && r.span.from === r.from + 700 && r.span.to === r.climbEnds - 500 && r.depth === 0.5 && r.name === 'the dark wood', r);
  const off = await open('story=0&at=724&journey=0');
  await start(off);
  const o = await off.evaluate(() => ({ span: window.game.world.woodSpan, depth: window.game.world.woodDepth }));
  check('the tower by its height has no dark wood', o.span === null && o.depth === 0.84, o);
  await off.close(); await page.close();
}

// --- pictures: every wood a few metres above its foot ---
if (!process.env.NOSHOTS) {
  const keys = ['edge', 'oaks', 'deep', 'mist', 'glade', 'lanterns', 'leaves', 'watch', 'dark', 'keep', 'balconies', 'high'];
  for (const [i, key] of keys.entries()) {
    const page = await open(`story=0&wood=${key}&at=${i * 90 + 30}`);
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/journey_${String(i + 1).padStart(2, '0')}_${key}.png` });
    await page.close();
  }
}

await browser.close();
if (errors.length) console.log('PAGE ERRORS', [...new Set(errors)].join(' | '));
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
