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
//   `mul`     who lives in it, which power-ups hang in it and what its rows
//             may be built of (level.js: a zone's multipliers; `NONE`:
//             nobody and nothing is there that it does not name)
//   `debut`   who comes into the tower in it, as its lead (flow.js)
//   `weather` how likely snow, rain and the golden hour are in it, or that
//             it has a storm of its own (weather.js)
//   `wall`    what the tower's wall is like there (towerwall.js: weights of
//             its skins and growths, what hangs on it, runs under its
//             courses and stands out at its edges)
//   `dark`    how dark it is, where it is the dark wood (world.js WOOD)
// In a stretch's rest, where the floor is and now and then Rapunzel's
// balcony, one wood goes over into the next; its name is said as he climbs
// into it. Above the woods the tower is as it was from the upper forest
// on, at a slower pace (`upper`): the birches, the last crowns at her sixth
// balcony, then the evening sky and the night.
// The towers' stages know none of this (a stage is built at its theme's
// height, stages.js), nor does the tower with `?flow=0`; `?journey=0` is
// the endless tower with its scenery and its creatures by the height, as
// it was before any of it.
//
// Simon, 2026-12-11, having played that journey: it starts with everything
// at once. Nothing is built up and nobody is introduced; a beginner is run
// over, everything the game has is spent early, and further up nothing new
// is left to come and nothing gets harder. (Measured, the tower as it was:
// six kinds of creature below her first balcony and a door to a room with
// five more, all five power-ups from 15 m, the first storm after 35 to 60 s
// whatever the height, everybody in by 1065 m; a beginner's bot hit 1.2
// times in the first 100 m, a good one no more often at 3000 m than at
// 1400 m.) So the climb is in chapters, and a chapter is the climb to one
// of Rapunzel's balconies (he calls it a tower; `chapters`: how many woods
// each is). What a chapter brings is written into its woods:
//   1  the edge of the forest: crows, a few. No power-up, no door, no
//      weather. Branches of an ordinary length and long ones, close
//      together, nothing that crumbles.
//   2  the old forest: the squirrel, and the magpie. One power-up, the
//      super jump. Short branches, toward its end the first that crumble.
//      The golden hour. The canopy, the strings of lights, the leaves.
//   3  the deep forest, all of it: the spider, the bat, the witch's
//      apprentice. The feather and the magnet. Rain. Doors into the tower,
//      to its gentle rooms. Mist.
//   4  the witch's forest: the will-o'-the-wisp, the hedgehog, the witch
//      herself, the flock, great webs between the trees. The star. Snow.
//      Every room.
//   5  the tower wakes: the imp, the window guard, the gargoyle, her
//      scissors. The cloak. The first storm, in a wood of its own, and
//      storms by their clock from there on. The dark wood, the dark rooms.
//   6  the birch wood (`upper`): balconies among the trees, their guards
//      and flowerpots. The trees end at her sixth balcony (his choice: the
//      forest is the game's main part, so five chapters of woods and one of
//      birches before the sky).
//   7  and on: above the trees, the evening, the night, as the tower of old.
// Within a chapter no wood brings more than one kind. And how hard a height
// is no longer goes by the height itself: `curve` says, chapter by chapter,
// which of level.js's tiers its rows are built by and how many creatures
// stand to 100 m, gentler than the tower was below her fourth balcony and
// harder above her fifth, and it goes on rising beyond its last line.
import { smoothstep, lerp } from './util.js';

// Nobody and nothing is in a wood unless it says so (level.js: what a zone does not name counts as 1).
const NONE = { crow: 0, spider: 0, squirrel: 0, bat: 0, hedgehog: 0, wisp: 0, imp: 0, grabber: 0, gargoyle: 0, balcony: 0, guard: 0, pot: 0, scissors: 0, flock: 0, apprentice: 0, magpie: 0, greatweb: 0,
  star: 0, cloak: 0, spring: 0, feather: 0, magnet: 0, stub: 0 };
// The power-ups a chapter knows (weights against level.js POWER_WEIGHT), and what its rows may be built of.
const P2 = { spring: 1, double: 2 }, P3 = { spring: 0.8, feather: 1.2, magnet: 1 }, P4 = { ...P3, star: 1 }, P5 = { ...P4, cloak: 1 };
const PLAIN = { short: 0, dry: 0, double: 4, long: 1.6 };      // (the first chapter: nothing short, nothing that crumbles, more long branches, and more rows with a branch at either side: whoever misses one has the other under him)

