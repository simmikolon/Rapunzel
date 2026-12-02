import { makeSprite, tint } from './sprite.js';
import { PAL as C } from '../palette.js';
import { RNG } from '../util.js';
import { PRINCE_POSES, princeHeadTop, PRINCE_SIZE } from './prince.js';
import { recede } from './interior.js';

// Christmas (weather.js CHRISTMAS says when; background.js, lights.js and
// player.js say where): what is put up for it, all of it small pieces laid
// over the picture as it is. On the lawn a little fir with a star, baubles
// and parcels under it, and a snowman somebody built in the prince's
// likeness (he has his crown); on the tower a garland of fir under a
// string course, hung in swags with a bow where it is fixed, and a wreath
// on a storey's blind side; and for the prince a red cap with a bobble,
// pulled on under his crown. Inside the tower (interior.js) the same
// garland hangs on the walkways' rails, a fir stands in the hall and in
// the parlour, and a paper star hangs in every window; in the night sky a
// sleigh crosses the moon; and snow lies on the bulbs of the strings of
// lights. The lights on the fir and the garland are not in the sprites:
// the code draws them, so that they twinkle and glow.
//
// Ramps of its own: fir green (cooler and deeper than the lawn's and the
// leaves'), the red of bows, berries and the cap, and the snow's (the
// lawn's body and hollow, weather.js LAWN, with a white above and a blue
// below them).
export const FIR = { hi: '#63b25c', base: '#2f7f47', shade: '#1e5c3b', dark: '#133f2e' };
export const RED = { hi: '#ff8f7c', base: '#e2433c', shade: '#a92733', dark: '#701827' };
const SNOW = { hi: '#ffffff', base: '#e7eef9', shade: '#bccde3', dark: '#93a8c6' };
const GOLD = { hi: C.sun1, base: C.sun2, shade: C.sun3 };
const BLUE = { hi: '#9cc4ff', base: C.tunicHi, shade: C.tunic };
const COAL = '#33333d';
// The lights the code hangs on the fir and on a garland, in turn.
export const XMAS_LIGHTS = ['#fff1c4', '#ff6a55', '#ffd84a', '#7fe08a', '#8fd0ff'];

// A bauble: two art pixels square, its window upper left, its far side lower right.
function bauble(p, x, y, k) { p(x, y, 2, 2, k.base); p(x, y, 1, 1, k.hi); p(x + 1, y + 1, 1, 1, k.shade); }

