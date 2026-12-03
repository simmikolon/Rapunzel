import { CAMERA_START_Y, GRAVITY, JUMP_VY } from './config.js';
import { Platform } from './platforms.js';
import { Sun } from './pickups.js';
import { Crow } from './enemies.js';
import { RNG } from './util.js';
import { treeStyleIndexAt } from './altitude.js';

// The first tower's lessons (docs/DESIGN.md, the decision log, 2026-12-03):
// the game's tutorial is not a level of its own and stops nothing. The
// first tower's lower part is laid by hand, the same every time, and it
// waits: what he has to do next is the only way on, and until he has done
// it nothing is lost. He bounces by himself, so a place where nothing can
// happen is the pause.
//
// It is built in sections, each one a screen high. A section has a floor
// across the width at its foot and the camera stays with that floor in the
// picture (camera.js `cap`) until he has left the section by its exit, so
// what he has to reach is in view the whole time and a miss ends on the
// floor again. Who drops out of the picture beside a floor, at a trunk, is
// carried back up to it (world.js rescue), as at a stage's end: no life is
// lost in the lessons.
//
//   0  the lawn: a branch on the right and nothing else in reach (steer
//      right); a branch on the left, which a bounce reaches from the right
//      one alone (steer left); and the first floor, which a bounce reaches
//      from the left one alone.
//   1  a ribbon on the braid, and over it a bow, which throws him up
//      through a column of suns to the second floor.
//   2  the floor over this one is out of a bounce's reach and within the
//      boost's: the boost.
//   3  the same again with a crow in the way: it keeps over him wherever
//      he is, out of a bounce's reach, so the boost up leads through it
//      (the boost's shield knocks it out, for the usual three suns). The
//      boost is his weapon: this is the lesson that matters most. The crow
//      does not bite, as nothing down here costs anything.
//
// What is said is said in pictures (hud.js drawHint): which side to hold
// (right on the lawn, left on the right branch, by what he last bounced
// on), the boost until he has used it to get up, the boost through the
// crow while it is there. They are shown until the lessons have been passed
// once on a device (main.js `learned`; ?tutorial=1 shows them again); the
// layout, the camera's waiting and the rescue are the first tower's own and
// stay.
//
// The rows are not the generator's: nothing here rolls on the round's
// streams, so what comes above is as random as ever (level.js layLessons).
export const LESSONS = {
  first: 300,         // the first branch over the lawn (where the generator's first row is)
  rise: 270,          // from one thing to stand on to the next, where a bounce is the way
  zig: 480,           // the left branch over the right one: within a bounce from there, a metre out of one from the lawn (and the floor over it a metre out of one from the right branch)
  flight: 900,        // the floor over the bow: this far above it (a bow throws him 16.7 m)
  reach: 820,         // the floor over the boost's floor: out of a bounce's reach (6.5 m), within a bounce and a boost (11.8 m)
  perch: 930,         // the crow over the third floor: out of a bounce's reach (his head comes to 8.6 m), in the way of a boost
  through: 1000,      // the fourth floor over the third: over the crow, within a bounce and a boost
  keeps: 520,         // how fast the crow keeps over him (px/s; he steers at 560: he does not shake it off)
  shown: 110,         // a section's floor is kept this far above the picture's lower edge (as a stage's last floor: stages.js floorShown)
  slack: 30,          // a landing this far under a mark counts as on it (what rides on the braid is on the tower's layer and drifts a little)
  seed: 20261203,     // the branches' looks and the suns' bobbing: the same every time
};

// What a bounce reaches (px above what he bounced on).
export const BOUNCE_REACH = JUMP_VY * JUMP_VY / (2 * GRAVITY);

// Lays the lessons into `level`'s world, from the lawn up, and returns
// what the world needs to run them: the sections (the camera's `cap` for
// each, and what leaving it is: a landing on `on`, or at `y` and above),
// the marks that end a hint, the crow of the last lesson, and `top`, the
// last floor, where the generator's rows go on.
export function layLessons(level) {
  const world = level.world, L = LESSONS, r = new RNG(L.seed);
  const put = (kind, y, opts) => { const p = new Platform(kind, y, opts); world.platforms.push(p); return p; };
  const branch = (side, y, len) => put('branch' + side, y, { len, lenScale: len === 'long' ? 1.08 : 1, variant: r.int(0, 5), style: treeStyleIndexAt(y) });
  const floor = (y) => [branch('L', y, 'long'), branch('R', y, 'long')];      // two long branches that meet in the middle (as a flock's floors)
  // (what rides on the braid is met with the camera where its section keeps it)
  const braid = (kind, y, cam) => put(kind, y, { ly: Platform.worldToLayer(y, Platform.layerFactor(kind), cam) });
  const sun = (x, y) => world.pickups.push(new Sun(x, y, r));
  const arc = (x, y) => { for (let i = -1; i <= 1; i++) sun(x + i * 44, y + 70 + (1 - i * i) * 30); };      // (as over a stub: level.js)

  const y1 = L.first, y2 = y1 + L.zig, f1 = y2 + L.rise;
  const cam1 = f1 - L.shown, ribbonY = f1 + L.rise, bowY = ribbonY + L.rise;
  const f2 = bowY + L.flight, f3 = f2 + L.reach, f4 = f3 + L.through;

  // 0: right, left, the floor
  const right = branch('R', y1, 'normal'), left = branch('L', y2, 'normal');
  arc(right.x, y1); arc(left.x, y2);
  floor(f1);
  // 1: the ribbon, the bow, and the way it throws him
  braid('ribbon', ribbonY, cam1); arc(0, ribbonY);
  const bow = braid('bow', bowY, cam1);
  for (let y = bowY + 260; y < f2 - 100; y += 140) sun(0, y);
  floor(f2);
  // 2: the boost; what it wins lies on the floor above
  floor(f3);
  for (let i = -2; i <= 2; i++) sun(i * 80, f3 + 110);
  // 3: the boost through a crow, which keeps over him once he is on the floor under it (enemies.js Crow keepOver)
  const crow = new Crow(0, f3 + L.perch, 1, 0, 0, r);
  crow.hover = { speed: L.keeps, from: f3 - L.slack };
  crow.hurtful = false; crow.prey = true;      // (nothing is lost in the lessons: should he ever come to it without the boost, it does not bite; the boost knocks it out all the same)
  world.enemies.push(crow);
  floor(f4);

  return {
    sections: [
      { cap: CAMERA_START_Y, y: f1 },
      { cap: cam1, y: f2, on: bow },
      { cap: f2 - L.shown, y: f3 },
      { cap: f3 - L.shown, y: f4 },
    ],
    marks: { right: y1, left: y2, boost: f2, punch: f3 },
    crow,
    top: f4,
    i: 0,             // the section he is in
    seen: 0,          // the section the picture is in: his, or a later one he was carried up into (world.js lessonCap)
    high: 0,          // the highest thing he has landed on (px)
    last: 0,          // what he last bounced on (px; the lawn is 0)
    done: false,      // he has left the last section
  };
}
