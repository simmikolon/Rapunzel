import { makeSprite } from './sprite.js';
import { PAL as C } from '../palette.js';

// How it began (src/origin.js): the family whose story the game is, as they
// are before it is a fairy tale. Dad, who is the prince without his horse
// and his crown yet: no hair, glasses, a cap, a hoodie in the prince's blue.
// Emma at five, who drew the picture, in the pink of the Rapunzel she drew
// (and will be), her hair long and brown-blond as her mother's, and Emma ten
// years on. Mats, her brother, who will be Lord Springalot, blond, in his
// red shirt already. Mum, who wants to play too: a gold star in her hair, a
// lilac cardigan; and the good fairy she will be, Lady Sparkalot, in a gown
// of that lilac, with wings and a wand (a first drawing of her: the game
// has none yet). And the drawing itself, small in her hand and big
// when it is looked at: her tower with its battlements, Rapunzel in the
// window, the braid down the wall and the prince with his arms open.
// Everybody is drawn facing right and turned by `flip`; anchor the feet.

const LOOK = {
  cap: '#e04545', capHi: '#ff8a7a', capDark: '#a32c36',
  jeans: '#5d6cab', jeansHi: '#8091c9', jeansDark: '#434e85',
  shoe: '#ffffff', shoeShade: '#d9d9e3', sole: '#aaa9c2',
  frame: '#4a3f48', lens: '#dff0ff', mouth: '#7a4a2a',
  shirt: '#d8503a', shirtHi: '#f07a5c', shirtDark: '#a53328',      // Mats: Lord Springalot's
  hair: '#f2cf63', hairHi: '#fff1a8', hairShade: '#d9a62c',
  fair: '#c9995a', fairHi: '#edcf90', fairShade: '#946c3a',        // Emma's and mum's: long, between brown and blond
  cardi: '#b79be8', cardiHi: '#d9c8f7', cardiDark: '#8465c4',      // Mum: a lilac cardigan
  top: '#fff6ea', topShade: '#e3d6cc',                             // over a creamy top
  lips: '#cf5468',
  wing: '#d3f4ec', wingHi: '#ffffff', wingShade: '#93cfc8', wingVein: '#f3a9d0',      // Lady Sparkalot's wings
};
// Her crayons, and the paper.
const PAPER = {
  hi: '#fffdf6', base: '#f1ece0', shade: '#cfc6c0', pencil: '#8d8794',
  yellow: '#f7d35b', orange: '#f5a25e', purple: '#b04a9c', blue: '#27348c', brown: '#a5502a', pink: '#f0a6c8', green: '#9ac06a', eye: '#3e5a94',
};

