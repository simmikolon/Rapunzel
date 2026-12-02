import { makeSprite, tint } from './sprite.js';
import { PAL as C } from '../palette.js';

// Lord Springalot, the second one who climbs the tower, on a pogo pony of
// his own. The prince's son: sixteen, blond, his father's colours the other
// way round (a red tunic and a blue cape), a piebald pony's head on top of
// the pogo stick's pole, in front of his chest as he rides it (he stands a
// little behind the pole, as his father does on his hobby horse). What is
// his own is a flyer's: on his back his master
// ability, a firework rocket (player.js, the rocket), and on his forehead
// a pair of goggles, which he pulls over his eyes when it burns (they slip
// there by themselves when he lands, and lift off when he falls). The
// steel, the skin and the flame are the prince's ramps; what is his alone
// is named here. Anchor: bottom-center (the rubber tip of the pogo stick).
//
// How he came to look like this is in docs/DESIGN.md (the decision log):
// he was a small boy with a cooking pot on his head and a gap in his teeth
// first, three quarters of the prince's height with a head nearly as big.
// Now 24 x 46 art px (the prince is 30 x 58), on a pogo stick as long as
// his father's, with long legs and a long body under a head no bigger
// than a child's: that is what makes him sixteen and not only bigger.
// Standing he is 43 px tall, the prince 50.
//   H, coils     the sprite's height, the coils of the spring
//   legH, bodyH  his legs and his body (art px)
//   handle       the handlebar, this far under his shoulders
//   rocket       the rocket's tip, this far over them
//   buttons      where his tunic's gold buttons sit
// His height in the game is config.js LORD_H (H x 4), and where the rocket's
// nozzle is while it burns is player.js FIGURES.lord.nozzleY: if he is
// drawn anew, they follow.
const B = { H: 46, coils: 5, legH: 6, bodyH: 10, handle: 4, rocket: 2, buttons: [2, 5] };
const LORD = {
  shirt: '#d8503a', shirtDark: '#a53328',
  jeans: '#2865bf', jeansDark: '#143fa0',
  cape: '#2865bf', capeHi: '#4a86de', clasp: '#ffee9e',
  hair: '#f2cf63', hairHi: '#fff1a8', hairShade: '#d9a62c', mouth: '#7a4a2a',
  boots: '#5a3d22', bootsHi: '#8d6336',
  strap: '#5a3d22', glass: '#8fd0ff', glassHi: '#d6f0ff',
  pony: '#fff8ee', ponyShade: '#f2dcb8', ponyDeep: '#d9b98a', ponyPatch: '#8a4f22', ponyMane: '#5a3d22', ponyManeHi: '#8a5a32', rein: '#e04545',
  rocket: '#f6ecd6', rocketHi: '#ffffff', rocketRed: '#e04545', rocketRedHi: '#ff8a8a', fin: '#2865bf', nozzle: '#3a3a44',
};

// Where the rows of a pose are: the spring's top, the foot peg, his boots,
// legs, body and head, from the build and how far the spring is extended.
function rows(gap, legBend) {
  const bottom = B.H - 1, springTop = bottom - 3 - (B.coils - 1) * gap, pegY = springTop - 2, bootTop = pegY - 2;
  const legH = B.legH - legBend, legTop = bootTop - legH, bodyTop = legTop - B.bodyH;
  return { bottom, springTop, pegY, bootTop, legH, legTop, bodyTop, headTop: bodyTop - 9, handleY: bodyTop + B.handle, rocketTop: bodyTop - B.rocket };
}

