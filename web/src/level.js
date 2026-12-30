import { W, SAFE_GAP, BEAT, LAYER_GAP_CAP, LAYER_GAP_CAP_DRY, CAMERA_PLAYER_OFFSET, CAMERA_START_Y, GRAVITY, JUMP_VY, WEAK_JUMP_VY, SPRING_VY, PARALLAX_TOWER, POWER_FIRST, POWER_EVERY, MAX_HEARTS } from './config.js';
import { Platform, KIND, CLOUD_SIZE, GALLERY_X, GATE_X, BOUGH_LEN } from './platforms.js';
import { Crow, Spider, Squirrel, Lightning, Guard, Flowerpot, Grabber, Bat, Web, Ghost, Cat, Magpie, Hedgehog, Gargoyle, Apprentice, Wisp, Imp, Gingerbread, Snapper, Cuckoo, Broom, StarSprite, GreatWeb, GREAT_WEB } from './enemies.js';
import { Sun, Lantern, Heart, PowerUp } from './pickups.js';
import { lerp, invLerp, clamp, RNG } from './util.js';
import { treeStyleIndexAt, cloudAmount, lanternAmount, nightAlpha, sceneY, hash } from './altitude.js';
import { JOURNEY, woodAt, woodFrom, levelFrom, debutTable, topAt, lineAt, lineOut, lineTop, hardAt, since, debuted, supportFrom, outAt, heightAt, useDetours, legRow, legOf, figuresAt } from './journey.js';
import { windowsBetween, WINDOW_FIRST, WINDOW_STOREY } from './windows.js';
import { hatchesBetween, pillarTile, hasDoor, HATCH, PLAIN } from './pillars.js';
import { STONE_STYLE, STAIR } from './art/interior.js';
import { placeOf } from './places.js';
import { VAULT } from './vault.js';
import { stageAt, stagePacing, STAGES } from './stages.js';
import { layLessons, LESSONS, BOUNCE_REACH } from './lessons.js';
import { TILE_H } from './art/tiles.js';
import { FLOW } from './flow.js';
import { SPELLS, spellAt, spellHarden } from './spells.js';
import { TIPS } from './tips.js';
import { FIGURES } from './figures.js';
import { LIANA } from './liana.js';
import { WILLOW } from './willow.js';
import { TOP_SPEED } from './updraft.js';

// Procedural level built from "rows" (the original's beats). Each row holds
// one or two platforms picked from fixed slots: a branch on the left tree,
// a branch on the right tree, or a ribbon on the braid. Difficulty is a
// smooth function of altitude. Inside the tower (places.js) the slots are
// the same and hold the room's things.

// Difficulty keyframes by altitude (px; 100 px = 1 m). The ramp used to
// peak at 210 m and stay there, which capped good runs around 300 m; it now
// stretches to 700 m with a final step beyond.
const TIERS = [
  { y: 0,     gap: [0.75, 1.0],  dry: 0.00, short: 0.00, stub: 0.00, long: 0.10, cloudSmall: 0.00, cloudWide: 0.30, drift: 0.00, storm: 0.00, updraft: 0.10, crow: 0.00, spider: 0.00, bow: 0.04, sway: 0,   crowSpeed: [130, 190], lantern: 0.10, sun: 0.40, double: 0.35, squirrel: 0.00, balcony: 0.00, guard: 0.00, pot: 0.00, grabber: 0.00, bat: 0.00 },
  { y: 3500,  gap: [0.85, 1.2],  dry: 0.10, short: 0.08, stub: 0.00, long: 0.12, cloudSmall: 0.00, cloudWide: 0.30, drift: 0.00, storm: 0.00, updraft: 0.10, crow: 0.10, spider: 0.00, bow: 0.05, sway: 18,  crowSpeed: [160, 230], lantern: 0.10, sun: 0.40, double: 0.30, squirrel: 0.00, balcony: 0.00, guard: 0.00, pot: 0.00, grabber: 0.00, bat: 0.00 },
  { y: 10000, gap: [1.0, 1.45],  dry: 0.18, short: 0.16, stub: 0.07, long: 0.12, cloudSmall: 0.05, cloudWide: 0.30, drift: 0.10, storm: 0.00, updraft: 0.10, crow: 0.17, spider: 0.10, bow: 0.06, sway: 42,  crowSpeed: [190, 270], lantern: 0.11, sun: 0.40, double: 0.26, squirrel: 0.24, balcony: 0.60, guard: 0.25, pot: 0.25, grabber: 0.09, bat: 0.14 },
  { y: 22000, gap: [1.1, 1.65],  dry: 0.26, short: 0.22, stub: 0.12, long: 0.12, cloudSmall: 0.10, cloudWide: 0.28, drift: 0.18, storm: 0.00, updraft: 0.10, crow: 0.23, spider: 0.18, bow: 0.06, sway: 70,  crowSpeed: [230, 330], lantern: 0.12, sun: 0.40, double: 0.22, squirrel: 0.30, balcony: 1.00, guard: 0.35, pot: 0.35, grabber: 0.13, bat: 0.18 },
  { y: 40000, gap: [1.25, 1.8],  dry: 0.33, short: 0.26, stub: 0.16, long: 0.12, cloudSmall: 0.16, cloudWide: 0.24, drift: 0.26, storm: 0.00, updraft: 0.10, crow: 0.28, spider: 0.24, bow: 0.07, sway: 100, crowSpeed: [270, 390], lantern: 0.12, sun: 0.40, double: 0.20, squirrel: 0.32, balcony: 1.00, guard: 0.40, pot: 0.40, grabber: 0.17, bat: 0.20 },
  { y: 70000, gap: [1.3, 1.9],   dry: 0.36, short: 0.28, stub: 0.20, long: 0.12, cloudSmall: 0.26, cloudWide: 0.18, drift: 0.40, storm: 0.20, updraft: 0.16, crow: 0.32, spider: 0.28, bow: 0.07, sway: 115, crowSpeed: [300, 420], lantern: 0.12, sun: 0.40, double: 0.18, squirrel: 0.34, balcony: 1.00, guard: 0.45, pot: 0.45, grabber: 0.20, bat: 0.20 },
];

// Zones: altitude bands that scale each element's spawn chance, so new
// elements arrive as a place changes rather than piling on top of each
// other. An element's rule is: tier chance x pacing x zone multiplier,
// starting at the band where its multiplier first becomes positive.
// (With the six of the roster all here, those who were here before have
// given up a share where the new ones live: the crow 0.85 of what it was
// on the forest floor, 0.75 above the trees, and 0.45 and 0.4 where it
// was 0.6; in the deep forest and at the windows the spider 0.4 for 0.5,
// the squirrel 0.75 and 0.35 for 1 and 0.5, the bat 0.75 and 0.4 for 1
// and 0.5; the window guard 0.7 for 1 at the windows and 0.5 for 0.6
// above the trees. And where all of them meet, at the windows and above,
// the hedgehog and the imp are 0.8 of what they are alone. See the
// decision log, 2026-12-01.)
export const ZONES = [
  { name: 'forest floor', from: 0,     mul: { crow: 0.85, spider: 1.0, squirrel: 0.0, stub: 0.0, balcony: 0.0, guard: 0.0, pot: 0.0, grabber: 0.0, scissors: 0.0, bat: 0.0, flock: 0.0, hedgehog: 0.0, gargoyle: 0.0, wisp: 0.0, imp: 0.0, star: 0.5, cloak: 0.3, spring: 0.6, feather: 1.3 } },
  { name: 'deep forest',  from: 12000, mul: { crow: 0.45, spider: 0.4, squirrel: 0.75, stub: 1.0, balcony: 0.0, guard: 0.0, pot: 0.0, grabber: 0.0, scissors: 0.0, bat: 0.75, hedgehog: 0.6, gargoyle: 0.0, apprentice: 0.8, wisp: 1.0, imp: 0.5 } },
  { name: 'windows',      from: 25000, mul: { crow: 0.4, spider: 0.4, squirrel: 0.35, stub: 1.0, balcony: 0.0, guard: 0.0, pot: 0.0, grabber: 0.7, scissors: 1.0, bat: 0.4, imp: 0.8, wisp: 0.5, apprentice: 0.5, gargoyle: 0.5, hedgehog: 0.8, magpie: 0.7, cloak: 1.4, feather: 0.8 } },
  { name: 'above the trees', from: 40000, mul: { crow: 0.75, spider: 0.3, squirrel: 0.3, stub: 0.7, storm: 1.0, balcony: 0.4, guard: 0.5, pot: 0.8, grabber: 0.5, scissors: 1.0, bat: 0.5, imp: 0.8, hedgehog: 0.3, apprentice: 0.5, wisp: 0.0, star: 1.2, cloak: 0.6, feather: 1.5 } },
];
// Inside the tower (places.js): its own roster, floor by floor, in the same
// bands as the outside's zones (a gate will lead from one to the other at a
// height). What is not named counts as 1, so the outside's creatures are
// switched off by name. Who lives in here: bats under the ledges, guards on
// the galleries, pike guards in the pillars' hatches, the spider's web under
// a ledge (it holds instead of biting), the witch's cat on the ledges (the
// squirrel's place), the ghost in the crow's place, and
// the flock's gate as a swarm of bats (from 160 m). Each floor leans on two
// or three of them and on its own things to stand on.
const OUTSIDERS = { crow: 0.0, spider: 0.0, squirrel: 0.0, balcony: 0.0, pot: 0.0, scissors: 0.0, storm: 0.0, magpie: 0.0, hedgehog: 0.0, gargoyle: 0.0, apprentice: 0.0, imp: 0.0 };
export const ZONES_INSIDE = [
  // The hall: the gentle part, as the forest floor is outside. No stubs, no
  // pikes, no ghost, more long ledges, the power-ups lean toward the feather.
  { name: 'the hall',        from: 0,     mul: { ...OUTSIDERS, stub: 0.0, long: 2.0, gallery: 0.5, guard: 0.6, grabber: 0.0, bat: 0.8, ghost: 0.0, cat: 0.0, star: 0.5, cloak: 0.3, spring: 0.6, feather: 1.3 } },
  // The guard rooms: galleries, guards on them, pikes from the hatches, stairs.
  { name: 'the guard rooms', from: 12000, mul: { ...OUTSIDERS, gallery: 0.8, guard: 1.2, grabber: 2.4, bat: 1.2, web: 1.0, ghost: 0.6, cat: 0.5, stairs: 1.5 } },
  // The library: dusty and haunted. Webs and ghosts, few guards; the cloak
  // helps here. Its spring is the great chained book (the bell's slot).
  { name: 'the library',     from: 25000, mul: { ...OUTSIDERS, gallery: 0.3, guard: 0.7, grabber: 1.2, bat: 1.5, web: 2.4, ghost: 1.9, cat: 1.0, bell: 1.6, cloak: 1.4 } },
  // The belfry: bells to bounce on, and the bats' home.
  { name: 'the belfry',      from: 40000, mul: { ...OUTSIDERS, gallery: 0.3, guard: 0.7, grabber: 1.2, bat: 1.9, web: 1.2, ghost: 1.0, cat: 0.6, bell: 3.0, stairs: 0.5, feather: 1.5 } },
  // Above the belfry the witch's own rooms (rooms.js has their looks; `room`
  // is the key they go by there and in a stage's theme). Nobody new lives
  // in them yet: each leans on two or three of the tower's creatures, as
  // the floors below do, and has its own thing on the chain and its own
  // spring (the bell's slot).
  // The greenhouse: webs between the plants and the cat among the pots; long ledges, few guards.
  { name: 'the greenhouse',  room: 'greenhouse', from: 55000, mul: { ...OUTSIDERS, gallery: 0.4, guard: 0.6, grabber: 0.8, bat: 0.9, web: 2.4, ghost: 0.5, cat: 1.4, bell: 2.2, stairs: 0.6, long: 1.3, feather: 1.3 } },
  // The kitchen: the cat's home, guards on the galleries (where the food is), the back stairs.
  { name: 'the kitchen',     room: 'kitchen', from: 70000, mul: { ...OUTSIDERS, gallery: 0.5, guard: 0.8, grabber: 1.0, bat: 0.8, web: 0.8, ghost: 0.4, cat: 1.3, bell: 1.6, stairs: 1.2 } },
  // The parlour, the light room: the cat by the stove, a ghost or two, the back stairs; a gentle room.
  { name: 'the parlour',     room: 'parlour', from: 85000, mul: { ...OUTSIDERS, gallery: 0.4, guard: 0.7, grabber: 0.9, bat: 0.7, web: 0.6, ghost: 1.0, cat: 1.4, bell: 2.0, stairs: 1.2, long: 1.3 } },
  // The potion room: bats in the fumes, webs in every corner, the cat; the cloak helps.
  { name: 'the potion room', room: 'potions', from: 100000, mul: { ...OUTSIDERS, gallery: 0.3, guard: 0.6, grabber: 1.0, bat: 1.8, web: 1.6, ghost: 1.2, cat: 1.2, bell: 2.0, cloak: 1.4 } },
  // The observatory, under the roof: ghosts by starlight, pikes from the hatches, moons to bounce on.
  { name: 'the observatory', room: 'observatory', from: 115000, mul: { ...OUTSIDERS, gallery: 0.5, guard: 0.8, grabber: 1.4, bat: 1.3, web: 0.8, ghost: 2.0, cat: 0.5, bell: 2.4, stairs: 0.8, feather: 1.5 } },
];
export function zoneAt(y, zones = ZONES) {
  let z = zones[0];
  for (const c of zones) if (y >= c.from) z = c;
  return z;
}
// The inside's rooms by their keys (stages.js: a theme may name its room).
const ROOM_ZONE = Object.fromEntries(ZONES_INSIDE.filter((z) => z.room).map((z) => [z.room, z]));
// The rooms behind the endless tower's doors (flow.js `visit`), by their keys: one of the tower's floors or
// one of the witch's rooms, at whatever height its door is. `zone`: who lives in it and what one stands on;
// `floor`: what the painter goes by (interior.js); `room`: the witch's room it is (rooms.js); `dark`: its
// lights are out.
export const VISITS = {
  hall: { name: 'the hall', zone: ZONES_INSIDE[0], floor: 'hall' },
  guards: { name: 'the guard rooms', zone: ZONES_INSIDE[1], floor: 'guards' },
  dark: { name: 'the dark rooms', zone: ZONES_INSIDE[1], floor: 'guards', dark: true },
  library: { name: 'the library', zone: ZONES_INSIDE[2], floor: 'library' },
  belfry: { name: 'the belfry', zone: ZONES_INSIDE[3], floor: 'belfry' },
  ...Object.fromEntries(ZONES_INSIDE.filter((z) => z.room).map((z) => [z.room, { name: z.name, zone: z, floor: z.room, room: z.room }])),
};

// Pacing waves: every PACE_CYCLE px the climb builds up to a peak and then
// gets a breather (no enemies, no crumbling branches, closer platforms,
// more suns) so the pressure never becomes a flat plateau.
const PACE_CYCLE = 9000;        // 90 m
const PACE_BREATHER = 1500;     // the last 15 m of each cycle
// (what `enemy` is on average over a whole cycle, its rest counted: the endless tower's budget goes by it, flow.js)
const PACE_MEAN = (PACE_CYCLE - PACE_BREATHER) / PACE_CYCLE * 0.975;
// A room's line against the outside's (flow.js `visit.crowd`: points [line, times], straight between them).
const roomLine = (n) => {
  const C = FLOW.visit && FLOW.visit.crowd;
  if (!C || !C.length) return n;
  let k = C[0][1];
  for (let i = 0; i < C.length; i++) { if (n >= C[i][0]) k = i + 1 < C.length ? lerp(C[i][1], C[i + 1][1], clamp(invLerp(C[i][0], C[i + 1][0], n), 0, 1)) : C[i][1]; }
  return n * k;
};
// What costs the endless tower's budget nothing: who takes no heart.
const FLOW_FREE = new Set(['magpie', 'gingerbread']);
export function pacingAt(y) {
  const phase = ((y % PACE_CYCLE) + PACE_CYCLE) % PACE_CYCLE;
  if (phase >= PACE_CYCLE - PACE_BREATHER) return { breather: true, enemy: 0, dry: 0, short: 0, long: 1.6, gap: 0.85, sun: 1.6, lantern: 1.5 };
  const t = phase / (PACE_CYCLE - PACE_BREATHER);          // 0 at the start of a cycle, 1 at the peak
  return { breather: false, enemy: 0.75 + 0.45 * t, dry: 0.8 + 0.4 * t, short: 0.8 + 0.4 * t, long: 1, gap: 1, sun: 1, lantern: 1 };
}

// The endless tower's stretch as an arc (flow.js `wave`): the same cycle and the same rest, and before it a
// quiet beginning, a rise to a peak at two thirds of the stretch and a falling off. `grow`: how much higher the
// peak is than where the budget's line ends (1 there and below; Level.waveGrow). `enemy` is in the pacing's
// units (the budget divides by PACE_MEAN): over a whole stretch it is PACE_MEAN x `level` on average, as the
// old rise's was, so that below the line's end a stretch has as many creatures as before, in another order.
// Rapunzel in the endless tower (flow.js `top`): from which height her balcony is due the i-th time (0 the first).
// (On the tower's journey its table says where: each level ends at one, journey.js topAt. 75, 255, 435, 885 m ...)
const topOld = (i) => { const F = FLOW.top; return F.first + i * F.gap + F.more * i * (i - 1) / 2; };
export const topDue = (i) => (JOURNEY.on ? topAt(i) : topOld(i));
// ... and the one after a balcony whose floor is at y: where it is due, and not in the very rest above that floor.
const topAfter = (i, y) => Math.max(topDue(i), y + (JOURNEY.on ? PACE_CYCLE * 0.66 : FLOW.top.gap * 0.6));
// The endless tower's legs (flow.js `legs`) as they lie when every room is as long as its row says, from the lawn up
// to her balcony number `tops` (from 1): what lies between the climb outside (as the level's `detours`, each with
// the leg it is in, and `game` where it is one of the witch's) and the floors her balconies stand over, `tops`.
// For whoever needs a height before the climb has made it: the title's picture, the HUD's line, a start at a height.
// (`ROOM_OVER`: a room's last floor is the first row from its length on, so far over it on average; `FLOOR_OVER`: and a
// rest's floor is the first row of the rest, so far above its beginning.)
const ROOM_OVER = 180, FLOOR_OVER = 100;
const NO_DOORS = [];
const NOT_YET = 1e12;      // (a height that does not come: what waits for its stretch of the climb outside, Level.planFrom)
export function legsAbout(tops = 12, games = SPELLS.on, doors = true) {
  const L = FLOW.legs, G = FLOW.visit ? FLOW.visit.doorGap : 270, out = { detours: [], tops: [] };
  let y = 0, o = 0, s = 0;
  for (let n = 0; out.tops.length < tops; n++) {
    const row = legRow(n);
    if (row.game && games) { out.detours.push({ y0: y, o0: o, y1: y + L.game, o1: o, game: true, n }); y += L.game; }
    for (let j = 1; j <= row.out; j++, s++) {
      const rest = s * PACE_CYCLE + PACE_CYCLE - PACE_BREATHER + FLOOR_OVER;
      y += rest - o; o = rest;
      if (j === row.out) out.tops.push(y);
      else if (doors && (row.doors || []).includes(j)) { const d = { y0: y + G, o0: o + G, y1: y + G + row.room + ROOM_OVER + G, o1: (s + 1) * PACE_CYCLE, n }; out.detours.push(d); y = d.y1; o = d.o1; }
    }
  }
  return out;
}
// About how high her balcony number i (0 the first) stands in a climb: by the legs, or as `top` has it due.
export const legsOn = () => !!(FLOW.on && FLOW.legs && FLOW.top && JOURNEY.on);
let about = null, aboutFor = null;
// (kept: the title draws by it in every frame)
function legsLaid() { const games = SPELLS.on; if (!about || aboutFor !== FLOW.legs || about.games !== games) { about = legsAbout(24, games); about.games = games; aboutFor = FLOW.legs; } return about; }
export const topAbout = (i) => (legsOn() ? (i < 24 ? legsLaid().tops[i] : legsAbout(i + 1).tops[i]) : topDue(i));
// What lies between the climb outside in a climb as it is laid about, for journey.js useDetours (null: no legs): the
// title's picture reads its heights through it.
export const detoursAbout = () => (legsOn() ? legsLaid().detours : null);
// Where a wood of the journey begins in a climb, about (px; -1: no such wood in it): dev.js `?wood=`.
export function woodAbout(key) {
  const was = useDetours(detoursAbout()), o = woodFrom(key), y = o < 0 ? -1 : heightAt(o);
  useDetours(was);
  return y;
}
// ... and where a level of the climb begins, about (px; -1: no such level): dev.js `?level=`.
export function levelAbout(lv) {
  const was = useDetours(detoursAbout()), o = levelFrom(lv), y = o < 0 ? -1 : heightAt(o);
  useDetours(was);
  return y;
}
const waveMean = (V) => { const end = PACE_CYCLE - PACE_BREATHER; return (V.intro * V.calm + (V.peakAt - V.intro) * (V.calm + 1) / 2 + (end - V.peakAt) * (1 + V.tail) / 2) / PACE_CYCLE; };
export function wavePacing(y, grow = 1, room = null) {
  const V = FLOW.wave, A = room ? room.arc : null, end = A ? A.climb : PACE_CYCLE - PACE_BREATHER;
  // (a room behind a door counts from its door, in arcs of its own: Level.enterVisit, flow.js `visit.arc`)
  const phase = A ? Math.max(0, y - room.from) - clamp(Math.floor((y - room.from) / A.cycle), 0, A.n - 1) * A.cycle : ((y % PACE_CYCLE) + PACE_CYCLE) % PACE_CYCLE;
  if (phase >= end) return { breather: true, enemy: 0, dry: 0, short: 0, long: 1.6, gap: 0.85, sun: 1.6, lantern: 1.5 };
  const intro = A ? A.intro : V.intro, peakAt = A ? A.peakAt : V.peakAt, calm = A ? A.calm : V.calm;
  // the budget against the peak's below the line's end: `calm` in the beginning, `grow` at the peak, `tail` at the rest's door
  const s = phase < intro ? calm : phase < peakAt ? lerp(calm, grow, (phase - intro) / (peakAt - intro)) : lerp(grow, V.tail, (phase - peakAt) / (end - peakAt));
  const hard = lerp(V.dry[0], V.dry[1], Math.min(1, (s - calm) / (1 - calm)));      // what crumbles and what is short goes with it (and no further than the peak below the line's end: higher up it is creatures that are more, not falls)
  const firstStretch = !JOURNEY.on && y < PACE_CYCLE;      // (the tower's first stretch; on its journey the table says how many each stretch has, journey.js `n`)
  const enemy = PACE_MEAN * V.level * (A ? 1 : firstStretch ? V.first : 1) * s / (A ? A.mean : waveMean(V));
  // (a climb's first rooms are gentler, journey.js `ease`: fewer live in them, and they are built like a rest)
  const E = A && A.ease && FLOW.legs ? FLOW.legs.ease : null, e = E ? A.ease : 0;
  if (E) return { breather: false, intro: phase < intro, late: phase >= peakAt, enemy: enemy * lerp(1, E.enemy, e), dry: hard * (1 - e), short: hard * (1 - e), long: lerp(1, E.long, e), gap: lerp(1, E.gap, e), sun: 1, lantern: 1 };
  return { breather: false, intro: phase < intro, late: phase >= peakAt, enemy, dry: hard, short: hard, long: 1, gap: 1, sun: 1, lantern: 1 };
}