// --- the fir on the lawn -------------------------------------------------------------------------------------------
// 31 x 49 art px, its foot in the lawn (the anchor): nearly the prince's height. Four skirts of boughs, each wider
// than the one above and hanging over the next; lit from the upper left, in shade on the right and under each
// skirt; snow lies where a skirt steps out; a gold star on its tip. `TREE.lights`: where the code puts its candles
// (art px from the sprite's left and top), `TREE.star`: the star's middle. Indoors (`snow` false) it is the same
// fir without the snow.
export const TREE = {
  w: 31, h: 49, star: [15, 2],
  lights: [[15, 6], [12, 11], [18, 13], [9, 18], [15, 17], [21, 20], [6, 26], [12, 24], [18, 27], [24, 30], [10, 31], [16, 22], [3, 37], [8, 35], [14, 38], [20, 36], [26, 40], [22, 33]],
};
const SKIRTS = [
  { top: 4, half: [0, 1, 1, 2, 2, 3, 3, 4] },
  { top: 10, half: [2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7] },
  { top: 19, half: [4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10] },
  { top: 30, half: [6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 13] },
];
function drawTree(t, snow = true) {
  const { p } = t, cx = 15, rng = new RNG(2412);
  // the trunk
  p(14, 41, 3, 8, C.barkMid); p(14, 41, 1, 8, C.barkLight); p(16, 41, 1, 8, C.barkDark);
  for (let s = SKIRTS.length - 1; s >= 0; s--) {
    const K = SKIRTS[s], n = K.half.length;
    for (let i = 0; i < n; i++) {
      const y = K.top + i, hw = K.half[i], last = i === n - 1;
      p(cx - hw, y, hw * 2 + 1, 1, last ? FIR.dark : FIR.base);
      if (!last) {
        // the far side in shade, a lit edge on the near one, and here and there a needle of either
        const sh = Math.max(1, Math.round(hw * 0.6));
        p(cx + hw - sh + 1, y, sh, 1, FIR.shade);
        if (hw > 0) p(cx - hw, y, 1, 1, FIR.hi);
        if (hw > 2 && rng.chance(0.5)) p(cx - hw + 1 + rng.int(0, 1), y, 1, 1, FIR.hi);
        if (hw > 3 && rng.chance(0.4)) p(cx + rng.int(-1, 1), y, 1, 1, FIR.shade);
      }
      // snow where the skirt steps out: on the step itself, more of it on the side the light comes from
      if (snow && i > 0 && hw > K.half[i - 1]) { p(cx - hw, y, 2, 1, SNOW.hi); p(cx + hw, y, 1, 1, SNOW.shade); }
    }
    // the skirt's hem: tips of boughs hanging a pixel lower, not evenly
    const y = K.top + n, hw = K.half[n - 1];
    for (let x = cx - hw; x <= cx + hw; x++) if ((x + s) % 3 !== 0 && rng.chance(0.75)) p(x, y, 1, 1, x > cx + 1 ? FIR.dark : FIR.shade);
    p(cx - hw - 1, y - 1, 1, 1, FIR.base); p(cx + hw + 1, y - 1, 1, 1, FIR.dark);      // and its two ends reach out
  }
  if (snow) p(cx - 1, 4, 3, 1, SNOW.hi);      // a cap of snow under the star
  // baubles, hand-placed: red, gold and blue
  for (const [x, y, k] of [[13, 8, RED], [17, 10, GOLD], [10, 15, GOLD], [14, 14, BLUE], [19, 17, RED], [7, 23, RED], [13, 21, BLUE], [18, 24, GOLD], [22, 27, BLUE], [9, 28, GOLD], [15, 29, RED],
    [5, 34, BLUE], [11, 36, RED], [17, 34, GOLD], [23, 37, RED], [7, 39, GOLD], [19, 39, BLUE], [26, 38, GOLD]]) bauble(p, x, y, k);
  // the star
  p(15, 0, 1, 1, GOLD.hi); p(14, 1, 3, 1, GOLD.base); p(13, 2, 5, 1, GOLD.base); p(14, 3, 3, 1, GOLD.base); p(14, 4, 1, 1, GOLD.shade); p(16, 4, 1, 1, GOLD.shade);
  p(14, 1, 2, 2, GOLD.hi); p(16, 3, 1, 1, GOLD.shade); p(17, 2, 1, 1, GOLD.shade);
}

// Parcels under it, 24 x 11 art px: a red one with a gold ribbon, a small blue one, a green one with a red ribbon.
// Each has a lighter lid, a darker far side and a bow on top.
function drawGifts(t) {
  const { p } = t;
  const box = (x, y, w, h, k, ribbon, rx) => {
    p(x, y, w, h, k.base); p(x, y, w, 1, k.hi); p(x + w - 1, y + 1, 1, h - 1, k.shade); p(x, y + h - 1, w, 1, k.shade);
    p(x + rx, y, 1, h, ribbon.base); p(x + rx, y, 1, 1, ribbon.hi);
    p(x + rx - 2, y - 2, 2, 2, ribbon.base); p(x + rx + 1, y - 2, 2, 2, ribbon.base); p(x + rx - 2, y - 2, 1, 1, ribbon.hi); p(x + rx + 2, y - 1, 1, 1, ribbon.shade); p(x + rx, y - 1, 1, 1, ribbon.shade);
  };
  box(0, 3, 9, 8, RED, GOLD, 4);
  box(16, 4, 8, 7, { hi: FIR.hi, base: FIR.base, shade: FIR.shade }, RED, 3);
  box(9, 6, 7, 5, BLUE, { hi: SNOW.hi, base: SNOW.base, shade: SNOW.shade }, 3);
}