// Dad, 24 x 38 art px. `arms`: 'down', 'up' (thrown up), 'heart' (a hand on
// his chest), 'out' (taken aback); `legs`: 'stand' or the two steps of his
// walk, 'a' and 'b'; `eyes`: 'open' or 'up' (he looks up at it; never shut: two dark
// bars behind his glasses read as sunglasses); `mouth`: 'smile', 'o', 'grin'.
function drawDad(t, o) {
  const { p } = t;
  const X = 7, ht = 3, bt = ht + 11, lt = bt + 11, bottom = 37;      // his head's left edge and top, his body's top, his legs' top
  const bob = o.legs === 'b' ? 1 : 0;                                // (a step: he dips a pixel)
  const y0 = bob;
  // --- legs: jeans, and sneakers with their toes the way he looks
  const leg = (x, y, h, far) => { p(x, y, 4, h, far ? LOOK.jeansDark : LOOK.jeans); if (!far) { p(x + 2, y, 1, h, LOOK.jeansHi); p(x, y, 1, h, LOOK.jeansDark); } };
  const shoe = (x, y) => { p(x, y, 6, 2, LOOK.shoe); p(x, y + 1, 6, 1, LOOK.sole); p(x, y, 2, 1, LOOK.shoeShade); p(x + 3, y, 1, 1, LOOK.cap); };
  if (o.legs === 'a') { leg(X - 1, lt, 9, true); shoe(X - 3, bottom - 3); leg(X + 6, lt, 11); shoe(X + 6, bottom - 1); p(X + 3, lt, 4, 3, LOOK.jeans); }
  else if (o.legs === 'b') { leg(X + 4, lt + 1, 9, true); shoe(X + 4, bottom - 2); leg(X + 1, lt + 1, 10); shoe(X + 1, bottom - 1); }
  else { leg(X, lt, 11); leg(X + 6, lt, 11); shoe(X - 1, bottom - 1); shoe(X + 6, bottom - 1); p(X + 4, lt, 2, 2, LOOK.jeansDark); }
  // --- body: a hoodie in the prince's blue, its hood bunched behind his neck, a pocket in front
  const by = bt + y0;
  p(X - 1, by, 12, 11, C.tunic);
  p(X - 1, by, 2, 11, C.tunicDark);
  p(X - 3, by - 1, 5, 3, C.tunic); p(X - 3, by - 1, 4, 1, C.tunicHi); p(X - 3, by + 1, 4, 1, C.tunicDark);      // the hood
  p(X + 2, by + 6, 7, 1, C.tunicDark); p(X + 2, by + 7, 1, 2, C.tunicDark); p(X + 8, by + 7, 1, 2, C.tunicDark);   // the pocket
  p(X + 4, by + 1, 1, 3, LOOK.shoe); p(X + 7, by + 1, 1, 2, LOOK.shoe);                                             // the hood's strings
  p(X - 1, by + 10, 12, 1, C.tunicDark);
  p(X + 2, by, 6, 1, C.skinShade);                                                                                 // his neck
  // --- arms
  const sleeve = (x, y, w, h) => { p(x, y, w, h, C.tunic); };
  const hand = (x, y) => { p(x, y, 2, 2, C.skin); p(x, y + 1, 2, 1, C.skinShade); };
  if (o.arms === 'up') {
    sleeve(X - 3, by - 4, 2, 6); p(X - 3, by - 4, 1, 6, C.tunicDark); hand(X - 3, by - 6);
    sleeve(X + 11, by - 4, 2, 6); p(X + 12, by - 4, 1, 1, C.tunicHi); hand(X + 11, by - 6);
  } else if (o.arms === 'heart') {
    sleeve(X - 3, by + 1, 2, 8); p(X - 3, by + 1, 1, 8, C.tunicDark); hand(X - 3, by + 9);
    sleeve(X + 11, by + 1, 2, 4); sleeve(X + 7, by + 4, 5, 2); p(X + 7, by + 5, 5, 1, C.tunicDark); hand(X + 5, by + 3);
  } else if (o.arms === 'out') {
    sleeve(X - 5, by + 2, 4, 2); p(X - 5, by + 3, 4, 1, C.tunicDark); hand(X - 7, by + 1);
    sleeve(X + 11, by + 2, 4, 2); p(X + 11, by + 3, 4, 1, C.tunicDark); hand(X + 15, by + 1);
  } else {
    sleeve(X - 3, by + 1, 2, 8); p(X - 3, by + 1, 1, 8, C.tunicDark); hand(X - 3, by + 9);
    sleeve(X + 11, by + 1, 2, 8); p(X + 12, by + 1, 1, 1, C.tunicHi); hand(X + 11, by + 9);
  }
  // --- head: the prince's, without his hair
  const hy = ht + y0;
  p(X + 1, hy, 8, 1, C.skin); p(X, hy + 1, 10, 9, C.skin);
  p(X + 1, hy + 10, 8, 1, C.skinShade);
  p(X, hy + 9, 1, 1, C.skinShade); p(X + 9, hy + 8, 1, 2, C.skinShade);
  p(X - 1, hy + 5, 1, 2, C.skin); p(X + 10, hy + 5, 1, 2, C.skinShade);      // ears
  p(X, hy + 3, 1, 3, C.skinShade);                                           // the back of his head under the cap: no hair there
  // the cap: a round crown with a button on it, its peak the way he looks
  p(X + 1, hy - 2, 8, 1, LOOK.cap); p(X, hy - 1, 10, 4, LOOK.cap);
  p(X + 2, hy - 2, 4, 1, LOOK.capHi); p(X + 1, hy - 1, 3, 1, LOOK.capHi);
  p(X, hy + 2, 10, 1, LOOK.capDark); p(X, hy, 1, 2, LOOK.capDark);
  p(X + 4, hy - 3, 2, 1, C.gold);
  p(X + 7, hy + 2, 7, 1, LOOK.cap); p(X + 8, hy + 3, 6, 1, LOOK.capDark); p(X + 9, hy + 2, 4, 1, LOOK.capHi);
  // his glasses: two frames that share the bar between them, an arm back to his ear; the lenses a little blue
  const gy = hy + 4;
  p(X + 1, gy, 7, 1, LOOK.frame); p(X + 1, gy + 3, 3, 1, LOOK.frame); p(X + 5, gy + 3, 3, 1, LOOK.frame);
  p(X + 1, gy + 1, 1, 2, LOOK.frame); p(X + 4, gy + 1, 1, 2, LOOK.frame); p(X + 8, gy + 1, 1, 2, LOOK.frame);
  p(X, gy + 1, 1, 1, LOOK.frame);
  for (const ex of [X + 2, X + 5]) {
    const w = ex === X + 2 ? 2 : 3;
    p(ex, gy + 1, w, 2, LOOK.lens); p(ex, gy + 1, 1, 1, C.white);
    p(ex + w - 1, gy + (o.eyes === 'up' ? 1 : 2), 1, 1, C.black);
  }
  p(X + 5, hy + 8, 1, 1, C.skinShade);                                       // nose
  const mouth = o.mouth || 'smile';
  if (mouth === 'smile') { p(X + 4, hy + 9, 2, 1, LOOK.mouth); p(X + 3, hy + 8, 1, 1, LOOK.mouth); p(X + 6, hy + 8, 1, 1, LOOK.mouth); }
  else if (mouth === 'o') p(X + 4, hy + 9, 2, 1, LOOK.mouth);
  else { p(X + 3, hy + 9, 4, 1, C.white); p(X + 2, hy + 8, 1, 1, LOOK.mouth); p(X + 7, hy + 8, 1, 1, LOOK.mouth); }
  p(X + 1, hy + 8, 1, 1, C.cheek); p(X + 8, hy + 8, 1, 1, C.cheek);
}
const DAD = {
  stand: { arms: 'down', legs: 'stand' },
  walkA: { arms: 'down', legs: 'a' },
  walkB: { arms: 'down', legs: 'b' },
  awe: { arms: 'out', legs: 'stand', eyes: 'up', mouth: 'o' },
  touched: { arms: 'heart', legs: 'stand', mouth: 'smile' },
  cheer: { arms: 'up', legs: 'stand', mouth: 'grin' },
};

