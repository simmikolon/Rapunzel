// The endless tower's chains (web/src/flow.js `chain`; world.js chained; player.js stomp, land), in the browser,
// the world stepped by hand with crows put under the prince. Coming down on a creature gives back half a charge
// of the boost, as a landing does (it gave none). Whoever is come down on or boosted through, one after another
// with no landing in between, is a chain: from its second link on there is more boost, a sun for every link after
// the first (three at the most), the chain's count on screen and its note, and the pogo throws him higher (1500,
// 1650, 1800 px/s). A landing ends a chain, and a hit. The boost through a creature is a link too, and a creature
// is a link once. By the old
// rules (FLOW.chain off, FLOW.on false, a tower's stage) a pogo is what it was: 1500 px/s, no boost, no count.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
// A round's world with nothing in it but what the check puts there: the prince in the air, a crow under him
// whenever he comes down (`crows` of them), a floor under all of it. `boosted`: which links are boosted through
// instead (the crow is put over him then, and he is given the boost's shield).
const stage = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  return page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js');
    const E = await import('/src/enemies.js');
    window.game.update = () => {};
    const w = window.game.world, pl = w.player;
    w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity; w.nextWitchY = Infinity;
    window.__FLOW = FLOW;
    const y0 = pl.y + 900;
    const floor = w.platforms.find((q) => q.landable && !q.dry && q.y > pl.y) || w.platforms[0];
    let notes = []; const chain = w.audio.chain.bind(w.audio); w.audio.chain = (n) => { notes.push(n); chain(n); };
    let toasts = []; const toast = w.toast.bind(w); w.toast = (t, c, l) => { toasts.push(t); toast(t, c, l); };
    window.__mine = []; window.__on = null;      // the crows put there, and the one thing to land on, if any
    window.__step = () => {
      w.pickups.length = 0;      // (nothing to take: a power-up's bubble would change his jump)
      w.update(1 / 120);
      w.enemies = w.enemies.filter((q) => window.__mine.includes(q)); w.platforms = window.__on ? [window.__on] : []; w.pickups.length = 0; w.fields.length = 0;
      w.cam.y = pl.y - 500; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y;      // (the camera with him: he never falls out of the picture)
    };
    window.__begin = (boost = 1) => {
      notes = []; toasts = []; w.toasts.length = 0;
      window.__mine = []; window.__on = null; w.enemies = []; w.platforms = []; w.pickups.length = 0;
      pl.frozen = false; pl.landedOn = null; pl.carried = null; pl.heldBy = null; pl.invuln = 0; pl.shield = 0; pl.power = null; pl.hearts = 3;
      pl.x = 0; pl.y = y0; pl.prevY = y0; pl.vx = 0; pl.vy = -200; pl.boost = boost; pl.chain = 0; pl.combo = 0; pl.setState('falling');
      w.cam.y = pl.y - 500; w.cam.target = w.cam.y; w.cam.maxY = w.cam.y;
      w.suns = 0;
    };
    const crow = (y) => { const c = new E.Crow(pl.x, y, 1, 0, 0); c.called = true; window.__mine.push(c); w.enemies.push(c); return c; };
    // he comes down on `n` crows one after another, each put under him as he begins to fall; what each gave
    window.__pogos = (n) => {
      const links = [];
      for (let i = 0; i < n; i++) {
        let k = 0; while (pl.vy > 0 && k++ < 400) window.__step();
        const c = crow(pl.y - 120), b0 = pl.boost, s0 = w.suns;
        k = 0; while (!c.dead && pl.hearts === 3 && k++ < 200) window.__step();
        links.push({ chain: pl.chain, vy: Math.round(pl.vy), boost: +(pl.boost - b0).toFixed(2), suns: w.suns - s0, beaten: c.dead, hearts: pl.hearts });
      }
      return links;
    };
    // the boost through a crow put over him
    window.__punch = () => {
      const c = crow(pl.y + 330), b0 = pl.boost, s0 = w.suns;
      pl.vy = 1200; pl.shield = 0.5; pl.setState('jumping');
      let k = 0; while (!c.dead && k++ < 120) { pl.shield = 0.5; window.__step(); }
      pl.shield = 0;
      return { chain: pl.chain, boost: +(pl.boost - b0).toFixed(2), suns: w.suns - s0, beaten: c.dead };
    };
    // (a wood's name, said as he climbs into it on the endless tower's journey, journey.js, is no word of a chain's)
    const WOOD = /^(The |Above the trees)/;
    window.__said = () => ({ notes: notes.slice(), toasts: toasts.filter((t) => !WOOD.test(t)) });
    window.__floor = floor;
    return { flow: w.flow, rule: FLOW.chain };
  });
};

