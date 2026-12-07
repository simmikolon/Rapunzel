// The first tower's lessons (web/src/lessons.js), in the browser, the world stepped by hand. The first tower's
// lower part is laid by hand: over the lawn a branch at the right and one at the left over it, a floor; a ribbon
// and a bow on the braid, a column of suns, a second floor; a third one out of a bounce's reach; and a fourth
// over a crow that keeps over him, out of a bounce's reach: the boost up leads through it. The game
// waits: with nothing done he bounces on the lawn for ever and loses nothing; the camera stays with a section's
// floor in the picture until he has left the section, and who drops out of the picture beside a floor is carried
// back up to it. What to do is said in a picture, by the prince (arrowheads) and at the screen's edge (a hand on
// that side, on the flame's button; a key for whoever plays with keys): right, then left, then nothing, then the
// boost, then the boost with rings about the crow. Passed once, the device keeps it and the pictures are not shown again, not after a fall in the same
// round and not on the next visit; ?stages=1&tutorial=1 shows them again and ?tutorial=0 never. The layout stays. No
// other tower has them and the endless climb has none; a device that had climbed the first tower before needs
// none. Lord Springalot passes with his rocket. Pictures go to check-out/.
//   node tools/checks/lessons.mjs      (needs tools/serve.py; DSF=2 for pictures to show)
import { launch, begin, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${typeof info === 'string' ? info : JSON.stringify(info)}`); };
const KEY = 'bouncealot.web.v1';
const device = (touch = true) => browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: touch });
// (The lessons are the first tower's, and a plain start is the endless climb since 2026-12-07: a visit asks for
// the towers with ?stages=1, unless it is `plain` or for the endless tower, ?place=.)
const open = async (context, query = '', plain = false) => {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (!plain && !/(^|&)place=/.test(query)) query = `stages=1${query ? '&' + query : ''}`;
  await page.goto(`${GAME}/?fx=off&splash=0&story=0&origin=0${query ? '&' + query : ''}`);
  await page.waitForFunction(() => window.game && window.game.gfx && window.game.mode === 'title', null, { timeout: 40000 });
  await page.waitForTimeout(400);
  return page;
};
// A round begun, the game's own clock stopped. `__go(until, aim, max, boost)` steps the world until `until()` (or
// for `max` s), steering toward the x `aim()` gives (nothing given: hands off) and boosting when `boost()` says so;
// `__seen()` is what a frame draws of the lessons' pictures (a spy on the renderer's blit).
const start = async (page) => {
  await begin(page, 40000);
  await page.evaluate(() => {
    const g = window.game, w = g.world, pl = w.player, input = g.input;
    g.update = () => {};
    window.__w = w; window.__pl = pl;
    window.__go = (until, aim, max = 6, boost) => {
      let t = 0;
      for (; t < max && !until(); t += 1 / 120) {
        const tx = aim ? aim() : null;
        input.axis = tx == null || Math.abs(tx - pl.x) < 14 ? 0 : tx > pl.x ? 1 : -1;
        if (boost && boost()) input.boostQueued++;
        w.update(1 / 120);
      }
      input.axis = 0;
      return +t.toFixed(2);
    };
    window.__state = () => { const L = w.lessons; return { y: Math.round(pl.y), x: Math.round(pl.x), cam: Math.round(w.cam.y), cap: w.cam.cap, hint: w.hint, sec: L ? L.i : null, done: L ? L.done : null, lives: w.lives, hearts: pl.hearts, alive: pl.alive, teach: w.teach, learned: g.learned }; };
    const A = g.art.hud, names = new Map([[A.hand, 'hand'], [A.arrowhead, 'arrow'], [A.key, 'key'], [A.keyWide, 'space'], [A.phone, 'phone'], ...A.hintRing.map((s) => [s, 'ring'])]);
    window.__seen = () => {
      const seen = [], blit = g.gfx.blit;
      g.gfx.blit = function (s, x, y, o) { const n = names.get(s); if (n) seen.push({ n, x: Math.round(x), y: Math.round(y), flip: !!(o && o.flip), rot: +(((o && o.rot) || 0).toFixed(2)) }); return blit.call(this, s, x, y, o); };
      g.hud.hint.a = 1; g.hud.hint.kind = w.hint;      // (faded in)
      g.draw();
      g.gfx.blit = blit;
      return seen;
    };
  });
};
const go = (page, until, aim, max, boost) => page.evaluate(([u, a, m, b]) => window.__go(eval(u), a ? eval(a) : undefined, m || 6, b ? eval(b) : undefined), [until, aim, max, boost]);
const state = (page) => page.evaluate(() => window.__state());
const seen = (page) => page.evaluate(() => window.__seen());
const shot = async (page, name) => { await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/lessons_${name}.png` }); };
const kept = (page) => page.evaluate((KEY) => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) { return null; } }, KEY);
const sides = (list, n) => list.filter((s) => s.n === n);