// All poses from one parametrized drawing, as the prince's: springGap (1
// compressed .. 3 extended), legBend (0..2), which way his hair and his
// cape fly, where the goggles sit (lift: -2 pulled over his eyes, -1
// slipped half over them, 0 on his forehead, up to 2 lifted into his
// hair), and the rocket's flame (flame: 1 or 2, two lengths of it).
function drawLord(t, o) {
  const { p, line, poly } = t;
  const gap = o.springGap ?? 2;
  const { bottom, springTop, pegY, bootTop, legH, legTop, bodyTop, headTop, handleY, rocketTop } = rows(gap, o.legBend ?? 0);

  // --- Pogo stick: rubber tip and spring (the pole is the sprite's middle;
  // he stands two columns behind it, toward his cape) ------------------------
  p(10, bottom - 1, 4, 2, C.rubber);
  p(11, bottom - 2, 2, 1, C.rubber);
  for (let i = 0, y = bottom - 3; i < B.coils; i++, y -= gap) {
    p(9, y, 6, 1, i % 2 ? C.springHi : C.spring);
    p(9, y, 1, 1, C.pole);
    if (i < B.coils - 1) p(11, y - gap, 2, gap, C.pole);
  }
  p(6, pegY, 12, 2, C.pole);
  p(6, pegY, 12, 1, C.poleHi);

  // --- The cape (behind the body) ----------------------------------------
  const cape = o.cape || 'neutral', cl = B.bodyH;
  if (cape === 'neutral') {
    poly([[5, bodyTop], [2, bodyTop + cl + 2], [6, bodyTop + cl + 2], [7, bodyTop + 1]], LORD.cape);
    p(3, bodyTop + 3, 1, cl - 2, LORD.capeHi);
  } else if (cape === 'down') {
    poly([[5, bodyTop], [1, bodyTop + cl + 5], [5, bodyTop + cl + 5], [7, bodyTop + 1]], LORD.cape);
    line(3, bodyTop + 3, 2, bodyTop + cl + 2, LORD.capeHi);
  } else if (cape === 'up') {
    poly([[6, bodyTop + 1], [0, bodyTop - 4], [1, bodyTop + 1], [3, bodyTop + 5], [7, bodyTop + 4]], LORD.cape);
    line(2, bodyTop - 1, 3, bodyTop + 2, LORD.capeHi);
  } else if (cape === 'side') {
    poly([[5, bodyTop], [0, bodyTop + 4], [1, bodyTop + cl], [6, bodyTop + cl], [7, bodyTop + 1]], LORD.cape);
    line(1, bodyTop + 5, 4, bodyTop + 3, LORD.capeHi);
  }

  // --- The rocket on his back: a firework, tied on with string -------------
  const rx = 2, ry = rocketTop;
  if (o.flame) {
    const y0 = ry + 10, long = o.flame === 2;
    p(rx, y0, 3, long ? 6 : 4, C.flame3); p(rx, y0, 3, long ? 4 : 2, C.flame2); p(rx + 1, y0, 1, long ? 5 : 3, C.flame1);
    p(rx + 1, y0 + (long ? 6 : 4), 1, 2, long ? C.flame4 : C.flame3);
    p(long ? rx + 3 : rx - 1, y0 + 1, 1, 2, C.flame3);
  }
  p(rx + 1, ry, 1, 1, LORD.rocketRed);
  p(rx, ry + 1, 3, 2, LORD.rocketRed); p(rx, ry + 1, 1, 2, LORD.rocketRedHi);
  p(rx, ry + 3, 3, 6, LORD.rocket); p(rx, ry + 3, 1, 6, LORD.rocketHi);
  p(rx, ry + 5, 3, 1, LORD.rocketRed); p(rx, ry + 7, 3, 1, LORD.rocketRed);
  p(rx - 1, ry + 8, 1, 2, LORD.fin); p(rx + 3, ry + 8, 1, 2, LORD.fin);
  p(rx, ry + 9, 3, 1, LORD.nozzle);

  // --- Legs and boots ------------------------------------------------------
  const spread = o.legSpread ?? 0;
  p(6 - spread, legTop, 3, legH, LORD.jeans);
  p(11 + spread, legTop, 3, legH, LORD.jeans);
  p(6 - spread, legTop, 1, legH, LORD.jeansDark);
  p(13 + spread, legTop, 1, legH, LORD.jeansDark);
  p(5 - spread, bootTop, 4, 2, LORD.boots);
  p(11 + spread, bootTop, 4, 2, LORD.boots);
  p(5 - spread, bootTop, 4, 1, LORD.bootsHi);
  p(11 + spread, bootTop, 4, 1, LORD.bootsHi);

  // --- Body: a red tunic with gold buttons, a leather belt -------------------
  p(5, bodyTop, 10, B.bodyH, LORD.shirt);
  p(5, bodyTop, 2, B.bodyH, LORD.shirtDark);
  for (const b of B.buttons) { p(9, bodyTop + b, 2, 1, C.gold); p(10, bodyTop + b, 1, 1, C.goldDark); }
  p(5, bodyTop + B.bodyH - 2, 10, 1, LORD.boots); p(9, bodyTop + B.bodyH - 2, 2, 1, C.gold);
  p(8, bodyTop, 4, 1, C.skin);                     // collar skin
  p(5, bodyTop, 2, 1, LORD.clasp);                 // the cape's clasp on his shoulder

  // --- Arms: his left hand on the handlebar (it goes through the pony's
  // neck), his right one on the pony's mane with the rein (below) ------------
  p(3, handleY, 14, 1, C.pole);
  p(3, handleY, 2, 1, C.grip);
  p(4, bodyTop + 1, 2, handleY - bodyTop - 1, LORD.shirt);       // sleeves
  p(14, bodyTop + 1, 2, handleY - bodyTop - 1, LORD.shirt);
  p(3, handleY - 1, 2, 2, C.skin);                 // hand

  // --- Head ----------------------------------------------------------------
  // His eyes sit high in his face and his mouth is a mouth: a small child's
  // are low and it grins with a gap (that was him before; he is sixteen).
  const lift = o.lift ?? 0, hair = o.hair || 'neutral';
  const over = lift <= -2;                         // the goggles are over his eyes
  p(5, headTop, 10, 9, C.skin);
  p(5, headTop + 8, 10, 1, C.skinShade);
  // a mop of blond hair
  p(5, headTop, 10, 3, LORD.hair); p(6, headTop, 6, 1, LORD.hairHi); p(13, headTop + 1, 2, 2, LORD.hairShade);
  p(5, headTop + 3, 1, 2, LORD.hair); p(14, headTop + 3, 1, 2, LORD.hairShade);
  if (hair === 'up') {
    p(6, headTop - 2, 1, 2, LORD.hair); p(9, headTop - 3, 2, 3, LORD.hair); p(9, headTop - 3, 1, 1, LORD.hairHi); p(13, headTop - 2, 1, 2, LORD.hairShade);
    p(4, headTop - 1, 1, 2, LORD.hair); p(15, headTop - 1, 1, 2, LORD.hairShade);
  } else if (hair === 'down') {
    p(4, headTop + 2, 1, 5, LORD.hair); p(15, headTop + 2, 1, 5, LORD.hairShade); p(6, headTop - 1, 7, 1, LORD.hair);
  } else {
    p(4, headTop + 1, 1, 3, LORD.hair); p(15, headTop + 1, 1, 3, LORD.hairShade);
    p(6, headTop - 1, 7, 1, LORD.hair); p(7, headTop - 1, 3, 1, LORD.hairHi); p(10, headTop - 2, 2, 1, LORD.hair);      // and a tuft that will not lie down
  }
  // face
  const eyes = over ? 'none' : o.eyes || 'open';
  if (eyes === 'open') {
    p(7, headTop + 3, 2, 2, C.eyeWhite); p(11, headTop + 3, 2, 2, C.eyeWhite);
    p(8, headTop + 4, 1, 1, C.black); p(12, headTop + 4, 1, 1, C.black);
  } else if (eyes === 'squint') {
    p(7, headTop + 4, 2, 1, C.black); p(11, headTop + 4, 2, 1, C.black);
  } else if (eyes === 'wide') {
    p(7, headTop + 2, 2, 3, C.eyeWhite); p(11, headTop + 2, 2, 3, C.eyeWhite);
    p(8, headTop + 3, 1, 1, C.black); p(12, headTop + 3, 1, 1, C.black);
  } else if (eyes === 'x') {
    for (const x of [7, 11]) { p(x, headTop + 3, 1, 1, C.black); p(x + 1, headTop + 4, 1, 1, C.black); p(x, headTop + 4, 1, 1, C.black); p(x + 1, headTop + 3, 1, 1, C.black); }
  }
  const mouth = o.mouth || 'smile';
  if (mouth === 'smile') { p(9, headTop + 7, 2, 1, LORD.mouth); p(8, headTop + 6, 1, 1, LORD.mouth); p(11, headTop + 6, 1, 1, LORD.mouth); }
  else if (mouth === 'o') { p(9, headTop + 6, 2, 2, LORD.mouth); }
  else if (mouth === 'grit') { p(8, headTop + 7, 4, 1, LORD.mouth); }
  p(6, headTop + 5, 1, 1, C.cheek); p(13, headTop + 5, 1, 1, C.cheek);

  // --- The goggles -------------------------------------------------------------
  // a strap round his head and two glasses: pushed up into his hair, slipped half over his eyes, pulled right over them, or lifted off
  const gy = over ? headTop + 3 : lift === -1 ? headTop + 2 : headTop - Math.min(2, lift);
  p(4, gy, 12, 1, LORD.strap); p(4, gy + 1, 1, 1, LORD.strap); p(15, gy + 1, 1, 1, LORD.strap);
  for (const x of [6, 11]) { p(x, gy, 3, 2, LORD.glass); p(x, gy, 3, 1, LORD.glassHi); p(x, gy, 1, 1, C.white); }
  p(9, gy + 1, 2, 1, LORD.strap);

  // --- The pony in front of him, on the pogo stick's pole ------------------
  if (o.pony !== false) {
    const hx = 8, hy = bodyTop;                    // its gold band on the pole, its ears under his chin
    drawPony(p, hx, hy, o.eyes);
    const top = hy + PONY.length;                  // below its band the pole goes down to the spring
    p(11, top, 2, springTop - top, C.pole);
    p(11, top, 1, springTop - top, C.poleHi);
    // his right hand on the pony's mane, holding the rein that runs to the halter's ring
    p(hx + 3, hy + 8, 6, 1, LORD.rein);
    p(hx + 1, hy + 7, 2, 2, C.skin); p(hx + 1, hy + 8, 2, 1, C.skinShade);
  }
}

