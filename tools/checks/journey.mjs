// The endless tower's journey (web/src/journey.js: a row of woods, one to a stretch of the flow, each with its own
// look, its own creatures, its weather and its wall), in the browser.
// The table: twenty-three woods, each with a key and a name of its own, in five chapters of three, four, five, six
// and seven woods that end at Rapunzel's first five balconies (a chapter is the climb to one of them); above them
// the birches, the trees' end at her sixth; every kind that comes into the endless tower comes in with exactly one
// wood (the guard and the flowerpot with the birches), lives in none before it and does live in that one. What a
// chapter has: the first crows and nobody else, no power-up, no weather, nothing short and nothing that crumbles;
// the second the squirrel and the magpie and the super jump alone; the feather and the magnet from the third, the
// star from the fourth, the cloak from the fifth; no rain before the third, snow in the winter wood alone, a storm
// in the stormy wood alone. The curve: how hard a height is (the tier of old its rows are built by), how many
// stand to 100 m and how likely one is rolled, each rising all the way and on beyond its last line; power-ups
// further apart low down; no storm by the clock below the stormy wood, and the calm shorter further up. The scene
// (altitude.js setScene): a few leaves fall from the start and no fog is there, the deep forest has leaves and no
// fog, the misty wood fog and hardly a leaf, the sunny glade no canopy; nothing jumps on the way up (a wood goes
// over into the next in its rest); above the woods the tower of old at a slower pace: birches from 2070 m, the
// trees' end at 2775 m, night at 3640 m; with no scene a height is what it was. The world: the journey in a round
// of the endless tower, none with ?journey=0, ?flow=0, in a tower's stage and in the opening story's tower. The
// plan, built ahead on fixed seeds to 3100 m: nobody below the wood he comes in with and nobody in a wood that
// does not name him; nobody at all in the first wood, and more from chapter to chapter; no power-up under her
// first balcony and only the super jump under her second; balconies only among the birches and above the trees;
// no cloud below 2600 m and no branch above 2810 m; the first door from 105 m; the witch's first dive due from
// 1080 m; great webs in the prince's way from the cobweb wood on, over a ribbon, none in a wood that names none.
// The weather: a wood's own shares of rain, snow and golden hour, clear in the first chapter, the stormy wood's
// storm within it. The wall: a wood's own skins and what hangs on it and stands out from it. The name: said as
// he climbs into a wood, not at the round's start. The dark wood: its span the wood's climb, half as dark as the
// dark wood of old. And a picture of every wood.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query, wait = 'title') => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&music=0&${query}`);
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
  const page = await open('story=0&place=outside');      // (with her balconies: `rapunzel=0&doors=0`, which the plans built ahead want, takes their heights away)
  const t = await page.evaluate(async () => {
    const { JOURNEY, debutTable } = await import('/src/journey.js');
    const { FLOW } = await import('/src/flow.js');
    const { topDue } = await import('/src/level.js');
    const W = JOURNEY.woods, L = JOURNEY.stretch, REAL = W.filter((w) => !w.again);      // (`again`: a room's stretch, which is the wood after it once more for the tower without doors)
    const old = [...new Set(FLOW.debut.outside.flat())].sort(), now = debutTable().flat();
    const early = [], absent = [];
    REAL.forEach((w, i) => { for (const k of w.debut || []) { if (!(w.mul[k] === undefined || w.mul[k] > 0)) absent.push(`${k} in ${w.key}`); for (let j = 0; j < i; j++) if (REAL[j].mul[k] !== 0) early.push(`${k} in ${REAL[j].key}`); } });
    // what a chapter's woods name: who lives there, which power-ups, what weather, and the rows' looks
    const POWERS = ['spring', 'feather', 'magnet', 'star', 'cloak'], WHO = ['crow', 'spider', 'squirrel', 'bat', 'hedgehog', 'wisp', 'imp', 'grabber', 'gargoyle', 'guard', 'pot', 'apprentice', 'magpie', 'scissors', 'flock', 'greatweb', 'balcony'];
    let k0 = 0;
    const chapters = JOURNEY.chapters.map((n) => { const ws = W.slice(k0, k0 + n); k0 += n; const named = (list) => list.filter((k) => ws.some((w) => w.mul[k] > 0));
      return { n, who: named(WHO), powers: named(POWERS), weather: [...new Set(ws.flatMap((w) => Object.keys(w.weather || {})))].sort(), short: ws.every((w) => w.mul.short === 0), dry: ws.every((w) => w.mul.dry === 0), stub: ws.every((w) => w.mul.stub === 0) }; });
    const { hardAt, budgetAt, crowdAt, heapAt, powerGap, stormCalm } = await import('/src/journey.js');
    const ys = [0, 7700, 43700, 106700, 178700, 259700, 340700, 422000, 520000, 650000];
    const curve = { hard: ys.map((y) => Math.round(hardAt(y))), budget: ys.map((y) => +budgetAt(y).toFixed(2)), crowd: ys.map((y) => +crowdAt(y).toFixed(2)), heap: ys.map(heapAt), power: [0, 30000, 70000, 120000].map(powerGap),
      storm: [0, 100000, 240000, 244000, 350000, 430000].map((y) => stormCalm(y)) };
    return { n: W.length, real: REAL.length, keys: new Set(W.map((w) => w.key)).size, names: new Set(W.map((w) => w.name)).size, stretch: L, rest: JOURNEY.rest,
      tops: [0, 1, 2, 3, 4, 5].map((i) => Math.floor(topDue(i) / L)), ends: JOURNEY.chapters.map(((sum) => (n) => (sum += n) - 1)(0)), treeline: JOURNEY.upper.treeline, old, now: [...new Set(now)].sort(), twice: REAL.flatMap((w) => w.debut || []).length - new Set(REAL.flatMap((w) => w.debut || [])).size, early, absent,
      quiet: REAL.filter((w) => !(w.debut || []).length).map((w) => w.key), witch: JOURNEY.witchFrom, doors: JOURNEY.doorsFrom, chapters, curve, stormy: W.findIndex((w) => (w.weather || {}).storm && !w.again) * L };
  });
  check('twenty-three woods, a key and a name each, one to a stretch of 90 m with a rest of 15 m, and six stretches more that are rooms (in the table the wood after each once more)',
    t.n === 29 && t.real === 23 && t.keys === 29 && t.names === 23 && t.stretch === 9000 && t.rest === 1500, { n: t.n, stretch: t.stretch, rest: t.rest });
  check('chapters of one, four, seven, eight and nine stretches that end at Rapunzel\'s first five balconies (each in the rest of its last wood), nine more of birches, and the trees end at her sixth, 3405 m',
    t.chapters.map((c) => c.n).join() === '1,4,7,8,9,9' && t.tops.join() === t.ends.join() && t.tops.join() === '0,4,11,19,28,37' && t.treeline === 37 * 9000 + 7500, { tops: t.tops, ends: t.ends, treeline: t.treeline });
  check('everybody who comes into the endless tower comes in with one wood (the guard and the flowerpot with the birches above them), lives in none before it and does live in that one; nine woods bring somebody new; the witch herself from 1620 m, with the winter wood',
    t.old.join() === t.now.join() && t.twice === 0 && t.early.length === 0 && t.absent.length === 0 && t.real - t.quiet.length === 9 && t.witch === 162000, { kinds: t.now, early: t.early, absent: t.absent, quiet: t.quiet });
  const C = t.chapters;
  check('the first chapter: crows and nobody else, no power-up, no weather, nothing short, no stub and nothing that crumbles',
    C[0].who.join() === 'crow' && C[0].powers.length === 0 && C[0].weather.length === 0 && C[0].short && C[0].dry && C[0].stub, C[0]);
  check('the second: the squirrel and the magpie beside the crow, the super jump alone, the golden hour and no rain',
    C[1].who.join() === 'crow,squirrel,magpie' && C[1].powers.join() === 'spring' && C[1].weather.join() === 'golden' && C[1].stub, C[1]);
  check('the third: the spider, the bat, the hedgehog and the witch\'s apprentice, the feather and the magnet, rain; the fourth: the wisp, the flock and great webs, the star, snow; the fifth: the imp, the window guard, the gargoyle and her scissors, the cloak, a storm; no balcony in any wood',
    C[2].who.join() === 'crow,spider,squirrel,bat,hedgehog,apprentice,magpie' && C[2].powers.join() === 'spring,feather,magnet' && C[2].weather.join() === 'golden,rain'
      && C[3].who.join() === 'crow,spider,squirrel,bat,hedgehog,wisp,apprentice,magpie,flock,greatweb' && C[3].powers.join() === 'spring,feather,magnet,star' && C[3].weather.join() === 'golden,rain,snow'
      && C[4].who.join() === 'crow,spider,squirrel,bat,hedgehog,wisp,imp,grabber,gargoyle,apprentice,magpie,scissors,flock,greatweb' && C[4].powers.join() === 'spring,feather,magnet,star,cloak' && C[4].weather.join() === 'golden,rain,storm',
    C.slice(2).map((c) => ({ who: c.who.join(), powers: c.powers.join(), weather: c.weather.join() })));
  const rising = (a) => a.every((v, i) => i === 0 || v >= a[i - 1]), strictly = (a) => a.every((v, i) => i === 0 || v > a[i - 1]), V = t.curve;
  check('the curve, at the lawn, her seven balconies on the way and beyond: the tier of old a height is built by rises to 700 m at her sixth, how many stand to 100 m rises all the way and on (1 at the lawn, about 2, 4.5, 8.5, 13, 17, 20, 23), a creature is rolled likelier from her third on, six in ten metres from her sixth',
    rising(V.hard) && V.hard[0] === 0 && V.hard[1] > 2500 && V.hard[1] < 3500 && V.hard[6] > 69000 && V.hard[7] === 70000 && strictly(V.budget) && V.budget[0] === 1 && Math.abs(V.budget[1] - 2.2) < 0.2 && Math.abs(V.budget[2] - 4.5) < 0.3 && Math.abs(V.budget[6] - 20) < 0.3
      && rising(V.crowd) && V.crowd[0] === 1 && V.crowd[2] === 1 && V.crowd[9] > V.crowd[7] && V.crowd[9] <= 4.5 && rising(V.heap) && V.heap[0] === 5 && V.heap[7] === 6, V);
  check('power-ups hang further apart low down (half as far again under her second balcony), and no storm comes by the clock before the stormy wood is climbed (it is at 2340 m, the clock goes from 2430 m): from there the calm between two is 80 to 130 s, shorter above the trees and under the night sky',
    V.power.join() === '1.5,1.5,1.2,1' && t.stormy === 234000 && V.storm[0] === null && V.storm[1] === null && V.storm[2] === null && V.storm[3].join() === '80,130' && V.storm[4].join() === '50,100' && V.storm[5].join() === '35,70', { power: V.power, storm: V.storm, stormyWoodAt: t.stormy });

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
    for (let y = 50; y <= 460000; y += 50) { const a = amounts(y); for (const k of keys) { const d = Math.abs(a[k] - last[k]); if (d > jump) { jump = d; where = `${k} at ${y / 100} m`; } } oldJump = Math.max(oldJump, Math.abs(a.old - last.old)); last = a; }
    // within a wood's climb nothing changes at all
    let still = true;
    for (let k = 0; k < JOURNEY.woods.length; k++) { const a = amounts(k * L + 100), b = amounts(k * L + L - JOURNEY.rest - 100); for (const q of keys) if (a[q] !== b[q]) still = false; }
    const upper = { birch: nameAt(261500), treeline: A.treeline(), oldAtTreeline: Math.round(A.sceneY(340500)), cloudsBelow: A.cloudAmount(320000), cloudsAbove: A.cloudAmount(341500),
      nightAt3780: +A.nightAlpha(378000).toFixed(2), nightAt3920: +A.nightAlpha(392000).toFixed(2), names: [325000, 345000, 365000, 395000].map((y) => nameAt(y)), world: Math.round(SCENE.world(46000)) };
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
  check('above the woods the tower of old at a slower pace: the birch wood from 2610 m, the trees\' end at 3405 m (no cloud below 3200 m), then above the trees at twice that pace, the evening sky, and night at 3920 m, not yet at 3780 m',
    s.upper.birch === 'the birch wood' && s.upper.treeline === 340500 && s.upper.oldAtTreeline === 46000 && s.upper.world === 340500 && s.upper.cloudsBelow === 0 && s.upper.cloudsAbove === 1
      && s.upper.nightAt3780 < 0.5 && s.upper.nightAt3920 === 1 && s.upper.names.join() === 'the birch wood,above the trees,the evening sky,the night sky', s.upper);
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
  check('a round of the endless tower is the journey (the witch due from 1620 m); ?journey=0 is the tower by its height (the witch from 180 m), ?flow=0 the tower as it was (120 m)',
    on.journey && on.scene && on.witch === 162000 && !off.journey && !off.scene && off.flow && off.witch === 18000 && !old.journey && !old.flow && old.witch === 12000, { on, off, old });
  check('a tower\'s stage has none (its trees end at 460 m), nor has the opening story\'s tower; a round begun inside has it for when he comes out',
    !stage.journey && !stage.scene && stage.route && stage.treeline === 46000 && !story.journey && !story.scene && story.plain && inside.journey, { stage, story, inside });
}