// --- a first start on a device: the layout, and the lessons one after the other
const phone = await device(true);
{
  const page = await open(phone);
  const title = await page.evaluate(() => ({ teach: window.game.world.teach, learned: window.game.learned, lessons: !!window.game.world.lessons, tower: window.game.pick }));
  check('a device that has not passed them: the first tower has its lessons and they will be said', title.teach && !title.learned && title.lessons && title.tower === 1, title);
  await start(page);
  const lay = await page.evaluate(() => {
    const w = window.__w, L = w.lessons, top = L.top;
    const ps = w.platforms.filter((p) => p.kind !== 'ground' && p.y <= top + 1).map((p) => ({ kind: p.kind, y: Math.round(p.baseY), len: p.len, dry: p.dry, left: Math.round(p.left), right: Math.round(p.right) })).sort((a, b) => a.y - b.y);
    const floors = {}; for (const p of ps) if (p.len === 'long') (floors[p.y] = floors[p.y] || []).push(p);
    const whole = (f) => { const [a, b] = f.slice().sort((p, q) => p.left - q.left); return f.length === 2 && a.left <= -280 && b.right >= 280 && a.right >= b.left - 1; };
    return { ps, floors: Object.keys(floors).map(Number), whole: Object.values(floors).every(whole),
      enemies: w.enemies.filter((e) => e.y < top).map((e) => ({ kind: e.kind, x: Math.round(e.x), y: Math.round(e.baseY), hover: !!e.hover, h: e.h })), suns: w.pickups.filter((k) => k.kind === 'sun' && k.y < top + 200).length, sections: L.sections.map((s) => s.cap), top, next: Math.round(w.level.nextY > top ? Math.min(...w.platforms.filter((p) => p.layer === 1 && p.y > top + 1).map((p) => p.y)) - top : 0), reach: 1650 * 1650 / 4200 };
  });
  const [r1, l1] = lay.ps, braid = lay.ps.filter((p) => p.kind === 'ribbon' || p.kind === 'bow');
  check('over the lawn a branch at the right, over it one at the left, each of the normal length and sound', r1.kind === 'branchR' && l1.kind === 'branchL' && r1.y < l1.y && r1.len === 'normal' && l1.len === 'normal' && !lay.ps.some((p) => p.dry), [r1, l1]);
  check('the branch at the right is out of reach for one who does not steer', r1.left > 20 + 40, { left: r1.left });
  check('the branch at the left is out of a bounce\'s reach from the lawn and within one from the branch at the right', l1.y > lay.reach + 80 && l1.y - r1.y < lay.reach - 120, { fromLawn: l1.y, fromRight: l1.y - r1.y, bounce: Math.round(lay.reach) });
  check('four floors across the width, each of two long branches that meet', lay.floors.length === 4 && lay.whole, lay.floors);
  check('the first floor is out of a bounce\'s reach from the branch at the right and within one from the left', lay.floors[0] - r1.y > lay.reach + 80 && lay.floors[0] - l1.y < lay.reach - 120, { fromRight: lay.floors[0] - r1.y, fromLeft: lay.floors[0] - l1.y, bounce: Math.round(lay.reach) });
  check('a ribbon and over it a bow on the braid, between the first floor and the second', braid.length === 2 && braid[0].kind === 'ribbon' && braid[1].kind === 'bow' && braid[0].y > lay.floors[0] && braid[1].y < lay.floors[1], braid);
  check('the third floor is out of a bounce\'s reach over the second and within a bounce and a boost', lay.floors[2] - lay.floors[1] > lay.reach + 100 && lay.floors[2] - lay.floors[1] < lay.reach + 535 - 100, { gap: lay.floors[2] - lay.floors[1], bounce: Math.round(lay.reach) });
  const crow0 = lay.enemies[0];
  check('one lives in the lessons, the crow of the last one; suns show the way', lay.enemies.length === 1 && crow0.kind === 'crow' && crow0.hover && lay.suns >= 15, { enemies: lay.enemies, suns: lay.suns });
  // (his body's top comes 216 px over his feet; the crow bobs 16 px)
  check('the crow is over the third floor out of the reach of a bounce, and the fourth floor over the crow, within a bounce and a boost', crow0.y - crow0.h / 2 - 16 > lay.floors[2] + lay.reach + 216 + 20 && crow0.y + crow0.h / 2 + 16 < lay.floors[3] && lay.floors[3] - lay.floors[2] < lay.reach + 535 - 100, { crow: crow0.y - lay.floors[2], floor: lay.floors[3] - lay.floors[2], head: Math.round(lay.reach + 216) });
  check('a section for each floor below, the first the lawn\'s; the tower\'s rows go on a bounce over the last floor', lay.sections.length === 4 && lay.sections[0] === -100 && lay.sections[1] === lay.floors[0] - 110 && lay.sections[2] === lay.floors[1] - 110 && lay.sections[3] === lay.floors[2] - 110 && lay.next > 150 && lay.next < lay.reach, { sections: lay.sections, next: lay.next });

  // hands off: the game waits
  await go(page, '() => false', null, 8);
  const idle = await state(page);
  check('hands off for eight seconds: he bounces on the lawn, the camera has not moved, nothing is lost', idle.alive && idle.lives === 3 && idle.hearts === 3 && idle.cam === -100 && idle.sec === 0 && idle.y < 700, idle);
  check('and it says: to the right', idle.hint === 'right', idle.hint);
  await go(page, '() => __pl.vy < 0 && __pl.y < 420 && __pl.y > 250', null, 3);
  let pic = await seen(page);
  const W = 768;
  check('in a picture: three arrowheads by the prince that point right, and a hand at the right edge with its rings', sides(pic, 'arrow').length === 3 && sides(pic, 'arrow').every((a) => !a.flip && a.x > W / 2) && sides(pic, 'hand').length === 1 && sides(pic, 'hand')[0].x > W - 110 && !sides(pic, 'hand')[0].flip, pic);
  await shot(page, '1_right');

  await go(page, '() => __w.hint !== "right" && __pl.vy > 600', '() => 195', 8);
  let s = await state(page);
  check('landed on the branch at the right: it says to the left', s.hint === 'left' && s.sec === 0, s);
  pic = await seen(page);
  check('in a picture: the arrowheads point left, the hand is the left one at the left edge', sides(pic, 'arrow').length === 3 && sides(pic, 'arrow').every((a) => a.flip) && sides(pic, 'hand').length === 1 && sides(pic, 'hand')[0].x < 110 && sides(pic, 'hand')[0].flip, pic);
  await shot(page, '2_left');
  await go(page, '() => false', null, 6);
  s = await state(page);
  check('hands off for six seconds on that branch: he stays on it, and it waits', s.y >= r1.y && s.y < lay.floors[0] && s.sec === 0 && s.hint === 'left' && s.cam === -100 && s.lives === 3, s);

  // (too early to the left, coming down on the branch at the right, and he is on the lawn again)
  await go(page, '() => __pl.vy < -200 && __pl.y > 560', null, 3);
  await go(page, '() => __w.lessons.last === 0 && __pl.vy > 0', '() => -195', 4);
  s = await state(page);
  check('steered left too early he is on the lawn again, under the branch at the left and out of its reach: it says to the right again', s.hint === 'right' && s.x < -100 && s.sec === 0 && s.lives === 3, s);
  await go(page, '() => __w.hint === null && __pl.vy > 200', '() => (__w.lessons.last > 250 && __pl.y > 330 ? -195 : 195)', 12);
  s = await state(page);
  check('from the branch at the right to the one at the left: nothing more is said', s.hint === null && s.sec === 0 && s.y >= l1.y && s.y < lay.floors[0], s);
  check('and no picture is drawn', (await seen(page)).length === 0);
  await go(page, '() => __w.lessons.i === 1 && __pl.vy < 0', '() => -100', 8);
  await go(page, '() => false', '() => -100', 3);
  s = await state(page);
  check('on the first floor: the next section, and the camera stays with the floor in the picture', s.sec === 1 && s.cap === lay.floors[0] - 110 && s.cam === lay.floors[0] - 110 && s.hint === null, s);
  await shot(page, '3_floor');

  // beside the floor, at a trunk, there is a way down: nobody is lost there
  await page.evaluate(() => { const pl = window.__pl; pl.x = 350; pl.y = 760; pl.prevY = pl.y; pl.vy = -300; pl.vx = 0; pl.landedOn = null; pl.setState('falling'); });
  await go(page, '() => !!__pl.carried', '() => 350', 3);
  const fell = await page.evaluate(() => ({ carried: !!window.__pl.carried, to: window.__pl.carried && Math.round(window.__pl.carried.platform.y), ...window.__state() }));
  check('dropped out of the picture beside the floor: a bubble carries him back up to it, and no life is lost', fell.carried && fell.to === lay.floors[0] && fell.alive && fell.lives === 3, fell);
  await shot(page, '4_rescue');
  await go(page, '() => !__pl.carried && __pl.state === "bouncing"', null, 6);
  s = await state(page);
  check('and he bounces on the floor again', s.y === lay.floors[0] && s.alive && s.sec === 1, s);

  // the ribbon, the bow
  await go(page, '() => __w.lessons.i === 2', '() => 0', 12);
  s = await state(page);
  check('the bow on the braid is the way out of the section', s.sec === 2 && s.cap === lay.floors[1] - 110, s);
  const flight = await page.evaluate(() => { const w = window.__w, pl = window.__pl, suns0 = w.suns; window.__go(() => pl.state === 'bouncing' && pl.landedOn && pl.landedOn.len === 'long', null, 6); return { suns: w.suns - suns0, on: Math.round(pl.y) }; });
  check('it throws him up through a column of suns, and he comes down on the second floor', flight.on === lay.floors[1] && flight.suns >= 4, flight);
  await go(page, '() => false', null, 6);
  s = await state(page);
  check('hands off for six seconds there: he bounces on that floor, the camera with it, and it says: the boost', s.y <= lay.floors[1] + 660 && s.cam === lay.floors[1] - 110 && s.hint === 'boost' && s.lives === 3 && s.sec === 2, s);
  await go(page, '() => __pl.vy > 0 && __pl.vy < 300', null, 3);
  pic = await seen(page);
  const zone = await page.evaluate(() => { const g = window.game; g.hud.layout('playing'); const z = g.input.buttonZones.find((q) => q.id === 'boost'); return z ? { x: z.x, y: z.y, w: z.w, h: z.h } : null; });
  const hand = sides(pic, 'hand')[0];
  check('in a picture: the arrowheads point up over the prince, and a hand taps the flame\'s button', sides(pic, 'arrow').length === 3 && sides(pic, 'arrow').every((a) => a.rot < -1.5) && !!zone && !!hand && hand.x > zone.x && hand.x < zone.x + zone.w && hand.y > zone.y && hand.y < zone.y + zone.h, { pic, zone });
  await shot(page, '5_boost');

  // the boost
  // (one tap: `once` lets a condition through a single time)
  const once = (cond) => `(() => { let d = 0; return () => !d && (${cond}) && (d = 1) === 1; })()`;
  await go(page, '() => __w.lessons.i === 3', null, 5, once('__pl.vy > 0 && __pl.vy < 200 && __pl.y > ' + (lay.floors[1] + 400)));
  s = await state(page);
  check('the boost at the top of a bounce leads up to the third floor: the next section', s.sec === 3 && !s.done && s.y >= lay.floors[2] - 1 && s.lives === 3 && s.hearts === 3, s);

  // the boost through the crow
  const crow = () => page.evaluate(() => { const w = window.__w, c = w.lessons.crow, pl = window.__pl; return { x: Math.round(c.x), y: Math.round(c.y), dx: Math.round(c.x - pl.x), dead: c.dead, alive: c.alive, sx: Math.round(w.cam.sx(c.x)), sy: Math.round(w.cam.sy(c.y)) }; });
  await go(page, '() => false', null, 6);
  s = await state(page);
  let c = await crow();
  check('hands off for six seconds on the third floor: he bounces there, the camera with it, the crow keeps over him and out of his reach, nothing is lost', s.sec === 3 && s.cam === lay.floors[2] - 110 && s.hearts === 3 && s.lives === 3 && Math.abs(c.dx) < 30 && !c.dead, { ...s, crow: c });
  await go(page, '() => false', '() => 190', 2.5);
  c = await crow();
  check('he goes to the side: so does the crow', Math.abs(c.dx) < 40 && c.x > 120, c);
  s = await state(page);
  check('and it says: the boost through it', s.hint === 'punch', s.hint);
  // (nothing is lost in the lessons: put to the crow without the boost, he loses no heart)
  const bite = await page.evaluate(() => {
    const w = window.__w, pl = window.__pl, cr = w.lessons.crow, was = { x: pl.x, y: pl.y, vy: pl.vy, state: pl.state };
    pl.x = cr.x; pl.y = cr.y - 120; pl.prevY = pl.y; pl.vy = 200; pl.landedOn = null; pl.setState('jumping');
    for (let i = 0; i < 12; i++) w.update(1 / 120);
    const out = { hearts: pl.hearts, state: pl.state, dead: cr.dead, shielded: pl.shielded };
    window.__go(() => pl.state === 'bouncing', null, 4);
    return out;
  });
  check('put to the crow without the boost he loses no heart, and the crow is as it was', bite.hearts === 3 && bite.state !== 'hurt' && !bite.dead && !bite.shielded, bite);
  await go(page, '() => __pl.vy > 0 && __pl.vy < 300', null, 3);
  pic = await seen(page);
  c = await crow();
  const hand2 = sides(pic, 'hand')[0];
  check('in a picture: the arrowheads point up over the prince, a hand taps the flame\'s button, and a ring is about the crow', sides(pic, 'arrow').length === 3 && sides(pic, 'arrow').every((a) => a.rot < -1.5) && !!hand2 && hand2.x > zone.x && hand2.x < zone.x + zone.w && sides(pic, 'ring').some((r) => Math.abs(r.x - c.sx) < 30 && Math.abs(r.y - c.sy) < 30), { pic, crow: c });
  await shot(page, '6_crow');
  const punch = await page.evaluate(() => {
    const w = window.__w, pl = window.__pl, c = w.lessons.crow, suns = w.suns;
    let tapped = false;
    window.__go(() => c.dead, null, 3, () => !tapped && pl.vy > 0 && pl.vy < 200 && pl.y > w.lessons.marks.punch + 400 && (tapped = true));
    const shield = pl.shielded;
    const toasts = w.toasts.map((t) => t.text);
    window.__go(() => w.lessons.done, null, 4);
    return { dead: c.dead, shield, suns: w.suns - suns, toasts, ...window.__state() };
  });
  check('the boost at the top of a bounce leads through the crow: it is knocked out under the boost\'s shield, three suns are his, and it is said in words', punch.dead && punch.shield && punch.suns >= 3 && punch.toasts.includes('Boost through enemies!') && punch.hearts === 3, punch);
  check('and up to the fourth floor: the lessons are passed', punch.done && punch.cap === null && punch.hint === null && punch.y >= lay.floors[3] - 1 && punch.lives === 3, punch);
  s = await state(page);
  check('the device keeps it, and nothing more is said in this round', s.learned && !s.teach && (await kept(page)).learned === 1, { learned: s.learned, teach: s.teach, kept: (await kept(page)).learned });
  await go(page, '() => __pl.vy < 0 && __pl.y < ' + (lay.floors[3] + 500), null, 3);
  await shot(page, '7_passed');

  // a fall above them: the good fairy brings him back where he is (fairy.js), and the lessons stay passed; what
  // her bubble waits for is said to him too, taught or not
  await page.evaluate(() => { const w = window.__w, pl = window.__pl; pl.die('fell'); window.__go(() => w.fairyWaits, null, 8); });
  s = await state(page);
  const held = await page.evaluate(() => ({ held: window.__w.held, seen: window.__seen().map((q) => q.n) }));
  check('after a fall above them the good fairy has him, a life less, the lessons still passed; her bubble waits for a boost, and the picture says so',
    held.held && s.lives === 2 && s.done === true && s.hint === 'go' && held.seen.includes('arrow') && (held.seen.includes('space') || held.seen.includes('hand')), { s, held });
  await page.evaluate(() => { const w = window.__w; window.game.input.boostQueued = 1; window.__go(() => !w.held, null, 1); window.__go(() => false, null, 0.5); });
  s = await state(page);
  check('a boost, and he climbs on from there', s.alive && s.lives === 2 && s.done === true && s.hint === null && s.cap == null, s);
  // without her (FAIRY.towers off): back to the lawn, where the lessons stand again and say nothing
  await page.evaluate(async () => { const { FAIRY } = await import('/src/fairy.js'); FAIRY.towers = false; const w = window.__w, pl = window.__pl; pl.die('fell'); window.__go(() => !w.passage && pl.alive && w.started === false, null, 6); FAIRY.towers = true; });
  await page.evaluate(() => { const w = window.__w; w.countdown(); window.__go(() => w.started, null, 6); window.__go(() => false, null, 1.5); });
  s = await state(page);
  check('without her, after a fall he begins on the lawn with a life less, the lessons stand again and say nothing', s.lives === 1 && s.sec === 0 && s.done === false && s.hint === null && s.cap === -100, s);
  await page.close();
}
// --- the next visit on that device: silent, the layout as it was
{
  const page = await open(phone);
  await start(page);
  await go(page, '() => false', null, 2);
  const s = await state(page);
  check('the next visit: the first tower has its lessons\' layout and they say nothing', s.sec === 0 && s.hint === null && !s.teach && s.learned, s);
  check('and draws no picture', (await seen(page)).length === 0);
  await page.close();
}
{
  const page = await open(phone, 'tutorial=1');
  await start(page);
  await go(page, '() => false', null, 1);
  const s = await state(page);
  check('?tutorial=1 has them say it again on such a device', s.hint === 'right' && s.teach, s);
  await page.close();
}
// --- who sees none
{
  const fresh = await device(true);
  let page = await open(fresh, 'tutorial=0');
  await start(page);
  await go(page, '() => false', null, 1);
  let s = await state(page);
  check('?tutorial=0 on a device that has not passed them: nothing is said', s.hint === null && !s.teach && s.sec === 0, s);
  await page.close();
  page = await open(fresh, 'tower=2');
  await start(page);
  s = await page.evaluate(() => ({ lessons: !!window.__w.lessons, hint: window.__w.hint, cap: window.__w.cam.cap, tower: window.__w.stageInfo.tower }));
  check('the second tower has no lessons', !s.lessons && s.hint === null && s.cap === null && s.tower === 2, s);
  await page.close();
  page = await open(fresh, 'place=outside');
  await start(page);
  s = await page.evaluate(() => ({ lessons: !!window.__w.lessons, hint: window.__w.hint, cap: window.__w.cam.cap }));
  check('the endless climb has none', !s.lessons && s.hint === null && s.cap === null, s);
  await page.close();
  // (a plain start: the endless climb is what the screen's switch stands on, so who begins there is not taught)
  page = await open(fresh, '', true);
  const plain = await page.evaluate(() => ({ staged: window.game.staged, teach: window.game.world.teach, learned: window.game.learned }));
  await start(page);
  await go(page, '() => false', null, 1);
  s = await page.evaluate(() => ({ lessons: !!window.__w.lessons, hint: window.__w.hint, cap: window.__w.cam.cap, route: !!window.__w.route }));
  check('a plain start is the endless climb, and it has none either: the lessons are the first tower\'s', !plain.staged && !plain.learned && !s.route && !s.lessons && s.hint === null && s.cap === null && (await seen(page)).length === 0, { plain, s });
  await page.close();
  await fresh.close();
  const old = await device(true);
  await old.addInitScript((KEY) => { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify({ best: 0, tw: { n: 2, b: [60], s: [1], t: [40], u: [9] }, story: 1, origin: 1 })); }, KEY);
  page = await open(old);
  s = await page.evaluate(() => ({ learned: window.game.learned, teach: window.game.world.teach, pick: window.game.pick }));
  check('a device that had climbed the first tower before there were lessons needs none', s.learned && !s.teach, s);
  await page.close();
  await old.close();
}
// --- with keys: a key for the hand; and Lord Springalot with his rocket
{
  const desk = await device(false);
  let page = await open(desk);
  await start(page);
  await go(page, '() => __pl.vy < 0 && __pl.y < 420 && __pl.y > 250', null, 3);
  let pic = await seen(page);
  check('with keys: the arrowheads by the prince, and an arrow key at the right edge where the hand would be', sides(pic, 'arrow').length === 3 && sides(pic, 'key').length === 1 && sides(pic, 'key')[0].x > 768 - 110 && sides(pic, 'hand').length === 0, pic);
  await shot(page, '7_keys');
  await page.close();
  page = await open(desk, 'who=lord');
  await start(page);
  await go(page, '() => __w.lessons.high >= __w.lessons.marks.left', '() => (__w.lessons.last > 250 && __pl.y > 330 ? -195 : 195)', 14);
  await go(page, '() => __w.lessons.i === 2', '() => 0', 14);
  await go(page, '() => __w.hint === "boost" && __pl.vy > 0 && __pl.vy < 300', null, 8);
  pic = await seen(page);
  check('Lord Springalot on the second floor: the space bar', sides(pic, 'space').length === 1 && sides(pic, 'arrow').length === 3, pic);
  const lord = await page.evaluate(() => {
    const g = window.game, w = window.__w, pl = window.__pl;
    let out = -1e9;      // (how far his head was over the picture's top edge at the worst)
    const t = window.__go(() => w.lessons.done, null, 8, () => { g.input.boostHeld = pl.y > w.lessons.marks.boost + 200; out = Math.max(out, pl.headY - w.cam.top); return false; });
    g.input.boostHeld = false;
    return { t, out: Math.round(out), crow: w.lessons.crow.dead, ...window.__state() };
  });
  check('his rocket, held all the way, carries him over the floors and through the crow: the picture goes with him, the crow is knocked out, and the lessons are passed where he lands', lord.done && lord.alive && lord.lives === 3 && lord.hearts === 3 && lord.crow && lord.out <= 40, lord);
  await page.close();
  await desk.close();
}
await phone.close();
check('no errors on the page', errors.length === 0, errors);
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all ok');
process.exit(failed ? 1 : 0);
