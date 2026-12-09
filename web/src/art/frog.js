import { makeSprite, tint, pixelLine } from './sprite.js';
import { PAL as C } from '../palette.js';

// The frog the witch turns the prince into (her trick `frog`, finale.js; and her spell that does not wear off,
// spells.js, where he is played as the frog: player.js FIGURES). Drawn big, so that he is seen: 34 x 36 art px,
// about as wide as the prince and half as high, looking right and a little toward us, anchor his feet. A fat
// round frog with eyes that stand up, a wide mouth, a cream belly, the prince's cheeks, and his crown, which he
// has kept. The poses are the player's (standing, bounceDown, bounceUp, jumpUp, falling, boosting, hurt):
//   sit     on his haunches, the hind legs folded: standing, and what he is at the top of a leap
//   land    the same with his eyes screwed up: the moment he comes down
//   croak   the same with his throat blown up: while he sits there before the next leap
//   leap    stretched out, the arms ahead and the long legs trailing
//   fall    spread out like a starfish, eyes wide
//   gape    the leap with his mouth wide open: the tongue is out (drawn by the player, from `mouth`)
//   kiss    the leap with his eyes shut and a blush (Rapunzel's kiss, finale.js)
const FROG = {
  hi: '#b9f27e', base: '#6fce4d', shade: '#42a348', dark: '#2a7b46',      // his skin: lime, lighter and yellower than the forest's leaves
  belly: '#f1f8c6', bellyShade: '#c9df98', sac: '#fffbe2',                // belly and the underside of his jaw; his throat blown up
  gum: '#8e2f47', tongue: '#ff8fa8',                                      // his open mouth, and the tongue (player.js draws it out in these)
};
export const FROG_LOOK = FROG;

// His crown, its band's left end at (x, y): three points, the middle one higher, a gem.
function crown(p, x, y) {
  p(x, y, 6, 2, C.gold); p(x + 5, y, 1, 2, C.goldDark); p(x, y + 1, 5, 1, C.goldDark);
  p(x, y - 2, 1, 2, C.gold); p(x + 2, y - 3, 2, 3, C.gold); p(x + 5, y - 2, 1, 2, C.goldDark);
  p(x + 2, y, 2, 1, C.gem);
}
// An eye that stands up on his head, its middle at (cx, cy): the bump, the white, the pupil. `eyes`: open (he
// looks ahead), up, wide, squint (screwed up), shut (glad), x.
function eye(t, cx, cy, eyes, far) {
  const { p, disc } = t;
  disc(cx, cy, 4, far ? FROG.shade : FROG.base);
  p(cx - 2, cy - 4, 4, 1, FROG.hi); p(cx - 3, cy - 3, 2, 1, FROG.hi);
  if (eyes === 'squint') { p(cx - 2, cy, 5, 1, FROG.dark); p(cx - 1, cy - 1, 1, 1, FROG.dark); p(cx + 2, cy - 1, 1, 1, FROG.dark); return; }
  if (eyes === 'shut') { p(cx - 2, cy - 1, 5, 1, FROG.dark); p(cx - 2, cy, 1, 1, FROG.dark); p(cx + 2, cy, 1, 1, FROG.dark); return; }
  disc(cx, cy, 3, C.white);
  if (eyes === 'x') { for (const d of [-1, 0, 1]) { p(cx + d, cy + d, 1, 1, C.black); p(cx + d, cy - d, 1, 1, C.black); } return; }
  const wide = eyes === 'wide', dx = eyes === 'up' ? 0 : 1, dy = eyes === 'up' ? -2 : wide ? 0 : -1;
  p(cx + dx - (wide ? 0 : 1), cy + dy, wide ? 2 : 2, wide ? 2 : 3, C.black);
  if (!wide) p(cx + dx - 1, cy + dy, 1, 1, C.white);      // a glint
}
// His head, its middle at (hx, hy): the crown between the eyes, the wide mouth. `mouth`: smile, o, open (the
// tongue is out); `throat`: blown up under his jaw; `blush`.
function head(t, hx, hy, o) {
  const { p, ellipse, disc } = t;
  eye(t, hx - 6, hy - 6, o.eyes, true);
  crown(p, hx - 3, hy - 10);
  ellipse(hx, hy, 11, 7, FROG.base);
  eye(t, hx + 5, hy - 6, o.eyes, false);
  p(hx - 4, hy - 6, 6, 1, FROG.hi); p(hx - 7, hy - 4, 3, 1, FROG.hi);       // the light on his brow
  // the underside of his jaw, and the throat
  ellipse(hx + 1, hy + 4, 9, 3, FROG.belly); p(hx - 6, hy + 6, 13, 1, FROG.bellyShade);
  if (o.throat) { disc(hx + 6, hy + 8, 5, FROG.sac); p(hx + 3, hy + 13, 7, 1, FROG.bellyShade); p(hx + 11, hy + 6, 1, 5, FROG.bellyShade); p(hx + 4, hy + 5, 4, 2, C.white); }
  p(hx + 7, hy - 1, 1, 1, FROG.dark); p(hx + 9, hy - 1, 1, 1, FROG.dark);   // nostrils
  if (o.mouth === 'open') {
    ellipse(hx + 2, hy + 2, 8, 4, FROG.gum); p(hx - 3, hy + 4, 9, 2, FROG.tongue); p(hx - 5, hy - 2, 15, 1, FROG.shade);
    p(hx - 6, hy + 6, 16, 1, FROG.belly);
  } else if (o.mouth === 'o') {
    p(hx - 8, hy + 2, 18, 1, FROG.dark); ellipse(hx + 4, hy + 3, 2, 2, FROG.gum);
  } else {
    p(hx - 8, hy + 2, 18, 1, FROG.dark); p(hx - 9, hy + 1, 1, 1, FROG.dark); p(hx + 10, hy + 1, 1, 1, FROG.dark);
  }
  p(hx + 7, hy + 4, 2, 1, C.cheek);
  if (o.blush) { p(hx + 6, hy + 3, 4, 2, C.cheek); p(hx - 7, hy + 3, 3, 2, C.cheek); }
}
// A webbed foot or hand lying flat, its heel at (x, y), toes to the side `d` (1 right, -1 left), `n` long.
function foot(p, x, y, d, n, color) {
  const x0 = d > 0 ? x : x - n + 1;
  p(x0, y, n, 1, color); p(x0 + (d > 0 ? 1 : 0), y + 1, n - 1, 1, FROG.shade);
  p(d > 0 ? x + n : x - n, y, 1, 1, color); p(d > 0 ? x + n - 2 : x - n + 2, y - 1, 1, 1, color);
}

