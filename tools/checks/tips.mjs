// A first climb's hints (web/src/tips.js), in the browser, the world stepped by hand. They are said in the
// endless tower as it comes: nothing is laid by hand, the picture climbs as it always does. A hint is a card
// that pops up (a word, and how this player does it) with the lessons' pictures. STEER from GO on, to the side
// the nearest thing is at, the round going on; done when he has steered and landed off the lawn. BOOST at the
// top of a bounce: time stands still until he boosts, and his press is the boost. BOOST THROUGH ENEMIES with a
// creature on the boost's way: time stands still, rings about it, his press takes him through it. BOUNCE ON
// ENEMIES as he comes down on one: time stands still for a moment, a tap lets go and is no boost, and he lands
// on it. FALLING? BOOST! as he falls with nothing under him in the picture: time stands still while he is well in
// it, and his press is the boost that saves him. What he does by himself is not asked for; what is asked for three times in vain is let be. What is
// passed is kept on the device, and with the last of them nothing is said any more. Who is told: a device that
// has not passed them, on a plain start (nothing after the `?`); ?tutorial=1 all of them on a visit, kept
// nowhere. Not in a visit with a helper, not in the first tower (which has its lessons), not in the simulator.
// Pictures go to check-out/.
//   node tools/checks/tips.mjs      (needs tools/serve.py; DSF=2 for pictures to show)
import { launch, begin, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${typeof info === 'string' ? info : JSON.stringify(info)}`); };
const KEY = 'bouncealot.web.v1';
const device = (touch = true) => browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: touch });
// A visit: `query` after the `?` (none: a plain start), `save` what the device has kept before it (the stories
// told and the controls asked, so that the title comes at once).
const TOLD = { origin: 1, story: 1, storyAt: Date.now(), ctl: 1 };      // (and how he wants to steer has been asked: controls.js)
const open = async (context, query = '', save = TOLD) => {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (save) {
    await page.goto(`${GAME}/?splash=0&story=0&origin=0&tutorial=0`);
    await page.evaluate(([k, s]) => { const had = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...had, ...s })); }, [KEY, save]);
  }
  await page.goto(`${GAME}/${query ? '?' + query : ''}`);
  await page.waitForFunction(() => window.game && window.game.gfx && window.game.mode === 'title', null, { timeout: 60000 });
  await page.waitForTimeout(450);
  return page;
};
// A round begun, the game's own clock stopped. `__go(until, aim, max, boost)` steps the world until `until()` (or
// for `max` s), steering by `aim()` (-1, 0, 1) and boosting when `boost()` says so (with `__alone` set, nobody
// lives in the tower but the check's own crow); `__seen()` is what a frame draws of a hint: the pictures (a spy
// on the renderer's blit) and the words (on its text).
const start = async (page) => {
  await begin(page, 40000);
  await page.evaluate(async () => {
    const g = window.game, w = g.world, pl = w.player, input = g.input;
    const { Crow } = await import('/src/enemies.js'), { Platform } = await import('/src/platforms.js');
    g.update = () => {};
    window.__w = w; window.__pl = pl;
    window.__go = (until, aim, max = 6, boost) => {
      let t = 0;
      for (; t < max && !(until && until()); t += 1 / 120) {
        input.axis = aim ? aim() : 0; if (boost && boost()) input.boostQueued++;
        if (window.__alone) for (const e of w.enemies) if (e !== window.__c) e.alive = false;      // (nobody but the check's own crow: what comes of itself would ask first)
        w.update(1 / 120);
      }
      input.axis = 0;
      return +t.toFixed(2);
    };
    window.__state = () => {
      const n = w.tips.now, e = w.hintAt;
      return { y: Math.round(pl.y), x: Math.round(pl.x), vy: Math.round(pl.vy), cam: Math.round(w.cam.y), cap: w.cam.cap, time: +w.time.toFixed(3), since: +w.tips.t.toFixed(2), held: w.held, on: w.tips.on, tip: n ? n.kind : null, state: n ? n.state : null, dir: n ? n.dir : 0,
        hint: w.hint, at: e ? e.kind : null, done: Object.keys(w.tips.done || {}).join(','), boost: pl.boost, pose: pl.state, hearts: pl.hearts, suns: w.suns, dim: +w.tips.dim.toFixed(2), toasts: w.toasts.map((t) => t.text) };
    };
    const A = g.art.hud, names = new Map([[A.hand, 'hand'], [A.arrowhead, 'arrow'], [A.key, 'key'], [A.keyWide, 'space'], [A.phone, 'phone'], ...A.hintRing.map((s) => [s, 'ring'])]);
    window.__seen = () => {
      const seen = [], words = [], blit = g.gfx.blit, text = g.gfx.text;
      g.gfx.blit = function (s, x, y, o) { const n = names.get(s); if (n) seen.push({ n, x: Math.round(x), y: Math.round(y), flip: !!(o && o.flip), rot: +(((o && o.rot) || 0).toFixed(2)) }); return blit.call(this, s, x, y, o); };
      g.gfx.text = function (str, ...rest) { words.push(String(str)); return text.call(this, str, ...rest); };
      g.dt = 1 / 30;
      for (let i = 0; i < 24; i++) { seen.length = 0; words.length = 0; g.draw(); }      // (faded in, popped up)
      g.gfx.blit = blit; g.gfx.text = text;
      const of = (n) => seen.filter((s) => s.n === n);
      return { hand: of('hand'), arrow: of('arrow'), key: of('key'), space: of('space'), phone: of('phone'), ring: of('ring').length, words };
    };
    // the nearest thing a bounce reaches from where he last landed and that he is not under: what STEER points at
    window.__aim = () => {
      const base = w.tips.base; let best = null, gap = Infinity;
      for (const p of w.platforms) { if (!p.landable || p.kind === 'ground' || p.y < base + 50 || p.y > base + 580) continue; const d = Math.max(p.left - pl.x, pl.x - p.right); if (d > 12 && d < gap) { gap = d; best = p; } }
      return best ? Math.sign(best.x - pl.x) : 0;
    };
    // a crow put where the lesson is, and he with it: a branch of the check's own low in the picture, nothing
    // else of the tower over it; he on his way up from it and the crow over him (`over`), or he at the top of a
    // bounce on it and the crow under him. (The card that was up is cut short: the check does not wait for it
    // hands off.)
    window.__crow = (over) => {
      window.__alone = true; window.__c = null;
      w.tips.now = null; w.tips.rest = 0;
      const P = new Platform('branchL', Math.round(w.cam.y + 360), { len: 'long' });
      for (const p of w.platforms) if (p.kind !== 'ground' && p.y > P.y - 60 && p.y < P.y + 1700 && p.left < P.x + 110 && p.right > P.x - 110) p.alive = false;
      w.platforms.push(P);
      pl.x = P.x; pl.vx = 0; pl.y = P.y + (over ? 60 : 600); pl.prevY = pl.y; pl.vy = over ? 1000 : 30; pl.state = 'jumping'; pl.landedOn = null;
      const c = new Crow(P.x + (over ? 20 : -10), over ? pl.y + pl.h + 300 : pl.y - 380, 1, 0, 0);
      w.enemies.push(c); window.__c = c;
      return c;
    };
  });
};
const state = (page) => page.evaluate(() => window.__state());
const seen = (page) => page.evaluate(() => window.__seen());
const kept = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
const shot = (page, name) => page.screenshot({ path: `${OUT}/tips-${name}.png` });

// --- Who is told ---------------------------------------------------------------------------------------------
{
  const ctx = await device();
  const page = await open(ctx);
  const first = await page.evaluate(() => ({ tipping: window.game.tipping, plain: window.game.dev.plain, mode: window.game.round.mode, learned: window.game.learned }));
  check('a device that has not passed them is told on a plain start, in the endless climb', first.tipping && first.plain && first.mode === 'endless' && !first.learned, first);
  await start(page);
  const s0 = await state(page);
  check('the round has its hints', s0.on && s0.done === '', s0);
  await page.close();
  const helper = await open(ctx, 'story=0&splash=0', null);
  const h = await helper.evaluate(() => ({ tipping: window.game.tipping, plain: window.game.dev.plain }));
  await start(helper);
  const hs = await state(helper);
  await helper.evaluate(() => window.__go(null, null, 3));
  const hs2 = await state(helper);
  check('not on a visit with a helper: its round has none, and nothing stops it', !h.tipping && !h.plain && !hs.on && !hs2.tip && !hs2.held && hs2.time > hs.time + 2.9, { h, on: hs.on, tip: hs2.tip });
  await helper.close();
  await ctx.close();
  const knows = await device();
  const page2 = await open(knows, '', { ...TOLD, learned: 1 });
  const k = await page2.evaluate(() => ({ tipping: window.game.tipping, learned: window.game.learned }));
  await start(page2);
  const ks = await state(page2);
  check('not on a device that has learned', !k.tipping && k.learned && !ks.on, { k, on: ks.on });
  await page2.close();
  const asked = await open(knows, 'tutorial=1&splash=0&story=0', null);
  const a = await asked.evaluate(() => ({ tipping: window.game.tipping, mode: window.game.round.mode, direct: window.game.direct }));
  await start(asked);
  const as = await state(asked);
  check('?tutorial=1 tells them all on a visit, in the endless tower, whatever the device has passed', a.tipping && a.mode === 'endless' && as.on && as.done === '', { a, on: as.on, done: as.done });
  await asked.close();
  const tower = await open(knows, 'stages=1&tutorial=1&splash=0&story=0', null);
  await start(tower);
  await tower.evaluate(() => window.__go(null, null, 1.2));
  const ts = await tower.evaluate(() => ({ lessons: !!window.__w.lessons, hinting: window.__w.hinting, tip: window.__w.tip, hint: window.__w.hint }));
  const tw = await seen(tower);
  check('the first tower has its lessons and no card', ts.lessons && !ts.hinting && !ts.tip && ts.hint === 'right' && !tw.words.includes('STEER'), ts);
  await tower.close();
  await knows.close();
}

// --- The four hints, one after the other, on a plain start ------------------------------------------------------
{
  const ctx = await device();
  const page = await open(ctx);
  await start(page);
  // STEER
  await page.evaluate(() => window.__go(() => !!window.__w.tips.now, null, 3));
  const s1 = await state(page), aim = await page.evaluate(() => window.__aim());
  check('STEER comes up after GO, and time goes on', s1.tip === 'steer' && s1.state === 'ask' && !s1.held && s1.since >= 0.5 && s1.since < 0.6, s1);
  check('it points to the side the nearest thing in reach is at', aim !== 0 && s1.dir === aim && s1.hint === (aim < 0 ? 'left' : 'right'), { aim, dir: s1.dir, hint: s1.hint });
  const v1 = await seen(page);
  check('its card says the word and how a touch does it; a hand at that edge, arrowheads by him', v1.words.includes('STEER') && v1.words.includes('hold a side of the screen') && v1.hand.length === 1 && (v1.hand[0].x < 384) === (aim < 0) && v1.arrow.length === 3, { words: v1.words.filter((w) => /STEER|hold|slide|lean/.test(w)), hand: v1.hand, arrows: v1.arrow.length });
  await shot(page, 'steer');
  const y0 = s1.cam;
  await page.evaluate(() => window.__go(() => window.__w.tips.done.steer, () => (window.__w.tips.now && window.__w.tips.now.state === 'ask' ? window.__w.tips.now.dir : 0), 14));
  const s2 = await state(page);
  check('steered and landed off the lawn: done, and the card says so', s2.done === 'steer' && s2.tip === 'steer' && s2.state === 'cheer' && s2.hint === null, s2);
  const v2 = await seen(page);
  check('"That\'s it!", and the pictures are gone', v2.words.includes('STEER') && v2.words.includes("That's it!") && !v2.hand.length && !v2.arrow.length, { words: v2.words.filter((w) => /STEER|That/.test(w)), hand: v2.hand.length });
  await shot(page, 'steer-done');
  const k2 = await kept(page);
  check('kept on the device', k2.tips === 'steer' && !k2.learned, { tips: k2.tips, learned: k2.learned });
  // BOOST
  await page.evaluate(() => window.__go(() => window.__w.held, null, 14));
  const s3 = await state(page);
  check('BOOST comes at the top of a bounce, and time stands still', s3.tip === 'boost' && s3.state === 'ask' && s3.held && s3.vy <= 80 && s3.vy >= -260 && s3.boost >= 1, s3);
  check('the picture has climbed with him meanwhile and nothing keeps it', s3.cam > y0 && s3.cap == null, { from: y0, to: s3.cam, cap: s3.cap });
  await page.evaluate(() => { window.game.input.boostQueued++; window.__go(null, null, 0.2); });
  const s3b = await state(page);
  check('a press in the first moment is not it', s3b.held && s3b.boost === s3.boost, { held: s3b.held, boost: s3b.boost });
  await page.evaluate(() => window.__go(null, null, 1.5));
  const s4 = await state(page);
  check('nothing of the round moves while it waits', s4.held && s4.y === s3.y && s4.x === s3.x && s4.time === s3.time && s4.cam === s3.cam && s4.dim > 0.9, { y: [s3.y, s4.y], time: [s3.time, s4.time], dim: s4.dim });
  const v4 = await seen(page);
  check('its card, a hand on the flame\'s button, arrowheads up', v4.words.includes('BOOST') && v4.words.includes('tap the flame') && v4.hand.length === 1 && v4.hand[0].x > 500 && v4.arrow.length === 3 && v4.arrow.every((a) => a.rot < 0), { words: v4.words.filter((w) => /BOOST|flame|tap/.test(w)), hand: v4.hand, arrows: v4.arrow.length });
  await shot(page, 'boost');
  await page.evaluate(() => { window.game.input.boostQueued++; window.__w.update(1 / 120); window.__w.update(1 / 120); });
  const s5 = await state(page);
  check('his press is the boost: time goes on, a charge is spent, done', !s5.held && s5.boost === s4.boost - 1 && s5.pose === 'boosting' && s5.vy > 1300 && s5.done === 'steer,boost' && s5.state === 'cheer', s5);
  // BOOST THROUGH ENEMIES
  await page.evaluate(() => { window.__go(null, null, 0.6); window.__crow(true); window.__go(() => window.__w.held, null, 3); window.__go(null, null, 0.6); });
  const s6 = await state(page);
  check('BOOST THROUGH ENEMIES comes with a crow on the boost\'s way, and time stands still', s6.tip === 'punch' && s6.held && s6.hint === 'punch' && s6.at === 'crow', s6);
  const v6 = await seen(page);
  check('its card, rings about the crow, the hand on the flame', v6.words.includes('BOOST THROUGH ENEMIES') && v6.words.includes('tap the flame') && v6.hand.length === 1 && !v6.words.includes('Boost to punch through enemies!'), { words: v6.words.filter((w) => /BOOST|flame|punch/.test(w)), ring: v6.ring });
  const rings = await page.evaluate(() => { let n = 0; for (let i = 0; i < 12; i++) n = Math.max(n, window.__seen().ring); return n; });
  check('(the rings are seen)', rings >= 1, rings);
  await shot(page, 'punch');
  await page.evaluate(() => { window.game.input.boostQueued++; window.__go(() => window.__w.tips.done.punch, null, 0.8); });
  const s7 = await state(page), crow7 = await page.evaluate(() => ({ dead: window.__c.dead, alive: window.__c.alive }));
  check('his press takes him through it: the crow is beaten, three suns, no heart lost, done', s7.done === 'steer,boost,punch' && (crow7.dead || !crow7.alive) && s7.suns >= s6.suns + 3 && s7.hearts === s6.hearts, { s7, crow7 });
  // BOUNCE ON ENEMIES
  await page.evaluate(() => { window.__go(null, null, 0.4); window.__crow(false); window.__go(() => window.__w.held, null, 3); });
  const s8 = await state(page);
  check('BOUNCE ON ENEMIES comes as he comes down on a crow, and time stands still', s8.tip === 'pogo' && s8.held && s8.hint === 'stomp' && s8.at === 'crow' && s8.vy < -120, s8);
  await page.evaluate(() => { window.__go(null, null, 0.45); window.game.input.tapQueued++; window.game.input.boostQueued++; window.__go(null, null, 0.1); });
  const s8b = await state(page);
  check('a tap in the first moment is not it', s8b.held && s8b.boost === s8.boost, { held: s8b.held });
  await page.evaluate(() => window.__go(null, null, 0.5));
  const v8 = await seen(page);
  check('its card, arrowheads down, and "tap to go on"', v8.words.includes('BOUNCE ON ENEMIES') && v8.words.includes('come down on top of them') && v8.words.includes('tap to go on') && !v8.hand.length && v8.arrow.length === 3 && v8.arrow.every((a) => a.rot > 0), { words: v8.words.filter((w) => /BOUNCE|come|tap/.test(w)), arrows: v8.arrow });
  await shot(page, 'pogo');
  await page.evaluate(() => { window.game.input.tapQueued++; window.game.input.boostQueued++; window.__go(() => window.__w.tips.done.pogo, null, 0.9); });
  const s9 = await state(page), crow9 = await page.evaluate(() => ({ dead: window.__c.dead, alive: window.__c.alive }));
  check('a tap lets go and is no boost: he lands on it, done', s9.done === 'steer,boost,punch,pogo' && s9.boost >= s8.boost && (crow9.dead || !crow9.alive) && s9.hearts === s8.hearts && s9.vy > 0, { s9, crow9 });
  // FALLING? BOOST!
  await page.evaluate(() => {
    const w = window.__w, pl = window.__pl;
    window.__go(() => !w.tips.now, null, 2);      // (BOUNCE ON ENEMIES has said that was it)
    window.__alone = true; window.__c = null;
    pl.x = 0; pl.y = w.cam.y + 420; pl.vy = -700; pl.state = 'falling'; pl.boost = 3; pl.boostCooldown = 0;
    w.platforms = w.platforms.filter((p) => !(p.y <= pl.y && p.y > w.cam.y - 40));      // (nothing under him in the picture)
    window.__go(() => w.held, null, 1);
  });
  const sf = await state(page);
  check('FALLING? BOOST! comes as he falls with nothing under him, while he is still well in the picture, and time stands still', sf.tip === 'fall' && sf.held && sf.hint === 'boost' && sf.vy <= -500 && sf.y - sf.cam > 150 && sf.y - sf.cam <= 330, sf);
  await page.evaluate(() => window.__go(null, null, 0.5));
  const vf = await seen(page), sf2 = await state(page);
  check('its card, a hand on the flame\'s button; nothing of the round moves meanwhile', vf.words.includes('FALLING? BOOST!') && vf.words.includes('tap the flame') && vf.hand.length === 1 && sf2.y === sf.y && sf2.time === sf.time, { words: vf.words.filter((w) => /FALL|flame/.test(w)), hand: vf.hand.length, y: [sf.y, sf2.y] });
  await shot(page, 'fall');
  await page.evaluate(() => { window.game.input.boostQueued++; window.__go(() => window.__w.tips.done.fall, null, 0.5); window.__alone = false; });
  const sf3 = await state(page);
  check('his press is the boost that saves him: a charge spent, up he goes, done', !sf3.held && sf3.boost === sf2.boost - 1 && sf3.vy > 1000 && sf3.done === 'steer,boost,punch,pogo,fall' && sf3.state === 'cheer', sf3);
  const k9 = await kept(page), g9 = await page.evaluate(() => ({ learned: window.game.learned, tipping: window.game.tipping }));
  check('with the last of them the device has learned, and it is kept', g9.learned && !g9.tipping && k9.learned === 1 && !k9.tips, { g9, learned: k9.learned, tips: k9.tips });
  await page.evaluate(() => window.__go(null, () => window.__aim(), 6));
  const s10 = await state(page), h10 = await page.evaluate(() => window.__w.tips.holding);
  check('nothing is said after that', !s10.tip && !h10, { tip: s10.tip, holding: h10 });
  await page.close();
  const again = await open(ctx, '', null);
  await start(again);
  await again.evaluate(() => window.__go(null, null, 2));
  const a2 = await state(again);
  check('nor at the next start', !a2.on && !a2.tip, { on: a2.on, tip: a2.tip });
  await again.close();
  await ctx.close();
}

// --- What he does by himself, what is asked in vain, a second round ------------------------------------------------
{
  const ctx = await device(false);      // with keys
  const page = await open(ctx, '', { ...TOLD, tips: 'steer' });
  await start(page);
  const b0 = await state(page);
  check('a device that has passed STEER is not asked for it again', b0.on && b0.done === 'steer', b0);
  await page.evaluate(() => window.__go(() => window.__w.held, () => window.__aim(), 20));
  const b1 = await state(page), vb = await seen(page);
  check('with keys the card says the key, and the space bar is shown', b1.tip === 'boost' && vb.words.includes('press space') && vb.space.length === 1 && !vb.hand.length, { tip: b1.tip, words: vb.words.filter((w) => /space|flame/.test(w)), space: vb.space.length });
  await page.close();
  // a boost of his own before the card has come
  const own = await open(ctx, '', { ...TOLD, tips: 'steer' });
  await start(own);
  await own.evaluate(() => { window.__go(() => window.__pl.state === 'jumping' && window.__w.started, null, 3); window.game.input.boostQueued++; window.__go(null, null, 0.1); });
  const o1 = await state(own);
  check('a boost of his own is not asked for: the card says that was it, and time never stood still', o1.done === 'steer,boost' && o1.tip === 'boost' && o1.state === 'cheer' && !o1.held, o1);
  // a hint whose deed does not come is let be after three times
  const vain = await own.evaluate(() => {
    const w = window.__w, pl = window.__pl; let asked = 0;
    w.tips.done.fall = 1;      // (a fall of his here is FALLING? BOOST!'s, which is passed: not this one's)
    for (let i = 0; i < 4 && !w.tips.done.pogo; i++) {
      window.__go(null, null, 0.3); window.__crow(false); window.__go(() => w.tips.holding, null, 3);
      if (!w.tips.holding) break;
      asked++;
      window.__go(null, null, 0.8);
      window.__c.alive = false;                          // (the crow is gone before he is on it)
      window.game.input.tapQueued++; window.__go(() => !w.tips.now, null, 2);
    }
    return { asked, done: Object.keys(w.tips.done).join(','), now: w.tips.now && w.tips.now.kind, fell: w.lives < 3 };
  });
  check('asked for three times in vain, a hint is let be', vain.asked === 3 && /pogo/.test(vain.done) && !vain.now && !vain.fell, vain);
  await own.close();
  // ?tutorial=1 keeps nothing
  const visit = await open(ctx, 'tutorial=1&splash=0&story=0', { ...TOLD, tips: 'steer' });
  await start(visit);
  await visit.evaluate(() => { window.__go(() => !!window.__w.tips.now, null, 3); window.__go(() => window.__w.tips.done.steer, () => (window.__w.tips.now && window.__w.tips.now.state === 'ask' ? window.__w.tips.now.dir : 0), 14); window.__go(() => window.__w.held, null, 14); window.__go(null, null, 0.5); window.game.input.boostQueued++; window.__go(null, null, 0.1); });
  const vs = await state(visit), vk = await kept(visit);
  check('?tutorial=1: said again from the first, and nothing of it kept', vs.done === 'steer,boost' && vk.tips === 'steer' && !vk.learned, { done: vs.done, kept: vk.tips });
  await visit.close();
  await ctx.close();
}

// --- The good fairy's hold beside it, and the old line ------------------------------------------------------------
{
  const ctx = await device();
  const page = await open(ctx, '', { ...TOLD, tips: 'steer,boost,fall' });      // (FALLING? BOOST! passed: he is to fall out)
  await start(page);
  const f = await page.evaluate(() => {
    const w = window.__w, pl = window.__pl;
    window.__alone = true; window.__c = null;      // (nobody: what is laid for the cards still due would ask first)
    window.__go(() => pl.y > 900, () => window.__aim(), 20);
    pl.x = 0; pl.y = w.cam.y - 60; pl.vy = -900; pl.state = 'falling';      // out of the picture's bottom
    window.__go(() => w.held, null, 4); window.__go(() => w.fairyWaits, null, 6);
    const held = w.held, hint = w.hint, holding = w.tips.holding, tip = w.tip;
    window.game.input.boostQueued++; window.__go(null, null, 0.2);
    return { held, hint, holding, tip, after: w.held, lives: w.lives };
  });
  check('the good fairy still brings him back, her picture and not a card', f.held && f.hint === 'go' && !f.holding && !f.tip && !f.after && f.lives === 2, f);
  await page.close();
  const helper = await open(ctx, 'story=0&splash=0&at=30', null);
  await start(helper);
  const said = await helper.evaluate(async () => {
    const { Crow } = await import('/src/enemies.js');
    const w = window.__w, pl = window.__pl;
    w.hintShown = false;
    w.enemies.push(new Crow(pl.x + 200, pl.y + 400, 1, 40, 0));
    window.__go(null, null, 0.3);
    return w.toasts.map((t) => t.text);
  });
  check('where no cards are, the first creature is still met with the line', said.includes('Boost to punch through enemies!'), said);
  await helper.close();
  await ctx.close();
}

check('no errors in the console', errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
