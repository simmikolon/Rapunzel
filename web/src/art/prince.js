import { makeSprite, flipH, tint } from './sprite.js';
import { PAL as C } from '../palette.js';

// The prince on his pogo stick, which is a hobby horse: a stuffed white
// horse's head on top of its pole, the joke of the whole thing (the
// original app icon has it). He rides it as one rides a hobby horse: seen
// from the side and a little from the front, the pole stands before him
// and the horse's head is in front of his chest, looking the way he goes;
// he stands a little behind the pole, toward his cape. 30 x 58 art pixels
// = 120 x 232 logical; he is as tall as the original RPPlayerEntity's
// texture. Anchor: bottom-center (the rubber tip of the pogo stick, the
// pole is the sprite's middle).
//
// All poses come from one parametrized drawing so proportions stay
// consistent: springGap (1 compressed .. 3 extended), legBend (0..3),
// hair / cape direction, eyes and an optional boost flame. The rows follow
// from the spring (princeHeadTop below); what is put on him for a season
// is fitted to them (art/xmas.js).

// The hobby horse's head, 14 x 14 art px, looking the way he rides: two
// ears, a long face, a chestnut mane in tufts down its neck, a button eye
// with a glint, a pink muzzle, a red halter with a gold ring (his rein runs
// from it to his right hand on the mane), and a gold band where it sits on
// the pole. Hand placed, from a map: `.` is nothing.
const HORSE = [
  '.....s.W......',
  '....hsWPW.....',
  '...hMsWWWW....',
  '..hMMWWWWWW...',
  '.hMMWWEGWWWW..',
  'hMMMWWEEWWWWW.',
  '.hMMWWWWWWRPPP',
  'hMMMsWWWWWRPPP',
  '.mMMssWWWWRPnP',
  'hmMsssWWWsOPPp',
  '.mMMsssssd.pp.',
  '..mMssssd.....',
  '..mMsssd......',
  '..yYYYYy......',
];
const HORSE_COL = {
  W: C.horse, s: C.horseShade, d: C.horseDeep, h: C.maneHi, M: C.mane, m: C.maneDark,
  P: C.muzzle, p: C.muzzleShade, n: C.nostril, E: C.black, G: C.white,
  R: C.bridle, r: C.bridleDark, O: C.gold, Y: C.gold, y: C.goldDark,
};
// Its button eye (the map's, at 6, 4) makes the face he makes: shut when he
// squints, wide open when he falls, crossed out when he is hit.
function drawHorse(p, hx, hy, eyes) {
  HORSE.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') p(hx + x, hy + y, 1, 1, HORSE_COL[row[x]]); });
  const ex = hx + 6, ey = hy + 4;
  if (eyes === 'squint') { p(ex, ey, 2, 2, C.horse); p(ex - 1, ey + 1, 3, 1, C.black); }
  else if (eyes === 'wide') { p(ex, ey - 1, 2, 3, C.black); p(ex + 1, ey - 1, 1, 1, C.white); }
  else if (eyes === 'x') { p(ex, ey, 2, 2, C.horse); for (const [dx, dy] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) p(ex + dx, ey + dy, 1, 1, C.black); }
}