function drawFrog(t, o) {
  const { p, ellipse } = t;
  const pose = o.pose;
  if (pose === 'sit') {
    // the hind leg, folded, and its long foot
    ellipse(8, 26, 6, 5, FROG.shade); ellipse(8, 25, 5, 4, FROG.base); p(5, 22, 4, 1, FROG.hi);
    foot(p, 4, 32, 1, 9, FROG.base);
    // the far arm, the body, the belly
    p(27, 26, 2, 6, FROG.shade); foot(p, 27, 32, 1, 4, FROG.shade);
    ellipse(16, 24, 10, 8, FROG.base); ellipse(19, 26, 7, 6, FROG.belly); p(14, 31, 11, 1, FROG.bellyShade); p(13, 32, 12, 1, FROG.shade);
    p(8, 18, 4, 1, FROG.hi);
    p(7, 21, 2, 1, FROG.shade); p(10, 23, 1, 1, FROG.shade); p(5, 26, 2, 1, FROG.dark); p(9, 28, 2, 1, FROG.dark); p(11, 19, 2, 1, FROG.shade);      // the spots on his back and his thigh
    // the arm before the belly, down to the ground
    p(21, 25, 3, 7, FROG.base); p(21, 25, 1, 7, FROG.shade); foot(p, 21, 32, 1, 5, FROG.base);
    head(t, 18, 14, o);
    return;
  }
  if (pose === 'fall') {
    // spread out: arms to either side, the legs out below, belly toward us
    pixelLine(p, 9, 20, 3, 16, FROG.base, 2); foot(p, 4, 14, -1, 4, FROG.base);
    pixelLine(p, 25, 20, 30, 16, FROG.shade, 2); foot(p, 30, 14, 1, 3, FROG.shade);
    pixelLine(p, 11, 27, 5, 31, FROG.base, 2); foot(p, 6, 32, -1, 5, FROG.base);
    pixelLine(p, 22, 27, 28, 31, FROG.shade, 2); foot(p, 28, 32, 1, 5, FROG.shade);
    ellipse(17, 23, 9, 7, FROG.base); ellipse(18, 24, 6, 5, FROG.belly); p(14, 29, 9, 1, FROG.bellyShade);
    head(t, 18, 13, o);
    return;
  }
  // leap, gape, kiss: stretched out upward, the arms thrown up, the long legs trailing with their toes down
  const flipper = (x, y, color) => { p(x, y, 3, 3, color); p(x - 1, y + 2, 1, 2, color); p(x + 1, y + 3, 1, 1, color); p(x + 3, y + 2, 1, 2, color); p(x, y + 2, 3, 1, FROG.shade); };
  pixelLine(p, 12, 24, 9, 29, FROG.shade, 3); flipper(8, 30, FROG.base);
  pixelLine(p, 18, 25, 20, 29, FROG.base, 3); flipper(20, 30, FROG.base);
  // the far arm, the body, the arm ahead
  pixelLine(p, 9, 19, 4, 12, FROG.shade, 2); foot(p, 5, 10, -1, 3, FROG.shade);
  ellipse(15, 21, 7, 6, FROG.base); ellipse(17, 22, 4, 5, FROG.belly); p(15, 27, 6, 1, FROG.bellyShade); p(9, 18, 3, 1, FROG.hi);
  p(8, 22, 2, 1, FROG.shade); p(10, 25, 1, 1, FROG.shade);
  pixelLine(p, 22, 20, 29, 13, FROG.base, 2); foot(p, 29, 11, 1, 3, FROG.base);
  head(t, 18, 12, o);
}