// The tower's wall is bare unless a wood says otherwise (towerwall.js: `false`, none of that part): plain wall,
// nothing growing on it, nothing hung on it, no frieze, no gargoyle, no landmark.
const BARE = { skin: { plain: 1 }, growth: { none: 1 }, hung: false, edge: false, course: false, mark: false };
// A room in a wood's place (`doors`, below): the stretch is climbed inside the tower. (What stands in the table
// there is the wood after it once more, for the tower without doors, the simulator's baseline: made below.)
const ROOM = { room: true };

export const JOURNEY = {
  on: true,
  stretch: 9000,      // a wood is this long (level.js PACE_CYCLE) ...
  rest: 1500,         // ... and goes over into the next in its last part, the stretch's rest
  // How many stretches the climb to each of Rapunzel's balconies is (her balcony stands in the rest of a chapter's
  // last one, `topUnder` px under its end); beyond the table each is one longer than the last. The sixth is the
  // birch wood, `upper`.
  // (Simon, 2026-12-11, having played it: the first tower far too long. It was three woods, 258 m; it is one.)
  // (Simon, the same day, having played that: still a jumble. The woods should end too: from the third tower on
  // he has to go through a door, one in the third, two in the fourth, three in the fifth, a room of a fixed
  // length behind each. So a chapter from the third on is: the two stretches of the witch's spell, which is cast
  // at the balcony below (spells.js; they are its backdrop), then woods and rooms in turn, four woods in each.)
  chapters: [1, 4, 7, 8, 9, 9],
  topUnder: 2500,
  // The doors that have to be gone through (level.js mustPlan): a stretch marked ROOM in the woods' table is a
  // room behind a door. The door stands over the rest's floor of the stretch before it, the picture stays with
  // that floor until he is through, and the room is as long as its stretch, so that he comes out in that stretch's own
  // rest, where the next wood begins. No other door leads into the tower. Above the woods `upper` says which
  // stretches of a chapter are rooms, counted from the chapter's first.
  doors: { upper: [3, 5, 7] },
  witchFrom: 162000,  // the witch herself comes from here: the winter wood (below it, from the third chapter on, her apprentice)
  doorsFrom: 10500,   // without `doors`: the first door into the tower stands from here on (level.js GATE_FROM was 120 m)
  // the rooms behind the doors (flow.js `visit`): only the gentle ones up to `gentleTo`, the dark rooms from
  // `darkFrom`, and who of the inside's own is in a room from which height (who is not named: from the first door)
  rooms: { gentle: ['hall', 'kitchen', 'greenhouse'], gentleTo: 108000, darkFrom: 180000, from: { ghost: 108000, guard: 108000, grabber: 180000 } },
  // the power-ups (level.js): how much further apart than POWER_EVERY they hang, from which height (the second
  // chapter has two or three super jumps, not four)
  powers: [[0, 1.5], [45000, 1.2], [108000, 1]],
  // a storm by its clock (weather.js STORM_CLOCK, world.js stepStorm): none below `from` (the stormy wood has the
  // first, by itself), and how long the calm between two is from which height (s)
  storms: { from: 243000, calm: [[243000, [80, 130]], [340500, [50, 100]], [420000, [35, 70]]] },
  // a rest's gift (flow.js `wave`: a heart if he is missing one): from `from` a heart lies only on every `every`-th
  // rest's floor, a lantern on the others. The sky, from Rapunzel's sixth balcony: it must not stand still up there.
  spare: { from: 340500, every: 2 },
  holdTop: 180000,    // what the budget can save up is at its most from here (flow.js `hold`: 600 m as the tower was)
  // How hard a height is (level.js tierOf, flowAdmit): [height px, the height of old whose tier its rows are built
  // by and its creatures are as keen as (level.js TIERS), creatures to 100 m of climb (flow.js: the budget's
  // line), how much likelier than by its tier a creature is rolled into a row (level.js chanceOf: the tiers end
  // at 700 m of old, and with a cast of three the rolls and not the budget say how many stand)], one line to a
  // balcony of Rapunzel's. Beyond the last the tier is the highest, the budget goes on rising by `beyond` with
  // every 1000 m and the rolls by `crowd`, up to `crowdMost`; `heap`: how many may stand in ten metres, from
  // which height (flow.js `heap`). (Above the trees the sky has fewer kinds to roll than a wood, and with the
  // rolls at 2 and 2.2 as many stood from 2200 m to 3600 m, 14 to 15 to 100 m: with these one more every 400 m.)
  curve: [[0, 0, 1, 1], [9000, 3200, 2.2, 1], [45000, 9500, 4.5, 1], [108000, 22000, 8.5, 1.1], [180000, 40000, 13, 1.3],
    [261000, 58000, 17, 1.6], [340500, 70000, 20, 2.6], [420000, 70000, 23, 3.2]],
  beyond: 2.8, crowd: 0.4, crowdMost: 4.5, heap: [[0, 5], [340500, 6], [500000, 7]],
  // The tower's wall comes in as the creatures do (Simon, 2026-12-11: every texture and every ornament was there
  // from the start, so that nothing was left to look other further up): a wood's wall is bare but for what it
  // names (`BARE`), and a chapter brings a few things. 1: plain wall and old stone. 2: ivy, then lanterns on the
  // wall and the strings of lights between the trees, then moss. 3: crumbling wall, torches, briar roses,
  // banners. 4: niches, timber, slates, the masons' site, wisteria, the first friezes. 5: gargoyles, arcades,
  // the gallery and the clock. Above the woods: all of it, and the oriel and the stair turret in the sky.
  woods: [
    // --- 1, to her first balcony: the edge of the forest. Light and open, and nobody but a few crows.
    { key: 'edge', name: 'the edge of the forest', at: 0, trees: 0, fog: 0, leaves: 0.12, canopy: 0, lights: 0,
      mul: { ...NONE, ...PLAIN, crow: 1 }, debut: ['crow'], weather: {},
      wall: { skin: { plain: 3, stone: 2 } } },
    // --- 2, to her second: the old forest. The squirrel and the magpie, the super jump; the canopy closes, lights and leaves.
    { key: 'acorns', name: 'the acorn wood', at: 6000, trees: 0, fog: 0, leaves: 0.6, canopy: 0.45, lights: 0,
      mul: { ...NONE, ...P2, dry: 0, crow: 0.6, squirrel: 1 }, debut: ['squirrel'], weather: {},
      wall: { skin: { plain: 5, stone: 2 }, growth: { none: 3, ivy: 4 } } },
    { key: 'lanterns', name: 'the lantern wood', at: 13500, trees: 0, fog: 0, leaves: 0.5, canopy: 0.9, lights: 1.5,
      mul: { ...NONE, ...P2, dry: 0, crow: 0.6, squirrel: 0.8, magpie: 1 }, weather: { golden: 0.15 },
      wall: { skin: { plain: 4, stone: 2 }, growth: { none: 3, ivy: 3 }, hung: { gap: [1, 3], w: { lanterns: 1 } } } },
    { key: 'deep', name: 'the deep forest', at: 15000, trees: 1, fog: 0, leaves: 1, canopy: 1, lights: 0.5,
      mul: { ...NONE, ...P2, crow: 0.5, squirrel: 0.8, magpie: 1 }, weather: { golden: 0.1 },
      wall: { skin: { plain: 4, stone: 3 }, growth: { none: 1, ivy: 3, moss: 5 }, hung: { gap: [4, 7], w: { lanterns: 1 } } } },
    { key: 'leaves', name: 'the falling leaves', at: 6000, trees: 0, fog: 0, leaves: 1.8, canopy: 0.45, lights: 0.3,
      mul: { ...NONE, ...P2, crow: 0.6, squirrel: 0.9, magpie: 1.3 }, weather: { golden: 0.6 },
      wall: { skin: { plain: 4, stone: 2 }, growth: { none: 2, ivy: 5, moss: 1 }, hung: { gap: [3, 6], w: { lanterns: 1 } } } },
    // --- 3, to her third: the deep forest, all of it. The spider, the bat, the hedgehog, the witch's apprentice;
    // the feather and the magnet; mist and rain; the first door that has to be gone through. Its first two woods
    // are the backdrop of the witch's spell.
    { key: 'rain', name: 'the rainy wood', at: 11000, trees: 1, fog: 0.2, leaves: 0.5, canopy: 0.9, lights: 0.5,
      mul: { ...NONE, ...P3, stub: 0.5, crow: 0.6, squirrel: 0.7, apprentice: 0.8, magpie: 0.6 }, weather: { rain: 1 },
      wall: { skin: { plain: 3, stone: 4, worn: 2 }, growth: { none: 1, moss: 4, ivy: 4 }, hung: { gap: [3, 6], w: { torches: 2, lanterns: 2 } } } },
    { key: 'twilight', name: 'the twilight wood', at: 24500, trees: 1, fog: 0.3, leaves: 0.8, canopy: 0.8, lights: 1.2,
      mul: { ...NONE, ...P3, stub: 1, crow: 0.6, squirrel: 0.7, apprentice: 0.6, magpie: 0.8 }, weather: { golden: 0.4, rain: 0.15 },
      wall: { skin: { plain: 3, worn: 2, stone: 2 }, growth: { none: 2, ivy: 3, moss: 2 }, hung: { gap: [2, 4], w: { lanterns: 5, torches: 1 } } } },
    { key: 'mist', name: 'the misty wood', at: 15000, trees: 1, fog: 1, leaves: 0.15, canopy: 0.85, lights: 1,
      mul: { ...NONE, ...P3, stub: 0.5, crow: 0.4, squirrel: 0.4, spider: 1, magpie: 0.8 }, debut: ['spider'], weather: { rain: 0.2 },
      wall: { skin: { plain: 3, worn: 4, stone: 2 }, growth: { none: 1, moss: 5, ivy: 2 }, hung: { gap: [2, 5], w: { lanterns: 1 } } } },
    ROOM,
    { key: 'giants', name: 'the mossy giants', at: 16500, trees: 1, fog: 0.4, leaves: 0.4, canopy: 1, lights: 0.2,
      mul: { ...NONE, ...P3, stub: 1, crow: 0.4, squirrel: 0.4, spider: 0.6, bat: 1, apprentice: 0.6 }, debut: ['bat'], weather: { rain: 0.2 },
      wall: { skin: { plain: 2, worn: 4, stone: 3 }, growth: { none: 1, moss: 6, ivy: 2 }, hung: { gap: [4, 7], w: { torches: 1 } } } },
    { key: 'thicket', name: 'the bramble thicket', at: 8000, trees: 0, fog: 0.1, leaves: 0.7, canopy: 0.6, lights: 0.3,
      mul: { ...NONE, ...P3, stub: 1, crow: 0.5, squirrel: 0.7, spider: 0.3, bat: 0.3, hedgehog: 1, apprentice: 0.7, magpie: 1.2 }, debut: ['hedgehog'], weather: { golden: 0.3, rain: 0.1 },
      wall: { skin: { plain: 4, stone: 2, worn: 2 }, growth: { none: 1, briar: 6, ivy: 3 }, hung: { gap: [3, 6], w: { torches: 2, lanterns: 2 } } } },
    { key: 'glade', name: 'the sunny glade', at: 23500, trees: 0, fog: 0, leaves: 0.3, canopy: 0, lights: 0, shafts: 1.3, life: 1,
      mul: { ...NONE, ...P3, stub: 0.5, long: 1.5, crow: 0.6, squirrel: 0.8, spider: 0.3, bat: 0.2, hedgehog: 0.4, apprentice: 0.8, magpie: 1.3, feather: 1.5 }, weather: { golden: 0.5, rain: 0.05 },
      wall: { skin: { plain: 5, stone: 2 }, growth: { none: 1, briar: 5, ivy: 1, moss: 1 }, hung: { gap: [3, 6], w: { banners: 1 } } } },
    // --- 4, to her fourth: the witch's forest. The will-o'-the-wisp, the dark wood, the witch herself, the flock,
    // great webs between the trees; the star; a wood in the snow; two doors. Its first two woods are the spell's.
    { key: 'witch', name: "the witch's wood", at: 17500, trees: 1, fog: 0.5, leaves: 0.5, canopy: 1, lights: 0.8,
      mul: { ...NONE, ...P4, stub: 1, crow: 0.4, squirrel: 0.4, spider: 0.5, bat: 0.6, hedgehog: 0.5, apprentice: 1 }, weather: { rain: 0.25 },
      wall: { skin: { plain: 2, slate: 5, worn: 2 }, growth: { none: 2, briar: 5, ivy: 2 }, hung: { gap: [2, 5], w: { banners: 3, torches: 3, lanterns: 1 } } } },
    { key: 'cobwebs', name: 'the cobweb wood', at: 14000, trees: 1, fog: 0.45, leaves: 0.15, canopy: 1, lights: 0.25,
      mul: { ...NONE, ...P4, stub: 1, crow: 0.3, squirrel: 0.2, spider: 1.2, bat: 0.7, hedgehog: 0.3, apprentice: 0.4, greatweb: 1 }, weather: { rain: 0.15 },
      wall: { skin: { plain: 2, worn: 5, mended: 2 }, growth: { none: 3, moss: 4, ivy: 2 }, hung: { gap: [4, 7], w: { niches: 3, torches: 2 } } } },
    { key: 'whispers', name: 'the whispering wood', at: 16000, trees: 1, fog: 0.8, leaves: 0.2, canopy: 0.9, lights: 0.15,
      mul: { ...NONE, ...P4, stub: 1, crow: 0.3, squirrel: 0.3, spider: 0.4, bat: 0.6, hedgehog: 0.4, wisp: 1.2, apprentice: 0.5 }, debut: ['wisp'], weather: { rain: 0.2 },
      wall: { skin: { plain: 2, worn: 5, stone: 2 }, growth: { none: 1, moss: 5, ivy: 2 }, hung: { gap: [3, 6], w: { niches: 3, torches: 2 } } } },
    ROOM,
    { key: 'dark', name: 'the dark wood', at: 17000, trees: 1, fog: 0.45, leaves: 0.2, canopy: 1, lights: 0, dark: 0.5,
      mul: { ...NONE, ...P4, stub: 0.5, long: 1.4, crow: 0.2, squirrel: 0.2, spider: 0.5, bat: 0.8, hedgehog: 0.3, wisp: 1.3, apprentice: 0.4 }, weather: {},
      wall: { skin: { plain: 2, worn: 5, stone: 2 }, growth: { none: 1, moss: 5, ivy: 2 }, hung: { gap: [3, 6], w: { torches: 3, niches: 3 } } } },
    ROOM,
    { key: 'winter', name: 'the winter wood', at: 21000, trees: 0, fog: 0.2, leaves: 0, canopy: 0.3, lights: 1,
      mul: { ...NONE, ...P4, stub: 1, crow: 0.6, squirrel: 0.6, spider: 0.2, bat: 0.3, hedgehog: 0.6, apprentice: 0.7, flock: 1.2, magpie: 1 }, weather: { snow: 1 },
      wall: { skin: { plain: 4, timber: 4, stone: 2 }, growth: { none: 5, ivy: 2 }, hung: { gap: [2, 4], w: { lanterns: 5, banners: 2 } }, course: { gap: [3, 6], w: { tiles: 3, checker: 2 } } } },
    { key: 'high', name: 'the high wood', at: 23500, trees: 0, fog: 0.3, leaves: 0.7, canopy: 0.5, lights: 0.6, shafts: 1.3,
      mul: { ...NONE, ...P4, stub: 1, crow: 0.5, squirrel: 0.5, spider: 0.4, bat: 0.5, hedgehog: 0.7, wisp: 0.4, apprentice: 0.6, flock: 1, greatweb: 1 }, weather: { golden: 0.5, rain: 0.1 },
      wall: { skin: { plain: 3, timber: 4, slate: 2 }, growth: { none: 1, wisteria: 5, ivy: 2 }, hung: { gap: [3, 6], w: { banners: 3, lanterns: 2 } }, course: { gap: [3, 6], w: { tiles: 2, checker: 3 } } } },
    // --- 5, to her fifth: the tower wakes. Its own come out of its wall, at its windows and its edges: the imp, the
    // window guard, the gargoyle, and she has her scissors; the cloak; the first storm, in a wood of its own; three
    // doors. Its first two woods are the spell's.
    { key: 'autumn', name: 'the autumn wood', at: 6500, trees: 0, fog: 0, leaves: 1.8, canopy: 0.45, lights: 0.3,
      mul: { ...NONE, ...P5, stub: 1, crow: 0.6, squirrel: 0.7, spider: 0.3, bat: 0.3, hedgehog: 0.8, apprentice: 0.7, flock: 1.5, magpie: 1.2 }, weather: { golden: 0.45, rain: 0.15 },
      wall: { skin: { plain: 3, timber: 5, mended: 2 }, growth: { none: 2, ivy: 5, briar: 2 }, hung: { gap: [3, 6], w: { banners: 3, lanterns: 2 } } } },
    { key: 'oaks', name: 'the old oaks', at: 25000, trees: 0, fog: 0.2, leaves: 0.5, canopy: 0.3, lights: 0.5, shafts: 1.2,
      mul: { ...NONE, ...P5, stub: 1, crow: 0.5, squirrel: 0.5, spider: 0.4, bat: 0.5, hedgehog: 0.7, wisp: 0.5, apprentice: 0.6, flock: 1, greatweb: 0.4 }, weather: { golden: 0.5, rain: 0.1 },
      wall: { skin: { plain: 3, slate: 4, worn: 2 }, growth: { none: 2, briar: 4, wisteria: 3 }, hung: { gap: [2, 5], w: { banners: 3, torches: 3 } }, course: { gap: [3, 6], w: { tiles: 2, checker: 2 } } } },
    { key: 'imps', name: "the imps' wood", at: 12000, trees: 1, fog: 0.3, leaves: 0.5, canopy: 1, lights: 1.3,
      mul: { ...NONE, ...P5, stub: 1, crow: 0.4, squirrel: 0.4, spider: 0.4, bat: 0.5, hedgehog: 0.5, wisp: 0.4, imp: 1, apprentice: 0.6, greatweb: 0.4 }, debut: ['imp'], weather: { rain: 0.3 },
      wall: { skin: { plain: 3, slate: 4, stone: 2 }, growth: { none: 3, ivy: 3, moss: 2 }, hung: { gap: [1, 3], w: { lanterns: 6, torches: 1 } }, mark: { gap: [9, 16], w: { clock: 1 } } } },
    ROOM,
    { key: 'watch', name: 'the watchful wall', at: 9500, trees: 0, fog: 0.15, leaves: 0.3, canopy: 0.5, lights: 0.4,
      mul: { ...NONE, ...P5, stub: 1, crow: 0.4, squirrel: 0.4, spider: 0.3, bat: 0.4, hedgehog: 0.5, imp: 0.6, wisp: 0.3, grabber: 0.9, apprentice: 0.5, scissors: 1, flock: 1, cloak: 1.4 }, debut: ['grabber'], weather: { rain: 0.2, golden: 0.15 },
      wall: { skin: { plain: 2, mended: 4, stone: 3 }, growth: { none: 5, ivy: 2 }, hung: { gap: [2, 4], w: { banners: 4, torches: 3 } }, course: { gap: [2, 5], w: { arches: 3, dentils: 2 } }, mark: { gap: [6, 12], w: { ring: 1 } } } },
    ROOM,
    { key: 'storm', name: 'the stormy wood', at: 10000, trees: 0, fog: 0.1, leaves: 1.2, canopy: 0.6, lights: 0.2,
      mul: { ...NONE, ...P5, stub: 0.5, long: 1.4, crow: 0.5, squirrel: 0.5, bat: 0.3, hedgehog: 0.5, imp: 0.5, grabber: 0.5, apprentice: 0.5, scissors: 1 }, weather: { storm: 1 },
      wall: { skin: { plain: 3, worn: 3, mended: 4 }, growth: { none: 4, ivy: 3 }, hung: { gap: [3, 6], w: { banners: 5, torches: 1 } }, course: { gap: [3, 6], w: { dentils: 1 } } } },
    ROOM,
    { key: 'keep', name: 'the old keep', at: 16000, trees: 1, fog: 0.7, leaves: 0.5, canopy: 0.9, lights: 0.3,
      mul: { ...NONE, ...P5, stub: 1, crow: 0.4, squirrel: 0.3, spider: 0.4, bat: 0.6, hedgehog: 0.5, imp: 0.7, wisp: 0.4, grabber: 0.7, gargoyle: 0.7, apprentice: 0.5, scissors: 1, flock: 1, greatweb: 0.5 }, debut: ['gargoyle'], weather: { rain: 0.6 },
      wall: { skin: { plain: 1, worn: 5, stone: 4 }, growth: { none: 2, moss: 4, ivy: 2 }, edge: { gap: [1, 3], w: { gargoyles: 1 } }, course: { gap: [2, 5], w: { dentils: 3, arches: 2 } }, hung: { gap: [4, 7], w: { torches: 2, niches: 2 } }, mark: { gap: [6, 12], w: { ring: 2, clock: 1 } } } },
  ],
  // Above the woods: the tower as it was from the upper forest on (`at`: the height of old that it begins with,
  // just above where the birches begin), at a pace that has its trees end at `treeline`: Rapunzel's sixth balcony.
  // `names`: what its parts are called, by the height of old they begin at ("above the trees" 16 m over the last
  // crowns: once he is past Rapunzel's balcony there, not on top of "To Rapunzel!").
  // `zone`: who lives among the birches, up to the height of old `zoneTo` (above it the tower's zones of old say,
  // level.js ZONES): all who have come in so far, and on balconies between the wall and the trees the guard and the
  // flowerpot, who come into the tower here (`debut`: by the stretch, from the first above the woods; the first
  // two are the witch's spell's).
  // (`sky`: above the trees the tower of old goes by this much faster than among the birches: the evening and the
  // night are not as far apart as the birches are long.)
  upper: { at: 26500, treeline: 340500, sky: 2, names: [[0, 'the birch wood'], [46600, 'above the trees'], [55000, 'the evening sky'], [70000, 'the night sky']],
    zoneTo: 40000, debut: [[], [], ['guard', 'pot']],
    zone: { name: 'the birch wood', mul: { crow: 0.45, spider: 0.4, squirrel: 0.35, bat: 0.4, hedgehog: 0.7, imp: 0.8, wisp: 0.4, grabber: 0.7, gargoyle: 0.5, apprentice: 0.5, scissors: 1, magpie: 0.7, flock: 1, balcony: 0.6, guard: 0.6, pot: 0.8, greatweb: 0.3, storm: 0, cloak: 1.4, feather: 0.8 } } },
};

