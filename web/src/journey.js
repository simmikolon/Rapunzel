// The endless tower's climb: what a height is to the eye, who lives there and what there is to do, stretch by
// stretch. One table, `JOURNEY.woods`, says all of it, so that the game builds up slowly and in one place.
//
// Simon, 2026-12-15, having played the slow build as it was first made (270 m with nothing at all, then a step):
// the first level is done, and suddenly a hundred enemies come, every texture, everything; the balance is off
// from front to back. The game is to build up slowly, and not only in how hard it is: a harmless start (nobody,
// no boost, no power-up, short, so that the player gets used to the steering and is soon with Rapunzel), and the
// forest, the most beautiful place, built up for the eye too and then varied, so that it lasts: not every
// texture of the tower's wall at once, not all the material in the level after her second balcony.
// Measured then (tools/census.mjs, the game as it was): nothing for 270 m and a minute; in the three stretches
// after it the crow, the spider, the squirrel, the bat, the magpie, a door, three power-ups, lanterns, the
// wall's whole wardrobe; behind her second balcony the witch, her apprentice, the wisp, the hedgehog, the imp
// and the flock within 180 m. And the quiet start was where a beginner's bot lost most: 1.8 of its 3 lives in
// those 270 m, by falling, with no boost to catch it.
//
// So the climb is a row of LEVELS, each ending at Rapunzel's balcony, and a level is one to three stretches of
// 90 m (a stretch is the flow's wave: 75 m that build up and a rest of 15 m, level.js PACE_CYCLE). A row of the
// table is a stretch:
//   `lv`      the level it belongs to (1 the first); `top`: Rapunzel's balcony stands over its rest's floor, the
//             level's end; `game`: one of the witch's games is cast at the balcony under it and its sub-stage
//             takes these rows' place (spells.js; where none is cast, at a visit without them, the rows are
//             played as they stand here)
//   `at`      the height its sky and its light are taken from, of the tower as it was (background.js SKY, LIGHT)
//   `trees`   its trunks and branches (art/trees.js: 0 oak, 1 mossy giant); `dress`: how much grows on the
//             trunks (moss, fungus, burls, creepers, lianas; 0 bare bark)
//   `fog`, `leaves`, `canopy`, `lights`, `shafts`, `life`
//             its air (atmosphere.js, lights.js): mist; falling leaves; the canopy's shade with its boughs,
//             birds and owls; strings of lights between the trees; sunbeams; butterflies and fireflies
//   `n`       how many creatures it has to 100 m of climb (the flow's budget, flow.js: its line is this table's)
//   `hard`    the height of old its rows are built as, at its foot (level.js TIERS: how far apart the rows are,
//             how fast a crow flies, how keen a creature is; it goes over into the next row's along the stretch)
//   `mul`     who lives in it (level.js: a zone's multipliers; what is not named counts as 1, so nobody is at
//             home who is not wanted)
//   `debut`   who comes into the tower in it, as its lead (flow.js): one new creature to a stretch at the most
//   `weather` how likely rain and the golden hour are in it (weather.js)
//   `wall`    what the tower's wall is like there (towerwall.js: `fixed` one recipe that is not rolled, or the
//             weights of its skins and growths; `hung`, `course`, `edge`, `marks`: what hangs on it, runs under
//             its courses, stands out at its edges, its landmarks, each a band of its own or false for none;
//             `bare`: none of those four)
//   `dark`    how dark it is, where it is the dark wood (world.js WOOD)
// and `JOURNEY.from` says from which stretch on a thing is there at all (the boost, a lantern, short and
// crumbling branches, each power-up, the magpie, a door, the witch): one new thing to a stretch.
// In a stretch's rest, where the floor is and now and then her balcony, one row goes over into the next; a
// wood's name is said as he climbs into it. Above the table the tower is as it was from the upper forest on, at a
// slower pace (`upper`): the birches, the last crowns at `treeline`, the evening sky, the night.
//
// The first level (row 0) is the steering's: nobody, nothing to take but suns, the boost not his yet (Rapunzel
// gives it at her first balcony, world.js giveTop), a wall of plain bricks, bare trunks, and a fall costs no
// life there (world.js retry: the good fairy brings him back for nothing). `?level=3` starts at that level's
// foot, `?wood=mist` at that wood's.
// The towers' stages know none of this (a stage is built at its theme's height, stages.js), nor does the tower
// with `?flow=0`; `?journey=0` is the endless tower with its scenery and its creatures by the height, as it was.
import { smoothstep, lerp } from './util.js';

