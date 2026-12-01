import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The cuckoo clock that is in play (enemies.js Cuckoo): the parlour's own.
// The room's wall has cuckoo clocks too (art/parlour.js), set back into the
// panelling, and their cuckoos only nod; this one hangs on a pillar over a
// ledge in the prince's plane and in full colour, its door at its side,
// toward the room, under a small roof of its own. Drawn for the left
// pillar (the room to its right), mirrored for the right one.
//   clock   20 x 38 art px, from its top middle: a carved house under a
//           dark gable, a dial, the door (frame 0 shut, 1 open), two fir
//           cones on their chains.
//   bird    16 x 11, from its middle: the cuckoo on its perch, as blue as
//           the one on the wall and three times its size, a cream belly,
//           an orange beak wide open and a cross brow (frame 0, it calls);
//           frame 1 is the one a boost has knocked silly: beak shut, eyes
//           two crosses.
//   link    7 x 9, from its middle: one cross of the lazy tongs it rides
//           out on, of pale steel: the parlour is all brown wood, and brass was lost on it.
const K = {
  wood: C.plank, woodHi: C.plankHi, woodDark: C.plankDark, roof: C.barkDark, roofHi: C.barkMid, roofDark: C.barkDeep,
  dial: '#fff1c4', dialShade: '#d8c9a0', hand: '#3a3040', hole: '#221e30', leaf: '#77965c', leafHi: '#a9c080', leafDark: '#4f6e44',
  brass: '#d9a441', steel: '#c2c6d2', steelHi: '#f4f6fb', steelDark: '#767b8c', chain: '#8f8a80', chainDark: '#5c574e',
  bird: C.tunic, birdHi: C.tunicHi, birdDark: C.tunicDark, sheen: '#bfe6ff', belly: '#fff1c4', bellyShade: '#d8c9a0',
  beak: '#ff9a3c', beakHi: '#ffc46a', beakDark: '#c9661c', mouth: '#8a2a3a',
};
// (the spring a silly one hangs on is drawn in the round, of the tongs' steel)
export const CUCKOO_LOOK = { spring: K.steel, springDark: K.steelDark };

const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

function drawClock(t, open) {
  const { p, disc, ring } = t;
  // the gable, dark, its left slope lit; a carved leaf on its ridge and one on each slope
  for (let y = 0; y < 8; y++) { const hw = 2 + y; p(10 - hw, y, hw * 2, 1, K.roof); p(10 - hw, y, 2, 1, K.roofHi); p(8 + hw, y, 2, 1, K.roofDark); }
  p(9, 0, 3, 2, K.leaf); p(9, 0, 2, 1, K.leafHi); p(5, 4, 2, 2, K.leaf); p(5, 4, 1, 1, K.leafHi); p(13, 5, 2, 2, K.leafDark);
  p(0, 8, 20, 1, K.woodHi);
  // the house
  p(3, 9, 13, 16, K.wood); p(3, 9, 2, 16, K.woodHi); p(14, 9, 2, 16, K.woodDark);
  p(2, 25, 15, 2, K.woodDark); p(2, 25, 15, 1, K.wood); p(2, 25, 3, 1, K.woodHi);
  // the dial
  disc(8, 18, 4, K.dial); ring(8, 18, 4, K.woodDark); p(6, 16, 2, 1, C.white); p(9, 21, 2, 1, K.dialShade);
  p(8, 15, 1, 4, K.hand); p(8, 18, 3, 1, K.hand);
  // the door at its side, under a small roof of its own, and its sill
  p(13, 9, 7, 1, K.roof); p(13, 9, 3, 1, K.roofHi); p(19, 10, 1, 1, K.roofDark);
  if (open) { p(14, 10, 5, 6, K.hole); p(14, 10, 1, 6, K.woodDark); }
  else { p(14, 10, 5, 6, K.woodHi); p(14, 10, 5, 1, K.wood); p(18, 10, 1, 6, K.wood); p(14, 15, 5, 1, K.wood); p(16, 13, 1, 1, K.brass); p(15, 11, 1, 1, K.leaf); p(17, 11, 1, 1, K.leaf); }
  p(13, 16, 7, 1, K.woodDark); p(13, 16, 4, 1, K.wood);
  // two fir cones on their chains
  for (const [x, len] of [[6, 3], [11, 6]]) {
    for (let i = 0; i < len; i++) p(x, 27 + i, 1, 1, i % 2 ? K.chainDark : K.chain);
    p(x - 1, 27 + len, 3, 4, K.roofHi); p(x - 1, 27 + len, 1, 3, C.barkLight); p(x + 1, 28 + len, 1, 3, K.roofDark); p(x, 31 + len, 1, 1, K.roofDark);
  }
}