// --- the plan ---
const JOURNEY_WEBS = ['cobwebs', 'high', 'oaks', 'imps', 'keep', 'keep2'];      // (the woods that name great webs, journey.js `greatweb`)
{
  const page = await open('story=0&place=outside&rapunzel=0&doors=0');
  const plan = await page.evaluate(async () => {
    const { JOURNEY, woodAt } = await import('/src/journey.js');
    const { WINDOW_FIRST, WINDOW_STOREY } = await import('/src/windows.js');
    const { PARALLAX_TOWER } = await import('/src/config.js');
    const w = window.game.world, L = w.level, S = JOURNEY.stretch, N = 8, TOP = 365000, NW = JOURNEY.woods.length;
    // Where somebody is, in the prince's plane. A window guard and a gargoyle are kept by their place on the wall
    // (its layer): the height they are seen at, which is up to 5 m above their row for the one (his window) and
    // up to a storey below it for the other (his course), so they have a wider edge.
    const yOf = (e) => (e.kind === 'grabber' ? e.ly / e.f : e.kind === 'gargoyle' ? (WINDOW_FIRST + e.i * WINDOW_STOREY) / PARALLAX_TOWER : e.homeY ?? e.baseY ?? e.y);
    const edgeOf = (e) => (e.kind === 'grabber' || e.kind === 'gargoyle' ? 700 : 300);
    const kinds = ['squirrel', 'bat', 'wisp', 'hedgehog', 'imp', 'grabber', 'gargoyle', 'guard', 'pot', 'apprentice'];
    const from = {};      // the wood a kind is first at home in
    for (const k of kinds) { from[k] = JOURNEY.woods.findIndex((q) => q.mul[k] !== 0); if (from[k] < 0) from[k] = NW; }      // (the guard and the flowerpot: with the birches, the first stretch above the woods)
    const early = [], foreign = [], inDebut = Object.fromEntries(kinds.map((k) => [k, 0])), perWood = JOURNEY.woods.map(() => 0);
    const balconies = [], clouds = [], branches = [], powers = [], webs = [], gates = [];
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
        if (i === from[e.kind] || (from[e.kind] === NW && i <= NW + 3)) inDebut[e.kind]++;      // (those two come in with the birches' third stretch, after the witch's spell's two, and want a balcony to stand on: there or in the next)
      }
      for (const e of w.enemies) if (e.great) { const below = w.platforms.filter((p) => p.kind === 'ribbon' && p.y < e.y && e.y - p.y < 400); webs.push({ m: Math.round(e.y / 100), wood: (woodAt(e.y) || { key: 'birch' }).key, x: Math.round(e.x), ribbon: below.length > 0, toss: e.tossVy }); }
      for (const q of w.pickups) if (q.kind === 'power') powers.push({ m: Math.round(q.y / 100), power: q.power });
      for (const p of w.platforms) {
        if (p.kind === 'balcony') balconies.push(Math.round(p.y / 100));
        if (p.kind === 'cloud') clouds.push(Math.round(p.y / 100));
        if (p.kind === 'branchL' || p.kind === 'branchR') branches.push(Math.round(p.y / 100));
      }
    }
    L.gates = true;
    for (let seed = 1; seed <= 24; seed++) { w.reset(seed, 'outside'); gates.push(Math.round(L.nextGateY / 100)); }      // (the first door: where it is due)
    w.reset(1, 'outside');
    const wooded = balconies.filter((m) => m < 2610);
    return { early, foreign: [...new Set(foreign)], inDebut, perWood: perWood.map((n) => +(n / N).toFixed(1)), witch, powers, webs, gates: [Math.min(...gates), Math.max(...gates)],
      balconies: { n: balconies.length, low: wooded.length, birch: balconies.filter((m) => m >= 2610 && m < 3405).length, birchFrom: Math.min(...balconies), high: balconies.filter((m) => m >= 3410).length },
      clouds: { n: clouds.length, lowest: Math.min(...clouds) }, branches: { highest: Math.max(...branches) } };
  });
  check('built ahead on eight seeds to 3650 m, the tower without its doors, every stretch a wood: nobody stands below the wood he comes in with, and nobody in a wood that does not name him',
    plan.early.length === 0 && plan.foreign.length === 0, { early: plan.early.slice(0, 8), foreign: plan.foreign });
  // (who bites, to a stretch, on average: by the chapters of one, four, seven, eight and nine)
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, PW = plan.perWood, byChapter = [[0, 1], [1, 5], [5, 12], [12, 20], [20, 29]].map(([a, b]) => +mean(PW.slice(a, b)).toFixed(1));
  check('everybody is met in the wood he comes in with; the first wood has one at the most, every other one somebody, and a chapter\'s woods have more than the chapter\'s before (about 1, 3, 6, 8 and 11 to a wood)',
    Object.values(plan.inDebut).every((n) => n > 0) && PW[0] <= 1.5 && PW.slice(1).every((n) => n >= 1) && byChapter.every((v, i) => i === 0 || v > byChapter[i - 1] + 1) && byChapter[0] <= 2 && byChapter[4] >= 9, { inDebut: plan.inDebut, perWood: PW, byChapter });
  const under = (m) => plan.powers.filter((q) => q.m < m);
  check('no power-up under her first balcony (77 m), under her second (436 m) only the super jump, two to four of them a climb; the feather and the magnet under her third (1067 m), the star under her fourth (1787 m), the cloak not before 1800 m',
    under(77).length === 0 && under(436).every((q) => q.power === 'spring') && under(436).length >= 2 * 8 && under(436).length <= 4 * 8 && ['feather', 'magnet'].every((k) => plan.powers.some((q) => q.power === k && q.m < 1067)) && !under(1067).some((q) => q.power === 'star' || q.power === 'cloak')
      && plan.powers.some((q) => q.power === 'star' && q.m < 1787) && !under(1800).some((q) => q.power === 'cloak') && plan.powers.some((q) => q.power === 'cloak'),
    { first: Object.fromEntries(['spring', 'feather', 'magnet', 'star', 'cloak'].map((k) => [k, Math.min(...plan.powers.filter((q) => q.power === k).map((q) => q.m))])), underHerSecond: under(436).length / 8 });
  check('balconies only among the birches (from 2610 m) and above the trees, none in a wood; no cloud below 3200 m, no branch above 3440 m; without the doors that have to be gone through the first door is due between 105 and 155 m',
    plan.balconies.low === 0 && plan.balconies.birch > 0 && plan.balconies.high > 0 && plan.clouds.n > 0 && plan.clouds.lowest >= 3200 && plan.branches.highest <= 3440 && plan.gates[0] >= 105 && plan.gates[1] <= 155,
    { balconies: plan.balconies, clouds: plan.clouds, branches: plan.branches, firstDoorDue: plan.gates });
  const webWoods = [...new Set(plan.webs.map((q) => q.wood))];
  check('great webs in the prince\'s way from the cobweb wood on (1170 m): only in a wood that names them and among the birches, two a climb in the cobweb wood at the least, each over a ribbon and about the picture\'s middle, and torn it throws him up as a bounce would',
    plan.webs.length > 0 && plan.webs.every((q) => q.m >= 1170 && q.ribbon && Math.abs(q.x) <= 40 && q.toss === 1400) && webWoods.every((k) => k === 'birch' || JOURNEY_WEBS.includes(k)) && plan.webs.filter((q) => q.wood === 'cobwebs').length >= 2 * 8,
    { n: plan.webs.length, woods: webWoods, inTheCobwebWood: plan.webs.filter((q) => q.wood === 'cobwebs').length / 8, lowest: Math.min(...plan.webs.map((q) => q.m)) });
  await page.close();
}

