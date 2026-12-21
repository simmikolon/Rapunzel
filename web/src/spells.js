// The witch's spells (docs/plans/transformations.md): at Rapunzel's balcony on the way up the endless tower
// (flow.js `top`), now and then, her trick does not wear off. Somebody else climbs then, a sub-stage of its
// own that is laid for whoever that is, up to a balcony of Rapunzel's of its own, where the spell ends.
//
// The first of them, and the frame for the others, `son`: her bubble does not set the prince down, it floats
// away up the tower with him. His son comes after it, Lord Springalot on his rocket (player.js FIGURES), and
// the sub-stage is a flight through the forest: his rocket's tank is endless while it lasts, and in place of
// rows to land on the trees' boughs and great spiders' webs are in his way, to be flown around (`flight`), a
// floor only now and then, to draw breath. So it is cast only where the trees stand (`forest`). Up there the
// bubble hangs by Rapunzel's roof; he pops it, the prince is himself again and climbs on.
//
// The second, `frog`: her frog trick does not wear off. The prince climbs on as a frog (player.js FIGURES: a
// leap lower than the pogo's bounce, a crouch on every landing, and for the boost his tongue, which sticks to
// the nearest thing above him and pulls him up onto it), a sub-stage laid for a tongue: its rows beyond a
// leap, lily pads and rushes on them, rain now and then. Up there Rapunzel kisses him, and he is the prince again.
//
// The third, `fairy`: her word is "Sleep!", and it does not wear off. The prince falls asleep on his pogo stick and
// bounces on blind (player.js FIGURES `sleeper`: nobody steers him). Who is played is the good fairy, Lady
// Sparkalot: she flies under him with a cushion (`Catch`), which steering moves, and catches him on it, again and
// again and higher each time; where on the cushion he comes down says which way he flies on, and the boost is her
// wand, which throws him up from where he is. A sub-stage with nothing to stand on, so it is the sky's as well as
// the forest's. Up there Rapunzel tickles his nose with the end of her braid, and he is awake.
//
// The fourth, `squirrel`: her word makes an acorn of him, and a squirrel has him ("Mine!") and carries him home, up
// the inside of its hollow tree (hollow.js `Hollow`: a place of its own, a narrow shaft as the chimney's is). Who is
// played is the squirrel (player.js FIGURES: a runner): it runs up the bark by itself, and a tap is its leap to the
// other wall. What is in its way sits on the walls, stag beetles, a woodpecker's beak, resin, at the top the owl;
// acorns hang across the middle and are taken in a leap. Only where trees stand (`forest`). Out of the tree's top
// it is on Rapunzel's balcony, and she trades it a real nut for him.
//
// What is where: `spellAt` says at which of her balconies a spell is cast, and which (level.js spellDue asks;
// passTop begins the sub-stage's plan and makeSpellRow builds its rows); world.js beginSpell and endSpell
// change who climbs; `Chase` is the round's live state, the bubble ahead of him if the spell has one, and the
// card that says what the boost is now (`Catch`: the fairy's cushion, which is played); finale.js shows the cast
// and the rescue (`spell`, `rescue`).
import { W, H, SAFE, PLAYER_H, GRAVITY, JUMP_VY, MOVE_SPEED, MOVE_ACCEL, MOVE_DECEL, TILT_SPEED, INVULNERABLE_TIME } from './config.js';
import { clamp, easeOutBack, moveToward } from './util.js';
import { speech } from './speech.js';
import { Platform } from './platforms.js';

const FLIP = { flip: true };