// ?journey=0: the endless tower with its scenery by the height, as it was (read here: the world builds its first
// rows before dev.js has read its helpers, as with flow.js).
// ?doors=0: the journey without the doors that have to be gone through: every stretch a wood, and doors into the
// tower by chance, as they were.
try { const q = new URLSearchParams(globalThis.location ? globalThis.location.search : ''); if (q.get('journey') === '0') JOURNEY.on = false; if (q.get('doors') === '0') JOURNEY.doors = null; } catch (e) { /* no page: a worker, a test */ }

const TREELINE_OLD = 46000;      // (altitude.js TREELINE_Y: where the trees ended, and end in a tower's stage)
const WOODS = JOURNEY.woods, U = JOURNEY.upper, UPPER = { upper: true, at: U.at };
// A room's stretch in the table is the wood after it once more (the tower without doors climbs it: the simulator's
// baseline, `?doors=0`), under a key of its own.
const ROOMS = new Set();
for (let k = WOODS.length - 1; k >= 0; k--) if (WOODS[k].room) { ROOMS.add(k); WOODS[k] = { ...WOODS[k + 1], key: WOODS[k + 1].key + '2', again: true }; }
for (const w of WOODS) { w.zone = { name: w.name, mul: w.mul, wood: w.key }; w.wall = { ...BARE, ...(w.wall || {}) }; }
const upperFrom = () => WOODS.length * JOURNEY.stretch;
// How many stretches the climb to Rapunzel's balcony i is (counted from 0), the stretch it begins with, and how
// high her balcony is due (level.js topDue).
export const chapterLen = (i) => { const C = JOURNEY.chapters; return i < C.length ? C[i] : C[C.length - 1] + i - C.length + 1; };
export function chapterFrom(i) { let k = 0; for (let j = 0; j < i; j++) k += chapterLen(j); return k; }
export const topAt = (i) => (chapterFrom(i) + chapterLen(i)) * JOURNEY.stretch - JOURNEY.topUnder;
// Is stretch k a room behind a door that has to be gone through (`doors`)? In the woods the table says, above
// them `doors.upper` by the chapter.
export function roomStretch(k) {
  if (!JOURNEY.doors) return false;
  if (k < WOODS.length) return ROOMS.has(k);
  let i = JOURNEY.chapters.length - 1, from = chapterFrom(i);
  while (from + chapterLen(i) <= k) from += chapterLen(i++);
  return JOURNEY.doors.upper.includes(k - from) && k - from < chapterLen(i) - 1;
}
// The first room's stretch from stretch k on.
export function nextRoom(k) { for (let j = Math.max(1, k); j < k + 40; j++) if (roomStretch(j)) return j; return -1; }
const pace = () => (TREELINE_OLD - U.at) / (U.treeline - upperFrom());