function drawBird(t, frame) {
  const { p } = t;
  // its perch, the end of the tongs
  p(1, 10, 10, 1, K.woodDark); p(1, 10, 4, 1, K.wood);
  p(4, 9, 1, 1, K.beakDark); p(7, 9, 1, 1, K.beakDark);
  // the body, round
  rows(p, [[1, 4, 8], [2, 3, 10], [3, 2, 10], [4, 1, 10], [5, 1, 10], [6, 1, 10], [7, 2, 9], [8, 3, 8]], K.bird);
  rows(p, [[1, 4, 6], [2, 3, 5], [3, 2, 3]], K.birdHi); p(4, 2, 1, 1, K.sheen);
  p(6, 0, 2, 1, K.birdDark); p(5, 0, 1, 1, K.bird);                                   // a tuft
  rows(p, [[5, 6, 10], [6, 5, 10], [7, 5, 9]], K.belly); rows(p, [[8, 5, 8]], K.bellyShade);
  rows(p, [[4, 2, 5], [5, 1, 4], [6, 2, 3]], K.birdDark); p(0, 5, 1, 2, K.birdDark);    // the wing, the tail
  if (frame === 1) {
    // knocked silly: the beak shut and drooping, two crosses for eyes
    rows(p, [[4, 11, 14]], K.beak); rows(p, [[5, 11, 13]], K.beakDark); p(11, 4, 2, 1, K.beakHi);
    p(7, 1, 3, 3, C.white); for (const [x, y] of [[7, 1], [9, 1], [8, 2], [7, 3], [9, 3]]) p(x, y, 1, 1, C.black);
    return;
  }
  // it calls: the beak wide open, a cross brow over a round eye
  rows(p, [[2, 11, 12], [3, 11, 15]], K.beak); p(11, 2, 2, 1, K.beakHi);
  rows(p, [[4, 11, 13]], K.mouth);
  rows(p, [[5, 11, 14], [6, 11, 12]], K.beakDark);
  p(7, 2, 2, 2, C.white); p(8, 3, 1, 1, C.black);
  p(6, 1, 2, 1, K.birdDark); p(8, 1, 2, 1, K.birdDark); p(9, 2, 1, 1, K.birdDark);
}

function drawLink(t) {
  const { p } = t;
  for (let i = 0; i < 7; i++) { p(i, 1 + i, 1, 2, K.steelDark); p(i, 6 - i, 1, 2, K.steel); }
  p(3, 4, 1, 1, K.steelHi); p(0, 6, 1, 1, K.steelHi); p(6, 1, 1, 1, K.steelHi);
}

export function buildCuckoo() {
  const top = { ax: 0.5, ay: 0 }, mid = { ax: 0.5, ay: 0.5 };
  const R = {
    clock: [false, true].map((open) => makeSprite(20, 38, (t) => drawClock(t, open), top)),
    bird: [0, 1].map((f) => makeSprite(16, 11, (t) => drawBird(t, f), mid)),
    link: makeSprite(7, 9, drawLink, mid),
  };
  return { R, L: { clock: R.clock.map(flipH), bird: R.bird.map(flipH), link: R.link } };
}
