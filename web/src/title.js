import { W, H, SAFE } from './config.js';
import { BUILD } from './build.js';
import { PAL as C } from './palette.js';
import { clamp, easeOutBack } from './util.js';
import { tagButton, ribbonButton, iconButton, speakerIcon, leaderRow, ZONES, SIGNS, SCREEN_BACK, towersLayout, signTravel, signShift, shiftZone } from './hud.js';
import { drawSign, paint, drawPlankTag } from './sign.js';
import { WORD_ADVANCE, drawWord } from './art/logo.js';
import { skyAt } from './background.js';
import { nightAlpha0 } from './altitude.js';
import { JOURNEY, SCENE, woodAt, useDetours } from './journey.js';
import { STAGES, TOWERS, towerHeight } from './stages.js';
import { FLOW } from './flow.js';
import { topAbout, detoursAbout } from './level.js';
import { WEATHER, SNOW_COLOR } from './weather.js';
import { SWAG, XMAS_LIGHTS } from './art/xmas.js';

// The title screen: a small wooden sign over the idle world where the prince
// hops on the lawn. On the sign: the name, PLAY with a line over it that
// says how far he is (his best height in the endless climb, once he has
// one; on a visit that asks for the towers the tower he is at, the seven as
// a row of marks, the stars he has), and
// under it the stats, the settings and sound. PLAY leads to the
// screen behind it (below), and that to the round. `t` is a running clock (the
// world's time, so the wave does not jump between modes). o.dy moves the
// sign, which is lowered in on its ropes when the title opens and pulled up
// again when it is left; o.alpha is there for fades. The scene behind it is
// as it is: the sign is small enough to need no dimming of it. Laid out on
// 768 x 1364 and centred on a taller screen (signShift); where things are
// on the sign follows its rows (hud.js SIGNS.title).
const STAR_OFF = { tint: '#6a5a48', alpha: 0.5 };

// At Christmas (world.js `christmas`, art/xmas.js) a garland of fir hangs along the top of the title's sign: an even
// number of swags, so that a fixing and its bow are in the middle, over the name's crown, and its lights twinkle.
// Where snow lies outside, it lies along the sign's top edge too, and on the garland.
const GARLAND = { up: 6, lightDown: 3, twinkle: [1.4, 3.2] };
function drawSignGarland(g, game, t, x, y, w, alpha) {
  const A = game.art.xmas, sw = SWAG.w * 4, n = Math.floor((w - 8) / sw) & ~1, x0 = x + (w - n * sw) / 2, top = y - GARLAND.up;
  const snow = game.world.place.inside ? 0 : game.world.bg.weather.has('caps');
  if (snow > 0.01) {
    g.rect(x + 8, y - 4, w - 16, 8, SNOW_COLOR, snow * alpha);
    for (let i = 0, hx = x + 20; hx < x + w - 44; i++, hx += 36) { const h = (i * 7 + 3) % 3; if (h) g.rect(hx + (i * 5) % 12, y - 4 - h * 4, 16 + ((i * 3) % 2) * 8, h * 4, SNOW_COLOR, snow * alpha); }
  }
  for (let i = 0; i < n; i++) {
    const sx = x0 + i * sw;
    g.blit(snow > 0.5 ? A.swag : A.swagDry, sx, top, { alpha });
    for (const lx of SWAG.lights) {
      const k = i * 3 + lx, color = XMAS_LIGHTS[k % XMAS_LIGHTS.length], a = 0.55 + 0.45 * Math.sin(t * (GARLAND.twinkle[0] + (GARLAND.twinkle[1] - GARLAND.twinkle[0]) * ((k * 37 % 100) / 100)) + k * 1.9);
      g.rect(sx + lx * 4, top + (SWAG.at(lx) + GARLAND.lightDown) * 4, 4, 8, color, (0.65 + 0.35 * a) * alpha, { glow: 0.7 * a * alpha });
    }
  }
  for (let i = 1; i < n; i++) g.blit(A.bow, x0 + i * sw, top + 4, { alpha });
}