// Nobody is at home in a row unless it says so, and nothing that is planned comes by itself.
const NOBODY = { crow: 0, spider: 0, squirrel: 0, bat: 0, hedgehog: 0, wisp: 0, imp: 0, grabber: 0, gargoyle: 0, balcony: 0, guard: 0, pot: 0, scissors: 0, flock: 0, apprentice: 0, magpie: 0, stub: 0 };
// What a wall has by the storey, where a row says nothing else: nothing.
const PLAIN = { bare: true };
const L = 9000;      // a stretch (px)

export const JOURNEY = {
  on: true,
  stretch: L,         // a row is this long (level.js PACE_CYCLE) ...
  rest: 1500,         // ... and goes over into the next in its last part, the stretch's rest
  support: 7,         // from this stretch on a cast has two beside its lead, below it one (flow.js `support`)
  // From which height on a thing is there at all (px; a stretch each, so that one thing is new at a time). What
  // is not named is there from the lawn.
  //   boost     the boost is his (and a landing fills it): Rapunzel gives it at her first balcony, under this
  //             height (world.js giveTop, hasBoost); lanterns with it, and the bows on the braid
  //   short, dry, stub      short branches, crumbling ones, stubs
  //   spring ... cloak      the power-ups, one at a time (level.js pickPower)
  //   magpie, gate, apprentice, witch, flock, cut, storm
  //             the magpie; the first door into a room; the witch's apprentice; the witch's dive; the flock of
  //             starlings; the witch's scissors at the braid; the storms' clock (world.js stepStorm)
  //   rooms     behind a door: any room from here on (below it the gentle ones), and `darkRooms` the dark ones
  //   fall      under this height a fall costs no life (world.js retry): the first level cannot be lost
  from: {
    fall: 1 * L, boost: 1 * L, lantern: 1 * L, bow: 1 * L, spring: 2 * L, short: 3 * L, magpie: 4 * L, feather: 4 * L,
    dry: 8 * L, gate: 8 * L, magnet: 9 * L, witch: 10 * L, star: 11 * L, stub: 12 * L, flock: 12 * L,
    apprentice: 13 * L, cloak: 13 * L, rooms: 14 * L, cut: 15 * L, darkRooms: 18 * L, storm: 19 * L,
  },
  woods: [
    // --- Level 1: the steering. Nobody, nothing but suns, plain bricks, bare trunks. Her balcony after 78 m.
    { key: 'foot', name: "Rapunzel's tower", lv: 1, top: true, at: 0, trees: 0, dress: 0, fog: 0, leaves: 0, canopy: 0, lights: 0, shafts: 0.5, life: 0.3,
      n: 0, hard: 0, mul: { ...NOBODY }, weather: {}, wall: { fixed: { skin: null, growth: null }, ...PLAIN } },
    // --- Level 2: the boost, and the first two who live here, one to a stretch. Ivy on the wall, then its lanterns.
    { key: 'edge', name: 'the edge of the forest', lv: 2, at: 0, trees: 0, dress: 0.3, fog: 0, leaves: 0.12, canopy: 0, lights: 0, shafts: 0.8, life: 0.7,
      n: 1.0, hard: 600, mul: { ...NOBODY, crow: 1 }, debut: ['crow'], weather: {},
      wall: { fixed: { skin: null, growth: 'ivy' }, ...PLAIN } },
    { key: 'ivy', name: 'the edge of the forest', lv: 2, top: true, at: 1500, trees: 0, dress: 0.6, fog: 0, leaves: 0.22, canopy: 0, lights: 0, life: 1,
      n: 2.2, hard: 2000, mul: { ...NOBODY, crow: 0.8, spider: 1 }, debut: ['spider'], weather: {},
      wall: { fixed: { skin: null, growth: 'ivy' }, ...PLAIN, bare: false, hung: { gap: [3, 6], w: { lanterns: 1 } }, course: false, edge: false, marks: false } },
    // --- Level 3: the old oaks. The squirrel, short branches, then the magpie; old stone in the wall, the canopy's
    // first shade, the strings of lights. At its balcony the witch's first game: the squirrel's hollow tree.
    { key: 'oaks', name: 'the old oaks', lv: 3, at: 5000, trees: 0, dress: 1, fog: 0, leaves: 0.4, canopy: 0.25, lights: 0,
      n: 2.8, hard: 3400, mul: { ...NOBODY, crow: 0.6, spider: 0.7, squirrel: 0.9 }, debut: ['squirrel'], weather: { golden: 0.18 },
      wall: { skin: { plain: 5, stone: 3 }, growth: { none: 2, ivy: 5 }, hung: { gap: [3, 6], w: { lanterns: 1 } }, course: false, edge: false, marks: false } },
    { key: 'lights', name: 'the old oaks', lv: 3, top: true, at: 6500, trees: 0, dress: 1, fog: 0, leaves: 0.5, canopy: 0.4, lights: 0.8,
      n: 3.3, hard: 4800, mul: { ...NOBODY, crow: 0.6, spider: 0.7, squirrel: 0.9, magpie: 1.2 }, weather: { golden: 0.25 },
      wall: { skin: { plain: 5, stone: 3 }, growth: { none: 2, ivy: 4, wisteria: 4 }, hung: { gap: [3, 6], w: { lanterns: 3, banners: 1 } }, course: false, edge: false, marks: false } },
    { key: 'oaks3', name: 'the old oaks', lv: 3, game: true, at: 8000, trees: 0, dress: 1, fog: 0, leaves: 0.6, canopy: 0.55, lights: 0.6,
      n: 3.6, hard: 6000, mul: { ...NOBODY, crow: 0.6, spider: 0.7, squirrel: 0.9, magpie: 1 }, weather: { golden: 0.25 },
      wall: { skin: { plain: 5, stone: 3 }, growth: { none: 2, ivy: 4, wisteria: 4 }, hung: { gap: [3, 6], w: { lanterns: 3, banners: 1 } }, course: false, edge: false, marks: false } },
    { key: 'oaks4', name: 'the old oaks', lv: 3, game: true, at: 10000, trees: 0, dress: 1, fog: 0, leaves: 0.8, canopy: 0.75, lights: 0.4,
      n: 3.9, hard: 7000, mul: { ...NOBODY, crow: 0.6, spider: 0.7, squirrel: 0.9, magpie: 1 }, weather: { golden: 0.2, rain: 0.1 },
      wall: { skin: { plain: 5, stone: 3 }, growth: { none: 2, ivy: 4, wisteria: 3, moss: 2 }, hung: { gap: [3, 6], w: { lanterns: 2, torches: 2 } }, course: false, edge: false, marks: false } },
    // --- Level 4: the deep forest. Mossy giants, moss in the wall, torches; the bat, crumbling branches, the first
    // door into a room, the witch's apprentice, and in its last stretch the mist with its will-o'-the-wisps.
    { key: 'deep', name: 'the deep forest', lv: 4, at: 15000, trees: 1, fog: 0, leaves: 1, canopy: 1, lights: 0.4,
      n: 4.3, hard: 8000, mul: { ...NOBODY, crow: 0.45, spider: 0.5, squirrel: 0.6, bat: 0.9, magpie: 1 }, debut: ['bat'], weather: { rain: 0.22, golden: 0.08 },
      wall: { skin: { plain: 4, stone: 3 }, growth: { none: 1, ivy: 3, moss: 5 }, hung: { gap: [4, 7], w: { torches: 3, lanterns: 1 } }, course: false, edge: false, marks: false } },
    { key: 'deep2', name: 'the deep forest', lv: 4, at: 15000, trees: 1, fog: 0.15, leaves: 0.8, canopy: 1, lights: 0.5,
      n: 4.9, hard: 9500, mul: { ...NOBODY, crow: 0.45, spider: 0.5, squirrel: 0.6, bat: 0.9, magpie: 1 }, weather: { rain: 0.25, golden: 0.08 },
      wall: { skin: { plain: 4, stone: 3, worn: 3 }, growth: { none: 1, ivy: 3, moss: 5 }, hung: { gap: [4, 7], w: { torches: 3, lanterns: 1 } }, course: false, edge: false, marks: false } },
    { key: 'mist', name: 'the misty wood', lv: 4, top: true, at: 15000, trees: 1, fog: 1, leaves: 0.15, canopy: 0.85, lights: 1,
      n: 5.5, hard: 11000, mul: { ...NOBODY, crow: 0.3, spider: 0.4, squirrel: 0.3, bat: 0.7, wisp: 1.2, apprentice: 0.6, magpie: 1 }, debut: ['wisp'], weather: { rain: 0.25 },
      wall: { skin: { plain: 3, worn: 4, stone: 2 }, growth: { none: 1, moss: 5, ivy: 2 }, hung: { gap: [2, 5], w: { lanterns: 4, niches: 1 } }, course: false, edge: false, marks: false } },
    // --- Level 5: the witch herself. A light wood and two of lights and leaves: the hedgehog, the imp, stubs, the
    // flock of starlings; timber and roses on the wall, banners, the first string courses, the clock.
    { key: 'glade', name: 'the sunny glade', lv: 5, at: 23500, trees: 0, fog: 0, leaves: 0.3, canopy: 0, lights: 0, shafts: 1.3, life: 1,
      n: 5.6, hard: 14000, mul: { ...NOBODY, crow: 0.6, spider: 0.3, squirrel: 0.8, hedgehog: 0.9, apprentice: 0.8, magpie: 1.3, feather: 1.3, long: 1.5 }, debut: ['hedgehog'], weather: { golden: 0.5, rain: 0.05 },
      wall: { skin: { plain: 5, timber: 4 }, growth: { none: 1, briar: 5, wisteria: 4 }, hung: { gap: [3, 6], w: { banners: 4, niches: 1 } }, course: { gap: [3, 6], w: { tiles: 3, checker: 2 } }, edge: false } },
    { key: 'lanterns', name: 'the lantern wood', lv: 5, at: 13500, trees: 1, fog: 0.25, leaves: 0.5, canopy: 1, lights: 1.5,
      n: 6.5, hard: 17000, mul: { ...NOBODY, crow: 0.4, spider: 0.4, squirrel: 0.5, bat: 0.6, hedgehog: 0.5, wisp: 0.4, imp: 0.8, apprentice: 0.6, magpie: 1, stub: 0.5 }, debut: ['imp'], weather: { rain: 0.3 },
      wall: { skin: { plain: 3, slate: 4, stone: 2 }, growth: { none: 3, ivy: 3, moss: 2 }, hung: { gap: [1, 3], w: { lanterns: 6, torches: 1 } }, course: false, edge: false } },
    { key: 'leaves', name: 'the falling leaves', lv: 5, top: true, at: 6000, trees: 0, fog: 0, leaves: 1.8, canopy: 0.45, lights: 0.3,
      n: 7.4, hard: 20000, mul: { ...NOBODY, crow: 0.6, spider: 0.3, squirrel: 0.8, bat: 0.3, hedgehog: 0.8, imp: 0.5, apprentice: 0.7, flock: 1.5, magpie: 1.2, stub: 0.6 }, weather: { golden: 0.45, rain: 0.15 },
      wall: { skin: { plain: 4, timber: 5, mended: 1 }, growth: { none: 2, ivy: 5, briar: 2 }, hung: { gap: [3, 6], w: { banners: 3, lanterns: 2 } }, course: { gap: [3, 6], w: { tiles: 3, checker: 2 } }, edge: false } },
    // --- Level 6: the witch's forest. The tower's own come out of its wall: the window guard, the witch with her
    // scissors, the dark wood, the old keep with its gargoyles. At its balcony her second game: the son's flight.
    { key: 'watch', name: 'the watchful wall', lv: 6, at: 9500, trees: 0, fog: 0.15, leaves: 0.3, canopy: 0.5, lights: 0.4,
      n: 8.6, hard: 24000, mul: { ...NOBODY, crow: 0.4, spider: 0.3, squirrel: 0.4, bat: 0.4, hedgehog: 0.5, imp: 0.6, wisp: 0.3, grabber: 0.9, apprentice: 0.5, scissors: 1, flock: 1, magpie: 1, stub: 0.8, cloak: 1.4 }, debut: ['grabber'], weather: { rain: 0.2, golden: 0.15 },
      wall: { skin: { plain: 2, mended: 4, stone: 3 }, growth: { none: 5, ivy: 2 }, hung: { gap: [2, 4], w: { banners: 4, torches: 3 } }, course: { gap: [2, 5], w: { arches: 3, dentils: 2 } }, edge: false } },
    { key: 'dark', name: 'the dark wood', lv: 6, at: 17000, trees: 1, fog: 0.45, leaves: 0.2, canopy: 1, lights: 0, dark: 0.5,
      n: 9.3, hard: 28000, mul: { ...NOBODY, crow: 0.2, spider: 0.5, squirrel: 0.2, bat: 0.8, hedgehog: 0.3, imp: 0.5, wisp: 1.3, grabber: 0.4, apprentice: 0.4, scissors: 1, magpie: 1, cloak: 1.2, long: 1.4, stub: 0.5 }, weather: {},
      wall: { skin: { plain: 2, worn: 5, stone: 2 }, growth: { none: 1, moss: 5, ivy: 2 }, hung: { gap: [3, 6], w: { torches: 3, niches: 3 } }, course: false, edge: false } },
    { key: 'keep', name: 'the old keep', lv: 6, top: true, at: 16000, trees: 1, fog: 0.7, leaves: 0.5, canopy: 0.9, lights: 0.3,
      n: 10.0, hard: 32000, mul: { ...NOBODY, crow: 0.4, spider: 0.4, squirrel: 0.3, bat: 0.6, hedgehog: 0.5, imp: 0.7, wisp: 0.4, grabber: 0.7, gargoyle: 0.7, apprentice: 0.5, scissors: 1, flock: 1, magpie: 1, stub: 1 }, debut: ['gargoyle'], weather: { rain: 0.6 },
      wall: { skin: { plain: 1, worn: 5, stone: 4 }, growth: { none: 2, moss: 4, ivy: 2 }, edge: { gap: [1, 3], w: { gargoyles: 1 } }, course: { gap: [2, 5], w: { dentils: 3, arches: 2 } }, hung: { gap: [4, 7], w: { torches: 2, niches: 2 } } } },
    { key: 'keep2', name: 'the old keep', lv: 6, game: true, at: 16500, trees: 1, fog: 0.5, leaves: 0.6, canopy: 0.9, lights: 0.5,
      n: 10.3, hard: 35000, mul: { ...NOBODY, crow: 0.4, spider: 0.4, squirrel: 0.3, bat: 0.6, hedgehog: 0.5, imp: 0.7, wisp: 0.4, grabber: 0.7, gargoyle: 0.7, apprentice: 0.5, scissors: 1, flock: 1, magpie: 1, stub: 1 }, weather: { rain: 0.4 },
      wall: { skin: { plain: 1, worn: 5, stone: 4 }, growth: { none: 2, moss: 4, ivy: 2 }, edge: { gap: [1, 3], w: { gargoyles: 1 } }, course: { gap: [2, 5], w: { dentils: 3, arches: 2 } }, hung: { gap: [4, 7], w: { torches: 2, niches: 2 } } } },
    { key: 'keep3', name: 'the old keep', lv: 6, game: true, at: 17500, trees: 1, fog: 0.5, leaves: 0.7, canopy: 1, lights: 0.8,
      n: 10.6, hard: 38000, mul: { ...NOBODY, crow: 0.4, spider: 0.4, squirrel: 0.3, bat: 0.6, hedgehog: 0.5, imp: 0.7, wisp: 0.4, grabber: 0.7, gargoyle: 0.7, apprentice: 0.5, scissors: 1, flock: 1, magpie: 1, stub: 1 }, weather: { rain: 0.3 },
      wall: { skin: { plain: 2, slate: 4, worn: 3 }, growth: { none: 2, briar: 4, ivy: 2 }, hung: { gap: [2, 5], w: { banners: 3, torches: 3 } }, edge: { gap: [3, 6], w: { gargoyles: 1 } } } },
    // --- Level 7: the witch's balconies among the trees, with the guards and the flowerpots, and the high wood,
    // where the light comes back. All who live in the forest have come in by here.
    { key: 'balconies', name: "the witch's balconies", lv: 7, at: 18000, trees: 1, fog: 0.5, leaves: 0.8, canopy: 1, lights: 1,
      n: 11.2, hard: 42000, mul: { ...NOBODY, crow: 0.4, spider: 0.4, squirrel: 0.3, bat: 0.5, hedgehog: 0.6, imp: 1.0, wisp: 0.7, grabber: 0.5, gargoyle: 0.4, balcony: 0.6, guard: 0.6, pot: 0.8, apprentice: 1.0, scissors: 1, flock: 1, magpie: 1, stub: 1, cloak: 1.4 }, debut: ['guard', 'pot'], weather: { rain: 0.25 },
      wall: { skin: { plain: 2, slate: 5, worn: 2 }, growth: { none: 2, briar: 5, ivy: 2 }, hung: { gap: [2, 5], w: { banners: 3, torches: 3, lanterns: 1 } }, edge: { gap: [3, 6], w: { gargoyles: 1 } } } },
    { key: 'high', name: 'the high wood', lv: 7, at: 23500, trees: 0, fog: 0.3, leaves: 0.7, canopy: 0.5, lights: 0.6, shafts: 1.3,
      n: 12.0, hard: 47000, mul: { ...NOBODY, crow: 0.5, spider: 0.4, squirrel: 0.5, bat: 0.5, hedgehog: 0.7, imp: 0.7, wisp: 0.5, grabber: 0.7, gargoyle: 0.5, balcony: 0.3, guard: 0.5, pot: 0.8, apprentice: 0.6, scissors: 1, flock: 1, magpie: 1, stub: 1 }, weather: { golden: 0.5, rain: 0.1 } },
    { key: 'high2', name: 'the high wood', lv: 7, top: true, at: 25000, trees: 0, fog: 0.1, leaves: 0.5, canopy: 0.3, lights: 0.4, shafts: 1.3,
      n: 12.8, hard: 52000, mul: { ...NOBODY, crow: 0.5, spider: 0.4, squirrel: 0.5, bat: 0.5, hedgehog: 0.7, imp: 0.7, wisp: 0.5, grabber: 0.7, gargoyle: 0.5, balcony: 0.3, guard: 0.5, pot: 0.8, apprentice: 0.6, scissors: 1, flock: 1, magpie: 1, stub: 1 }, weather: { golden: 0.5, rain: 0.1 } },
  ],
  // Above the table: the tower as it was from the upper forest on (`at`: the height of old that it begins with,
  // just above where the birches begin), at a pace that has its trees end at `treeline` (px: the rest of the
  // 27th stretch, where a balcony of hers stands). `names`: what its parts are called, by the height of old they
  // begin at. `tops`: the stretches whose rest has her balcony (the levels above the table: three stretches each,
  // then four, five and six, and after a balcony with one of the witch's games the two that game takes;
  // spells.js SPELLS.at), and one every `every` stretches above those. `line`: the budget's line goes on from
  // the table's last by so much to 100 m of climb, up to `most` (flow.js).
  upper: { at: 26500, treeline: 241500, names: [[0, 'the birch wood'], [46600, 'above the trees'], [55000, 'the evening sky'], [70000, 'the night sky']],
    tops: [23, 27, 34, 42, 51, 61], every: 10, line: 1.15,
    // (how its rows are built, level.js TIERS: as a height of old that goes from the first to the second over
    // the climb up to the third, px; the scenery's own height of old goes more slowly, `at` to the trees' end)
    hard: [57000, 70000, 240000] },
};