// A child: Emma at five (18 x 24 art px), her brown-blond hair long down her
// back with a bow in it, a dress in Rapunzel's pink, red shoes. `arms`: 'down', 'show' (one arm
// stretched out in front of her, where her drawing is), 'up'; `legs`:
// 'stand' or her run's 'a' and 'b'; `face`: 'smile', 'laugh'.
function drawEmma(t, o) {
  const { p } = t;
  const X = 5, bottom = 23, hop = o.legs === 'a' ? 1 : 0, hy = 2 - hop + 1, dy = hy + 8;      // her head's left edge; a step lifts her a pixel
  // legs and shoes
  const leg = (x, y, h) => { p(x, y, 2, h, C.skin); p(x, y, 1, h, C.skinShade); };
  const shoe = (x, y) => { p(x, y, 3, 2, C.gem); p(x, y, 2, 1, LOOK.capHi); };
  if (o.legs === 'a') { leg(X + 1, dy + 7, 3); shoe(X - 1, bottom - 3); leg(X + 5, dy + 7, 4); shoe(X + 5, bottom - 1); }
  else if (o.legs === 'b') { leg(X + 2, dy + 7, 4); shoe(X + 2, bottom - 1); leg(X + 4, dy + 7, 3); shoe(X + 5, bottom - 3); }
  else { leg(X + 1, dy + 7, 4); leg(X + 5, dy + 7, 4); shoe(X, bottom - 1); shoe(X + 5, bottom - 1); }
  // her hair down her back, behind her
  p(X - 2, hy + 3, 3, 10, LOOK.fair); p(X - 2, hy + 3, 1, 9, LOOK.fairHi); p(X, hy + 8, 1, 5, LOOK.fairShade); p(X - 2, hy + 12, 3, 1, LOOK.fairShade);
  // the dress: a small bodice and a bell of a skirt, lace at its hem
  p(X + 1, dy, 6, 3, C.ribbon); p(X + 1, dy, 6, 1, C.ribbonHi);
  for (let r = 0; r < 5; r++) { const hw = 3 + Math.min(2, r); p(X + 4 - hw, dy + 3 + r, 2 * hw, 1, C.ribbon); p(X + 4 - hw, dy + 3 + r, 1, 1, C.ribbonHi); p(X + 3 + hw, dy + 3 + r, 1, 1, C.ribbonDark); }
  p(X + 2, dy + 4, 1, 3, C.ribbonDark);
  p(X - 1, dy + 7, 10, 1, C.white);
  p(X + 1, dy + 2, 6, 1, C.gold);
  // arms
  if (o.arms === 'show') { p(X, dy, 1, 4, C.skin); p(X + 7, dy + 1, 4, 1, C.skin); p(X + 10, dy, 2, 2, C.skin); }
  else if (o.arms === 'up') { p(X - 1, dy - 3, 1, 4, C.skin); p(X - 2, dy - 5, 2, 2, C.skin); p(X + 8, dy - 3, 1, 4, C.skin); p(X + 8, dy - 5, 2, 2, C.skin); }
  else { p(X, dy + 1, 1, 4, C.skin); p(X + 7, dy + 1, 1, 4, C.skin); p(X, dy + 4, 1, 1, C.skinShade); p(X + 7, dy + 4, 1, 1, C.skinShade); }
  p(X, dy, 2, 2, C.ribbonHi); p(X + 6, dy, 2, 2, C.ribbon);                  // puffed sleeves
  // her head, and her hair: over her crown, a fringe, a strand before her ear; a bow in it
  p(X + 1, hy, 6, 1, C.skin); p(X, hy + 1, 8, 6, C.skin); p(X + 1, hy + 7, 6, 1, C.skinShade);
  p(X + 1, hy - 1, 6, 1, LOOK.fair); p(X, hy, 8, 2, LOOK.fair); p(X - 1, hy + 1, 2, 4, LOOK.fair); p(X + 8, hy + 1, 1, 4, LOOK.fairShade);
  p(X + 2, hy - 1, 3, 1, LOOK.fairHi); p(X, hy, 2, 1, LOOK.fairHi);
  p(X + 1, hy + 2, 2, 1, LOOK.fair); p(X + 5, hy + 2, 3, 1, LOOK.fair); p(X + 4, hy + 2, 1, 1, LOOK.fairShade);
  p(X + 5, hy - 2, 1, 2, C.bow); p(X + 7, hy - 2, 1, 2, C.bow); p(X + 6, hy - 1, 1, 1, C.bowHi);      // the bow
  // her face
  if (o.face === 'laugh') {
    p(X + 2, hy + 4, 1, 1, C.hair); p(X + 5, hy + 4, 1, 1, C.hair); p(X + 1, hy + 5, 1, 1, C.cheek); p(X + 6, hy + 5, 1, 1, C.cheek);
    p(X + 3, hy + 5, 2, 2, C.heartDark); p(X + 3, hy + 5, 2, 1, C.white);
  } else {
    p(X + 2, hy + 3, 1, 2, C.hair); p(X + 5, hy + 3, 1, 2, C.hair); p(X + 1, hy + 5, 1, 1, C.cheek); p(X + 6, hy + 5, 1, 1, C.cheek);
    p(X + 3, hy + 6, 2, 1, LOOK.mouth);
  }
}
const EMMA = {
  stand: { arms: 'down', legs: 'stand', face: 'smile' },
  runA: { arms: 'show', legs: 'a', face: 'laugh' },
  runB: { arms: 'show', legs: 'b', face: 'laugh' },
  show: { arms: 'show', legs: 'stand', face: 'smile' },
  cheer: { arms: 'up', legs: 'a', face: 'laugh' },
};