export const SPELLS = {
  on: true,            // false: the witch has no spells (?spell=0)
  force: null,         // dev: every one of Rapunzel's balconies on the way casts this one (?spell=son)
  // Which of her balconies cast one, counted from 0, and which, by the climb's levels (journey.js: a game is a
  // level's opening, and the rows marked `game` there are the 180 m it takes): the squirrel at her third (435 m,
  // among the oaks: it is one of them that is climbed), the son at her sixth (1425 m, deep in the forest: his
  // flight is through its boughs), the frog at her ninth (2505 m, the first above the trees), the good fairy at
  // her eleventh (3855 m, under the night sky: her game wants nothing to stand on), and beyond the table every
  // `every`-th from its last, `order` in turn. Two levels without a game lie between two games, so that a game
  // is a thing that happens and not the rule. (Until 2026-12-15 at her second, third, fourth and sixth, which
  // were then 520, 870, 1310 and 2460 m: three games within 800 m. Simon's order of 2026-12-10, when the
  // squirrel came into the climb: the squirrel from the second balcony, the frog at the fourth then, the son at
  // the sixth; the son cannot fly up there, where no trees stand, so, asked, Simon left him where he was and gave
  // the fairy the sixth. Until then: the frog at the second and the sixth, the son at the third, the fairy at the fourth.)
  // Beyond her sixth (3700 m on) the games that are played above the trees take turns, one at every balcony (Simon,
  // 2026-12-15, with the late climb: what comes late is not the same thing again and again; the son's flight and
  // the squirrel's tree need trees, `forest`. Until then the frog at every third, at 5600 m first, where no climb got to.)
  at: [null, null, 'squirrel', null, null, 'son', null, null, 'frog', null, 'fairy'],
  every: 1, order: ['frog', 'fairy'],
  magic: '#c9a0ff',    // the witch's colour (finale.js FINALE.magic)
  // Harder the higher it is cast (Simon, 2026-12-11: within the mini-games the difficulty rises too, the further
  // up one gets; built then on a branch that was never merged, and taken over on his word of 2026-12-21). What
  // each has at hardness 1, its numbers below being hardness 0; in between and beyond, up to `most`, along the
  // line through the two (spellHarden; level.js passTop asks). In legs (flow.js) a game is `step` harder than
  // the one before it in the climb: the squirrel at her third balcony as it is first met, the son's flight a
  // quarter, the frog a half, the fairy three quarters, the squirrel's second tree at 1, and above the trees up
  // to `most`. A climb by the table (`at`) and a visit's wish (`?spell=`) are each game as it is first met;
  // `hard`: a visit at a hardness of its own (dev, `?hard=1`). null: no game gets harder.
  harder: {
    step: 0.25, most: 1.5,
    frog: { crow: 0.4, crowSpeed: [110, 160], crowFrom: 3 },
    son: { crow: 0.4, 'flight.gap': [256, 208], 'flight.thorny': [0.45, 0.9], 'flight.easy': 2, 'flight.forms.web': 4 },
    fairy: { crow: 0.4, 'catch.drift': 180, 'catch.cloud': 0.12 },      // (crows 0.5 at first, as on that branch: the bots took twice the hits at three quarters, all of them a crow's)
    squirrel: { 'hollow.speed': [440, 520], 'hollow.gap': [370, 280], 'hollow.easy': 2 },
  },
  hard: null,
  son: {
    who: 'lord',       // who climbs (player.js FIGURES)
    trick: 'bubble',   // the trick of hers it follows from (finale.js TRICKS)
    min: 13000,        // the chase is this long at the least (px); it ends where a stretch's rest begins (level.js spellEnd): 180 m as the woods lie, two
                       // stretches of the tower's (90 m at first, as rows to hop: a flight is through that in a quarter of a minute)
    forest: true,      // cast only where trees stand all the way up it (level.js spellDue): what is in his way grows out of them
    // The chase is a flight. (At first it was rows a rocket's hop apart, just beyond a bounce. Simon, having played that: obstacles in place of
    // the platforms, to be steered around; a platform only now and then, to draw breath; and the boost endless for the son, so that the flow
    // stays. The obstacles were the witch's thorns then, violet hedges across the picture; Simon, of those: they do not fit, as if we had had
    // no idea; rather thick boughs with many leaves from left and right, great spiders' webs, boughs with thorns underneath, something
    // that grows out of the trees.) While it lasts his rocket's tank does not run down and the rocket is tamer (player.js updateRocket), and
    // what is in his way is the forest's own (level.js planFlight): boughs out of the two trunks with a gap between them (platforms.js
    // boughL, boughR; world.js meetBough: from below there is no getting through, a bump; on top one stands, and its leaves give), some
    // with a bramble under them, which pricks; and a great web between the trees, which holds him until he has torn it (enemies.js GreatWeb).
    flight: {
      maxVy: 820,      // his rocket pushes him no faster than this (px/s; 1500 where he climbs the tower himself, config.js ROCKET_MAX_VY): what
                       // comes is in the picture a second before he is there
      brake: 0.65,     // faster than that (off a floor, out of the good fairy's bubble), the rocket leaves him to so much of gravity: he slows down to it
      open: 1,         // after the floor it begins on, and after every floor on the way, so many rows have nothing in them: a bounce on a floor
                       // reaches nothing that pricks
      easy: 4,         // the first so many things in his way are boughs without thorns
      gap: [296, 240], // the gap between two boughs: so wide at the least at the flight's beginning, so wide at its end (px; he is 40 wide), and
      slack: 80,       // no wider than that by more than this (a bough has five lengths, platforms.js BOUGH_LEN: the gap is what two of them
                       // leave, 296 to 344 at first and 248 to 296 at the end)
      shift: 0.42,     // the way through a thing is at most so far to the side of the way through the last, per px between them (he steers at
                       // 560 px/s and flies at 820). (With gaps of 300 to 230 and 0.5 a kid's bot lost a heart at every eighth hedge.)
      turn: 0.3,       // ... and at least so much of that, where the boughs' lengths allow it: the way winds
      forms: { gate: 6, web: 2.5 },      // what is in his way, by weight: two boughs with a gap, a great web with a way past on either side (never
      webFrom: 0.2,    // two webs running; none before so far into the flight, 0 to 1)
      webX: 70,        // a web's middle is so far from the picture's at the most (px)
      thorny: [0.25, 0.75],    // a bough has a bramble under it with this chance, from the first that may to the flight's end (none of the first `easy`)
      fall: 0.5,       // with the flame out he sinks, he does not drop: so much of gravity on the way down, and no faster than `sink` (px/s). Letting
      sink: 520,       // go is how he waits for a way to open, and it is no plunge onto what is under him
      bump: -170,      // turned back from under a bough he comes down so fast (px/s); `knock`: pricked by its thorns; `aside`: pushed past its
      knock: -260, aside: 300, hold: 0.14,      // tip, sideways, and for `hold` s he cannot steer against it
      graze: 26,       // a bough's tip forgives: in it by no more than this from its end (px; he is 40 wide), he is pushed aside past it,
                       // thorns or none (world.js meetBough)
    },
    row: 600,          // something every so far at the most (px; about 575 to 600 as the chase's length falls): a thing in his way, a floor, or nothing
    jitter: 24,        // ... give or take (px; the floors stand where they stand)
    floors: 6,         // every sixth row is a floor across the width, to draw breath on, counted down from the last (which is under Rapunzel's balcony)
    perch: 1.04,       // (a perch's length, of a long branch's: the flight has none)
    suns: 4,           // suns from a row up to the next, along the way through
    sunsAt: [130, -120, 0],      // ... from so high over the row to so high over the next (px: under it), bulging up by so much on the way
    refill: 3,         // a landing gives the boost so many charges (config.js BOOST_REFILL_PER_LANDING is half a one; the flight's tank is full anyway)
    pad: 200,          // on a floor a heart lies so far beside its middle if he is missing one (px), on the side away from the way on
    crowFrom: 3,       // crows from this row on (the rocket goes through them: its shield)
    crow: 0.25,        // ... between two rows with this chance, never by a web or near the end
    crowSpeed: [90, 140],
    life: false,       // Rapunzel's balcony at its end fills his hearts and gives suns, and no life (true: a life as any of hers; measured, that makes every climb longer)
    // the bubble with the prince in it, ahead of him: it waits over a floor, and floats on up a moment after he
    // has come up to that floor (or at once when he comes too near)
    bubble: {
      over: 430,       // so high over a floor it waits (px)
      first: [720, 420],      // at the flight's beginning: so high over the floor it begins on, and it floats on once he has been so high (px)
      linger: 0.55,    // he has been as high as its floor for so long (s), and it floats on
      near: 190,       // ... or his head is this near under it (px)
      speed: 820,      // so fast (px/s), faster the further it has to go (up to 1.6 times: it is out of the picture in a second)
      x: 205,          // so far from the middle (px), on the side away from the way on
      roof: [250, 390],      // where it hangs by Rapunzel's roof at the end: so far beside her balcony's middle, so high over its floor
      r: 150,          // its radius as drawn, for its halo (px)
      say: 1.5,        // a line of his is up so long (s)
      lines: ['Help!', 'Up here!', 'Son!', 'Hurry!', 'Whoa!', 'Mind the branches!', 'Higher!', 'Mind the webs!'],
    },
    // the card that says what the rocket is for, each time a chase begins (hud.js drawTip, its picture drawHint)
    // It comes once his word is said (the bubble ahead is seen first, and the word is not over the card's pictures); who has burned
    // the rocket by then is not told.
    card: { kind: 'rocket', after: 1.7, burn: 0.45, wait: 7, cheer: 1.1 },      // up after so long (s); gone once he has burned so long, or after so long; "That's it!" so long
    toast: 'Lord Springalot to the rescue!',
    hello: ['On it, Dad!', 'Hold on, Dad!', 'Coming, Dad!', "I've got this!"],      // he, as he sets out
  },
  frog: {
    who: 'frog',       // the prince himself, as a frog
    trick: 'frog',
    min: 13000,        // it is this long at the least (px), and ends where a stretch's rest begins (level.js spellEnd): 180 m as the woods lie, two
                       // stretches of the tower's (90 m it was at first, and Simon, having played it: longer by half at the least)
    row: 600,          // its rows are this far apart at the most (px; about 570 to 600): beyond his leap (436), so every row wants the tongue; and
                       // within its reach for most of a leap (from 135 px up, straight under the row: player.js TONGUE)
    jitter: 6,
    floors: 3,
    perch: 1.04,
    suns: 4,           // suns up to the next row, along the way his tongue pulls him (it takes the ones it touches)
    sunsAt: [250, -20, 0],
    refill: 1,         // a landing gives back the charge the tongue cost: it is never empty on a row, and he cannot hang his way up from the air
    pad: 130,
    crowFrom: 5,       // crows from this row on (the tongue's pull knocks them out of the way)
    crow: 0.2,         // ... over a row with this chance: about five in its 30 rows, as many to 100 m as when it was 15 rows long with 0.25 (the rows
                       // without one at its beginning and its end are a smaller part of it now). The bots are hit 0.1 to 0.6 times to 100 m in it
                       // (with 0.25: 0.3 to 0.9, as often as in the tower around it; with 0.4 in the short one 0.5 to 1.0)
    crowSpeed: [80, 120],
    life: false,
    weather: { rain: 0.4, golden: 0.25 },      // the weather while he is a frog: rain with this chance, the golden hour with that, else the tower's own
                       // there; rolled as the spell is cast, and never what his last sub-stage had in this climb (world.js spellWeather; and not
                       // where the player has chosen the weather, or where it snows). It rained every time at first; Simon: not always, it can take turns.
    pond: true,        // lily pads and rushes on its rows (art/frog.js; world.js drawPond)
    bubble: null,      // nobody is ahead of him
    card: { kind: 'tongue', after: 1.7, burn: 0.02, wait: 8, cheer: 1.1 },      // (`burn`: his tongue has pulled him for so long)
    toast: 'Up to Rapunzel for a kiss!',
    hello: ['Ribbit!', 'Ribbit?!', 'Croak!', 'Ribbit...'],
  },
  fairy: {
    who: 'sleeper',    // the prince himself, asleep on his pogo stick (player.js FIGURES): he bounces on, and nobody steers him
    light: '#fff3c4',  // her light (fairy.js FAIRY.light)
    trick: 'sleep',
    min: 13000,        // as the others: 180 m as the tower's stretches lie, about a minute of catching
    // The game: Lady Sparkalot under him with a cushion (`Catch`). Steering moves her; he comes down on the cushion and it
    // throws him up again, and since it keeps its height in the picture, every catch is higher than the last.
    catch: {
      w: 208,          // the cushion's width (px; platforms.js KIND.cushion)
      offset: 620,     // the picture follows his feet so high over its lower edge (px; 520 else, config.js CAMERA_PLAYER_OFFSET; it lags, so he is up to 700 over it),
      at: 400,         // ... and the cushion so high over it: he comes down 220 px from the top of a throw (0.46 s), and she is in the picture under it
      start: 290,      // it begins so high over the floor the spell is cast on (px: where it will hover, `at` less what the picture shows under a top's floor)
      rise: 1400,      // it goes up after him no faster than this (px/s), and never nearer under his feet than `clear` (px)
      clear: 80,
      under: 250,      // her feet are so far under the cushion's top (px): she holds it up over her head with her wand
      lim: 292,        // its middle is no further from the picture's than this (px)
      drift: 130,      // he drifts on in his sleep: a throw has so much of his own way in it (px/s, the way he was going; come straight down,
                       // toward the picture's middle), a cushion's half width and more in a throw's time, so a cushion that stays where it is
                       // has lost him at the next fall. (A throw was straight up from the cushion's middle at first, `dead`, and her bubble
                       // sets him over its middle: the game played itself with the fairy parked anywhere. Simon: he always comes to where
                       // she is, one can simply stay at the edge.)
      aim: 340,        // ... and where on the cushion he comes down adds to it: so much at its end (px/s), nothing in its middle, in between
                       // in between; no throw is faster to the side than this. So its middle lets him drift on, the side he is going to
                       // throws him further, and the other side holds him back or turns him (a third of the way out it is straight up).
      still: 40,       // (slower to the side than this, px/s, he counts as come straight down)
      miss: 320,       // his feet are so far below the cushion (px): a miss. A heart, and her bubble brings him back up over the cushion
                       // (the treasury's, player.js carry); a last heart is a life as ever (world.js: the fall out of the picture)
      mark: 0.5,       // her sparkle on the cushion's height, where he will come down: seen from so long before he does (s)
      lines: ['Gotcha!', 'Up you go!', 'Sleepyhead!', 'Easy now!', 'And again!', 'Nearly there!'],      // she, at a catch now and then
      every: 7,        // ... at every so-manieth
      oops: ['Oopsie!', 'Got you!', 'Whoops!'],      // ... and when she has had to fetch him with the bubble
      off: 'Off you go!',                            // ... and at the last, under Rapunzel's balcony, which throws him onto it wherever he came down on the cushion
      lane: 210,       // what there is to aim him through, the suns, is no further from the middle than this (px), and from row to row
      sway: [70, 170], // ... so far to the side of the last row's (px), turning at the lane's edge and now and then (`turn`)
      turn: 0.3,
      cloud: 0.22,     // a small cloud in a row's lane with this chance, in the sky: he bounces on it by himself, asleep (none in the first `cloudFrom` rows)
      cloudFrom: 3,
      hearts: [0.34, 0.67],      // a heart in the lane so far up the sub-stage (0 to 1), if he is missing one when its row is built
      z: 0.9,          // a "z" rises from him every so often (s)
    },
    row: 520,          // something to aim at every so far (px): suns up to the next row's place
    jitter: 20,
    floors: 0,         // (no floors on the way: there is nothing to stand on but her cushion, and the last row is the floor under Rapunzel's balcony)
    perch: 1.04,
    suns: 5,
    sunsAt: [90, -90, 40],
    refill: 0.34,      // a catch gives back a third of a charge of the boost: her wand is for when it matters
    pad: 0,
    crowFrom: 4,       // crows from this row on: he comes down on one as ever, flies into one from below and it costs a heart and knocks him
    crow: 0.3,         // aside; the wand's throw goes through it
    crowSpeed: [70, 120],
    life: false,
    bubble: null,
    // the card that says what there is to do (hud.js drawTip): gone once he has been caught twice
    card: { kind: 'catch', after: 0.5, burn: 2, wait: 9, cheer: 1.1 },
    toast: 'Lady Sparkalot will catch him!',
    hello: ['Zzz...', 'Five more minutes...', 'Zzz... Rapunzel...', 'Snore...'],      // he, as she sets out with him
  },
  squirrel: {
    who: 'squirrel',   // the squirrel that has snatched him (player.js FIGURES): it runs up the inside of its tree by itself
    trick: 'acorn',    // her word turns him into an acorn (finale.js acornTop: no trick of her five)
    min: 13000,        // as the others: 180 m as the tower's stretches lie, three quarters of a minute of running
    forest: true,      // cast only where trees stand all the way up it: it is one of them that is climbed, from the inside
    // The game (hollow.js Hollow): the trunk's inside is a narrow shaft, as the chimney's (chimney.js: the same width,
    // and the world's walls as there). The squirrel runs up a wall by itself, as the pogo bounces by itself, and a tap
    // is its leap across to the other wall: the boost, or a finger set down to steer (any press: there is nothing else
    // to do in there). What is in its way sits on the walls and is leapt past; acorns hang across the middle and are
    // taken in a leap. It cannot fall: a hit is a heart and throws it across.
    hollow: {
      half: 192,       // from the shaft's middle to a wall (px; chimney.js CHIMNEY.half)
      at: 162,         // its body's middle is so far from the shaft's on a wall (px: 30 from the wall)
      tall: 96,        // ... and it is so high on the wall (px; player.js FIGURES.squirrel `h`)
      speed: [390, 460],      // it runs up so fast at the hollow's foot, and so fast at its top (px/s; 300 and 370 until Simon had
                              // played it: very slow at the beginning, 30 % faster there),
      start: 0.9,      // ... up to that pace in so long, from the hollow's floor (s)
      leap: 0.3,       // a leap to the other wall takes so long (s),
      air: 0.9,        // ... it keeps so much of its pace up the wall meanwhile,
      arc: 44,         // ... and is so far over its line in the middle of it (px, for the eye and for what it takes there)
      buffer: 0.14,    // a tap so long before it has landed is kept, and is the next leap (s)
      steer: 0.45,     // a side held further than this (0 to 1) is a press: a tap (not the lean, nor a sliding finger)
      offset: 300,     // the picture has its feet so high over its lower edge (px; 520 else): what comes is seen 2.5 s before
      foot: 70,        // it begins so high over the hollow's floor (px),
      clear: 1000,     // ... and nothing is in its way for so far from there
      gap: [430, 320], // from the top of one thing in its way to the foot of the next: so far at the hollow's foot, so far at its top (px),
      jitter: 40,      // ... give or take
      pad: 20,         // a leap is planned to be clear of a thing by so far (px: where the acorns hang)
      same: 0.3,       // the next thing is on the wall the last was on with this chance (else on the other: a leap)
      easy: 4,         // the first so many things are beetles that sit still
      forms: { beetle: 5, pecker: 4, resin: 3 },      // what is in its way, by weight (never the same twice running but a beetle),
      since: { pecker: 0.12, resin: 0.25 },           // ... and none before so far up the hollow (0 to 1)
      // a stag beetle on a wall: it walks up a stretch of it and down again
      beetle: { roam: [80, 220], pace: [50, 90], w: 44, h: 60 },      // so far up from its place (px), so fast (px/s); what hurts of it (px from the wall, high)
      // a woodpecker, outside: its hole in the wall is seen from afar; it knocks when the squirrel is `near` under it,
      // `knock` s later its beak is through the wall and across a quarter of the shaft, `out` s long, then it draws
      // back for `back` s and knocks again
      // (`near`, and the owl's `sees` and `swoops`, are a quarter more since it runs faster: as long beforehand as they were)
      pecker: { near: 800, knock: 0.85, out: 1.5, back: 0.6, reach: 96, h: 40 },
      // resin that has run down a wall: it holds whoever runs into it until `taps` taps have torn it free. The
      // woodpecker hears it struggle: it knocks at that place, and after `hold` s its beak is through the wall there
      // (a heart, and free). `reach`, `h`: how far it stands out from the wall, how high it is (px)
      resin: { reach: 36, h: 100, taps: 3, hold: 1.8 },
      // the owl, at the hollow's top: on a stub out of a wall, `perches` times, `apart` px from one to the next, the
      // last `rest` px under the way out. Awake, it sees the squirrel `sees` px under it and hoots; `swoops` px under
      // it, it makes for the wall the squirrel is on (across in `fly` s, if that is the other one) and waits there with
      // its wings out: the leap away from it comes after that. Asleep it stays where it is. `w`, `h`: what hurts of it
      // (px from the wall, and over its stub)
      owl: { perches: 3, apart: 680, rest: 620, sees: 1000, swoops: 600, fly: 0.4, w: 84, h: 92 },
      // acorns across the middle of the shaft, a row of `n`, `dx` px apart, where a leap takes them all: where a leap
      // is due, between two things on different walls; and between two on the same wall with the chance `bonus`: a
      // leap there and one back (`room`: only where there is so much room for it, px). One is taken within `r` px of
      // the squirrel's middle and is `suns` suns. `hearts`: so far up the hollow (0 to 1) the middle one of the next
      // row is a heart, if one is missing when it comes into the picture
      acorns: { n: 3, dx: 84, bonus: 0.4, room: 150, r: 58, suns: 1, hearts: [0.36, 0.68] },
      top: 320,        // the way out, into the day: so far under the sub-stage's last floor (px)
      rise: 560,       // ... and the trunk's broken top is so far over the way out (px): the day falls in from there
      out: 0.3,        // the picture goes over into the day in so long (s), and comes up out of the dark as quickly
      depth: 0.86,     // the back of the hollow is a little further away than the squirrel: it goes by this much slower
      lines: ['Whee!', 'Mine, mine, mine!', 'Nearly home!', 'Hup!'],      // the squirrel, now and then (`every`: at every so-manieth leap)
      every: 9,
      ouch: ['Eek!', 'My tail!', 'Ow!'],      // ... and when it has been hit
    },
    row: 600, jitter: 0, floors: 0, perch: 1.04, suns: 0, sunsAt: [0, 0, 0], refill: 0, pad: 0, crowFrom: 9999, crow: 0, crowSpeed: [0, 0],
    life: false,
    bubble: null,
    // the card that says what there is to do (hud.js drawTip): gone once it has leapt twice
    card: { kind: 'leap', after: 0.6, burn: 2, wait: 9, cheer: 1.1 },
    toast: "Up the squirrel's tree!",
    hello: ['Home we go!', 'Up we go, acorn!', 'Off to my nest!', 'Hold on tight!'],      // the squirrel, as it sets out with him ("Mine!" it has said in the scene, finale.js)
  },
};
if (typeof location !== 'undefined') {      // (read here, as flow.js reads its own: the world's first rows are built before dev.js is asked)
  const m = /[?&]spell=([^&]*)/.exec(location.search);
  if (m && m[1] === '0') SPELLS.on = false;
  else if (m && SPELLS[m[1]] && SPELLS[m[1]].who) SPELLS.force = m[1];
  const h = /[?&]hard=([0-9.]+)/.exec(location.search);
  if (h) SPELLS.hard = +h[1];
}