export function drawTitle(g, game, t, o = {}) {
  const S = SIGNS.title, A = S.at;
  const alpha = o.alpha == null ? 1 : o.alpha, dy = o.dy || 0;
  if (alpha <= 0 || dy <= -signTravel(S)) return;
  const input = game.input, art = game.art, logo = art.logo;
  const shift = signShift();
  const Y = (y) => y + shift + dy;
  const zone = (z) => shiftZone(z, dy);
  g.layer('hud');
  drawRapunzelBehind(g, art, t, S, Y, alpha);
  drawSign(g, art, S.x, Y(S.y), S.w, S.h, { alpha });
  if (game.world.christmas) drawSignGarland(g, game, t, S.x, Y(S.y), S.w, alpha);
  drawRapunzelFront(g, art, t, S, Y, alpha);
  // SIR with its crown, then the letters hopping one after the other
  g.blit(logo.sir, W / 2, Y(A.name.y + 96) + Math.sin(t * 2) * 4, { alpha, glow: 0.3 * alpha });
  logo.letters.forEach((s, i) => {
    const wave = Math.sin(t * 3 - i * 0.55);
    const hop = Math.max(0, wave) * 12;                       // only up, like a hop
    const squash = wave < -0.6 ? 1 - (-wave - 0.6) * 0.25 : 1; // a little squash at the bottom
    g.blit(s, W / 2 + (i - 4.5) * WORD_ADVANCE, Y(A.name.y + 224) - hop, { alpha, sy: squash, sx: 2 - squash, glow: 0.4 * alpha });
  });
  // over PLAY: the tower he is at, the seven as a row of marks (a bow for one he has climbed, gold for the one he
  // is at, a shadow for those to come), and the stars he has
  const line = Y(A.play.y + 28);
  if (game.staged) {
    const T = game.towers, n = 7, x0 = W / 2 - 76, stars = T.stars.reduce((a, b) => a + (b || 0), 0);
    paint(g, `TOWER ${game.pick}`, x0 - 24, line, 17, 'right', { alpha });
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 30, k = i + 1;
      if (k < T.open) g.blit(art.sign.chartBow, x, line, { alpha });
      else g.rect(x - 6, line - 6, 12, 12, k === T.open ? C.gold : C.plankDark, alpha);
      if (k === game.pick) g.rect(x - 12, line + 14, 24, 4, C.goldDark, alpha);
    }
    g.blit(art.sign.star, x0 + n * 30 + 22, line, stars ? { alpha, glow: 0.3 * alpha } : { ...STAR_OFF, alpha: 0.5 * alpha });
    paint(g, `${stars}`, x0 + n * 30 + 46, line + 1, 16, 'left', { alpha });
  } else {
    // (the endless climb, which is the game: his best, once he has one, and nothing before. The word ENDLESS and
    // the sign's eight stood before it until 2026-12-09: with one mode there is nothing to tell apart. It starts
    // on the lawn, so where is said only on a helper's visit that begins inside, ?place=inside)
    const inside = game.round.place === 'inside', best = game.best > 0 ? `best ${game.best} m` : '';
    if (inside) paint(g, best ? `INSIDE   ${best}` : 'INSIDE', W / 2, line, 16, 'center', { alpha });
    else if (best) paint(g, best, W / 2, line, 16, 'center', { alpha });
  }
  ribbonButton(g, art, zone(ZONES.play), 'PLAY', { alpha, t });
  // under PLAY: how it began (origin.js; its mark is Emma's drawing), the stats' screen (stats.js), the settings'
  // sign, and sound
  tagButton(g, zone(ZONES.origin), 'STORY', { alpha, size: 14, icon: (gg, x, y, a) => gg.blit(art.origin.sheet, x - 6, y, { alpha: a }) });
  tagButton(g, zone(ZONES.stats), 'STATS', { alpha, size: 14, icon: (gg, x, y, a) => gg.blit(art.sign.tally, x - 4, y, { alpha: a }) });
  tagButton(g, zone(ZONES.settings), 'SETTINGS', { alpha, size: 14, icon: (gg, x, y, a) => gg.blit(art.sign.sparkle, x - 4, y, { alpha: a }) });
  iconButton(g, zone(ZONES.titleSound), speakerIcon(game), alpha);
  // under the sign: how the chosen steering goes
  const steer = game.settings.v.steer;
  const rocket = game.who === 'lord';      // (his boost is a rocket: it is held, not tapped)
  const how = !input.isTouch ? `arrows steer, ${rocket ? 'hold space to fly' : 'space boosts'}`
    : steer === 'tilt' && input.tiltEnabled ? `lean the phone to steer, ${rocket ? 'hold to fly' : 'tap to boost'}`
      : steer === 'swipe' ? `slide a finger to steer, ${rocket ? 'hold a second to fly' : 'tap to boost'}` : `hold a side to steer, ${rocket ? 'hold the flame to fly' : 'tap the flame to boost'}`;
  g.text(how, W / 2, Y(S.y + S.h + 30), 13, '#ffffff', 'center', true, { alpha: 0.85 * alpha });
  // at the screen's foot, small: which build this is (build.js: the branch, the commit, a + for changes not
  // committed, the app's build number, when it was built), so that what is installed can be told at a glance
  if (BUILD.text) g.text(BUILD.text, W / 2, H - SAFE.bottom - 14, 11, '#ffffff', 'center', true, { alpha: 0.6 * alpha });
}