// Power-ups (src/powerups.js): one item every POWER_EVERY px of climb, the
// first within POWER_FIRST. Which one is a weighted pick: the weight here x
// the zone's multiplier x pacing (the star and the cloak follow the enemies'
// pacing, so none in a breather and none on the first 30 m, where there is
// nothing to fend off; the magnet follows the suns' and likes a breather),
// never the same twice in a row. The zones lean toward what helps there: the
// feather on the forest floor (where the youngest play and falls end the
// run; the spring is the one that makes landing harder, so less of it), the
// cloak at the windows (guards, the witch), the feather above the trees
// (clouds are where falls happen; lightning does not care about the cloak).
const POWER_WEIGHT = { magnet: 1.0, spring: 1.0, feather: 0.8, star: 1.0, cloak: 0.9 };
const POWER_CALM = 3000;        // below this height no star and no cloak
// (On the tower's journey the power-ups come in one at a time, each from its stretch on: journey.js `from`.)

// The flock of starlings (enemies.js Flock): a set piece the generator
// builds. From FLOCK_FROM on, every FLOCK_EVERY of climb, never in a
// breather and never inside a braid cut's stretch, a row becomes a floor
// across the whole width (two long branches that meet in the middle, or
// three wide clouds above the trees), the next row FLOCK_GAP above it
// another, and the birds stream through the gap between them, FLOCK_BAND
// above the lower floor: high enough that a prince crouched on it is clear
// of them, low enough that the upper floor is clear too. Both floors are
// solid ground (nothing crumbles, drifts or strikes, no enemy on or between
// them), so a prince turned back by the birds comes down on the lower one
// wherever he is, and one who burst through lands on the upper one. Two
// lanterns that stay where they are stand on the lower floor: the boost the
// birds ask for is always there (a lantern precedes a barrier that needs a
// boost).
export const FLOCK_FROM = 16000, FLOCK_EVERY = [30000, 45000], FLOCK_GAP = 500, FLOCK_BAND = 345, FLOCK_LEAD = 1600;
// Who stands on a balcony or a gallery (and above the trees sits on one): a stretch they lead begins with one.
const SEATED = new Set(['guard', 'pot', 'imp']);
const floorLayout = (y, place) => (place.sky && cloudAmount(y) >= 0.5 ? 'cloudL+cloudC+cloudR' : 'branchL+branchR');

// The braid cut. From CUT_FROM on, every CUT_EVERY of climb the generator
// plans a cut stretch from the row it is at (`from`) to CUT_AHEAD above it
// (`yc`) plus CUT_MARGIN, and builds those rows without braid-only layouts
// and without dry branches. The witch comes once the prince reaches `from`
// and snips above his highest point, never above `yc`, so the cut always
// falls inside the stretch and the climb stays possible once the ribbons
// below it have fallen. She only sets out while he is still CUT_ROOM below
// `yc` (a plan another witch blocked for too long is dropped), so the cut
// lands above him even if he boosts; the margin covers the layer drift (a
// ribbon planned for a row just above the cut can still hang below it when
// she snips).
// Gates between the outside and the inside (platforms.js `gate`,
// World.enterGate): from GATE_FROM (above the forest floor and the hall,
// which stay as gentle as they are) all the way up, every GATE_EVERY
// of climb, a row is a gate's landing on one side and a healthy branch (a
// ledge; above the trees, where no trunk stands, a cloud that stays where
// it is) on the other, so going through is a choice. Nothing crumbles or
// lives in that row. Never inside a flock's or a braid cut's stretch. The
// plan rolls on a stream of its own; with `gates` off (the simulator's
// baseline) nothing of it is rolled and the tower is the one it was.
// (They ended at the trees' end, 400 m, when the inside had no floors
// above that: whoever was inside there stayed inside for the rest of the
// round. Simon, at 1500 m in the tower: no door out any more.)
export const GATE_FROM = 12000, GATE_EVERY = [10000, 16000];
// What stands opposite a gate's landing: a branch, or above the trees a cloud.
const gateLayout = (y, place, left) => { const o = place.sky && cloudAmount(y) >= 0.5 ? 'cloud' : 'branch'; return left ? `gateL+${o}R` : `${o}L+gateR`; };

// Golden doors to the treasury (vault.js; inside the tower only): the first
// VAULT_FIRST up, so that the youngest find one too (it is in the hall),
// then one every VAULT_EVERY of climb above where the last one lets him out.
// Its row is a gate's: the door's landing on one side, a healthy ledge on
// the other, nothing that crumbles and nobody in it; never in the dark and
// never at a swarm's floors. Going in is a choice, and a door one passed by
// is gone. The plan rolls on a stream of its own; with `vaults` off (the
// simulator's baseline) nothing of it is rolled.
export const VAULT_FIRST = [4000, 7000], VAULT_EVERY = [20000, 30000];

// Where the lights are out (inside the tower only): from DARK_FROM on,
// every DARK_EVERY of climb, a stretch DARK_LEN long is dark. The torches
// there are out, the windows walled up, the chandeliers unlit until he
// lands on them (world.js), and what he sees he sees by his own light and
// by whatever shines. So that the dark is tense but never unfair, its rows
// have nothing that crumbles and nothing small, fewer creatures, and more
// lanterns; no gate and no swarm is built in it. `darkAt(y)` is how dark it
// is at a height (0 to 1, fading in and out over DARK_FADE).
export const DARK_FROM = 15000, DARK_EVERY = [14000, 22000], DARK_LEN = [3200, 4200], DARK_FADE = 520;

// The magpie (enemies.js Magpie): a thief who costs no heart, so she is planned like an event and not rolled like
// a biter. Outside only. The first is due between MAGPIE_FIRST of climb (in stages: of a stage, MAGPIE_STAGE), then
// one every MAGPIE_EVERY divided by the zone's multiplier (what a zone does not name is 1: she is everywhere the sky
// is, a little less at the windows, where enough goes on); she takes the first arc of suns that is hung from there
// on, in a breather as well (she does no harm), never at a flock's floors or a stage's end. The plan rolls on a
// stream of its own, so the tower is the same with and without her.
export const MAGPIE_FIRST = [2500, 4500], MAGPIE_STAGE = [1500, 3500], MAGPIE_EVERY = [6000, 10000];

// The hedgehog (enemies.js Hedgehog): on the branches from the deep forest on, most at the windows, the last
// with the last trees. His chance is the squirrel's tier chance x HOG_SHARE x pacing x the zone's multiplier,
// rolled on a stream of its own so that the tower is the same with and without him.
const HOG_SHARE = 0.6;

// The living gargoyle (enemies.js Gargoyle): from the windows' band up, most above the trees, and more by night.
// He needs a place: the storey at or just under a row has to belong to a run of the wall's own gargoyles and have
// none of them (they sit at every second course of a run, he on one between), with both ends of its course free.
// Where a row has such a place he is there with GARG_SHARE x pacing x the zone's multiplier, and by night
// GARG_NIGHT more of that again; rolled on a stream of his own. So he is where the wall has gargoyles, and a wall
// without them has none that lives (towerwall.js: what the wall is like decides where he can be). About one every
// 100 m above the trees by day.
const GARG_SHARE = 0.3, GARG_NIGHT = 0.8;

// The witch's apprentice (enemies.js Apprentice): planned like an event, as the witch is, and before her. Outside
// only. The first is due between APPRENTICE_FIRST of climb, above where the first tower ends (in stages: between
// APPRENTICE_STAGE of a stage, from the second tower on, so that the first tower's one debut is another's), then one
// every APPRENTICE_EVERY divided by the zone's multiplier (she is of the forest floor: what a zone does not name is
// 1; fewer the higher it goes). She crosses between this row and the next, never in a breather, never while a
// flock's floors are being built. The plan rolls on a stream of its own.
export const APPRENTICE_FIRST = [6000, 9000], APPRENTICE_STAGE = [2000, 5000], APPRENTICE_EVERY = [8000, 13000];

// The will-o'-the-wisp (enemies.js Wisp). Outside it is of the deep forest's mist: the crow's tier chance x
// WISP_SHARE x pacing x the zone's multiplier (deep forest 1, the windows 0.5, none on the forest floor and none
// above the trees). Inside the tower it lives only where the lights are out (a dark stretch, a dark stage): there a
// row has one with WISP_DARK, whatever the floor, and it is a light there. It hangs between this row and the next.
// Rolled on a stream of its own.
const WISP_SHARE = 0.3, WISP_DARK = 0.22;

// The imp (enemies.js Imp): from the deep forest up, on the branches and, above the trees, on the balconies. His
// chance in a row is the squirrel's tier chance x IMP_SHARE x pacing x the zone's multiplier (deep forest 0.5,
// 1 above it, none on the forest floor and none inside), rolled on a stream of his own; and he needs a seat: a
// healthy branch that is long enough to land beside him, or a balcony, with nobody on it.
const IMP_SHARE = 0.4;

// The gingerbread man (enemies.js Gingerbread): the kitchen's own, and only there (the endless tower's kitchen, a
// stage whose room is the kitchen, ?room=kitchen). A row of the kitchen has one with GINGER_SHARE if it has a
// healthy ledge long enough to land beside him, with nobody on it, and the last one was GINGER_ROWS rows ago at
// the least; in a breather too, since he does no harm. Rolled on a stream of his own. (High up, where most ledges
// are short, that is one or two to 100 m; in a stage's kitchen, lower down, more.)
const GINGER_SHARE = 0.6, GINGER_ROWS = 3;

// The snapping plant (enemies.js Snapper): the greenhouse's own, and only there (the endless tower's greenhouse, a
// stage whose room is the greenhouse, ?room=greenhouse). A row of the greenhouse has one with SNAP_SHARE x pacing
// (none in a breather: it bites) if it has a healthy ledge long enough to land beside it, with nobody on it, and
// the last one was SNAP_ROWS rows ago at the least. Rolled on a stream of its own. (Its share is all of it: the
// greenhouse's ledges are mostly taken, by webs and the cat, and what is left is one plant to 100 m.)
const SNAP_SHARE = 1, SNAP_ROWS = 3;

export const CUT_FROM = 30000, CUT_EVERY = [12000, 18000], CUT_AHEAD = 1600, CUT_MARGIN = 240, CUT_ROOM = 1000;
// In stages (stages.js) a stage has at most one braid cut and one flock, where its zone has them at all: this is how likely.
const STAGE_CUT = 0.5, STAGE_FLOCK = 0.35;
const braidOnly = (layout) => layout.split('+').every((k) => k === 'ribbon' || k === 'bow');

// The safety net: a ribbon on the braid every NET of climb, in the middle where it can be
// reached from either side (inside a chandelier on the chain, its place there). The rows on
// the way are spaced so that one lands on the net's mark; between two marks nothing hangs on
// the braid but a bow spring now and then. A floor across the width counts as a net. Where
// the row at the mark cannot take one (a gate, a golden door, stairs, a stage's door) the
// next row does.
export const NET = 800;
const MIDDLE = ['ribbon', 'bow', 'chandelier', 'bell'];
// The gap to the next row so that the climb arrives on the net's mark, R above this row, in
// gaps of lo to hi (as random as that leaves it). Where it cannot, an ordinary gap: the next
// row past the mark is the net's.
function aimGap(R, lo, hi, r) {
  if (R >= 0.75 * lo && R <= hi) return R;
  const k = Math.ceil(R / hi);
  const a = Math.max(lo, R - (k - 1) * hi), b = Math.min(hi, R - (k - 1) * lo);
  if (R > hi && a <= b) return r.range(a, b);
  if (R > hi && R / k >= 0.75 * lo) return R / k;
  return r.range(lo, hi);
}

const SKY_TIER = ['cloudSmall', 'cloudWide', 'drift', 'storm', 'updraft'];
// On the endless tower's journey (journey.js) its table says who lives where and what comes in when, not the tiers:
// a creature's chance is the forest's of old at the least wherever a row has it at home (HOME_Y: the height those
// are taken from; the budget says how many stand), and what a row is built of is there from its stretch on (LATER).
const HOME_KEYS = ['crow', 'spider', 'squirrel', 'bat', 'grabber', 'guard', 'pot', 'balcony'], HOME_Y = 22000, LATER = ['short', 'dry', 'stub', 'bow'];
let HOME = null;
function tierAt(y) {
  // Linear interpolation between tier rows so difficulty ramps smoothly.
  let i = 0;
  while (i < TIERS.length - 1 && y >= TIERS[i + 1].y) i++;
  const a = TIERS[i], b = TIERS[Math.min(i + 1, TIERS.length - 1)];
  const t = a === b ? 0 : invLerp(a.y, b.y, y);
  const out = {};
  for (const k of Object.keys(a)) {
    if (Array.isArray(a[k])) out[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t)];
    else out[k] = lerp(a[k], b[k], t);
  }
  out.index = i + t;
  return out;
}

// The cuckoo (enemies.js Cuckoo): the parlour's own, and only there (the endless tower's parlour, a stage whose
// room is the parlour, ?room=parlour). A row of the parlour has one with CUCKOO_SHARE x pacing (none in a
// breather: it pecks) if it has a healthy ledge long enough to land past the bird's reach, with nobody on it and
// a plain stretch of pillar over it to hang the clock on (no torch, no hatch, no door), and the last one was
// CUCKOO_ROWS rows ago at the least. Rolled on a stream of its own.
const CUCKOO_SHARE = 1, CUCKOO_ROWS = 3;
// How far a clock hangs under and over the ledge it strikes over (px): what must be plain pillar.
const CUCKOO_HANGS = [0, 152];

// The broom (enemies.js Broom): the potion room's own, and only there (the endless tower's potion room, a stage
// whose room is the potion room, ?room=potions). A row of the potion room has one with BROOM_SHARE x pacing (none
// in a breather) if it has a healthy ledge long enough to land beside it, with nobody on it, and the last one
// was BROOM_ROWS rows ago at the least. Rolled on a stream of its own.
const BROOM_SHARE = 1, BROOM_ROWS = 3;

// The star sprite (enemies.js StarSprite): the observatory's own, and only there (the endless tower's observatory,
// a stage whose room is the observatory, ?room=observatory). It rides round the hoop of planets on the chain, so a
// row of the observatory that has one has a star sprite with STAR_SHARE x pacing (none in a breather: it stings),
// if the last one was STAR_ROWS rows ago at the least. Rolled on a stream of its own.
const STAR_SHARE = 0.3, STAR_ROWS = 3;

// Where a liana hangs from a branch: near its tip (px from the middle).
const tipOf = (b) => (b.kind === 'branchL' ? b.right - 16 : b.left + 16);

export class Level {
  constructor(world, rng) {
    this.world = world;
    this.rng = rng;              // the geometry stream: rows, lengths, enemies, suns, lanterns
    this.rngHearts = rng;        // hearts depend on the prince's state, so they get a stream of their own
    this.rngTower = rng;         // what the tower does (window guards): rolled apart so the geometry stays comparable
    this.rngPower = rng;         // the power-ups: their own stream, so the tower is the same with and without them
    this.rngCuckoo = rng;        // the parlour's cuckoos
    this.rngBroom = rng;         // the potion room's brooms
    this.rngStar = rng;          // the observatory's star sprites
    this.rngFauna = rng;         // bats and the flock's timing: apart again, so only the flock's two floors change the tower
    this.rngGates = rng;         // where the gates are
    this.rngDark = rng;          // where the lights are out
    this.darks = [];             // the dark stretches built so far: { from, to, said }
    this.gates = true;           // false: a tower without gates (the simulator's baseline)
    this.rngVault = rng;         // where the golden doors are, and which room is behind one
    this.rngMagpie = rng;        // when a magpie comes, and from which side
    this.rngHog = rng;           // the hedgehogs
    this.rngGarg = rng;          // the living gargoyles
    this.rngApprentice = rng;    // when the witch's apprentice comes, and from which side
    this.rngWisp = rng;          // the will-o'-the-wisps
    this.rngImp = rng;           // the imps
    this.rngGinger = rng;        // the gingerbread men
    this.rngSnap = rng;          // the snapping plants
    this.rngFlow = rng;          // the endless tower's casts and who of a row's candidates stands (flow.js)
    this.rngVisit = rng;         // which room is behind a door of the endless tower, where its door out is, whether it has a treasury (flow.js `visit`)
    this.rngSpell = rng;         // the witch's spells: the rows of a sub-stage of their own (spells.js)
    this.rngWillow = rng;        // the willow rods (willow.js)
    this.forceWillow = false;    // dev: the next one stands below the height they begin at too
    this.rngLiana = rng;         // the lianas (liana.js)
    this.forceLiana = false;     // dev: the next one hangs below the height they begin at too
    this.rngFigure = rng;        // the passages laid by hand: where in its stretch one begins, and which (figures.js)
    this.figs = [];              // ... those that stand, the lowest first (layFigure)
    this.forceFigure = null;     // dev: every figure is this one (a key of FIGURES), the first at once
    this.spell = null;           // the witch's spell whose sub-stage is being built and climbed: { kind, from, to, rows, i }, or null (planSpell)
    this.visit = null;           // the room he is in behind a door of the endless tower (enterVisit), or null
    this.legged = false;         // this round's tower is built in legs (flow.js `legs`; reset says)
    this.detours = null;         // ... and what has lain between the climb outside so far: rooms and the witch's games (journey.js outAt); null: no legs
    this.doorIn = null;          // ... the door of a leg that is due or stands: { s: the stretch whose floor it stands over, floorY, end: { floorY, door } once it stands }
    this.games = 0;              // ... how many of the witch's games have been played in this climb, and which was the last
    this.spellHard = 0;          // ... and how hard the one that was cast last is (spells.js `harder`)
    this.gameLast = null;
    this.legSeen = -1;           // ... the last stretch outside whose own door or balcony was put on the list of what is owed
    this.legOwed = [];           // ... and that list, the lowest first: { s: the stretch, what: 'door' | 'top' } (makeRow)
    this.forceVisit = null;      // dev: every door leads into this room (a key of VISITS)
    this.top = null;             // Rapunzel's balcony in the endless tower, the next one (flow.js `top`): { n: the how-manieth he reaches in this climb, i: which of the heights, due, floorY, end }; null: the tower has none
    this.vaults = true;          // false: a tower without treasuries (the simulator's baseline)
    this.nextChimneyY = Infinity; // dev: a fireplace, the way into the chimney (chimney.js), in the first row from this height on
    this.forcePlan = null;       // dev: every treasury begins with this section (vault.js SECTIONS)
    this.route = null;           // the tower in stages (stages.js; the world sets it before reset()); null: the endless game
    this.stage = null;           // the stage being built: { n, place, from, to, end } with `end` its floor and door once they stand
    this.endNext = null;         // the next row is the door over a stage's last floor: 'gateL' or 'gateR'
    this.place = placeOf('outside');   // where this tower is climbed (places.js); the world sets it before reset()
    this.zones = ZONES;
    this.forceRoom = null;       // dev: inside, every height is this room (a zone's `room`)
    this.forceLen = null;        // dev: every branch gets this length class
    this.forceLayout = null;     // dev: the next row that is picked gets this layout
  }

  // A fresh stream for an entity that keeps rolling after it was spawned (a
  // squirrel's moods), seeded from the geometry stream so it replays too.
  child(r = this.rng) { return new RNG(r.int(0, 0x7fffffff)); }

  // The room every height of the inside is just now, or null: the tower's
  // floors by height. A stage's theme may name its room (stages.js `room`),
  // so that a room can be climbed with another height's light in its windows.
  get room() { return this.place.inside && !this.place.vault ? this.forceRoom || (this.stage && this.stage.room) || (this.visit && this.visit.room) || null : null; }
  // What the inside is at every height just now, for the painter (interior.js): that room's key, or behind a
  // door of the endless tower the floor that room is ('hall', 'guards', 'library', 'belfry'); null: by height.
  get floorKey() { return this.room || (this.place.inside && !this.place.vault && this.visit ? this.visit.floor : null); }
  // The zone at height y in this place: who lives there, what one stands on.
  zone(y) {
    const room = this.room;
    if (room && ROOM_ZONE[room]) return ROOM_ZONE[room];
    if (this.visit && this.place.inside && !this.place.vault) return this.visit.zone;
    // (the endless tower's journey, journey.js: outside a wood says who lives in it, and above the woods the bands
    // of old do, at the height of old that the tower is at there)
    if (this.journey) { const w = woodAt(y); return w ? w.zone : zoneAt(sceneY(y), this.zones); }
    return zoneAt(y, this.zones);
  }
  // Is the height one of the journey's woods (and not the tower above them)?
  wooded(y) { return this.journey && !!woodAt(y); }
  // Is the height a wood of the journey here (journey.js)? Outside in the endless tower, where its world says so.
  get journey() { return !!this.world.journey && this.place.name === 'outside'; }
  // Who comes into the tower in which stretch, here (flow.js `debut`; on the journey the woods say).
  get debut() { return this.journey ? debutTable() : FLOW.debut[this.place.name]; }
  // An element's zone multiplier at height y in this place (1 when the zone does not name it).
  zoneMul(y, element) { const m = this.zone(y).mul[element]; return m == null ? 1 : m; }