// The spell that is cast at Rapunzel's balcony number `i` on the way (from 0), or null.
// (Whether it is cast there is the level's to say: the son's only among the trees, level.js spellDue.)
export const spellAt = (i) => {
  if (!SPELLS.on) return null;
  if (SPELLS.force) return SPELLS.force;
  const A = SPELLS.at, k = i - (A.length - 1);
  return i < A.length ? A[i] || null : k % SPELLS.every === 0 ? SPELLS.order[(k / SPELLS.every - 1) % SPELLS.order.length] : null;
};

// The sub-stage as it is in a round: who is ahead of him (the son's: the bubble with the prince in it), and the card.
//   stations   where the bubble waits, from the lowest: { x, y }; the last is by Rapunzel's roof (null: the spell has no bubble)
export class Chase {
  constructor(kind, stations, rng) {
    this.kind = kind;
    this.S = SPELLS[kind];
    this.stations = stations;
    this.at = 0;
    if (stations) { this.x = stations[0].x; this.y = stations[0].y; }
    this.t = 0;
    this.rng = rng;
    this.line = null;          // what the prince says from in there: { text, t }
    this.said = 0;
    this.hidden = false;       // the scene at Rapunzel's balcony shows the bubble itself (finale.js `rescue`)
    this.seen = 0;             // how long he has been as high as the floor it waits over (s)
    this.sparkT = 0;
    this.weather = 'own';      // the sub-stage's weather: a kind of its own, or 'own', the tower's there (world.js spellWeather)
    this.card = { kind: this.S.card.kind, state: 'wait', t: 0, burn: 0 };      // wait, show, cheer, gone (hud.js drawTip: { kind: 'rocket' | 'tongue', state })
  }
  get last() { return this.at >= this.stations.length - 1; }
  // Rapunzel's balcony stands (level.js makeRow): the last station is by its roof, on the side `side`.
  roof(bower, side) { const B = this.S.bubble; if (!B) return; const s = this.stations[this.stations.length - 1]; s.x = bower.x + side * B.roof[0]; s.on = bower; s.dy = B.roof[1]; s.y = bower.y + s.dy; }
  update(dt, world) {
    const B = this.S.bubble, pl = world.player, C = this.card;
    this.t += dt;
    // the card: up a moment after the sub-stage has begun, until he has burned the rocket for a moment (his tongue has
    // pulled him up) or it has been up long enough
    const K = this.S.card;
    if (C.state === 'wait' || C.state === 'show') {
      C.t += dt;
      if (pl.thrusting || (pl.tongue && pl.tongue.state === 'pull')) C.burn += dt;
      if (C.state === 'wait') { if (C.burn >= K.burn) C.state = 'gone'; else if (C.t >= K.after) { C.state = 'show'; C.t = 0; } }
      else if (C.burn >= K.burn) { C.state = 'cheer'; C.t = 0; }
      else if (C.t >= K.wait) C.state = 'gone';
    } else if (C.state === 'cheer' && (C.t += dt) >= K.cheer) C.state = 'gone';
    if (!B) return;
    // the bubble: on to the next station a moment after he has come up to its floor, or when he comes too near
    // (never from the last: there it waits for him)
    let s = this.stations[this.at];
    if (s.on) s.y = s.on.y + s.dy;      // (what is on the tower moves with the picture)
    if (!this.last && pl.alive && !pl.carried) {
      if (pl.y >= s.floor - 6) this.seen += dt;
      if (this.seen >= B.linger || pl.y + pl.h > s.y - B.near) {      // (by where it waits, not by where it is: it may be on its way there still)
        s = this.stations[++this.at];
        this.seen = 0;
        this.line = { text: B.lines[(this.said++ + this.rng.int(0, 1)) % B.lines.length], t: 0 };
        world.audio.bubble();
      }
    }
    // (it keeps ahead of him: faster than his rocket while he is on its heels)
    const dy = s.y - this.y, dx = s.x - this.x, v = Math.max(B.speed * clamp(Math.abs(dy) / 500, 0.25, 1.6), dy > 0 && pl.y + pl.h > this.y - 2 * B.near ? pl.vy + 260 : 0);
    this.y += clamp(dy, -v * dt, v * dt);
    this.x += clamp(dx, -260 * dt, 260 * dt);
    if (this.line && (this.line.t += dt) >= B.say) this.line = null;
    // her magic trails from it while it is on its way
    this.sparkT -= dt;
    if (Math.abs(dy) > 40 && this.sparkT <= 0 && this.y < world.cam.top + 200) { this.sparkT = 0.07; world.particles.sparkles(this.x + this.rng.range(-70, 70), this.y - 110, 1, SPELLS.magic); }
  }
  // The bubble's middle in the picture, with its bobbing.
  spot(cam) { return { x: cam.sx(this.x) + Math.sin(this.t * 1.3) * 10, y: cam.sy(this.y) + Math.sin(this.t * 2.1) * 8 }; }
  draw(g, cam, art) {
    if (this.hidden || !this.S.bubble) return;
    const B = this.S.bubble, q = this.spot(cam);
    if (q.y < -B.r - 60 || q.y > H + B.r) return;
    drawBubbled(g, art, q.x, q.y, this.t, 1);
    const L = this.line;
    if (L) {
      const half = 13 * L.text.length + 34, side = q.x > W / 2 ? -1 : 1, y = Math.max(SAFE.top + 330, q.y - 170);      // (under the HUD's rows)
      speech(g, L.text, clamp(q.x + side * 150, half, W - half), y, q.x + side * 40, y + 70, clamp(L.t / 0.22, 0, 1), clamp((B.say - L.t) / 0.2, 0, 1));
    }
  }
}