// --- the snowman ---------------------------------------------------------------------------------------------------
// 21 x 30 art px, on the lawn (the anchor is his foot). Two balls of snow, coal for eyes, a smile and buttons, a
// carrot, a red scarf with its end hanging, twigs for arms, one of them raised; and the prince's crown, which is
// what makes him his.
function drawSnowman(t) {
  const { p, disc, ellipse, line } = t;
  // arms first: twigs, behind the body
  line(4, 21, 1, 17, C.barkDark); p(0, 16, 1, 1, C.barkDark); p(2, 16, 1, 2, C.barkDark);
  line(16, 20, 19, 14, C.barkDark); p(20, 13, 1, 1, C.barkDark); p(18, 13, 1, 2, C.barkDark);
  // the body
  ellipse(10, 23, 7, 6, SNOW.base);
  p(5, 19, 3, 2, SNOW.hi); p(4, 21, 2, 2, SNOW.hi); p(7, 18, 3, 1, SNOW.hi);
  p(16, 21, 1, 6, SNOW.shade); p(15, 26, 2, 2, SNOW.shade); p(6, 28, 9, 1, SNOW.shade); p(8, 29, 6, 1, SNOW.dark); p(15, 27, 1, 1, SNOW.dark);
  p(10, 21, 1, 1, COAL); p(10, 24, 1, 1, COAL);
  // the head
  disc(10, 10, 5, SNOW.base);
  p(6, 7, 3, 2, SNOW.hi); p(7, 6, 3, 1, SNOW.hi); p(5, 9, 1, 2, SNOW.hi);
  p(15, 9, 1, 4, SNOW.shade); p(14, 13, 1, 1, SNOW.shade); p(8, 15, 5, 1, SNOW.shade);
  p(8, 9, 1, 2, C.black); p(12, 9, 1, 2, C.black);
  p(10, 11, 3, 1, C.sun3); p(13, 11, 2, 1, C.flame3); p(10, 12, 2, 1, C.flame4);      // the carrot, pointing off to the right
  p(7, 13, 1, 1, COAL); p(8, 14, 1, 1, COAL); p(11, 14, 2, 1, COAL); p(13, 13, 1, 1, COAL);
  // the scarf, wound once and its end hanging down in front, a fringe at its foot
  p(5, 15, 11, 2, RED.base); p(5, 15, 6, 1, RED.hi); p(14, 16, 2, 1, RED.shade);
  p(6, 17, 3, 5, RED.base); p(6, 17, 1, 5, RED.hi); p(8, 18, 1, 4, RED.shade); p(6, 22, 1, 1, RED.shade); p(8, 22, 1, 1, RED.shade);
  // the crown
  p(7, 5, 7, 1, C.gold); p(7, 4, 2, 1, C.gold); p(10, 4, 1, 1, C.gold); p(12, 4, 2, 1, C.gold); p(7, 3, 1, 1, C.gold); p(10, 3, 1, 1, C.gold); p(13, 3, 1, 1, C.gold);
  p(10, 5, 1, 1, C.gem); p(7, 5, 1, 1, C.goldDark); p(13, 5, 1, 1, C.goldDark);
}

// --- on the tower ----------------------------------------------------------------------------------------------------
// A wreath, 17 x 19 art px, hung by its bow (the anchor is the bow's top): a ring of fir, lit upper left, with
// berries in it and a red bow on top whose ends hang into the ring.
function drawWreath(t) {
  const { p } = t, rng = new RNG(612), cx = 8, cy = 11;
  for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) {
    const d = Math.hypot(x, y) + rng.range(-0.55, 0.55);      // (a ragged edge inside and out: needles)
    if (d < 3.4 || d > 7.3) continue;
    const lit = x + y < -3, far = x + y > 4;
    p(cx + x, cy + y, 1, 1, lit ? (rng.chance(0.55) ? FIR.hi : FIR.base) : far ? (rng.chance(0.5) ? FIR.dark : FIR.shade) : rng.chance(0.25) ? FIR.shade : FIR.base);
  }
  for (const [x, y] of [[3, 9], [5, 15], [12, 16], [13, 8], [9, 17], [2, 13]]) { p(x, y, 1, 1, RED.base); p(x, y - 1, 1, 1, RED.hi); }
  // the bow
  p(8, 0, 1, 2, RED.shade);
  p(4, 2, 4, 3, RED.base); p(9, 2, 4, 3, RED.base); p(4, 2, 2, 1, RED.hi); p(9, 2, 2, 1, RED.hi); p(12, 4, 1, 1, RED.shade); p(6, 4, 2, 1, RED.shade); p(4, 3, 1, 1, RED.hi);
  p(8, 2, 1, 3, RED.shade);
  p(6, 5, 2, 4, RED.base); p(9, 5, 2, 4, RED.base); p(6, 5, 1, 4, RED.hi); p(10, 6, 1, 3, RED.shade); p(6, 9, 1, 1, RED.shade); p(10, 9, 1, 1, RED.dark);
}

