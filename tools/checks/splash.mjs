// The splash (web/src/splash.js; its line and its box are in web/index.html and web/style.css): what is on
// screen from the page's first moments until the game is up. The wordmark with its letters hopping, the prince
// bouncing on the spot in his poses, and whose game it is, in the game's font. Everything on it moves by
// transform and opacity alone (a browser keeps those running while the art is built). A plain start keeps it
// for its time, counted from when it was first seen, begins the game only then and fades into it; a tap ends
// the wait. A visit that tries something out has it only while the game loads and nothing of it is left the
// moment the game is up; `?splash=1` holds it there too, `?splash=8` for 8 s, `?splash=0` shows none. Where the
// game cannot start, it goes and the message is seen. Its frame is the canvas's box in every window.
// A picture of it goes to check-out/.
//   node tools/checks/splash.mjs      (needs tools/serve.py; DSF=2 for a picture to show)
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
let bad = 0;
const report = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
const BY = '© 2026 Simon Kemper';
// A start on a fresh device. The page notes when the game is first up (window.game is the canvas until then)
// and whether the splash was still in the page at that moment.
const visit = async (query, { init, quiet = false } = {}) => {
  const context = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +process.env.DSF || 1 });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !quiet) page.errors.push(m.text()); });
  await page.addInitScript(() => {
    const look = () => {
      if (window.game && window.game.gfx) { window.__upAt = performance.now(); window.__splashThen = !!document.getElementById('splash'); } else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  if (init) await page.addInitScript(init);
  await page.goto(`${GAME}/${query}`, { waitUntil: 'commit' });
  return page;
};
const up = (page, timeout = 40000) => page.waitForFunction(() => window.__upAt, null, { timeout });
const drawn = (page) => page.waitForFunction(() => { const f = document.getElementById('splash-frame'); return f && f.querySelectorAll('canvas').length >= 17; }, null, { timeout: 20000 });
// What the splash's module says, and what of it is in the page.
const state = (page) => page.evaluate(async () => {
  const m = await import(new URL('src/splash.js', document.baseURI).href), root = document.getElementById('splash');
  const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); };
  const out = { min: m.SPLASH.min, fade: m.SPLASH.fade, hold: m.splash.min, up: m.splash.up, holds: m.splash.holds, seenAt: m.splash.seenAt, here: !!root,
    upAt: window.__upAt || 0, then: window.__splashThen, now: performance.now(), game: !!(window.game && window.game.gfx), moving: document.getAnimations().length };
  if (root) {
    const frame = document.getElementById('splash-frame'), by = document.getElementById('splash-by');
    const props = new Set();
    for (const a of document.getAnimations()) for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'computedOffset', 'easing', 'composite'].includes(p)) props.add(p);
    Object.assign(out, { root: box(root), frame: box(frame), canvas: box(document.getElementById('game')), view: [0, 0, innerWidth, innerHeight],
      sprites: frame.querySelectorAll('canvas').length, by: by.textContent, lettered: by.classList.contains('lettered'),
      font: getComputedStyle(by).fontFamily, fontThere: document.fonts.check('16px "Press Start 2P"'), props: [...props].sort(),
      u: frame.getBoundingClientRect().width / 768 });
  }
  return out;
});
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 0.6);

// --- a visit that tries something out: the splash while the game loads, and nothing of it when the game is up
{
  const page = await visit('?at=20');
  await up(page);
  const s = await state(page);
  report('a visit with a helper: the splash does not hold', !s.holds && !s.up, `(game up after ${(s.upAt / 1000).toFixed(2)} s)`);
  report('nothing of it is in the page the moment the game is up', s.then === false && !s.here && s.moving === 0);
  report('no errors', page.errors.length === 0, page.errors.slice(0, 2).join(' | '));
  var loads = s.upAt;   // how long a start takes here, without a wait
  await page.context().close();
}