// The screen behind PLAY: a sign as high as the screen and nothing of the
// game behind it (hud.js towersLayout). Every round is begun from here (the
// title's PLAY leads here, and so does MENU out of a round), so that he
// sees how far he is before he climbs. It is the endless climb's
// (drawEndless, below), which is the game since 2026-12-08: the towers
// are out of the menu (stages.js TOWERS), and with them the switch
// between the two that was under its head (drawn only if TOWERS.menu).
// A visit that asks for the towers (?stages=1, the key T) has theirs:
// their chart, which is where one is chosen; under it what
// there is to say of the one chosen: its stars and what each is for, how
// high it is and how far he has been, his best time and his most suns.
// And CLIMB, which begins the round. o: dy (the sign's travel: it is lowered in and pulled up like the
// title's), back (0..1: how far the picture behind it is covered).
const STARS = ['reach Rapunzel', 'lose no life', 'take no hit'];
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function drawTowers(g, game, t, o = {}) {
  const L = towersLayout(game.staged), S = L.sign, A = L.at, art = game.art, T = game.towers, route = game.route, gold = art.logo.gold2;
  const dy = o.dy || 0, Y = (y) => y + dy, zone = (z) => (dy ? { ...z, y: z.y + dy } : z);
  g.layer('hud');
  g.rect(0, 0, W, H, SCREEN_BACK, o.back == null ? 1 : o.back);
  if (dy <= -(S.y + S.h + 24)) return;
  drawSign(g, art, S.x, Y(S.y), S.w, S.h);
  // its head: BACK, its name, the stars he has of those there are
  tagButton(g, zone(L.back), 'BACK', { size: 14, nails: false });
  drawWord(g, gold, game.staged ? 'TOWERS' : 'ENDLESS', W / 2 + (game.staged ? 0 : 28), Y(A.head.mid) + gold.body / 2 - 2, { glow: 0.3 });      // (the longer word clear of BACK)
  // the switch, if the towers are in the menu: what is climbed
  if (TOWERS.menu) {
    const tab = (z, text, icon, on) => {
      drawPlankTag(g, z.x, z.y, z.w, z.h, { on, nails: false });
      const half = (icon.w + 16 + text.length * 14) / 2, cx = z.x + z.w / 2;
      g.blit(icon, cx - half + icon.w / 2, z.y + z.h / 2);
      paint(g, text, cx - half + icon.w + 16, z.y + z.h / 2 + 1, 14, 'left');
    };
    tab(zone(L.tabs[0]), 'ENDLESS', art.sign.eight, !game.staged);
    tab(zone(L.tabs[1]), 'TOWERS', art.sign.tower, game.staged);
  }
  if (!game.staged) { drawEndless(g, game, t, L, Y, zone); ribbonButton(g, art, zone(L.play), 'CLIMB', { t }); return; }
  const all = T.stars.reduce((a, b) => a + (b || 0), 0);
  g.blit(art.sign.star, S.x + S.w - 156, Y(A.head.mid), all ? { glow: 0.3 } : STAR_OFF);
  paint(g, `${all} / ${L.chart.n * 3}`, S.x + S.w - 130, Y(A.head.mid) + 1, 15, 'left');
  drawChart(g, game, t, L.chart, Y(L.chart.y));
  // the tower chosen: its name; and on a board of its own what it is, its three stars with what each is for, and
  // its numbers (a label, a dotted leader, the value)
  const n = game.pick, i = n - 1, high = towerHeight(route, i), y0 = Y(A.about.y), stars = T.stars[i] || 0, climbed = n < T.open;
  drawWord(g, gold, `TOWER ${n}`, W / 2, y0 + 16 + gold.body, { glow: 0.3 });
  drawPlankTag(g, 76, y0 + 92, W - 152, 328, { nails: false, rim: C.goldDark });
  paint(g, STAGES.about[Math.min(i, STAGES.about.length - 1)], W / 2, y0 + 126, 15, 'center', { color: C.ribbonDark });
  STARS.forEach((what, k) => {
    const y = y0 + 168 + k * 38;
    g.blit(art.sign.star, 204, y, k < stars ? { glow: 0.3 } : STAR_OFF);
    paint(g, what, 240, y + 1, 15, 'left', { alpha: k < stars ? 1 : 0.75 });
  });
  const rows = [['HEIGHT', `${high} m`], ['YOUR BEST', climbed ? 'climbed' : T.best[i] ? `${T.best[i]} m` : '-'], ['BEST TIME', T.time[i] ? clock(T.time[i]) : '-'], ['MOST SUNS', T.suns[i] ? `${T.suns[i]}` : '-']];
  rows.forEach(([label, value], k) => leaderRow(g, label, value, y0 + 288 + k * 34));
  ribbonButton(g, art, zone(L.play), 'CLIMB', { t });
}

