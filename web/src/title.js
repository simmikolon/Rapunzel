import { W, H } from './config.js';
import { PAL as C } from './palette.js';
import { clamp, easeOutBack } from './util.js';
import { tagButton, ribbonButton, iconButton, speakerIcon, ZONES, SIGNS, towersLayout, signTravel, signShift, shiftZone } from './hud.js';
import { drawSign, paint, drawPlankTag } from './sign.js';
import { WORD_ADVANCE, drawWord } from './art/logo.js';
import { skyAt } from './background.js';
import { nightAlpha } from './altitude.js';
import { STAGES, towerHeight } from './stages.js';

// The title screen: a small wooden sign over the idle world where the prince
// hops on the lawn, and the countdown that follows PLAY. On the sign: the
// name, PLAY with the tower it climbs said over it, and a row of boards (the
// towers' screen, the settings, sound). `t` is a running clock (the world's
// time, so the wave does not jump between modes). o.dy moves the sign, which
// is lowered in on its ropes when the title opens and pulled up again while
// the countdown runs; o.dim (0..1) is how far the scene behind the sign is
// dimmed (it fades in once the sign hangs and out with the countdown, never
// fully: the prince keeps hopping); o.alpha is there for fades. Laid out on
// 768 x 1364 and centred on a taller screen (signShift); where things are
// on the sign follows its rows (hud.js SIGNS.title).

const TITLE_DIM = 0.34;    // the scene behind the sign at full dim
const STAR_OFF = { tint: '#6a5a48', alpha: 0.5 };

export function drawTitle(g, game, t, o = {}) {
  const S = SIGNS.title, A = S.at;
  const alpha = o.alpha == null ? 1 : o.alpha, dy = o.dy || 0;
  if (alpha <= 0 || dy <= -signTravel(S)) return;
  const input = game.input, art = game.art, logo = art.logo;
  const shift = signShift();
  const Y = (y) => y + shift + dy;
  const zone = (z) => shiftZone(z, dy);
  g.layer('hud');
  if (o.dim) g.rect(0, 0, W, H, '#081014', TITLE_DIM * o.dim * alpha);
  drawRapunzelBehind(g, art, t, S, Y, alpha);
  drawSign(g, art, S.x, Y(S.y), S.w, S.h, { alpha });
  drawRapunzelFront(g, art, t, S, Y, alpha);
  // SIR with its crown, then the letters hopping one after the other
  g.blit(logo.sir, W / 2, Y(A.name.y + 96) + Math.sin(t * 2) * 4, { alpha, glow: 0.3 * alpha });
  logo.letters.forEach((s, i) => {
    const wave = Math.sin(t * 3 - i * 0.55);
    const hop = Math.max(0, wave) * 12;                       // only up, like a hop
    const squash = wave < -0.6 ? 1 - (-wave - 0.6) * 0.25 : 1; // a little squash at the bottom
    g.blit(s, W / 2 + (i - 4.5) * WORD_ADVANCE, Y(A.name.y + 224) - hop, { alpha, sy: squash, sx: 2 - squash, glow: 0.4 * alpha });
  });
  // over PLAY: the tower it climbs, and the seven as a row of marks (a bow for one he has climbed, gold for the one
  // he is at, a shadow for those to come)
  const line = Y(A.play.y + 28);
  if (game.staged) {
    const T = game.towers, n = 7, x0 = W / 2 + 4;
    paint(g, `TOWER ${game.pick}`, W / 2 - 12, line, 17, 'right', { alpha });
    for (let i = 0; i < n; i++) {
      const x = x0 + 20 + i * 30, k = i + 1;
      if (k < T.open) g.blit(art.sign.chartBow, x, line, { alpha });
      else g.rect(x - 6, line - 6, 12, 12, k === T.open ? C.gold : C.plankDark, alpha);
      if (k === game.pick) g.rect(x - 12, line + 14, 24, 4, C.goldDark, alpha);
    }
  } else paint(g, `the endless climb, ${game.round.place}` + (game.best > 0 ? `: best ${game.best} m` : ''), W / 2, line, 15, 'center', { alpha });
  ribbonButton(g, art, zone(ZONES.play), 'PLAY', { alpha, t });
  // the row of boards: the towers' screen (with the stars he has), the settings' sign, sound
  if (game.staged) {
    const z = zone(ZONES.towers), stars = game.towers.stars.reduce((a, b) => a + (b || 0), 0);
    tagButton(g, z, 'TOWERS', { alpha, size: 14, icon: (gg, x, y, a) => gg.blit(art.sign.tower, x - 8, y, { alpha: a }) });
    g.blit(art.sign.star, z.x + z.w - 72, z.y + z.h / 2, stars ? { alpha, glow: 0.3 * alpha } : { ...STAR_OFF, alpha: 0.5 * alpha });
    paint(g, `${stars}`, z.x + z.w - 48, z.y + z.h / 2 + 1, 14, 'left', { alpha });
  }
  tagButton(g, zone(ZONES.settings), 'SETTINGS', { alpha, size: 14, icon: (gg, x, y, a) => gg.blit(art.sign.sparkle, x - 4, y, { alpha: a }) });
  iconButton(g, zone(ZONES.titleSound), speakerIcon(game), alpha);
  // under the sign: how the chosen steering goes
  const steer = game.settings.v.steer;
  const rocket = game.who === 'lord';      // (his boost is a rocket: it is held, not tapped)
  const how = !input.isTouch ? `arrows steer, ${rocket ? 'hold space to fly' : 'space boosts'}`
    : steer === 'tilt' && input.tiltEnabled ? `lean the phone to steer, ${rocket ? 'hold to fly' : 'tap to boost'}`
      : steer === 'swipe' ? `slide a finger to steer, ${rocket ? 'hold a second to fly' : 'tap to boost'}` : `hold a side to steer, ${rocket ? 'hold the flame to fly' : 'tap the flame to boost'}`;
  g.text(how, W / 2, Y(S.y + S.h + 30), 13, '#ffffff', 'center', true, { alpha: 0.85 * alpha });
}

