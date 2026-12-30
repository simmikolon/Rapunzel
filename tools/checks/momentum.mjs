// His momentum in the endless tower (web/src/flow.js `momentum`; player.js swing, jumpVy, apexY; world.js onMomentum,
// drawMiddles), in the browser, the world stepped by hand with one branch at a time put under the prince. A landing in
// the middle of something higher than the last thing gives him a step (four at the most), and each makes his next
// bounce higher: 6.5 to 10 m. Beside the middle he keeps what he has, a bounce in place or a hit takes all of it. What is
// no higher counts for nothing, a head throws him with it, a bow and the boost as ever, the golden spring does not add
// to it. None in a tower's stage, in the witch's games, by `?momentum=0` or with FLOW.momentum null: 1650 px/s then.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
const near = (a, b, d = 2) => Math.abs(a - b) <= d;
const stage = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  return page.evaluate(async () => {
    const { FLOW } = await import('/src/flow.js'), { Platform, KIND } = await import('/src/platforms.js'), P = await import('/src/player.js'), E = await import('/src/enemies.js');
    window.game.update = () => {};
    const w = window.game.world, pl = w.player;
    w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity; w.nextWitchY = Infinity;
    Object.assign(window, { FLOW, P, E });
    let notes = [], toasts = [];
    const swing = w.audio.swing.bind(w.audio), toast = w.toast.bind(w);
    w.audio.swing = (n, full) => { notes.push(full ? n + '!' : n); swing(n, full); }; w.toast = (t, c, l) => { toasts.push(t); toast(t, c, l); };
    window.__said = () => ({ notes: notes.slice(), toasts: toasts.filter((t) => /middle|swing/i.test(t)) });
    window.__begin = () => { notes = []; toasts = []; w.swingSaid = 0; pl.endSwing(); pl.power = null; pl.salto = null; pl.flip = 0; pl.hearts = 3; pl.invuln = 0; pl.shield = 0; pl.chain = 0; pl.x = 0; window.__y = pl.y + 400; };
    // he comes down on a branch (or `kind`) `up` px over the last one, `off` of the middle's half width beside its middle; the speed he leaves it with
    window.__land = (off = 0, up = 300, kind = 'branchL', same = null) => {
      const y = same ? same.y : (window.__y += up), M = FLOW.momentum || { mid: 0.45, least: 28, most: 52 };
      w.cam.y = y - 500; w.cam.target = w.cam.maxY = w.cam.y;
      const f = (KIND[kind] || {}).layer, p = same || new Platform(kind, y, f ? { ly: Platform.worldToLayer(y, f, w.cam.y) } : {});      // (what hangs on the tower goes by the camera)
      p.update(0, w.time, (ly) => w.bg.braidX(ly, w.time), w.cam);
      pl.x = p.x + off * P.middleOf(p, M); pl.vx = 0; pl.y = pl.prevY = p.y + 6; pl.vy = -300; pl.setState('falling');
      w.platforms = [p]; w.enemies = []; w.pickups.length = 0; w.fields.length = 0;
      let k = 0; while (pl.vy <= 0 && k++ < 120) { w.platforms = [p]; w.enemies = []; w.pickups.length = 0; w.update(1 / 120); }
      return { steps: pl.momentum, vy: Math.round(pl.vy + 2100 / 120), salto: !!pl.salto, p };
    };
    window.__o = ({ steps, vy, salto }) => [steps, vy, salto];
    return { rule: FLOW.momentum, has: !!w.momentum };
  });
};
{
  const page = await open('at=150&weather=clear');
  const st = await stage(page), M = st.rule, vy = (n, v = 1650) => v * (1 + M.gain * n);
  check('the endless tower has it: four steps, 10 m with all of them', st.has && M.steps === 4 && near(vy(4) ** 2 / 4200, 1000, 40), st);
  const up = await page.evaluate(() => { __begin(); const l = [0, 0.8, -0.8, 0, 0].map((o) => __o(__land(o))); return { l, ...__said() }; });
  check('in the middle, or as far beside it as the line reaches: a step each, up to four, and each bounce higher', up.l.map((l) => l[0]).join() === '1,2,3,4,4' && up.l.every((l) => near(l[1], vy(l[0]))), up.l);
  check('a note for each step, the last with its octave; two words in a round; a somersault with all four', up.notes.join() === '1,2,3,4!' && up.toasts.length === 2 && up.l.map((l) => l[2]).join() === 'false,false,false,true,true', up);
  const miss = await page.evaluate(() => { __begin(); __land(); __land(); __land(); return [1.3, 1.3, 0].map((o) => __o(__land(o))); });
  check('beside the middle he keeps what he has, in it again one more', miss.map((l) => l[0]).join() === '3,3,4' && miss.every((l) => near(l[1], vy(l[0]))), miss);
  const place = await page.evaluate(() => { __begin(); __land(); const l = __land(); const again = __land(0, 0, '', l.p); __land(); __land(); const flat = __land(0, 10, 'branchR'), low = __land(0, -200, 'branchR'); return [l, again, flat, low].map(__o); });
  check('a bounce in place takes all of it; what is no higher than the last thing gives and takes nothing', place.map((l) => l[0]).join() === '2,0,2,2' && near(place[1][1], 1650), place);
  const kinds = await page.evaluate(() => { const o = {}; for (const [k, d] of [['ribbon'], ['bow'], ['balcony'], ['cloud']]) { __begin(); __land(); __land(); o[k] = __o(__land(0, 300, k)); } return o; });
  check('a ribbon, a balcony, a cloud as a branch; a bow throws him as ever', kinds.ribbon[0] === 3 && near(kinds.ribbon[1], vy(3)) && near(kinds.balcony[1], vy(3)) && near(kinds.cloud[1], vy(3)) && near(kinds.bow[1], 2650), kinds);
  const rest = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, o = {}, full = () => { __begin(); for (let i = 0; i < 4; i++) __land(); };
    full(); pl.stomp(new E.Crow(pl.x, pl.y - 100, 1, 0, 0)); o.head = [pl.momentum, Math.round(pl.vy)];
    full(); pl.power = 'spring'; pl.powerT = pl.powerMax = 5; o.spring = Math.round(pl.jumpVy(1650)); pl.power = null;
    full(); pl.vy = 0; pl.boost = 3; pl.boostCooldown = 0; pl.tryBoost(); o.boost = Math.round(pl.vy);
    full(); pl.shield = 0; pl.hit(new E.Crow(pl.x, pl.y, 1, 0, 0)); o.hit = [pl.hearts, pl.momentum];
    full(); pl.invuln = 0; pl.prick(new E.Crow(pl.x, pl.y, 1, 0, 0)); o.prick = [pl.hearts, pl.momentum];
    full(); pl.invuln = 0; pl.revive(); o.fairy = pl.momentum;
    full(); pl.be('frog'); o.frog = pl.momentum; pl.be('prince'); o.back = pl.momentum;
    full(); w.vault = { top: 1e9 }; o.treasury = [pl.momentum, Math.round(pl.jumpVy(1650))]; w.vault = null; o.after = Math.round(pl.jumpVy(1650));
    full(); w.spell = { S: { refill: 0 } }; o.spell = Math.round(pl.jumpVy(1650)); w.spell = null;
    return o;
  });
  check('a head throws him with it, the golden spring does not add to it, the boost is as ever', rest.head[0] === 4 && near(rest.head[1], vy(4, 1500)) && near(rest.spring, 2063, 3) && rest.boost === 1500, rest);
  check('a hit ends it, a thorn too, the good fairy brings him back without, and whoever climbs after a spell begins without', rest.hit.join() === '2,0' && rest.prick.join() === '2,0' && rest.fairy === 0 && rest.frog === 0 && rest.back === 0, rest);
  check('in a treasury it waits, in the witch\'s games there is none', rest.treasury.join() === '4,1650' && near(rest.after, vy(4)) && rest.spell === 1650, rest);
  // the golden lines: on what the bounce he is in gets him over, and on nothing else
  const lines = await page.evaluate(async () => {
    const { SWING_FX } = await import('/src/powerups.js'), { Platform } = await import('/src/platforms.js');
    const w = window.game.world, pl = w.player, out = {};
    for (const n of [0, 4]) {
      __begin(); for (let i = 0; i < n; i++) __land(); if (!n) __land(1.3);
      const y = pl.swungY, at = [200, 600, 700, 950, 1100].map((d) => new Platform('branchR', y + d)), hit = [];
      const g = { rect: (x, yy, ww, hh, c) => { if (hh === 4 && ww > 8 && (c === SWING_FX.line)) hit.push(Math.round((w.cam.sy(y) - yy) / 10) * 10); } };
      w.drawMiddles(g, at, null); out[n] = hit;
    }
    return out;
  });
  check('a line on what he gets over: 2 and 6 m above with no momentum, up to 9.5 m with all of it, never on what is out of reach', lines[0].join() === '200,600' && lines[4].join() === '200,600,700,950', lines);
  const off = await page.evaluate(() => { const r = FLOW.momentum; FLOW.momentum = null; __begin(); const a = [__land(), __land()].map(__o); FLOW.momentum = r; FLOW.on = false; __begin(); const b = [__land(), __land()].map(__o); FLOW.on = true; return { a, b, ...__said() }; });
  check('with FLOW.momentum null, or without the flow, every bounce is 1650 px/s and nothing is said', [...off.a, ...off.b].every((l) => l[0] === 0 && near(l[1], 1650)) && !off.notes.length && !off.toasts.length, off);
  await page.screenshot({ path: `${OUT}/momentum.png` });
  await page.close();
}
{
  const page = await open('at=150&momentum=0'); const st = await stage(page);
  check('?momentum=0 is a visit without it', st.rule === null && !st.has, st); await page.close();
}
{
  const page = await open('tower=2'); await page.keyboard.press('Space'); await page.waitForTimeout(300);
  const t = await page.evaluate(() => { const w = window.game.world; return { flow: w.flow, has: !!w.momentum }; });
  check('a tower\'s stages have none', !t.flow && !t.has, t); await page.close();
}
await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
