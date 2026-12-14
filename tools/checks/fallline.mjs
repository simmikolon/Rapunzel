// What is out of the picture does not hold him (web/src/config.js FALL_LINE; world.js unseen, collide; updraft.js),
// in the browser, the world stepped by hand with one branch kept and the picture pinned so that the branch is `d` px
// under its bottom edge (negative: in the picture). In the picture and within the lip he lands on it as ever; more
// than the lip under the edge he falls through it (`world.onUnseen` told) and out of the picture, and that is a
// fall ('fell'); the edge that forgives does not reach down there; a squirrel down there is not come down on; by
// the old rule (`FALL_LINE.on` false) the branch holds him down there and he bounces back up. A tower's stage has
// the same rule. Then a film of frames of the same fall in a round as it is, by both rules
// (`fallline_old_*`, `fallline_new_*`, and both side by side in `fallline_film.png`).
import { launch, GAME, OUT } from './lib.mjs';
import { readFileSync } from 'fs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&music=0&tutorial=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 90000 });
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode !== 'title', null, { timeout: 6000 }).catch(() => {});
  if (await page.evaluate(() => window.game.mode === 'towers')) { await page.waitForTimeout(450); await page.keyboard.press('Space'); }
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  return page;
};

// The world stepped by hand: one healthy branch kept (and a squirrel, if asked), the picture pinned `d` px over the
// branch; the prince dropped from `from` px over it, over its middle (or `out` px past its free end).
const stage = (page) => page.evaluate(async () => {
  const { FALL_LINE } = await import('/src/config.js');
  window.game.update = () => {};
  const w = window.game.world, pl = w.player;
  w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity; w.nextWitchY = Infinity; w.started = true;
  const pf = w.platforms.filter((q) => q.landable && !q.dry && (q.kind === 'branchL' || q.kind === 'branchR' || q.kind === 'ledgeL' || q.kind === 'ledgeR') && q.y > pl.y + 200).sort((a, b) => a.y - b.y)[0];
  const free = /L$/.test(pf.kind) ? 1 : -1;
  const sq = w.enemies.find((e) => e.kind === 'squirrel');
  window.__F = FALL_LINE; window.__pf = pf;
  let unseen = [], stomps = 0, died = null;
  w.onUnseen = (p, q, held) => { unseen.push(held ? 'held' : 'passed'); };
  const stomp = w.onPlayerStomp.bind(w); w.onPlayerStomp = (p, e) => { stomps++; stomp(p, e); };
  const die = w.onPlayerDie.bind(w); w.onPlayerDie = (p, cause) => { died = cause; die(p, cause); };
  window.__drop = (d, { out = null, from = 300, squirrel = false, vy = -200 } = {}) => {
    unseen = []; stomps = 0; died = null;
    const camY = pf.y + d;
    w.over = false; w.overT = 0; pl.alive = true; pl.deathCause = null; pl.frozen = false; pl.landedOn = null; pl.carried = null; pl.heldBy = null; pl.invuln = 0; pl.shield = 0; pl.power = null; pl.hearts = 3;
    pl.x = out == null ? (pf.left + pf.right) / 2 : (free > 0 ? pf.right : pf.left) + free * (out + pl.bodyW / 2);
    pl.y = pf.y + from; pl.prevY = pl.y; pl.vx = 0; pl.vy = vy; pl.setState('falling');
    const keep = () => {
      w.pickups.length = 0; w.fields.length = 0; w.platforms = [pf];
      w.enemies = squirrel && sq ? [sq] : [];
      if (squirrel && sq) { sq.x = (pf.left + pf.right) / 2; sq.y = pf.y; sq.vx = 0; }
      w.cam.y = camY; w.cam.target = camY; w.cam.maxY = camY;
    };
    if (squirrel && sq) { sq.alive = true; sq.dead = false; sq.hurtful = true; }
    keep();
    let k = 0, landed = false, low = Infinity;
    while (k++ < 300) {
      w.update(1 / 120); keep();
      low = Math.min(low, pl.y);
      if (pl.landedOn) landed = true;
      if (!pl.alive || (landed && pl.vy > 0 && pl.y > pf.y + 100)) break;
    }
    return { d, landed, back: landed && pl.vy > 0, unseen: unseen.slice(), stomps, died, under: Math.round(pf.y - low), sq: !!sq };
  };
  return { kind: pf.kind, lip: FALL_LINE.lip, on: FALL_LINE.on, route: !!w.route, flow: w.flow };
});