// The towers' screen: a sign as high as the screen and nothing of the game
// behind it (hud.js towersLayout). The chart of the towers, which is where
// one is chosen; under it what there is to say of the one chosen: its
// stars and what each is for, how high it is and how far he has been, his
// best time and his most suns; and PLAY. o: dy (the sign's travel: it is
// lowered in and pulled up like the title's), back (0..1: how far the
// picture behind it is covered).
const BACKDROP = '#0d2a2f';
const STARS = ['reach Rapunzel', 'lose no life', 'take no hit'];
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function drawTowers(g, game, t, o = {}) {
  const L = towersLayout(), S = L.sign, A = L.at, art = game.art, T = game.towers, route = game.route, gold = art.logo.gold2;
  const dy = o.dy || 0, Y = (y) => y + dy, zone = (z) => (dy ? { ...z, y: z.y + dy } : z);
  g.layer('hud');
  g.rect(0, 0, W, H, BACKDROP, o.back == null ? 1 : o.back);
  if (dy <= -(S.y + S.h + 24)) return;
  drawSign(g, art, S.x, Y(S.y), S.w, S.h);
  // its head: BACK, its name, the stars he has of those there are
  tagButton(g, zone(L.back), 'BACK', { size: 14, nails: false });
  drawWord(g, gold, 'TOWERS', W / 2, Y(A.head.mid) + gold.body / 2 - 2, { glow: 0.3 });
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
  rows.forEach(([label, value], k) => {
    const y = y0 + 288 + k * 34, x0 = 116 + label.length * 15 + 16, x1 = W - 116 - value.length * 15 - 16;
    paint(g, label, 116, y + 1, 15, 'left');
    paint(g, value, W - 116, y + 1, 15, 'right');
    for (let x = Math.ceil(x0 / 16) * 16; x < x1; x += 16) g.rect(x, y - 2, 4, 4, '#3b2a1e', 0.4);
  });
  ribbonButton(g, art, zone(L.play), 'PLAY', { t });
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
    const night = nightAlpha(h);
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
    for (let k = 0; k < 3; k++) { const sx = cx - 22 + k * 16, sy = ground + 38, c = k < (T.stars[i] || 0) ? C.gold : '#5a4a3c'; r(sx + 4, sy, 4, 12, c); r(sx, sy + 4, 12, 4, c); }
    if (picked) {
      // the one chosen: a gold frame round its column, an arrow over its roof
      const x = x0 + i * K.col;
      r(x, y0, K.col, 4, C.gold); r(x, y0 + K.h - 4, K.col, 4, C.gold); r(x, y0, 4, K.h, C.gold); r(x + K.col - 4, y0, 4, K.h, C.gold);
      g.blit(S.chartArrow, cx, Math.max(y0 + 30, top - 52) - Math.round(Math.abs(Math.sin(t * 4)) * 2) * 4, { glow: 0.4 });
    }
  }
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
