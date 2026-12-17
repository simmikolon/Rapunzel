// The endless tower's journey: what a height is to the eye and who lives
// there, stretch by stretch.
//
// Simon, 2026-12-07: the endless climb is the game, but its scenery changes
// too fast. One is above the trees at 400 m and under the night sky at
// 700 m, and from there on nothing changes any more; the forest, the
// strongest place, is over before Rapunzel's second balcony. It should run
// far longer and be played with: its looks, its creatures, its weather, the
// tower's wall, each coming in its time instead of all at once. Forest only
// until he has reached her the third time; the upper forest and the sky
// later. The deep forest with fog and the deep forest with leaves only are
// two looks of their own, and a few leaves may fall from the start.
//
// So the height no longer says what a place looks like. The tower is a row
// of woods, one to a stretch of the flow (90 m: 75 m of climb and a rest of
// 15 m, level.js PACE_CYCLE), and a wood says what it is:
//   `at`      the height its sky and its light are taken from, of the tower
//             as it was (background.js SKY, LIGHT: 0 the forest floor's,
//             12000 the deep forest's, toward 25000 dawn through the leaves)
//   `trees`   its trunks and branches (art/trees.js: 0 oak, 1 mossy giant)
//   `fog`, `leaves`, `canopy`, `lights`, `shafts`, `life`
//             its air (atmosphere.js, lights.js): mist; falling leaves, by
//             how many; the canopy's shade with its boughs, birds and owls;
//             strings of lights between the trees; sunbeams; butterflies
//   `mul`     who lives in it (level.js: a zone's multipliers; what is not
//             named counts as 1, so nobody is at home who is not wanted)
//   `debut`   who comes into the tower in it, as its lead (flow.js)
//   `weather` how likely rain and the golden hour are in it (weather.js)
//   `wall`    what the tower's wall is like there (towerwall.js: weights of
//             its skins and growths, what hangs on it, runs under its
//             courses and stands out at its edges)
//   `dark`    how dark it is, where it is the dark wood (world.js WOOD)
// In a stretch's rest, where the floor is and now and then Rapunzel's
// balcony, one wood goes over into the next; its name is said as he climbs
// into it. Three chapters, each ending at her balcony (at about 258, 617
// and 1065 m): the edge of the forest, the deep forest, the witch's forest.
// Above them the tower is as it was from the upper forest on, at a slower
// pace (`upper`): the birches from 1080 m, the last crowns at 1605 m, where
// her fourth balcony is, the evening sky from about 1850 m and the night at
// her fifth, 2240 m.
//
// How many are met still goes by the height (the flow's budget, flow.js), and
// so do a row's gaps. What the rows are built of goes with the journey
// (`built`): how many branches are short, stubs or crumbling got harder from
// the lawn to the upper forest in 265 m, and does so along the woods now, in
// 1080 m; above them it goes on as the tower of old did from there. (At the
// height's own measure the forest's later woods had the branches of the old
// tower's hardest forest all the way, and the bots fell from them twice as
// often as they had from the clouds that used to be there.)
// The prologue (Simon, 2026-12-15: the game builds up slowly; it must not
// spend all it has from the first second). Under the woods, from the lawn
// to Rapunzel's first balcony (`prologue` px, three stretches), a climb is
// quiet in every round: nobody lives there, nothing is given but suns and
// the rests' hearts, no door, no weather, one look and one wall that does
// not change (`PROLOGUE`, its own row). The woods begin above it, and with
// them all that grows with the height begins as it began at the lawn: the
// flow's budget, what the rows are built of, the boost's refill, the first
// power-up, magpie, door, flock, storm, the witch (`fromLawn`). Her
// balconies: the prologue's first, then the ones of before moved up by it
// (level.js topDue). Only a round begun outside (`setLawn`); 0 or
// `?prologue=0`: the woods from the lawn, as before.
// The towers' stages know none of this (a stage is built at its theme's
// height, stages.js), nor does the tower with `?flow=0`; `?journey=0` is
// the endless tower with its scenery by the height, as it was.
// What is inside comes on top (flow.js `legs`; Simon, 2026-12-17). A door is
// no longer a choice, and a room behind one or a game of the witch's would
// take its 60 to 180 m out of the woods each time. So the journey waits
// while he is in one: a wood is a stretch of the climb outside, and the
// height it is read at is the height climbed outside (`outAt`; the level
// keeps the list of what lay between, `detours`, and a world sets its own
// before it steps and draws, as it does the lawn). Out of a room he is at
// the next stretch's beginning: another wood, its weather, its lead; out of
// a game he is on the rest's floor it began from. With the legs two woods
// are left out (`legs.leave`): the witch's first game stood on those two in
// every climb since the game builds up slowly, so nobody has seen them, and
// with them left out the woods end at her fourth balcony and the trees at
// her fifth (`legs.treeline`), as they did.
import { smoothstep, lerp } from './util.js';
import { FLOW } from './flow.js';

