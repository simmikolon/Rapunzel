import { clamp } from './util.js';

// The tower in stages (a trial, docs/DESIGN.md): the climb is not one endless
// stretch in one place but a row of stretches with a start and an end. A
// stage is climbed in one place (places.js); it ends at a floor across the
// whole width with a door above it and nothing above that, so the only way
// on is through the door, which leads to the next stage in the other place.
// Between its start and its end a stage is the generator's rows as ever
// (level.js).
//
// This file is where the stages are written down: THEMES says what each kind
// of stage is, STAGES.towers in which order they come.
//
// The stages are gathered into towers (docs/plans/towers.md). A tower is
// climbed from the lawn to Rapunzel's balcony: its first stage begins on the
// lawn, its last one is outside and ends not at a door but under the roof,
// at her balcony (`top`). When he lands there the witch makes the tower
// higher (finale.js), and the next tower is the same one with more in it:
// the first is one short stretch outside, the second reaches into the deep
// forest, the third has the first door and the hall behind it, and so on.
//
// A theme is a piece of the tower we have, given a face of its own:
//   name    what the stage is called when he comes into it
//   place   'outside' or 'inside'
//   at      the height (m) of the endless tower it is taken from. Everything
//           that depends on the height there comes with it: the zone and so
//           who lives in it (level.js ZONES), the trees, the forest behind,
//           the sky and its light, the floor of the tower inside. A stage is
//           built at that height in the world; the score is counted apart.
//   len     how long it is (m)
//   (`at` 0: the stage begins on the lawn; a tower's first stage does)
//   wall    (outside) what the tower's wall is built of for the whole stage:
//           'stone' (old big stones), 'worn' (crumbling), 'mended' (the
//           masons' site), 'slate' (hung with slates), 'timber' (built in
//           timber, its fields plastered), 'foot' (plain wall over the
//           tower's foot of old stone) or none (the plain bricks)
//   growth  (outside) what grows on it: 'ivy', 'moss', 'briar', 'wisteria'
//           or none.
//           The two make the stage's recipe (towerwall.js): what grows comes
//           and goes over what is built. The first time a theme is climbed
//           it is as written here; when it comes round again (`loop`) the
//           part it leaves open is rolled from the round's seed.
//   roses   (with growth 'briar') the roses' colour: 0 red, 1 white, 2 old rose
//   hung    (outside) what hangs on the wall at every storey, on the side
//           that has no window: 'lanterns' (lit when it is dark), 'torches'
//           (which burn all day), 'banners' (the witch's and the guards',
//           which blow in the wind) or 'niches' (with figures of stone)
//   course  (outside) what runs under every string course: 'arches' (a
//           blind arcade), 'dentils' (teeth), 'checker' or 'tiles' (glazed,
//           blue and gold); none where the course is broken or a beam
//   edge    (outside) what stands out at the wall's edges: 'gargoyles' (a
//           pair at every second string course, which spout when it rains)
//   mark    (outside) landmarks that change the tower's outline, one at
//           every fourth storey: 'rings' (a roofed wooden gallery round
//           the tower), 'oriels' (a little turret on an edge, its window
//           lit when it is dark) or 'both' in turn; 'clocks' (the tower's
//           clock, which shows the time it is), 'turrets' (a stair turret
//           up an edge over three storeys) or 'all' four in turn
//   gloom   (outside) the stage's middle is the dark wood: no light comes
//           through the leaves, the prince carries a lantern, and one sees
//           what has a light of its own (world.js WOOD; for the eye, the
//           stage is built as ever). No theme says so for now: it was
//           found nearly impossible to play as dark as it is
//   room    (inside) the room it is, of those above the belfry (rooms.js:
//           'greenhouse', 'kitchen', 'parlour', 'potions', 'observatory'),
//           whatever
//           the floor at its height. In the endless tower those rooms come
//           only from 550 m on, where it is dusk and then night outside; a
//           stage that names its room takes only the light in the windows
//           and what is seen through them from `at`, so the greenhouse can
//           be climbed by day. Who lives in it and what one stands on are
//           the room's (level.js ZONES_INSIDE).
//   dark    (inside) the lights are out for the whole stage; in the others
//           they stay on
//   vault   (inside) a golden door to the treasury stands in it
//   teach   the stage begins with the first tower's lessons (lessons.js): its
//           lower part is laid by hand, and the rows go on above it
//   gentle  0 to 1: a stage for beginners (stagePacing): so much less crumbles
//           and is small, so many fewer creatures, the rows closer, the
//           branches longer. The first two towers are.
//   weather (outside) the stage's weather (weather.js): 'rain', 'snow' or
//           'golden' (the golden hour); none: clear. 'storm': a storm
//           always comes over this stage (over the others now and then),
//           drawing up after its first part and gone before its end
// How hard a stage is does not come from `at` but from how far he has come
// (level.js tierOf), so a theme can come again later and be harder then.
export const THEMES = {
  // outside
  // (the first two towers are one stretch each, from the lawn to the balcony: roses up to it as in the opening story,
  // then twice as far, into the deep forest)
  glade:     { name: 'the forest floor', place: 'outside', at: 0, len: 60, wall: 'foot', growth: 'briar', roses: 0, gentle: 1, teach: true },
  wood:      { name: 'the deep forest', place: 'outside', at: 0, len: 150, wall: 'foot', growth: 'ivy', hung: 'lanterns', gentle: 0.8 },
  lawn:      { name: 'the forest floor', place: 'outside', at: 0, len: 60, wall: 'foot' },
  roses:     { name: 'the rose wall', place: 'outside', at: 18, len: 95, growth: 'briar', roses: 0, hung: 'niches', course: 'dentils', weather: 'golden' },
  ivy:       { name: 'the ivy wall', place: 'outside', at: 24, len: 95, wall: 'timber', growth: 'ivy', weather: 'rain' },
  deep:      { name: 'the deep forest', place: 'outside', at: 128, len: 105, wall: 'stone', growth: 'moss', hung: 'torches', edge: 'gargoyles', course: 'arches', weather: 'rain' },
  site:      { name: "the masons' site", place: 'outside', at: 256, len: 100, wall: 'mended', mark: 'rings', weather: 'snow' },
  crumbling: { name: 'the crumbling tower', place: 'outside', at: 262, len: 100, wall: 'worn', hung: 'banners', edge: 'gargoyles', weather: 'storm' },
  sky:       { name: 'above the trees', place: 'outside', at: 468, len: 105, wall: 'slate', hung: 'banners', edge: 'gargoyles', mark: 'all', course: 'tiles' },
  night:     { name: 'the night sky', place: 'outside', at: 705, len: 105, wall: 'stone', growth: 'briar', roses: 1, hung: 'lanterns', mark: 'oriels', course: 'checker', weather: 'snow' },
  // (two more of the wall's parts no theme had shown, so that the outside has a stage for every room inside:
  // wisteria on the plain wall among the birches, and the evening, when the sky's lanterns rise)
  wisteria:  { name: 'the wisteria wall', place: 'outside', at: 330, len: 100, growth: 'wisteria', hung: 'lanterns', course: 'arches', mark: 'turrets' },
  evening:   { name: 'the evening sky', place: 'outside', at: 560, len: 100, wall: 'timber', hung: 'torches', mark: 'clocks', course: 'dentils' },
  // inside
  // (a stage stays inside one band of the tower's floors, 0, 120, 250 and 400 m: the floor is its furniture)
  hall:      { name: 'the hall', place: 'inside', at: 4, len: 114, vault: true },
  guards:    { name: 'the guard rooms', place: 'inside', at: 124, len: 100 },
  dark:      { name: 'the dark rooms', place: 'inside', at: 136, len: 95, dark: true },
  library:   { name: 'the library', place: 'inside', at: 254, len: 130, vault: true },
  belfry:    { name: 'the belfry', place: 'inside', at: 404, len: 105 },
  // (the witch's own rooms, each with the light of a height that suits it: the forest's dusk and the oven's fire,
  // the morning through the leaves, the sunset, the night)
  kitchen:     { name: 'the kitchen', place: 'inside', room: 'kitchen', at: 30, len: 100 },
  greenhouse:  { name: 'the greenhouse', place: 'inside', room: 'greenhouse', at: 262, len: 105 },
  potions:     { name: 'the potion room', place: 'inside', room: 'potions', at: 560, len: 105 },
  observatory: { name: 'the observatory', place: 'inside', room: 'observatory', at: 706, len: 110, vault: true },
  // (the light room, panelled in wood, in the evening's gold)
  parlour:     { name: 'the parlour', place: 'inside', room: 'parlour', at: 545, len: 100 },
};

