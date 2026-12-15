// The imp (web/src/enemies.js Imp, Flask), in the browser, the world stepped by hand. With ?spawn=imp he sits on
// the next free branch above the prince, at the trunk's end of it, facing the room. The prince in his sight, he
// winds up (a "!", it is said), and lobs one of the witch's potion flasks in an arc to where the prince is at that
// moment: it comes down there within a second and bursts. A prince who has stayed is hit (a heart), one who has
// moved is not; the boost's shield bursts it for nothing; under the cloak the imp sees nobody. He throws one at
// a time, and needs some seconds for the next. On its way up it is harmless (one who bounces up through it is
// not hit), on its way down it hits. He himself is nothing to touch; a pogo on his cap knocks him off
// his seat, and so does the boost (three suns). Above the trees he sits on a balcony's rail. And the rule: none on
// the forest floor, some in the deep forest, more above it, none inside; always alone on a healthy branch that
// is long enough or on a sound balcony. Pictures.
import { launch, GAME, OUT } from './lib.mjs';
const browser = await launch();
const errors = [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${JSON.stringify(info)}`); };
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=${process.env.FX || 'off'}&story=0&prologue=0&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return page;
};
// A round with him above the start; the game's own clock stopped, nobody else about, the prince waiting in the air
// where he is put (`__at(dx, dy)`: his middle, from the imp's seat; out of sight to begin with).
const start = async (page) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.evaluate(async () => {
    const w = window.game.world, pl = w.player;
    window.game.update = () => {};
    const { spawnNear } = await import('/src/dev.js');
    w.level.nextPowerY = 1e9;
    w.pickups.length = 0; w.enemies.length = 0; w.toasts.length = 0; w.impSaid = false;
    spawnNear(w, 'imp');
    const e = w.enemies.find((q) => q.kind === 'imp');
    window.__i = e;
    const mine = (q) => q === e || q.kind === 'flask';
    window.__flasks = () => w.enemies.filter((q) => q.kind === 'flask' && q.alive);
    window.__state = () => ({ state: e.state, dead: e.dead, flasks: window.__flasks().length, hearts: pl.hearts, suns: w.suns, stomps: w.stomps });
    window.__step = (s) => { for (let t = 0; t < s; t += 1 / 120) { w.update(1 / 120); w.enemies = w.enemies.filter(mine); w.pickups.length = 0; } return window.__state(); };
    window.__at = (dx, dy) => { pl.frozen = true; pl.landedOn = null; pl.invuln = 0; pl.vx = 0; pl.x = e.x + dx; pl.y = e.platform.y + e.seat + dy - 110; pl.prevY = pl.y; };
    window.__free = () => { pl.frozen = false; pl.vy = 0; pl.setState('jumping'); };      // (he can be touched; the check holds him where he is)
    window.__at(e.dir * 620, 60);
    window.__step(0.1);
  });
};
const shot = async (page, name) => { await page.waitForTimeout(160); await page.screenshot({ path: `${OUT}/imp_${name}.png` }); };

{
  const page = await open('at=260&spawn=imp');
  await start(page);
  const sit = await page.evaluate(() => { const e = window.__i, b = e.platform; const s = window.__step(2); return { ...s, kind: b.kind, len: b.len, dry: b.dry, atTrunk: Math.abs(e.x - (b.x - b.def.dir * (b.boxW / 2 - 34))) < 1, faces: e.dir === b.def.dir, on: Math.abs(e.y - (b.y + 26)) < 1 }; });
  check('he sits at the trunk\'s end of a healthy branch, facing the room, and throws at nobody he does not see', sit.state === 'sit' && sit.flasks === 0 && !sit.dry && (sit.len === 'long' || sit.len === 'normal') && sit.atTrunk && sit.faces && sit.on, sit);
  await shot(page, '1_sit');
  const cloak = await page.evaluate(() => { const pl = window.game.world.player, e = window.__i; window.__at(e.dir * 200, 80); let s; for (let i = 0; i < 120; i++) { pl.power = 'cloak'; pl.powerT = 9; s = window.__step(1 / 120); } const puzzled = e.puzzled; pl.power = null; window.__at(e.dir * 620, 60); window.__step(0.1); return { ...s, puzzled }; });
  check('under the cloak he sees nobody', cloak.state === 'sit' && cloak.flasks === 0 && cloak.puzzled, cloak);
  const near = await page.evaluate(() => { const e = window.__i; e.rest = 0; window.__at(e.dir * 90, 60); const a = window.__step(1.5); window.__at(e.dir * 620, 60); window.__step(0.1); return a; });
  check('at one who is right by him he does not throw', near.state === 'sit' && near.flasks === 0, near);
  const wind = await page.evaluate(() => { const e = window.__i; e.rest = 0; window.__at(e.dir * 220, 60); const a = window.__step(0.1), said = window.game.world.toasts.map((t) => t.text); const b = window.__step(0.3); return { a, b, said }; });
  check('the prince in his sight: he winds up, and it is said what he does; nothing in the air yet', wind.a.state === 'wind' && wind.b.state === 'wind' && wind.b.flasks === 0 && wind.said.some((t) => /imp/i.test(t)), wind);
  await shot(page, '2_wind');
  // the throw: where it comes down, and that a prince who has stayed is hit
  const thrown = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__i;
    let t = 0; while (!window.__flasks().length && t < 1) { window.__step(1 / 120); t += 1 / 120; }
    const f = window.__flasks()[0], aim = { x: pl.x, y: pl.y + 110 }, from = { x: f.x, y: f.y };
    window.__free();
    let top = -1e9, air = 0; const hearts = pl.hearts;
    while (f.alive && air < 3) { pl.x = aim.x; pl.y = aim.y - 110; pl.vy = 0; pl.prevY = pl.y; w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e || q.kind === 'flask'); air += 1 / 120; top = Math.max(top, f.y); }
    return { wound: +t.toFixed(2), air: +air.toFixed(2), arc: Math.round(top - Math.max(from.y, aim.y)), miss: Math.round(Math.hypot(f.x - aim.x, f.y - aim.y)), hearts: [hearts, pl.hearts], state: e.state };
  });
  check('after 0.55 s the flask leaves his hand, goes up high over them both and comes down where the prince was after a good second: one who stayed is hit', thrown.wound > 0.1 && thrown.wound < 0.2 && thrown.air > 0.9 && thrown.air < 1.3 && thrown.arc > 120 && thrown.miss < 130 && thrown.hearts[1] === thrown.hearts[0] - 1, thrown);
  const rest = await page.evaluate(() => { const e = window.__i; window.__at(e.dir * 220, 60); let t = 0; while (e.state !== 'wind' && t < 6) { window.__step(1 / 120); t += 1 / 120; } return { t: +t.toFixed(2), flasks: window.__flasks().length }; });
  check('he needs some seconds for the next one', rest.t > 2 && rest.t < 5.2 && rest.flasks === 0, rest);
  // one who moves is not hit, and it bursts where he was
  const moved = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__i;
    let t = 0; while (!window.__flasks().length && t < 1) { window.__step(1 / 120); t += 1 / 120; }
    const f = window.__flasks()[0], aim = { x: pl.x, y: pl.y + 110 }, hearts = pl.hearts; let max = 0, n = 0;
    window.__at(e.dir * 220 + e.dir * 150, 260);
    window.__step(0.6);
    return { hearts: [hearts, pl.hearts], alive: f.alive, one: window.__flasks().length };
  });
  await shot(page, '3_flask');
  const burst = await page.evaluate(() => { const f = window.__flasks()[0]; window.__step(0.9); return { gone: !f || !f.alive, hearts: window.game.world.player.hearts }; });
  check('one who has moved is not hit: it bursts where he was, and there is only ever one in the air', moved.hearts[0] === moved.hearts[1] && moved.alive && moved.one === 1 && burst.gone && burst.hearts === moved.hearts[1], { moved, burst });
  // on its way up it is harmless (and dull): one who bounces up through it is not hit; once armed it is (and glows)
  const up = await page.evaluate(async () => {
    const { IMP } = await import('/src/enemies.js');
    const w = window.game.world, pl = w.player, e = window.__i;
    e.rest = 0; e.state = 'sit'; window.__at(e.dir * 220, 60);
    let t = 0; while (!window.__flasks().length && t < 6) { window.__step(1 / 120); t += 1 / 120; }
    const f = window.__flasks()[0], hearts = pl.hearts;
    window.__free(); pl.invuln = 0;
    const on = () => { pl.x = f.x; pl.y = f.y - 60; pl.vy = 400; pl.prevY = pl.y - 3; w.update(1 / 120); w.enemies = w.enemies.filter((q) => q === e || q.kind === 'flask'); };
    while (f.alive && f.t < IMP.armed - 0.02) on();
    const through = { alive: f.alive, hearts: pl.hearts, rising: f.vy > 0 || f.t < 0.5 };
    let n = 0; while (f.alive && n++ < 60) on();
    const r = { armed: IMP.armed, through, hearts: [hearts, pl.hearts], burst: !f.alive };
    pl.invuln = 0; window.__at(e.dir * 620, 60); window.__step(0.1);
    return r;
  });
  check('on its way up the flask is harmless: one who bounces up through it is not hit; on its way down it hits', up.through.alive && up.through.hearts === up.hearts[0] && up.burst && up.hearts[1] === up.hearts[0] - 1, up);
  // the boost's shield bursts it for nothing
  const shield = await page.evaluate(() => {
    const w = window.game.world, pl = w.player, e = window.__i;
    e.rest = 0; e.state = 'sit'; window.__at(e.dir * 220, 60);
    let t = 0; while (!window.__flasks().length && t < 2) { window.__step(1 / 120); t += 1 / 120; }
    const f = window.__flasks()[0], was = window.__state(), x = pl.x, y = pl.y;
    window.__free();
    let air = 0; while (f.alive && air < 3) { pl.shield = 1; pl.x = x; pl.y = y; pl.vy = 0; pl.prevY = y; w.update(1 / 120); air += 1 / 120; }
    pl.shield = 0; window.__at(e.dir * 620, 60);
    return { was, now: window.__state(), air: +air.toFixed(2) };
  });
  check('the boost\'s shield bursts a flask for nothing: no heart, no suns', shield.now.hearts === shield.was.hearts && shield.now.suns === shield.was.suns && shield.air < 1.4, shield);
  const touch = await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__i, was = pl.hearts; e.rest = 9; window.__free(); pl.invuln = 0; for (let n = 0; n < 30; n++) { pl.x = e.x + e.dir * 30; pl.y = e.y - 60; pl.prevY = pl.y; pl.vy = 100; w.update(1 / 120); } window.__at(e.dir * 620, 60); return { hearts: [was, pl.hearts], dead: e.dead }; });
  check('he himself is nothing to touch', touch.hearts[1] === touch.hearts[0] && !touch.dead, touch);
  const pogo = await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__i, was = window.__state(); window.__free(); pl.invuln = 0; pl.setState('falling'); let n = 0; while (!e.dead && n++ < 30) { pl.x = e.x; pl.y = e.y + 6; pl.prevY = pl.y + 4; pl.vy = -300; w.update(1 / 120); } return { was, now: window.__state(), up: pl.vy > 0 }; });
  await page.evaluate(() => { const w = window.game.world; for (let i = 0; i < 14; i++) w.update(1 / 120); });
  await shot(page, '4_down');
  check('a pogo on his cap knocks him off his seat', pogo.now.dead && pogo.up && pogo.now.stomps === pogo.was.stomps + 1 && pogo.now.hearts === pogo.was.hearts, pogo);
  await page.close();
}
{
  const page = await open('at=260&spawn=imp');
  await start(page);
  const punch = await page.evaluate(() => { const w = window.game.world, pl = w.player, e = window.__i, was = window.__state(); e.rest = 9; window.__free(); let n = 0; while (!e.dead && n++ < 30) { pl.shield = 1; pl.x = e.x; pl.y = e.y - 150; pl.prevY = pl.y - 4; pl.vy = 300; w.update(1 / 120); } return { was, now: window.__state() }; });
  check('the boost knocks him off too: three suns', punch.now.dead && punch.now.suns === punch.was.suns + 3 && punch.now.hearts === punch.was.hearts, punch);
  await page.close();
}
{
  const page = await open('at=1700&spawn=imp');      // (the endless tower's trees end at 1605 m: journey.js)
  await start(page);
  const sky = await page.evaluate(() => { const e = window.__i, b = e.platform; e.rest = 0; window.__at(e.dir * 200, 40); const s = window.__step(0.9); return { kind: b.kind, dry: !!b.dry, onRail: Math.abs(e.y - (b.y + 72 + 26)) < 1, outer: (e.x - b.x) * (b.side === 'L' ? -1 : 1) > 40, faces: e.dir === (b.side === 'L' ? 1 : -1), threw: s.flasks === 1 || s.state === 'thrown' }; });
  await shot(page, '5_balcony');
  check('above the trees he sits on the outer end of a sound balcony\'s rail, faces the room and throws from there', sky.kind === 'balcony' && !sky.dry && sky.onRail && sky.outer && sky.faces && sky.threw, sky);
  await page.close();
}

// --- the rule ---
// (its own rule, by which the towers' stages go: the endless tower's casts, flow.js, say on top of it in which
// stretch it is met, and cast.mjs goes through those; `flow=0` is the tower without them)
{
  const page = await open('place=outside&flow=0');
  const plan = await page.evaluate(() => {
    const w = window.game.world, bands = { floor: 0, deep: 0, windows: 0, sky: 0 }, seats = { branch: 0, balcony: 0 }, bad = [];
    w.level.gates = false;
    const N = 12;
    for (let seed = 1; seed <= N; seed++) {
      w.reset(seed, 'outside');
      w.level.nextFlockY = w.level.nextCutY = Infinity;      // (built ahead of a prince who is not there, their plans would never be done)
      for (let y = 2000; y <= 70000; y += 2000) w.level.generateUpTo(y);
      for (const e of w.enemies.filter((q) => q.kind === 'imp')) {
        const b = e.platform, m = e.y / 100;
        bands[m < 120 ? 'floor' : m < 250 ? 'deep' : m < 400 ? 'windows' : 'sky']++;
        seats[b.kind === 'balcony' ? 'balcony' : 'branch']++;
        if (b.dry || (b.kind !== 'balcony' && b.len !== 'normal' && b.len !== 'long') || w.enemies.some((q) => q !== e && q.platform === b)) bad.push({ seed, m: Math.round(m), kind: b.kind, len: b.len });
      }
    }
    w.reset(1, 'inside'); w.level.generateUpTo(60000);
    const inside = w.enemies.filter((e) => e.kind === 'imp').length;
    w.level.gates = true; w.reset(1, 'outside');
    return { per100m: { floor: +(bands.floor / N / 1.2).toFixed(2), deep: +(bands.deep / N / 1.3).toFixed(2), windows: +(bands.windows / N / 1.5).toFixed(2), sky: +(bands.sky / N / 3).toFixed(2) }, seats, bad, inside };
  });
  const r = plan.per100m;
  check('none on the forest floor, some in the deep forest, more at the windows, some above the trees (on balconies), none inside; each alone on a sound seat',
    r.floor === 0 && r.deep > 0.2 && r.windows > r.deep && r.sky > 0.1 && plan.seats.balcony > 0 && plan.bad.length === 0 && plan.inside === 0, plan);
  await page.close();
}

await browser.close();
console.log(errors.length ? `PAGE ERRORS: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
console.log(failed || errors.length ? `${failed} check(s) FAILED` : 'ALL OK');
process.exit(failed || errors.length ? 1 : 0);