// Nobody but the crow and the spider is at home in a wood unless it says so.
const NOBODY = { squirrel: 0, bat: 0, hedgehog: 0, wisp: 0, imp: 0, grabber: 0, gargoyle: 0, balcony: 0, guard: 0, pot: 0, scissors: 0, flock: 0, apprentice: 0 };
// The prologue: nobody at all, no power-up, nothing that comes by itself (journey.js head).
const QUIET = { ...NOBODY, crow: 0, spider: 0, magpie: 0, web: 0, star: 0, cloak: 0, spring: 0, feather: 0, magnet: 0, stub: 0 };

export const JOURNEY = {
  on: true,
  stretch: 9000,      // a wood is this long (level.js PACE_CYCLE) ...
  rest: 1500,         // ... and goes over into the next in its last part, the stretch's rest
  witchFrom: 27000,   // the witch herself comes from here: once he has been to Rapunzel (below it, her apprentice)
  built: true,        // what the rows are built of goes with the journey (SCENE.built); false: by the height itself
  prologue: 27000,    // the quiet climb under the woods, to Rapunzel's first balcony (px; 0: none, as before)
  // ... and what it is: the edge of the forest's light, few leaves, one wall that is not rolled (`fixed`: a skin
  // and a growth; nothing hung on it, no course, no gargoyle, no landmark: towerwall.js `bare`)
  quiet: { key: 'prologue', name: "Rapunzel's tower", at: 0, trees: 0, fog: 0, leaves: 0.12, canopy: 0, lights: 0,
    mul: QUIET, weather: {}, wall: { fixed: { skin: null, growth: 'ivy' }, bare: true } },
  woods: [
    // --- to her first balcony: the edge of the forest. Light, open, and who lives here is learnt one at a time.
    { key: 'edge', name: 'the edge of the forest', at: 0, trees: 0, fog: 0, leaves: 0.22, canopy: 0, lights: 0,
      mul: { ...NOBODY, crow: 0.85, spider: 1.0, stub: 0.0, star: 0.5, cloak: 0.3, spring: 0.6, feather: 1.3 },
      debut: ['crow', 'spider'], weather: {} },
    { key: 'oaks', name: 'the old oaks', at: 5000, trees: 0, fog: 0, leaves: 0.4, canopy: 0.3, lights: 0.7,
      mul: { ...NOBODY, crow: 0.6, spider: 0.7, squirrel: 0.9, stub: 0.5, apprentice: 0.6, spring: 0.8, feather: 1.2 },
      debut: ['squirrel'], weather: { rain: 0.12, golden: 0.18 },
      wall: { skin: { plain: 5, timber: 4, stone: 2 }, growth: { none: 2, ivy: 5, wisteria: 4, briar: 2 }, hung: { gap: [3, 6], w: { lanterns: 3, banners: 1 } } } },
    { key: 'deep', name: 'the deep forest', at: 15000, trees: 1, fog: 0, leaves: 1, canopy: 1, lights: 0.5,
      mul: { ...NOBODY, crow: 0.45, spider: 0.5, squirrel: 0.6, bat: 0.9, apprentice: 0.6 },
      debut: ['bat'], weather: { rain: 0.22, golden: 0.08 },
      wall: { skin: { plain: 4, stone: 3, worn: 2 }, growth: { none: 1, ivy: 4, moss: 5 }, hung: { gap: [4, 7], w: { torches: 3, lanterns: 1 } } } },
    // --- to her second: the deep forest, and the witch herself. A dark wood and a light one in turn.
    { key: 'mist', name: 'the misty wood', at: 15000, trees: 1, fog: 1, leaves: 0.15, canopy: 0.85, lights: 1,
      mul: { ...NOBODY, crow: 0.3, spider: 0.4, squirrel: 0.3, bat: 0.7, wisp: 1.2, apprentice: 0.5 },
      debut: ['wisp'], weather: { rain: 0.25 },
      wall: { skin: { plain: 3, worn: 4, stone: 2 }, growth: { none: 1, moss: 5, ivy: 2 }, hung: { gap: [2, 5], w: { lanterns: 4, niches: 1 } } } },
    { key: 'glade', name: 'the sunny glade', at: 23500, trees: 0, fog: 0, leaves: 0.3, canopy: 0, lights: 0, shafts: 1.3, life: 1,
      mul: { ...NOBODY, crow: 0.6, spider: 0.3, squirrel: 0.8, hedgehog: 0.9, apprentice: 0.8, flock: 1, magpie: 1.3, feather: 1.3, long: 1.5, stub: 0.5 },
      debut: ['hedgehog'], weather: { golden: 0.5, rain: 0.05 },
      wall: { skin: { plain: 5, timber: 4 }, growth: { none: 1, briar: 5, wisteria: 4 }, hung: { gap: [3, 6], w: { banners: 4, niches: 1 } }, course: { gap: [3, 6], w: { tiles: 3, checker: 2 } } } },
    { key: 'lanterns', name: 'the lantern wood', at: 13500, trees: 1, fog: 0.25, leaves: 0.5, canopy: 1, lights: 1.5,
      mul: { ...NOBODY, crow: 0.4, spider: 0.4, squirrel: 0.5, bat: 0.6, hedgehog: 0.5, wisp: 0.4, imp: 0.8, apprentice: 0.6, flock: 1 },
      debut: ['imp'], weather: { rain: 0.3 },
      wall: { skin: { plain: 3, slate: 4, stone: 2 }, growth: { none: 3, ivy: 3, moss: 2 }, hung: { gap: [1, 3], w: { lanterns: 6, torches: 1 } } } },
    { key: 'leaves', name: 'the falling leaves', at: 6000, trees: 0, fog: 0, leaves: 1.8, canopy: 0.45, lights: 0.3,
      mul: { ...NOBODY, crow: 0.6, spider: 0.3, squirrel: 0.8, bat: 0.3, hedgehog: 0.8, imp: 0.5, apprentice: 0.7, flock: 1.5, magpie: 1.2 },
      weather: { golden: 0.45, rain: 0.15 },
      wall: { skin: { plain: 4, timber: 5, mended: 1 }, growth: { none: 2, ivy: 5, briar: 2 }, hung: { gap: [3, 6], w: { banners: 3, lanterns: 2 } } } },
    // --- to her third: the witch's forest. The tower's own come out of its wall, at its windows, its edges and on
    // balconies among the trees (they stood only above the trees), and she has her scissors.
    { key: 'watch', name: 'the watchful wall', at: 9500, trees: 0, fog: 0.15, leaves: 0.3, canopy: 0.5, lights: 0.4,
      mul: { ...NOBODY, crow: 0.4, spider: 0.3, squirrel: 0.4, bat: 0.4, hedgehog: 0.5, imp: 0.6, wisp: 0.3, grabber: 0.9, apprentice: 0.5, scissors: 1, flock: 1, cloak: 1.4 },
      debut: ['grabber'], weather: { rain: 0.2, golden: 0.15 },
      wall: { skin: { plain: 2, mended: 4, stone: 3 }, growth: { none: 5, ivy: 2 }, hung: { gap: [2, 4], w: { banners: 4, torches: 3 } }, course: { gap: [2, 5], w: { arches: 3, dentils: 2 } } } },
    { key: 'dark', name: 'the dark wood', at: 17000, trees: 1, fog: 0.45, leaves: 0.2, canopy: 1, lights: 0, dark: 0.5,
      mul: { ...NOBODY, crow: 0.2, spider: 0.5, squirrel: 0.2, bat: 0.8, hedgehog: 0.3, imp: 0.5, wisp: 1.3, grabber: 0.4, apprentice: 0.4, scissors: 1, cloak: 1.2, long: 1.4, stub: 0.5 },
      weather: {},
      wall: { skin: { plain: 2, worn: 5, stone: 2 }, growth: { none: 1, moss: 5, ivy: 2 }, hung: { gap: [3, 6], w: { torches: 3, niches: 3 } } } },
    { key: 'keep', name: 'the old keep', at: 16000, trees: 1, fog: 0.7, leaves: 0.5, canopy: 0.9, lights: 0.3,
      mul: { ...NOBODY, crow: 0.4, spider: 0.4, squirrel: 0.3, bat: 0.6, hedgehog: 0.5, imp: 0.7, wisp: 0.4, grabber: 0.7, gargoyle: 0.7, apprentice: 0.5, scissors: 1, flock: 1 },
      debut: ['gargoyle'], weather: { rain: 0.6 },
      wall: { skin: { plain: 1, worn: 5, stone: 4 }, growth: { none: 2, moss: 4, ivy: 2 }, edge: { gap: [1, 3], w: { gargoyles: 1 } }, course: { gap: [2, 5], w: { dentils: 3, arches: 2 } }, hung: { gap: [4, 7], w: { torches: 2, niches: 2 } } } },
    { key: 'balconies', name: "the witch's balconies", at: 18000, trees: 1, fog: 0.5, leaves: 0.8, canopy: 1, lights: 1,
      mul: { ...NOBODY, crow: 0.4, spider: 0.4, squirrel: 0.3, bat: 0.5, hedgehog: 0.6, imp: 1.0, wisp: 0.7, grabber: 0.5, gargoyle: 0.4, balcony: 0.6, guard: 0.6, pot: 0.8, apprentice: 1.0, scissors: 1, flock: 1, cloak: 1.4 },
      debut: ['guard', 'pot'], weather: { rain: 0.25 },
      wall: { skin: { plain: 2, slate: 5, worn: 2 }, growth: { none: 2, briar: 5, ivy: 2 }, hung: { gap: [2, 5], w: { banners: 3, torches: 3, lanterns: 1 } }, edge: { gap: [3, 6], w: { gargoyles: 1 } } } },
    { key: 'high', name: 'the high wood', at: 23500, trees: 0, fog: 0.3, leaves: 0.7, canopy: 0.5, lights: 0.6, shafts: 1.3,
      mul: { ...NOBODY, crow: 0.5, spider: 0.4, squirrel: 0.5, bat: 0.5, hedgehog: 0.7, imp: 0.7, wisp: 0.5, grabber: 0.7, gargoyle: 0.5, balcony: 0.3, guard: 0.5, pot: 0.8, apprentice: 0.6, scissors: 1, flock: 1 },
      weather: { golden: 0.5, rain: 0.1 } },
  ],
  // With the legs (flow.js `legs`): the woods that are left out, and where the trees end, above the lawn as `upper.treeline`
  // (three stretches of birches above the ten woods: her fifth balcony)
  legs: { leave: ['watch', 'dark'], treeline: 117000 },
  // Above the woods: the tower as it was from the upper forest on (`at`: the height of old that it begins with,
  // just above where the birches begin), at a pace that has its trees end at `treeline`: Rapunzel's fourth balcony.
  // `names`: what its parts are called, by the height of old they begin at ("above the trees" 16 m over the last
  // crowns: once he is past Rapunzel's balcony there, not on top of "To Rapunzel!").
  upper: { at: 26500, treeline: 160500, names: [[0, 'the birch wood'], [46600, 'above the trees'], [55000, 'the evening sky'], [70000, 'the night sky']] },
};

