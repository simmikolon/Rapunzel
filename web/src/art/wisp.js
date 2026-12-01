import { makeSprite } from './sprite.js';

// The will-o'-the-wisp (enemies.js Wisp): a small flame with a face, 12 x 16
// art px, anchor in the middle. Pale sea-green, the colour of the forest's
// glowing mushrooms: light that belongs to nobody. A flame is bright where
// it is hottest, low in its middle, so that is where its light plane and
// its face are; the tongue above is the body's tone, and its far side (the
// right one) a darker rim, as flat planes and not as a glow (the glow is
// the renderer's, docs/ART.md). It ends in a little curl below: it hangs
// in the air and stands on nothing.
// Frames: 0 and 1 dozing (eyes shut, the tongue leaning one way and the
// other), 2 and 3 awake (eyes wide, a mouth that laughs: it has seen
// somebody and is after him), 4 put out (a wisp of smoke with two crosses
// for eyes).
export const WISP_LOOK = { core: '#f6fffb', hi: '#c9fbe9', body: '#84e9d2', rim: '#43bfb2', deep: '#217f88', eye: '#0f3440', smoke: '#a9c2c6', smokeDark: '#7a959c' };

const rows = (p, spans, color) => { for (const [y, x0, x1] of spans) p(x0, y, x1 - x0 + 1, 1, color); };

function drawWisp(t, frame) {
  const { p } = t;
  const L = WISP_LOOK;
  if (frame === 4) {
    // out: a curl of smoke going up
    rows(p, [[3, 6, 7], [4, 5, 8], [5, 5, 8], [6, 4, 7], [7, 3, 7], [8, 3, 8], [9, 3, 8], [10, 4, 8], [11, 5, 7]], L.smoke);
    rows(p, [[1, 7, 7], [2, 6, 6], [9, 7, 8], [10, 6, 8], [11, 5, 7]], L.smokeDark);
    p(4, 7, 1, 1, L.eye); p(6, 7, 1, 1, L.eye); p(5, 8, 1, 1, L.eye); p(4, 9, 1, 1, L.eye); p(6, 9, 1, 1, L.eye);
    return;
  }
  const lean = frame % 2 ? -1 : 0, awake = frame >= 2;
  // the tongue of the flame, leaning; then the round of it
  rows(p, [[0, 6 + lean * 2, 6 + lean * 2], [1, 6 + lean, 7 + lean], [2, 5 + lean, 7 + lean], [3, 4, 8], [4, 3, 8]], L.body);
  rows(p, [[5, 2, 9], [6, 2, 9], [7, 1, 10], [8, 1, 10], [9, 1, 10], [10, 1, 10], [11, 2, 9], [12, 3, 8], [13, 4, 7]], L.body);
  rows(p, [[14, 6, 7], [15, 7, 7]], L.rim);                                                    // the curl it ends in
  // its far side, a tone darker
  for (const [y, x] of [[1, 7 + lean], [2, 7 + lean], [3, 8], [4, 8], [5, 9], [6, 9], [7, 10], [8, 10], [9, 10], [10, 10], [11, 9], [12, 8], [13, 7]]) p(x, y, 1, 1, L.rim);
  p(9, 10, 1, 1, L.rim); p(8, 11, 1, 1, L.rim); p(7, 12, 1, 1, L.rim); p(10, 9, 1, 1, L.deep); p(10, 10, 1, 1, L.deep); p(9, 11, 1, 1, L.deep);
  // where it is hottest: a light plane low in its middle, and a core in that
  rows(p, [[5, 4, 6], [6, 3, 7], [7, 3, 8], [8, 2, 8], [9, 2, 8], [10, 3, 7], [11, 4, 6]], L.hi);
  rows(p, [[8, 3, 6], [9, 3, 7], [10, 4, 6]], L.core);
  // the face
  if (awake) {
    p(3, 7, 2, 2, L.eye); p(7, 7, 2, 2, L.eye); p(3, 7, 1, 1, L.core); p(7, 7, 1, 1, L.core);
    rows(p, [[10, 4, 7]], L.eye); p(5, 11, 2, 1, L.eye);                                          // it laughs
  } else {
    p(3, 8, 2, 1, L.eye); p(7, 8, 2, 1, L.eye);                                                   // eyes shut
    p(5, 10, 2, 1, L.rim);
  }
}

export function buildWisp() {
  return [0, 1, 2, 3, 4].map((f) => makeSprite(12, 16, (t) => drawWisp(t, f), { ax: 0.5, ay: 0.5 }));
}