// Ten years on: Emma (18 x 36 art px), her brown-blond hair long down her
// back, a pink top, jeans; and Mats (18 x 32), his blond hair half long
// (over his ears, a fringe into his eyes), in Lord Springalot's red shirt.
// `arms`: 'down', 'up'; `legs`: 'stand', 'a', 'b'; `face`: 'smile', 'laugh'.
function drawTeen(t, o, who) {
  const { p } = t;
  const emma = who === 'emma', X = 5, bottom = emma ? 35 : 31, hop = o.legs === 'a' ? 1 : 0;
  const bodyH = emma ? 10 : 9, legH = emma ? 12 : 9;
  const lt = bottom - 1 - legH, bt = lt - bodyH - hop, hy = bt - 9;
  const top = emma ? { base: C.ribbon, hi: C.ribbonHi, dark: C.ribbonDark } : { base: LOOK.shirt, hi: LOOK.shirtHi, dark: LOOK.shirtDark };
  // legs: jeans and sneakers
  const leg = (x, y, h, far) => { p(x, y, 3, h, far ? LOOK.jeansDark : LOOK.jeans); if (!far) p(x + 1, y, 1, h, LOOK.jeansHi); };
  const shoe = (x, y) => { p(x, y, 5, 2, LOOK.shoe); p(x, y + 1, 5, 1, LOOK.sole); };
  if (o.legs === 'a') { leg(X, lt - hop, legH - 2, true); shoe(X - 2, bottom - 3); leg(X + 5, lt - hop, legH + hop); shoe(X + 5, bottom - 1); }
  else if (o.legs === 'b') { leg(X + 4, lt, legH - 2, true); shoe(X + 4, bottom - 3); leg(X + 1, lt, legH); shoe(X + 1, bottom - 1); }
  else { leg(X, lt, legH); leg(X + 5, lt, legH); shoe(X - 1, bottom - 1); shoe(X + 5, bottom - 1); p(X + 3, lt, 2, 2, LOOK.jeansDark); }
  // her hair down her back, behind her
  if (emma) { p(X - 2, hy + 3, 3, 15, LOOK.fair); p(X - 2, hy + 3, 1, 14, LOOK.fairHi); p(X, hy + 9, 1, 9, LOOK.fairShade); p(X - 1, hy + 18, 2, 1, LOOK.fairShade); }
  // the top
  p(X, bt, 8, bodyH, top.base); p(X, bt, 1, bodyH, top.dark); p(X + 1, bt, 6, 1, top.hi); p(X, bt + bodyH - 1, 8, 1, top.dark);
  p(X + 2, bt, 4, 1, C.skinShade);
  if (!emma) { p(X + 4, bt + 3, 1, 3, C.gold); p(X + 3, bt + 4, 3, 1, C.gold); }      // a star on his shirt, near enough
  // arms: short sleeves, bare below
  const arm = (x, y, h, up) => { p(x, y, 2, 3, top.base); p(x, up ? y - h : y + 3, 2, h, C.skin); p(x, up ? y - h : y + 2 + h, 2, 1, C.skinShade); };
  if (o.arms === 'up') { arm(X - 2, bt - 2, 5, true); arm(X + 8, bt - 2, 5, true); }
  else { arm(X - 2, bt + 1, 6, false); arm(X + 8, bt + 1, 6, false); }
  // the head
  p(X + 1, hy, 6, 1, C.skin); p(X, hy + 1, 8, 7, C.skin); p(X + 1, hy + 8, 6, 1, C.skinShade);
  if (emma) {
    p(X + 1, hy - 1, 6, 1, LOOK.fair); p(X - 1, hy, 9, 2, LOOK.fair); p(X - 1, hy + 2, 2, 4, LOOK.fair); p(X + 8, hy + 1, 1, 4, LOOK.fairShade);
    p(X + 2, hy - 1, 3, 1, LOOK.fairHi); p(X, hy, 2, 1, LOOK.fairHi); p(X + 1, hy + 2, 4, 1, LOOK.fair); p(X + 6, hy + 2, 2, 1, LOOK.fair);
    p(X + 7, hy + 1, 1, 1, C.bow); p(X + 8, hy, 1, 2, C.bowHi);                                    // a clip in it
  } else {
    p(X + 1, hy - 2, 5, 1, LOOK.hair); p(X, hy - 1, 8, 1, LOOK.hair); p(X - 1, hy, 10, 2, LOOK.hair);             // a mop of it
    p(X - 1, hy + 2, 2, 5, LOOK.hair); p(X - 1, hy + 6, 2, 1, LOOK.hairShade); p(X + 8, hy + 2, 1, 4, LOOK.hairShade);   // over his ears, down to his neck
    p(X + 2, hy - 2, 3, 1, LOOK.hairHi); p(X, hy - 1, 3, 1, LOOK.hairHi);
    p(X + 1, hy + 2, 4, 1, LOOK.hair); p(X + 1, hy + 3, 2, 1, LOOK.hair); p(X + 6, hy + 2, 2, 1, LOOK.hair); p(X + 5, hy + 2, 1, 1, LOOK.hairShade);      // the fringe
  }
  if (o.face === 'laugh') {
    p(X + 2, hy + 4, 1, 1, C.hair); p(X + 5, hy + 4, 1, 1, C.hair);
    p(X + 3, hy + 6, 2, 2, C.heartDark); p(X + 3, hy + 6, 2, 1, C.white);
  } else {
    p(X + 2, hy + 4, 1, 2, C.hair); p(X + 5, hy + 4, 1, 2, C.hair);
    p(X + 3, hy + 7, 2, 1, LOOK.mouth); p(X + 5, hy + 6, 1, 1, LOOK.mouth);
  }
  p(X + 1, hy + 6, 1, 1, C.cheek); p(X + 6, hy + 6, 1, 1, C.cheek);
}
const TEEN = {
  stand: { arms: 'down', legs: 'stand', face: 'smile' },
  walkA: { arms: 'down', legs: 'a', face: 'smile' },
  walkB: { arms: 'down', legs: 'b', face: 'smile' },
  cheer: { arms: 'up', legs: 'a', face: 'laugh' },
};