{
  const page = await open('at=150&weather=clear');
  const st = await stage(page);
  check('the endless tower has chains (flow.js `chain`)', st.flow && st.rule && st.rule.boost === 0.5 && st.rule.more > 0 && st.rule.suns >= 1 && st.rule.vy.length === 3 && st.rule.vy[0] === 1500, st);

  const four = await page.evaluate(() => { window.__begin(0); const links = window.__pogos(4); for (let i = 0; i < 36; i++) window.__step(); return { links, ...window.__said() }; });      // (0.3 s on: the count has popped up, for the picture)
  const [a, b, c, d] = four.links;
  check('a pogo on a creature gives back half a charge and throws him up at 1500 px/s: the first link, with no word about it', a.beaten && a.chain === 1 && a.boost === 0.5 && a.suns === 0 && a.vy >= 1480 && a.vy <= 1500 && a.hearts === 3, a);
  check('a second with no landing in between is a chain: more boost, a sun, and he is thrown higher', b.beaten && b.chain === 2 && b.boost === 1 && b.suns === 1 && b.vy > 1620 && b.vy <= 1650, b);
  check('the third gives two suns and throws him higher still, the fourth three suns and no higher', c.chain === 3 && c.suns === 2 && c.vy > 1770 && c.vy <= 1800 && d.chain === 4 && d.suns === 3 && d.vy > 1770 && d.vy <= 1800, { c, d });
  check('each link from the second has its note, a step higher, and the count on screen', four.notes.join() === '2,3,4' && four.toasts.join('|') === 'Chain x2  +1|Chain x3  +2|Chain x4  +3', { notes: four.notes, toasts: four.toasts });
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/chain_1_fourth.png` });

  const capped = await page.evaluate(() => { window.__begin(0); return window.__pogos(6).map((l) => [l.chain, l.suns, l.boost]); });
  check('a long chain: never more than three suns a link, and the boost never over its three charges', capped[4][1] === 3 && capped[5][1] === 3 && capped[5][0] === 6, capped);

  const landed = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    window.__begin(0);
    const first = window.__pogos(2);
    // a landing: a floor put under him
    const f = window.__floor; f.x = pl.x; f.y = pl.y - 260; window.__on = f;
    let k = 0; while (pl.chain > 0 && k++ < 600) window.__step();
    const onLanding = { chain: pl.chain, state: pl.state, landed: pl.landedOn === f || pl.state === 'bouncing' || pl.vy > 0 };
    k = 0; while (pl.vy <= 0 && k++ < 200) window.__step();
    window.__on = null;
    const after = window.__pogos(1);
    return { first: first.map((l) => l.chain), onLanding, after: after[0] };
  });
  check('a landing ends the chain: the next creature come down on is a first link again', landed.first.join() === '1,2' && landed.onLanding.chain === 0 && landed.after.chain === 1 && landed.after.suns === 0 && landed.after.boost === 0.5, landed);

  const hit = await page.evaluate(async () => {
    const E = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player;
    window.__begin(0);
    const first = window.__pogos(2);
    // a crow he rises into
    const c = new E.Crow(pl.x, pl.y + 330, 1, 0, 0); c.called = true; window.__mine.push(c); w.enemies.push(c);
    let k = 0; while (pl.hearts === 3 && k++ < 200) window.__step();
    return { first: first.map((l) => l.chain), hearts: pl.hearts, chain: pl.chain };
  });
  check('a hit ends it too', hit.first.join() === '1,2' && hit.hearts === 2 && hit.chain === 0, hit);

  const punch = await page.evaluate(() => {
    const w = window.game.world, pl = w.player;
    window.__begin(1);
    const p1 = window.__punch();                 // the first link: a boost through a crow
    const then = window.__pogos(1)[0];           // the second: come down on one
    const p3 = window.__punch();                 // the third: the boost again
    return { p1, then, p3, ...window.__said() };
  });
  check('the boost through a creature is a link: the first gives its three suns and no charge, a pogo after it is the second link, a boost after that the third (its three suns and the chain\'s two, half a charge back)', punch.p1.beaten && punch.p1.chain === 1 && punch.p1.suns === 3 && punch.p1.boost === 0 && punch.then.chain === 2 && punch.then.suns === 1 && punch.then.boost === 1 && punch.p3.chain === 3 && punch.p3.suns === 5 && punch.p3.boost === 0.5, punch);

  // a creature is a link once: the world asked twice about the same one
  const once = await page.evaluate(async () => {
    const E = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player;
    window.__begin(0);
    const c = new E.Crow(pl.x, pl.y - 100, 1, 0, 0);
    const first = w.chained(pl, c, false), b1 = pl.boost;
    const again = w.chained(pl, c, false), punched = w.chained(pl, c, true);
    pl.stomp(c);
    const d = new E.Crow(pl.x, pl.y - 100, 1, 0, 0), next = w.chained(pl, d, false);
    return { first, again, punched, chain: pl.chain, b1, boost: pl.boost, vy: Math.round(pl.vy), next, ...window.__said() };
  });
  check('a creature is a link once: come down on again (a flock\'s backs, a broom that gets up) it is a pogo as it was, and the chain neither grows nor ends', once.first === 1 && once.again === 0 && once.punched === 0 && once.b1 === 0.5 && once.vy === 1500 && once.next === 2 && once.boost === 1.5 && once.notes.join() === '2', once);

  const old = await page.evaluate(() => {
    const F = window.__FLOW, rule = F.chain, o = {};
    F.chain = null;
    window.__begin(0); o.off = window.__pogos(2).map((l) => ({ chain: l.chain, vy: l.vy, boost: l.boost, suns: l.suns })); o.offSaid = window.__said();
    F.chain = rule; F.on = false;
    window.__begin(0); o.flowOff = window.__pogos(2).map((l) => ({ chain: l.chain, vy: l.vy, boost: l.boost, suns: l.suns })); o.flow = window.game.world.flow;
    F.on = true;
    return o;
  });
  const plain = (l) => l.chain === 0 && l.boost === 0 && l.suns === 0 && l.vy >= 1480 && l.vy <= 1500;
  check('by the old rules (FLOW.chain off, FLOW.on false) a pogo is what it was: 1500 px/s, no boost back, no count, no word', old.off.every(plain) && old.flowOff.every(plain) && old.flow === false && !old.offSaid.notes.length && !old.offSaid.toasts.length, old);
  await page.close();
}

// --- a tower's stage has no chains ---
{
  const page = await open('tower=2');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const tower = await page.evaluate(async () => {
    const E = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player;
    const c = new E.Crow(pl.x, pl.y - 100, 1, 0, 0);
    const b0 = pl.boost = 1;
    c.stomped(w); pl.stomp(c);
    return { route: !!w.route, flow: w.flow, chain: pl.chain, vy: Math.round(pl.vy), boost: pl.boost - b0 };
  });
  check('a tower\'s stages have no chains: a pogo is as it was', tower.route && tower.flow === false && tower.chain === 0 && tower.vy === 1500 && tower.boost === 0, tower);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