// A swag of the garland, 22 x 10 art px, to be laid side by side (the anchor is its upper left corner, where it
// is fixed): a rope of fir that hangs between two fixings, lit along its top, snow on its shoulders.
// `SWAG.at(x)`: how far down its upper edge is at x (art px), for what the code hangs on it.
export const SWAG = { w: 22, h: 10, lights: [4, 11, 17], at: (x) => 1 + Math.round(4.6 * (1 - ((x - 10.5) / 10.5) ** 2)) };
function drawSwag(t, snow = true) {
  const { p } = t, rng = new RNG(1206);
  for (let x = 0; x < SWAG.w; x++) {
    const y = SWAG.at(x);
    p(x, y, 1, 3, FIR.base);
    p(x, y, 1, 1, rng.chance(0.6) ? FIR.hi : FIR.base);
    p(x, y + 2, 1, 1, rng.chance(0.7) ? FIR.dark : FIR.shade);
    if (rng.chance(0.35)) p(x, y + 3, 1, 1, FIR.shade);      // a needle hanging out of it
    if (rng.chance(0.2)) p(x, y - 1, 1, 1, FIR.base);        // and one standing up
  }
  if (snow) for (const x of [1, 2, 3, 5, 17, 19, 20]) p(x, SWAG.at(x) - (x % 2), 1, 1, SNOW.hi);
}
// The bow at a fixing, 7 x 7 art px (the anchor is its knot).
function drawBow(t) {
  const { p } = t;
  p(0, 0, 3, 3, RED.base); p(4, 0, 3, 3, RED.base); p(0, 0, 2, 1, RED.hi); p(4, 0, 2, 1, RED.hi); p(0, 1, 1, 1, RED.hi); p(2, 2, 1, 1, RED.shade); p(6, 2, 1, 1, RED.shade);
  p(3, 1, 1, 2, RED.shade);
  p(2, 3, 1, 3, RED.base); p(1, 5, 1, 2, RED.base); p(4, 3, 1, 3, RED.base); p(5, 5, 1, 2, RED.shade); p(4, 5, 1, 1, RED.shade);
}