// Mum, 22 x 37 art px: brown-blond hair long down her back, as Emma's, with a
// gold star clipped into it (it is her wand's star when she is the good
// fairy), a long lilac cardigan open over a creamy top, jeans.
// `arms`: 'down', 'wave' (a hand up: me too!), 'up'; `legs`: 'stand' or the
// two steps of her walk; `face`: 'smile', 'laugh'.
function drawMum(t, o) {
  const { p } = t;
  const X = 6, bottom = 36, bob = o.legs === 'b' ? 1 : 0, hy = 2 + bob, by = hy + 10, lt = 23;      // her head's left edge and top, her body's top, her legs' top
  // legs: jeans, and white sneakers
  const leg = (x, y, h, far) => { p(x, y, 3, h, far ? LOOK.jeansDark : LOOK.jeans); if (!far) p(x + 1, y, 1, h, LOOK.jeansHi); };
  const shoe = (x, y) => { p(x, y, 5, 2, LOOK.shoe); p(x, y + 1, 5, 1, LOOK.sole); p(x, y, 1, 1, LOOK.shoeShade); };
  if (o.legs === 'a') { leg(X, lt, 10, true); shoe(X - 2, bottom - 3); leg(X + 6, lt, 12); shoe(X + 6, bottom - 1); p(X + 3, lt, 3, 3, LOOK.jeans); }
  else if (o.legs === 'b') { leg(X + 5, lt, 11, true); shoe(X + 5, bottom - 2); leg(X + 2, lt, 12); shoe(X + 2, bottom - 1); }
  else { leg(X + 1, lt, 12); leg(X + 6, lt, 12); shoe(X, bottom - 1); shoe(X + 6, bottom - 1); p(X + 4, lt, 2, 2, LOOK.jeansDark); }
  // her hair down her back, behind her shoulder
  p(X - 2, hy + 2, 4, 16, LOOK.fair); p(X - 2, hy + 2, 1, 15, LOOK.fairHi); p(X + 1, hy + 9, 1, 9, LOOK.fairShade); p(X - 1, hy + 18, 3, 1, LOOK.fairShade);
  // a creamy top, and the cardigan over it: open in front, down over her hips
  p(X + 1, by, 8, 11, LOOK.top); p(X + 4, by + 10, 3, 1, LOOK.topShade);
  p(X + 1, by, 3, 12, LOOK.cardi); p(X + 1, by, 1, 12, LOOK.cardiDark); p(X + 2, by, 2, 1, LOOK.cardiHi); p(X + 1, by + 11, 3, 1, LOOK.cardiDark);
  p(X + 7, by, 2, 12, LOOK.cardi); p(X + 7, by, 2, 1, LOOK.cardiHi); p(X + 7, by + 11, 2, 1, LOOK.cardiDark);
  p(X + 4, by, 3, 1, C.skinShade);
  p(X + 5, by + 2, 1, 1, C.gold);                                                                       // a pendant
  // arms: the cardigan's sleeves
  const hand = (x, y) => { p(x, y, 2, 2, C.skin); p(x, y + 1, 2, 1, C.skinShade); };
  const down = (x, far) => { p(x, by + 1, 2, 8, LOOK.cardi); p(far ? x + 1 : x, by + 1, 1, far ? 1 : 8, far ? LOOK.cardiHi : LOOK.cardiDark); hand(x, by + 9); };
  const up = (x, far) => { p(far ? x - 2 : x, by, 4, 2, LOOK.cardi); p(x, by - 5, 2, 6, LOOK.cardi); if (!far) p(x, by - 5, 1, 6, LOOK.cardiDark); else p(x + 1, by - 5, 1, 1, LOOK.cardiHi); hand(x, by - 7); };
  if (o.arms === 'up') { up(X - 3, false); up(X + 11, true); }
  else if (o.arms === 'wave') { down(X - 1, false); up(X + 11, true); }
  else { down(X - 1, false); down(X + 9, true); }
  // her head
  p(X + 1, hy, 8, 1, C.skin); p(X, hy + 1, 10, 8, C.skin); p(X + 1, hy + 9, 8, 1, C.skinShade); p(X + 9, hy + 7, 1, 2, C.skinShade);
  // her hair: over her crown, a fringe swept to the side, a strand before her ear
  p(X + 1, hy - 1, 8, 1, LOOK.fair); p(X, hy, 10, 2, LOOK.fair); p(X - 1, hy + 1, 3, 3, LOOK.fair);
  p(X + 2, hy - 1, 4, 1, LOOK.fairHi); p(X, hy, 3, 1, LOOK.fairHi);
  p(X + 2, hy + 2, 3, 1, LOOK.fair); p(X + 2, hy + 3, 1, 1, LOOK.fair); p(X + 7, hy + 2, 3, 1, LOOK.fair); p(X + 9, hy + 3, 1, 3, LOOK.fairShade);
  p(X, hy + 4, 2, 5, LOOK.fair); p(X + 1, hy + 4, 1, 5, LOOK.fairShade);
  p(X + 6, hy - 1, 3, 1, C.gold); p(X + 7, hy - 2, 1, 3, C.gold); p(X + 7, hy - 1, 1, 1, C.white);    // the star
  // her face
  if (o.face === 'laugh') {
    p(X + 3, hy + 5, 2, 1, C.hair); p(X + 7, hy + 5, 2, 1, C.hair);                                    // her eyes shut with it
    p(X + 5, hy + 7, 2, 2, C.heartDark); p(X + 5, hy + 7, 2, 1, C.white);
  } else {
    p(X + 4, hy + 4, 1, 2, C.hair); p(X + 7, hy + 4, 1, 2, C.hair);
    p(X + 5, hy + 8, 2, 1, LOOK.lips); p(X + 7, hy + 7, 1, 1, LOOK.lips);
  }
  p(X + 3, hy + 7, 1, 1, C.cheek); p(X + 8, hy + 7, 1, 1, C.cheek);
  p(X + 2, hy + 7, 1, 1, C.gold);                                                                       // an earring
}
const MUM = {
  stand: { arms: 'down', legs: 'stand', face: 'smile' },
  walkA: { arms: 'down', legs: 'a', face: 'smile' },
  walkB: { arms: 'down', legs: 'b', face: 'smile' },
  wave: { arms: 'wave', legs: 'stand', face: 'laugh' },
  cheer: { arms: 'up', legs: 'stand', face: 'laugh' },
};