// Whether the towers are in the menu: the switch ENDLESS / TOWERS on the screen behind PLAY (title.js drawTowers,
// main.js setTab). Out since 2026-12-08: the endless climb is the game. The towers are kept as they are, their
// stages, their finale, their checks and what a device has climbed of them, for a visit that asks for them
// (?stages=1, ?tower=3, ?stage=4, the key T): true, and the switch is back.
export const TOWERS = { menu: false };

export const STAGES = {
  // The towers, first to last: each a row of stages from the lawn to the balcony, the places taking turns, the first
  // and the last outside. (The guard rooms come before the dark rooms and the potion room late: their guards and
  // pikes hit a good deal harder the further he has come.) After the last of them the tower goes on growing: the
  // last one's stages again, harder for how far he has come.
  towers: [
    ['glade'],
    ['wood'],
    ['lawn', 'hall', 'deep'],
    ['lawn', 'guards', 'ivy', 'kitchen', 'deep'],
    ['lawn', 'dark', 'ivy', 'parlour', 'site', 'library', 'crumbling'],
    ['lawn', 'hall', 'roses', 'guards', 'deep', 'greenhouse', 'wisteria', 'belfry', 'sky'],
    ['lawn', 'kitchen', 'ivy', 'dark', 'site', 'library', 'crumbling', 'potions', 'evening', 'observatory', 'night'],
  ],
  // what each tower is, in a few words (the towers' screen says it, title.js)
  about: ['the forest floor', 'into the deep forest', 'the first door, the hall', 'guard rooms and the kitchen', 'dark rooms, the library, a storm', 'above the trees', 'into the night'],
  calmAfter: 500,         // nobody waits right behind a door: no creatures for this far into a stage
  calmBefore: 1200,       // and its last stretch is a breather before the door
  doorGap: 270,           // the door's landing this far above the floor at a stage's end: an easy jump
  floorShown: 110,        // the camera stops with that floor this far above the picture's lower edge
  topBelow: 432,          // Rapunzel's balcony: its floor this far below the wall's upper edge (px on the tower's layer; her sill's place in the opening story)
  // Hearts are his health inside a stage; lives are how often he may lose
  // them all (or fall) in a tower. With a life left he goes on from the last
  // door he came through (in a tower's first stage, from the lawn), with all
  // his hearts; with the last one gone the round is over. A new tower begins
  // with all of them. Infinity: he goes on for ever.
  lives: 3,
};

