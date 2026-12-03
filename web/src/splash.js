import { GRAVITY } from './config.js';
import { makeSprite } from './art/sprite.js';
import { buildWordmark, WORD_ADVANCE } from './art/logo.js';
import { buildPrince } from './art/prince.js';

// The splash: what is on screen from the page's first moments until the
// game is up. The wordmark with its letters hopping one after the other as
// on the title, the prince bouncing on the spot, and whose game it is (that
// line is in index.html). The art is the game's own, built here once more
// because the game's is not there yet: index.html asks for this module
// before main.js, and it and the few it needs arrive first.
//
// Building all the art (main.js boot) holds the page up for a moment, and
// that moment is what a splash is for. So everything on it moves by
// animations of transform and opacity alone, which a browser keeps running
// while the page is busy, and the start waits until the picture has been
// seen once (`seen`) before it gets busy.
//
// It is up for as long as the game takes to start. A plain start (nothing
// after a `?`) keeps it for SPLASH.min seconds at least, a tap ends that
// wait, and it fades into the game. A visit that tries something out
// (`?at=150`, ...) has it only while the game loads and takes it away at
// once: a check's picture has nothing in front of it. `?splash=1` shows it
// on such a visit as a plain start does, `?splash=8` keeps it for 8 s (to
// look at it), `?splash=0` shows none.
export const SPLASH = {
  min: 1.8,          // s a plain start keeps it up, counted from when it was first seen
  fade: 0.45,        // s it takes to fade into the game
  come: 0.3,         // s its picture takes to come up
  seen: 0.3,         // s at most that the start waits for it to be seen (a tab in the background draws no frame)
  font: 1.5,         // s at most that its line waits for the game's font
  // where things are: logical px from the middle of the game's box, y down
  sirY: -270, wordY: -142,   // the baselines of SIR and BOUNCEALOT, as far apart as on the title
  groundY: 306,              // what the prince bounces on
  // the letters' wave (title.js drawTitle): a hop of `hop` px every `every` s, each letter `lag` s after
  // the one before it, and a little squash while it rests
  wave: { hop: 12, every: 2 * Math.PI / 3, lag: 0.55 / 3, squash: 0.1 },
  bob: { by: 4, every: Math.PI },   // SIR's bob: px up and down, s for both
  // the prince's hop: its height in px and how long he is down on the spring; his poses come and go
  // as in a round (player.js pose: by how fast he rises and falls)
  rider: { apex: 150, crouch: 0.06, push: 0.06, rise: 350, fall: 250 },
  spot: { small: 0.62, faint: 0.45 },   // the spot he bounces on, at the hop's top: its size and how much is left of it
};
// The spot: a patch of the dark a little lighter, as a shadow would not show on it.
const LOOK = { spot: '#1f4143', spotHi: '#2a5553' };

const root = document.getElementById('splash');
const query = new URLSearchParams(location.search);
const asked = query.get('splash');
const none = !root || asked === '0';
const plain = [...query.keys()].length === 0;
const min = asked > 1 ? +asked : SPLASH.min;

const wait = (s) => new Promise((done) => setTimeout(done, s * 1000));
const frames = (n) => new Promise((done) => { const next = () => (n-- > 0 ? requestAnimationFrame(next) : done()); next(); });
const pct = (v) => `${(v * 100).toFixed(3)}%`;
// the arc of a throw as a timing function: up (fast, then slow) and down again
const UP = 'cubic-bezier(0.333, 0.667, 0.667, 1)', DOWN = 'cubic-bezier(0.333, 0, 0.667, 0.333)';
const SINE_UP = 'cubic-bezier(0.39, 0.575, 0.565, 1)', SINE_DOWN = 'cubic-bezier(0.47, 0, 0.745, 0.715)';
// What moves on it, kept so that it can be stopped when the splash goes.
const moving = [];
const forever = (el, keys, s, more) => { if (el.animate) moving.push(el.animate(keys, { duration: s * 1000, iterations: Infinity, ...more })); };

// A sprite's own canvas put into the page with its anchor at (x, y), in logical px from `parent`'s middle.
function put(parent, sprite, x, y) {
  const c = sprite.canvas;
  Object.assign(c.style, {
    width: `calc(var(--u) * ${sprite.w})`, height: `calc(var(--u) * ${sprite.h})`,
    left: `calc(50% + var(--u) * ${x - sprite.ax})`, top: `calc(50% + var(--u) * ${y - sprite.ay})`,
    transformOrigin: `${pct(sprite.ax / sprite.w)} ${pct(sprite.ay / sprite.h)}`,
  });
  parent.append(c);
  return c;
}

function wordmark(frame) {
  const S = SPLASH, { sir, letters } = buildWordmark();
  const bob = pct(S.bob.by / sir.h);
  forever(put(frame, sir, 0, S.sirY), [{ transform: `translateY(-${bob})` }, { transform: `translateY(${bob})` }], S.bob.every / 2,
    { direction: 'alternate', easing: 'ease-in-out' });
  letters.forEach((s, i) => {
    const at = (y, sx, sy) => `translateY(${pct(-y / s.h)}) scale(${sx}, ${sy})`, q = S.wave.squash;
    forever(put(frame, s, (i - (letters.length - 1) / 2) * WORD_ADVANCE, S.wordY), [
      { offset: 0, transform: at(0, 1, 1), easing: SINE_UP },
      { offset: 0.25, transform: at(S.wave.hop, 1, 1), easing: SINE_DOWN },
      { offset: 0.5, transform: at(0, 1, 1), easing: 'linear' },
      { offset: 0.6, transform: at(0, 1, 1), easing: 'ease-in-out' },
      { offset: 0.75, transform: at(0, 1 + q, 1 - q), easing: 'ease-in-out' },
      { offset: 0.9, transform: at(0, 1, 1), easing: 'linear' },
      { offset: 1, transform: at(0, 1, 1) },
    ], S.wave.every, { delay: i * S.wave.lag * 1000 });
  });
}