// ?journey=0: the endless tower with its scenery by the height, as it was (read here: the world builds its first
// rows before dev.js has read its helpers, as with flow.js).
try { const q = new URLSearchParams(globalThis.location ? globalThis.location.search : ''); if (q.get('journey') === '0') JOURNEY.on = false; } catch (e) { /* no page: a worker, a test */ }

try { const q = new URLSearchParams(globalThis.location ? globalThis.location.search : ''); if (q.get('prologue') === '0') JOURNEY.prologue = 0; } catch (e) { /* no page */ }

const TREELINE_OLD = 46000;      // (altitude.js TREELINE_Y: where the trees ended, and end in a tower's stage)
const ALL = JOURNEY.woods, U = JOURNEY.upper, UPPER = { upper: true, at: U.at }, Q = JOURNEY.quiet;
for (const w of [...ALL, Q]) w.zone = { name: w.name, mul: w.mul, wood: w.key };
// The woods of this climb: all of them, or with the legs those that are not left out (`legs.leave`).
const NONE = [];
let detours = NONE;
// (Is this climb one in legs? Whoever reads says so with its detours, `useDetours`: a list, or none.)
const legged = () => detours !== NONE && !!FLOW.legs && !!JOURNEY.legs;
let kept = null, keptFor = '';
function woods() {
  if (!legged()) return ALL;
  const key = JOURNEY.legs.leave.join();
  if (!kept || keptFor !== key) { kept = ALL.filter((w) => !JOURNEY.legs.leave.includes(w.key)); keptFor = key; }
  return kept;
}
const treelineUp = () => (legged() ? JOURNEY.legs.treeline : U.treeline);
// The prologue of this round (px): JOURNEY.prologue in a round of the journey begun outside (world.js reset), else 0.
let lawn = 0;
export function setLawn(on) { lawn = on && JOURNEY.on ? JOURNEY.prologue || 0 : 0; return lawn; }
// (a world's own reading, set again at its every step and frame, world.js: another world, the opening story's or a
// finale's, built in between, sets its own, none. Until 2026-12-15 it was set only at a round's reset, and in the
// app, which tells the story at every start, the story's world had taken the prologue away from the round.)
export function useLawn(px) { lawn = px || 0; }
export const lawnAt = () => lawn;
// The climb from where the woods begin: what grows with the height grows with this (0 in the prologue).
export const fromLawn = (y) => (lawn ? Math.max(0, y - lawn) : y);