  // --- the endless tower's flow (flow.js) --------------------------------------
  // Is this tower built by flow.js? The endless one is; the towers keep their rules.
  get flow() { return FLOW.on && !this.route && !this.place.vault; }
  // How much a kind of creature is at home at height y, by the tiers and the zones (0: not at all). What is
  // of the trees ends with them, a balcony's guard and pot begin where the balconies do.
  livesAt(kind, y) {
    const T = this.tierOf(y), z = (k) => this.zoneMul(y, k), trees = this.place.inside ? 1 : 1 - cloudAmount(y);
    // (on the endless tower's journey a wood may have balconies among its trees, journey.js: where it says so)
    const railed = this.place.inside ? T.balcony * z('gallery') : cloudAmount(y) >= 1 || this.wooded(y) ? T.balcony * z('balcony') : 0;
    switch (kind) {
      case 'crow': return T.crow * z('crow');
      case 'ghost': return T.crow * z('ghost');
      case 'wisp': return T.crow * WISP_SHARE * z('wisp');
      case 'spider': return T.spider * z('spider') * trees;
      case 'web': return T.spider * z('web');
      case 'squirrel': return T.squirrel * z('squirrel') * trees;
      case 'cat': return T.squirrel * z('cat');
      case 'hedgehog': return T.squirrel * HOG_SHARE * z('hedgehog') * trees;
      case 'imp': return T.squirrel * IMP_SHARE * z('imp');
      case 'bat': return T.bat * z('bat') * trees;
      case 'grabber': return T.grabber * z('grabber');
      case 'gargoyle': return GARG_SHARE * z('gargoyle');
      case 'guard': return railed > 0 ? T.guard * z('guard') : 0;
      case 'pot': return railed > 0 ? T.pot * z('pot') : 0;
    }
    return 0;
  }
  // The height that says who is at home in the stretch a height is in: seven tenths up its climb.
  stretchHome(y) {
    const v = this.arcOf();
    if (v) { const S = this.stretchAt(y); return S.from + 0.7 * S.climb; }
    const S = this.stretchAt(y);
    return (S.k < 0 ? S.from - S.k * PACE_CYCLE : S.from) + 0.7 * (PACE_CYCLE - PACE_BREATHER);
  }
  // The room whose arcs the flow counts by just now (a room behind a door, flow.js `visit.arc`; enterVisit made
  // them), or null: the tower's stretches, by the height.
  arcOf() { const v = this.visit; return v && v.arc && this.place.inside && !this.place.vault ? v : null; }
  // The stretch a height is in, as the endless tower's flow has it: `id` (what it is told apart by), `k` (how
  // many came before it by the height: who has come into the tower), where it begins and how long its climb is
  // before the rest. The tower's are of the height, 90 m each. A room behind a door has its own, one or two
  // from its door to its last floor (`room`; `prev`: the one before it in the same room).
  // (The tower's are counted by the climb outside, journey.js outAt: with the legs, flow.js, a room or a game of the
  // witch's lies between two of them and is none of them. Without detours that is the height itself.)
  stretchAt(y) {
    const v = this.arcOf();
    if (v) {
      const A = v.arc, a = clamp(Math.floor((y - v.from) / A.cycle), 0, A.n - 1);
      return { id: `v${v.n}:${a}`, prev: a > 0 ? `v${v.n}:${a - 1}` : null, k: Math.floor(v.from / PACE_CYCLE), from: v.from + a * A.cycle, climb: A.climb, room: true, hush: a === 0 ? A.hush : 0 };
    }
    const o = outAt(y), k = Math.floor(o / PACE_CYCLE);
    return { id: k, prev: k - 1, k, from: y - (o - k * PACE_CYCLE), climb: PACE_CYCLE - PACE_BREATHER, room: false, hush: 0 };
  }
  // --- the endless tower's legs (flow.js `legs`) ---
  // Is this round's tower built in legs? One begun outside in the endless tower, with her balconies on the way.
  get legs() { return this.legged && this.flow && FLOW.legs && FLOW.top ? FLOW.legs : null; }
  // The stretch outside that a height is in, as the legs have it: `s` its number from the lawn, `n` the leg, `j`
  // which of the leg's stretches it is (from 1), `row` the leg's row, `what` stands over its rest's floor ('top':
  // Rapunzel's balcony, 'door': a door into a room, null: the way goes on) and `restY`, the height its rest begins at.
  legAt(y) {
    const o = outAt(y), s = Math.max(0, Math.floor(o / PACE_CYCLE)), L = legOf(s);
    const what = L.j === L.row.out ? 'top' : this.gates && (L.row.doors || NO_DOORS).includes(L.j) ? 'door' : null;
    return { s, n: L.n, j: L.j, row: L.row, what, restY: y + (s * PACE_CYCLE + PACE_CYCLE - PACE_BREATHER - o) };
  }
  legWhat(s) { const L = legOf(s); return L.j === L.row.out ? 'top' : this.gates && (L.row.doors || NO_DOORS).includes(L.j) ? 'door' : null; }
  // How long the room is behind the door over the floor of the stretch `s` (px to its last floor's due height): what
  // the leg's row says, within `roll` of it. Said by the stretch and not rolled at the door, so that the HUD's line
  // can say how high her balcony stands before he has been through the leg's doors (legGuess).
  roomLen(s, row) { const R = FLOW.legs.roll || 0; return Math.round(row.room * (1 - R + 2 * R * (hash(this.legSalt + s * 7919) / 4294967296))); }
  // He goes in somewhere at the height y, a room or a game of the witch's: the climb outside waits from here, and
  // goes on from `o1` when he is out (`leaveDetour`, at the height he comes out at).
  enterDetour(y, o1 = null) { const o0 = outAt(y); this.detours.push({ y0: y, o0, y1: Infinity, o1: o1 == null ? o0 : Math.max(o0, o1) }); }
  leaveDetour(y) { const d = this.detours[this.detours.length - 1]; if (d && d.y1 === Infinity) d.y1 = Math.max(y, d.y0); }
  get inDetour() { const d = this.detours && this.detours[this.detours.length - 1]; return !!d && d.y1 === Infinity; }
  // A round begun at a height (dev.js startAt): the legs below it as they lie about, so that the climb outside is as
  // far as it would be there, her next balcony the right one and the witch's next game the next in turn. A height
  // that would be in a room or in a game is the height he comes out of it at.
  startLegs(y) {
    const A = legsAbout(40, SPELLS.on, !!this.gates), order = FLOW.legs.order;      // (a tower whose doors are shut has no rooms below)
    this.detours.length = 0; this.games = 0; this.gameLast = null;
    for (const d of A.detours) {
      if (d.y0 >= y) break;
      this.detours.push({ y0: d.y0, o0: d.o0, y1: Math.min(d.y1, y), o1: d.o1 });
      // (the games in turn as spellDue has them: the order's first round, then those that need no trees)
      if (d.game) { const sky = order.filter((k) => !(SPELLS[k] && SPELLS[k].forest)); this.gameLast = this.games < order.length || !sky.length ? order[this.games % order.length] : sky[(this.games - order.length) % sky.length]; this.games++; }
    }
    let i = 0;
    while (i < A.tops.length && A.tops[i] < y) i++;
    if (this.top) { this.top.i = i; this.top.n = i + 1; }
    this.doorIn = null;
    // (nothing is owed from below the start: nor her balcony over this stretch's rest, if it is counted among those below)
    const s = Math.max(0, Math.floor(outAt(y) / PACE_CYCLE)), below = i > 0 && Math.floor(outAt(A.tops[i - 1]) / PACE_CYCLE) === s;
    this.legSeen = below ? s : s - 1; this.legOwed.length = 0;
  }
  // Where in its stretch a height is, in sixths as the simulator counts a hit: the climb in five, the rest the sixth.
  sixthAt(y) { const S = this.stretchAt(y), ph = y - S.from; return ph >= S.climb ? 5 : clamp(Math.floor(ph / S.climb * 5), 0, 4); }
  // Where the budget's line begins here: the place's, and in a room behind a door the outside's (flow.js `visit.base`).
  get flowBase() { const B = FLOW.visit; return this.visit && B && B.base != null && this.place.inside ? B.base : FLOW.base[this.place.name] || 0; }
  // The cast of the stretch a height is in: { lead, cast } (the lead is the cast's first; one beside it in the
  // first stretches, two from FLOW.supportFrom on). Whoever comes into the tower in this stretch (FLOW.debut)
  // is its lead, and those who come with it are in its cast; the places left go to those known from the
  // stretches below who are at home here, and not to the same ones as in the stretch before while there are
  // others. Made once per stretch and place, on a stream of its own.
  castOf(y) {
    const S = this.stretchAt(y), k = Math.max(0, S.k), key = this.place.name + ':' + (S.room ? S.id : k);
    let c = this.casts.get(key);
    if (c) return c;
    const table = this.debut || [], r = this.rngFlow;
    const at = this.stretchHome(y), size = 1 + (k < (this.world.journey ? supportFrom() : FLOW.supportFrom) ? FLOW.support[0] : FLOW.support[1]);
    // (a room behind a door: all of the inside's who live in it, and nobody comes into the tower there)
    const known = (S.room ? table.flat() : table.slice(0, k).flat()).filter((kind) => this.livesAt(kind, at) > 0);
    const before = this.casts.get(this.place.name + ':' + (S.room ? S.prev : k - 1));
    const cast = S.room ? [] : (table[k] || []).slice(0, size);
    if (!cast.length && known.length) {
      const others = known.filter((kind) => !before || kind !== before.lead);
      cast.push(r.pick(others.length ? others : known));
    }
    while (cast.length < size) {
      const left = known.filter((kind) => !cast.includes(kind)), other = left.filter((kind) => !before || !before.cast.includes(kind));
      if (!left.length) break;
      cast.push(r.pick(other.length ? other : left));
    }
    c = { lead: cast[0] || null, cast };
    this.casts.set(key, c);
    return c;
  }
  // What a kind is in the stretch at height y: 2 its lead, 1 of its cast, 0 known and not in it, -1 not yet in
  // the tower. Null: not a kind the casts are about (a room's own, a wisp in the dark inside, a thing that happens).
  rankOf(y, kind) {
    const table = this.debut;
    const d = table ? table.findIndex((row) => row.includes(kind)) : -1;
    if (d < 0) return null;
    const S = this.stretchAt(y);
    if (!S.room && d > S.k) return -1;
    const c = this.castOf(y);
    return c.lead === kind ? 2 : c.cast.includes(kind) ? 1 : 0;
  }
  // A creature's chance in the row at height y: `base` (its tier chance and the pacing) times the zone's
  // multiplier, and in the endless tower the stretch's cast on top of that: the lead likelier and never rarer
  // than `leadAtLeast` (where it is at home at all), the others of the cast likelier too, nobody before its
  // stretch. More candidates do not make more creatures (the budget says how many stand), they make the cast
  // the ones who do.
  chanceOf(y, kind, base) {
    if (!this.flow) return base * this.zoneMul(y, kind);
    const rank = this.rankOf(y, kind);
    if (rank == null || rank === 0) return base * this.zoneMul(y, kind);
    if (rank < 0) return 0;
    // (a cast is at home in all of its stretch, where it is at home in most of it: the zones' borders are not the stretches')
    const p = base * Math.max(this.zoneMul(y, kind), this.zoneMul(this.stretchHome(y), kind));
    if (!(p > 0)) return 0;
    // (where the journey's line asks for more than the rows roll, flow.js `rolls`: the cast is rolled oftener, so
    // that the budget has somebody to let stand; and where there are fewer rows, `thin.rolls`)
    const R = FLOW.rolls, more = R && this.world.journey && !this.place.inside ? 1 + (R.more - 1) * clamp(invLerp(R.line[0], R.line[1], lineAt(y, FLOW.most)), 0, 1) : 1, T = this.thinAt(y);
    return (rank === 2 ? Math.max(p * FLOW.lead, FLOW.leadAtLeast) : Math.max(p * FLOW.with, FLOW.withAtLeast)) * more * (T ? T.rolls : 1);
  }
  // The budget. What the row at y rolled (the creatures from index `n0` of the world's on) are candidates, and
  // the budget says who stands: it has grown by the line's rate over the climb since the last row, with the
  // pacing's wave, and a creature costs 1. The cast stands whenever there is 1 (in a random order, the lead
  // more often first, the kind that stood last less often); anybody else only where the budget is full, which
  // it is when the cast has not shown for a while, and never the kind that stood last. Who is no kind of the
  // casts stands by its own rule and costs (a room's resident and a wisp in the dark inside are their place's
  // own; the apprentice is planned), and so does a storm cloud's lightning (`storms` of them). Who costs no
  // heart costs nothing.
  flowAdmit(y, n0, P, storms) {
    const F = FLOW, es = this.world.enemies, r = this.rngFlow;
    // (on the tower's journey the line is its table's, journey.js `n`, outside and in a room behind a door)
    // (a room behind a leg's door: as many as the stretch he comes out into has, `visit.out`, times flow.js `visit.crowd`:
    // a room is as hard as the climb it lies in, and not as the stretch under its door)
    const J = !!this.world.journey, vo = J && this.visit && this.visit.out != null && this.place.inside ? this.visit.out : null;
    const rate = vo != null ? roomLine(lineOut(vo, F.most)) : J ? lineAt(y, F.most) : Math.min(F.most, this.flowBase + F.per100 * y / 10000);
    // (a stretch's quiet beginning, flow.js `wave`: one in a row at the most, and the stretch's first is certain)
    // (and until one of them has stood, up to `meetBy` px into the stretch, nobody else does: its lead is met first)
    // (a room behind a door has its own stretches, from its door: nobody in its first `hush` px, then its first for certain)
    const S = this.stretchAt(y), stretch = S.id;
    // (a stretch with a passage laid by hand, figures.js: that takes the middle of its wave, where most stand, so the rows before and after it have more, `figures.crowd`)
    const crowd = F.figures && J && vo == null && !this.place.inside && this.figureHere(y) ? F.figures.crowd : 1;
    if (F.wave && stretch !== this.flowStretch) { this.flowStretch = stretch; this.flowMet = false; this.flowFirst = S.room || S.k > 0; }
    if (this.flowFirst && y >= S.from + S.hush) { this.flowFirst = false; this.bank = Math.max(this.bank, 1); }
    // (in a room nobody waits for the lead past its beginning: its arcs are too short for 30 m of that)
    const quiet = !!F.wave && (!!P.intro || (!this.flowMet && !P.breather && !S.room && y - S.from < F.wave.meetBy));
    const hold = quiet ? F.hold[0] : lerp(F.hold[0], F.hold[1], J ? clamp(invLerp(F.holdLine[0], F.holdLine[1], rate), 0, 1) : clamp(y / F.holdTop, 0, 1));
    this.bank = Math.min(hold, this.bank + rate * crowd * Math.max(0, y - this.flowY) / 10000 * P.enemy / PACE_MEAN);
    this.flowY = y;
    const full = this.bank >= hold - 0.02;
    this.bank -= storms;
    // (no heap, flow.js `heap`: who stood in the last ten metres is counted, and at `heap` nobody more does)
    const near = this.flowNear;
    while (near.length && near[0] <= y - 1000) near.shift();
    for (let i = 0; i < storms; i++) near.push(y);
    const cands = [];
    for (let i = n0; i < es.length; i++) {
      const e = es[i];
      if (FLOW_FREE.has(e.kind)) continue;
      const rank = this.rankOf(y, e.kind);
      // (a place's own, by its own rule: a room's resident, a wisp where the lights are out; and the apprentice, who is planned)
      if (rank == null) { this.bank -= 1; near.push(y); continue; }
      const w = (rank === 2 ? 3 : rank === 0 ? 0.6 : 2) * (e.kind === this.flowLast ? 0.4 : 1);
      cands.push({ e, cast: rank !== 0, lead: rank === 2, at: -Math.log(1 - r.next()) / w });
    }
    this.bank = Math.max(this.bank, -1);
    cands.sort((a, b) => a.at - b.at);
    const gone = new Set();
    for (const c of cands) {
      // (in a stretch's quiet beginning only its lead stands: he is met alone)
      if (this.bank >= 1 && (!F.heap || near.length < F.heap) && (quiet ? c.lead : c.cast || (full && c.e.kind !== this.flowLast))) { this.bank -= 1; this.flowLast = c.e.kind; near.push(y); if (c.lead) this.flowMet = true; }
      else gone.add(c.e);
    }
    if (gone.size) for (let i = es.length - 1; i >= n0; i--) if (gone.has(es[i])) es.splice(i, 1);
  }

  // A thing that is planned from its stretch on (journey.js `from`): the height it is first due at, `off` px above
  // that stretch's foot. In legs the stretch is one of the climb outside, and at which height it begins is not
  // known before he is there (rooms and the witch's games lie between): `fromDue` keeps what waits, and makeRow
  // sets each as its stretch comes (stepFrom).
  planFrom(what, key, off) {
    if (!this.fromDue) return JOURNEY.from[what] + off;
    this.fromDue.push([what, key, off]);
    return NOT_YET;
  }
  stepFrom(y) {
    const D = this.fromDue;
    for (let i = D.length - 1; i >= 0; i--) if (since(D[i][0], y)) { this[D[i][1]] = y + D[i][2]; D.splice(i, 1); }
  }

  reset() {
    this.zones = this.place.inside ? ZONES_INSIDE : ZONES;
    this.legged = !!(FLOW.on && FLOW.legs && FLOW.top && this.world.journey && !this.route && this.place.name === 'outside');      // (flow.js `legs`: a round begun outside on the endless tower's journey, whose table says the legs)
    this.detours = this.legged ? [] : null; useDetours(this.detours);      // (and nothing has lain between the climb outside yet: journey.js outAt reads this list)
    this.nextY = 300;
    this.lastSafeY = 0;        // the ground
    this.netY = NET;           // the next net's mark (NET): the ground is the first
    this.pendingGapCap = null; // cap the next gap after an all-dry row
    this.rowIndex = 0;
    this.lastCuckooRow = -9;     // row index of the last cuckoo clock
    this.lastBroomRow = -9;      // row index of the last broom
    this.lastStarRow = -9;       // row index of the last star sprite
    this.lastLayout = null;
    this.rowsSinceHeart = 0;
    this.prevRowY = 0;           // the ground
    this.prevRowApex = JUMP_VY * JUMP_VY / (2 * GRAVITY);
    this.prevRowCap = LAYER_GAP_CAP;      // how far over it a ribbon alone may be (makeRow)
    this.modelCam = CAMERA_START_Y; // highest view bottom the climb so far implies (never descends)
    this.nextLayout = null;      // layout already chosen for the next row
    this.lastStubRow = -9;       // row index of the last stub branch
    this.updraftLane = null;     // lane with an updraft below the next row (no storm there)
    this.lastBalconyRow = -9;    // row index of the last balcony row
    const F = this.world.journey ? JOURNEY.from : null;      // (on the tower's journey a thing is planned from its stretch on, journey.js `from`)
    this.fromDue = this.legged ? [] : null;      // (in legs: what waits for its stretch of the climb outside, planFrom)
    this.nextCutY = F ? this.planFrom('cut', 'nextCutY', 0) : CUT_FROM;    // the next braid cut is planned at the first row from here
    this.cutPlan = null;         // { from, yc, until, fired }: the stretch kept free of braid-only rows
    this.flockPlan = null;       // { from, to, y, fired }: the two floors and the height the birds fly at
    this.flockNext = false;      // the next row is a flock's upper floor
    this.nextFlockY = F ? this.planFrom('flock', 'nextFlockY', this.rngFauna.range(0, 4000)) : FLOCK_FROM + this.rngFauna.range(0, 8000);   // the first between 160 and 240 m
    this.darks = [];
    this.nextDarkY = this.place.inside ? DARK_FROM + this.rngDark.range(0, 6000) : Infinity;   // the first dark stretch between 150 and 210 m
    this.nextGateY = this.gates ? (F ? F.gate + this.rngGates.range(500, 4000) : GATE_FROM + this.rngGates.range(0, 5000)) : Infinity;   // the first gate between 120 and 170 m
    if (this.legged) this.nextGateY = Infinity;      // (in legs no door stands by chance: flow.js `legs`, makeRow `inRow`)
    this.nextVaultY = this.vaults && this.place.inside ? this.rngVault.range(VAULT_FIRST[0], VAULT_FIRST[1]) : Infinity;   // the first golden door between 40 and 70 m
    this.nextMagpieY = this.place.magpies ? (F ? this.planFrom('magpie', 'nextMagpieY', this.rngMagpie.range(500, 2500)) : this.rngMagpie.range(MAGPIE_FIRST[0], MAGPIE_FIRST[1])) : Infinity;   // the first magpie between 25 and 45 m
    this.nextApprenticeY = this.place.witch ? (F ? this.planFrom('apprentice', 'nextApprenticeY', this.rngApprentice.range(1500, 4500)) : this.rngApprentice.range(APPRENTICE_FIRST[0], APPRENTICE_FIRST[1])) : Infinity;   // the first apprentice between 60 and 90 m
    this.lastGingerRow = -9;     // row index of the last gingerbread man
    this.lastSnapRow = -9;       // row index of the last snapping plant
    this.lastPower = null;       // the kind of the last power-up (never twice in a row)
    this.casts = new Map();      // the endless tower's stretches so far and their casts (castOf)
    this.tipNext = 0;            // a first climb's lesson is laid in no row under this (layTip)
    this.bank = 0;               // its budget: what is saved up for creatures (flowAdmit; one costs 1)
    this.flowStretch = -1;       // the stretch the budget was last counted in (a new one: its lead's first is certain)
    this.flowMet = false;        // whether that stretch's lead has stood yet (until then nobody else does)
    this.flowFirst = false;      // whether that stretch's first is still to come for certain
    this.flowNear = [];          // the heights of who stood in the last ten metres (no heap: flow.js `heap`)
    this.nextWillowY = 0;        // from here on the first branch that will do is a willow rod (bendWillow)
    this.nextLianaY = 0;         // from here on the next liana hangs from the first branch that will do (hangLiana)
    this.figs = [];              // the passages laid by hand (figures.js) so far, the stretch that had the last one, where in this one it begins, and the bag
    this.figStretch = null; this.figFrom = { id: null, at: 0 }; this.figBag = []; this.figLast = null;
    this.restFloor = -1;         // the stretch whose rest has its floor (flow.js `wave`), and that floor's height
    this.restFloorY = -Infinity;
    this.gifts = [];             // the rests' floors that have not come into the picture: { x, y } (world.js giveRest says what lies on them)
    this.doorIn = null; this.games = 0; this.gameLast = null; this.legSeen = -1; this.legOwed = [];
    this.legSalt = this.legged ? (this.rngVisit.next() * 0xffffffff) >>> 0 : 0;      // (how long this climb's rooms are: roomLen)
    this.visit = null;           // (flow.js `visit`: no room yet, the bag of rooms full, none was the last)
    this.visitBag = [];
    this.visitLast = null;
    this.visitN = 0;
    this.top = FLOW.top && FLOW.on && !this.route ? { n: 1, i: 0, due: topDue(0), floorY: 0, end: null } : null;      // (flow.js `top`: Rapunzel's balcony, the first one)
    this.spell = null;           // (spells.js: the witch has cast none)
    this.flowY = 0;              // the height the budget was last counted up to
    this.flowLast = null;        // the kind that stood last (not the same again if another is there)
    this.nextPowerY = F ? this.planFrom('spring', 'nextPowerY', this.rngPower.range(1000, 3000)) : this.rngPower.range(POWER_FIRST[0], POWER_FIRST[1]);   // the next power-up waits above the first row from here
    this.stage = this.route ? { ...stageAt(this.route, 0), base: 0, y0: 0 } : null;
    this.endNext = null;
    if (this.stage) this.beginStage();
  }