function drawPrince(t, o) {
  const { p, line, poly } = t;
  const gap = o.springGap ?? 2;
  const legBend = o.legBend ?? 0;
  const bottom = 57;

  // --- Pogo stick: rubber tip and spring ---------------------------------
  p(13, bottom - 2, 4, 3, C.rubber);
  p(14, bottom - 3, 2, 1, C.rubber);
  if (o.flame) {
    // Boost flame below / around the tip.
    p(11, bottom - 1, 8, 2, C.flame3);
    p(12, bottom - 3, 6, 3, C.flame2);
    p(13, bottom - 5, 4, 3, C.flame1);
    p(10, bottom - 4, 2, 2, C.flame2);
    p(18, bottom - 4, 2, 2, C.flame2);
    p(9, bottom, 1, 1, C.flame3); p(20, bottom, 1, 1, C.flame3);
  }
  let y = bottom - 4;
  for (let i = 0; i < 5; i++) {
    p(12, y, 6, 1, i % 2 ? C.springHi : C.spring);
    p(12, y, 1, 1, C.pole);
    if (i < 4) p(14, y - gap, 2, gap, C.pole); // pole segment between coils
    y -= gap;
  }
  const springTop = y + gap;          // y of the top coil
  const pegY = springTop - 2;         // foot peg sits on the spring
  p(7, pegY, 16, 2, C.pole);
  p(7, pegY, 16, 1, C.poleHi);
  p(7, pegY, 1, 2, C.grip); p(22, pegY, 1, 2, C.grip);

  // --- Rider geometry (relative to the peg) ------------------------------
  const legH = 7 - legBend;
  const bootTop = pegY - 3;
  const legTop = bootTop - legH;
  const bt = legTop - 11;             // the top of his body
  const ht = bt - 11;                 // the top of his head
  const HX = 11, HY = bt - 1, handleY = bt + 6;   // the horse map's corner (its gold band on the pole, its ears under his chin), the handlebar

  // --- Cape (behind the body) --------------------------------------------
  const capeDir = o.cape || 'neutral';
  if (capeDir === 'neutral') {
    poly([[7, bt], [4, bt + 13], [9, bt + 12], [10, bt + 1]], C.cape);
    p(4, bt + 2, 1, 9, C.capeHi);
    line(6, bt + 3, 6, bt + 11, C.capeDark);
  } else if (capeDir === 'down') {
    poly([[7, bt], [2, bt + 18], [7, bt + 17], [10, bt + 1]], C.cape);
    line(3, bt + 3, 2, bt + 14, C.capeHi);
    line(6, bt + 4, 5, bt + 16, C.capeDark);
  } else if (capeDir === 'up') {
    poly([[8, bt + 1], [1, bt - 6], [2, bt - 1], [4, bt + 6], [10, bt + 4]], C.cape);
    line(2, bt - 3, 4, bt + 3, C.capeHi);
    line(1, bt - 2, 3, bt + 4, C.capeLining);
  } else if (capeDir === 'side') {
    poly([[7, bt], [0, bt + 6], [2, bt + 10], [9, bt + 10], [10, bt + 1]], C.cape);
    line(1, bt + 7, 5, bt + 4, C.capeHi);
    line(1, bt + 10, 7, bt + 10, C.capeDark);
  }

  // --- Legs and boots ------------------------------------------------------
  const spread = o.legSpread ?? 0, lx = 8 - spread, rx = 15 + spread;
  p(lx, legTop, 3, legH, C.tights);
  p(rx, legTop, 3, legH, C.tights);
  p(lx, legTop, 1, legH, C.tightsDark);
  p(rx + 2, legTop, 1, legH, C.tightsDark);
  for (const bx of [lx - 1, rx]) {
    p(bx, bootTop, 4, 3, C.boots);
    p(bx, bootTop, 4, 1, C.bootsHi);                // the leather turned over at the top
    p(bx + 4, bootTop + 2, 1, 1, C.boots);          // the toe, the way he looks
  }

  // --- Body / tunic: a hussar's jacket with gold braid across it ------------
  p(7, bt, 12, 11, C.tunic);
  p(7, bt, 2, 11, C.tunicDark);
  for (const r of [2, 4, 6]) {
    p(10, bt + r, 6, 1, C.tunicHi);
    p(9, bt + r, 1, 1, C.gold); p(16, bt + r, 1, 1, C.goldDark);
  }
  p(7, bt + 8, 12, 2, C.boots);                    // belt
  p(7, bt + 8, 12, 1, C.bootsHi);
  p(12, bt + 8, 2, 2, C.gold); p(13, bt + 9, 1, 1, C.goldDark);   // buckle
  p(12, bt + 10, 1, 1, C.tunicDark);                // the skirt's split
  p(6, bt, 4, 1, C.gold); p(16, bt, 4, 1, C.gold);   // epaulettes
  p(6, bt + 1, 1, 1, C.goldDark); p(8, bt + 1, 1, 1, C.goldDark);
  p(17, bt + 1, 1, 1, C.goldDark); p(19, bt + 1, 1, 1, C.goldDark);
  p(11, bt, 4, 1, C.skinShade);                     // his neck, in his chin's shadow
  p(10, bt, 1, 1, C.gold); p(15, bt, 1, 1, C.gold);   // the collar

  // --- Arms: his left hand on the handlebar (it goes through the horse's
  // neck), his right one on the horse's mane with the rein (below) -----------
  const armH = handleY - bt - 2;
  p(4, handleY, 18, 1, C.pole);                    // handlebar
  p(4, handleY, 1, 1, C.grip); p(21, handleY, 1, 1, C.grip);
  p(5, bt + 1, 2, armH, C.tunic); p(5, bt + 1, 1, armH, C.tunicDark);   // sleeves
  p(19, bt + 1, 2, armH, C.tunic); p(19, bt + 1, 1, 1, C.tunicHi);
  p(4, handleY - 2, 2, 1, C.gold);                  // cuff
  p(4, handleY - 1, 2, 2, C.skin); p(4, handleY, 1, 1, C.skinShade);   // hand

  // --- Head ----------------------------------------------------------------
  p(9, ht, 8, 1, C.skin); p(8, ht + 1, 10, 9, C.skin);   // (its top corners knocked off: the hair is round there)
  p(9, ht + 10, 8, 1, C.skinShade);                // the chin's underside
  p(8, ht + 9, 1, 1, C.skinShade); p(17, ht + 8, 1, 2, C.skinShade);
  p(7, ht + 5, 1, 2, C.skin); p(18, ht + 5, 1, 2, C.skinShade);    // ears
  // hair: rounded on top, a fringe of uneven locks swept the way he looks, sideburns
  const hairDir = o.hair || 'neutral';
  p(9, ht, 8, 1, C.hair); p(8, ht + 1, 10, 2, C.hair);
  p(10, ht, 3, 1, C.hairHi); p(9, ht + 1, 2, 1, C.hairHi);
  p(8, ht + 3, 6, 1, C.hair); p(15, ht + 3, 3, 1, C.hair);
  p(11, ht + 4, 2, 1, C.hair); p(16, ht + 4, 1, 1, C.hair);
  p(8, ht + 4, 1, 3, C.hair); p(17, ht + 4, 1, 3, C.hair);
  if (hairDir === 'up') {
    p(9, ht - 2, 1, 2, C.hair); p(12, ht - 3, 2, 3, C.hair); p(16, ht - 2, 1, 2, C.hair);
    p(7, ht - 1, 1, 2, C.hair); p(18, ht - 1, 1, 2, C.hair);
  } else if (hairDir === 'down') {
    p(7, ht + 2, 1, 3, C.hair); p(18, ht + 2, 1, 3, C.hair);
    p(6, ht + 3, 1, 2, C.hair); p(19, ht + 3, 1, 2, C.hair);
  } else {
    p(7, ht + 1, 1, 3, C.hair); p(18, ht + 1, 1, 3, C.hair);
  }
  // crown
  p(9, ht - 1, 8, 1, C.gold);
  p(9, ht - 2, 2, 1, C.gold); p(12, ht - 2, 2, 1, C.gold); p(15, ht - 2, 2, 1, C.gold);
  p(9, ht - 3, 1, 1, C.gold); p(12, ht - 3, 1, 1, C.gold); p(16, ht - 3, 1, 1, C.gold);
  p(12, ht - 1, 2, 1, C.gem);
  p(9, ht - 1, 1, 1, C.goldDark); p(16, ht - 1, 1, 1, C.goldDark);
  // face
  const eyes = o.eyes || 'open';
  if (eyes === 'open') {
    p(10, ht + 5, 2, 2, C.eyeWhite); p(14, ht + 5, 2, 2, C.eyeWhite);
    p(11, ht + 6, 1, 1, C.black); p(15, ht + 6, 1, 1, C.black);
  } else if (eyes === 'squint') {
    p(10, ht + 6, 2, 1, C.black); p(14, ht + 6, 2, 1, C.black);
  } else if (eyes === 'shut') {                      // asleep: the lids down, a lash at each outer corner
    p(10, ht + 6, 2, 1, C.hair); p(14, ht + 6, 2, 1, C.hair); p(9, ht + 5, 1, 1, C.hair); p(16, ht + 5, 1, 1, C.hair);
  } else if (eyes === 'x') {
    for (const ex of [10, 14]) { p(ex, ht + 5, 1, 1, C.black); p(ex + 1, ht + 6, 1, 1, C.black); p(ex, ht + 6, 1, 1, C.black); p(ex + 1, ht + 5, 1, 1, C.black); }
  } else if (eyes === 'wide') {
    p(10, ht + 4, 2, 3, C.eyeWhite); p(14, ht + 4, 2, 3, C.eyeWhite);
    p(11, ht + 5, 1, 1, C.black); p(15, ht + 5, 1, 1, C.black);
  }
  p(13, ht + 7, 1, 1, C.skinShade);                 // nose
  const mouth = o.mouth || 'smile';
  if (mouth === 'smile') { p(12, ht + 9, 2, 1, C.hair); p(11, ht + 8, 1, 1, C.hair); p(14, ht + 8, 1, 1, C.hair); }
  else if (mouth === 'o') { p(12, ht + 8, 2, 2, C.hair); }
  else if (mouth === 'grit') { p(11, ht + 9, 4, 1, C.hair); }
  p(9, ht + 7, 1, 1, C.cheek); p(16, ht + 7, 1, 1, C.cheek); // cheeks

  // --- The hobby horse in front of him, on the pogo stick's pole -------------------
  if (o.horse !== false) {
    drawHorse(p, HX, HY, o.eyes === 'shut' ? 'squint' : o.eyes);      // (asleep, the horse sleeps too)
    const top = HY + HORSE.length;                  // below its collar the pole goes down to the spring
    p(HX + 3, top, 2, springTop - top, C.pole);
    p(HX + 3, top, 1, springTop - top, C.poleHi);
    // his right hand on the horse's mane, holding the rein that runs to the halter's ring
    p(HX + 3, HY + 8, 3, 1, C.bridle); p(HX + 6, HY + 9, 4, 1, C.bridle);
    p(HX + 1, HY + 7, 2, 2, C.skin); p(HX + 1, HY + 8, 2, 1, C.skinShade);
  }
}