// --- what is inside comes on top (flow.js `legs`) ---
// The climb's detours, from the lowest: { y0, o0, y1, o1 }. He went in at the height y0, where he had climbed o0
// outside, and came out at y1, where the climb outside goes on from o1 (a room: the next stretch's beginning; a
// game of the witch's: o0, the rest's floor it began on); y1 is Infinity while he is in it. A world's own, as the
// lawn is (useDetours at its every step and frame; the level keeps the list, level.js).
// (No list: a climb that is not in legs, every wood in it. `useDetours` gives back what was set before, for
// whoever reads a climb that is not a world's: the title's picture, level.js legsAbout.)
export function useDetours(list) { const was = detours === NONE ? null : detours; detours = list || NONE; return was; }
// How far up the climb outside a height is. Under a door out the last of it is read backwards down to the height
// he went in at, so that what is seen under that door is the way into the wood he comes out into.
export function outAt(y) {
  for (let i = detours.length - 1; i >= 0; i--) {
    const d = detours[i];
    if (y < d.y0) continue;
    return y >= d.y1 ? d.o1 + (y - d.y1) : d.y1 === Infinity ? d.o0 : Math.max(d.o0, d.o1 - (d.y1 - y));
  }
  return y;
}
// ... and the height at which the climb outside is that far. Above a detour he is still in, a height far above
// it: the journey waits, and nothing of what is further up it is reached.
const FAR = 1e7;
export function heightAt(o) {
  let by = 0, bo = 0;
  for (let i = 0; i < detours.length; i++) {
    const d = detours[i];
    if (o < d.o0) break;
    if (d.y1 === Infinity) return d.y0 + FAR + (o - d.o0);
    if (o < d.o1) return d.y1 - (d.o1 - o);
    by = d.y1; bo = d.o1;
  }
  return by + (o - bo);
}

