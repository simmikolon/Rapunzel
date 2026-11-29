import { W, H } from './config.js';
import { PAL as C } from './palette.js';
import { clamp, easeOutBack } from './util.js';
import { tagButton, ribbonButton, drawBest, iconButton, speakerIcon, ZONES, SIGNS, CHART, signTravel, signShift, shiftZone } from './hud.js';
import { drawSign, paint } from './sign.js';
import { WORD_ADVANCE } from './art/logo.js';
import { skyAt } from './background.js';
import { nightAlpha } from './altitude.js';
import { towerHeight } from './stages.js';

// The title screen: a wooden sign over the idle world where the prince hops
// on the lawn, and the countdown that follows PLAY. On the sign: the name,
// the chart of the towers (how far he has come, and which one PLAY climbs)
// and PLAY. `t` is a running clock (the world's time, so the wave does not
// jump between modes). o.dy moves the sign, which is lowered in on its
// ropes when the title opens and pulled up again while the countdown runs;
// o.dim (0..1) is how far the scene behind the sign is dimmed (it fades in
// once the sign hangs and out with the countdown, never fully: the prince
// keeps hopping); o.alpha is there for fades. Laid out on 768 x 1364 and
// centred on a taller screen (signShift).

const TITLE_DIM = 0.34;    // the scene behind the sign at full dim

export function drawTitle(g, game, t, o = {}) {
  const S = SIGNS.title;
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
  // SIR with its crown, then the letters hopping one after the other; sound and the settings to either side of SIR
  g.blit(logo.sir, W / 2, Y(224) + Math.sin(t * 2) * 4, { alpha, glow: 0.3 * alpha });
  logo.letters.forEach((s, i) => {
    const wave = Math.sin(t * 3 - i * 0.55);
    const hop = Math.max(0, wave) * 12;                       // only up, like a hop
    const squash = wave < -0.6 ? 1 - (-wave - 0.6) * 0.25 : 1; // a little squash at the bottom
    g.blit(s, W / 2 + (i - 4.5) * WORD_ADVANCE, Y(352) - hop, { alpha, sy: squash, sx: 2 - squash, glow: 0.4 * alpha });
  });
  iconButton(g, zone(ZONES.titleSound), speakerIcon(game), alpha);
  tagButton(g, zone(ZONES.settings), 'SETTINGS', { alpha, size: 13, nails: false });
  if (game.staged) drawChart(g, game, t, Y, alpha);
  else {
    // (an endless climb, for trying things out: T, O and I choose, nothing on the sign does)
    paint(g, `the endless climb, ${game.round.place}`, W / 2, Y(470), 16, 'center', { alpha });
    if (game.best > 0) drawBest(g, art, W / 2, Y(530), game.best, alpha);
    paint(g, 'T: the towers', W / 2, Y(590), 13, 'center', { alpha, color: C.ribbonDark });
  }
  // PLAY on a ribbon
  ribbonButton(g, art, zone(ZONES.play), 'PLAY', { alpha, t });
  // under the sign: how the chosen steering goes
  const steer = game.settings.v.steer;
  const rocket = game.who === 'lord';      // (his boost is a rocket: it is held, not tapped)
  const how = !input.isTouch ? `arrows steer, ${rocket ? 'hold space to fly' : 'space boosts'}`
    : steer === 'tilt' && input.tiltEnabled ? `lean the phone to steer, ${rocket ? 'hold to fly' : 'tap to boost'}`
      : steer === 'swipe' ? `slide a finger to steer, ${rocket ? 'hold a second to fly' : 'tap to boost'}` : `hold a side to steer, ${rocket ? 'hold the flame to fly' : 'tap the flame to boost'}`;
  g.text(how, W / 2, Y(S.y + S.h + 30), 13, '#ffffff', 'center', true, { alpha: 0.85 * alpha });
}

