// Figures: short passages of the endless tower that are laid by hand (level.js layFigure; world.js figureTouch;
// Simon, 2026-12-26: more flow, and not by more of what there is).
//
// Measured before them (bots, 2026-12-25): 86 % of the landings outside are branches, and what stands where is
// rolled row by row, so that one stretch plays as the next one does. A figure is 21 to 30 m in which everything
// stands where it does for a reason: one idea, one way up that is a pleasure to find, and suns that show it. One to
// a stretch of the climb outside, from the second balcony's stretch on, in the place of what the rows and the
// budget would have put there: whoever is in it is the figure's own, and nobody else stands in it (no creature of
// the budget's, no witch). Each comes in with a stretch of the table (journey.js `figure`), and where a stretch
// brings none, one of those he knows is drawn from a shuffled bag, so that none comes again before all have been.
//
// What each is made of, px over its foot and from the middle, for a figure that begins on the right (`s` 1) or, the
// same mirrored, on the left (-1); `t` is how far up the climb it is met (0 the first, 1 high in the forest):
//   k     branch (`side`, `len`: normal or long; the short ones have a height they begin at, journey.js `from`),
//         floor (two long branches that meet), ribbon, bow, toad (`side`: a toadstool on a trunk, which throws him
//         across to the other tree), lantern (`x`: a paper lantern that swings to and fro), crow (`x`: it keeps its
//         place), spider (it hangs from the ribbon laid before it), whirl (`x`, `top`: a wind that carries him up),
//         willow (`side`: a willow rod, which whips him up and across to the other tree),
//         sun (`x`); a branch with `liana` has one hung from it (`to`: which side a good throw takes him to, `way`)
//   way   the way that is the figure's idea: its things counted from 0 (one of two at the same count will do)
//   skip  (of a figure) how many of its way he may pass by: thrown past them by his momentum, he has it all the same
//   net   what is there for whoever comes off it: with it alone, step by step, anybody gets up (never more than
//         `STEP` from one thing to land on to the next)
// Whoever takes every `way` in one go, off no `net` and with no hit, has the figure: its name, and suns.
// The last floor lies near where the way's last thing throws him with all his momentum, never more than about 3 m
// under that: lower, and it is at the picture's lower edge when he comes down, and nothing out of the picture holds
// him (config.js FALL_LINE; measured 2026-12-26: with it 4 to 7 m under, 9 to 15 of 100 climbs lost a life there).
const STEP = 600;

const branch = (y, side, len = 'normal', o) => ({ k: 'branch', y, side, len, ...o });
const floor = (y, o) => ({ k: 'floor', y, ...o });
const ribbon = (y, o) => ({ k: 'ribbon', y, ...o });
const net = { net: true };
const pair = (y) => [branch(y, -1, 'normal', net), branch(y, 1, 'normal', net)];
const mix = (a, b, u) => a + (b - a) * u;
// suns on the way from one thing to the next: from (x0, y0) to (x1, y1), pushed aside by `out` halfway
const suns = (n, x0, y0, x1, y1, out = 0) => Array.from({ length: n }, (_, i) => { const u = n > 1 ? i / (n - 1) : 0.5; return { k: 'sun', x: mix(x0, x1, u) + Math.sin(u * Math.PI) * out, y: mix(y0, y1, u) }; });