const upperFrom = () => lawn + woods().length * JOURNEY.stretch;
const pace = () => (TREELINE_OLD - U.at) / (treelineUp() + lawn - upperFrom());

// The wood at height y (the prologue's row under the woods), or null above the woods. (`woodOut`: by the climb outside.)
export function woodOut(o) { if (o < lawn) return Q; const W = woods(), k = Math.max(0, Math.floor((o - lawn) / JOURNEY.stretch)); return k < W.length ? W[k] : null; }
export const woodAt = (y) => woodOut(outAt(y));
export const inPrologue = (y) => y < lawn;
export const woodOf = (key) => ALL.find((w) => w.key === key) || null;
// Where a wood begins (px of the climb outside), by its key; -1: no such wood in this climb.
export const woodFrom = (key) => { const k = woods().findIndex((w) => w.key === key); return k < 0 ? -1 : lawn + k * JOURNEY.stretch; };
// What the place at height y is called: the wood's name, and above the woods the part of the upper tower.
export function nameAt(y) {
  const w = woodAt(y);
  if (w) return w.name;
  const c = SCENE.y(y);
  let name = U.names[0][1];
  for (const [from, n] of U.names) if (c >= from) name = n;
  return name;
}
// Who comes into the tower in which stretch (flow.js `debut`, by the stretch's number): the woods' own. All have
// come in by the last wood.
// (Made once: the woods' table is read when the game loads. The simulator's TUNE can set the journey's numbers,
// `on`, `built`, `witchFrom`, not its woods.)
let debutRows = null;
// (The prologue's stretches come first, with nobody.)
let debutLawn = -1, debutWoods = null;
export function debutTable() {
  const W = woods();
  if (debutRows && debutLawn === lawn && debutWoods === W) return debutRows;
  debutLawn = lawn; debutWoods = W;
  const quiet = Array.from({ length: Math.round(lawn / JOURNEY.stretch) }, () => []);
  return (debutRows = [...quiet, ...W.map((w) => w.debut || [])]);
}
// The weather a wood has by itself (weather.js frontAt): 'rain', 'golden' or 'clear', by the roll `r` (0 to 99);
// null above the woods, where the weather is the upper tower's. `o`: how far up the climb outside.
export function woodWeather(o, r) {
  const w = woodOut(o);
  if (!w) return null;
  const W = w.weather || {}, rain = (W.rain || 0) * 100, golden = (W.golden || 0) * 100;
  return r < rain ? 'rain' : r < rain + golden ? 'golden' : 'clear';
}