// The stages of tower t (0 is the first), as their themes' keys.
export function towerOf(route, t) { return route.towers[Math.min(t, route.towers.length - 1)]; }

// Stage n of a route (0 is the first): its theme's fields and { n, key, tower,
// first, top, lap, from, to } with `tower` the tower it is in (0 the first),
// `first` and `top` whether it is that tower's first stage (it begins on the
// lawn) and its last (it ends at Rapunzel's balcony), `lap` how often its
// theme was climbed in the towers before, and `from` and `to` the heights in
// the world it is built between.
export function stageAt(route, n) {
  let t = 0, k = n;
  for (let keys = towerOf(route, t); k >= keys.length; keys = towerOf(route, ++t)) k -= keys.length;
  const keys = towerOf(route, t), key = keys[k];
  const T = THEMES[key], from = T.at * 100;
  let lap = 0;                                      // how often this theme was climbed in the towers before
  for (let i = 0; i < t; i++) if (towerOf(route, i).includes(key)) lap++;
  return { ...T, n, key, tower: t, first: k === 0, top: k === keys.length - 1, lap, from, to: from + T.len * 100 };
}
// How high tower t is (m of climb from the lawn to Rapunzel's balcony): its stages' lengths.
export function towerHeight(route, t) { return towerOf(route, t).reduce((a, key) => a + THEMES[key].len, 0); }
// The number of a tower's first stage.
export function firstStageOf(route, t) { let n = 0; for (let i = 0; i < t; i++) n += towerOf(route, i).length; return n; }

// The pacing inside a stage (level.js pacingAt gives the endless game's
// waves): calm right behind the door, then the pressure builds toward the
// end, and the last stretch before the door is a breather: closer rows,
// nothing that crumbles, nobody about, more suns.
export function stagePacing(route, st, y) {
  if (y >= st.to - route.calmBefore) return { breather: true, enemy: 0, dry: 0, short: 0, long: 1.6, gap: 0.85, sun: 1.6, lantern: 1.5 };
  const t = clamp((y - st.from) / Math.max(1, st.to - route.calmBefore - st.from), 0, 1);
  // (a gentle stage, `gentle` 0..1: so much less crumbles and is small, so many fewer creatures, the rows closer, the branches longer)
  const g = st.gentle || 0;
  // (and nobody waits right over the first tower's lessons either: the boost that ends them carries him a way past their last floor)
  return { breather: false, enemy: y < (st.lessons ? st.lessons.top : st.from) + route.calmAfter ? 0 : (0.75 + 0.45 * t) * (1 - 0.6 * g), dry: (0.8 + 0.4 * t) * (1 - g), short: (0.8 + 0.4 * t) * (1 - g), long: 1 + 0.5 * g, gap: 1 - 0.12 * g, sun: 1 + 0.3 * g, lantern: 1 };
}