// --- in the windows, on the bulbs, across the moon ---------------------------------------------------------------------
// A paper star for a window inside the tower, 13 x 15 art px, hung on a thread (the anchor is the thread's top): four
// long points and four short ones between them, lit from inside, so it is brightest at its heart and deeper toward
// its tips. Red paper, not gold: a gold star that glows is a sun, and suns are what he collects. `STAR.heart`: its
// middle, art px under the anchor; `STAR.light`: the colour of the light it gives.
export const STAR = { w: 13, h: 15, heart: 8, light: '#ff9a78' };
const PAPER = { hi: '#fff3d6', base: '#ff8f6e', shade: RED.base, deep: RED.shade };
function drawStar(t) {
  const { p } = t, cx = 6, cy = STAR.heart;
  p(cx, 0, 1, 2, C.barkDark);      // the thread
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
    const ax = Math.abs(x), ay = Math.abs(y), far = Math.max(ax, ay), near = Math.min(ax, ay);
    const long = near <= (far <= 1 ? 2 : far <= 3 ? 1 : 0), short = ax === ay && ax <= 3, heart = ax + ay <= 3;
    if (!long && !short && !heart) continue;
    const d = ax + ay;
    p(cx + x, cy + y, 1, 1, d <= 1 ? PAPER.hi : d <= 3 ? PAPER.base : d <= 5 ? PAPER.shade : PAPER.deep);
  }
  p(cx - 1, cy - 1, 1, 1, PAPER.hi);
}
// Snow on a bulb of the strings of lights (art/lights.js: 7 x 9, hanging by its socket), 7 x 4 art px: a cap on the
// socket and a fleck on either shoulder of the glass. Its anchor is the bulb's, a row down, so that it is drawn where
// the bulb is and swings with it.
function drawBulbSnow(t) {
  const { p } = t;
  p(2, 0, 3, 1, SNOW.hi); p(4, 0, 1, 1, SNOW.base); p(1, 1, 1, 1, SNOW.hi); p(5, 1, 1, 1, SNOW.shade);
  p(1, 3, 1, 1, SNOW.hi); p(5, 3, 1, 1, SNOW.base);
}
// The sleigh that crosses the moon, 35 x 13 art px, flying to the right (the anchor is its middle): two reindeer in
// harness, the leading one with a red nose, and behind them the sleigh on its gold runner with a sack and its
// driver in red, his cap's bobble flying. Two frames of the gallop: the legs stretched, and gathered under them.
// Lit from above: the backs are the light plane, legs and bellies the dark one. `SLEIGH.nose`: where the red nose is,
// art px from the sprite's left and top, for its glow.
export const SLEIGH = { w: 35, h: 13, nose: [33, 5] };
function drawSleigh(t, frame) {
  const { p } = t;
  // the runner, curled up in front, and its two struts
  p(0, 12, 12, 1, GOLD.base); p(0, 12, 4, 1, GOLD.hi); p(12, 11, 1, 1, GOLD.base); p(13, 10, 1, 1, GOLD.shade); p(2, 11, 1, 1, GOLD.shade); p(8, 11, 1, 1, GOLD.shade);
  // the sleigh's body: a high back, a low front
  p(1, 8, 10, 3, RED.base); p(1, 8, 10, 1, RED.hi); p(1, 10, 10, 1, RED.shade); p(1, 5, 2, 3, RED.base); p(1, 5, 1, 3, RED.hi); p(10, 7, 2, 2, RED.base); p(11, 7, 1, 1, RED.shade);
  // the sack behind him
  p(3, 3, 3, 5, C.barkMid); p(3, 3, 2, 1, C.barkLight); p(5, 4, 1, 4, C.barkDark); p(4, 2, 1, 1, C.rope);
  // the driver: red coat, white trim, a beard, the cap with its bobble flying behind
  p(6, 5, 3, 3, RED.base); p(6, 5, 1, 3, RED.hi); p(6, 7, 3, 1, SNOW.hi);
  p(7, 3, 2, 2, C.skin); p(8, 4, 1, 1, SNOW.hi); p(7, 5, 2, 1, SNOW.hi);
  p(6, 1, 3, 2, RED.base); p(7, 1, 2, 1, RED.hi); p(6, 3, 3, 1, SNOW.hi); p(5, 1, 1, 1, RED.shade); p(4, 0, 1, 1, SNOW.hi);
  // the reins and the trace between the two
  p(9, 6, 8, 1, C.barkDark); p(22, 7, 4, 1, C.barkDark);
  // the two reindeer
  for (const [x, lead] of [[15, false], [25, true]]) {
    p(x, 6, 6, 2, C.fur); p(x, 6, 6, 1, C.furHi); p(x, 7, 2, 1, C.furDark); p(x - 1, 6, 1, 1, C.belly);      // the body, the scut
    p(x + 5, 4, 2, 2, C.fur); p(x + 5, 4, 2, 1, C.furHi); p(x + 6, 3, 2, 2, C.fur); p(x + 6, 3, 1, 1, C.furHi); p(x + 7, 5, 1, 1, lead ? RED.base : C.furDark);      // neck, head, nose
    p(x + 5, 1, 1, 2, C.barkLight); p(x + 6, 0, 1, 1, C.barkLight); p(x + 7, 2, 1, 1, C.barkLight); p(x + 4, 2, 1, 1, C.barkLight);      // the antlers
    if (frame === 0) { p(x + 5, 8, 1, 1, C.furDark); p(x + 6, 9, 2, 1, C.furDark); p(x, 8, 1, 1, C.furDark); p(x - 2, 9, 2, 1, C.furDark); }      // stretched out
    else { p(x + 4, 8, 1, 2, C.furDark); p(x + 5, 10, 1, 1, C.furDark); p(x + 1, 8, 1, 2, C.furDark); p(x + 2, 10, 1, 1, C.furDark); }                // gathered under
  }
}