// His sprite's size in art px, and what the pose `hurt` is tinted with.
// `crown`: the column at which his crown begins (art/xmas.js fits his cap to it).
export const PRINCE_SIZE = { w: 30, h: 58, hurt: ['#ff2a2a', 0.45], crown: 9 };
// His poses: what drawPrince is given for each (`hurt`: tinted). What is put on him for a season is fitted to
// them (art/xmas.js: his cap).
export const PRINCE_POSES = {
  standing: { springGap: 2, legBend: 0, hair: 'neutral', cape: 'neutral', eyes: 'open', mouth: 'smile' },
  bounceDown: { springGap: 1, legBend: 3, hair: 'neutral', cape: 'up', eyes: 'squint', mouth: 'grit', legSpread: 1 },
  bounceUp: { springGap: 3, legBend: 0, hair: 'down', cape: 'down', eyes: 'open', mouth: 'o' },
  jumpUp: { springGap: 2, legBend: 0, hair: 'down', cape: 'down', eyes: 'open', mouth: 'smile' },
  falling: { springGap: 2, legBend: 1, hair: 'up', cape: 'up', eyes: 'wide', mouth: 'o', legSpread: 1 },
  boosting: { springGap: 3, legBend: 0, hair: 'down', cape: 'side', eyes: 'squint', mouth: 'grit', flame: true },
  hurt: { springGap: 2, legBend: 1, hair: 'up', cape: 'side', eyes: 'x', mouth: 'o', legSpread: 1, hurt: true },
};
// The row of his sprite at which his head begins in a pose (drawPrince's `headTop`, which follows from the
// spring and the legs; the three rows above it are his crown).
export const princeHeadTop = (o) => 19 - 4 * (o.springGap ?? 2) + (o.legBend ?? 0);