// The good fairy's game as it is in a round (`fairy`): her cushion, which is what the player steers, and she under
// it. The cushion is a thing to land on like any other (platforms.js `cushion`), so the round's own rules catch him
// on it and bounce him; what is its own is here: steering moves it, it keeps its height in the picture (so it goes
// up after him when he has been thrown, and every catch is higher), he drifts on in his sleep and where on it he
// comes down says how far and which way (so she has to keep up with him: a cushion that stays where it is loses
// him), and whoever falls past it is fetched with a bubble, for a heart.
//   floorY   the floor the spell is cast on (the cushion begins just over it)
export class Catch extends Chase {
  constructor(kind, rng, world, floorY) {
    super(kind, null, rng);
    const K = this.K = this.S.catch, pl = world.player;
    this.world = world;
    this.cushion = new Platform('cushion', floorY + K.start, { x: clamp(pl.x, -K.lim, K.lim) });
    world.platforms.push(this.cushion);
    this.vx = 0;               // how fast she flies sideways (px/s)
    this.face = 1;             // which way she looks
    this.capY = null;          // the cushion goes no higher than this: under Rapunzel's balcony at the end (roof)
    this.goal = null;          // ... and her balcony, the platform he is thrown onto at the last catch (`home`: it has been)
    this.home = false;
    this.catches = 0; this.misses = 0;
    this.throwVx = null;       // what the cushion gives him sideways when it throws him (px/s), from his landing on it to his push-off
    this.mark = null;          // where he will come down on the cushion's height: { x, t: in so long (s) }, or null
    this.zT = 0; this.zs = []; // the z's that rise from him: { x, y, t, big }
    this.wand = 0;             // her wand's flourish after a boost (s left)
    this.dent = 0;             // how far the cushion is pressed in (0 to 1)
    this.here = 1;             // how far she is there under it (0 to 1; while the good fairy has him, a life lost, it is she who is with him: fairy.js)
  }
  // Rapunzel's balcony stands over the sub-stage's last floor: the cushion stays under it, so that he comes down on the balcony.
  roof(bower, side, floorY) { this.capY = floorY + 110; this.goal = bower; }
  // He has come down on the cushion (world.js onPlayerLand): it throws him on the way he was going, and where on it he
  // came down adds to that or takes from it (`drift`, `aim`). Never straight up from a cushion that waits for him.
  caught(pl, world) {
    const K = this.K, c = this.cushion, d = pl.x - c.x, half = K.w / 2;
    this.catches++;
    this.card.burn++;
    this.throwVx = clamp(headed(pl, K) * K.drift + clamp(d / half, -1, 1) * K.aim, -K.aim, K.aim);
    // (the last catch, the cushion as high as it goes under Rapunzel's balcony: she throws him onto it, wherever on the
    // cushion he came down. Up to the top of the throw and down to the balcony's floor takes so long.)
    if (this.goal && c.y >= this.capY - 1) {
      const top = c.y + JUMP_VY * JUMP_VY / (2 * GRAVITY), T = JUMP_VY / GRAVITY + Math.sqrt(Math.max(0, 2 * (top - this.goal.y)) / GRAVITY);
      this.throwVx = (this.goal.x - pl.x) / T;
      this.home = true;
    }
    pl.vx = 0;
    this.dent = 1;
    world.audio.pillow();
    world.particles.cloudPuff(pl.x, c.y, 60, 5);
    if (this.home) this.line = { text: K.off, t: 0 };
    else if (this.catches === 1 || this.catches % K.every === 0) this.line = { text: K.lines[(this.said++) % K.lines.length], t: 0 };
    world.onCatch(pl, this);
  }
  // ... and it throws him (world.js onPlayerJump).
  thrown(pl) { if (this.throwVx != null) { pl.vx = this.throwVx; if (this.throwVx) pl.facing = Math.sign(this.throwVx); this.throwVx = null; } }
  // The boost is her wand (world.js onPlayerBoost): a flourish, and its sparks fly from it to him.
  boosted(pl, world) {
    const [wx, wy] = this.wandAt();
    this.wand = 0.4;
    for (let i = 1; i <= 6; i++) world.particles.sparkles(wx + (pl.x - wx) * i / 6, wy + (pl.y + pl.h * 0.4 - wy) * i / 6, 2, this.S.light);
    world.audio.twinkle();
  }
  // Where she is: under the cushion's middle, her feet `under` below its top; and her wand's star.
  get fx() { return this.cushion.x; }
  get fy() { return this.cushion.y - this.K.under; }
  wandAt() { return [this.fx + this.face * 44, this.fy + 156]; }
  update(dt, world) {
    super.update(dt, world);      // (the card)
    const K = this.K, c = this.cushion, pl = world.player, input = world.input;
    // steering moves her, as it moves him elsewhere
    const axis = world.started && pl.alive && input ? input.axis : 0, top = input && input.usingTilt ? TILT_SPEED : MOVE_SPEED;
    this.vx = axis ? moveToward(this.vx, axis * top, MOVE_ACCEL * dt) : moveToward(this.vx, 0, MOVE_DECEL * dt);
    c.x += this.vx * dt;
    if (Math.abs(c.x) > K.lim) { c.x = Math.sign(c.x) * K.lim; this.vx = 0; }
    if (Math.abs(this.vx) > 40) this.face = Math.sign(this.vx);
    // it keeps its height in the picture: up after him when he has been thrown, never close under his feet
    const want = Math.min(world.cam.target + K.at, this.capY != null ? this.capY : Infinity);
    if (want > c.y) {
      let y = Math.min(want, c.y + K.rise * dt);
      if (pl.y >= c.y) y = Math.min(y, Math.max(c.y, pl.y - K.clear));
      c.y = y; c.baseY = y; c.ly = y;
    }
    this.dent = Math.max(0, this.dent - dt * 5);
    this.here = world.fairy.on ? 0 : Math.min(1, this.here + dt * 4);
    if (this.wand > 0) this.wand -= dt;
    if (this.line && (this.line.t += dt) >= 1.3) this.line = null;
    // a miss: he has fallen past the cushion. A heart, and her bubble brings him back up over it; with his last heart
    // he falls on, and that is a life, as a fall is. Not over the last floor, where a fall costs nothing (world.js rescue).
    if (pl.alive && !pl.carried && !pl.heldBy && pl.vy < 0 && pl.y < c.y - K.miss && pl.hearts > 1 && !world.atTopEnd) this.missed(pl, world);
    // where he will come down, on the cushion's height
    this.mark = null;
    if (pl.alive && !pl.carried && pl.state !== 'bouncing' && pl.y > c.y) {
      const t = (pl.vy + Math.sqrt(pl.vy * pl.vy + 2 * GRAVITY * (pl.y - c.y))) / GRAVITY;
      this.mark = { x: driftTo(pl.x, pl.vx, t, pl.fig.adrift), t };
    }
    // he sleeps: z's rise from him
    this.zT -= dt;
    if (this.zT <= 0 && pl.alive && !pl.carried) { this.zT = K.z; this.zs.push({ x: pl.x + pl.facing * 30, y: pl.y + pl.h - 10, t: 0, big: this.zs.length % 2 === 1 }); }
    for (const z of this.zs) { z.t += dt; z.y += 70 * dt; z.x += Math.sin(z.t * 4) * 30 * dt; }
    if (this.zs.length && this.zs[0].t > 1.4) this.zs.shift();
  }
  missed(pl, world) {
    const K = this.K;
    this.misses++;
    pl.hearts -= 1;
    pl.combo = 0; pl.chain = 0;
    world.onPlayerHurt(pl, { kind: 'miss', x: pl.x, y: pl.y });
    pl.carry(this.cushion);
    pl.invuln = INVULNERABLE_TIME + 1.2;
    world.audio.bubble();
    this.line = { text: K.oops[this.misses % K.oops.length], t: 0 };
    world.onMiss(pl, this);
  }
  // The spell is over (world.js endSpell): the cushion goes with her.
  end(world) { this.cushion.alive = false; world.platforms = world.platforms.filter((p) => p !== this.cushion); }
  draw(g, cam, art) {
    if (this.hidden) return;
    const A = art.sleep, c = this.cushion, K = this.K, here = this.world.fairy.on ? 0 : this.here;
    const x = cam.sx(c.x), y = cam.sy(c.y), t = this.t, bob = here ? Math.sin(t * 3.1) * 4 : 0;
    // where he will come down: a sparkle on the cushion's height, brighter while the cushion is not under it
    const m = this.mark;
    if (m && m.t < K.mark * 2) {
      const off = Math.abs(m.x - c.x) > K.w / 2 - 20, a = clamp(1 - m.t / (K.mark * 2), 0.25, 1) * (off ? 1 : 0.45), s = (off ? 1.2 : 0.9) + 0.15 * Math.sin(t * 14);
      g.blit(art.sign.sparkle, cam.sx(m.x), y - 6, { sx: s, sy: s, alpha: a, glow: 0.8 });
    }
    // she, under the cushion, holding it up with her wand; her light about her
    if (here > 0) {
      const fx = x, fy = y + this.K.under + bob, beat = Math.floor(t * 7) % 2 ? 'A' : 'B';
      g.halo(fx, fy - 84, 120, this.S.light, (0.2 + 0.05 * Math.sin(t * 5)) * here, { glow: 0.5 });
      g.blit(art.origin.fairy['cast' + beat], fx, fy, { flip: this.face < 0, alpha: here, glow: 0.15 });
      const wx = fx + this.face * 44, wy = fy - 156, s = 0.9 + 0.2 * Math.sin(t * 9) + (this.wand > 0 ? 0.8 : 0);
      g.blit(art.sign.sparkle, wx, wy, { sx: s, sy: s, alpha: here, glow: 0.9 });
    }
    // the cushion: pressed in for a moment when he comes down on it
    const d = this.dent;
    g.blit(A.cushion, x, y + bob * 0.5 + d * 10, { sx: 1 + 0.1 * d, sy: 1 - 0.3 * d });
    // his z's
    for (const z of this.zs) g.blit(z.big ? A.zBig : A.z, cam.sx(z.x), cam.sy(z.y), { alpha: clamp(1.4 - z.t, 0, 1) * clamp(z.t / 0.15, 0, 1) });
    // what she says
    const L = this.line;
    if (L && here > 0) {
      const half = 13 * L.text.length + 34, side = x > W / 2 ? -1 : 1, by = y + this.K.under - 60;
      speech(g, L.text, clamp(x + side * (half + 56), half, W - half), by, x + side * 50, by + 10, clamp(L.t / 0.2, 0, 1), clamp((1.3 - L.t) / 0.2, 0, 1));
    }
  }
}
// Her feet are so far under the cushion's top (px): the cushion rests on her wand's star, over her crown.
// Which way the sleeper is going as he comes down (1 or -1): the way of his sideways speed, and come straight down
// (her bubble has set him there, or a catch held him back) toward the picture's middle.
export function headed(pl, K) { return Math.abs(pl.vx) > K.still ? Math.sign(pl.vx) : pl.x > 0 ? -1 : 1; }
// Where somebody adrift is after t seconds (player.js `adrift`: turned back `edge` px from the picture's edge, no
// slower than `least` and at `back` of his speed).
function driftTo(x, vx, t, adrift) {
  const lim = W / 2 - (adrift ? adrift.edge : 0);
  for (let i = 0; i < 4 && t > 0; i++) {
    const to = x + vx * t;
    if (Math.abs(to) <= lim || !vx) return clamp(to, -lim, lim);
    const side = Math.sign(to), dt = Math.max(0, (side * lim - x) / vx);
    x = side * lim; t -= dt;
    vx = -side * (adrift ? Math.max(adrift.least, Math.abs(vx) * adrift.back) : Math.abs(vx));
  }
  return clamp(x, -lim, lim);
}

