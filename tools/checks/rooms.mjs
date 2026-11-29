// The rooms above the belfry (web/src/rooms.js): the greenhouse, the bath, the kitchen, the parlour, the potion room,
// the observatory.
//   node tools/checks/rooms.mjs        (needs tools/serve.py running)
// Each room is drawn at a height of the endless tower where another floor would be (?room=), with its own thing on the
// chain, its spring (at rest and pressed) and a ledge with something hanging under it, lit and with the lights out;
// the endless tower has each at its own height and says its name there; in stages the themes that name a room are
// climbed as that room, whatever the floor at their height. No error in the page, and a picture of each.
import { launch, GAME, OUT } from './lib.mjs';
const ROOMS = { greenhouse: 'the greenhouse', bath: 'the bath', kitchen: 'the kitchen', parlour: 'the parlour', potions: 'the potion room', observatory: 'the observatory' };
const AT = { greenhouse: 600, bath: 750, kitchen: 900, parlour: 1050, potions: 1200, observatory: 1350 };      // a height inside each room's floor of the endless tower
const CLAD = ['bath', 'parlour'];      // the light rooms: their wall is clad (tiles, panelling)
let failed = 0;
const ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) failed++; };
const browser = await launch();
async function open(query) {
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: +(process.env.DSF || 1) });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.goto(`${GAME}/?fx=off&${query}`);
  await page.waitForFunction(() => window.game && window.game.mode === 'title', null, { timeout: 30000 });
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 15000 });
  await page.waitForTimeout(700);
  return page;
}
// What the world draws for a chandelier, a bell and a ledge of this room, put before the prince and held still.
const stage = (page, opts) => page.evaluate(async ({ pressed, unlit }) => {
  const { Platform } = await import('/src/platforms.js');
  const w = window.game.world, y0 = w.cam.y + 420;
  w.enemies.length = 0; w.pickups.length = 0; w.toasts.length = 0;
  w.platforms = w.platforms.filter((p) => p.kind === 'ground');
  const bell = new Platform('bell', y0 + 40); if (pressed) bell.squash = 1;
  w.platforms.push(bell, new Platform('chandelier', y0 + 330, { unlit }), new Platform('branchL', y0 + 200, { style: 4, variant: 5 }), new Platform('branchR', y0 + 160, { style: 4, variant: 3, len: 'long' }));
  w.player.x = -150; w.player.y = y0 - 250; w.player.vy = 0;
  window.game.update = () => {};
  const R = w.roomOf(bell);
  const clad = R && w.art[R.key].cladding;
  return { room: R && R.key, zone: w.level.zone(bell.y).name, lamp: !!(R && w.art[R.key].lamp.length === 3), spring: !!(R && w.art[R.key].spring.length === 2), under: !!(R && w.art[R.key].under), clad: !!(clad && clad.side.length && clad.mid && clad.sill && clad.arch) };
}, opts);

for (const [key, name] of Object.entries(ROOMS)) {
  // the room at a height where the library is
  let page = await open(`place=inside&at=300&room=${key}`);
  const a = await stage(page, { pressed: false, unlit: false });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/room_${key}.png` });
  ok(a.room === key && a.zone === name && a.lamp && a.spring && a.under, `?room=${key}: ${name} at 300 m, with its lamp, its spring and what hangs under a ledge`);
  ok(a.clad === CLAD.includes(key), CLAD.includes(key) ? `${key}: its wall is clad` : `${key}: the tower's stone`);
  ok(page.errors.length === 0, `${key}: no error in the page${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await page.close();
  // the spring pressed, the lamp out
  page = await open(`place=inside&at=300&room=${key}`);
  await stage(page, { pressed: true, unlit: true });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/room_${key}_pressed.png` });
  ok(page.errors.length === 0, `${key}, the spring pressed and the lamp out: no error in the page${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await page.close();
  // the endless tower has it at its own height, and says so; the lights out in it
  page = await open(`place=inside&at=${AT[key]}&spawn=dark`);
  const b = await page.evaluate(() => { const w = window.game.world; return { zone: w.level.zone(w.player.maxY).name, said: w.floorName, room: w.level.room }; });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/room_${key}_endless.png` });
  ok(b.zone === name && b.room === null, `the endless tower at ${AT[key]} m is ${name}`);
  ok(page.errors.length === 0, `${key} in the endless tower, the lights going out: no error in the page${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await page.close();
}
// A piece's name is one room's, and none of the tower's own (interior.js draws those first).
{
  const page = await open('place=inside&at=300');
  const clash = await page.evaluate(async () => {
    const { ROOM_PIECES, ROOM_SMALLS } = await import('/src/rooms.js');
    const own = new Set([...(await (await fetch('/src/interior.js')).text()).matchAll(/d\.kind === '(\w+)'/g)].map((m) => m[1]));
    return [...Object.keys(ROOM_PIECES), ...Object.keys(ROOM_SMALLS)].filter((k) => own.has(k));
  });
  ok(clash.length === 0, `no room has a piece by a name of the tower's own${clash.length ? ': ' + clash.join(', ') : ''}`);
  await page.close();
}
// Below the belfry's end the tower is the tower it was.
{
  const page = await open('place=inside&at=450');
  const z = await page.evaluate(() => { const w = window.game.world; return { zone: w.level.zone(w.player.maxY).name, room: w.roomOf({ y: w.player.maxY }) }; });
  ok(z.zone === 'the belfry' && z.room === null, 'at 450 m the endless tower is the belfry, with the tower\'s own chandeliers and bells');
  await page.close();
}
// In stages: every theme that names a room is that room at its own height.
{
  const page = await open('stage=2');
  const themes = await page.evaluate(async () => { const { STAGES, stageAt } = await import('/src/stages.js'); const out = []; for (let n = 0; n < STAGES.route.length + STAGES.loop.length; n++) { const st = stageAt(STAGES, n); if (st.room) out.push([n + 1, st.key, st.room, st.name, st.at]); } return out; });
  await page.close();
  const seen = new Set();
  for (const [n, key, room, name, at] of themes) {
    if (seen.has(key)) continue;
    seen.add(key);
    const p = await open(`stage=${n}&dev=1`);
    const s = await p.evaluate(() => { const w = window.game.world; return { zone: w.level.zone(w.player.maxY).name, room: w.level.room, place: w.place.name, at: Math.round(w.player.maxY / 100) }; });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `${OUT}/room_stage_${key}.png` });
    ok(s.place === 'inside' && s.room === room && s.zone === name && Math.abs(s.at - at) < 12, `stage ${n} (${key}) is ${name}, climbed at ${at} m`);
    ok(p.errors.length === 0, `stage ${n}: no error in the page${p.errors.length ? ': ' + p.errors.join(' | ') : ''}`);
    await p.close();
  }
  ok(seen.size === Object.keys(ROOMS).length, 'every room is a theme of its own');
}
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all ok');
process.exit(failed ? 1 : 0);