// The nightcap he has on while he sleeps (the witch's spell `fairy`, spells.js): pulled on under his crown as his
// Christmas cap is (art/xmas.js), in pale blue with white stripes, and it hangs down his back, a bobble on its
// end; on the way down (`up`) it stands up in the wind. `band`: the row of his crown's band.
const NIGHTCAP = { hi: '#eaf5ff', base: '#a9cdf0', shade: '#6f9ad2', stripe: '#ffffff', bobble: '#ffffff', bobbleShade: '#c9d9ee' };
function drawNightcap(t, band, up) {
  const { p } = t, x = PRINCE_SIZE.crown, N = NIGHTCAP;
  // between the crown's points
  p(x + 1, band - 2, 2, 1, N.base); p(x + 4, band - 2, 3, 1, N.base); p(x + 2, band - 1, 1, 1, N.shade); p(x + 5, band - 1, 1, 1, N.shade);
  if (up) {
    // standing up behind him, bent back at its end
    p(x, band - 4, 6, 2, N.base); p(x + 1, band - 4, 4, 1, N.hi); p(x + 3, band - 4, 1, 2, N.stripe);
    p(x - 1, band - 6, 4, 2, N.base); p(x - 1, band - 6, 2, 1, N.hi); p(x + 1, band - 6, 1, 2, N.stripe);
    p(x - 3, band - 8, 3, 2, N.base); p(x - 3, band - 8, 2, 1, N.hi); p(x - 2, band - 7, 1, 1, N.shade);
    p(x - 5, band - 10, 3, 3, N.bobble); p(x - 4, band - 8, 2, 1, N.bobbleShade);
    return;
  }
  // over his crown and down his back
  p(x, band - 4, 7, 2, N.base); p(x + 1, band - 4, 5, 1, N.hi); p(x + 4, band - 4, 1, 2, N.stripe); p(x + 6, band - 3, 1, 1, N.shade);
  p(x - 2, band - 3, 3, 2, N.base); p(x - 2, band - 3, 2, 1, N.hi); p(x, band - 3, 1, 2, N.stripe);
  p(x - 3, band - 1, 2, 3, N.base); p(x - 3, band - 1, 1, 2, N.hi); p(x - 2, band + 1, 1, 1, N.stripe);
  p(x - 4, band + 2, 2, 3, N.base); p(x - 4, band + 2, 1, 2, N.hi); p(x - 3, band + 4, 1, 1, N.shade);
  p(x - 5, band + 5, 3, 3, N.bobble); p(x - 4, band + 7, 2, 1, N.bobbleShade);
}