// --- the weather ---
{
  const page = await open('story=0&place=outside&rapunzel=0&doors=0');
  const r = await page.evaluate(async () => {
    const { frontAt } = await import('/src/weather.js');
    const { JOURNEY, SCENE } = await import('/src/journey.js');
    const A = await import('/src/altitude.js');
    const S = JOURNEY.stretch, N = 600;
    A.setScene(SCENE);
    // the weather: the front in the middle of a wood, on many seeds
    const weather = JOURNEY.woods.map((w, k) => {
      const n = { rain: 0, golden: 0, clear: 0, snow: 0, storm: 0 }, foot = { rain: 0, golden: 0, clear: 0, snow: 0, storm: 0 };
      for (let seed = 1; seed <= N; seed++) { n[frontAt(seed * 7919, k * S + 4500, false, true)]++; foot[frontAt(seed * 7919, k * S + 600, false, true)]++; }
      const W = w.weather || {};
      return { key: w.key, rain: +(n.rain / N).toFixed(2), golden: +(n.golden / N).toFixed(2), snow: +(n.snow / N).toFixed(2), storm: +(n.storm / N).toFixed(2), footRain: +(foot.rain / N).toFixed(2), footStorm: foot.storm,
        wantRain: W.storm ? 0 : W.rain || 0, wantGolden: W.golden || 0, wantSnow: W.snow || 0, wantStorm: W.storm || 0 };
    });
    const upper = { rain: 0, golden: 0, clear: 0, snow: 0 };
    for (let seed = 1; seed <= N; seed++) upper[frontAt(seed * 7919, (JOURNEY.woods.length + 1) * S + 4500, false, true)]++;
    const plainRain = (() => { let n = 0; for (let seed = 1; seed <= N; seed++) if (frontAt(seed * 7919, 4500 + S, false, false) === 'rain') n++; return +(n / N).toFixed(2); })();
    A.setScene(null);
    return { weather, upper, plainRain };
  });
  const near = (a, b) => Math.abs(a - b) <= 0.07;
  const wood = (key) => r.weather.find((w) => w.key === key);
  check('a wood has its own weather: its share of rain, of snow and of the golden hour (600 seeds each, within 0.07), clear all through the first chapter and no rain in the second, rain in the rainy wood and snow in the winter wood every time, rain in the old keep more often than not; above the woods the upper tower\'s, and without the journey the height\'s',
    r.weather.every((w) => near(w.rain, w.wantRain) && near(w.golden, w.wantGolden) && near(w.snow, w.wantSnow)) && r.weather.slice(0, 1).every((w) => w.rain === 0 && w.golden === 0 && w.snow === 0 && w.storm === 0) && r.weather.slice(1, 5).every((w) => w.rain === 0)
      && wood('rain').rain === 1 && wood('winter').snow === 1 && wood('keep').rain > 0.5 && r.upper.rain > 0 && r.upper.snow === 0 && near(r.plainRain, 0.22),
    { weather: r.weather.map((w) => `${w.key} ${w.rain}/${w.golden}/${w.snow}`).join(', '), upper: r.upper, plainRain: r.plainRain });
  check('the stormy wood, and no other, has a storm of its own: rain at its foot, the storm in its middle, every time',
    wood('storm').storm === 1 && wood('storm').footRain === 1 && wood('storm').footStorm === 0 && r.weather.every((w) => w.key === 'storm' || w.key === 'storm2' || (w.storm === 0 && w.footStorm === 0)), { storm: wood('storm') });
  await page.close();
}
{
  // --- the wall ---
  // As the round's own plan has it: what it is built of and what grows on it where he passes a wood.
  const page = await open('story=0&place=outside&rapunzel=0&doors=0');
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
      plan.planUpTo(Math.ceil(262000 * par / TILE_H));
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
  check('a wood\'s wall is built of what it names (80 seeds, 93 of 100 sections whose foot is in it at the least: timber in the high wood, slates in the witch\'s wood, worn stone and moss in the misty wood, the dark wood and the old keep, old stone alone in the first chapter; doors.mjs has what comes in when), and every wood has sections of its own',
    wall.ok && wall.sections.every((n) => n > 20) && (wall.skins.witch.slate || 0) > 0 && (wall.skins.high.timber || 0) > 0 && (wall.skins.keep.worn || 0) > 0 && !wall.skins.keep.timber && !wall.skins.keep.slate && !wall.skins.deep.slate && (wall.growths.mist.moss || 0) > 0 && Object.keys(wall.skins.edge).join() === 'stone' && Object.keys(wall.growths.edge).length === 0,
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
    return { atStart, below, first, again, all: said.filter((t) => /wood|forest|oaks|glade|wall|keep|leaves|clearing|giants/i.test(t)), heard, name: w.woodName };
  });
  check('the wood\'s name is not said at the round\'s start; climbing into the next wood says it once ("The acorn wood" at 90 m, "The lantern wood" at 180 m), and the world\'s hook hears it',
    r.atStart.name === 'the edge of the forest' && !r.atStart.said.some((t) => /edge of the forest/i.test(t)) && !r.below.includes('The acorn wood') && r.first.includes('The acorn wood') && r.again.filter((t) => t === 'The acorn wood').length === 1
      && r.all.join() === 'The acorn wood,The lantern wood' && r.heard.join() === 'the acorn wood,the lantern wood', r);
  await page.close();
}
{
  const page = await open('story=0&wood=dark');
  await start(page);
  const r = await page.evaluate(async () => {
    const { JOURNEY } = await import('/src/journey.js');
    const w = window.game.world, k = JOURNEY.woods.findIndex((q) => q.dark && !q.again), S = JOURNEY.stretch;
    return { at: Math.round(w.player.y / 100), k, span: w.woodSpan, depth: w.woodDepth, from: k * S, climbEnds: (k + 1) * S - JOURNEY.rest, name: w.woodName };
  });
  check('?wood=dark starts at the dark wood\'s foot (1444 m); its dark is the wood\'s climb, begun 7 m in and over 5 m before its rest, and half as deep as the dark wood of old (0.5 for 0.84)',
    r.at >= 1440 && r.at <= 1450 && r.span && r.span.from === r.from + 700 && r.span.to === r.climbEnds - 500 && r.depth === 0.5 && r.name === 'the dark wood', r);
  const off = await open('story=0&at=724&journey=0');
  await start(off);
  const o = await off.evaluate(() => ({ span: window.game.world.woodSpan, depth: window.game.world.woodDepth }));
  check('the tower by its height has no dark wood', o.span === null && o.depth === 0.84, o);
  await off.close(); await page.close();
}

// --- pictures: every wood a few metres above its foot ---
if (!process.env.NOSHOTS) {
  const keys = ['edge', 'acorns', 'lanterns', 'deep', 'leaves', 'rain', 'twilight', 'mist', 'giants', 'thicket', 'glade', 'witch', 'cobwebs', 'whispers', 'dark', 'winter', 'high', 'autumn', 'oaks', 'imps', 'watch', 'storm', 'keep'];
  for (const [i, key] of keys.entries()) {
    const page = await open(`story=0&wood=${key}`);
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