// The wood at height y, or null above the woods.
export function woodAt(y) { const k = Math.max(0, Math.floor(y / JOURNEY.stretch)); return k < WOODS.length ? WOODS[k] : null; }
export const woodOf = (key) => WOODS.find((w) => w.key === key) || null;
// Where a wood begins (px), by its key; -1: no such wood.
export const woodFrom = (key) => { const k = WOODS.findIndex((w) => w.key === key); return k < 0 ? -1 : k * JOURNEY.stretch; };
// What the place at height y is called: the wood's name, and above the woods the part of the upper tower.
export function nameAt(y) {
  const w = woodAt(y);
  if (w) return w.name;
  const c = SCENE.y(y);
  let name = U.names[0][1];
  for (const [from, n] of U.names) if (c >= from) name = n;
  return name;
}
// Who comes into the tower in which stretch (flow.js `debut`, by the stretch's number): the woods' own, and above
// them the upper tower's. All have come in by the birch wood.
// (Made once: the woods' table is read when the game loads. The simulator's TUNE can set the journey's numbers,
// `on`, `witchFrom`, `curve` and the like, not its woods.)
let debutRows = null;
export function debutTable() {
  if (debutRows) return debutRows;
  return (debutRows = WOODS.map((w) => w.debut || []).concat(U.debut || []));
}
// The weather a wood has by itself at height y (weather.js frontAt): 'snow', 'rain', 'golden' or 'clear', by the
// roll `r` (0 to 99); null above the woods, where the weather is the upper tower's. A wood with a storm of its own
// (`storm`) has it from `STORM_SPAN` px above its foot to its rest, out of the rain and into it again: it is seen
// drawing up in the quiet beginning, and the rest's floor is reached in the calm after it.
const STORM_SPAN = [1200, 7000];
export function woodWeather(y, r) {
  const w = woodAt(y);
  if (!w) return null;
  const W = w.weather || {};
  if (W.storm) { const ph = y - Math.floor(y / JOURNEY.stretch) * JOURNEY.stretch; return ph >= STORM_SPAN[0] && ph < STORM_SPAN[1] ? 'storm' : 'rain'; }
  const snow = (W.snow || 0) * 100, rain = (W.rain || 0) * 100, golden = (W.golden || 0) * 100;
  return r < snow ? 'snow' : r < snow + rain ? 'rain' : r < snow + rain + golden ? 'golden' : 'clear';
}