// The prince, hopping on the spot: one hop is a crouch on the spring and a throw up and down. His poses
// lie over each other and take turns by their opacity.
function rider(frame) {
  const S = SPLASH, R = S.rider, poses = buildPrince().right;
  const v0 = Math.sqrt(2 * GRAVITY * R.apex), up = v0 / GRAVITY, T = R.crouch + 2 * up;
  const top = (R.crouch + up) / T, off = R.crouch / T;
  const spot = makeSprite(30, 5, ({ p }) => {
    p(4, 0, 22, 1, LOOK.spot); p(1, 1, 28, 1, LOOK.spot); p(0, 2, 30, 1, LOOK.spot); p(1, 3, 28, 1, LOOK.spot); p(5, 4, 20, 1, LOOK.spot);
    p(8, 1, 14, 1, LOOK.spotHi); p(6, 2, 18, 1, LOOK.spotHi);
  }, { ax: 0.5, ay: 0.5 });
  forever(put(frame, spot, 0, S.groundY), [
    { offset: 0, transform: 'scale(1)', opacity: 1, easing: 'linear' },
    { offset: off, transform: 'scale(1)', opacity: 1, easing: UP },
    { offset: top, transform: `scale(${S.spot.small})`, opacity: S.spot.faint, easing: DOWN },
    { offset: 1, transform: 'scale(1)', opacity: 1 },
  ], T);
  const hop = document.createElement('div');
  const h = poses.standing.h;
  Object.assign(hop.style, { left: '50%', top: `calc(50% + var(--u) * ${S.groundY - h})`, width: '0', height: `calc(var(--u) * ${h})` });
  frame.append(hop);
  forever(hop, [
    { offset: 0, transform: 'translateY(0%)', easing: 'linear' },
    { offset: off, transform: 'translateY(0%)', easing: UP },
    { offset: top, transform: `translateY(${pct(-R.apex / h)})`, easing: DOWN },
    { offset: 1, transform: 'translateY(0%)' },
  ], T);
  // when each pose is seen, in seconds of the hop
  const rising = (v0 - R.rise) / GRAVITY, falling = up + R.fall / GRAVITY;
  const turns = [
    ['bounceDown', 0, R.crouch], ['bounceUp', R.crouch, R.crouch + R.push], ['jumpUp', R.crouch + R.push, R.crouch + rising],
    ['standing', R.crouch + rising, R.crouch + falling], ['falling', R.crouch + falling, T],
  ];
  for (const [pose, from, to] of turns) {
    const c = put(hop, poses[pose], 0, 0), a = from / T, b = to / T;
    Object.assign(c.style, { left: `calc(var(--u) * ${-poses[pose].ax})`, top: '0', opacity: pose === 'standing' ? '1' : '0' });
    forever(c, [
      { offset: 0, opacity: a <= 0 ? 1 : 0 },
      ...(a > 0 ? [{ offset: a, opacity: 0 }, { offset: a, opacity: 1 }] : []),
      ...(b < 1 ? [{ offset: b, opacity: 1 }, { offset: b, opacity: 0 }] : []),
      { offset: 1, opacity: b >= 1 ? 1 : 0 },
    ], T);
  }
}

export const splash = {
  up: !none,                                     // it is on screen
  holds: !none && (plain || (asked != null)),    // it stays for its time and fades into the game
  min,
  seenAt: 0,                                     // when it was first seen (ms of the page)
  seen: Promise.resolve(),                       // it has been seen: the start may hold the page up now
  held: Promise.resolve(),                       // it has been up for its time (at once where it does not hold)
  // Away with it, for the game is up (or cannot start): faded where it held, at once where it did not.
  leave(now = !this.holds) {
    if (!this.up) return;
    this.up = false;
    const gone = () => { root.remove(); for (const a of moving.splice(0)) a.cancel(); };
    if (now || !root.animate) { gone(); return; }
    root.style.pointerEvents = 'none';
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SPLASH.fade * 1000, easing: 'ease-in', fill: 'forwards' }).finished.then(gone, gone);
  },
};

if (none) { if (root) root.remove(); } else {
  const frame = document.getElementById('splash-frame'), by = document.getElementById('splash-by');
  try {
    wordmark(frame);
    rider(frame);
    if (frame.animate) frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SPLASH.come * 1000, easing: 'ease-out' });
  } catch (err) {
    console.warn('The splash has no picture', err);   // the game starts all the same
  }
  // its line is set in the game's font, and is not seen in another one first
  const lettered = () => by && by.classList.add('lettered');
  if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('16px "Press Start 2P"'), wait(SPLASH.font)]).then(lettered, lettered);
  else lettered();
  const tapped = new Promise((done) => root.addEventListener('pointerdown', done, { once: true }));
  splash.seen = Promise.race([frames(2), wait(SPLASH.seen)]).then(() => { splash.seenAt = performance.now(); });
  if (splash.holds) splash.held = splash.seen.then(() => Promise.race([wait(min), tapped]));
}