  // --- stages (stages.js) ----------------------------------------------------
  // How hard the tower is at height y. In the endless game that is the
  // height; in stages it is how far he has come in all (a stage is built at
  // its theme's height, `y0`, and `base` is what he had climbed before it).
  // (On the endless tower's journey the height says how hard a row is, and the height of old that the tower is at
  // there says what the sky is like: its clouds, their drift, its storm clouds and updraughts come in as they did.)
  tierOf(y) {
    // (on the endless tower's journey its table says how hard a row is, journey.js `hard`: outside, and in a room
    // behind a door at that height)
    const st = this.stage, J = !st && !!this.world.journey, T = tierAt(st ? st.base + (y - st.y0) : J ? hardAt(y) : y);
    if (J) {
      if (!HOME) HOME = tierAt(HOME_Y);
      for (const k of HOME_KEYS) T[k] = Math.max(T[k], HOME[k]);
      for (const k of LATER) if (!since(k, y)) T[k] = 0;
      if (this.journey) { const S = tierAt(sceneY(y)); for (const k of SKY_TIER) T[k] = S[k]; }
    }
    return T;
  }
  // A stage begins (or begins again): what the endless game plans along the
  // height is planned from the stage's start instead, wherever in the tower
  // that is. A braid cut and a flock where the zone has them, one of each at
  // the most; the dark for the whole stage or not at all (`dark`; the lights
  // are back on before the door); a power-up soon.
  beginStage() {
    const st = this.stage, R = this.route;
    // (not in every stage: in the endless tower a cut comes every 120 to 180 m and a flock every 300 to 450)
    this.cutPlan = null; this.nextCutY = this.rngTower.chance(STAGE_CUT) ? Math.max(CUT_FROM, st.from + 2000) : Infinity;
    this.flockPlan = null; this.flockNext = false; this.nextFlockY = this.rngFauna.chance(STAGE_FLOCK) ? Math.max(FLOCK_FROM, st.from + 2500 + this.rngFauna.range(0, 2500)) : Infinity;
    const said = this.darks.some((d) => d.said && d.stage === st.n);
    this.darks = st.dark ? [{ from: st.from + 300, to: st.to - R.calmBefore, said, stage: st.n }] : [];
    this.nextDarkY = Infinity;
    this.nextMagpieY = this.place.magpies ? st.from + this.rngMagpie.range(MAGPIE_STAGE[0], MAGPIE_STAGE[1]) : Infinity;
    this.nextApprenticeY = this.place.witch && st.tower >= 1 ? st.from + this.rngApprentice.range(APPRENTICE_STAGE[0], APPRENTICE_STAGE[1]) : Infinity;
    this.nextPowerY = st.from + this.rngPower.range(600, 2500);
    this.planStage();
    if (st.teach) this.layLessons();
  }
  // The first tower's lessons (lessons.js): its lower part is laid by hand, from the lawn up, and the generator's
  // rows go on over their last floor (a net of its own, as every floor is).
  layLessons() {
    const L = this.stage.lessons = layLessons(this);
    this.nextY = L.top + LESSONS.rise; this.lastSafeY = L.top; this.netY = L.top + NET;
    this.prevRowY = L.top; this.prevRowApex = BOUNCE_REACH;
    this.lastLayout = null; this.nextLayout = null;
  }
  // What a stage has besides its rows: no gate but the door at its end, and
  // (`vault`) a golden door, once, where the treasury behind it still lets
  // him out below the stage's last stretch. Its end is not built yet (or no
  // longer: the rows above were cleared).
  planStage() {
    const st = this.stage, R = this.route;
    st.end = null; this.endNext = null;
    this.nextGateY = Infinity;
    this.nextDarkY = Infinity;                                           // (the dark is the stage's or nobody's: beginStage)
    const room = st.to - R.calmBefore - 600 - VAULT.rise - st.from;      // how far up the stage a golden door may stand
    this.nextVaultY = this.vaults && st.vault && !st.vaulted && room > 800 ? st.from + this.rngVault.range(600, room) : Infinity;
  }
  // He came through the door into stage `st` (stages.js stageAt, with `base`:
  // what he has climbed so far): he stands at its start, y, and its rows go up from there.
  enterStage(st, y, gap) {
    this.stage = { ...st, y0: y };
    this.restartFrom(y, gap);
    this.modelCam = this.world.cam.y;
    this.beginStage();
  }
  // He goes on from the door at height y he had come through (or from the
  // lawn): the stage's rows are built again from there, others than before.
  retryStage(y, gap) {
    this.restartFrom(y, gap);
    this.modelCam = this.world.cam.y;      // the camera is back at the door
    this.beginStage();
  }
  // He left the stage's rows for the treasury (the world cleared them): what stood of its end is gone with them.
  clearStageEnd() { if (this.stage) { this.stage.end = null; this.endNext = null; } }

  // The prince went through a gate at height y: the place is another now,
  // and the rows from here on are its rows. (The world cleared what stood
  // above; the next gate is already planned.)
  restartFrom(y, gap) {
    this.zones = this.place.inside ? ZONES_INSIDE : ZONES;
    this.nextY = y + gap; this.lastSafeY = y; this.pendingGapCap = null;
    this.netY = y + NET;
    this.flowY = y; this.bank = Math.min(this.bank, 0.5);      // (the endless tower's budget: counted on from here, and nobody right behind a door)
    this.gifts = this.gifts.filter((g) => g.y <= y);            // (the rows above are others now: a rest's floor that stood there is gone)
    this.flowNear = this.flowNear.filter((v) => v <= y);
    this.figs = this.figs.filter((f) => f.from <= y);           // (and a passage laid by hand that stood there)
    if (this.restFloorY > y) this.restFloor = -1;
    this.lastLayout = null; this.nextLayout = null;
    this.lastStubRow = -9; this.lastBalconyRow = this.rowIndex; this.updraftLane = null;
    this.prevRowY = y; this.prevRowApex = JUMP_VY * JUMP_VY / (2 * GRAVITY); this.prevRowCap = LAYER_GAP_CAP;
    this.cutPlan = null; this.nextCutY = Math.max(this.nextCutY, y + 4000);
    this.flockPlan = null; this.flockNext = false; this.nextFlockY = Math.max(this.nextFlockY, y + 4000);
    this.nextPowerY = Math.max(this.nextPowerY, y + 600);
    const J = this.world.journey ? JOURNEY.from : null;      // (on the tower's journey not under the height they come in at)
    this.nextMagpieY = this.place.magpies ? Math.max(this.nextMagpieY === Infinity ? (J ? J.magpie : 0) : this.nextMagpieY, y + this.rngMagpie.range(1500, 3500)) : Infinity;      // (he came out at a gate: she has her turn again)
    this.nextApprenticeY = this.place.witch ? Math.max(this.nextApprenticeY === Infinity ? (J ? J.apprentice + 1500 : 0) : this.nextApprenticeY, y + this.rngApprentice.range(2500, 5000)) : Infinity;      // (he came out at a gate: she has her turn again)
    if (this.fromDue) for (const d of this.fromDue) this[d[1]] = NOT_YET;      // (in legs: what waits for its stretch goes on waiting, stepFrom)
    if (this.visit) return;      // (a room behind a door has its own dark and its own treasury, or none: enterVisit)
    if (this.place.inside && this.nextDarkY === Infinity) this.nextDarkY = y + this.rngDark.range(3000, 9000);   // he came in at a gate: the dark has its turn too
    // and the treasury: a door some way up for one who came in at a gate, none right behind one
    if (this.vaults && this.place.inside) this.nextVaultY = this.nextVaultY === Infinity ? y + this.rngVault.range(2000, 8000) : Math.max(this.nextVaultY, y + 2000);
  }

  // He came out of the treasury at height y, having gone in at `entryY`:
  // the tower's rows go on from here. A dark stretch that had been planned
  // for the rows he never climbed is planned again further up (nobody
  // steps out of the gold into the dark), and no gate stands right at the door.
  leaveVault(y, gap, entryY) {
    this.restartFrom(y, gap);
    if (this.visit) { this.nextVaultY = Infinity; return; }      // (a room behind a door: one treasury, and its end is built again above)
    if (this.darks.some((d) => d.from > entryY)) {
      this.darks = this.darks.filter((d) => d.from <= entryY);
      this.nextDarkY = y + this.rngDark.range(3000, 9000);
    }
    this.nextDarkY = Math.max(this.nextDarkY, y + 1500);
    this.nextGateY = Math.max(this.nextGateY, y + 2500);
  }