// --- the prince's cap ------------------------------------------------------------------------------------------------
// A red cap pulled on under his crown, so that the crown is its brim and he is the prince still: its cone comes up
// between the crown's points and tips over to the right, a white bobble on its end. `up`: on the way down it
// stands up in the wind, as his hair does. It is drawn where his head is in each pose (art/prince.js
// princeHeadTop), on a canvas of its own whose anchor is his: the tip of his pogo stick. So the code draws it with
// the very options it draws him with, and it turns, squashes and flips as he does.
const CAP = { x: PRINCE_SIZE.crown, w: 11, h: 9 };      // its canvas: from the column of his sprite where his crown begins, this wide, and this far up from his crown's band
function drawCap(t, up) {
  const { p } = t, y = CAP.h;      // (y: the row of the crown's band, one below this canvas)
  // between the crown's points (they are at columns 0, 3 and 4, 7 of the crown; its gaps show the cap)
  p(1, y - 3, 2, 1, RED.base); p(4, y - 3, 3, 1, RED.base); p(2, y - 2, 1, 1, RED.shade); p(5, y - 2, 1, 1, RED.shade);
  if (up) {
    p(1, y - 5, 6, 2, RED.base); p(1, y - 5, 2, 2, RED.hi); p(6, y - 4, 1, 1, RED.shade);
    p(2, y - 7, 4, 2, RED.base); p(2, y - 7, 1, 2, RED.hi); p(5, y - 6, 1, 1, RED.shade);
    p(3, y - 8, 2, 1, RED.base);
    p(3, y - 9, 2, 1, SNOW.hi); p(4, y - 9, 1, 1, SNOW.shade);      // (the bobble's top is cut by the canvas on purpose: two rows of it are enough)
    return;
  }
  p(1, y - 5, 6, 2, RED.base); p(1, y - 5, 2, 1, RED.hi); p(1, y - 4, 1, 1, RED.hi); p(6, y - 4, 1, 1, RED.shade);
  p(3, y - 7, 5, 2, RED.base); p(3, y - 7, 2, 1, RED.hi); p(7, y - 6, 1, 1, RED.shade);
  p(6, y - 8, 3, 1, RED.base); p(8, y - 7, 2, 2, RED.shade); p(8, y - 7, 1, 1, RED.base);
  p(9, y - 5, 2, 2, SNOW.hi); p(10, y - 4, 1, 1, SNOW.shade);      // the bobble, hanging beside his crown
}
// A cap for each of the prince's poses: { pose: sprite }.
function buildCaps() {
  const made = new Map(), caps = {};
  for (const [pose, o] of Object.entries(PRINCE_POSES)) {
    const head = princeHeadTop(o), up = o.hair === 'up', key = head + (up ? 'u' : 'f') + (o.hurt ? 'h' : '');
    if (!made.has(key)) {
      // (the crown's band is the row above his head's top; the canvas ends above it)
      const top = head - 1 - CAP.h;
      let s = makeSprite(CAP.w, CAP.h, (t) => drawCap(t, up), undefined, { axPx: (PRINCE_SIZE.w / 2 - CAP.x) * 4, ayPx: (PRINCE_SIZE.h - top) * 4 });
      if (o.hurt) s = tint(s, PRINCE_SIZE.hurt[0], PRINCE_SIZE.hurt[1]);
      made.set(key, s);
    }
    caps[pose] = made.get(key);
  }
  return caps;
}

// How far the pieces that hang and stand inside the tower step back toward its wall (art/interior.js recede; the
// fir least: its candles shine).
const INSIDE = { swag: 0.26, bow: 0.2, fir: 0.1 };
export function buildXmas() {
  const swag = (snow) => makeSprite(SWAG.w, SWAG.h, (t) => drawSwag(t, snow), { ax: 0, ay: 0 });
  const bow = () => makeSprite(7, 7, drawBow, undefined, { axPx: 3.5 * 4, ayPx: 1.5 * 4 });
  return {
    tree: makeSprite(TREE.w, TREE.h, drawTree),
    gifts: makeSprite(24, 11, drawGifts),
    snowman: makeSprite(21, 30, drawSnowman),
    wreath: makeSprite(17, 19, drawWreath, { ax: 0.5, ay: 0 }),
    swag: swag(true),
    bow: bow(),
    caps: buildCaps(),
    // a garland without the snow, as it hangs under a roof: on the title's sign in full colour, inside stepped back
    swagDry: swag(false),
    inside: { swag: recede(swag(false), INSIDE.swag), bow: recede(bow(), INSIDE.bow), fir: recede(makeSprite(TREE.w, TREE.h, (t) => drawTree(t, false)), INSIDE.fir) },
    star: makeSprite(STAR.w, STAR.h, drawStar, { ax: 0.5, ay: 0 }),
    bulbSnow: makeSprite(7, 4, drawBulbSnow, undefined, { axPx: 3.5 * 4, ayPx: 4 }),
    sleigh: [0, 1].map((f) => makeSprite(SLEIGH.w, SLEIGH.h, (t) => drawSleigh(t, f), { ax: 0.5, ay: 0.5 })),
  };
}