// The chart of the towers, a picture let into the towers' screen: the tower
// as high as the witch has made it each time, seven of them side by side like
// the marks on a door frame, each before the sky its top stands in (the
// forest, the open sky, the sunset, the night). One he has climbed is whole,
// with Rapunzel's bow on its roof; the one he is at has her at its window,
// and is lit as far up as he has been; those to come are shadows. Under each
// its number and its stars. A tap on a tower he may climb chooses it (the
// frame, the arrow). `K` is where it is and how big ({ x, w, h, col, n, foot }),
// `y0` its top in the picture.
const WALL = [0.2, 0.31, 0.45, 0.6, 0.75, 0.88, 1];      // how high each tower's wall is drawn, of the highest
const SHADOW = '#1e2c3a', SHADOW_EDGE = '#3a4c66', SHADOW_ROOF = '#5a6684', UNLIT = '#33474e', TREES = ['#12303a', '#1b4015'], TREELINE = 40000;
// Two colours mixed ('#rrggbb' or 'rgb(r,g,b)', as the sky's are between two of its bands).
const rgbOf = (c) => (c[0] === '#' ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : c.match(/\d+/g).map(Number));
const mix = (a, b, t) => { const A = rgbOf(a), B = rgbOf(b); return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`; };
// The skies behind the chart's towers, worked out once: each tower's in three steps down to its horizon (`at`),
// and the strip where it meets the one before (`seam`).
let SKIES = null;
function chartSkies(route, n) {
  if (SKIES && SKIES.route === route) return SKIES;
  const at = [];
  for (let i = 0; i < n; i++) { const q = skyAt(towerHeight(route, i) * 100); at.push([q.top, mix(q.top, q.bot, 0.5), q.bot]); }
  SKIES = { route, at, seam: at.map((q, i) => (i ? q.map((c, k) => mix(at[i - 1][k], c, 0.5)) : null)) };
  return SKIES;
}
function drawChart(g, game, t, K, y0) {
  const S = game.art.sign, T = game.towers, route = game.route;
  const x0 = K.x, ground = y0 + K.h - K.foot, sky = ground - y0, tallest = Math.floor((sky - 44 - 48) / 4) * 4;
  const r = (x, y, w, h, c, a = 1) => g.rect(x, y, w, h, c, a);
  // its frame, and behind each tower the sky of its height: the forest's dusk with tree tops, the open sky with a
  // cloud or two, the sunset, the night with its stars and the moon
  r(x0 - 8, y0 - 8, K.w + 16, K.h + 16, '#3b2a1e'); r(x0 - 4, y0 - 4, K.w + 8, K.h + 8, C.plankDark);
  const skies = chartSkies(route, K.n);
  for (let i = 0; i < K.n; i++) {
    const h = towerHeight(route, i) * 100, x = x0 + i * K.col, a = Math.round(sky * 0.5 / 4) * 4, b = Math.round(sky * 0.3 / 4) * 4;
    const q = skies.at[i], m = skies.seam[i];
    r(x, y0, K.col, a, q[0]); r(x, y0 + a, K.col, b, q[1]); r(x, y0 + a + b, K.col, sky - a - b, q[2]);
    if (m) { r(x - 4, y0, 8, a, m[0]); r(x - 4, y0 + a, 8, b, m[1]); r(x - 4, y0 + a + b, 8, sky - a - b, m[2]); }      // (where two skies meet, a strip of both)
    const night = nightAlpha0(h);
    if (night > 0.3) for (let n = 0; n < 8; n++) r(x + 8 + ((i * 37 + n * 29) % (K.col - 16)), y0 + 8 + ((i * 53 + n * 41) % Math.max(40, sky - 120)), 4, 4, '#ffffff', night * (0.5 + 0.5 * Math.sin(t * 2 + n * 1.7 + i)));
    if (h < TREELINE) for (let bx = 0; bx < K.col; bx += 8) { const th = 16 + ((i * 31 + bx * 7) % 28); r(x + bx, ground - th, 8, th, TREES[(bx / 8 + i) % 2], 0.9); }      // the forest's tree tops
    else if (night < 0.3 && h < 55000) { r(x + 10, y0 + 36, 28, 8, '#ffffff', 0.9); r(x + 18, y0 + 28, 16, 8, '#ffffff', 0.9); r(x + 52, y0 + 92, 28, 8, '#ffffff', 0.8); }      // the open sky's clouds
  }
  { const mx = x0 + K.w - 28, my = y0 + 24; r(mx, my, 12, 4, C.gold, 0.9); r(mx - 4, my + 4, 8, 8, C.gold, 0.9); r(mx, my + 12, 12, 4, C.gold, 0.9); }      // the moon over the last one
  // the lawn they stand on, and the earth under it with their numbers and their stars
  r(x0, ground, K.w, 8, C.grass); r(x0, ground, K.w, 4, C.grassLight); r(x0, ground + 8, K.w, K.foot - 8, C.barkShadow);
  for (let i = 0; i < K.n; i++) {
    const n = i + 1, cx = x0 + i * K.col + K.col / 2, wall = Math.round(tallest * WALL[i] / 4) * 4, top = ground - wall;
    const climbed = n < T.open, here = n === T.open, picked = n === game.pick;
    if (picked) r(x0 + i * K.col, y0, K.col, sky, '#ffffff', 0.12);
    if (n > T.open) {
      // a tower to come: its shadow (with an edge of light, or the night would swallow it)
      r(cx - 22, top, 44, wall, SHADOW); r(cx - 22, top, 4, wall, SHADOW_EDGE);
      g.blit(S.chartRoof, cx, top, { tint: SHADOW_ROOF });
    } else {
      // its wall: lit as far up as he has been (all of it once he has climbed it), with a gold mark at that height;
      // a course every few bricks, a window in every storey, the one under the roof lit where she is
      const lit = climbed ? wall : Math.round(wall * clamp((T.best[i] || 0) / towerHeight(route, i), 0, 1) / 4) * 4;
      r(cx - 22, top, 44, wall, UNLIT); r(cx + 18, top, 4, wall, SHADOW);
      if (lit > 0) { r(cx - 22, ground - lit, 44, lit, C.brickMid); r(cx - 22, ground - lit, 4, lit, C.brickLight); r(cx + 18, ground - lit, 4, lit, C.brickDark); }
      for (let y = ground - 16; y > top + 2; y -= 16) r(cx - 22, y, 44, 4, C.mortar, 0.35);
      for (let y = top + 72; y < ground - 28; y += 64) r(cx - 6, y, 12, 12, C.uiDark);
      if (!climbed && lit > 0) { r(cx - 34, ground - lit - 4, 12, 4, C.gold); r(cx - 34, ground - lit - 8, 4, 12, C.goldDark); }
      r(cx - 6, top + 8, 12, 12, here ? C.lanternGlow : C.uiDark);
      g.blit(S.chartRoof, cx, top);
      if (climbed) g.blit(S.chartBow, cx, top - 42 + Math.round(Math.sin(t * 2.2 + i)) * 4, { glow: 0.3 });
      if (here) g.blit(S.chartHead, cx, top + 14);
    }
    g.text(`${n}`, cx, ground + 22, 14, n > T.open ? '#8a7a66' : picked ? C.gold : '#f2e6c8', 'center', false);
    // its stars: three small ones, gold for those he has
    for (let k = 0; k < 3; k++) { const sx = cx - 22 + k * 16, sy = ground + 38, c = k < (T.stars[i] || 0) ? C.gold : STAR_DARK; r(sx + 4, sy, 4, 12, c); r(sx, sy + 4, 12, 4, c); }
    if (picked) {
      // the one chosen: a gold frame round its column, an arrow over its roof
      const x = x0 + i * K.col;
      r(x, y0, K.col, 4, C.gold); r(x, y0 + K.h - 4, K.col, 4, C.gold); r(x, y0, 4, K.h, C.gold); r(x + K.col - 4, y0, 4, K.h, C.gold);
      g.blit(S.chartArrow, cx, Math.max(y0 + 30, top - 52) - Math.round(Math.abs(Math.sin(t * 4)) * 2) * 4, { glow: 0.4 });
    }
  }
}

// The endless climb on the screen behind PLAY: a picture of the tower without end, and under it a board with what
// there is to choose: the weather it is climbed in (as it comes, or one kind all the way; a storm and a
// blizzard are hard, and say so). And his best height, and how often he has reached Rapunzel in one climb at the
// most (flow.js `top`: her balcony is on the way again and again). It always starts on the lawn, and the tower's
// doors are always open, a room behind each (flow.js `visit`; they were a choice here until 2026-12-08).
const times = (n) => (!n ? 'not yet' : n === 1 ? 'once' : `${n} times`);
const WEATHER_SAYS = { auto: 'as it comes', clear: 'clear all the way', rain: 'rain all the way', storm: 'a storm all the way: hard', snow: 'snow all the way', blizzard: 'a blizzard all the way: hard', golden: 'the golden hour all the way' };      // (a line under seven small boards: short)
function drawEndless(g, game, t, L, Y, zone) {
  const S = game.art.sign, E = game.endless, Z = L.endless, y0 = Y(L.at.about.y);
  drawEndlessPicture(g, game, t, L.chart, Y(L.chart.y));
  drawPlankTag(g, 76, y0 + 12, W - 152, 264, { nails: false, rim: C.goldDark });
  paint(g, FLOW.top && FLOW.on ? 'up to Rapunzel, again and again' : 'no top to reach: as high as he gets', W / 2, y0 + 40, 15, 'center', { color: C.ribbonDark });
  const label = (text, z) => paint(g, text, 104, Y(z.y) + z.h / 2 + 1, 15, 'left');
  const says = (text, z) => paint(g, text, 460, Y(z.y) + z.h + 18, 14, 'center', { color: C.ribbonDark });
  label('WEATHER', Z.weather[0]);
  for (const z of Z.weather) {
    // (a board too small for the rim a chosen one has inside it: the one chosen stands in a gold frame)
    const q = zone(z), a = 1;
    if (z.key === E.weather) { g.rect(q.x - 4, q.y - 4, q.w + 8, q.h + 8, C.goldDark, a); g.rect(q.x - 4, q.y - 4, q.w + 8, q.h + 4, C.gold, a); }
    drawPlankTag(g, q.x, q.y, q.w, q.h, { alpha: a, nails: false });
    g.blit(S.weather[z.key], q.x + q.w / 2, q.y + q.h / 2, { alpha: a });
  }
  says(WEATHER_SAYS[E.weather], Z.weather[0]);
  if (!(FLOW.top && FLOW.on)) { leaderRow(g, 'YOUR BEST', game.best > 0 ? `${game.best} m` : '-', y0 + 228, 104); return; }
  leaderRow(g, 'YOUR BEST', game.best > 0 ? `${game.best} m` : '-', y0 + 210, 104);
  leaderRow(g, 'RAPUNZEL IN ONE CLIMB', times(game.bests.tops || 0), y0 + 244, 104);
}

// The tower without end, a picture let into the screen behind PLAY (where the towers' chart is on theirs): from the lawn up
// through the forest's dusk, the open sky, the sunset and the night, and out of the picture's top, for it has no
// roof: its wall with the braid down it and doors in it; Rapunzel's balconies on the
// way, a gold star beside those he has reached. The weather chosen lies
// over the sky and falls through it. A gold mark is at his best height. `K` as the chart's, `y0` its top.
const WOOD_GREEN = [['#2c5a2a', '#4f8a3c'], ['#1c4a40', '#2f7a5c']];      // the leaves of the endless picture's two trees: an oak wood's, a mossy wood's
const PICTURE_TOP = 1400;      // (m) how high the picture reaches, unless he has been higher: the prologue and the woods' three chapters, her first four balconies (journey.js)
const PICTURE_TOP_LEGS = 2000;      // ... and in legs (flow.js `legs`: the rooms and the witch's games come on top, her fourth balcony stands at about 1700 m)
const STAR_DARK = '#5a4a3c';    // a star he has not got (the chart's too)
const BALCONY_UP = 10;         // (m) her balcony's floor is about this far above where it is due (the next rest's floor)
// The height of old that the endless tower is at, at a height (px): on its journey a height is a wood (journey.js).
const old = (y) => (FLOW.on && JOURNEY.on ? SCENE.y(y) : y);
function drawEndlessPicture(g, game, t, K, y0) {
  const S = game.art.sign, E = game.endless;
  const x0 = K.x, w = K.w, ground = y0 + K.h - 24, sky = ground - y0, cx = x0 + w / 2, half = 68;
  const r = (x, y, ww, hh, c, a = 1, glow = 0) => g.rect(x, y, ww, hh, c, a, glow ? { glow } : undefined);
  const snap = (v) => Math.round(v / 4) * 4;
  // (in legs, flow.js: the heights are read as a climb lies about, every room as long as its row says)
  const lay = detoursAbout(), legs = !!lay, was = useDetours(lay);
  const best = game.best, top = Math.max(legs ? PICTURE_TOP_LEGS : PICTURE_TOP, Math.ceil(best * 1.15 / 200) * 200), at = (m) => ground - snap(sky * m / top);
  r(x0 - 8, y0 - 8, w + 16, K.h + 16, '#3b2a1e'); r(x0 - 4, y0 - 4, w + 8, K.h + 8, C.plankDark);
  // the sky in bands from the lawn's to the night's, its stars, a cloud or two, the moon
  const n = 12, bh = sky / n;
  for (let i = 0; i < n; i++) {
    const h = old((i + 0.5) * top / n * 100), q = skyAt(h), ya = snap(ground - (i + 1) * bh), yb = snap(ground - i * bh), night = nightAlpha0(h);
    r(x0, ya, w, yb - ya, mix(q.top, q.bot, 0.5));
    if (night > 0.3) for (let k = 0; k < 9; k++) r(x0 + 8 + ((i * 37 + k * 83) % (w - 16)), ya + ((i * 53 + k * 41) % Math.max(8, yb - ya - 4)), 4, 4, '#ffffff', night * (0.5 + 0.5 * Math.sin(t * 2 + k * 1.7 + i)));
  }
  { const mx = x0 + w - 44, my = y0 + 28; r(mx, my, 12, 4, C.gold, 0.9); r(mx - 4, my + 4, 8, 8, C.gold, 0.9); r(mx, my + 12, 12, 4, C.gold, 0.9); }
  // (the clouds where the sky is open: on the tower's journey that is above the woods, and above this picture until he has been there)
  const woods = FLOW.on && JOURNEY.on, treesEnd = woods ? SCENE.treeline / 100 : 0;
  for (const [dx, m, cw] of [[60, 520, 44], [w - 132, 610, 56], [116, 760, 36]]) { const y = at(woods ? SCENE.world(m * 100) / 100 : m); if (y < y0 + 16) continue; r(x0 + dx, y, cw, 8, '#ffffff', 0.85); r(x0 + dx + 8, y - 8, cw - 20, 8, '#ffffff', 0.85); }
  // the weather chosen: its sky over the picture's, and what falls through it
  const kind = E.weather === 'auto' ? 'clear' : E.weather, wx = WEATHER[kind];
  if (wx.sky) { const a = snap(sky / 2); r(x0, y0, w, a, wx.sky[0], wx.skyMix * 0.8); r(x0, y0 + a, w, sky - a, wx.sky[1], wx.skyMix * 0.8); }
  if (wx.sun) { const sx = x0 + 84, sy = ground - 76; r(sx - 16, sy - 8, 32, 16, C.sun1); r(sx - 8, sy - 16, 16, 32, C.sun1); r(sx - 12, sy - 12, 24, 24, C.sun2); r(sx - 8, sy - 8, 16, 16, C.sun1); }
  if (wx.rain) for (let i = 0; i < 46; i++) { const y = (i * 89 + t * 420 * wx.rain) % (sky - 16), x = ((i * 157 - y * (wx.gusts ? 0.5 : 0.2)) % w + w) % w; r(x0 + snap(Math.min(x, w - 4)), y0 + snap(y), 4, 12, '#cfe3ee', 0.55); }
  if (wx.snow) for (let i = 0; i < 40 * wx.snow; i++) { const y = (i * 71 + t * (wx.gusts ? 150 : 60)) % (sky - 8), x = ((i * 131 + Math.sin(t * 1.3 + i) * 10 - (wx.gusts ? t * 160 : 0)) % w + w) % w; r(x0 + snap(Math.min(x, w - 4)), y0 + snap(y), 4, 4, '#ffffff', 0.9); }
  if (wx.lightning && t % 3.4 < 0.14) { r(x0, y0, w, sky, '#ffffff', 0.16); let bx = x0 + 132, by = y0 + 36; for (const dx of [-8, 8, -12, 4, -8]) { r(bx, by, 8, 28, C.sun1); bx += dx; by += 24; } }
  // on its journey the forest goes up with the tower, wood after wood (journey.js): the two trees beside it, their
  // leaves in each wood's own green, up to where the trees end (out of this picture's top until he has been higher)
  if (woods) {
    const yT = Math.max(y0, at(treesEnd)), open = yT > y0;
    for (const side of [0, 1]) {
      const tx = side ? x0 + w - 40 : x0 + 16;
      r(tx, yT, 24, ground - yT, C.barkDark); r(tx + (side ? 16 : 0), yT, 8, ground - yT, C.barkDeep); r(tx + (side ? 0 : 16), yT, 4, ground - yT, C.barkMid, 0.8);
      for (let k = 0, y = ground - 44; y > yT + 8; y -= 36, k++) {
        const wd = woodAt((ground - y) / sky * top * 100), c = wd && wd.trees ? WOOD_GREEN[1] : WOOD_GREEN[0], out = (k + side) % 2 === 0, bw = 20 + ((k * 7 + side * 3) % 3) * 4;
        r(out ? tx - 12 : tx + 24 - 8, y, bw, 8, c[0]); r(out ? tx - 8 : tx + 24 - 4, y - 4, bw - 8, 4, c[1]);
      }
      if (open) { r(tx - 12, yT - 8, 48, 12, WOOD_GREEN[0][0]); r(tx - 4, yT - 16, 32, 8, WOOD_GREEN[0][1]); }
    }
  }
  // the forest at its foot, the lawn, the earth
  for (let bx = 0; bx < w; bx += 8) { if (Math.abs(x0 + bx + 4 - cx) < half + 12) continue; const th = 20 + ((bx * 7) % 36) + (bx < 120 || bx > w - 128 ? 28 : 0); r(x0 + bx, ground - th, 8, th, TREES[(bx / 8) % 2], 0.92); }
  r(x0, ground, w, 8, C.grass); r(x0, ground, w, 4, C.grassLight); r(x0, ground + 8, w, 16, C.barkShadow);
  // the tower, out of the picture's top
  r(cx - half, y0, half * 2, sky, C.brickMid); r(cx - half, y0, 8, sky, C.brickLight); r(cx + half - 8, y0, 8, sky, C.brickDark);
  for (let y = ground - 16; y > y0; y -= 16) r(cx - half, y, half * 2, 4, C.mortar, 0.3);
  for (let k = 0, y = ground - 72; y > y0 + 8; y -= 68, k++) r(cx + (k % 2 ? 28 : -44), y, 16, 20, C.uiDark);
  for (let y = y0; y < ground; y += 8) r(cx - 6 + Math.round(Math.sin((y - y0) / 26 + t * 1.4) * 1) * 4, y, 12, 8, (y / 8) % 2 ? C.braid : C.braidShade);      // the braid, swaying a little
  for (let y = ground - 96; y > y0 + 16; y -= 132) g.blit(S.chartBow, cx, y, { glow: 0.3 });
  for (let k = 0, y = at(170); y > y0 + 24; y -= snap(sky * 0.21), k++) { const dx = k % 2 ? -52 : 36; r(cx + dx, y - 24, 16, 24, C.uiDark); r(cx + dx + 4, y - 20, 8, 20, C.lanternGlow, 0.85); }      // doors: light out of the wall
  // Rapunzel's balconies on the way (flow.js `top`), each where it is due: a ledge across the wall and her at its
  // door, and beside it a star as the chart's are, gold for those he has reached in one climb
  if (FLOW.top && FLOW.on) for (let i = 0; i < 12; i++) {
    const y = at(topAbout(i) / 100 + (legs ? 3 : BALCONY_UP));
    if (y < y0 + 44) break;
    r(cx - half - 8, y, half * 2 + 16, 4, C.brickLight); r(cx - half - 4, y + 4, half * 2 + 8, 4, C.brickDark);
    r(cx - 44, y - 24, 20, 24, C.lanternGlow); g.blit(S.chartHead, cx - 34, y - 12);
    { const sx = cx + half + 16, sy = y - 12, has = i < (game.bests.way || 0), c = has ? C.gold : STAR_DARK; r(sx + 4, sy, 4, 12, c, 1, has ? 0.4 : 0); r(sx, sy + 4, 12, 4, c, 1, has ? 0.4 : 0); }
  }
  // up there it is lost in the night
  for (let i = 0; i < 5; i++) r(cx - half, y0 + i * 12, half * 2, 12, C.nightDeep, 0.6 - i * 0.12);
  // how high: a mark every 200 m at the picture's edge, and his best in gold at the tower
  for (let m = top > 1600 ? 400 : 200; m < top; m += top > 1600 ? 400 : 200) { const y = at(m); r(x0, y, 12, 4, '#f2e6c8', 0.6); g.text(`${m}`, x0 + 18, y + 1, 12, '#f2e6c8', 'left', false, { alpha: 0.7 }); }
  if (best > 0) { const y = at(best); r(cx - half - 28, y - 2, 24, 4, C.gold); r(cx - half - 8, y - 6, 4, 12, C.goldDark); g.text(`${best} m`, cx - half - 34, y + 1, 14, C.gold, 'right', true); }
  useDetours(was);
}

// Rapunzel peeks over the sign's top-right corner, holding on. Her braid
// starts behind her hair, runs down behind the sign and comes out under
// it, swinging, with a bow at its end. The sign is drawn between the two.
const RAP_X = 108;      // her head this far in from the sign's right edge
function drawRapunzelBehind(g, art, t, S, Y, alpha) {
  const hx = S.x + S.w - RAP_X, top = Y(S.y);
  const bob = Math.sin(t * 1.7) * 3;
  const blink = (t % 4.3) < 0.13;
  g.blit(art.tiles.braid, hx + 36, top - 40 + bob, { alpha });
  g.blit(blink ? art.sign.rapunzelBlink : art.sign.rapunzel, hx, top + 4 + bob, { alpha });
}
function drawRapunzelFront(g, art, t, S, Y, alpha) {
  const hx = S.x + S.w - RAP_X, top = Y(S.y), bottom = Y(S.y + S.h);
  g.blit(art.sign.hands, hx, top + 8, { alpha });
  const sway = Math.sin(t * 1.4);
  for (let i = 0; i < 2; i++) g.blit(art.tiles.braid, hx + 36 + sway * (3 + 5 * i), bottom - 12 + i * 40, { alpha });
  g.blit(art.sign.bow, hx + 36 + sway * 14, bottom + 74, { alpha });
}

// "3", "2", "1" while the world counts down, "GO!" for the first moments
// of the round (keyed to the world's clock, so a pause never shows it again).
export function drawCount(g, world) {
  const t = world.countT;
  let label, color, size;
  if (world.phase === 'countdown') { label = `${world.count}`; color = '#fff'; size = 120; }
  else if (world.started && t < 0.7) { label = 'GO!'; color = C.gold; size = 96; }
  else return;
  const pop = easeOutBack(clamp(t / 0.22, 0, 1));
  const a = label === 'GO!' ? clamp(1 - t / 0.7, 0, 1) : 1;
  g.layer('overlay');
  g.text(label, W / 2, H * 0.42, size, color, 'center', true, { scale: pop, alpha: a, glow: 0.5 });
}