// --- the endless tower, outside ---
// (a fall brings the good fairy, who has him then: each drop that ends in one has a page of its own)
const endless = async (fn, arg) => { const page = await open('at=150&spawn=squirrel'); const st = await stage(page); const r = await page.evaluate(fn, { L: st.lip, arg }); await page.close(); return { st, r }; };
{
  const { st, r } = await endless(({ L }) => {
    const o = { seen: window.__drop(-60), edge: window.__drop(0), lip: window.__drop(L - 4), edgeSeen: window.__drop(-200, { out: 8 }), sqSeen: window.__drop(-200, { squirrel: true, from: 360 }) };
    window.__F.on = false; o.oldUnder = window.__drop(60); o.oldDeep = window.__drop(150); window.__F.on = true;
    return o;
  });
  const L = st.lip;
  check('the rule is on, with a lip of a few px', st.on === true && L > 0 && L <= 40, st);
  check('in the picture he lands on it and bounces up', r.seen.landed && r.seen.back && !r.seen.died && r.seen.unseen.length === 0, r.seen);
  check('at the very edge, and within the lip, he lands on it (told: held)', r.edge.landed && r.lip.landed && r.lip.back && r.lip.unseen[0] === 'held', { edge: r.edge, lip: r.lip });
  check('the edge that forgives forgives in the picture', r.edgeSeen.landed, r.edgeSeen);
  check('a squirrel in the picture is come down on', r.sqSeen.sq && r.sqSeen.stomps === 1, r.sqSeen);
  check('by the old rule a branch under the edge held him and he came back up', r.oldUnder.landed && r.oldUnder.back && r.oldUnder.unseen[0] === 'held' && r.oldDeep.landed && r.oldDeep.back, { under: r.oldUnder, deep: r.oldDeep });
  const under = (await endless(({ L }) => window.__drop(L + 8))).r;
  check('more than the lip under the edge he falls through it (told: passed) and out: a fall', !under.landed && under.unseen[0] === 'passed' && under.died === 'fell', under);
  const deep = (await endless(() => window.__drop(120))).r;
  check('a branch half his height under the edge: the same', !deep.landed && deep.died === 'fell', deep);
  const edge = (await endless(({ L }) => window.__drop(L + 30, { out: 8 }))).r;
  check('the edge that forgives does not reach under the edge', !edge.landed && edge.died === 'fell', edge);
  const sq = (await endless(({ L }) => window.__drop(L + 60, { squirrel: true, from: 360 }))).r;
  check('a squirrel under the edge is not come down on', sq.sq && sq.stomps === 0 && sq.died === 'fell', sq);
}

// --- a tower's stage: the same rule ---
{
  const page = await open('tower=2');
  const st = await stage(page);
  const r = await page.evaluate((L) => ({ seen: window.__drop(-60), under: window.__drop(L + 8) }), st.lip);
  check('a tower\'s stage has the same rule', st.route && r.seen.landed && !r.under.landed && r.under.died === 'fell', { st, ...r });
  await page.close();
}

// --- the film: the same fall in a round as it is, by both rules ---
// A round at 150 m; the picture pinned with a branch 90 px under its bottom edge (his feet out of sight on it, his
// head in the picture), nothing between him and it; he comes down onto it from 700 px over it, by the old rule and
// then, set back to the same place, by the new. A frame every 0.07 s. (Once the good fairy has him the picture is
// let go: she brings him back as ever.)
const FRAMES = 14;
{
  const page = await open('at=150&lives=3');
  await page.evaluate(async () => {
    const { FALL_LINE } = await import('/src/config.js');
    window.game.update = () => {};
    const w = window.game.world, pl = w.player;
    w.level.nextPowerY = 1e9; w.level.nextFlockY = Infinity; w.nextWitchY = Infinity;
    const pf = w.platforms.filter((q) => q.landable && !q.dry && (q.kind === 'branchL' || q.kind === 'branchR') && q.y > pl.y + 300 && Math.abs((q.left + q.right) / 2) < 260).sort((a, b) => a.y - b.y)[0];
    const x = (pf.left + pf.right) / 2, top = pf.y + 760;
    // nothing between him and the branch, nobody about
    w.platforms = w.platforms.filter((q) => q === pf || q.kind === 'ground' || q.y < pf.y || q.y > top || q.right < x - 60 || q.left > x + 60);
    w.enemies.length = 0; w.pickups = w.pickups.filter((k) => Math.abs(k.x - x) > 120);
    const camY = pf.y + 90;
    window.__pin = () => { if (pl.alive && !pl.carried) { w.cam.y = camY; w.cam.target = camY; w.cam.maxY = camY; } };
    window.__set = (on) => {
      FALL_LINE.on = on;
      w.enemies.length = 0; w.cam.offset = null;
      pl.frozen = false; pl.landedOn = null; pl.x = x; pl.y = pf.y + 700; pl.prevY = pl.y; pl.vx = 0; pl.vy = 0; pl.setState('falling');
      window.__pin();
    };
    window.__step = (t) => { for (let i = 0; i < Math.round(t * 120); i++) { w.update(1 / 120); window.__pin(); } return { y: Math.round(pl.y - pf.y), alive: pl.alive, carried: !!pl.carried }; };
  });
  for (const rule of ['old', 'new']) {
    await page.evaluate((on) => window.__set(on), rule === 'new');
    const track = [];
    for (let i = 0; i < FRAMES; i++) {
      await page.waitForTimeout(120);
      await page.screenshot({ path: `${OUT}/fallline_${rule}_${String(i).padStart(2, '0')}.png` });
      track.push(await page.evaluate(() => window.__step(0.07)));
    }
    console.log(`     ${rule}: feet over the branch, frame by frame ${JSON.stringify(track.map((t) => (t.alive ? t.y : 'x')))}`);
    if (rule === 'old') check('the film, by the old rule: he lands out of sight and comes back up', track.every((t) => t.alive) && Math.min(...track.map((t) => t.y)) < 60 && track[track.length - 1].y > 150, {});
    else check('the film, by the new rule: he falls through and out, a life lost', track.some((t) => !t.alive), {});
  }
  await page.close();
}
// both rows side by side, put together in the browser: the old rule above, the new below
{
  const page = await browser.newPage({ viewport: { width: 216 * FRAMES + 6 * (FRAMES - 1), height: 384 * 2 + 6 } });
  const src = (r, i) => `data:image/png;base64,${readFileSync(`${OUT}/fallline_${r}_${String(i).padStart(2, '0')}.png`).toString('base64')}`;
  const row = (r) => Array.from({ length: FRAMES }, (_, i) => `<img src="${src(r, i)}">`).join('');
  await page.setContent(`<style>body{margin:0;background:#141414;display:grid;gap:6px}div{display:flex;gap:6px}img{width:216px;height:384px}</style><div>${row('old')}</div><div>${row('new')}</div>`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/fallline_film.png` });
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