// Lady Sparkalot, the good fairy mum is in the game: 34 x 41 art px, drawn
// facing right, anchor under her feet (she hovers: the scene lifts her).
// Mum's face and hair, a small crown with a star, a long gown in her
// cardigan's lilac with gold stars and a gold sash, two pairs of pale wings
// at her back, and a wand whose star is the one she wore in her hair.
// `wings`: 'up' or 'down' (their beat); `arm`: 'out' (the wand before her)
// or 'cast' (raised); `face`: 'smile', 'laugh'.
const WINGS = {
  up: [[5, [[3, 6], [2, 8], [1, 10], [1, 11], [1, 12], [2, 12], [2, 13], [3, 13], [4, 13], [5, 14], [6, 14], [8, 14], [10, 14]]],
    [19, [[9, 14], [6, 14], [4, 14], [3, 13], [3, 13], [3, 12], [4, 11], [5, 10], [6, 9]]]],
  down: [[11, [[3, 7], [1, 10], [0, 12], [0, 13], [1, 14], [2, 14], [4, 14], [7, 14]]],
    [19, [[8, 14], [5, 14], [3, 14], [2, 13], [1, 13], [1, 12], [2, 11], [2, 10], [3, 9], [4, 8]]]],
};
function drawFairy(t, o) {
  const { p } = t;
  const X = 14, hy = 6, by = hy + 10, hem = 38;      // her head's left edge and top, her gown's top and its hem
  // the wings: each a leaf of rows, lit along its top, shaded where its underside shows, a vein from its root
  for (const [y0, rows] of WINGS[o.wings]) {
    rows.forEach(([a, b], i) => {
      p(a, y0 + i, b - a + 1, 1, i < 2 ? LOOK.wingHi : LOOK.wing);
      const next = rows[i + 1];
      if (!next) p(a, y0 + i, b - a + 1, 1, LOOK.wingShade);
      else if (next[0] > a) p(a, y0 + i, Math.min(next[0] - a, b - a + 1), 1, LOOK.wingShade);
    });
    const n = rows.length, up = y0 < 15;
    for (let k = 1; k < n - 2; k += 2) { const [a, b] = rows[up ? n - 1 - k : k]; p(Math.max(a + 1, b - 2 - k), y0 + (up ? n - 1 - k : k), 2, 1, LOOK.wingVein); }
  }
  // her hair down her back
  p(X - 2, hy + 2, 4, 17, LOOK.fair); p(X - 2, hy + 2, 1, 16, LOOK.fairHi); p(X + 1, hy + 9, 1, 10, LOOK.fairShade); p(X - 1, hy + 19, 3, 1, LOOK.fairShade);
  // the gown: a bodice, a gold sash, a skirt that widens to its hem and drifts behind her; stars on it
  p(X + 1, by, 8, 6, LOOK.cardi); p(X + 1, by, 1, 6, LOOK.cardiDark); p(X + 2, by, 6, 1, LOOK.cardiHi); p(X + 4, by, 3, 1, C.skinShade);
  p(X + 1, by + 5, 8, 1, C.gold); p(X + 2, by + 5, 2, 1, C.goldDark);
  for (let r = 0; r < hem - by - 6; r++) {
    const a = X + 1 - Math.floor((r + 1) / 4), b = X + 8 + Math.floor(r / 5), y = by + 6 + r;
    p(a, y, b - a + 1, 1, LOOK.cardi); p(a, y, 1 + (r > 6 ? 1 : 0), 1, LOOK.cardiDark); p(b - 1, y, 1, 1, LOOK.cardiHi);
    if (y === hem - 1) { p(a, y, b - a + 1, 1, LOOK.top); p(a, y, 2, 1, LOOK.topShade); }      // a pale hem
  }
  for (const [x, y] of [[X + 4, by + 8], [X + 7, by + 11], [X + 1, by + 12], [X + 5, by + 14], [X + 9, by + 15], [X + 2, by + 17]]) p(x, y, 1, 1, C.gold);
  p(X + 2, hem, 3, 1, C.gold); p(X + 6, hem, 3, 1, C.gold); p(X + 4, hem + 1, 1, 1, C.goldDark); p(X + 8, hem + 1, 1, 1, C.goldDark);      // her slippers, toes down
  // arms: puffed sleeves, bare below; the wand in the hand before her
  const hand = (x, y) => { p(x, y, 2, 2, C.skin); p(x, y + 1, 2, 1, C.skinShade); };
  p(X - 1, by, 2, 3, LOOK.cardiHi); p(X - 1, by + 3, 2, 5, C.skin); p(X - 1, by + 3, 1, 5, C.skinShade); hand(X - 1, by + 8);
  let wx, wy;                                                      // the wand's star
  if (o.arm === 'cast') { p(X + 9, by - 1, 2, 3, LOOK.cardiHi); p(X + 10, by - 6, 2, 5, C.skin); hand(X + 10, by - 8); for (let k = 0; k < 4; k++) p(X + 12 + k, by - 9 - k, 1, 1, C.goldDark); wx = X + 16; wy = by - 14; }
  else { p(X + 9, by, 2, 3, LOOK.cardiHi); p(X + 10, by + 3, 3, 2, C.skin); p(X + 10, by + 4, 3, 1, C.skinShade); hand(X + 13, by + 2); for (let k = 0; k < 4; k++) p(X + 14 + k, by + 1 - k, 1, 1, C.goldDark); wx = X + 18; wy = by - 4; }
  p(wx - 1, wy, 3, 1, C.gold); p(wx, wy - 1, 1, 3, C.gold); p(wx, wy, 1, 1, C.white);
  p(wx - 3, wy - 2, 1, 1, C.white); p(wx + 2, wy - 3, 1, 1, C.gold); p(wx - 2, wy + 3, 1, 1, C.gold);      // what falls from it
  // her head
  p(X + 1, hy, 8, 1, C.skin); p(X, hy + 1, 10, 8, C.skin); p(X + 1, hy + 9, 8, 1, C.skinShade); p(X + 9, hy + 7, 1, 2, C.skinShade);
  p(X + 1, hy - 1, 8, 1, LOOK.fair); p(X, hy, 10, 2, LOOK.fair); p(X - 1, hy + 1, 3, 3, LOOK.fair);
  p(X + 2, hy - 1, 4, 1, LOOK.fairHi); p(X, hy, 3, 1, LOOK.fairHi);
  p(X + 2, hy + 2, 3, 1, LOOK.fair); p(X + 2, hy + 3, 1, 1, LOOK.fair); p(X + 7, hy + 2, 3, 1, LOOK.fair); p(X + 9, hy + 3, 1, 3, LOOK.fairShade);
  p(X, hy + 4, 2, 5, LOOK.fair); p(X + 1, hy + 4, 1, 5, LOOK.fairShade);
  // a small crown, a star on it
  p(X + 2, hy - 2, 7, 1, C.gold); p(X + 2, hy - 3, 1, 1, C.gold); p(X + 8, hy - 3, 1, 1, C.gold); p(X + 5, hy - 4, 1, 2, C.gold); p(X + 4, hy - 3, 3, 1, C.gold); p(X + 5, hy - 3, 1, 1, C.white); p(X + 2, hy - 2, 2, 1, C.goldDark);
  if (o.face === 'laugh') {
    p(X + 3, hy + 5, 2, 1, C.hair); p(X + 7, hy + 5, 2, 1, C.hair);
    p(X + 5, hy + 7, 2, 2, C.heartDark); p(X + 5, hy + 7, 2, 1, C.white);
  } else {
    p(X + 4, hy + 4, 1, 2, C.hair); p(X + 7, hy + 4, 1, 2, C.hair);
    p(X + 5, hy + 8, 2, 1, LOOK.lips); p(X + 7, hy + 7, 1, 1, LOOK.lips);
  }
  p(X + 3, hy + 7, 1, 1, C.cheek); p(X + 8, hy + 7, 1, 1, C.cheek);
  p(X + 2, hy + 7, 1, 1, C.gold);
}
const FAIRY = {
  flyA: { wings: 'up', arm: 'out', face: 'smile' },
  flyB: { wings: 'down', arm: 'out', face: 'smile' },
  castA: { wings: 'up', arm: 'cast', face: 'laugh' },
  castB: { wings: 'down', arm: 'cast', face: 'laugh' },
};