// ?journey=0: the endless tower with its scenery by the height, as it was (read here: the world builds its first
// rows before dev.js has read its helpers, as with flow.js).
try { const q = new URLSearchParams(globalThis.location ? globalThis.location.search : ''); if (q.get('journey') === '0') JOURNEY.on = false; } catch (e) { /* no page: a worker, a test */ }

const TREELINE_OLD = 46000;      // (altitude.js TREELINE_Y: where the trees ended, and end in a tower's stage)
const WOODS = JOURNEY.woods, U = JOURNEY.upper, UPPER = { upper: true, at: U.at }, N = WOODS.length, TOP = N * L;
for (const w of WOODS) w.zone = { name: w.name, mul: w.mul, wood: w.key };
const pace = () => (TREELINE_OLD - U.at) / (U.treeline - TOP);

// The row at height y, or null above the table.
export function woodAt(y) { const k = Math.max(0, Math.floor(y / L)); return k < N ? WOODS[k] : null; }
export const woodOf = (key) => WOODS.find((w) => w.key === key) || null;
// Where a wood begins (px), by its key; -1: no such wood.
export const woodFrom = (key) => { const k = WOODS.findIndex((w) => w.key === key); return k < 0 ? -1 : k * L; };
// The level a height is in (1 the first; above the table they go on, a level to each balcony of hers), and where
// a level begins (px; -1: no such level).
export function levelAt(y) {
  const w = woodAt(y);
  if (w) return w.lv;
  let lv = WOODS[N - 1].lv + 1;
  for (let i = TOPS.length; topAt(i) + JOURNEY.rest <= y && lv < 999; i++) lv++;
  return lv;
}
export const levelFrom = (lv) => { const k = WOODS.findIndex((w) => w.lv === lv); return k < 0 ? -1 : k * L; };
// Is a thing there at height y (`JOURNEY.from`)? What is not named always is.
export const since = (what, y) => { const f = JOURNEY.from[what]; return f == null || y >= f; };
// The foot of the stretch a creature comes into the tower in (px; 0 for one that is in no row's `debut`).
export const debutAt = (kind) => { const k = WOODS.findIndex((w) => (w.debut || []).includes(kind)); return k < 0 ? 0 : k * L; };
// Where Rapunzel's balcony is due the i-th time (0 the first; px): where the rest of its stretch begins.
const TOPS = WOODS.map((w, k) => (w.top ? k : -1)).filter((k) => k >= 0);
export function topAt(i) {
  const rest = L - JOURNEY.rest;
  if (i < TOPS.length) return TOPS[i] * L + rest;
  const j = i - TOPS.length;
  return (j < U.tops.length ? U.tops[j] : U.tops[U.tops.length - 1] + (j - U.tops.length + 1) * U.every) * L + rest;
}
// The budget's line at height y: creatures to 100 m of climb (flow.js). The table's, from a row's foot to the next
// one's; above it on by `upper.line`, up to `most`.
export function lineAt(y, most = 16) {
  if (y >= TOP) return Math.min(most, WOODS[N - 1].n + U.line * (y - TOP + L) / 10000);
  const k = Math.max(0, Math.floor(y / L));
  return WOODS[k].n;
}
// ... and the height at which it has come to `most` (px).
export const lineTop = (most = 16) => TOP - L + Math.max(0, most - WOODS[N - 1].n) / U.line * 10000;
// The height of old a row at height y is built as (level.js TIERS): the table's `hard`, from a row's foot to the
// next one's; above the table the height of old the tower is at there.
export function hardAt(y) {
  if (y >= TOP) return lerp(U.hard[0], U.hard[1], Math.min(1, (y - TOP) / (U.hard[2] - TOP)));
  const k = Math.max(0, Math.floor(y / L)), a = WOODS[k].hard, b = k + 1 < N ? WOODS[k + 1].hard : U.hard[0];
  return lerp(a, b, Math.max(0, y - k * L) / L);
}
// What the place at height y is called: the wood's name, and above the woods the part of the upper tower.
export function nameAt(y) {
  const w = woodAt(y);
  if (w) return w.name;
  const c = SCENE.y(y);
  let name = U.names[0][1];
  for (const [from, n] of U.names) if (c >= from) name = n;
  return name;
}
// Who comes into the tower in which stretch (flow.js `debut`, by the stretch's number): the table's own. All have
// come in by its last row.
const DEBUTS = WOODS.map((w) => w.debut || []);
export const debutTable = () => DEBUTS;
// The weather a wood has by itself at height y (weather.js frontAt): 'rain', 'golden' or 'clear', by the roll
// `r` (0 to 99); null above the woods, where the weather is the upper tower's.
export function woodWeather(y, r) {
  const w = woodAt(y);
  if (!w) return null;
  const W = w.weather || {}, rain = (W.rain || 0) * 100, golden = (W.golden || 0) * 100;
  return r < rain ? 'rain' : r < rain + golden ? 'golden' : 'clear';
}

// The scene (altitude.js setScene): how the journey reads a height. One record for all, nothing allocated.
const rec = { a: null, b: null, t: 0, ya: 0, yb: 0 };
function read(y) {
  if (y >= TOP) { rec.a = rec.b = UPPER; rec.t = 0; rec.ya = rec.yb = U.at + (y - TOP) * pace(); return rec; }
  const k = Math.max(0, Math.floor(y / L)), ph = y - k * L, a = WOODS[k], b = k + 1 < N ? WOODS[k + 1] : UPPER;
  rec.a = a; rec.b = b; rec.ya = a.at; rec.yb = b.at;
  rec.t = ph <= L - JOURNEY.rest ? 0 : smoothstep((ph - (L - JOURNEY.rest)) / JOURNEY.rest);
  return rec;
}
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
  // where the trees end (px), and the height at which the upper tower is at a height of old
  get treeline() { return U.treeline; },
  world(c) { return TOP + (c - U.at) / pace(); },
  // a wood's own wall at height y (towerwall.js), or null
  wall(y) { const w = woodAt(y); return (w && w.wall) || null; },
};
