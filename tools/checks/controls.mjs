// The controls, chosen and tried (web/src/controls.js): the scene a device with a touch screen is shown once, at a
// start, before the title. Who is asked (a plain start of a device with a touch screen that has not been asked: after
// how it began on a first start, before the ride down later; not a device with keys, not a visit with a helper, not a
// device that has been asked) and what is kept (the choice at once, that it was asked with DONE; nothing of that on a
// visit with ?controls=1). The scene: a lawn with nothing on it but the grass, the sign with the ways there are and
// what each means, the flame's button where a round has it, and the lessons' pictures for what there is to try. Trying:
// he hops and the picture stands; steered to a side and to the other, then boosted, each done turns the picture to the
// next and lights its star; the boost costs a charge, takes the picture up with him, his head never behind the sign,
// and the picture comes down to the lawn again; the charges come back; another way chosen is to be tried anew. The
// touches themselves: a held side, the flame, a sliding finger and a tap, the phone leant (tilt's sensitivity has its
// row then), and tilt refused. With keys (?controls=1): what the keys are. In the app: tilt at once. And TRY THEM OUT
// on the settings' sign, which shows the scene again.
//   node tools/checks/controls.mjs      (needs tools/serve.py)
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
let bad = 0;
const report = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${typeof extra === 'string' ? extra : JSON.stringify(extra)}`); };
const KEY = 'bouncealot.web.v1';
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: true };
const DESK = { viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 };
const TOLD = { origin: 1, story: 1, storyAt: Date.now() };      // the stories told: a start goes to the title by the ride down
// Every mode the game has been in on this page, in order (looked at twenty times a second).
const watch = () => { window.__modes = []; setInterval(() => { const m = window.game && window.game.gfx && window.game.mode; if (m && window.__modes[window.__modes.length - 1] !== m) window.__modes.push(m); }, 50); };
const device = async (opts = PHONE, init = null) => { const c = await browser.newContext(opts); await c.addInitScript(watch); if (init) await c.addInitScript(init); return c; };
const open = async (context, query = '', save = null, until = null) => {
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); });
  if (save) {
    await page.goto(`${GAME}/?splash=0&story=0&origin=0&tutorial=0`);
    await page.evaluate(([k, s]) => { const had = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...had, ...s })); }, [KEY, save]);
  }
  await page.goto(`${GAME}/${query ? '?' + query : ''}`);
  await page.waitForFunction((m) => window.game && window.game.gfx && (m ? window.game.mode === m : true), until, { timeout: 60000 });
  return page;
};
// (... and the watch has seen it: its clock is the page's, which is behind where a frame takes long)
const mode = async (page, m, timeout = 30000) => {
  await page.waitForFunction((m) => window.game.mode === m, m, { timeout });
  await page.waitForFunction((m) => !window.__modes || window.__modes[window.__modes.length - 1] === m || window.game.mode !== m, m, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(120);
};
const kept = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
// A logical point of the picture as the browser's client coordinates; a tap on a zone, by its id.
const client = (page, x, y) => page.evaluate(async ([x, y]) => { const r = window.game.canvas.getBoundingClientRect(), { H } = await import('/src/config.js'); return { x: r.left + (x / 768) * r.width, y: r.top + (y / H) * r.height }; }, [x, y]);
const tap = async (page, id) => {
  const z = await page.evaluate((id) => { const g = window.game; g.hud.layout(g.mode); const z = g.input.buttonZones.find((q) => q.id === id); return z ? [z.x + z.w / 2, z.y + z.h / 2] : null; }, id);
  if (!z) return false;
  const p = await client(page, z[0], z[1]);
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(450);
  return true;
};
// The scene as it is: who is in its world, its sign, what is chosen and what has been tried.
const state = (page) => page.evaluate(async () => {
  const g = window.game, c = g.controls, { H, CAMERA_START_Y } = await import('/src/config.js');
  if (!c) return { mode: g.mode, asked: g.asked, steer: g.settings.v.steer };
  const w = c.show, pl = w.player, L = c.layout();
  g.hud.layout(g.mode);
  return {
    mode: g.mode, asked: g.asked, steer: g.settings.v.steer, input: g.input.steer, way: c.way, ways: c.ways, ask: c.ask, did: { ...c.did }, steered: c.steered, lit: [c.lit.steer > 0, c.lit.boost > 0],
    kinds: [...new Set(w.platforms.map((p) => p.kind))], enemies: w.enemies.length, pickups: w.pickups.length, sunk: Math.round(w.cam.rise), top: !!w.bg.top, cut: w.braidCut.ly > 1e6, started: w.started,
    x: Math.round(pl.x), y: Math.round(pl.y), vx: Math.round(pl.vx), st: pl.state, charge: pl.boost, who: w.who, cam: Math.round(w.cam.y), lawn: CAMERA_START_Y, H,
    sign: { y: L.sign.y, h: L.sign.h }, under: L.under, zones: g.input.buttonZones.map((z) => z.id), tilt: g.input.tiltEnabled, full: g.input.tiltFull, axis: +g.input.axis.toFixed(2), analog: !!g.input.usingTilt,
    note: g.settings.noteT > 0 ? g.settings.note : '',
  };
});
// The game's own clock stopped: `__go(sec, axis, boost)` steps the scene (steering by `axis`, a boost at its first
// step if `boost`) and says what happened on the way; `__seen()` is what a frame draws (a spy on the renderer).
const stop = (page) => page.evaluate(async () => {
  const g = window.game, c = g.controls, w = c.show, pl = w.player, input = g.input, { H } = await import('/src/config.js');
  g.update = () => {};
  window.__go = (sec, axis = 0, boost = false) => {
    const L = c.layout(), out = { camTop: w.cam.y, top: -1e9, head: 1e9, lands: 0, charge: [pl.boost, pl.boost], vx: [0, 0] };
    let was = pl.state;
    for (let t = 0, n = 0; t < sec; t += 1 / 60, n++) {
      input.axis = axis; if (boost && n === 0) input.boostQueued++;
      g.dt = 1 / 60; c.update(1 / 60);
      out.camTop = Math.max(out.camTop, w.cam.y); out.top = Math.max(out.top, pl.y);
      out.head = Math.min(out.head, w.cam.sy(pl.y + pl.h) - L.sign.y - L.sign.h);      // how far under the sign his head is, at the least
      out.vx = [Math.min(out.vx[0], pl.vx), Math.max(out.vx[1], pl.vx)];
      out.charge = [Math.min(out.charge[0], pl.boost), pl.boost];
      if (pl.state === 'bouncing' && was !== 'bouncing') out.lands++;
      was = pl.state;
    }
    input.axis = 0;
    return { ...out, camTop: Math.round(out.camTop), top: Math.round(out.top), head: Math.round(out.head), vx: out.vx.map(Math.round), cam: Math.round(w.cam.y), ask: c.ask, did: { ...c.did }, steered: c.steered, lit: [c.lit.steer > 0, c.lit.boost > 0], st: pl.state, H };
  };
  // (until he is on his way up, a little above the lawn: where a boost is tried)
  window.__rise = () => { for (let i = 0; i < 400 && !(pl.vy > 200 && pl.y > 120 && pl.y < 220); i++) window.__go(1 / 60); return Math.round(pl.y); };
  const A = g.art.hud, names = new Map([[A.hand, 'hand'], [A.arrowhead, 'arrow'], [A.key, 'key'], [A.keyWide, 'space'], [A.phone, 'phone'], [A.hoop, 'flame'], [g.art.sign.star, 'star'], ...A.hintRing.map((s) => [s, 'ring'])]);
  window.__seen = () => {
    const seen = [], words = [], blit = g.gfx.blit, text = g.gfx.text;
    g.gfx.blit = function (s, x, y, o) { const n = names.get(s); if (n) seen.push({ n, x: Math.round(x), y: Math.round(y), gold: !!(o && o.glow) }); return blit.call(this, s, x, y, o); };
    g.gfx.text = function (str, ...rest) { words.push(String(str)); return text.call(this, str, ...rest); };
    g.dt = 1 / 30;
    for (let i = 0; i < 24; i++) { seen.length = 0; words.length = 0; g.draw(); }      // (faded in)
    g.gfx.blit = blit; g.gfx.text = text;
    const L = c.layout(), of = (n) => seen.filter((s) => s.n === n), below = (s) => s.y > L.sign.y + L.sign.h;
    return { hands: of('hand').filter(below), arrows: of('arrow').filter(below).length, keys: of('key').filter(below).length, space: of('space').length, phones: of('phone').filter(below).length, flame: of('flame').length, stars: of('star').map((s) => s.gold), words };
  };
});

{
  // --- who is asked, and what is kept ------------------------------------------------------
  // a device with a touch screen that has been started before and has not been asked: the scene, then the ride down
  const phone = await device();
  let page = await open(phone, '', TOLD, 'controls');
  await page.waitForTimeout(900);
  const a = await state(page);
  await page.screenshot({ path: `${OUT}/controls_first.png` });
  report('a plain start of a device with a touch screen that has not been asked shows the scene before the title', a.mode === 'controls' && !a.asked && a.steer === 'tap' && a.way === 'tap', { mode: a.mode, asked: a.asked, modes: await page.evaluate(() => window.__modes) });
  report('its lawn has nothing on it: the grass, no branch, nobody, the tower let down under it and no braid', a.kinds.join() === 'ground' && a.enemies === 0 && a.pickups === 0 && a.top && a.sunk < -1500 && a.cut && !a.started, { kinds: a.kinds, enemies: a.enemies, pickups: a.pickups, sunk: a.sunk, cut: a.cut });
  report('the ways there are have a board each, and DONE and the flame are there', ['ctl.steer.tap', 'ctl.steer.swipe', 'ctl.steer.tilt', 'ctl.done', 'boost'].every((id) => a.zones.includes(id)) && !a.zones.some((id) => id.startsWith('ctl.tilt')), a.zones);
  await tap(page, 'ctl.steer.swipe');
  const b = await state(page), k1 = await kept(page);
  report('a board tapped is the way from then on, and is kept at once', b.steer === 'swipe' && b.input === 'swipe' && b.way === 'swipe' && k1.set && k1.set.steer === 'swipe' && !k1.ctl && !b.asked, { steer: b.steer, input: b.input, set: k1.set, ctl: k1.ctl });
  await tap(page, 'ctl.done');
  await mode(page, 'title');
  const c = await state(page), k2 = await kept(page), modes = await page.evaluate(() => window.__modes.join(' '));
  report('DONE: the device has been asked, and the start goes on as it would have (the ride down, the title)', c.asked && k2.ctl === 1 && k2.set.steer === 'swipe' && modes === 'controls intro title' && !page.errors.length, { modes, ctl: k2.ctl, errors: page.errors });
  await page.close();
  page = await open(phone, '', null, 'title');
  await page.waitForTimeout(120);
  const d = await state(page), again = await page.evaluate(() => window.__modes.join(' '));
  report('it is not asked again, and the choice is there', !again.includes('controls') && d.steer === 'swipe' && d.asked, { again, steer: d.steer });
  await page.close();
  await phone.close();

  // a device's very first start: how it began, then the scene, then the title
  const fresh = await device();
  page = await open(fresh, '', null, 'scene');
  await page.waitForTimeout(700);
  const mid = await client(page, 384, 700);
  await page.touchscreen.tap(mid.x, mid.y);      // (a tap skips the story)
  await mode(page, 'controls');
  await page.waitForTimeout(600);
  const f = await state(page);
  await tap(page, 'ctl.done');
  await mode(page, 'title');
  const fm = await page.evaluate(() => window.__modes.join(' ')), fk = await kept(page);
  report('a first start: how it began, the scene, the title', f.mode === 'controls' && fm === 'scene controls title' && fk.ctl === 1 && fk.origin === 1 && !page.errors.length, { fm, ctl: fk.ctl, errors: page.errors });
  await page.close();
  await fresh.close();

  // who is not asked: a visit with a helper, and a device with keys
  const visitor = await device();
  page = await open(visitor, 'story=0&origin=0', null, 'title');
  const v1 = await page.evaluate(() => window.__modes.join(' '));
  await page.close();
  page = await open(visitor, 'controls=0', TOLD, 'title');
  const v2 = await page.evaluate(() => window.__modes.join(' ')), vk = await kept(page);
  await page.close();
  report('a visit with a helper is not asked (nor one with ?controls=0), and stays to be asked', !v1.includes('controls') && !v2.includes('controls') && !vk.ctl, { v1, v2, ctl: vk.ctl });
  await visitor.close();
  const desk = await device(DESK);
  page = await open(desk, '', TOLD, 'title');
  const k = await page.evaluate(() => window.__modes.join(' '));
  report('a device with keys is not asked: there is nothing to choose', !k.includes('controls'), k);
  await page.close();
  // ... and ?controls=1 shows it what the keys are, and keeps nothing
  page = await open(desk, 'controls=1&splash=0', null, 'controls');
  await page.waitForTimeout(900);
  const ks = await state(page);
  await stop(page);
  await page.evaluate(() => window.__go(1));
  const kseen = await page.evaluate(() => window.__seen());
  await page.screenshot({ path: `${OUT}/controls_keys.png` });
  report('?controls=1 with keys: one board, what the keys are, no flame to tap', ks.ways.join() === 'keys' && ks.way === 'keys' && kseen.words.includes('YOUR CONTROLS') && kseen.words.includes('hold an arrow key') && kseen.words.includes('press space') && kseen.flame === 0 && kseen.keys === 1 && !ks.zones.includes('boost'), { ways: ks.ways, seen: kseen });
  const kb = await page.evaluate(() => { const r = [window.__go(0.6, 1).ask, window.__go(0.6, -1).ask]; window.__rise(); const q = window.__go(0.2, 0, true); return { r, ask: q.ask, charge: q.charge, space: window.__seen().space }; });
  report('with keys it is tried the same: right, left, the boost', kb.r.join() === 'left,boost' && kb.ask === null && kb.charge[0] === 2, kb);
  await page.evaluate(() => { window.game.controls.finish(); window.__go(0.5); delete window.game.update; });
  await mode(page, 'title');
  const kk = await kept(page);
  report('a visit that asked for the scene keeps nothing of having been asked, and the title follows', !kk.ctl && (await page.evaluate(() => window.__modes.join(' '))) === 'controls title' && !page.errors.length, { ctl: kk.ctl, errors: page.errors });
  await page.close();
  await desk.close();
}
{
  // --- trying: the scene stepped by hand -----------------------------------------------------
  const phone = await device();
  const page = await open(phone, 'controls=1&splash=0', null, 'controls');
  await page.waitForTimeout(600);
  await stop(page);
  const hop = await page.evaluate(() => { window.__go(0.8); return window.__go(5); });
  const seen0 = await page.evaluate(() => window.__seen());
  report('he hops on the lawn by himself, and the picture stands', hop.lands >= 3 && hop.top > 250 && hop.top < 420 && hop.camTop === -100 && hop.cam === -100 && hop.head >= 24 && hop.ask === 'right', hop);
  report('the sign says what is chosen and how it steers and boosts; the pictures ask for the right first', seen0.words.includes('CHOOSE YOUR CONTROLS') && ['TAP', 'SWIPE', 'TILT', 'STEER', 'BOOST', 'hold the left or right side', 'tap the flame', 'you can change this later in the settings'].every((t) => seen0.words.includes(t))
    && seen0.hands.length === 1 && seen0.hands[0].x > 600 && seen0.arrows === 3 && seen0.words.includes('hold') && seen0.flame > 0 && seen0.stars.join() === 'false,false', seen0);
  const right = await page.evaluate(() => window.__go(0.5, 1)), seenL = await page.evaluate(() => window.__seen());
  report('steered to the right: he goes there, and the picture turns to the left', right.vx[1] > 300 && right.did.right >= 0.3 && right.ask === 'left' && !right.steered && seenL.hands.length === 1 && seenL.hands[0].x < 160, { right, hands: seenL.hands });
  const left = await page.evaluate(() => window.__go(0.6, -1)), seenB = await page.evaluate(() => window.__seen());
  report('and to the left: the steering has been tried, its star is gold, and the picture asks for the boost', left.vx[0] < -300 && left.steered && left.lit[0] && !left.lit[1] && left.ask === 'boost' && seenB.stars.join() === 'true,false' && seenB.hands.length === 1 && seenB.hands[0].y > left.H - 260 && seenB.words.includes('tap'), { left, seen: seenB });
  const up = await page.evaluate(() => { const y = window.__rise(); const a = window.__go(0.9, 0, true); const b = window.__go(2.6); return { y, a, b }; });
  const seenD = await page.evaluate(() => window.__seen());
  report('the boost costs a charge and throws him up; the picture goes up with him, his head never behind the sign, and comes down to the lawn again',
    up.a.charge[0] === 2 && up.a.did.boost && up.a.lit[1] && up.a.top > 600 && up.a.camTop > 0 && up.a.head >= 24 && up.b.head >= 24 && up.b.cam === -100 && up.b.lands >= 1, up);
  report('all of it tried: both stars gold, no picture asks for anything', up.a.ask === null && seenD.stars.join() === 'true,true' && seenD.hands.length === 0 && seenD.arrows === 0, seenD);
  const back = await page.evaluate(() => window.__go(4));
  report('the charges come back with his landings', back.charge[1] === 3 && back.lands >= 2, back);
  const other = await page.evaluate(() => { window.game.controls.choose('swipe'); const g = window.__go(0.2); const s = window.__seen(); return { ask: g.ask, did: g.did, lit: g.lit, words: s.words, hand: s.hands.length, stars: s.stars }; });
  report('another way chosen is to be tried anew, and the sign says how it goes', other.ask === 'right' && other.did.right === 0 && !other.did.boost && other.stars.join() === 'false,false' && other.words.includes('slide a finger left or right') && other.words.includes('tap anywhere') && other.words.includes('slide'), other);
  const done = await page.evaluate(() => { const g = window.game; g.controls.finish(); const a = window.__go(0.2, 1, true); delete g.update; return { ask: a.ask, charge: a.charge }; });
  await mode(page, 'title');
  const after = await page.evaluate(() => ({ controls: !!window.game.controls, hint: window.game.hud.hint.kind, zones: (window.game.hud.layout('title'), window.game.input.buttonZones.map((z) => z.id)) }));
  report('DONE ends it: nothing is boosted or asked for any more, and none of it is left on the title', done.ask === null && done.charge[0] === done.charge[1] && !after.controls && after.hint === null && !after.zones.some((id) => id.startsWith('ctl.')) && !page.errors.length, { done, after, errors: page.errors });
  await page.close();
  await phone.close();

  // Lord Springalot's boost is a rocket: it is held
  const lord = await device();
  const lp = await open(lord, 'controls=1&splash=0&who=lord', null, 'controls');
  await lp.waitForTimeout(600);
  await stop(lp);
  const lw = await lp.evaluate(() => { window.__go(1); return { words: window.__seen().words, who: window.game.controls.show.who }; });
  report('Lord Springalot is asked the same, and his boost is held', lw.who === 'lord' && lw.words.includes('FLY') && lw.words.includes('hold the flame') && !lp.errors.length, lw.words);
  await lord.close();
}
{
  // --- the touches themselves ----------------------------------------------------------------
  // (a browser grants the lean from a click; this one says yes)
  const phone = await device(PHONE, () => { if (typeof DeviceOrientationEvent !== 'undefined') DeviceOrientationEvent.requestPermission = async () => 'granted'; });
  const page = await open(phone, 'controls=1&splash=0', null, 'controls');
  await page.waitForTimeout(1200);
  const cdp = await phone.newCDPSession(page);
  const touch = async (type, pts) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) }); await page.waitForTimeout(260); };
  const at = async (x, y) => { const p = await client(page, x, y); return [p.x, p.y]; };
  const H = (await state(page)).H;
  // TAP: a side held, and the flame
  await touch('touchStart', [[1, ...(await at(640, H - 500))]]);
  const r = await state(page);
  await touch('touchEnd', []);
  await touch('touchStart', [[1, ...(await at(120, H - 500))]]);
  const l = await state(page);
  await touch('touchEnd', []);
  report('TAP: a side of the screen held steers to it', r.axis === 1 && l.axis === -1 && !r.analog, { r: r.axis, l: l.axis });
  await page.waitForTimeout(700);
  const c0 = (await state(page)).charge;
  await tap(page, 'boost');
  const fl = await state(page);
  report('and a tap on the flame boosts', fl.did.boost && fl.charge < c0 + 0.6 && fl.lit[1], { before: c0, after: fl.charge, did: fl.did });
  // SWIPE: a finger slid, and a tap anywhere
  await tap(page, 'ctl.steer.swipe');
  const s0 = await state(page);
  await touch('touchStart', [[1, ...(await at(300, H - 500))]]);
  await touch('touchMove', [[1, ...(await at(430, H - 500))]]);
  const s1 = await state(page);
  await touch('touchEnd', []);
  await page.waitForTimeout(500);
  const p = await client(page, 384, H - 600);
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(400);
  const s2 = await state(page);
  report('SWIPE: a finger slid steers by how far it has gone, a tap anywhere boosts', s0.way === 'swipe' && !s0.did.boost && s1.axis === 1 && s1.analog && s2.did.boost, { way: s0.way, axis: s1.axis, analog: s1.analog, did: s2.did });
  // TILT: the phone leant; its sensitivity has a row
  await tap(page, 'ctl.steer.tilt');
  await page.waitForTimeout(400);
  const t0 = await state(page);
  await page.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 0, gamma: 30 })));
  await page.waitForTimeout(500);
  const t1 = await state(page);
  await page.screenshot({ path: `${OUT}/controls_tilt.png` });
  await tap(page, 'ctl.tilt.high');
  const t2 = await state(page), tk = await kept(page);
  await page.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 0, gamma: 0 })));
  report('TILT: the lean steers once the browser has granted it, and the sign has a row more for its sensitivity', t0.way === 'tilt' && t0.tilt && ['ctl.tilt.low', 'ctl.tilt.mid', 'ctl.tilt.high'].every((id) => t0.zones.includes(id)) && t0.sign.h === s0.sign.h + 72 && t1.axis > 0.9 && t1.analog, { way: t0.way, tilt: t0.tilt, sign: [s0.sign.h, t0.sign.h], axis: t1.axis });
  report('its sensitivity is the settings\' and is kept', t0.full === 22 && t2.full === 12 && tk.set.steer === 'tilt' && tk.set.tilt === 'high' && !page.errors.length, { full: [t0.full, t2.full], set: tk.set, errors: page.errors });
  await tap(page, 'ctl.steer.tap');
  const t3 = await state(page);
  report('another way chosen: the lean is switched off and its row is gone', t3.way === 'tap' && !t3.tilt && !t3.zones.some((id) => id.startsWith('ctl.tilt')) && t3.sign.h === s0.sign.h, { way: t3.way, tilt: t3.tilt, sign: t3.sign.h });
  await page.close();
  await phone.close();

  // tilt refused: the choice goes back, and the scene says so
  const no = await device(PHONE, () => { if (typeof DeviceOrientationEvent !== 'undefined') DeviceOrientationEvent.requestPermission = async () => 'denied'; });
  const np = await open(no, 'controls=1&splash=0', null, 'controls');
  await np.waitForTimeout(1200);
  await tap(np, 'ctl.steer.tilt');
  await np.waitForTimeout(300);
  const n1 = await state(np);
  await stop(np);
  const nw = await np.evaluate(() => window.__seen().words);
  report('tilt refused: the way is TAP again, and it is said under the sign', n1.way === 'tap' && !n1.tilt && n1.note === 'Tilt is not available here' && nw.includes('Tilt is not available here') && !np.errors.length, { way: n1.way, note: n1.note, errors: np.errors });
  await no.close();
}
{
  // --- the app: asked at a start, and tilt at once --------------------------------------------
  const shell = () => {
    const saved = JSON.parse(localStorage.getItem('__shell') || '{}');
    window.__native = { storage: saved, tilt: { available: true } };
    window.__posted = [];
    window.webkit = { messageHandlers: { native: { postMessage(m) { window.__posted.push(m.type + (m.kind ? ':' + m.kind : '')); if (m && m.type === 'storage.set') { saved[m.key] = m.value; localStorage.setItem('__shell', JSON.stringify(saved)); } } } } };
  };
  const app = await device(PHONE, shell);
  const page = await app.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`${GAME}/?splash=0&story=0&origin=0`);
  await page.evaluate(([k, s]) => localStorage.setItem('__shell', JSON.stringify({ [k]: JSON.stringify(s) })), [KEY, TOLD]);
  await page.goto(`${GAME}/`);
  await page.waitForFunction(() => window.game && window.game.gfx && window.game.mode === 'controls', null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await tap(page, 'ctl.steer.tilt');
  const t = await state(page);
  const posted = await page.evaluate(() => window.__posted.filter((q) => !q.startsWith('storage')).join(' '));
  await page.evaluate(() => window.__nativeTilt(22));
  await page.waitForTimeout(400);
  const lean = await state(page);
  await tap(page, 'ctl.done');
  await page.waitForFunction(() => window.game.mode !== 'controls', null, { timeout: 10000 });
  const k = await page.evaluate((key) => JSON.parse(JSON.parse(localStorage.getItem('__shell') || '{}')[key] || '{}'), KEY);
  report('in the app a start asks too, tilt starts without a prompt, and all of it is kept in the shell', t.way === 'tilt' && t.tilt && posted.includes('tilt.start') && lean.axis > 0.9 && k.ctl === 1 && k.set.steer === 'tilt' && !page.errors.length, { way: t.way, tilt: t.tilt, posted, axis: lean.axis, ctl: k.ctl, set: k.set, errors: page.errors });
  await app.close();
}
{
  // --- the settings' sign: TRY THEM OUT shows the scene again ----------------------------------
  const phone = await device();
  const page = await open(phone, 'story=0&origin=0&splash=0', null, 'title');
  await page.waitForTimeout(900);
  await tap(page, 'settings');
  const rows = await page.evaluate(() => window.game.settings.rows().map((r) => r.label).join(' '));
  const ok = await tap(page, 'set.try');
  await mode(page, 'controls');
  await page.waitForTimeout(900);
  const s = await state(page);
  await page.screenshot({ path: `${OUT}/controls_again.png` });
  await tap(page, 'ctl.steer.swipe');
  await tap(page, 'ctl.done');
  await mode(page, 'title');
  await page.waitForTimeout(500);
  const end = await page.evaluate(() => ({ open: window.game.settings.open, steer: window.game.settings.v.steer, modes: window.__modes.join(' '), hop: window.game.world.player.state }));
  report('TRY THEM OUT on the settings\' sign shows the scene, and the title follows with what was chosen', rows.startsWith('STEERING CONTROLS') && ok && s.mode === 'controls' && end.steer === 'swipe' && !end.open && end.modes.endsWith('title controls title') && !page.errors.length, { rows, end, errors: page.errors });
  await page.close();
  await phone.close();
  // with keys there is no such row
  const desk = await device(DESK);
  const dp = await open(desk, 'story=0&origin=0&splash=0', null, 'title');
  const drows = await dp.evaluate(() => window.game.settings.rows().map((r) => r.label).join(' '));
  report('with keys the settings have no such row', !drows.includes('CONTROLS') && !drows.includes('STEERING'), drows);
  await desk.close();
}
await browser.close();
console.log(bad ? `\n${bad} check(s) failed` : '\nall ok');
process.exit(bad ? 1 : 0);
