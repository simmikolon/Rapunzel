// The first tower's lessons (web/src/lessons.js), in the browser, the world stepped by hand. The first tower's
// lower part is laid by hand: over the lawn a branch at the right and one at the left over it, a floor; a ribbon
// and a bow on the braid, a column of suns, a second floor; and a third one out of a bounce's reach. The game
// waits: with nothing done he bounces on the lawn for ever and loses nothing; the camera stays with a section's
// floor in the picture until he has left the section, and who drops out of the picture beside a floor is carried
// back up to it. What to do is said in a picture, by the prince (arrowheads) and at the screen's edge (a hand on
// that side, on the flame's button; a key for whoever plays with keys): right, then left, then nothing, then the
// boost. Passed once, the device keeps it and the pictures are not shown again, not after a fall in the same
// round and not on the next visit; ?tutorial=1 shows them again and ?tutorial=0 never. The layout stays. No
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
const open = async (context, query = '') => {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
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
      enemies: w.enemies.filter((e) => e.y < top).length, suns: w.pickups.filter((k) => k.kind === 'sun' && k.y < top + 200).length, sections: L.sections.map((s) => s.cap), top, next: Math.round(w.level.nextY > top ? Math.min(...w.platforms.filter((p) => p.layer === 1 && p.y > top + 1).map((p) => p.y)) - top : 0), reach: 1650 * 1650 / 4200 };
  });
  const [r1, l1] = lay.ps, braid = lay.ps.filter((p) => p.kind === 'ribbon' || p.kind === 'bow');
  check('over the lawn a branch at the right, over it one at the left, each of the normal length and sound', r1.kind === 'branchR' && l1.kind === 'branchL' && r1.y < l1.y && r1.len === 'normal' && l1.len === 'normal' && !lay.ps.some((p) => p.dry), [r1, l1]);
  check('the branch at the right is out of reach for one who does not steer', r1.left > 20 + 40, { left: r1.left });
  check('the branch at the left is out of a bounce\'s reach from the lawn and within one from the branch at the right', l1.y > lay.reach + 80 && l1.y - r1.y < lay.reach - 120, { fromLawn: l1.y, fromRight: l1.y - r1.y, bounce: Math.round(lay.reach) });
  check('three floors across the width, each of two long branches that meet', lay.floors.length === 3 && lay.whole, lay.floors);
  check('the first floor is out of a bounce\'s reach from the branch at the right and within one from the left', lay.floors[0] - r1.y > lay.reach + 80 && lay.floors[0] - l1.y < lay.reach - 120, { fromRight: lay.floors[0] - r1.y, fromLeft: lay.floors[0] - l1.y, bounce: Math.round(lay.reach) });
  check('a ribbon and over it a bow on the braid, between the first floor and the second', braid.length === 2 && braid[0].kind === 'ribbon' && braid[1].kind === 'bow' && braid[0].y > lay.floors[0] && braid[1].y < lay.floors[1], braid);
  check('the third floor is out of a bounce\'s reach over the second and within a bounce and a boost', lay.floors[2] - lay.floors[1] > lay.reach + 100 && lay.floors[2] - lay.floors[1] < lay.reach + 535 - 100, { gap: lay.floors[2] - lay.floors[1], bounce: Math.round(lay.reach) });
  check('nobody lives in the lessons, and suns show the way', lay.enemies === 0 && lay.suns >= 15, { enemies: lay.enemies, suns: lay.suns });
  check('a section for each floor below, the first the lawn\'s; the tower\'s rows go on a bounce over the last floor', lay.sections.length === 3 && lay.sections[0] === -100 && lay.sections[1] === lay.floors[0] - 110 && lay.sections[2] === lay.floors[1] - 110 && lay.next > 150 && lay.next < lay.reach, { sections: lay.sections, next: lay.next });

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
  await go(page, '() => __w.lessons.done', null, 5, '() => __pl.vy > 0 && __pl.vy < 200 && __pl.y > ' + (lay.floors[1] + 400));
  s = await state(page);
  check('the boost at the top of a bounce leads up to the third floor: the lessons are passed', s.done && s.cap === null && s.hint === null && s.y >= lay.floors[2] - 1, s);
  check('the device keeps it, and nothing more is said in this round', s.learned && !s.teach && (await kept(page)).learned === 1, { learned: s.learned, teach: s.teach, kept: (await kept(page)).learned });
  await go(page, '() => __pl.vy < 0 && __pl.y < ' + (lay.floors[2] + 500), null, 3);
  await shot(page, '6_passed');

  // a fall above them: back to the lawn, where the lessons stand again and say nothing
  await page.evaluate(() => { const w = window.__w, pl = window.__pl; pl.die('fell'); window.__go(() => !w.passage && pl.alive && w.started === false, null, 6); });
  await page.evaluate(() => { const w = window.__w; w.countdown(); window.__go(() => w.started, null, 6); window.__go(() => false, null, 1.5); });
  s = await state(page);
  check('after a fall he begins on the lawn with a life less, the lessons stand again and say nothing', s.lives === 2 && s.sec === 0 && s.done === false && s.hint === null && s.cap === -100, s);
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
    return { t, out: Math.round(out), ...window.__state() };
  });
  check('his rocket, held all the way, carries him over the third floor: the picture goes with him, and the lessons are passed where he lands', lord.done && lord.alive && lord.lives === 3 && lord.out <= 40, lord);
  await page.close();
  await desk.close();
}
await phone.close();
check('no errors on the page', errors.length === 0, errors);
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all ok');
process.exit(failed ? 1 : 0);