export const FIGURES = {
  // Big strides: long branches further and further apart. The first two are a bounce's, for the third and the
  // fourth it takes his momentum (flow.js `momentum`): a landing in the middle of each. Ribbons in between.
  strides: {
    name: 'Big strides', len: 2620,
    lay: (s) => [
      branch(0, s, 'long'), ribbon(300, net),
      ...suns(4, 143 * s, 190, -143 * s, 690), branch(520, -s, 'long', { way: 0 }), ribbon(830, net),
      ...suns(4, -143 * s, 850, 143 * s, 1300), branch(1130, s, 'long', { way: 1 }), ribbon(1480, net),
      ...suns(5, 143 * s, 1460, -143 * s, 2010), branch(1830, -s, 'long', { way: 2 }), ribbon(2220, net),
      ...suns(4, -143 * s, 2170, 0, 2740), floor(2620),
    ],
  },
  // Bow to bow: the braid's bows throw him nearly 17 m, and the next one hangs where he comes down. The suns lead
  // out to one side and back to it, then to the other.
  springs: {
    name: 'Bow to bow', len: 2840,
    lay: (s) => [
      floor(0), { k: 'bow', y: 70, way: 0 },
      ...suns(9, 0, 260, 0, 1560, 220 * s), ...pair(440), ...pair(870),
      floor(1300, net), { k: 'bow', y: 1390, way: 1 },
      ...suns(7, 0, 1740, 0, 2720, -220 * s), ...pair(1770), ...pair(2280),
      floor(2840),
    ],
  },
  // Crow stairs: four crows that keep their places, left and right in turn, each a pogo above the last (a chain's
  // pogos throw him higher: flow.js `chain`): up the middle, and out over the next one. Ribbons on the braid for whoever
  // would rather not, and branches: each over the crow of its side by more than he comes from the last one, so that
  // none is in the stairs' way, and none right under a crow, where a bounce would end in it.
  crows: {
    name: 'Crow stairs', len: 2100, skip: 1,
    lay: (s, t) => {
      const c = (y, side, way) => ({ k: 'crow', y, x: 160 * side, span: mix(8, 24, t), way });
      return [
        floor(0), { k: 'sun', x: 0, y: 250 }, ...suns(3, 0, 400, 160 * s, 540),
        c(420, s, 0), ribbon(540, net), branch(660, s, 'normal', net),
        c(740, -s, 1), branch(1000, -s, 'normal', net), ribbon(1040, net),
        c(1130, s, 2), branch(1440, s, 'normal', net), ribbon(1560, net),
        c(1590, -s, 3), ...suns(2, -120 * s, 1900, 60 * s, 2260), floor(2100),
      ];
    },
  },
  // Toadstool hop: great toadstools on the old trunks. Each throws him up and across to the other tree, where the
  // next one grows. Under each a floor, from where he can hop onto it again.
  toads: {
    name: 'Toadstool hop', len: 2540, skip: 1,
    lay: (s) => [
      floor(0), { k: 'toad', y: 380, side: s, way: 0 }, ribbon(430, net),
      ...suns(3, 120 * s, 740, -190 * s, 1330), floor(940, net),
      { k: 'toad', y: 1080, side: -s, way: 1 }, ribbon(1330, net),
      ...suns(3, -120 * s, 1440, 190 * s, 2030), floor(1640, net),
      { k: 'toad', y: 1780, side: s, way: 2 }, ribbon(2060, net), branch(2200, -s, 'normal', net),
      ...suns(3, 120 * s, 2140, -140 * s, 2700), floor(2540),
    ],
  },
  // Round the braid: a slalom from tree to tree, over the ribbon in the middle each time. From the first and the last
  // a spider hangs: up first there, and then across. Under each of them is a floor, so that nobody comes up into one
  // while he crosses at the ribbon below (his momentum takes him that far), and it hangs over the head of who stands there.
  slalom: {
    name: 'Round the braid', len: 2840,
    lay: (s, t) => {
      const spider = (y) => ({ k: 'spider', y, long: 66, more: mix(24, 52, t), pace: mix(1.2, 1.9, t) });
      return [
        floor(0), ribbon(430, net), spider(430), ...suns(5, 200 * s, 230, -200 * s, 700), branch(520, -s, 'normal', { way: 0 }),
        ribbon(950, net), ...suns(4, -200 * s, 850, 200 * s, 1220), branch(1040, s, 'normal', { way: 1 }), ribbon(1310, net), floor(1560),
        ribbon(2070, net), spider(2070), ...suns(5, 200 * s, 1790, -200 * s, 2340), branch(2160, -s, 'normal', { way: 2 }), ribbon(2400, net), floor(2840),
      ];
    },
  },
  // Lantern walk: paper lanterns, let up between the trees, that swing to and fro: two at every height, and the
  // next two are the other way about. There is nothing else but a ribbon under the last floor, which may be used:
  // whoever keeps on them to the end has it.
  lanterns: {
    name: 'Lantern walk', len: 2500, skip: 3,
    lay: (s, t) => {
      const sway = mix(26, 64, t), row = (k) => { const a = k % 2 ? -s : s, y = 320 * k; return [{ k: 'lantern', y, x: 205 * a, sway, bob: 20, way: k - 1 }, { k: 'lantern', y: y + 24, x: -75 * a, sway, bob: 20, way: k - 1 }, ...(k % 2 ? [{ k: 'sun', x: 65 * a, y: y + 170 }] : [])]; };
      return [floor(0), ...row(1), ...row(2), ...row(3), ...row(4), ...row(5), ...row(6), ribbon(2060), floor(2500)];
    },
  },
  // Liana to liana: three of them, each hung from a branch, and a good throw off one ends where the next one hangs. A
  // branch between them on the other side, out of the way of the swing, for whoever comes off.
  lianas: {
    name: 'Liana to liana', len: 2880,
    lay: (s) => {
      const hung = (y, side, way, to) => branch(y, side, 'normal', { liana: { len: 330, way, to } });
      return [
        floor(0), branch(450, -s, 'normal', net), hung(900, s, 0, -105 * s), ...suns(3, -150 * s, 640, -110 * s, 1130),
        branch(1350, s, 'normal', net), hung(1800, -s, 1, 105 * s), ...suns(3, 150 * s, 1540, 110 * s, 2030),
        branch(2250, -s, 'normal', net), hung(2700, s, 2, -60 * s), ...suns(3, -150 * s, 2440, -90 * s, 2840),
        floor(2880),
      ];
    },
  },
  // Tree to tree: three willow rods, each of which whips him to the other tree's, ten metres up. Two branches under
  // each but the first, one of them across from it, for whoever comes off.
  willows: {
    name: 'Tree to tree', len: 3240,
    lay: (s) => {
      const rod = (y, side, way) => ({ k: 'willow', y, side, way }), from = -150 * s, to = 150 * s;
      return [
        floor(0), rod(440, -s, 0), branch(900, -s, 'normal', net), ...suns(4, mix(from, to, 0.2), 900, mix(from, to, 0.75), 1640),
        branch(1240, -s, 'normal', net), rod(1420, s, 1), branch(1880, s, 'normal', net), ...suns(4, mix(to, from, 0.2), 1880, mix(to, from, 0.75), 2620),
        branch(2220, s, 'normal', net), rod(2400, -s, 2), branch(2820, -s, 'normal', net), ...suns(3, mix(from, to, 0.2), 2860, mix(from, to, 0.6), 3400),
        floor(3240),
      ];
    },
  },
  // Leaf whirl: a wind that has got in among the trees and carries him up without a landing, out of the top of one
  // whirl into the next on the other side.
  whirl: {
    name: 'Leaf whirl', len: 3000,
    lay: (s) => [
      floor(0), { k: 'whirl', y: 60, x: 190 * s, top: 720, way: 0 },
      ...suns(4, 190 * s, 800, -190 * s, 1480, 30 * s), branch(560, -s, 'long', net), floor(1120, net),
      { k: 'whirl', y: 1180, x: -190 * s, top: 2080, way: 1 }, branch(1660, s, 'normal', net),
      ...suns(5, -190 * s, 2180, 0, 2700, -30 * s), branch(2160, s, 'normal', net), branch(2500, -s, 'normal', net), ribbon(2520, net), floor(3000),
    ],
  },
};
export const FIGURE_STEP = STEP;
// How a toadstool throws him to the other side: that fast (px/s), for so long nobody steers against it (s). What he
// flies he keeps until he steers (player.js toss): left alone he comes down on the next one, 700 px up, or 760 to a floor.
export const TOSS = { vx: 282, hold: 0.25 };