// How hard a height is (`curve`): the height of old whose tier its rows are built by (level.js TIERS), and how many
// creatures stand to 100 m of climb (the budget's line, flow.js), which goes on rising beyond the curve's last line.
function curveAt(y, col) {
  const C = JOURNEY.curve;
  if (y <= C[0][0]) return C[0][col];
  for (let i = 1; i < C.length; i++) if (y < C[i][0]) { const a = C[i - 1], b = C[i]; return lerp(a[col], b[col], (y - a[0]) / (b[0] - a[0])); }
  return C[C.length - 1][col];
}
export const hardAt = (y) => curveAt(y, 1);
export const budgetAt = (y) => { const C = JOURNEY.curve, top = C[C.length - 1]; return y <= top[0] ? curveAt(y, 2) : top[2] + JOURNEY.beyond * (y - top[0]) / 100000; };
// A table of steps, [from px, value]: the value at height y.
const stepAt = (table, y) => { let v = table[0][1]; for (const [from, x] of table) if (y >= from) v = x; return v; };
export const crowdAt = (y) => { const C = JOURNEY.curve, top = C[C.length - 1]; return y <= top[0] ? curveAt(y, 3) : Math.min(JOURNEY.crowdMost, top[3] + JOURNEY.crowd * (y - top[0]) / 100000); };
export const heapAt = (y) => stepAt(JOURNEY.heap, y);            // how many may stand in ten metres (flow.js `heap`)
export const powerGap = (y) => stepAt(JOURNEY.powers, y);       // how much further apart than POWER_EVERY the power-ups hang
// A storm by its clock at height y: the calm before one, [from, to] seconds, or null where no storm comes yet.
export const stormCalm = (y) => (y < JOURNEY.storms.from ? null : stepAt(JOURNEY.storms.calm, y));
// Which chapter a height is in, counted from 0: the climb to which of Rapunzel's balconies (by the woods; the
// birch wood is the one after them, and what is above the trees the one after that).
export function chapterAt(y) {
  const k = Math.floor(y / JOURNEY.stretch), N = JOURNEY.chapters.length;
  for (let i = 0, top = 0; i < N - 1; i++) { top += chapterLen(i); if (k < top) return i; }
  return y < U.treeline + JOURNEY.rest ? N - 1 : N;
}
// Who lives at height y above the woods, where the birches stand: their zone, or null higher up (the tower's of old).
export const upperZone = (y) => (U.zone && SCENE.y(y) < U.zoneTo ? U.zone : null);

// The scene (altitude.js setScene): how the journey reads a height. One record for all, nothing allocated.
const rec = { a: null, b: null, t: 0, ya: 0, yb: 0 };
function read(y) {
  const L = JOURNEY.stretch, N = WOODS.length;
  if (y >= N * L) { rec.a = rec.b = UPPER; rec.t = 0; rec.ya = rec.yb = y <= U.treeline ? U.at + (y - N * L) * pace() : TREELINE_OLD + (y - U.treeline) * pace() * (U.sky || 1); return rec; }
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
  world(c) { return c <= TREELINE_OLD ? upperFrom() + (c - U.at) / pace() : U.treeline + (c - TREELINE_OLD) / (pace() * (U.sky || 1)); },
  // a wood's own wall at height y (towerwall.js), or null
  wall(y) { const w = woodAt(y); return (w && w.wall) || null; },
};