// The scene (altitude.js setScene): how the journey reads a height. One record for all, nothing allocated.
const rec = { a: null, b: null, t: 0, ya: 0, yb: 0 };
function read(height) { return readOut(outAt(height)); }
function readOut(y) {
  const L = JOURNEY.stretch, W = woods(), N = W.length;
  // (the prologue is one look all the way, and goes over into the first wood in its last rest)
  if (y < lawn) { const b = W[0], ph = y - (lawn - L); rec.a = Q; rec.b = b; rec.ya = Q.at; rec.yb = b.at; rec.t = ph <= L - JOURNEY.rest ? 0 : smoothstep((ph - (L - JOURNEY.rest)) / JOURNEY.rest); return rec; }
  y -= lawn;
  if (y >= N * L) { rec.a = rec.b = UPPER; rec.t = 0; rec.ya = rec.yb = U.at + (y - N * L) * pace(); return rec; }
  const k = Math.max(0, Math.floor(y / L)), ph = y - k * L, a = W[k], b = k + 1 < N ? W[k + 1] : UPPER;
  rec.a = a; rec.b = b; rec.ya = a.at; rec.yb = b.at;
  rec.t = ph <= L - JOURNEY.rest ? 0 : smoothstep((ph - (L - JOURNEY.rest)) / JOURNEY.rest);
  return rec;
}
// The height of old that the sky is read at, by the climb outside (weather.js frontAt).
export function sceneOut(o) { const r = readOut(o); return r.t <= 0 ? r.ya : lerp(r.ya, r.yb, r.t); }
export const SCENE = {
  // the height of old that the sky, the light and whatever no wood says are read at
  y(y) { const r = read(y); return r.t <= 0 ? r.ya : lerp(r.ya, r.yb, r.t); },
  // an amount (`key`: what a wood calls it; `f`: what it was by the height of old)
  num(key, f, y) {
    const r = read(y), a = r.a[key] != null ? r.a[key] : f(r.ya);
    if (r.t <= 0) return a;
    return lerp(a, r.b[key] != null ? r.b[key] : f(r.yb), r.t);
  },
  // the trees' look: { a, b, t } as altitude.js treeStyleAt gives it (`f`: that, by the height of old)
  trees(f, y) {
    const r = read(y);
    if (r.a === UPPER) return f(r.ya);
    const b = r.b === UPPER ? f(r.yb) : null;
    return { a: r.a.trees, b: r.t <= 0 ? r.a.trees : b ? (b.t < 0.5 ? b.a : b.b) : r.b.trees, t: r.t };
  },
  // the height of old whose rows the rows at y are built as (level.js tierOf: short branches, stubs, crumbling ones)
  built(y) { const top = upperFrom(), o = outAt(y); return o >= top ? this.y(y) : Math.max(0, o - lawn) * U.at / (top - lawn); },
  // where the trees end (px), and the height at which the upper tower is at a height of old
  get treeline() { return heightAt(treelineUp() + lawn); },
  world(c) { return heightAt(upperFrom() + (c - U.at) / pace()); },
  // a wood's own wall at height y (towerwall.js), or null
  wall(y) { const w = woodAt(y); return (w && w.wall) || null; },
  // is the wall bare at height y (the prologue's: nothing hung on it, no landmark)?
  bare(y) { const w = woodAt(y); return !!(w && w.wall && w.wall.bare); },
};