// --- a plain start: the picture, the wait, the fade
{
  const page = await visit('');
  await drawn(page);
  await page.waitForFunction(() => document.getElementById('splash-by').classList.contains('lettered'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(350);   // its picture has come up
  let s = await state(page);
  report('a plain start: the splash is up and holds, the game is not', s.here && s.up && s.holds && !s.game && s.hold === s.min, `(${s.min} s)`);
  report('it lies over the whole page, its frame is the canvas\'s box', same(s.root, s.view) && same(s.frame, s.canvas), `frame ${s.frame} canvas ${s.canvas}`);
  report('SIR, ten letters, the spot and the prince\'s five poses', s.sprites === 17, `(${s.sprites} sprites)`);
  report('whose game it is, in the game\'s font', s.by === BY && s.lettered && s.fontThere && /Press Start 2P/.test(s.font), `"${s.by}"`);
  report('everything moves by transform and opacity alone', s.moving >= 18 && s.props.join() === 'opacity,transform', `(${s.moving} animations: ${s.props})`);
  await page.screenshot({ path: `${OUT}/splash.png` });
  await up(page);
  s = await state(page);
  const held = s.upAt - s.seenAt;
  report('the game begins when the splash has been seen for its time', held >= s.min * 1000 - 30 && held < s.min * 1000 + 1500, `(seen at ${Math.round(s.seenAt)} ms, the game up ${Math.round(held)} ms later)`);
  report('the splash is still there then, and going', s.then === true && !s.up);
  const young = await page.evaluate(() => { const g = window.game, t = g.scene ? g.scene.t : g.modeT; return { t, since: (performance.now() - window.__upAt) / 1000, mode: g.mode }; });
  report('what the game begins with has not run on under it', young.t <= young.since + 0.1, `(${young.mode}: ${young.t.toFixed(2)} s, the game up for ${young.since.toFixed(2)} s)`);
  await page.waitForTimeout(s.fade * 1000 + 500);
  s = await state(page);
  report('after the fade nothing of it is left', !s.here && s.moving === 0);
  report('no errors', page.errors.length === 0, page.errors.slice(0, 2).join(' | '));
  await page.context().close();
}

// --- held for long: a tap ends the wait; its frame in other windows
{
  const page = await visit('?splash=30');
  await drawn(page);
  await page.waitForTimeout(loads + 2000);   // the game would long be up
  let s = await state(page);
  report('?splash=30 holds it for 30 s: the game waits, though it could start', s.holds && s.hold === 30 && !s.game && s.here);
  for (const [w, h, name] of [[1280, 720, 'a wide window'], [393, 852, 'a tall phone'], [300, 900, 'a very narrow one'], [432, 768, '9:16']]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(120);
    s = await state(page);
    report(`${name}: its frame is the canvas's box, 768 of its pixels across`, same(s.frame, s.canvas) && same(s.root, s.view) && Math.abs(s.u * 768 - s.canvas[2]) < 0.6, `frame ${s.frame}`);
  }
  const before = Date.now();
  await page.mouse.click(216, 384);
  const started = await up(page, 4000).then(() => true, () => false);
  report('a tap ends the wait: the game is up at once', started, `(${Date.now() - before} ms after the tap)`);
  await page.waitForTimeout(1000);
  s = await state(page);
  report('and the splash has gone', !s.here);
  report('no errors', page.errors.length === 0, page.errors.slice(0, 2).join(' | '));
  await page.context().close();
}

// --- ?splash=1 on a helper's visit, ?splash=0
{
  const page = await visit('?splash=1&at=20');
  await up(page);
  let s = await state(page);
  report('?splash=1 on a helper\'s visit holds it as a plain start does', s.holds && s.upAt - s.seenAt >= s.min * 1000 - 30 && s.then === true, `(${Math.round(s.upAt - s.seenAt)} ms)`);
  await page.context().close();
  const none = await visit('?splash=0');
  await up(none);
  s = await state(none);
  report('?splash=0: no splash, and the game starts', !s.here && !s.up && !s.holds && s.then === false && s.game);
  report('no errors', none.errors.length === 0, none.errors.slice(0, 2).join(' | '));
  await none.context().close();
}

// --- the game cannot start (here: its art cannot be built, no canvas after the splash's own): the splash goes
// and the message is seen
{
  const page = await visit('', { quiet: true, init: () => {
    const make = document.createElement.bind(document);
    let canvases = 0;
    document.createElement = (tag, ...rest) => { if (String(tag).toLowerCase() === 'canvas' && ++canvases > 200) throw new Error('no canvas left'); return make(tag, ...rest); };
  } });
  const told = await page.waitForFunction(() => document.getElementById('nowebgl'), null, { timeout: 20000 }).then(() => true, () => false);
  const s = await page.evaluate(() => ({ splash: !!document.getElementById('splash'), text: (document.getElementById('nowebgl') || {}).textContent || '', moving: document.getAnimations().length }));
  report('where the game cannot start the splash goes and the message is seen', told && !s.splash && s.moving === 0 && /could not start/.test(s.text), `"${s.text.slice(0, 60)}"`);
  await page.context().close();
}

await browser.close();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
