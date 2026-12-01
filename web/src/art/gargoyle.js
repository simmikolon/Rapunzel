import { makeSprite, flipH } from './sprite.js';
import { PAL as C } from '../palette.js';

// The living gargoyle in flight (enemies.js Gargoyle). Asleep on the wall he
// is the wall's own gargoyle (art/hung.js, in the tones the wall's veil
// gives it); when he leaps off he comes forward into the prince's plane and
// is this: the same little stone dragon with his wings spread, in the clear
// tones of dressed stone, lit from above. 30 x 22 art px, facing RIGHT,
// anchor in the middle. A heavy wedge of a body, a blunt head with a horn
// and a brow, the mouth open with its two fangs as on the wall, a tail with
// a barb, two clawed feet tucked under him, and a bat's wing of stone with
// ribs and a scalloped edge. His eyes are not drawn: they are a hollow
// here, and the game puts the glow in it (GARGOYLE_EYE), since the glow is
// what tells him from his stone brothers, and going out is how he ends.
// Frames: 0 wing up, 1 wing down, 2 broken (a crack through him, the barb
// gone): what falls when a pogo has turned him back to stone.
const KEY = { h: C.stoneHi, l: C.stoneLight, s: C.stone, d: C.stoneDark, k: C.stoneShade, x: C.wallDeep, f: C.stoneHi };
const stamp = (t, x, y, rows, key = KEY) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (key[row[i]]) t.p(x + i, y + j, 1, 1, key[row[i]]); });

// head, body, tail and feet (rows 6 to 18 of the canvas)
const BODY = [
  '......................ll......',
  '.....................hll......',
  '...................hhhhhhhh...',
  '...........hhhhhhhlllllllllll.',
  '.......hhhhlllllllllllsxxsllll',
  'h....hhllsssssssssssssssssssss',
  'hlllllssssssssssssssssxxxxxxx.',
  'hsdddsssssssssssssssddxfxxfx..',
  'h...dddssssssssssssddd.sssssd.',
  '......dddddsssssddddd...dddd..',
  '........kkkkdddddkkkk.........',
  '..........kd....kd............',
  '..........kk....kk............',
];
// the wing, from its tip down to where it grows from the back (nine rows)
const WING = [
  '....hh',
  '....hlhh',
  '.....lsllh',
  '.....dssslllh',
  '......dsdssllh',
  '......ddssdsslh',
  '.......dsssdsslh',
  '........ddssdsslh',
  '.........dddssslll',
];
const CRACK = [[14, 9], [15, 10], [14, 11], [15, 12], [16, 13], [15, 14], [16, 15], [17, 16]];
// Where the hollow of his eye is, from the sprite's anchor (logical px, facing right; mirrored when he faces left).
export const GARGOYLE_EYE = { fly: [32, -4], w: 8 };

function drawGargoyle(t, frame) {
  if (frame === 1) {
    // wing down: the same wing hanging from the shoulder, over the belly, a tone darker (it is in his own shade)
    stamp(t, 0, 6, BODY);
    stamp(t, 0, 13, WING.slice().reverse(), { h: C.stoneLight, l: C.stone, s: C.stoneDark, d: C.stoneShade });
    return;
  }
  stamp(t, 0, 0, WING);
  stamp(t, 0, 6, BODY);
  if (frame === 2) {
    for (const [x, y] of CRACK) t.p(x, y, 1, 1, C.wallDeep);
    t.ctx.clearRect(0, 16 * 4, 5 * 4, 5 * 4);      // the barb has broken off
    t.p(4, 19, 1, 1, C.stoneDark);
  }
}

export function buildGargoyle() {
  const R = [0, 1, 2].map((f) => makeSprite(30, 22, (t) => drawGargoyle(t, f), { ax: 0.5, ay: 0.5 }));
  return { R, L: R.map(flipH) };
}