// The prince in the witch's bubble, its middle at (x, y): he knocks on its wall, now on one side, now on the
// other. `k`: how far the bubble is there (it closes round him: finale.js). Drawn with what there is: his own
// sprite and the treasury's bubble in her colour.
export function drawBubbled(g, art, x, y, t, k = 1) {
  const A = art.prince, V = art.vault, wob = Math.sin(t * 5) * 0.03, knock = t % 2.6 < 0.9, beat = knock ? Math.floor(t * 9) % 2 : 0;
  const left = Math.floor(t / 2.6) % 2 === 1, sc = easeOutBack(clamp(k, 0, 1));
  const s = A.right[knock ? (beat ? 'jumpUp' : 'standing') : 'falling'] || A.right.standing;
  g.blit(s, x + (knock ? (left ? -1 : 1) * (10 + beat * 8) : 0), y + PLAYER_H / 2, left ? FLIP : undefined);      // (his sprite stands on its feet)
  g.halo(x, y, 190 * sc, SPELLS.magic, 0.28, { glow: 0.4 });
  g.blit(V.bubbleFill, x, y, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.2, tint: SPELLS.magic });
  g.blit(V.bubble, x, y, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.95, tint: '#e6d2ff', glow: 0.2 });
  if (knock && beat) g.blit(art.sign.sparkle, x + (left ? -1 : 1) * 118, y - 20, { alpha: 0.9, glow: 0.6 });
}

// A spell's numbers at a hardness (SPELLS.harder): set in SPELLS itself, from what they were when the game
// started, so that whoever reads them (the plan, the player, the world, the simulator's bots) has the same.
// 0 is the game as first met, and so is every game where the table is null. What it was set to comes back.
const BASE = {};
const walk = (o, path) => { const ks = path.split('.'), last = ks.pop(); for (const k of ks) o = o[k]; return [o, last]; };
export function spellHarden(kind, h) {
  const H = SPELLS.harder, T = H && H[kind], base = BASE[kind] || (BASE[kind] = {});
  h = T ? Math.max(0, Math.min(H.most, h || 0)) : 0;
  for (const path of Object.keys(T || base)) {
    const [o, k] = walk(SPELLS[kind], path);
    if (!(path in base)) base[path] = Array.isArray(o[k]) ? o[k].slice() : o[k];
    const a = base[path], b = T ? T[path] : a, whole = Number.isInteger(a) && Number.isInteger(b);
    const at = (x, y) => { const v = x + (y - x) * h; return whole ? Math.max(1, Math.round(v)) : v; };
    o[k] = Array.isArray(a) ? a.map((x, i) => at(x, b[i])) : at(a, b);
  }
  return h;
}