// His pony's head, 12 x 12 art px, as his father's horse is drawn and a
// little smaller: a piebald, white with a brown ear and a brown patch from
// its cheek down its neck, a dark mane in tufts, a button eye with a glint, a pink
// muzzle, a red halter with a gold ring, a gold band where it sits on the
// pole. From a map: `.` is nothing. Its eye makes his faces, as the horse's
// makes the prince's (`eyes`).
const PONY = [
  '....b.P.....',
  '...mbPsP....',
  '..hmPPPPP...',
  '.hmmPPPPPP..',
  'hmmPPEGPPPP.',
  '.hmPPEEPPRnn',
  'hmmPbbPPPRnN',
  '.hmbbbbPPOnn',
  'hmmbbbsss.n.',
  '.hmbbssd....',
  '..hmbsd.....',
  '..yYYYy.....',
];
const PONY_COL = {
  P: LORD.pony, s: LORD.ponyShade, d: LORD.ponyDeep, b: LORD.ponyPatch, m: LORD.ponyMane, h: LORD.ponyManeHi,
  n: C.muzzle, N: C.nostril, E: C.black, G: C.white, R: LORD.rein, O: C.gold, Y: C.gold, y: C.goldDark,
};
function drawPony(p, hx, hy, eyes) {
  PONY.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') p(hx + x, hy + y, 1, 1, PONY_COL[row[x]]); });
  const ex = hx + 5, ey = hy + 4;
  if (eyes === 'squint') { p(ex, ey, 2, 2, LORD.pony); p(ex - 1, ey + 1, 3, 1, C.black); }
  else if (eyes === 'wide') { p(ex, ey - 1, 2, 3, C.black); p(ex + 1, ey - 1, 1, 1, C.white); }
  else if (eyes === 'x') { p(ex, ey, 2, 2, LORD.pony); for (const [dx, dy] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) p(ex + dx, ey + dy, 1, 1, C.black); }
}