// The chart of the towers: a picture let into the sign. The tower as high as
// the witch has made it each time, seven of them side by side like the marks
// on a door frame, each before the sky its top stands in (the forest, the
// open sky, the sunset, the night). One he has climbed is whole, with
// Rapunzel's bow on its roof; the one he is at has her at its window, and
// is lit as far up as he has been; those to come are shadows. A tap on a
// tower he may climb chooses it for PLAY (the frame, the arrow); under the
// picture, in words, which one that is.
const WALLS = [24, 40, 60, 80, 100, 116, 132];      // how high each tower's wall is drawn (px)
const SHADOW = '#1e2c3a', SHADOW_EDGE = '#3a4c66', SHADOW_ROOF = '#5a6684', UNLIT = '#33474e', TREES = ['#12303a', '#1b4015'], TREELINE = 40000;
// Two colours mixed ('#rrggbb' or 'rgb(r,g,b)', as the sky's are between two of its bands).
const rgbOf = (c) => (c[0] === '#' ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : c.match(/\d+/g).map(Number));
const mix = (a, b, t) => { const A = rgbOf(a), B = rgbOf(b); return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`; };
// The skies behind the chart's towers, worked out once: each tower's in three steps down to its horizon (`at`),
// and the strip where it meets the one before (`seam`).
let SKIES = null;
function chartSkies(route) {
  if (SKIES && SKIES.route === route) return SKIES;
  const at = [];
  for (let i = 0; i < CHART.n; i++) { const q = skyAt(towerHeight(route, i) * 100); at.push([q.top, mix(q.top, q.bot, 0.5), q.bot]); }
  SKIES = { route, at, seam: at.map((q, i) => (i ? q.map((c, k) => mix(at[i - 1][k], c, 0.5)) : null)) };
  return SKIES;
}
function drawChart(g, game, t, Y, alpha) {
  const K = CHART, S = game.art.sign, T = game.towers, route = game.route;
  const x0 = K.x, y0 = Y(K.y), ground = y0 + K.h - K.foot, sky = ground - y0;
  const r = (x, y, w, h, c, a = 1) => g.rect(x, y, w, h, c, a * alpha);
  // its frame, and behind each tower the sky of its height: the forest's dusk with tree tops, the open sky with a
  // cloud or two, the sunset, the night with its stars and the moon
  r(x0 - 8, y0 - 8, K.w + 16, K.h + 16, '#3b2a1e'); r(x0 - 4, y0 - 4, K.w + 8, K.h + 8, C.plankDark);
  const skies = chartSkies(route);
  for (let i = 0; i < K.n; i++) {
    const h = towerHeight(route, i) * 100, x = x0 + i * K.col, a = Math.round(sky * 0.5 / 4) * 4, b = Math.round(sky * 0.3 / 4) * 4;
    const q = skies.at[i], m = skies.seam[i];
    r(x, y0, K.col, a, q[0]); r(x, y0 + a, K.col, b, q[1]); r(x, y0 + a + b, K.col, sky - a - b, q[2]);
    if (m) { r(x - 4, y0, 8, a, m[0]); r(x - 4, y0 + a, 8, b, m[1]); r(x - 4, y0 + a + b, 8, sky - a - b, m[2]); }      // (where two skies meet, a strip of both)
    const night = nightAlpha(h);
    if (night > 0.3) for (let n = 0; n < 6; n++) r(x + 8 + ((i * 37 + n * 29) % (K.col - 16)), y0 + 8 + ((i * 53 + n * 41) % 76), 4, 4, '#ffffff', night * (0.5 + 0.5 * Math.sin(t * 2 + n * 1.7 + i)));
    if (h < TREELINE) for (let bx = 0; bx < K.col; bx += 8) { const th = 12 + ((i * 31 + bx * 7) % 20); r(x + bx, ground - th, 8, th, TREES[(bx / 8 + i) % 2], 0.9); }      // the forest's tree tops
    else if (night < 0.3 && h < 55000) { r(x + 10, y0 + 28, 28, 8, '#ffffff', 0.9); r(x + 18, y0 + 20, 16, 8, '#ffffff', 0.9); r(x + 56, y0 + 64, 24, 8, '#ffffff', 0.8); }      // the open sky's clouds
  }
  { const mx = x0 + K.w - 26, my = y0 + 22; r(mx, my, 12, 4, C.gold, 0.9); r(mx - 4, my + 4, 8, 8, C.gold, 0.9); r(mx, my + 12, 12, 4, C.gold, 0.9); }      // the moon over the last one
  // the lawn they stand on, and the earth under it with their numbers
  r(x0, ground, K.w, 8, C.grass); r(x0, ground, K.w, 4, C.grassLight); r(x0, ground + 8, K.w, K.foot - 8, C.barkShadow);
  for (let i = 0; i < K.n; i++) {
    const n = i + 1, cx = x0 + i * K.col + K.col / 2, wall = WALLS[i], top = ground - wall;
    const climbed = n < T.open, here = n === T.open, picked = n === game.pick;
    if (picked) r(x0 + i * K.col, y0, K.col, sky, '#ffffff', 0.12);
    if (n > T.open) {
      // a tower to come: its shadow (with an edge of light, or the night would swallow it)
      r(cx - 18, top, 36, wall, SHADOW); r(cx - 18, top, 4, wall, SHADOW_EDGE);
      g.blit(S.chartRoof, cx, top, { alpha, tint: SHADOW_ROOF });
    } else {
      // its wall: lit as far up as he has been (all of it once he has climbed it), with a gold mark at that height;
      // a course every few bricks, a window under the roof
      const lit = climbed ? wall : Math.round(wall * clamp((T.best[i] || 0) / towerHeight(route, i), 0, 1) / 4) * 4;
      r(cx - 18, top, 36, wall, UNLIT); r(cx + 14, top, 4, wall, SHADOW);
      if (lit > 0) { r(cx - 18, ground - lit, 36, lit, C.brickMid); r(cx - 18, ground - lit, 4, lit, C.brickLight); r(cx + 14, ground - lit, 4, lit, C.brickDark); }
      for (let y = ground - 16; y > top + 2; y -= 16) r(cx - 18, y, 36, 4, C.mortar, 0.35);
      if (!climbed && lit > 0) { r(cx - 30, ground - lit - 4, 12, 4, C.gold); r(cx - 30, ground - lit - 8, 4, 12, C.goldDark); }
      r(cx - 6, top + 8, 12, 12, here ? C.lanternGlow : C.uiDark);
      g.blit(S.chartRoof, cx, top, { alpha });
      if (climbed) g.blit(S.chartBow, cx, top - 42 + Math.round(Math.sin(t * 2.2 + i)) * 4, { alpha, glow: 0.3 * alpha });
      if (here) g.blit(S.chartHead, cx, top + 14, { alpha });
    }
    g.text(`${n}`, cx, ground + 21, 14, n > T.open ? '#8a7a66' : picked ? C.gold : '#f2e6c8', 'center', false, { alpha });
    if (picked) {
      // the one PLAY climbs: a gold frame round its column, an arrow over its roof
      const x = x0 + i * K.col;
      r(x, y0, K.col, 4, C.gold); r(x, y0 + K.h - 4, K.col, 4, C.gold); r(x, y0, 4, K.h, C.gold); r(x + K.col - 4, y0, 4, K.h, C.gold);
      g.blit(S.chartArrow, cx, Math.max(y0 + 30, top - 52) - Math.round(Math.abs(Math.sin(t * 4)) * 2) * 4, { alpha, glow: 0.4 * alpha });
    }
  }
  // in words: the tower PLAY climbs, how high it is, and how far he has been
  const n = game.pick, high = towerHeight(route, n - 1), best = T.best[n - 1] || 0;
  paint(g, `TOWER ${n}: ${high} m` + (n < T.open ? ', climbed' : best > 0 ? `, best ${best} m` : ''), W / 2, Y(K.y + K.h + 36), 16, 'center', { alpha });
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