// His poses, facing right only: the round draws him facing left with `flip`
// on the draw call (`flip` here says so to player.js), as it does his son,
// which halves what he costs. Every pose once more as a flat white shape:
// tinted and drawn a pixel to each side behind him it is a coloured rim
// (the star's rainbow, the cloak's shimmer). A page that draws him without
// the renderer (the landing page, site/dev/og.html) asks for `left` too.
// `asleep`: the same poses with his eyes shut and a nightcap on (the witch's spell `fairy`: player.js FIGURES
// `sleeper`); `sil`: the white shapes of somebody else's set, his own awake, in place of a set of its own.
export function buildPrince({ left = false, asleep = false, sil = null } = {}) {
  const W = PRINCE_SIZE.w, H = PRINCE_SIZE.h;
  const mk = (o) => { const s = makeSprite(W, H, (t) => { drawPrince(t, o); if (asleep) drawNightcap(t, princeHeadTop(o) - 1, o.hair === 'up'); }); return o.hurt ? tint(s, PRINCE_SIZE.hurt[0], PRINCE_SIZE.hurt[1]) : s; };
  const right = {}, rightSil = sil || {};
  for (const [pose, o] of Object.entries(PRINCE_POSES)) {
    right[pose] = mk(asleep ? { ...o, eyes: o.hurt ? 'x' : 'shut', mouth: o.mouth === 'grit' ? 'smile' : o.mouth } : o);
    if (!sil) rightSil[pose] = tint(right[pose], '#ffffff', 1);
  }
  const set = { right, rightSil, flip: true };
  if (left) { set.left = {}; for (const k of Object.keys(right)) set.left[k] = flipH(right[k]); }
  return set;
}

// A life in the HUD (the tower in stages): his head with its crown, from
// over the crown down to his collar, out of his standing pose drawn without
// the horse (on the art grid; art/index.js).
export function buildPrinceLife() {
  const o = { ...PRINCE_POSES.standing, horse: false }, top = princeHeadTop(o) - 3, x0 = PRINCE_SIZE.crown - 3;
  return makeSprite(14, 16, (t) => drawPrince(t, o), undefined, { shift: [-x0, -top] });
}
