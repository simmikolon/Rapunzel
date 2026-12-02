import { makeSprite, flipH, tint } from './sprite.js';
import { PAL as C } from '../palette.js';

// The prince on his pogo stick, which is a hobby horse: a stuffed white
// horse's head on a stick at the handlebar's end, the joke of the whole
// thing (the original app icon has it). 38 x 58 art pixels = 152 x 232
// logical; he is as tall as the original RPPlayerEntity's texture, and as
// wide in the middle (the pole is the sprite's middle), the horse's head
// and his cape reach out to either side. Anchor: bottom-center (the
// rubber tip of the pogo stick).
//
// All poses come from one parametrized drawing so proportions stay
// consistent: springGap (1 compressed .. 3 extended), legBend (0..3),
// hair / cape direction, eyes and an optional boost flame. The rows follow
// from the spring (princeHeadTop below); what is put on him for a season
// is fitted to them (art/xmas.js).

// The hobby horse's head, 14 x 14 art px, looking the way he rides: two
// ears, a long face, a chestnut mane in tufts down its neck, a button eye
// with a glint, a pink muzzle, a red halter with a gold ring, and a gold
// band where it is tied onto its stick (which his hand holds, so it is not
// drawn). Hand placed, from a map: `.` is nothing.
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
  p(17, bottom - 2, 4, 3, C.rubber);
  p(18, bottom - 3, 2, 1, C.rubber);
  if (o.flame) {
    // Boost flame below / around the tip.
    p(15, bottom - 1, 8, 2, C.flame3);
    p(16, bottom - 3, 6, 3, C.flame2);
    p(17, bottom - 5, 4, 3, C.flame1);
    p(14, bottom - 4, 2, 2, C.flame2);
    p(22, bottom - 4, 2, 2, C.flame2);
    p(13, bottom, 1, 1, C.flame3); p(24, bottom, 1, 1, C.flame3);
  }
  let y = bottom - 4;
  for (let i = 0; i < 5; i++) {
    p(16, y, 6, 1, i % 2 ? C.springHi : C.spring);
    p(16, y, 1, 1, C.pole);
    if (i < 4) p(18, y - gap, 2, gap, C.pole); // pole segment between coils
    y -= gap;
  }
  const springTop = y + gap;          // y of the top coil
  const pegY = springTop - 2;         // foot peg sits on the spring
  p(11, pegY, 16, 2, C.pole);
  p(11, pegY, 16, 1, C.poleHi);
  p(11, pegY, 1, 2, C.grip); p(26, pegY, 1, 2, C.grip);

  // --- Rider geometry (relative to the peg) ------------------------------
  const legH = 7 - legBend;
  const bootTop = pegY - 3;
  const legTop = bootTop - legH;
  const bt = legTop - 11;             // the top of his body
  const ht = bt - 11;                 // the top of his head
  const handleY = bt + 5;

  // Pole from handlebar down to the spring (behind everything else).
  p(18, handleY, 2, springTop - handleY, C.pole);
  p(18, handleY, 1, springTop - handleY, C.poleHi);

  // --- Cape (behind the body) --------------------------------------------
  const capeDir = o.cape || 'neutral';
  if (capeDir === 'neutral') {
    poly([[13, bt], [10, bt + 13], [15, bt + 12], [16, bt + 1]], C.cape);
    p(10, bt + 2, 1, 9, C.capeHi);
    line(12, bt + 3, 12, bt + 11, C.capeDark);
  } else if (capeDir === 'down') {
    poly([[13, bt], [8, bt + 18], [13, bt + 17], [16, bt + 1]], C.cape);
    line(9, bt + 3, 8, bt + 14, C.capeHi);
    line(12, bt + 4, 11, bt + 16, C.capeDark);
  } else if (capeDir === 'up') {
    poly([[14, bt + 1], [7, bt - 6], [8, bt - 1], [10, bt + 6], [16, bt + 4]], C.cape);
    line(8, bt - 3, 10, bt + 3, C.capeHi);
    line(7, bt - 2, 9, bt + 4, C.capeLining);
  } else if (capeDir === 'side') {
    poly([[13, bt], [6, bt + 6], [8, bt + 10], [15, bt + 10], [16, bt + 1]], C.cape);
    line(7, bt + 7, 11, bt + 4, C.capeHi);
    line(7, bt + 10, 13, bt + 10, C.capeDark);
  }

  // --- Legs and boots ------------------------------------------------------
  const spread = o.legSpread ?? 0, lx = 14 - spread, rx = 21 + spread;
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
  p(13, bt, 12, 11, C.tunic);
  p(13, bt, 2, 11, C.tunicDark);
  for (const r of [2, 4, 6]) {
    p(16, bt + r, 6, 1, C.tunicHi);
    p(15, bt + r, 1, 1, C.gold); p(22, bt + r, 1, 1, C.goldDark);
  }
  p(13, bt + 8, 12, 2, C.boots);                    // belt
  p(13, bt + 8, 12, 1, C.bootsHi);
  p(18, bt + 8, 2, 2, C.gold); p(19, bt + 9, 1, 1, C.goldDark);   // buckle
  p(18, bt + 10, 1, 1, C.tunicDark);                // the skirt's split
  p(12, bt, 4, 1, C.gold); p(22, bt, 4, 1, C.gold);   // epaulettes
  p(12, bt + 1, 1, 1, C.goldDark); p(14, bt + 1, 1, 1, C.goldDark);
  p(23, bt + 1, 1, 1, C.goldDark); p(25, bt + 1, 1, 1, C.goldDark);
  p(17, bt, 4, 1, C.skinShade);                     // his neck, in his chin's shadow
  p(16, bt, 1, 1, C.gold); p(21, bt, 1, 1, C.gold);   // the collar

  // --- Arms to the handlebar ---------------------------------------------
  p(9, handleY, 20, 1, C.pole);                     // handlebar
  p(9, handleY, 1, 1, C.grip); p(28, handleY, 1, 1, C.grip);
  p(11, bt + 1, 2, 3, C.tunic); p(11, bt + 2, 1, 2, C.tunicDark);   // sleeves
  p(25, bt + 1, 2, 3, C.tunic); p(25, bt + 1, 1, 1, C.tunicHi);

  // --- The hobby horse's head, on its stick at the handlebar's end -------------
  if (o.horse !== false) drawHorse(p, 24, bt - 10, o.eyes);

  p(10, bt + 3, 2, 1, C.gold); p(26, bt + 3, 2, 1, C.gold);          // cuffs
  p(10, bt + 4, 2, 2, C.skin); p(26, bt + 4, 2, 2, C.skin);          // hands
  p(10, bt + 5, 1, 1, C.skinShade); p(26, bt + 5, 1, 1, C.skinShade);

  // --- Head ----------------------------------------------------------------
  p(15, ht, 8, 1, C.skin); p(14, ht + 1, 10, 9, C.skin);   // (its top corners knocked off: the hair is round there)
  p(15, ht + 10, 8, 1, C.skinShade);                // the chin's underside
  p(14, ht + 9, 1, 1, C.skinShade); p(23, ht + 8, 1, 2, C.skinShade);
  p(13, ht + 5, 1, 2, C.skin); p(24, ht + 5, 1, 2, C.skinShade);    // ears
  // hair: rounded on top, a fringe of uneven locks swept the way he looks, sideburns
  const hairDir = o.hair || 'neutral';
  p(15, ht, 8, 1, C.hair); p(14, ht + 1, 10, 2, C.hair);
  p(16, ht, 3, 1, C.hairHi); p(15, ht + 1, 2, 1, C.hairHi);
  p(14, ht + 3, 6, 1, C.hair); p(21, ht + 3, 3, 1, C.hair);
  p(17, ht + 4, 2, 1, C.hair); p(22, ht + 4, 1, 1, C.hair);
  p(14, ht + 4, 1, 3, C.hair); p(23, ht + 4, 1, 3, C.hair);
  if (hairDir === 'up') {
    p(15, ht - 2, 1, 2, C.hair); p(18, ht - 3, 2, 3, C.hair); p(22, ht - 2, 1, 2, C.hair);
    p(13, ht - 1, 1, 2, C.hair); p(24, ht - 1, 1, 2, C.hair);
  } else if (hairDir === 'down') {
    p(13, ht + 2, 1, 3, C.hair); p(24, ht + 2, 1, 3, C.hair);
    p(12, ht + 3, 1, 2, C.hair); p(25, ht + 3, 1, 2, C.hair);
  } else {
    p(13, ht + 1, 1, 3, C.hair); p(24, ht + 1, 1, 3, C.hair);
  }
  // crown
  p(15, ht - 1, 8, 1, C.gold);
  p(15, ht - 2, 2, 1, C.gold); p(18, ht - 2, 2, 1, C.gold); p(21, ht - 2, 2, 1, C.gold);
  p(15, ht - 3, 1, 1, C.gold); p(18, ht - 3, 1, 1, C.gold); p(22, ht - 3, 1, 1, C.gold);
  p(18, ht - 1, 2, 1, C.gem);
  p(15, ht - 1, 1, 1, C.goldDark); p(22, ht - 1, 1, 1, C.goldDark);
  // face
  const eyes = o.eyes || 'open';
  if (eyes === 'open') {
    p(16, ht + 5, 2, 2, C.eyeWhite); p(20, ht + 5, 2, 2, C.eyeWhite);
    p(17, ht + 6, 1, 1, C.black); p(21, ht + 6, 1, 1, C.black);
  } else if (eyes === 'squint') {
    p(16, ht + 6, 2, 1, C.black); p(20, ht + 6, 2, 1, C.black);
  } else if (eyes === 'x') {
    for (const ex of [16, 20]) { p(ex, ht + 5, 1, 1, C.black); p(ex + 1, ht + 6, 1, 1, C.black); p(ex, ht + 6, 1, 1, C.black); p(ex + 1, ht + 5, 1, 1, C.black); }
  } else if (eyes === 'wide') {
    p(16, ht + 4, 2, 3, C.eyeWhite); p(20, ht + 4, 2, 3, C.eyeWhite);
    p(17, ht + 5, 1, 1, C.black); p(21, ht + 5, 1, 1, C.black);
  }
  p(19, ht + 7, 1, 1, C.skinShade);                 // nose
  const mouth = o.mouth || 'smile';
  if (mouth === 'smile') { p(18, ht + 9, 2, 1, C.hair); p(17, ht + 8, 1, 1, C.hair); p(20, ht + 8, 1, 1, C.hair); }
  else if (mouth === 'o') { p(18, ht + 8, 2, 2, C.hair); }
  else if (mouth === 'grit') { p(17, ht + 9, 4, 1, C.hair); }
  p(15, ht + 7, 1, 1, C.cheek); p(22, ht + 7, 1, 1, C.cheek); // cheeks
}

// His sprite's size in art px, and what the pose `hurt` is tinted with.
// `crown`: the column at which his crown begins (art/xmas.js fits his cap to it).
export const PRINCE_SIZE = { w: 38, h: 58, hurt: ['#ff2a2a', 0.45], crown: 15 };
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

// His poses, facing right only: the round draws him facing left with `flip`
// on the draw call (`flip` here says so to player.js), as it does his son,
// which halves what he costs. Every pose once more as a flat white shape:
// tinted and drawn a pixel to each side behind him it is a coloured rim
// (the star's rainbow, the cloak's shimmer). A page that draws him without
// the renderer (the landing page, site/dev/og.html) asks for `left` too.
export function buildPrince({ left = false } = {}) {
  const W = PRINCE_SIZE.w, H = PRINCE_SIZE.h;
  const mk = (o) => { const s = makeSprite(W, H, (t) => drawPrince(t, o)); return o.hurt ? tint(s, PRINCE_SIZE.hurt[0], PRINCE_SIZE.hurt[1]) : s; };
  const right = {}, rightSil = {};
  for (const [pose, o] of Object.entries(PRINCE_POSES)) { right[pose] = mk(o); rightSil[pose] = tint(right[pose], '#ffffff', 1); }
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