// The lily pad that lies on what the frog lands on under her spell (platforms.js, level.js makeSpellRow), 24 x 7
// art px, anchor the middle of its underside; `flower`: with a water lily on it. And a clump of bulrushes for
// a branch's end, 9 x 22, anchor its foot.
const POND = { pad: '#3f9a63', padHi: '#6cc487', padShade: '#2c7552', petal: '#ffd6ea', petalShade: '#ff9ad8', heart: '#ffe27a', stalk: '#5aa55a', stalkShade: '#3a7d4a', head: '#8a5636', headHi: '#b27748' };
function drawPad(t, flower) {
  const { p } = t;
  // (rows, not an ellipse: its edge is a leaf's, uneven, with the notch every lily pad has)
  const rows = [[5, 14], [2, 20], [0, 24], [1, 22], [4, 16]];
  rows.forEach(([x, n], i) => p(x, 2 + i, n, 1, i === 0 ? POND.padHi : i >= 3 ? POND.padShade : POND.pad));
  p(4, 3, 9, 1, POND.padHi); p(15, 4, 5, 1, POND.padHi);
  p(11, 4, 3, 1, POND.padShade); p(12, 5, 2, 2, POND.padShade);      // the notch, toward us
  p(2, 5, 1, 1, POND.padHi); p(20, 3, 1, 1, POND.padShade);
  if (flower) {
    p(16, 1, 5, 2, POND.petal); p(15, 2, 7, 1, POND.petalShade); p(17, 0, 1, 1, POND.petal); p(19, 0, 1, 1, POND.petal);
    p(18, 1, 1, 1, POND.heart); p(16, 3, 5, 1, POND.petalShade);
  }
}
function drawRushes(t) {
  const { p } = t;
  p(2, 6, 1, 16, POND.stalk); p(2, 1, 2, 6, POND.head); p(2, 1, 1, 5, POND.headHi); p(2, 0, 1, 1, POND.stalk);
  p(6, 10, 1, 12, POND.stalkShade); p(6, 5, 2, 6, POND.head); p(6, 5, 1, 5, POND.headHi); p(6, 4, 1, 1, POND.stalkShade);
  // their leaves, bent
  p(4, 12, 1, 10, POND.stalk); p(5, 10, 1, 3, POND.stalk); p(0, 15, 1, 7, POND.stalkShade); p(1, 13, 1, 3, POND.stalkShade); p(8, 14, 1, 8, POND.stalk);
}

// `right`: his poses facing right (he is mirrored on the draw call, `flip`); `rightSil` white silhouettes for
// the rims the power-ups draw; `kiss` for the scene (sitting in her arms, his eyes shut, a blush); `life` his head, for the lives in the HUD; `mouth`: where
// the tongue comes out of the gaping pose, px from his feet (to the side he faces, up).
export function buildFrog() {
  const mk = (o) => makeSprite(34, 36, (t) => drawFrog(t, o), undefined, { shift: [0, 2] });
  const right = {
    standing: mk({ pose: 'sit', eyes: 'open', mouth: 'smile' }),
    bounceDown: mk({ pose: 'sit', eyes: 'squint', mouth: 'smile' }),
    bounceUp: mk({ pose: 'sit', eyes: 'open', mouth: 'smile', throat: true }),
    jumpUp: mk({ pose: 'leap', eyes: 'up', mouth: 'smile' }),
    falling: mk({ pose: 'fall', eyes: 'wide', mouth: 'o' }),
    boosting: mk({ pose: 'leap', eyes: 'up', mouth: 'open' }),
    hurt: tint(mk({ pose: 'fall', eyes: 'x', mouth: 'o' }), '#ff2a2a', 0.45),
  };
  // (three shapes do for his seven poses: sitting, leaping, spread out)
  const sit = tint(right.bounceUp, '#ffffff', 1), leap = tint(right.boosting, '#ffffff', 1), fall = tint(right.falling, '#ffffff', 1);
  const rightSil = { standing: sit, bounceDown: sit, bounceUp: sit, jumpUp: leap, boosting: leap, falling: fall, hurt: fall };
  const kiss = mk({ pose: 'sit', eyes: 'shut', mouth: 'smile', blush: true });
  // his head: from his crown's points down to under his jaw, 24 columns about its middle
  const life = makeSprite(24, 21, (t) => head(t, 12, 13, { eyes: 'open', mouth: 'smile' }));
  return {
    right, rightSil, flip: true, kiss, life, lifeScale: 0.42, mouth: [12, 88],
    pad: [false, true].map((flower) => makeSprite(24, 7, (t) => drawPad(t, flower), { ax: 0.5, ay: 1 })),
    rushes: makeSprite(9, 22, drawRushes),
    // where his tongue would stick just now (world.js drawReach): a ring in its pink
    mark: makeSprite(9, 9, ({ ring, p }) => { ring(4, 4, 4, FROG.tongue); ring(4, 4, 3, FROG.tongue); p(2, 1, 2, 1, FROG.sac); p(1, 2, 1, 2, FROG.sac); }, { ax: 0.5, ay: 0.5 }),
  };
}