// His poses, facing right only: the round draws him facing left with `flip`
// on the draw call (`flip` here says so to player.js), which halves what he
// costs. The same set as the prince's (art/prince.js), and two frames of
// the rocket burning; every pose once more as a flat white shape for the
// rims the power-ups draw. `life` is his head, for the lives in the HUD
// and the title's switch.
export function buildLord() {
  const W = 24, H = B.H;
  const mk = (o) => makeSprite(W, H, (t) => drawLord(t, o));
  const burn = (flame) => mk({ springGap: 3, lift: -2, hair: 'down', cape: 'side', eyes: 'squint', mouth: 'grit', flame });
  const right = {
    standing: mk({ springGap: 2, eyes: 'open', mouth: 'smile' }),
    bounceDown: mk({ springGap: 1, legBend: 2, lift: -1, cape: 'up', eyes: 'squint', mouth: 'grit', legSpread: 1 }),
    bounceUp: mk({ springGap: 3, hair: 'down', cape: 'down', eyes: 'open', mouth: 'o' }),
    jumpUp: mk({ springGap: 2, hair: 'down', cape: 'down', eyes: 'open', mouth: 'smile' }),
    falling: mk({ springGap: 2, legBend: 1, lift: 2, hair: 'up', cape: 'up', eyes: 'wide', mouth: 'o', legSpread: 1 }),
    boosting: burn(1), boosting2: burn(2),
    hurt: tint(mk({ springGap: 2, legBend: 1, lift: 2, hair: 'up', cape: 'side', eyes: 'x', mouth: 'o', legSpread: 1 }), '#ff2a2a', 0.45),
  };
  const rightSil = {};
  for (const k of Object.keys(right)) rightSil[k] = tint(right[k], '#ffffff', 1);
  // his head: from over his hair down to his collar, standing and without the pony, 20 columns about his head's
  // middle (on the art grid)
  const y0 = rows(2, 0).headTop - 3, n = 13;
  const life = makeSprite(20, n, (t) => drawLord(t, { springGap: 2, eyes: 'open', mouth: 'smile', pony: false }), undefined, { shift: [0, -y0] });
  return { right, rightSil, flip: true, life, lifeScale: 0.7 };
}