  // --- rooms behind the endless tower's doors (flow.js `visit`) -----------------
  // He came in by a door at height y: the room behind it. Which one, the bag says (pickVisit). Its door out
  // will stand over the first rest's floor that lies `min` or more above this door (`due`: that rest's first
  // height; makeRow builds the floor and the door, `end`). No door leads out before that, the dark is the
  // room's or nobody's, and a golden door stands in some rooms, where the treasury lets him out below the end.
  // The casts of the inside so far were another room's.
  enterVisit(y, gap) {
    const F = FLOW.visit, r = this.rngVisit, key = this.pickVisit(y), T = VISITS[key], V = FLOW.wave;
    let due, arc = null;
    if (F.arc && V) {
      // a room is a stretch of its own: so long, one arc or two with a rest between, and the wave's shape in each
      // (`mean`: the wave's mean over the room, so that the room has as many as the line says in all)
      // (in legs, flow.js: as long as the leg's row says, within its roll; a door of no leg's, a helper's, as it was)
      // (the door's own stretch, `doorIn.s`: it may stand a little above it, makeRow `overdue`)
      const ds = this.legs ? (this.doorIn ? this.doorIn.s : this.legAt(y).s) : -1, LR = ds >= 0 ? legOf(ds).row : null;
      const A = F.arc, len = LR && LR.room ? this.roomLen(ds, LR) : Math.round(r.range(A.len[0], A.len[1])), n = len >= A.two ? 2 : 1;
      const cycle = (len + PACE_BREATHER) / n, climb = cycle - PACE_BREATHER, intro = Math.min(A.intro, climb / 4), peakAt = climb * V.peakAt / (PACE_CYCLE - PACE_BREATHER);
      arc = { n, cycle, climb, intro, peakAt, calm: A.calm, hush: A.hush, ease: LR && LR.room ? LR.ease || 0 : 0, mean: n * (intro * A.calm + (peakAt - intro) * (A.calm + 1) / 2 + (climb - peakAt) * (1 + V.tail) / 2) / len };
      due = y + len;
    } else {
      due = Math.floor(y / PACE_CYCLE) * PACE_CYCLE + PACE_CYCLE - PACE_BREATHER;
      while (due < y + F.min) due += PACE_CYCLE;
    }
    // (in legs the climb outside waits while he is in here, and goes on with the next stretch: another wood)
    let out = null;
    if (this.legs) { out = ((this.doorIn ? this.doorIn.s : Math.floor(outAt(y) / PACE_CYCLE)) + 1) * PACE_CYCLE; this.enterDetour(y, out); this.doorIn = null; }
    this.visit = { key, name: T.name, zone: T.zone, floor: T.floor, room: T.room || null, dark: !!T.dark, n: ++this.visitN, from: y, due, floorY: 0, end: null, arc, out };
    for (const k of [...this.casts.keys()]) if (k.startsWith(this.place.name + ':')) this.casts.delete(k);
    this.restartFrom(y, gap);
    this.endNext = null;
    this.nextGateY = Infinity;
    this.darks = T.dark ? [{ from: y + 300, to: Math.min(due - F.lit, y + 300 + F.darkMost), said: false }] : [];
    this.nextDarkY = Infinity;
    const room = due - 600 - VAULT.rise - (y + 1500);      // how far up the room a golden door may stand
    this.nextVaultY = this.vaults && !T.dark && room > 0 && r.chance(F.vault) ? y + 1500 + r.range(0, room) : Infinity;
    return this.visit;
  }
  // He went out by the room's door at height y: the outside again, its rows from here on, and the next door as
  // far above this one as the doors are apart.
  leaveVisit(y, gap) {
    const v = this.visit;
    this.visit = null; this.endNext = null;
    this.darks = [];
    if (this.legs) this.leaveDetour(y);      // (the climb outside goes on from here: the next stretch's beginning)
    this.restartFrom(y, gap);
    // (the tower's stretches again, wherever in one this height is: nobody for certain right behind the door, and
    // if it is a rest he comes out into, no second floor with a gift: he had his at the room's end)
    if (v && v.arc) {
      const k = this.stretchAt(y).k;
      this.flowStretch = k; this.flowMet = false; this.flowFirst = false;
      if (this.pacingAt(y).breather) { this.restFloor = k; this.restFloorY = y; }
    }
    this.nextGateY = this.gates && !this.legs ? y + this.rngGates.range(GATE_EVERY[0], GATE_EVERY[1]) : Infinity;      // (in legs the next door is the leg's: makeRow `inRow`)
    return v;
  }
  // Which room is behind the door at height y: the next of the bag that may be here (low down only the gentle
  // ones, the dark rooms only high up); the bag is all of them, shuffled, and filled again when it is empty, so
  // that none comes again before all have been, and never the same twice running.
  pickVisit(y) {
    const F = FLOW.visit, r = this.rngVisit;
    if (this.forceVisit && VISITS[this.forceVisit]) return this.forceVisit;
    // (on the tower's journey its table says from where, journey.js `from`: by the climb outside, so in legs by
    // the stretch the door stands over and not by its height)
    const J = this.world.journey;
    const may = (k) => !!VISITS[k] && ((J ? since('rooms', y) : y >= F.gentleTo) || F.gentle.includes(k)) && (!VISITS[k].dark || (J ? since('darkRooms', y) : y >= F.darkFrom));
    if (!this.visitBag.length) {
      const bag = F.themes.filter((k) => VISITS[k]);
      for (let i = bag.length - 1; i > 0; i--) { const j = r.int(0, i), t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
      this.visitBag = bag;
    }
    let i = this.visitBag.findIndex((k) => may(k) && k !== this.visitLast);
    let key;
    if (i >= 0) key = this.visitBag.splice(i, 1)[0];
    else {      // (none of the bag's may be here: one that may, and not the last one if there is another)
      const all = F.themes.filter(may), others = all.filter((k) => k !== this.visitLast);
      key = r.pick(others.length ? others : all.length ? all : F.themes);
    }
    this.visitLast = key;
    return key;
  }
  // He left the room's rows for the treasury (the world cleared them): what stood of its end is gone with them.
  clearVisitEnd() { if (this.visit) { this.visit.end = null; this.endNext = null; } }

  // --- Rapunzel in the endless tower (flow.js `top`) -----------------------------
  // Her balcony is due at a height, `due`, and stands over the first rest's floor outside from there on (makeRow:
  // `topRow` the floor, then her balcony as a stage's last door, `end`), with no row above it: the tower ends there.
  // The top that is being built or waited for, outside and in the endless tower's flow; else null.
  topPlan() { const tp = this.top; return tp && FLOW.top && this.flow && !this.stage && !this.place.inside ? tp : null; }
  // A round begun at a height (dev.js startAt): the tops that were due below it are not met on top of the start.
  skipTops(y) { const tp = this.top; if (this.legs) return this.startLegs(y); if (tp) while (tp.due < y) tp.due = topDue(++tp.i); }
  // He has been on her balcony and is on the floor under it again (world.js passTop): the witch has made the tower
  // higher, and its rows go on from that floor (it was a rest's: no second one, and no door right above it). The
  // next top is further above this one than this one was above the last.
  // (The witch's spell, spells.js: where one is due, the rows from that floor are its sub-stage's, up to a balcony
  // of Rapunzel's of its own, `extra`, which stands where the sub-stage ends and is no one of the row of hers: the
  // one after it is due where it would have been.)
  passTop(gap) {
    const tp = this.top, F = FLOW.top, y = tp.floorY, kind = this.spellDue(), i = tp.extra ? tp.i : tp.i + 1, legs = this.legs;
    this.endNext = null;
    // (in legs, flow.js: one of the witch's games lies between the climb outside as a room does; it is over on its
    // own balcony's floor, and the climb outside goes on from the rest's floor it began on)
    if (legs && tp.extra) this.leaveDetour(y);
    this.restartFrom(y, gap);
    // (harder the higher it is cast, spells.js `harder`: in legs each game a step harder than the one before it in
    // the climb, the first as it is first met; by the table, and at a visit's wish, every game as first met)
    if (kind) { const H = SPELLS.harder; this.spellHard = spellHarden(kind, SPELLS.hard != null ? SPELLS.hard : legs && H && !SPELLS.force ? H.step * this.games : 0); }
    if (legs && kind) { this.enterDetour(y); this.games++; this.gameLast = kind; }
    this.spell = kind ? this.planSpell(kind, y) : null;
    this.top = kind ? { n: tp.n + 1, i, extra: kind, due: this.spell.to, floorY: 0, end: null }
      : { n: tp.n + 1, i, due: legs ? Infinity : topAfter(i, y), floorY: 0, end: null };      // (in legs her balcony is the leg's last floor's: makeRow `topRow`)
    if (this.gates) this.nextGateY = Math.max(this.nextGateY, y + 2000);
    return this.top;
  }
  // How high her balcony stands (px), for whoever says it; where it does not stand yet, about: over the first
  // rest's floor from the height it is due at (by the tower's stretches; a room on the way may put it off).
  // `after`: the one after the top that stands.
  topGuess(after = false) {
    const tp = this.top, F = FLOW.top;
    if (!tp) return 0;
    if (tp.end && !after) return tp.end.door.y;
    if (tp.extra && !tp.end) return tp.due + F.doorGap;      // (a spell's own balcony: over its sub-stage's last floor)
    const kind = tp.end ? this.spellDue() : null;
    if (kind) return this.spellEnd(tp.floorY, kind) + F.doorGap;      // (a spell is cast at the one that stands: the next is its sub-stage's)
    if (this.legs) return this.legGuess(after) + F.doorGap;
    const i = tp.extra ? tp.i : tp.i + 1;
    const due = tp.end ? topAfter(i, tp.floorY) : tp.due, rest = PACE_CYCLE - PACE_BREATHER;
    let floor = Math.floor(due / PACE_CYCLE) * PACE_CYCLE + rest;
    if (floor + PACE_BREATHER <= due) floor += PACE_CYCLE;
    return Math.max(floor, due) + F.doorGap;
  }
  // In legs (flow.js): about how high the floor of the leg's balcony lies, from where he is. What is left of the
  // climb outside up to the leg's last floor, and each door still to come puts its room in the place of the rest
  // over its floor. (`after`: of the leg after the top that stands, from its floor.)
  // (A door that stands and has not been gone through is still to come, however high he bounces over its floor.)
  legGuess(after) {
    const tp = this.top, vis = this.visit, G = FLOW.visit ? FLOW.visit.doorGap : 270, cycle = PACE_CYCLE, rest = PACE_CYCLE - PACE_BREATHER;
    if (tp.end && !after) return tp.floorY;      // (the one that stands)
    // where the climb outside is, and at which height: in a room, where he will come out of it
    let y, o;
    if (tp.end) { y = tp.floorY; o = outAt(y); }
    else if (vis && this.inDetour) { const d = this.detours[this.detours.length - 1]; y = vis.end ? vis.end.door.y : vis.due + ROOM_OVER + G; o = d.o1; }
    else { const d = this.detours[this.detours.length - 1]; y = Math.max(this.world.player.maxY, d ? d.y1 : 0, 0); o = outAt(y); }
    // the leg whose balcony is asked for: the one he is climbing (her balcony number `i` ends the leg number i), or
    // the one after the balcony that stands. Where the climb outside is still on the last leg's last floor (he is
    // under her balcony, or back on that floor after the witch's game), it is counted from the leg's first stretch.
    const n = tp.end && !tp.extra ? tp.i + 1 : tp.i;
    let s = Math.max(0, Math.floor(o / cycle)), L = legOf(s);
    if (L.n < n) { let first = L.first; for (let k = L.n; k < n; k++) first += legRow(k).out; s = first; L = legOf(s); y += s * cycle - o; o = s * cycle; }
    const last = L.first + L.row.out - 1;
    let top = y + Math.max(0, last * cycle + rest + FLOOR_OVER - o);
    for (const j of L.row.doors || NO_DOORS) { const sd = L.first + j - 1; if (this.gates && (sd > s || (sd === s && (o < sd * cycle + rest + G || (!!this.doorIn && this.doorIn.s === sd))))) top += G + this.roomLen(sd, L.row) + ROOM_OVER + G + FLOOR_OVER - PACE_BREATHER; }
    return top;
  }
  // What stood of the top is gone (he went through a door under it and the world cleared the rows): it is built
  // again when he is outside once more.
  clearTopEnd() { if (this.top) { this.top.end = null; this.top.floorY = 0; this.endNext = null; } }

  // --- The witch's spells (spells.js) -----------------------------------------------
  // The spell that is cast at the top that stands or is waited for: its kind, or null. None at a balcony that ends
  // a spell's own sub-stage, and none where Lord Springalot climbs the tower himself.
  // And none of the son's where no trees stand all the way up his flight (`forest`): what is in his way there grows
  // out of them (her balcony's own trick is played then, as at any other).
  // (In legs, flow.js: a leg whose row says so begins with one, and they take turns: the next of `order` after the
  // last one played that can be played here, the son's and the squirrel's only among the trees.)
  spellDue() {
    const tp = this.top, legs = this.legs;
    if (legs) {
      if (!tp || tp.extra || this.spell || this.world.who !== 'prince' || !SPELLS.on) return null;
      const y = tp.end ? tp.floorY : this.world.player.maxY, may = (kind) => !!SPELLS[kind] && !!SPELLS[kind].who && (!SPELLS[kind].forest || this.treesUp(y, kind));
      if (SPELLS.force) return may(SPELLS.force) ? SPELLS.force : null;      // (dev: at every balcony of hers)
      if (!legRow(tp.i + 1).game) return null;
      const order = legs.order, from = order.indexOf(this.gameLast);
      for (let k = 1; k <= order.length; k++) { const kind = order[(from + k) % order.length]; if (may(kind) && (kind !== this.gameLast || order.length === 1)) return kind; }
      return null;
    }
    const kind = tp && !tp.extra && !this.spell && this.world.who === 'prince' ? spellAt(tp.i) : null;
    return kind && SPELLS[kind].forest && !this.treesUp(tp.end ? tp.floorY : tp.due, kind) ? null : kind;
  }
  // (in legs the journey waits while the game is played: the trees that stand at its floor stand all the way up it)
  treesUp(y, kind) { return !this.place.inside && cloudAmount((this.legs ? y : this.spellEnd(y, kind)) + 1500) <= 0; }
  // Where the sub-stage of a spell ends that is cast on the floor at y: on the floor a stretch's rest begins with,
  // `min` above y at the least. (So the tower's own rows go on from a rest up there, and its stretches, the woods of
  // its journey and the balconies after it are where they would have been.)
  // (In legs, flow.js: a game lies between the climb outside and takes nothing from it, so it is as long as `game` says.)
  spellEnd(y, kind) {
    if (this.legs) return y + this.legs.game;
    let to = Math.floor(y / PACE_CYCLE) * PACE_CYCLE + PACE_CYCLE - PACE_BREATHER;
    while (to < y + SPELLS[kind].min) to += PACE_CYCLE;
    return to;
  }
  // The sub-stage's plan, from the floor at `from`: its rows from the lowest, each { y, floor: across the width,
  // side: a perch's (-1 left, 1 right), x: where one stands on it, about }. Every `floors`-th is a floor, counted
  // down from the last, which is the one under Rapunzel's balcony; the perches take sides in turn.
  planSpell(kind, from) {
    const S = SPELLS[kind], r = this.rngSpell, to = this.spellEnd(from, kind), n = Math.max(2, Math.ceil((to - from) / S.row)), step = (to - from) / n;      // (rows `row` apart at the most)
    if (S.flight) return { kind, from, to, rows: this.planFlight(S, from, to, n, step, r), i: 0 };
    if (S.catch) return { kind, from, to, rows: this.planCatch(S, from, to, n, step, r), i: 0 };
    if (S.hollow) return { kind, from, to, rows: this.planHollow(S, from, to, r), i: 0 };
    const rows = [];
    let side = r.sign();
    for (let k = 1; k <= n; k++) {
      const floor = (n - k) % S.floors === 0;
      if (!floor) side = -side;
      rows.push({ y: k === n ? to : Math.round(from + k * step + r.range(-S.jitter, S.jitter)), floor, side: floor ? 0 : side, x: floor ? 0 : side * 235 });
    }
    for (let k = 0; k < n - 1; k++) if (rows[k].floor) rows[k].x = rows[k + 1].side * S.pad;      // (a floor is left on the side of the perch above it)
    return { kind, from, to, rows, i: 0 };
  }
  // The son's flight (spells.js `flight`): its rows from the lowest. Every `floors`-th is a floor across the width, as
  // in any sub-stage; the row after a floor has nothing in it (`open`); in every other something of the forest's is
  // in his way (`form`), and `x` is where the way through it is, which the suns show:
  //   gate   a bough out of each trunk, or out of one alone, and a gap `gap` wide between them about x: `boughs`,
  //          each { side: -1 the left tree's | 1, reach: its length (platforms.js BOUGH_LEN), thorny: a bramble under it }
  //   web    a great web between the trees, `web` { x, y }, and a way past it on either side (`ways`); x is the nearer
  // A bough has five lengths, so a gap is what two of them leave between the trunks: of the pairs whose gap is as
  // wide as wanted here, one whose way is no further to the side of the way through the last thing than can be
  // steered on the way up (`shift`), and not straight over it either (`turn`): the way winds.
  planFlight(S, from, to, n, step, r) {
    const F = S.flight, rows = [], reach = F.shift * step, trunk = -KIND.boughL.root, lens = BOUGH_LEN.map((b) => b.box);
    let x = r.range(-60, 60), open = F.open, things = 0, last = null;
    for (let k = 1; k <= n; k++) {
      const floor = (n - k) % S.floors === 0, t = k / n;
      const row = { y: k === n ? to : Math.round(from + k * step + (floor ? 0 : r.range(-S.jitter, S.jitter))), floor, side: 0, x, form: floor ? 'floor' : 'open' };
      rows.push(row);
      if (floor) { open = F.open; continue; }
      if (open > 0) { open--; continue; }
      const form = things < F.easy ? 'gate' : r.weighted([['gate', F.forms.gate], ['web', t >= F.webFrom && last !== 'web' ? F.forms.web : 0]]);
      if (form === 'gate') {
        const want = Math.round(lerp(F.gap[0], F.gap[1], t)), fits = [];
        for (let a = -1; a < lens.length; a++) for (let b = -1; b < lens.length; b++) {
          const A = a < 0 ? 0 : lens[a], B = b < 0 ? 0 : lens[b], gap = 2 * trunk - A - B, c = -trunk + A + gap / 2;
          if ((a >= 0 || b >= 0) && gap >= want && gap <= want + F.slack) fits.push({ a, b, gap, c, d: Math.abs(c - x) });
        }
        let pick = fits.filter((q) => q.d <= reach && q.d >= F.turn * reach);
        if (!pick.length) pick = fits.filter((q) => q.d <= reach);
        if (!pick.length) pick = [fits.reduce((m, q) => (q.d < m.d ? q : m))];
        const q = r.pick(pick), thorny = things < F.easy ? 0 : lerp(F.thorny[0], F.thorny[1], t);
        row.boughs = [[-1, q.a], [1, q.b]].filter(([, len]) => len >= 0).map(([side, len]) => ({ side, reach: len, thorny: r.chance(thorny) }));
        row.gap = q.gap;
        x = Math.round(q.c);
      } else {
        const cx = Math.round(r.range(-F.webX, F.webX)), R = GREAT_WEB.r;
        const ways = [(-trunk + cx - R) / 2, (trunk + cx + R) / 2], near = Math.abs(ways[0] - x) <= Math.abs(ways[1] - x) ? 0 : 1;
        x = Math.round(ways[near]);
        row.web = { x: cx, y: row.y };
        row.ways = ways;
      }
      row.form = form; row.x = x; last = form; things++;
    }
    return rows;
  }
  // The good fairy's game (spells.js `catch`): its rows from the lowest. Nothing in them to stand on: she flies under him
  // with her cushion. What a row has is something to aim him at, `x`: where its suns begin, a lane that winds from
  // row to row no further than a throw off the cushion's end takes him; in some a small cloud in the lane (`cloud`,
  // in the sky: he bounces on it by himself), in two a heart if he is missing one (`heart`). The last row is the
  // floor under Rapunzel's balcony, the lane in the middle there.
  planCatch(S, from, to, n, step, r) {
    const K = S.catch, rows = [], hearts = K.hearts.map((t) => Math.round(t * n));
    let x = r.range(-60, 60), dir = r.sign();
    for (let k = 1; k <= n; k++) {
      const last = k === n;
      if (last) x = 0;
      else if (k === n - 1) x = clamp(x, -90, 90);      // (the row under the floor: toward the middle, where her balcony is)
      else {
        x += dir * r.range(K.sway[0], K.sway[1]);
        if (Math.abs(x) > K.lane) { x = Math.sign(x) * (2 * K.lane - Math.abs(x)); dir = -dir; } else if (r.chance(K.turn)) dir = -dir;
      }
      rows.push({ y: last ? to : Math.round(from + k * step + r.range(-S.jitter, S.jitter)), floor: last, side: 0, x: Math.round(x), form: last ? 'floor' : 'air',
        cloud: !last && k > K.cloudFrom && k < n - 1 && r.chance(K.cloud), heart: hearts.includes(k) });
    }
    return rows;
  }
  // The squirrel's hollow tree (spells.js `hollow`; hollow.js): its rows from the lowest. Nothing in them to stand on:
  // what a row has sits on a wall of the shaft, `side` (-1 the left one), from `lo` to `hi` (px: what of the wall it
  // takes up), and `safe` is the wall the squirrel has to be on as it passes (`x`: where that is; 0: it is not known
  // beforehand); or it is a row of acorns across the middle. By `form`:
  //   beetle   a stag beetle that walks `roam` px up from y and down again at `pace` px/s (the first ones sit still)
  //   pecker   a woodpecker's hole: it knocks, and its beak comes through
  //   resin    a run of resin, which holds whoever runs into it
  //   owl      the owl on a stub, at the hollow's top: `awake`, it makes for the wall the squirrel is on as it comes;
  //            asleep it stays where it is
  //   acorns   a row of them, its middle at y, where a leap takes them: where one is due between two things (`due`),
  //            or, now and then, between two things on the same wall (a leap there and one back); `heart`: its
  //            middle one is a heart for whoever is missing one
  // The last row is the floor under Rapunzel's balcony, which stands outside the tree: the way out of the hollow is
  // `top` px under it.
  planHollow(S, from, to, r) {
    const K = S.hollow, O = K.owl, A = K.acorns, rows = [], end = to - K.top;
    const owlFrom = end - O.rest - (O.perches - 1) * O.apart;
    const at = (y) => clamp((y - from) / (end - from), 0, 1);
    const hearts = [...A.hearts];
    // (a leap, begun with its feet at y: it is so far up the wall when it lands, and its middle is so far over y halfway)
    const climb = (y) => lerp(K.speed[0], K.speed[1], at(y)) * K.air * K.leap, mid = (y) => climb(y) / 2 + K.arc + K.tall / 2;
    const put = (row) => {
      const last = rows.length ? rows[rows.length - 1] : null;
      row.x = row.safe * K.at; row.floor = false;
      if (last && last.safe && row.safe) {
        // where a leap can begin between the two: landed over the last one, and off before the next
        const lo = last.hi - climb(last.hi) + K.pad, hi = row.lo - K.tall - K.pad, due = last.safe !== row.safe;
        const y0 = due ? (lo + hi) / 2 : hi - lo >= climb(lo) + A.room && r.chance(A.bonus) ? lo + 30 : null;
        if (y0 != null) {
          const acorns = { y: Math.round(y0 + mid(y0)), floor: false, form: 'acorns', side: 0, safe: last.safe, x: 0, due, n: A.n, lo: 0, hi: 0 };
          if (hearts.length && at(acorns.y) >= hearts[0]) { acorns.heart = true; hearts.shift(); }
          rows.push(acorns);
        }
      }
      rows.push(row);
    };
    let y = from + K.foot + K.clear, side = r.sign(), k = 0, was = null;
    for (;;) {
      const t = at(y);
      const form = k < K.easy ? 'beetle' : r.weighted([['beetle', K.forms.beetle], ['pecker', t >= K.since.pecker && was !== 'pecker' ? K.forms.pecker : 0], ['resin', t >= K.since.resin && was !== 'resin' ? K.forms.resin : 0]]);
      const h = K[form].h, roam = form === 'beetle' && k >= K.easy ? Math.round(r.range(K.beetle.roam[0], K.beetle.roam[1])) : 0;
      if (y + h + roam + K.gap[0] > owlFrom) break;      // (and room under the first owl)
      if (k > 0 && !r.chance(K.same)) side = -side;
      const row = { y: Math.round(y + h / 2), form, side, safe: -side, lo: Math.round(y), hi: Math.round(y + h + roam) };
      if (form === 'beetle') { row.roam = roam; row.pace = Math.round(r.range(K.beetle.pace[0], K.beetle.pace[1])); row.phase = r.range(0, 1); }
      put(row);
      was = form; k++;
      y = row.hi + lerp(K.gap[0], K.gap[1], t) + r.range(-K.jitter, K.jitter);
    }
    // the owl: awake the first time, and of the others one asleep
    const nap = 1 + r.int(0, Math.max(0, O.perches - 2));
    for (let j = 0; j < O.perches; j++) {
      const awake = j !== nap || O.perches < 2, oy = Math.round(owlFrom + j * O.apart);
      side = r.chance(0.5) ? -side : side;
      put({ y: oy, form: 'owl', side, awake, safe: awake ? 0 : -side, lo: oy - 10, hi: oy + O.h });
    }
    rows.push({ y: to, floor: true, side: 0, safe: 0, x: 0, form: 'floor' });
    return rows;
  }
  // The next row of the witch's spell's sub-stage (the son's chase: laid for a rocket; the frog's: for his tongue,
  // with a pond's lily pads and rushes on it). A floor across the width
  // or a long perch at a side, a rocket's hop above the last (the tongue's pull); suns from it up to the next row along the way that
  // is flown; on a floor a heart if he is missing one; crows in the way further up. Nothing crumbles, nothing is small, no door, no power-up. The last row is the floor under
  // Rapunzel's balcony, and the balcony is built over it as over any top's (makeRow, `endNext`).
  makeSpellRow() {
    const sp = this.spell, S = SPELLS[sp.kind], r = this.rngSpell, row = sp.rows[sp.i], next = sp.rows[sp.i + 1], y = row.y, tp = this.top;
    const sky = this.place.sky && cloudAmount(y) >= 0.5, platforms = [];
    const slots = row.floor ? floorLayout(y, this.place).split('+') : S.flight || S.catch || S.hollow ? [] : [sky ? (row.side < 0 ? 'cloudL' : 'cloudR') : row.side < 0 ? 'branchL' : 'branchR'];
    // (the good fairy's game: a small cloud in the lane, where there are clouds; he bounces on it by himself, planCatch)
    if (row.cloud && sky) this.world.platforms.push(new Platform('cloud', y, { x: row.x, phase: r.range(0, 6.28), variant: r.int(0, 1), size: 'small', cloud: 'thick' }));
    // (the son's flight: in a row that is no floor, boughs out of the trunks or a great web in his way, planFlight)
    if (row.boughs) for (const b of row.boughs) this.world.platforms.push(new Platform(b.side < 0 ? 'boughL' : 'boughR', y, { reach: b.reach, thorny: b.thorny, style: treeStyleIndexAt(y) }));
    if (row.web) this.world.enemies.push(new GreatWeb(row.web.x, row.web.y, this.child(r)));
    for (const slot of slots) {
      const opts = {};
      let kind = slot;
      if (slot.startsWith('cloud')) {
        const lane = slot[5];
        kind = 'cloud';
        opts.phase = r.range(0, 6.28); opts.variant = r.int(0, 1); opts.size = 'wide'; opts.cloud = 'thick';
        opts.x = lane === 'L' ? -160 + r.range(-20, 20) : lane === 'R' ? 160 + r.range(-20, 20) : r.range(-60, 60);
      } else {
        opts.len = 'long'; opts.lenScale = row.floor ? 1.08 : S.perch;
        opts.variant = r.int(0, 5); opts.style = treeStyleIndexAt(y);
        opts.tint = r.pick([null, null, '#f2ece4', '#e4ddd2', '#d8d4cc', '#e8e0d0']);
      }
      const p = new Platform(kind, y + (slots.length > 1 ? r.int(-12, 12) : 0), opts);
      if (S.pond) p.pond = 1 + r.int(0, 9999);      // (the frog's: lily pads and rushes on it, world.js drawPond)
      platforms.push(p);
      this.world.platforms.push(p);
    }
    if (!row.floor && platforms.length) row.x = platforms[0].x;
    this.lastSafeY = y; this.prevRowY = y; this.prevRowApex = JUMP_VY * JUMP_VY / (2 * GRAVITY); this.prevRowCap = LAYER_GAP_CAP;
    this.netY = y + NET;
    sp.i++; this.rowIndex++;
    if (!next) {
      // the sub-stage's end: Rapunzel's balcony over this floor, in the middle, as at any top of the endless tower
      let gap = FLOW.top.doorGap;
      const f = Platform.layerFactor('bower'), rest = y - FLOW.top.shown, B = STAGES.topBelow;
      const ly = Platform.worldToLayer(y + gap, f, rest);
      gap += Math.round((ly + B) / TILE_H) * TILE_H - B - ly;
      for (const p of platforms) { p.under = true; p.rest = true; }
      tp.floorY = y;
      this.restFloor = this.stretchAt(y + gap).id; this.restFloorY = y;      // (it is that rest's floor: the tower's rows lay no second one)
      this.nextLayout = null;
      this.endNext = 'bower';
      this.nextY = y + gap;
      return;
    }
    this.nextY = next.y;
    // suns along the way up to the next row
    for (let j = 1; j <= S.suns; j++) {
      const t = j / (S.suns + 1);
      this.world.pickups.push(new Sun(lerp(row.x, next.x, t * t * (3 - 2 * t)), lerp(y + S.sunsAt[0], next.y + S.sunsAt[1], t) + Math.sin(t * Math.PI) * S.sunsAt[2], r));
    }
    // (the good fairy's game: a heart in the lane if he is missing one, over the row's suns)
    if (row.heart && this.world.player.hearts < MAX_HEARTS) this.world.pickups.push(new Heart(lerp(row.x, next.x, 0.5), lerp(y, next.y, 0.5) + 40, this.rngHearts));
    if (row.floor && this.world.player.hearts < MAX_HEARTS) {
      // a heart on the floor's other side if he is missing one (`pad`: what lies on such a floor, for whoever looks for it)
      for (const p of platforms) p.pad = true;
      const h = new Heart(S.flight ? (row.x > 0 ? -S.pad : S.pad) : -row.x, y + 96, this.rngHearts); h.pad = true;
      this.world.pickups.push(h);
    }
    // a crow in the way (the rocket goes through it), not near the end
    if (sp.i >= S.crowFrom && sp.i < sp.rows.length - 1 && row.form !== 'web' && next.form !== 'web' && r.chance(S.crow)) {      // (no web and a crow at once)
      this.world.enemies.push(new Crow(r.range(-W / 2 + 80, W / 2 - 80), lerp(y, next.y, r.range(0.45, 0.65)), r.sign(), r.range(S.crowSpeed[0], S.crowSpeed[1]), 0, this.child(r)));
    }
  }

  // Is row height y in a dark stretch? And how dark is it at a height (0 to 1)?
  inDark(y) { return this.darks.some((d) => y >= d.from && y <= d.to); }
  darkAt(y) {
    let a = 0;
    for (const d of this.darks) a = Math.max(a, clamp(Math.min((y - d.from + DARK_FADE) / DARK_FADE, (d.to + DARK_FADE - y) / DARK_FADE), 0, 1));
    return a * a * (3 - 2 * a);
  }

  // Which power-up for a row at height y with pacing P; null when none fits.
  pickPower(y, P) {
    const items = [];
    for (const kind of Object.keys(POWER_WEIGHT)) {
      let w = kind === this.lastPower ? 0 : POWER_WEIGHT[kind] * this.zoneMul(y, kind);
      if (kind === 'star' || kind === 'cloak') w *= y < POWER_CALM ? 0 : P.enemy;
      if (this.world.journey && !since(kind, y)) w = 0;      // (on the tower's journey the kinds come in one by one, journey.js `from`)
      if (kind === 'magnet') w *= P.sun;
      if (w > 0) items.push([kind, w]);
    }
    return items.length ? this.rngPower.weighted(items) : null;
  }

  // Is row height y inside the planned cut's stretch?
  inCut(y) { return !!this.cutPlan && y >= this.cutPlan.from && y <= this.cutPlan.until; }

  // The cut happened, was fended off or was outclimbed: plan the next one.
  cutDone() {
    const base = this.cutPlan ? this.cutPlan.yc : this.world.player.maxY;
    this.cutPlan = null;
    this.nextCutY = base + this.rngTower.range(CUT_EVERY[0], CUT_EVERY[1]);
  }

  // The flock has gone (he passed it, or was past its height before it came): plan the next.
  flockDone() {
    const base = this.flockPlan ? this.flockPlan.to : this.world.player.maxY;
    this.flockPlan = null;
    this.nextFlockY = base + this.rngFauna.range(FLOCK_EVERY[0], FLOCK_EVERY[1]);
  }

  // A bat under a healthy branch of this row that is long enough to hang from.
  spawnBat(platforms) {
    const rf = this.rngFauna;
    const branch = platforms.find((p) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && p.len !== 'stub');
    // one thing per branch: not where a spider hangs or a squirrel lives
    if (!branch || this.world.enemies.some((e) => (e.kind === 'spider' && Math.abs(e.anchorY - (branch.y - 28)) < 2) || ((e.kind === 'squirrel' || e.kind === 'bat' || e.kind === 'web' || e.kind === 'cat') && e.platform === branch))) return null;
    const T = this.tierOf(branch.y);
    const half = branch.w / 2 - 30;
    const bat = new Bat(branch, rf.range(-half, half), clamp((T.index - 2) / 2.5, 0, 1), this.child(rf));
    this.world.enemies.push(bat);
    return bat;
  }

  // A spider's web in the corner under a healthy ledge of this row that is
  // long enough to leave room beside it (inside the tower). One thing per
  // ledge: not where a bat hangs.
  spawnWeb(platforms) {
    const ledge = platforms.find((p) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && (p.len === 'normal' || p.len === 'long')
      && !this.world.enemies.some((e) => (e.kind === 'bat' || e.kind === 'web' || e.kind === 'cat') && e.platform === p));
    if (!ledge) return null;
    const web = new Web(ledge, this.child(this.rngFauna));
    this.world.enemies.push(web);
    return web;
  }

  // A hedgehog on a healthy branch of this row that is long enough to land beside him (the long one first).
  // One thing per branch: none where a squirrel lives or a bat hangs.
  spawnHedgehog(platforms) {
    const rh = this.rngHog;
    const free = (p, len) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && p.len === len && !this.world.enemies.some((e) => e.platform === p);
    const branch = platforms.find((p) => free(p, 'long')) || platforms.find((p) => free(p, 'normal'));
    if (!branch) return null;
    // (on a branch that is not a long one he keeps to the half by the trunk: enemies.js)
    const half = branch.boxW / 2 - 40, at = branch.len === 'long' ? rh.range(-half, half) : -branch.def.dir * rh.range(16, half);
    const hog = new Hedgehog(branch, at, rh.range(30, 44), this.child(rh));
    this.world.enemies.push(hog);
    return hog;
  }

  // A living gargoyle at the end of a string course near this row (see GARG_SHARE for where he can be): none
  // within two storeys of another. `any` (dev): on any storey whose course is free at both ends and has none of
  // the wall's own, whether the wall has gargoyles there or not.
  spawnGargoyle(y, arrivalCam, any = false) {
    const rg = this.rngGarg, bg = this.world.bg, wall = bg.wallNow;
    const lyRow = Platform.worldToLayer(y, PARALLAX_TOWER, arrivalCam);
    const cover = this.world.platforms.filter((p) => p.kind === 'balcony' || p.kind === 'gate');
    const taken = this.world.enemies.filter((e) => e.kind === 'gargoyle');
    const free = [];
    // (a storey at or under this row: the rows still to come can put no balcony at it any more)
    for (let i = Math.max(2, Math.ceil((lyRow - WINDOW_STOREY + 1 - WINDOW_FIRST) / WINDOW_STOREY)); WINDOW_FIRST + i * WINDOW_STOREY <= lyRow; i++) {
      const c = wall.edgeAt(i);
      if (any ? c && !(c.j % 2) : !c || !(c.j % 2)) continue;
      if (!bg.edgeOpen(wall, i, -1, cover) || !bg.edgeOpen(wall, i, 1, cover) || taken.some((e) => Math.abs(e.i - i) < 3)) continue;
      free.push(i);
    }
    if (!free.length) return null;
    const garg = new Gargoyle(rg.pick(free), rg.sign(), clamp((this.tierOf(y).index - 3) / 2, 0, 1), this.child(rg), this.world.cam.y);
    this.world.enemies.push(garg);
    return garg;
  }

  // An imp on a seat in this row: a healthy branch that is long enough to land beside him (the long one first), or
  // a balcony that is not falling to pieces. One thing per seat: nobody lives, hangs or stands there already.
  spawnImp(platforms) {
    const free = (p) => !p.dry && !this.world.enemies.some((e) => e.platform === p);
    const seat = platforms.find((p) => (p.kind === 'branchL' || p.kind === 'branchR') && p.len === 'long' && free(p))
      || platforms.find((p) => (p.kind === 'branchL' || p.kind === 'branchR') && p.len === 'normal' && free(p))
      || platforms.find((p) => p.kind === 'balcony' && free(p));
    if (!seat) return null;
    const imp = new Imp(seat, clamp((this.tierOf(seat.y).index - 2) / 2.5, 0, 1), this.child(this.rngImp));
    this.world.enemies.push(imp);
    return imp;
  }

  // A room's own creature in the row at y (rooms.js: each lives in one room and nowhere else), each by its
  // own rule on a stream of its own, after those who were on the ledges before it. Says how many of them
  // stand that the endless tower's budget pays for (the gingerbread man costs no heart and so nothing).
  residents(y, platforms, solid, P) {
    if (!this.place.inside) return 0;
    let n = 0;
    // The kitchen's gingerbread man, after those who were on the ledges before him.
    if (this.zone(y).room === 'kitchen' && !solid && this.rngGinger.chance(GINGER_SHARE) && this.rowIndex - this.lastGingerRow >= GINGER_ROWS && this.spawnGingerbread(platforms)) this.lastGingerRow = this.rowIndex;
    // The greenhouse's snapping plant, after those who were on the ledges before it.
    if (this.zone(y).room === 'greenhouse' && !solid && this.rngSnap.chance(SNAP_SHARE * Math.min(1, P.enemy)) && this.rowIndex - this.lastSnapRow >= SNAP_ROWS && this.spawnSnapper(platforms)) { this.lastSnapRow = this.rowIndex; n++; }
    // The parlour's cuckoo clock, after those who were on the ledges before it.
    if (this.zone(y).room === 'parlour' && !solid && this.rngCuckoo.chance(CUCKOO_SHARE * Math.min(1, P.enemy)) && this.rowIndex - this.lastCuckooRow >= CUCKOO_ROWS && this.spawnCuckoo(platforms)) { this.lastCuckooRow = this.rowIndex; n++; }
    // The potion room's broom, after those who were on the ledges before it.
    if (this.zone(y).room === 'potions' && !solid && this.rngBroom.chance(BROOM_SHARE * Math.min(1, P.enemy)) && this.rowIndex - this.lastBroomRow >= BROOM_ROWS && this.spawnBroom(platforms)) { this.lastBroomRow = this.rowIndex; n++; }
    // The observatory's star sprite, round the hoop of planets.
    if (this.zone(y).room === 'observatory' && !solid && this.rngStar.chance(STAR_SHARE * Math.min(1, P.enemy)) && this.rowIndex - this.lastStarRow >= STAR_ROWS && this.spawnStarSprite(platforms)) { this.lastStarRow = this.rowIndex; n++; }
    return n;
  }
  // A gingerbread man on a healthy ledge of this row that is long enough to land beside him (the long one first),
  // away from its free end, so that he has some way to run. One thing per ledge.
  spawnGingerbread(platforms) {
    const rg = this.rngGinger;
    const free = (p, len) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && p.len === len && !this.world.enemies.some((e) => e.platform === p);
    const ledge = platforms.find((p) => free(p, 'long')) || platforms.find((p) => free(p, 'normal'));
    if (!ledge) return null;
    const man = new Gingerbread(ledge, -ledge.def.dir * rg.range(10, ledge.boxW / 2 - 40), this.child(rg));
    this.world.enemies.push(man);
    return man;
  }

  // A snapping plant on a healthy ledge of this row that is long enough to land beside it (the long one first). On
  // a ledge that is not a long one it stands in the half by the pillar, so the half one lands on is free of it.
  // One thing per ledge.
  spawnSnapper(platforms) {
    const rs = this.rngSnap;
    const free = (p, len) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && p.len === len && !this.world.enemies.some((e) => e.platform === p);
    const ledge = platforms.find((p) => free(p, 'long')) || platforms.find((p) => free(p, 'normal'));
    if (!ledge) return null;
    const half = ledge.boxW / 2 - 40, at = ledge.len === 'long' ? rs.range(-half, half) : -ledge.def.dir * rs.range(24, half);
    const plant = new Snapper(ledge, at, this.child(rs));
    this.world.enemies.push(plant);
    return plant;
  }

  // Is the pillar over this ledge plain where a cuckoo clock would hang: no torch, no hatch, no door's frame?
  clockFits(ledge) {
    const side = ledge.def.trunk, lo = ledge.y + CUCKOO_HANGS[0], hi = ledge.y + CUCKOO_HANGS[1];
    const doors = this.world.platforms.filter(hasDoor);
    if (doors.some((p) => p.side === side && p.y - 60 < hi && p.y + 160 > lo)) return false;
    for (let k = Math.floor(lo / TILE_H); k <= Math.floor(hi / TILE_H); k++) { const t = pillarTile(k, side, doors); if (t !== PLAIN && t !== PLAIN + 1) return false; }
    return true;
  }

  // A cuckoo clock over a healthy ledge of this row (the long one first; a normal one will do), where the pillar
  // is plain. One thing per ledge.
  spawnCuckoo(platforms) {
    const free = (p, len) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && p.len === len && !this.world.enemies.some((e) => e.platform === p) && this.clockFits(p);
    const ledge = platforms.find((p) => free(p, 'long')) || platforms.find((p) => free(p, 'normal'));
    if (!ledge) return null;
    const cuckoo = new Cuckoo(ledge, this.child(this.rngCuckoo));
    this.world.enemies.push(cuckoo);
    return cuckoo;
  }

  // A broom on a healthy ledge of this row that is long enough to land beside it (the long one first; a normal one
  // will do). One thing per ledge.
  spawnBroom(platforms) {
    const rb = this.rngBroom;
    const free = (p, len) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && p.len === len && !this.world.enemies.some((e) => e.platform === p);
    const ledge = platforms.find((p) => free(p, 'long')) || platforms.find((p) => free(p, 'normal'));
    if (!ledge) return null;
    const half = ledge.boxW / 2 - 34;
    const broom = new Broom(ledge, rb.range(-half, half), this.child(rb));
    this.world.enemies.push(broom);
    return broom;
  }

  // A star sprite round the hoop of planets of this row (the room's chandelier), if nobody is on it.
  spawnStarSprite(platforms) {
    const hoop = platforms.find((p) => p.kind === 'chandelier' && !this.world.enemies.some((e) => e.platform === p));
    if (!hoop) return null;
    const star = new StarSprite(hoop, this.child(this.rngStar));
    this.world.enemies.push(star);
    return star;
  }

  // The witch's cat on a healthy ledge of this row that is long enough to
  // land beside it (inside the tower). One thing per ledge: none where a
  // bat hangs or a web is spun.
  spawnCat(platforms) {
    const rf = this.rngFauna;
    const ledge = platforms.find((p) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && (p.len === 'normal' || p.len === 'long')
      && !this.world.enemies.some((e) => (e.kind === 'bat' || e.kind === 'web' || e.kind === 'cat') && e.platform === p));
    if (!ledge) return null;
    const half = ledge.w / 2 - 44;
    const cat = new Cat(ledge, rf.range(-half, half), clamp((this.tierOf(ledge.y).index - 2) / 2.5, 0, 1), this.child(rf));
    this.world.enemies.push(cat);
    return cat;
  }

  get difficulty() { return this.tierOf(this.world.player.maxY); }
  // (the tower's stretches by the climb outside, stretchAt: a room's by its own door)
  pacingAt(y) { const v = this.stage ? null : this.arcOf(); return this.stage ? stagePacing(this.route, this.stage, y) : this.flow && FLOW.wave ? wavePacing(v ? y : outAt(y), this.waveGrow(y), v) : pacingAt(outAt(y)); }
  // How much higher a stretch's peak is than where the budget's line ends (flow.js `wave`: `more` with every
  // 1000 m above that height, 1 + `moreTop` at the most; the same all through a stretch).
  waveGrow(y) {
    const F = FLOW, V = F.wave, J = !!this.world.journey, top = J ? lineTop(F.most) : (F.most - this.flowBase) / F.per100 * 10000, v = this.arcOf();
    // (by the climb outside, journey.js outAt: a room's is where its door stands)
    const from = v ? (J ? outAt(v.from) : v.from) : Math.floor(outAt(y) / PACE_CYCLE) * PACE_CYCLE;
    return 1 + clamp(V.more * (from - top) / 100000, 0, V.moreTop);
  }

  generateUpTo(yTop) {
    if (this.place.vault) return;      // the treasury is furnished at once (vault.js), it has no rows
    while (this.nextY < yTop) this.makeRow();
  }

  pickLayout(T, y, rowIndex = this.rowIndex) {
    const r = this.rng;
    if (this.forceLayout) { const l = this.forceLayout; this.forceLayout = null; this.lastLayout = l; return l; }
    // Above the treeline the branch slots become cloud lanes (left, right and
    // a centre lane that never shares a row with a ribbon); the handover is
    // gradual through cloudAmount. Balconies belong to
    // the tower where it stands alone, above the treeline: in the sky
    // table only, at most one balcony row in two.
    const ca = this.place.sky ? cloudAmount(y) : 0;     // no sky rows inside
    const sky = ca > 0 && r.chance(ca);
    // (And in a wood of the endless tower's journey that says so, journey.js: there a balcony stands between the
    // wall and a tree, beside a branch of the other tree or alone.)
    const b0 = ca >= 1 || this.wooded(y) ? T.balcony * this.zoneMul(y, 'balcony') * (rowIndex - this.lastBalconyRow < 2 ? 0 : 1) : 0;
    // Inside the tower the same slots hold the room's things: a stone ledge
    // on a pillar, a chandelier on the chain where a ribbon would be, the
    // bell for the bow, and from 35 m on a gallery at a pillar's door (never
    // two rows running). (No plank swing, outside or in: taken out on
    // 2026-12-01, it was in the way.)
    const gl0 = this.place.inside ? T.balcony * this.zoneMul(y, 'gallery') * (rowIndex - this.lastBalconyRow < 2 ? 0 : 1) : 0;
    const st = this.place.inside ? 0.3 * this.zoneMul(y, 'stairs') * (rowIndex - this.lastBalconyRow < 3 ? 0 : 1) : 0;
    // At the beginning of a stretch whose lead stands on a balcony or a gallery (flow.js `wave`, `seat`), a row is
    // likelier to have one until he has stood: he is there to be met first only where he has somewhere to stand.
    const S0 = this.flow ? this.stretchAt(y) : null;
    const seat = this.flow && FLOW.wave && SEATED.has(this.castOf(y).lead) && y - S0.from < FLOW.wave.meetBy && !(this.flowStretch === S0.id && this.flowMet) ? FLOW.wave.seat : 1;
    const b = b0 * seat, gl = gl0 * seat;
    let items = this.place.inside ? [
      ['branchL', 1.0], ['branchR', 1.0], ['chandelier', 1.1],
      ['branchL+chandelier', T.double * 0.7], ['branchR+chandelier', T.double * 0.7], ['branchL+branchR', T.double * 0.6],
      ['bell', T.bow * this.zoneMul(y, 'bell')],
      ['galleryL', gl], ['galleryR', gl], ['galleryL+chandelier', gl * T.double * 0.6], ['galleryR+chandelier', gl * T.double * 0.6],
      ['galleryL+branchR', gl * T.double * 0.5], ['branchL+galleryR', gl * T.double * 0.5],
      // a flight of stairs built out from a pillar: wide and safe, a relief like the long ledge
      ['stairsL', st], ['stairsR', st],
    ] : sky ? [
      ['cloudL', 1.0], ['cloudR', 1.0], ['cloudC', 0.6], ['ribbon', 1.1],
      ['cloudL+ribbon', T.double * 0.7], ['cloudR+ribbon', T.double * 0.7], ['cloudL+cloudR', T.double * 0.6],
      ['bow', T.bow],
      ['balconyL', b], ['balconyR', b], ['balconyL+ribbon', b * T.double * 0.6], ['balconyR+ribbon', b * T.double * 0.6],
      ['balconyL+cloudR', b * T.double * 0.5], ['cloudL+balconyR', b * T.double * 0.5], ['balconyL+balconyR', b * T.double * 0.4],
    ] : [
      ['branchL', 1.0], ['branchR', 1.0], ['ribbon', 1.1],
      ['branchL+ribbon', T.double * 0.7], ['branchR+ribbon', T.double * 0.7], ['branchL+branchR', T.double * 0.6],
      ['bow', T.bow],
      ['balconyL', b], ['balconyR', b], ['balconyL+branchR', b * T.double * 0.5], ['branchL+balconyR', b * T.double * 0.5],
    ];
    // the ribbons (the chandeliers) are the net's: none rolled between its marks
    items = items.filter((it) => !it[0].split('+').some((k) => k === 'ribbon' || k === 'chandelier'));
    // in a planned cut's stretch nothing may hang on the braid alone
    if (this.inCut(y)) items = items.filter((it) => !braidOnly(it[0]));
    let layout = r.weighted(items.filter((it) => it[1] > 0));
    // avoid the same single slot three times in a row (keeps the climb zig-zagging)
    if (layout === this.lastLayout && this.rowIndex > 1 && r.chance(0.7)) layout = r.weighted(items.filter((it) => it[0] !== layout));
    this.lastLayout = layout;
    return layout;
  }

  // Fewer branches in the row at y (flow.js `thin`): the rule, or null where there are as many as ever.
  thinAt(y) { return FLOW.thin && this.flow && this.world.journey && !this.place.inside && !this.stage && since('thin', y) && cloudAmount(y) === 0 ? FLOW.thin : null; }
  // The net's row: what was rolled for it, with a ribbon in the middle (inside a chandelier).
  // One thing at the side stays (a centre cloud makes way, a flight of stairs is a ledge
  // on its side). A bow or a bell is a net already.
  netLayout(layout) {
    const kinds = layout.split('+');
    if (kinds.some((k) => MIDDLE.includes(k))) return layout;
    const sides = kinds.filter((k) => k !== 'cloudC').map((k) => (k.startsWith('stairs') ? 'branch' + k[6] : k));      // (a flight of stairs: a ledge on its side)
    const side = sides.length ? this.rng.pick(sides) : this.rng.chance(0.5) ? 'cloudL' : 'cloudR';
    return side + '+' + (this.place.inside ? 'chandelier' : 'ribbon');
  }

  // Length class of a branch in a row of `kinds`. Stubs and short branches
  // are the challenge: never in a breather, never two stubs within two rows,
  // and a stub stands alone in a row only from tier 2.5 with the last safe
  // row right below it (a miss is a bounce back, not a fall). Long branches
  // are relief and only appear in single-branch rows (never at a ribbon's
  // height, never two at one height).
  pickLen(T, P, y, kinds) {
    const r = this.rng;
    if (this.forceLen) return this.forceLen;
    const single = kinds.length === 1;
    const stubOk = this.rowIndex - this.lastStubRow > 1 && (!single || (T.index >= 2.5 && y - this.lastSafeY <= 1.2 * BEAT));
    if (stubOk && r.chance(T.stub * P.short * this.zoneMul(y, 'stub'))) { this.lastStubRow = this.rowIndex; return 'stub'; }
    if (r.chance(T.short * P.short * this.zoneMul(y, 'short'))) return 'short';
    if (single && r.chance(T.long * P.long * this.zoneMul(y, 'long'))) return 'long';
    return 'normal';
  }

  // --- willow rods (willow.js; flow.js `willow`) ------------------------------------
  // One of the row's branches is a willow rod, if one is due and will do: a normal one that holds, nobody on it or
  // about it. The box is the branch's, so the row can be climbed as before. On its own stream, after the row's own.
  bendWillow(y, platforms) {
    const F = FLOW.willow, w = this.world, r = this.rngWillow;
    if (!F || !this.flow || !w.journey || this.place.inside || this.stage || this.cutPlan || this.flockPlan || this.flockNext || y < this.nextWillowY || (!since('willow', y) && !this.forceWillow) || cloudAmount(y) > 0) return;
    if (this.pacingAt(y).breather || this.figureAt(y)) return;
    const free = (p) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && p.len === 'normal' && p.nest == null && !w.enemies.some((e) => e.platform === p || (Math.abs(e.y - p.y) < F.near && Math.abs(e.x - p.x) < p.w / 2 + F.near));
    const all = platforms.filter(free);
    if (!all.length) return;
    r.pick(all).toWillow();
    this.nextWillowY = y + r.range(F.every[0], F.every[1]) * (this.thinAt(y) ? FLOW.thin.willow : 1); this.forceWillow = false;      // (sooner where there are fewer branches to be one)
  }
  // --- lianas (liana.js; flow.js `liana`) -----------------------------------------
  // One from a branch of the row at y, if one is due and will do: a healthy branch, a normal or a long one, nobody
  // hanging under it, over a row he comes from that is as far below as it takes, with nothing between them that it
  // would hang in. On its own stream, and last of all the row's: everything else is as it is without.
  hangLiana(y, platforms) {
    const F = FLOW.liana, w = this.world, r = this.rngLiana;
    if (!F || !this.flow || !w.journey || this.place.inside || this.stage || this.cutPlan || this.flockPlan || this.flockNext || y < this.nextLianaY || (!since('liana', y) && !this.forceLiana) || cloudAmount(y) > 0) return;
    if (this.pacingAt(y).breather || this.figureAt(y - 500) || this.figureAt(y - 1000)) return;
    const boughs = platforms.filter((p) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && (p.len === 'normal' || p.len === 'long'));
    if (!boughs.length) return;
    const b = r.pick(boughs), x = tipOf(b), near = w.platforms.filter((p) => p.y > y - 1300 && p.y < y - 60 && p.landable);
    // (the row he takes hold of it from: the highest that is far enough below its end)
    let from = -Infinity;
    for (const p of near) if (p.y > from && b.y - LIANA.knot - (p.y + F.low[0]) >= F.len[0]) from = p.y;
    if (from === -Infinity) return;
    const len = b.y - LIANA.knot - from - F.low[0];
    if (len > F.len[1] + F.low[1] - F.low[0]) return;
    const l = Math.min(len, F.len[1]), end = b.y - LIANA.knot - l;
    if (near.some((p) => p.y > end - 40 && p.left < x + F.free && p.right > x - F.free)) return;
    if (w.enemies.some((e) => (e.kind === 'spider' || e.kind === 'bat' || e.kind === 'magpie') && e.y > end - 100 && e.y < y + 40 && Math.abs(e.x - x) < 110)) return;
    w.hangLiana(b, x, l, { phase: r.range(0, 6.28), look: r.int(0, 1) });
    this.nextLianaY = y + r.range(F.every[0], F.every[1]) * (this.thinAt(y) ? FLOW.thin.liana : 1); this.forceLiana = false;
  }
  // --- figures (figures.js; flow.js `figures`) ------------------------------------
  // The passage laid by hand that begins in the row at y: its key, or null. One to a stretch of the climb outside, as
  // far up it as was rolled for it, once the stretch's lead has been met, where nothing else is planned across these
  // rows and trees stand all the way up it. The stretch's own (journey.js `figure`), else the next of the bag.
  figureDue(y) {
    const F = FLOW.figures, J = this.world.journey && this.flow && !this.place.inside;
    if (!F || !J || this.stage || this.cutPlan || this.flockPlan || this.flockNext || y >= this.nextGateY || cloudAmount(y + 3000) > 0) return null;
    const S = this.stretchAt(y), ph = y - S.from, there = (key) => (key !== 'lianas' || !!FLOW.liana) && (key !== 'willows' || !!FLOW.willow), fits = (key) => !!FIGURES[key] && ph + FIGURES[key].len <= F.to;
    if (this.forceFigure && !this.figs.length) return this.forceFigure;
    if (this.figStretch === S.id) return null;
    if (this.figFrom.id !== S.id) { this.figFrom.id = S.id; this.figFrom.at = this.rngFigure.range(F.from[0], F.from[1]); }
    if (ph < this.figFrom.at || (FLOW.wave && ph < FLOW.wave.meetBy && !(this.flowStretch === S.id && this.flowMet))) return null;
    if (this.forceFigure) return fits(this.forceFigure) ? this.forceFigure : null;
    const G = figuresAt(y);
    if (G.own && there(G.own)) return fits(G.own) ? G.own : null;
    const known = G.known.filter(there);
    if (!known.length) return null;
    // (none again before all he knows have been; the last one not twice running)
    if (!this.figBag.length) {
      const bag = [...known], r = this.rngFigure;
      for (let i = bag.length - 1; i > 0; i--) { const j = r.int(0, i), t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
      this.figBag = bag;
    }
    let i = this.figBag.findIndex((k) => fits(k) && k !== this.figLast);
    if (i < 0) i = this.figBag.findIndex(fits);
    return i < 0 ? null : this.figBag.splice(i, 1)[0];
  }
  // Lay it: everything in it at once, from the row at y up. What hangs on the braid is on the tower's slower layer
  // and is set by where the picture will be when he comes to it (makeRow's `modelCam`): from the way's last thing.
  layFigure(key, y) {
    const w = this.world, r = this.rngFigure, D = FIGURES[key], F = FLOW.figures, t = figuresAt(y).t, things = D.lay(r.sign(), t);
    const apex = (v) => v * v / (2 * GRAVITY), style = (yy) => treeStyleIndexAt(yy);
    const f = { key, name: D.name, from: y, to: y + D.len, ways: 0, skip: D.skip || 0, done: new Set(), broken: false, over: false };
    let cam = Math.max(this.modelCam, this.prevRowY + this.prevRowApex - CAMERA_PLAYER_OFFSET), hung = null, crows = 0;
    const tag = (o, q) => { o.fig = f; o.figWay = q.way != null ? q.way : null; o.figNet = !!q.net; if (q.way != null) f.ways = Math.max(f.ways, q.way + 1); return o; };
    const put = (kind, q, opts, vy = 0) => {
      const yy = y + q.y, lf = Platform.layerFactor(kind);
      if (lf < 1) opts.ly = Platform.worldToLayer(yy, lf, cam);
      const p = tag(new Platform(kind, yy, opts), q);
      w.platforms.push(p);
      if (vy) cam = Math.max(cam, yy + apex(vy) - CAMERA_PLAYER_OFFSET);
      return p;
    };
    const wood = (len, scale) => ({ len, lenScale: scale, variant: r.int(0, len === 'stub' ? 1 : 5), tint: r.pick([null, null, '#f2ece4', '#e4ddd2', '#d8d4cc', '#e8e0d0']) });
    for (const q of things) {
      const yy = y + q.y;
      if (q.k === 'branch') {
        const b = put(q.side < 0 ? 'branchL' : 'branchR', q, { ...wood(q.len, q.len === 'long' ? 1.04 : r.range(0.98, 1.08)), style: style(yy) }, q.net ? 0 : JUMP_VY), h = q.liana;
        if (h) { tag(w.hangLiana(b, tipOf(b), h.len, { to: h.to, phase: r.range(0, 6.28), look: r.int(0, 1) }), h); cam = Math.max(cam, yy - 400 + apex(LIANA.throw[1]) - CAMERA_PLAYER_OFFSET); }
      }
      else if (q.k === 'floor') for (const kind of ['branchL', 'branchR']) put(kind, { ...q, y: q.y + r.int(-8, 8) }, { ...wood('long', 1.08), style: style(yy) }, q.net ? 0 : JUMP_VY);
      else if (q.k === 'ribbon') hung = put('ribbon', q, {});
      else if (q.k === 'bow') put('bow', q, {}, SPRING_VY);
      else if (q.k === 'toad') put(q.side < 0 ? 'toadL' : 'toadR', q, { variant: r.int(0, 1) }, KIND.toadL.bounce);
      else if (q.k === 'willow') put(q.side < 0 ? 'willowL' : 'willowR', q, {}, WILLOW.throw[1]);
      else if (q.k === 'lantern') put('skyLantern', q, { x: q.x, phase: r.range(0, 6.28), variant: r.chance(0.65) ? 0 : 1, bob: { x: q.sway, y: q.bob } }, JUMP_VY);
      else if (q.k === 'crow') {
        const c = tag(new Crow(q.x, yy, 1, 0, 0, this.child(r)), q), V = FLOW.chain ? FLOW.chain.vy : [1500];
        c.keep = { x: q.x, span: q.span }; w.enemies.push(c);
        cam = Math.max(cam, yy + 20 + apex(V[Math.min(crows++, V.length - 1)]) - CAMERA_PLAYER_OFFSET);
      } else if (q.k === 'spider') { const e = tag(new Spider(hung.x, yy, q.long, q.long + q.more, q.pace, 0, this.child(r)), q); e.from = hung; w.enemies.push(e); }
      else if (q.k === 'whirl') { tag(w.spawnUpdraft(q.x, yy, y + q.top, true), q); cam = Math.max(cam, y + q.top - 60 + apex(TOP_SPEED) - CAMERA_PLAYER_OFFSET); }
      else if (q.k === 'sun') w.pickups.push(new Sun(q.x, yy, r));
    }
    this.figs.push(f); this.figStretch = this.stretchAt(y).id; this.figLast = key;
    // the tower's rows go on over its last floor (a net of its own, as every floor is), and nothing is saved up for them on the way
    const head = y + D.len;
    this.modelCam = cam; this.prevRowY = head; this.prevRowApex = apex(JUMP_VY); this.prevRowCap = LAYER_GAP_CAP;
    this.lastSafeY = head; this.netY = head + NET; this.nextY = head + Math.round(r.range(F.above[0], F.above[1]));
    this.lastLayout = null; this.nextLayout = null; this.updraftLane = null; this.flowY = head; this.rowIndex++;
    w.onFigureLaid(f);
  }
  // Does the stretch at y have a figure, or can it still get one?
  figureHere(y) {
    const S = this.stretchAt(y);
    if (this.figStretch === S.id) return true;
    if (y - S.from > FLOW.figures.to - 1880 || cloudAmount(y + 3000) > 0) return false;      // (too late in it for any)
    const G = figuresAt(y);
    return !!G.own || G.known.length > 0;
  }
  // The figure a height is in (from its first row to its last floor), or null.
  figureAt(y) { for (const f of this.figs) if (y >= f.from - 40 && y <= f.to) return f; return null; }

  // A first climb's hints (tips.js `lay`): while BOOST THROUGH ENEMIES is due (BOOST passed), a slow crow flies to
  // and fro over a row now and then, which comes over him at the top of a bounce; while BOUNCE ON ENEMIES is due
  // (BOOST THROUGH ENEMIES passed or asked), a squirrel runs on one, which he comes down on. Outside, below `top`;
  // in a row where the budget has let somebody stand, in that one's place (the last of them), else paid for out of
  // the budget as a room's own are (makeRow). Returns what it costs the budget (0 or 1). Nobody is taught in the
  // simulator: its rows are as they were.
  layTip(y, gap, platforms, n0) {
    const w = this.world, L = TIPS.lay;
    const y0 = w.journey ? JOURNEY.from.boost : 0;      // (on the tower's journey from where the boost is his: above her first balcony, where the crow and the spider come in; under the first door, so the height is the climb outside)
    if (!w.hinting || this.place.inside || this.visit || this.spell || y < y0 || y - y0 > L.top || y < this.tipNext) return 0;
    const done = w.tips.done || {}, asked = w.tips.asked;
    const due = !done.boost ? null : !done.punch ? 'punch' : !done.pogo ? 'pogo' : null;
    // (the squirrel for the bounce is laid where the squirrels live, not before: the lesson comes with the creature)
    if (!due || (due === 'pogo' && w.journey && !debuted('squirrel', y))) return 0;
    const stood = w.enemies.length > n0 ? w.enemies.pop() : null;      // (the last the budget let stand: the lesson stands in its place)
    if (due === 'punch') { const r = this.child(); w.enemies.push(new Crow(r.range(-160, 160), y + gap * 0.55, r.sign(), L.crow, 0, r)); }
    else if (!this.spawnSquirrel(platforms)) { if (stood) w.enemies.push(stood); return 0; }
    this.tipNext = y + L.every;
    return stood ? 0 : 1;
  }

  // A squirrel on a healthy branch of this row, somewhere along it. Only
  // normal and long branches have room for a patrol; long ones first.
  spawnSquirrel(platforms) {
    const r = this.rng;
    const branch = platforms.find((p) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && p.len === 'long')
      || platforms.find((p) => (p.kind === 'branchL' || p.kind === 'branchR') && !p.dry && p.len === 'normal');
    if (!branch) return null;
    const T = this.tierOf(branch.y);
    const sq = new Squirrel(branch, r.range(-60, 60), r.range(95, 150), clamp((T.index - 1.5) / 2.5, 0.3, 1), this.child());
    this.world.enemies.push(sq);
    return sq;
  }

  // A guard in one of the windows near this row. The windows are fixed per
  // height (windows.js), so the roll is only whether one of them is manned;
  // it runs on the tower stream so the geometry is the same with or
  // without him. A window a balcony covers or that already has a guard is
  // out.
  // Inside the tower his windows are the hatches in the pillars (pillars.js):
  // he thrusts from the pillar over the ledges, so his pike is a little
  // longer there (a ledge's tip stays out of reach).
  spawnGrabber(y, arrivalCam) {
    const rt = this.rngTower;
    const inside = this.place.inside;
    const lyRow = inside ? y : Platform.worldToLayer(y, PARALLAX_TOWER, arrivalCam);
    const taken = this.world.enemies.filter((e) => e.kind === 'grabber');
    const cover = this.world.platforms.filter((p) => (inside ? hasDoor(p) : p.kind === 'balcony' || p.kind === 'gate'));
    // (in the endless tower's flow, outside: no window over a rest's floor, where a door or her balcony may stand
    // and he waits; with the table's fuller rows a guard stood over a door's floor in one climb of twelve)
    const up = this.flow && !inside ? Math.min(420, PACE_CYCLE - PACE_BREATHER - 150 - ((this.legs ? outAt(y) : y) % PACE_CYCLE)) : 420;
    if (up < 0) return null;
    const free = (inside ? hatchesBetween(lyRow - 60, lyRow + 420, cover) : windowsBetween(lyRow - 60, lyRow + up, cover)).filter((w) => !taken.some((e) => e.win.i === w.i && e.win.side === w.side));
    if (!free.length) return null;
    const T = this.tierOf(y);
    const gr = new Grabber(rt.pick(free), this.child(rt), (inside ? 165 : 130) + 30 * clamp((T.index - 2.5) / 2.5, 0, 1), this.world.cam.y);
    this.world.enemies.push(gr);
    return gr;
  }

  makeRow() {
    if (this.spell && this.endNext !== 'bower') return this.makeSpellRow();      // (the witch's spell: its sub-stage's own rows, spells.js)
    const r = this.rng;
    const T = this.tierOf(this.nextY);
    const y = this.nextY;
    // A stage (stages.js): this row is the door over its last floor (`doorRow`), or its end is due (`due`: the floor is
    // the first row from its last height on that nothing else has a claim to), or it is so close to its end that
    // nothing long is begun any more (`late`: no braid cut, no dark, no flock).
    // A room behind a door of the endless tower (flow.js `visit`) ends as a stage does: `vis` is the room he is in.
    const st = this.stage;
    const vis = !st && this.visit && FLOW.visit && this.flow && this.place.inside ? this.visit : null;
    // The endless tower's top (flow.js `top`): Rapunzel's balcony is due (`tp`: its plan, outside), and stands as a
    // tower's does, over a floor across the width (`topRow`, below) with no row above it.
    const tp = !st && !vis ? this.topPlan() : null;
    // The endless tower's legs (flow.js `legs`): the stretch outside this row is in, and what stands over its rest's
    // floor: her balcony over the leg's last, a door into a room where the leg's row says so (`inRow`, below).
    // What a stretch has over its rest's floor is owed from its first row on (`legOwed`), and is built over that
    // floor; where a flock's or a braid cut's plan was still open all through the rest (the level builds a picture and
    // a half ahead of him, and such a plan is done only when he has passed it) there was no floor: then it is `overdue`
    // and stands over the next row that nothing else has a claim to. (Measured before this: in 8 of 40 climbs of a good
    // bot a door or a balcony of hers was missing.)
    const LG = !st && !vis && !this.place.inside && this.legs ? this.legAt(y) : null;
    if (LG && this.fromDue.length) this.stepFrom(y);      // (what comes in with this stretch of the climb outside is due from here: planFrom)
    while (LG && this.legSeen < LG.s) { const k = ++this.legSeen, w = k === LG.s ? LG.what : this.legWhat(k); if (w) this.legOwed.push({ s: k, what: w }); }
    const owe = LG ? this.legOwed[0] || null : null, overdue = !!owe && LG.s > owe.s;
    const din = LG ? this.doorIn : null;      // (the leg's door that is being built: its floor stands, this row is the door)
    const doorRow = st || vis || tp || din ? this.endNext : null;
    this.endNext = null;
    const near = (!!tp && !tp.end && (LG ? !!owe && owe.what === 'top' && (overdue || y >= LG.restY - FLOW.top.late) : y >= tp.due - FLOW.top.late))      // (her balcony is due or nearly: nothing long is begun, and no door stands)
      || (!!owe && owe.what === 'door' && (overdue || y >= LG.restY - FLOW.legs.far));                                                                  // (and so under a leg's door)
    const due = !!st && !st.end && !doorRow && y >= st.to, late = (!!st && y >= st.to - 1500) || (!!vis && y >= vis.due - FLOW.visit.late) || near;
    // A passage laid by hand (figures.js): it takes this row's place and the next twenty metres'.
    const figure = !st && !vis && !doorRow && !near ? this.figureDue(y) : null;
    if (figure) return this.layFigure(figure, y);
    // Plan a braid cut: never in a stretch that starts or ends in a breather.
    if (!late && !this.cutPlan && !this.flockPlan && !this.flockNext && y >= this.nextCutY && this.zoneMul(y, 'scissors') > 0 && !this.pacingAt(y).breather && !this.pacingAt(y + CUT_AHEAD + CUT_MARGIN).breather) {
      this.cutPlan = { from: y, yc: y + CUT_AHEAD, until: y + CUT_AHEAD + CUT_MARGIN, fired: false };
    }
    const P0 = this.pacingAt(y);
    // Plan a dark stretch from this row up (inside), never around a swarm's floors.
    if (!late && this.place.inside && y >= this.nextDarkY && !this.flockPlan && !this.flockNext) {
      const len = this.rngDark.range(DARK_LEN[0], DARK_LEN[1]);
      this.darks = this.darks.filter((d) => d.to > y - 6000);
      this.darks.push({ from: y, to: y + len, said: false });
      this.nextDarkY = y + len + this.rngDark.range(DARK_EVERY[0], DARK_EVERY[1]);
    }
    const dark = this.place.inside && this.inDark(y);
    // A flock: this row is the floor under it ('below'), or the one over it ('above').
    let flockRow = null;
    if (this.flockNext) { flockRow = 'above'; this.flockNext = false; }
    else if (!late && !doorRow && !this.flockPlan && !this.cutPlan && y >= this.nextFlockY && this.zoneMul(y, 'flock') > 0 && !P0.breather && !this.pacingAt(y + FLOCK_GAP).breather && !dark && !this.inDark(y + FLOCK_GAP)) flockRow = 'below';
    // A stage's last floor: across the whole width, like a flock's.
    const endRow = due && !flockRow && !this.flockPlan && !this.cutPlan && !dark;
    // A gate: its landing on one side, a healthy branch on the other.
    const gateRow = !flockRow && !this.flockPlan && !this.cutPlan && !dark && y >= this.nextGateY && !near && !doorRow;
    // A golden door: the same row as a gate's, on its own plan.
    const hearth = y >= this.nextChimneyY;      // (a fireplace, the way into the chimney: a golden door's row, not on its plan)
    if (vis && y >= this.nextVaultY && y + VAULT.rise + 600 >= vis.due) this.nextVaultY = Infinity;      // (a room behind a door: no golden door so late that the treasury would let him out above the room's end)
    const vaultRow = !gateRow && !flockRow && !endRow && !doorRow && !this.flockPlan && !this.cutPlan && !dark && this.place.inside && (hearth || y >= this.nextVaultY);
    // The rest's floor (the endless tower's wave, flow.js `wave`): a stretch's rest begins with a floor across the
    // width, the first of its rows that nothing else has a claim to. What lies on it is said when it comes into
    // the picture (world.js giveRest): a heart if he is missing one, else a lantern.
    const V = this.flow ? FLOW.wave : null, stretch = this.stretchAt(y).id;
    const restRow = !!V && V.floor && !!P0.breather && this.restFloor !== stretch && !flockRow && !this.flockPlan && !this.cutPlan && !gateRow && !vaultRow;
    // A room's last floor: the rest's floor that is due (without the waves, or should that rest have gone by
    // without one, the first row from there on that nothing else has a claim to). The door stands over it.
    const outRow = !!vis && !vis.end && !doorRow && y >= vis.due && !flockRow && !this.flockPlan && !this.cutPlan && !gateRow && !vaultRow && (restRow || !(V && V.floor) || y >= vis.due + PACE_BREATHER);
    // The floor under Rapunzel's balcony in the endless tower: the first rest's floor from the height she is due at
    // (without the waves: the first row of a rest that nothing else has a claim to). Her gift is hers to give.
    // (in legs: the leg's last rest's floor, whatever the height)
    const free = !flockRow && !this.flockPlan && !this.cutPlan && !gateRow && !vaultRow;      // (a row that nothing else has a claim to)
    const topRow = !!tp && !tp.end && !doorRow && (LG ? !!owe && owe.what === 'top' && (restRow || (overdue && free)) : y >= tp.due && (restRow || (!(V && V.floor) && !!P0.breather && !flockRow && !this.flockPlan && !this.cutPlan && !vaultRow)));
    // The floor under a leg's door (flow.js `legs`): the rest's floor of a stretch after which the leg's row has a
    // door. It stands over this floor as a room's door out does, and there is no way on but through it.
    const inRow = !!owe && owe.what === 'door' && (restRow || (overdue && free)) && !doorRow && !this.doorIn;
    const solid = !!flockRow || endRow || restRow || outRow || topRow || inRow;      // this row is a floor
    const P = solid || doorRow || gateRow || vaultRow ? { ...P0, dry: 0, short: 0, enemy: 0 }      // a flock's floors, a gate's row, a stage's end: nothing crumbles, nothing small, nobody on them
      : dark ? { ...P0, dry: 0, short: 0, enemy: P0.enemy * 0.7, lantern: P0.lantern * 2.2 }   // in the dark: nothing crumbles, nothing small, fewer creatures, more lanterns
      : this.inCut(y) ? { ...P0, dry: 0 } : P0;                      // no crumbling branch where the ribbons will go
    let layout = doorRow || this.nextLayout || this.pickLayout(T, y);
    if (this.inCut(y) && braidOnly(layout)) layout = this.pickLayout(T, y);   // chosen before the plan existed
    if (solid) layout = floorLayout(y, this.place);
    if (gateRow) { layout = gateLayout(y, this.place, this.rngGates.chance(0.5)); this.nextGateY = y + this.rngGates.range(GATE_EVERY[0], GATE_EVERY[1]); this.nextVaultY = Math.max(this.nextVaultY, y + 1500); }
    if (vaultRow && hearth) {
      layout = 'vaultL+branchR'; this.hearthNext = true;
      this.nextChimneyY = Infinity;
      this.nextVaultY = Math.max(this.nextVaultY, y + 1500);
      this.nextGateY = Math.max(this.nextGateY, y + 1500);
    } else if (vaultRow) {
      layout = this.rngVault.chance(0.5) ? 'vaultL+branchR' : 'branchL+vaultR';
      this.nextVaultY = y + VAULT.rise + this.rngVault.range(VAULT_EVERY[0], VAULT_EVERY[1]);
      this.nextGateY = Math.max(this.nextGateY, y + 1500);        // two doors are not side by side
    }
    // the net: the row on its mark has a ribbon in the middle (a floor is a net of its own)
    if (solid) this.netY = y + NET;
    else if (!doorRow && !gateRow && !vaultRow && y >= this.netY - 1) {
      // (where there are fewer branches, thinAt, it is the ribbon alone, if a bounce off the row below gets him over it)
      layout = this.thinAt(y) && since('alone', y) && !this.inCut(y) && y - this.prevRowY <= this.prevRowCap && !layout.split('+').some((k) => MIDDLE.includes(k)) ? 'ribbon' : this.netLayout(layout);
      this.netY = y + NET;
    }
    this.nextLayout = null;
    const kinds = layout.split('+');
    const front = kinds.some((k) => k !== 'ribbon' && k !== 'bow' && !k.startsWith('balcony'));
    if (kinds.some((k) => k.startsWith('balcony') || k.startsWith('gallery') || k.startsWith('stairs'))) this.lastBalconyRow = this.rowIndex;
    const stairs = kinds[0].startsWith('stairs');
    // Ribbons live on the slower tower layer. Their layer height is chosen so
    // that they are exactly at `y` in the prince's plane at the moment he
    // arrives, i.e. with the camera where it will be after bouncing off the
    // previous row (view bottom = previous apex - player offset). The camera
    // only ever climbs, so the model keeps the highest value so far (a bow
    // spring lifts it well above the rows that follow).
    this.modelCam = Math.max(this.modelCam, this.prevRowY + this.prevRowApex - CAMERA_PLAYER_OFFSET);
    const arrivalCam = this.modelCam;
    const platforms = [];
    const canBeDry = kinds.length > 1 || (y - this.lastSafeY) + T.gap[1] * BEAT <= SAFE_GAP;
    let safe = false;
    for (const slot of kinds) {
      if (stairs) {
        // Four treads rising toward this side's pillar, the top one at its
        // face under a door. The row's height is the lowest tread's (the
        // one furthest into the room); the next row is measured from the
        // top one (below).
        const side = slot[6], sd = side === 'L' ? -1 : 1;
        for (let j = 0; j < STAIR.steps; j++) {
          const tread = new Platform('step', y + j * STAIR.rise, { side, x: sd * (284 - STAIR.run / 2 - STAIR.run * (STAIR.steps - 1 - j)) });
          tread.flight = j === 0;
          tread.door = j === STAIR.steps - 1;
          platforms.push(tread);
        }
        safe = true;
        continue;
      }
      const opts = {};
      let kind = slot;
      if (slot.startsWith('cloud') && !solid && !gateRow && r.chance(0.6 * lanternAmount(y))) {      // (the cloud opposite a gate is a cloud, and stays where it is)
        // from sunset on, a cloud slot often holds a sky lantern instead
        kind = 'skyLantern';
        const lane = slot[5];
        opts.x = lane === 'L' ? -190 + r.range(-40, 40) : lane === 'R' ? 190 + r.range(-40, 40) : r.range(-60, 60);
        opts.phase = r.range(0, 6.28);
        opts.variant = r.chance(0.75) ? 0 : 1;
      } else if (slot.startsWith('cloud')) {
        kind = 'cloud';
        const lane = slot[5];
        opts.phase = r.range(0, 6.28);
        opts.variant = r.int(0, 1);
        // sizes follow the branch logic: small ones are the aim test (never in
        // a breather), wide ones the relief
        if (solid) opts.size = 'wide';                    // three wide clouds make a floor
        else if (r.chance(T.cloudSmall * P.short)) opts.size = 'small';
        else if (r.chance(T.cloudWide * P.long)) opts.size = 'wide';
        // lanes: a wide cloud sits a little further in so it stays on screen
        const laneX = opts.size === 'wide' ? 160 : 190, jitter = opts.size === 'wide' ? 20 : 40;
        opts.x = lane === 'L' ? -laneX + r.range(-jitter, jitter) : lane === 'R' ? laneX + r.range(-jitter, jitter) : r.range(-60, 60);
        opts.cloud = 'thick';
        // wispy follows the dry-branch rules; a cloud drifts or is wispy, not
        // both; a storm cloud is thick, not small and never alone in its row
        if (solid) { /* a floor: thick, where it is */ }
        else if (canBeDry && opts.size !== 'small' && r.chance(T.dry * P.dry)) opts.dry = true;
        else if (!gateRow && opts.size !== 'wide' && r.chance(T.drift * (P.breather ? 0.6 : 1))) {
          // patrol around the lane centre; the swing keeps the cloud fully on screen
          opts.cloud = 'drift';
          opts.x = lane === 'L' ? -150 : lane === 'R' ? 150 : 0;
          const half = CLOUD_SIZE[opts.size || 'normal'].box / 2;
          opts.drift = { amp: Math.min(r.range(90, 140), 370 - Math.abs(opts.x) - half), omega: r.range(0.5, 0.75) * (P.breather ? 0.7 : 1), phase: r.range(0, 6.28) };
        }
        else if (kinds.length > 1 && opts.size !== 'small' && lane !== this.updraftLane && r.chance(T.storm * P.enemy * this.zoneMul(y, 'storm'))) opts.cloud = 'storm';
      }
      if (slot === 'balconyL' || slot === 'balconyR') {
        kind = 'balcony';
        opts.side = slot[7];
        opts.x = opts.side === 'L' ? -210 : 210;
        // stone, wooden, flowered, ivy; the dilapidated one is fragile
        opts.variant = r.weighted([[0, 3], [1, 3], [2, 2], [3, 2]]);
        if (canBeDry && r.chance(T.dry * P.dry)) { opts.dry = true; opts.variant = 4; }
      }
      if (slot === 'chandelier' && dark) opts.unlit = true;                                    // its candles are out until he lands on it
      if (slot === 'bell' && this.zone(y).name === 'the library') kind = 'tome';      // the library's spring is a chained book
      if (slot === 'gateL' || slot === 'gateR') {
        kind = 'gate';
        opts.side = slot[4];
        opts.x = opts.side === 'L' ? -GATE_X : GATE_X;
      }
      if (slot === 'bower') opts.x = 0;
      if (slot === 'vaultL' || slot === 'vaultR') {
        // a gate in gold: it leads into the treasury
        kind = 'gate';
        opts.gold = 'in';
        if (this.hearthNext) { opts.chimney = true; this.hearthNext = false; }      // not gold: a fireplace
        opts.side = slot[5];
        opts.x = opts.side === 'L' ? -GATE_X : GATE_X;
      }
      if (slot === 'galleryL' || slot === 'galleryR') {
        kind = 'gallery';
        opts.side = slot[7];
        opts.x = opts.side === 'L' ? -GALLERY_X : GALLERY_X;
        opts.variant = r.int(0, 1);
      }
      if (kind === 'branchL' || kind === 'branchR') {
        const len = solid ? 'long' : this.pickLen(T, P, y, kinds);   // a floor: two long branches that meet
        opts.len = len;
        if (len === 'normal' || len === 'long') {          // stubs and short branches are never dry
          if (canBeDry && r.chance(T.dry * P.dry)) opts.dry = true;
          opts.lenScale = solid ? 1.08 : r.range(0.88, 1.12);
        }
        opts.variant = len === 'stub' ? r.int(0, 1) : r.int(0, 5);
        opts.style = this.place.inside ? STONE_STYLE : treeStyleIndexAt(y);   // inside they are stone ledges
        opts.tint = r.pick([null, null, '#f2ece4', '#e4ddd2', '#d8d4cc', '#e8e0d0']);
      }
      const py = y + (kinds.length > 1 ? r.int(-16, 16) : 0);
      // (a stage's door is met with the camera resting on the floor under it, not where the climb would have taken it)
      if (kind === 'ribbon' || kind === 'bow' || kind === 'balcony' || kind === 'gate' || kind === 'bower') opts.ly = Platform.worldToLayer(py, Platform.layerFactor(kind), doorRow ? (st ? st.floorY - this.route.floorShown : vis ? vis.floorY - FLOW.visit.shown : din && doorRow !== 'bower' ? din.floorY - FLOW.visit.shown : tp.floorY - FLOW.top.shown) : arrivalCam);
      const p = new Platform(kind, py, opts);
      platforms.push(p);
      if (p.cloud === 'storm') this.world.enemies.push(new Lightning(p, this.child()));
      if (!opts.dry) safe = true;
    }
    if (!safe && kinds.length === 1 && (y - this.lastSafeY) + T.gap[1] * BEAT > SAFE_GAP) {
      // Reachability: a lone dry branch needs a reachable follow-up row.
      platforms[0].dry = false; safe = true;
    }
    for (const p of platforms) this.world.platforms.push(p);
    if (doorRow) {
      // The stage ends here: its door (at a tower's top, Rapunzel's balcony), and no row above it. (The world keeps
      // the camera on the floor below until he has gone through.)
      // (a room behind a door of the endless tower ends so too: its door leads out, `leave`)
      // (and the endless tower's top: Rapunzel's balcony, flow.js `top`; the witch makes the tower higher, passTop)
      if (st) { platforms[0].exit = !st.top; st.end = { floorY: st.floorY, door: platforms[0], top: !!st.top }; }
      else if (vis) { platforms[0].leave = true; vis.end = { floorY: vis.floorY, door: platforms[0] }; }
      else if (din && doorRow !== 'bower') din.end = { floorY: din.floorY, door: platforms[0], said: false };      // (a leg's door, flow.js `legs`: into a room)
      else tp.end = { floorY: tp.floorY, door: platforms[0], said: false };
      this.lastSafeY = y; this.nextY = Infinity; this.rowIndex++;
      if (st) this.world.onStageEnd(st); else if (vis) this.world.onVisitEnd(vis); else if (din && doorRow !== 'bower') this.world.onDoorEnd(din); else this.world.onTopEnd(tp);
      return;
    }
    // A gallery's door covers the pillar where it stands: a pike guard who
    // was given a hatch there (from a row below) has no hatch any more.
    if (platforms.some(hasDoor)) {
      const galleries = this.world.platforms.filter(hasDoor);
      for (const e of this.world.enemies) if (e.kind === 'grabber' && e.win.f === 1 && pillarTile(e.win.i, e.win.side, galleries) !== HATCH) e.alive = false;
      for (const e of this.world.enemies) if (e.kind === 'cuckoo' && !this.clockFits(e.platform)) e.alive = false;      // (and a cuckoo clock no pillar to hang on)
    }
    if (safe) this.lastSafeY = y;
    if (restRow) {
      this.restFloor = stretch; this.restFloorY = y;
      for (const p of platforms) p.rest = true;
      // (`mid`: a room's floor half way, not its last: no lantern on it, flow.js `lantern`)
      if (!topRow) this.gifts.push({ x: this.rngHearts.sign() * this.rngHearts.range(V.gift[0], V.gift[1]), y, mid: !!vis && !outRow });
    }
    if (topRow) for (const p of platforms) p.under = true;      // (the floor under her balcony: where he is set down again, world.js passTop)

    // --- enemies -----------------------------------------------------------
    let gapMin = T.gap[0] * BEAT * P.gap, gapMax = T.gap[1] * BEAT * P.gap;
    const thin = !P.breather && this.thinAt(y);      // (fewer branches: the rows further apart)
    if (thin) { gapMin = Math.max(gapMin, Math.min(gapMin * thin.gap, thin.lo)); gapMax = Math.max(gapMax, Math.min(gapMax * thin.gap, thin.hi)); }
    if (!safe) gapMax = Math.min(gapMax, SAFE_GAP - (y - this.lastSafeY));
    // Decide the next row's layout now: from a front-plane row up to a row
    // that only has tower-layer platforms the effective gap grows while the
    // camera climbs, so that gap is kept short.
    const nextLayout = this.pickLayout(this.tierOf(y + gapMin), y + gapMin, this.rowIndex + 1);
    const nextTowerOnly = nextLayout.split('+').every((k) => k === 'ribbon' || k === 'bow' || k.startsWith('balcony'));
    if (front && nextTowerOnly) gapMax = Math.min(gapMax, platforms.some((p) => p.dry) ? LAYER_GAP_CAP_DRY : LAYER_GAP_CAP);
    gapMax = Math.max(gapMax, gapMin);
    let gap = aimGap(this.netY - y, gapMin, gapMax, r);      // (the net's mark: aimed at)
    this.nextLayout = nextLayout;
    if (stairs) {
      // from the lowest tread the next row is still within one bounce; from the top one it is close
      // (aimed at the net's mark too, where a gap of that kind can be)
      const up = (STAIR.steps - 1) * STAIR.rise, R = this.netY - y - up;
      gap = up + (R >= 170 && R <= 300 ? R : R >= 170 + 0.75 * gapMin ? r.range(170, Math.min(300, R - 0.75 * gapMin)) : r.range(170, 300));
      // a sun over each tread shows the way up
      if (r.chance(0.7)) for (const p of platforms) if (p.kind === 'step') this.world.pickups.push(new Sun(p.x, p.y + 96, r));
    }
    if (flockRow === 'below') {
      gap = FLOCK_GAP;
      this.nextLayout = floorLayout(y + gap, this.place);
      this.flockNext = true;
      this.flockPlan = { from: y, to: y + gap, y: y + FLOCK_BAND, fired: false, span: Math.min(-Math.min(...platforms.map((p) => p.left)), Math.max(...platforms.map((p) => p.right))) };   // how far the floor reaches: its shorter side
      // the boost it takes, for certain: two lanterns that do not drift away
      // (in the endless tower one, flow.js `lantern`: on the side a roll says)
      const LF = this.flow && FLOW.lantern ? FLOW.lantern.flock : 2;
      for (const lx of LF >= 2 ? [-170, 170] : [this.rngFauna.sign() * 170]) { const l = new Lantern(lx, y + 96, this.rngFauna); l.vy = 0; this.world.pickups.push(l); }
    }
    // Updrafts (sky only): a column under the next row's first lane, from
    // just above this row to just below the next; more in breathers.
    this.updraftLane = null;
    const nextSlot = nextLayout.split('+')[0];
    if (this.place.sky && cloudAmount(y) >= 1 && !solid && nextSlot.startsWith('cloud') && r.chance(T.updraft * (P.breather ? 1.6 : 1))) {
      const lane = nextSlot[5];
      const ux = lane === 'L' ? -190 : lane === 'R' ? 190 : 0;
      this.world.spawnUpdraft(ux, y + 60, y + gap - 90);
      this.updraftLane = lane;
    }
    if (endRow) {
      // the door stands over this floor, on one side or the other, an easy jump up
      gap = this.route.doorGap;
      this.nextLayout = null;
      st.floorY = y;
      if (st.top) {
        // a tower's last stage: Rapunzel's balcony stands over it, in the middle, where the wall's last tile ends
        // under the roof (so the jump up is a little more or less than to a door)
        const f = Platform.layerFactor('bower'), rest = y - this.route.floorShown, B = this.route.topBelow;
        const ly = Platform.worldToLayer(y + gap, f, rest);
        gap += Math.round((ly + B) / TILE_H) * TILE_H - B - ly;
        this.endNext = 'bower';
      } else this.endNext = this.rngGates.chance(0.5) ? 'gateL' : 'gateR';
    } else if (outRow) {
      // a room's last floor: its door out over it, as a stage's
      gap = FLOW.visit.doorGap;
      this.nextLayout = null;
      vis.floorY = y;
      this.endNext = this.rngVisit.chance(0.5) ? 'gateL' : 'gateR';
    } else if (inRow) {
      // a leg's door: over this floor, at one side or the other, as a room's door out
      gap = FLOW.visit.doorGap;
      this.nextLayout = null;
      this.doorIn = { s: owe.s, floorY: y, end: null };
      this.legOwed.shift();
      this.endNext = this.rngVisit.chance(0.5) ? 'gateL' : 'gateR';
    } else if (topRow) {
      // the endless tower's top: her balcony over this floor, in the middle, as at a tower's
      gap = FLOW.top.doorGap;
      this.nextLayout = null;
      tp.floorY = y;
      if (LG) this.legOwed.shift();
      const f = Platform.layerFactor('bower'), rest = y - FLOW.top.shown, B = STAGES.topBelow;
      const ly = Platform.worldToLayer(y + gap, f, rest);
      gap += Math.round((ly + B) / TILE_H) * TILE_H - B - ly;
      this.endNext = 'bower';
    }
    const bounceVy = kinds.includes('bow') || kinds.includes('bell') ? SPRING_VY : platforms.every((p) => p.dry) ? WEAK_JUMP_VY : JUMP_VY;
    this.prevRowY = y; this.prevRowApex = bounceVy * bounceVy / (2 * GRAVITY);
    this.prevRowCap = platforms.some((p) => p.dry) ? LAYER_GAP_CAP_DRY : LAYER_GAP_CAP;

    const n0 = this.world.enemies.length;      // (from here on: this row's creatures, the endless tower's candidates)
    if (y > 2200 && r.chance(this.chanceOf(y, 'crow', T.crow * P.enemy))) {
      const dir = r.sign();
      const cy = y + gap * r.range(0.4, 0.7);
      const cx = r.range(-W / 2, W / 2);
      const track = clamp((T.index - 1.5) / 2.5, 0, 1);
      this.world.enemies.push(new Crow(cx, cy, dir, r.range(T.crowSpeed[0], T.crowSpeed[1]), track, this.child()));
    }
    // The witch's apprentice crosses between this row and the next, if she is due (APPRENTICE_EVERY).
    const am = this.place.witch && y >= this.nextApprenticeY && !P.breather && !P.intro && !solid && !this.flockPlan ? this.zoneMul(y, 'apprentice') : 0;      // (nor in a stretch's quiet beginning, flow.js `wave`)
    if (am > 0) {
      const ra = this.rngApprentice;
      this.world.enemies.push(new Apprentice(y + gap * ra.range(0.45, 0.65), ra.sign(), cloudAmount(y) < 0.5, this.child(ra)));
      this.nextApprenticeY = y + ra.range(APPRENTICE_EVERY[0], APPRENTICE_EVERY[1]) / am;
    }
    // A will-o'-the-wisp between this row and the next: in the deep forest's mist, and inside where the lights are out.
    if (!solid && this.rngWisp.chance(this.place.inside ? (dark ? WISP_DARK : 0) : this.chanceOf(y, 'wisp', T.crow * WISP_SHARE * P.enemy))) {
      const rw = this.rngWisp;
      this.world.enemies.push(new Wisp(rw.range(-200, 200), y + gap * rw.range(0.4, 0.65), clamp((T.index - 2) / 2.5, 0, 1), this.child(rw)));
    }
    // The ghost is the inside's crow: the same tier chance, half the pace.
    if (this.place.inside && y > 2200 && this.rngFauna.chance(this.chanceOf(y, 'ghost', T.crow * P.enemy))) {
      const rf = this.rngFauna;
      this.world.enemies.push(new Ghost(rf.range(-220, 220), y + gap * rf.range(0.4, 0.7), rf.sign(), rf.range(T.crowSpeed[0], T.crowSpeed[1]) * 0.45, clamp((T.index - 2) / 2.5, 0, 1), this.child(rf)));
    }
    if (y > 6500 && r.chance(this.chanceOf(y, 'spider', T.spider * P.enemy))) {
      const branch = platforms.find((p) => p.kind === 'branchL' || p.kind === 'branchR');
      if (branch) {
        const sx = branch.x + r.range(-50, 50);
        const lunge = clamp((T.index - 2) / 2, 0, 1);
        this.world.enemies.push(new Spider(sx, y - 28, 50, r.range(180, 300), r.range(1.4, 2.4), lunge, this.child()));
      }
    }

    if (r.chance(this.chanceOf(y, 'squirrel', T.squirrel * P.enemy))) this.spawnSquirrel(platforms);
    // Bats roll on their own stream, so the rows are the same with and without them.
    if (this.rngFauna.chance(this.chanceOf(y, 'bat', T.bat * P.enemy))) this.spawnBat(platforms);
    // Webs (inside only, from 65 m as the spiders outside): the spider's tier chance.
    if (this.place.inside && y > 6500 && this.rngFauna.chance(this.chanceOf(y, 'web', T.spider * P.enemy))) this.spawnWeb(platforms);
    // The witch's cat (inside only): the squirrel's tier chance, on the ledges as the squirrel is on the branches.
    if (this.place.inside && this.rngFauna.chance(this.chanceOf(y, 'cat', T.squirrel * P.enemy))) this.spawnCat(platforms);
    // The hedgehog (outside only), after those who were on the branches before him.
    if (!this.place.inside && this.rngHog.chance(this.chanceOf(y, 'hedgehog', T.squirrel * HOG_SHARE * P.enemy))) this.spawnHedgehog(platforms);
    if (this.rngTower.chance(this.chanceOf(y, 'grabber', T.grabber * P.enemy))) this.spawnGrabber(y, arrivalCam);
    // The living gargoyle (outside only), where the wall has a place for him.
    if (!this.place.inside && this.rngGarg.chance(this.chanceOf(y, 'gargoyle', GARG_SHARE * P.enemy) * (1 + GARG_NIGHT * nightAlpha(y)))) this.spawnGargoyle(y, arrivalCam);
    // A room's own (residents, below). In the endless tower they come after the budget has said who stands,
    // so that nobody who does not stand has taken their ledge, and the budget pays for them afterwards.
    if (!this.flow) this.residents(y, platforms, solid, P);
    // One thing per balcony (inside: per gallery), never on a dilapidated one: a guard, or a flowerpot.
    for (const p of platforms) {
      if ((p.kind !== 'balcony' && p.kind !== 'gallery') || p.dry) continue;
      if (r.chance(this.chanceOf(y, 'guard', T.guard * P.enemy))) this.world.enemies.push(new Guard(p, this.child()));
      else if (r.chance(this.chanceOf(y, 'pot', T.pot * P.enemy))) this.world.enemies.push(new Flowerpot(p, this.child()));
    }

    // The imp (outside only), after those who had their seats before him.
    if (!this.place.inside && this.rngImp.chance(this.chanceOf(y, 'imp', T.squirrel * IMP_SHARE * P.enemy))) this.spawnImp(platforms);
    // The endless tower's budget says who of them stands (flow.js).
    if (this.flow) {
      this.flowAdmit(y, n0, P, platforms.filter((p) => p.cloud === 'storm').length);
      const own = (!FLOW.heap || this.flowNear.length < FLOW.heap ? this.residents(y, platforms, solid, P) : 0) + this.layTip(y, gap, platforms, n0);      // (a room's own too: not onto a heap; and a first climb's lesson, tips.js)
      for (let i = 0; i < own; i++) this.flowNear.push(y);
      this.bank = Math.max(-1, this.bank - own);
    }
    if (!solid && !gateRow) { this.bendWillow(y, platforms); this.hangLiana(y, platforms); }

    // --- pickups -----------------------------------------------------------
    // A stub is worth aiming for: most carry a small arc of suns.
    const stub = platforms.find((p) => p.len === 'stub');
    if (stub && r.chance(kinds.length > 1 ? 0.7 : 0.4)) {
      for (let i = 0; i < 3; i++) { const t = i - 1; this.world.pickups.push(new Sun(stub.x + t * 44, stub.y + 70 + (1 - t * t) * 30, r)); }
    }
    if (r.chance(Math.min(0.9, T.sun * P.sun))) {
      const n = r.int(3, 5);
      const cx = r.range(-W / 2 + 120, W / 2 - 120);
      const baseY = y + gap * 0.5;
      const arc = [];
      for (let i = 0; i < n; i++) {
        const t = (i / (n - 1)) * 2 - 1;
        arc.push(new Sun(cx + t * 110, baseY + (1 - t * t) * 70, r));
      }
      this.world.pickups.push(...arc);
      // A magpie is after this arc, if one is due (MAGPIE_EVERY).
      const mm = this.place.magpies && y >= this.nextMagpieY && !solid ? this.zoneMul(y, 'magpie') : 0;      // (`solid`: a flock's floor, a stage's last)
      if (mm > 0) {
        const rm = this.rngMagpie;
        this.world.enemies.push(new Magpie(arc, rm.sign(), this.child(rm)));
        this.nextMagpieY = y + rm.range(MAGPIE_EVERY[0], MAGPIE_EVERY[1]) / mm;
      }
    }
    // A lantern likes a long branch: a little likelier there, and it sits on it.
    const longBranch = platforms.find((p) => p.len === 'long' && !p.dry);
    // (in the endless tower by flow.js `lantern`: none on the way, the section's one stands on its rest's floor)
    if (r.chance(T.lantern * P.lantern * (longBranch ? 1.6 : 1) * (this.flow && FLOW.lantern ? FLOW.lantern.rows : 1)) && (!this.world.journey || since('lantern', y))) {      // (none before the boost is his, journey.js)
      this.world.pickups.push(new Lantern(longBranch ? longBranch.x + longBranch.def.dir * 60 : r.range(-W / 2 + 100, W / 2 - 100), y + 80, r));
    }
    // Hearts: a chance once one is missing, and a pity timer that guarantees
    // one before long when the prince is down to his last heart. They roll on
    // their own stream so the geometry does not change with how he plays.
    this.rowsSinceHeart++;
    const hearts = this.world.player.hearts;
    const rh = this.rngHearts;
    const pity = hearts <= 1 && this.rowsSinceHeart > 8;
    const byChance = !V || !V.floor || V.hearts;      // (the endless tower's wave: a heart lies on the rest's floor, and none comes by chance)
    if (pity || (byChance && this.rowsSinceHeart > 12 && hearts < 3 && rh.chance(0.25))) {
      this.world.pickups.push(new Heart(rh.range(-200, 200), y + gap * 0.5, rh));
      this.rowsSinceHeart = 0;
    }

    // A power-up between this row and the next, where the climb passes anyway.
    if (y >= this.nextPowerY) {
      const rp = this.rngPower;
      const kind = this.pickPower(y, P0);
      if (kind) {
        this.world.pickups.push(new PowerUp(kind, rp.range(-190, 190), y + gap * 0.5, rp));
        this.lastPower = kind;
        this.nextPowerY = y + rp.range(POWER_EVERY[0], POWER_EVERY[1]);
      }
    }

    this.nextY = y + gap;
    this.rowIndex++;
  }
}