// Her drawing, as she drew it. Big (60 x 78 art px, anchor its middle): the
// tower's outline in pencil, widening to its foot, battlements along its
// top; Rapunzel in her window with her yellow hair down the wall; the
// prince at its foot in his blue tunic, his arms open. The crayon does not
// cover: paper shows through it in strokes. Small (9 x 11) it is a sheet
// with a yellow line down it.
function drawDrawing(t) {
  const { p, disc, hatch } = t;
  p(0, 0, 60, 78, PAPER.base); p(0, 0, 59, 77, PAPER.hi);
  for (const [x, y, w, h] of [[44, 9, 11, 4], [36, 62, 14, 6], [8, 30, 9, 3]]) p(x, y, w, h, PAPER.base);      // the paper's shadows: it has been carried about
  p(59, 1, 1, 77, PAPER.shade); p(1, 77, 59, 1, PAPER.shade);
  // the tower: battlements, and its two sides leaning out to the foot
  let x = 7;
  for (let i = 0; x < 50; i++) { const up = i % 2 === 0, w = up ? 6 : 5; p(x, up ? 4 : 9, w + 1, 1, PAPER.pencil); if (up) { p(x, 4, 1, 6, PAPER.pencil); p(x + w, 4, 1, 6, PAPER.pencil); } x += w; }
  for (let y = 6; y < 77; y++) { p(y < 26 ? 7 : y < 48 ? 6 : y < 64 ? 5 : 4, y, 1, 1, PAPER.pencil); p(y < 20 ? 51 : y < 40 ? 52 : y < 58 ? 53 : y < 70 ? 54 : 55, y, 1, 1, PAPER.pencil); }
  // her window
  p(28, 20, 20, 1, PAPER.pencil); p(28, 42, 20, 1, PAPER.pencil); p(28, 20, 1, 23, PAPER.pencil); p(47, 21, 1, 22, PAPER.pencil);
  // the braid, from her head down the wall to the grass
  for (let y = 28; y < 77; y++) { const bx = y < 40 ? 31 : y < 52 ? 30 : y < 64 ? 28 : 27; p(bx + (y % 5 === 0 ? 1 : 0), y, 3, 1, PAPER.yellow); if (y % 4 === 1) p(bx + 1, y, 1, 1, PAPER.hi); }
  // Rapunzel: yellow hair, a round face, blue eyes, a purple dress
  p(33, 23, 10, 3, PAPER.yellow); p(31, 25, 4, 5, PAPER.yellow); p(35, 22, 6, 1, PAPER.yellow);
  disc(38, 30, 4, PAPER.orange);
  p(36, 29, 1, 2, PAPER.eye); p(40, 29, 1, 2, PAPER.eye); p(36, 32, 5, 1, PAPER.brown); p(35, 31, 1, 1, PAPER.brown); p(41, 31, 1, 1, PAPER.brown);
  for (let r = 0; r < 7; r++) p(36 - Math.ceil(r * 0.7), 35 + r, 5 + 2 * Math.ceil(r * 0.7), 1, PAPER.purple);
  hatch(32, 36, 13, 6, PAPER.pink, 4, 1);
  // the prince: brown hair, his arms open, a blue tunic, green legs, yellow shoes
  p(12, 50, 9, 3, PAPER.brown); p(10, 52, 3, 3, PAPER.brown); p(14, 49, 5, 1, PAPER.brown);
  disc(16, 56, 4, PAPER.orange);
  p(14, 55, 1, 2, PAPER.eye); p(18, 55, 1, 2, PAPER.eye); p(14, 58, 5, 1, PAPER.brown); p(13, 57, 1, 1, PAPER.brown); p(19, 57, 1, 1, PAPER.brown);
  p(13, 61, 7, 5, PAPER.blue); p(12, 66, 9, 6, PAPER.blue);
  hatch(13, 62, 7, 9, PAPER.eye, 4, 2);
  p(8, 62, 5, 2, PAPER.pink); p(20, 62, 5, 2, PAPER.pink); p(6, 61, 2, 3, PAPER.pencil); p(25, 61, 2, 3, PAPER.pencil);
  p(14, 72, 2, 3, PAPER.green); p(17, 72, 2, 3, PAPER.green); p(12, 75, 4, 1, PAPER.yellow); p(17, 75, 4, 1, PAPER.yellow);
}
function drawSheet(t) {
  const { p } = t;
  p(0, 0, 9, 11, PAPER.hi); p(8, 1, 1, 10, PAPER.shade); p(1, 10, 8, 1, PAPER.shade);
  p(1, 1, 7, 1, PAPER.pencil); p(1, 1, 1, 9, PAPER.pencil); p(7, 1, 1, 9, PAPER.pencil);
  p(4, 3, 2, 2, PAPER.orange); p(4, 5, 1, 5, PAPER.yellow); p(2, 7, 1, 2, PAPER.blue);
}

export function buildOrigin() {
  const set = (W, H, draw, poses, who) => { const out = {}; for (const [k, o] of Object.entries(poses)) out[k] = makeSprite(W, H, (t) => draw(t, o, who)); return out; };
  return {
    dad: set(24, 38, drawDad, DAD),
    emma: set(18, 24, drawEmma, EMMA),
    teen: set(18, 36, drawTeen, TEEN, 'emma'),
    mats: set(18, 32, drawTeen, TEEN, 'mats'),
    mum: set(22, 37, drawMum, MUM),
    fairy: Object.fromEntries(Object.entries(FAIRY).map(([k, o]) => [k, makeSprite(34, 41, (t) => drawFairy(t, o), undefined, { axPx: 19 * 4, ayPx: 41 * 4 })])),
    drawing: makeSprite(60, 78, drawDrawing, { ax: 0.5, ay: 0.5 }),
    sheet: makeSprite(9, 11, drawSheet, { ax: 0.5, ay: 0.5 }),
  };
}
