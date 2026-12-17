import { W } from './config.js';

// The endless tower's flow: who is met when, how many of them, and that each is seen before it can hurt.
// (docs/DESIGN.md, the decision log, 2026-12-05.) Simon, having played the tower with all its creatures: it is a
// jumble with only a thin thread through it, how hard it is does not go up in a line and is at times far too
// much, and what takes a heart is too often not seen coming (a crow that flies in, a guard whose pike comes out
// of a window), while the player is busy with the bounce. Measured (the bots, the tower as it was): seven kinds
// of creature come in at 120 m at once and the hits go up there in a step, then stay level for good; a row
// rolled each kind by itself, so that one row in six with anybody in it had three to seven; a quarter of all
// hits were crows, two in three of them within a second of the crow's coming into the picture (it left by one
// edge, came back in by the other and made for his height); a window guard was not to be seen until half a
// second before his thrust.
//
// So the endless tower has rules of its own (the towers keep theirs until these have been played):
//  - A cast. The tower is a row of stretches (a pacing cycle of level.js: 75 m that build up, 15 m of rest),
//    and a stretch has a cast: one lead and one or two others. The cast's rolls are likelier; whoever is not in it
//    is met only where the cast leaves room. A kind comes into the tower as its stretch's lead (`debut`), one
//    or two new ones to a stretch and none before its stretch; once all are known the casts take turns, so
//    that what changes is who is there, stretch by stretch, and not that all are there at once.
//  - A budget. So many creatures to 100 m of climb, a line that rises with the height (`base`, `per100`,
//    `most`: the densest the tower was, reached at 1130 m), a little under it at a stretch's start and over it
//    at its end (the pacing's wave), none in the rest. What a row rolls are candidates; the budget says how
//    many of them stand, so that there is no heap and no gap, and the witch's dive waits until the picture is
//    calm.
//  - Seen first. A crow no longer leaves the picture to come back by the other edge, nor makes for his
//    height: it flies to and fro between the trunks at its own height, never faster than `crow.most`. A
//    window guard stands at his window with his pike upright for as long as the window is in the picture,
//    and levels it for `grabber.windup` before he thrusts.
//  - From above he wins (Simon's rule, 2026-12-05). Whoever bites can be come down on: the five who had no
//    head to land on (the witch, with her scissors or without, a window guard's pike, a flowerpot, a flask in
//    the air) are beaten by a pogo as the others are (`pogo`). The hedgehog is not, by his own rule, nor the
//    snapping plant's open mouth.
//  - A hit costs a heart and not the jump as well (`hurt`): he keeps what he had of the way up, and is thrown
//    aside less.
//  - The witch and the guard, who took the most hearts after that (2026-12-05; measured, a good bold run): she
//    hit more often crossing the picture than diving (she flew at one height and he climbed into her), and a
//    guard's halberd never hit at all: every one of his hits was his body, a fifth of a second after his "!".
//    So while she crosses she keeps above his reach, at the far edge she hovers with her broom's nose at him
//    before she dives, and low in the tower the dive is slower (`witch`). And a guard's body is no wall to run
//    into: he levels his halberd at whoever comes near and holds it there, and only the thrust hurts, which
//    comes when the prince is before it and no sooner than `guard.windup` after the "!" (`guard`): from below
//    and from the side. From above he wins here too, on the helmet as ever and on the halberd as on a pike.
//    Both say a word in a speech bubble as they level their weapon (`say`).
//  - The bat (measured inside, where it took 43 % of the hits: two in three of them in the fifth of a second
//    after it let go, he at its roost at the top of his jump onto its ledge, and next to none in its pass). It
//    drops clear of its roost first and bites only once it has been clear of him (`bat`).
//  - Chains (`chain`): now that whoever bites can be come down on, going from head to head is worth it: a pogo
//    gives boost back as a landing does, and a second and third creature with no landing in between give more.
//  - An edge that forgives (`edge`): a third of a beginner's falls passed the end of something to land on by a
//    hand's breadth (16 px, four art pixels) on the way down. Those land.
//  - Waves in place of a line (`wave`; Simon's choice, 2026-12-05, having climbed above 2400 m: flow comes of
//    tension and of drawing breath). Measured, the tower as it was: from a stretch's first metre its creatures
//    stood at four fifths of what they were at its end (12 to 16 to 100 m high up), so a stretch was a plateau
//    with a gap behind it, and from 1130 m, where the line ends, every stretch was the last one again. Now a
//    stretch is an arc: a quiet beginning in which its lead is met alone, a rise to a peak at two thirds, a
//    falling off, and the rest, which begins with a floor across the width and on it a heart, if he is missing
//    one, or a lantern. Above the line's end the peaks go on rising and the rests stay as they are.
//  - Rooms behind the doors (`visit`; Simon, 2026-12-05, having played the waves: the endless climb always
//    begins outside in the forest, a door leads in as ever, but the inside is no second endless tower: behind
//    each door is another room, of a length that is never the same and never short, and at its end the way on
//    is the door out, as at a stage's end). Outside is the journey, a door is a detour with a beginning and an
//    end, and what is behind it is a surprise. The room's last floor is a rest's floor, so that a room ends as
//    a stretch does: breath, the gift, the door.
// `?flow=0` is a visit to the tower as it was; the simulator takes `TUNE='{"flow":{"on":false}}'`.
export const FLOW = {
  on: true,
  // the budget: creatures to 100 m of climb. At the foot (the lawn outside, the hall inside: each as gentle as it
  // was), more with every 100 m, and the most there are.
  base: { outside: 3, inside: 1.5 }, per100: 1.15, most: 16,
  // a stretch as an arc (level.js wavePacing, flowAdmit, makeRow; world.js giveRest). Its first `intro` px are the
  // quiet beginning: the budget is `calm` of the peak's, only the stretch's lead stands, one in a row at the most,
  // and the first of them for certain (the witch and her apprentice keep away; where the lead is one who stands
  // on a balcony or a gallery, a row is `seat` times as likely to have one until he has stood; and if no lead
  // has found a place by the beginning's end, nobody else stands until one has, up to `meetBy` px into the
  // stretch: whoever leads is met first, in four stretches of five). From there it rises to the peak,
  // `peakAt` px into the stretch (two thirds), and falls off to `tail` of the peak's where the rest begins. `level`:
  // what a stretch has in all against the line (1: as many creatures as the line says, in an arc; the peak is then
  // 2.3 times the line). `first`: the same for the tower's first stretch (it begins on the lawn or in the hall,
  // where nothing stands, so that all it has would stand at its peak: 0.85 is as many as it had, 2.5 to 100 m
  // outside; and it is not given its first for certain: a round begins as it did). Above the height where the
  // line ends (`most`) the peak is higher by `more` with every 1000 m, up to 1 + `moreTop` times what it is
  // there (half as high again at 2000 m, three quarters at 2400 m); the beginning, the tail and the rest stay.
  // `dry`: how likely a crumbling or a short branch is in the beginning and at the peak (against the tier's
  // chance; 0.8 to 1.2 up a stretch as it was; a higher peak has no more of them: up there it is creatures that
  // are more, not falls). `floor`: the rest's first row is a floor across the width, and on it lies a heart if he
  // is missing one when it comes into the picture, else a lantern that stays (`gift`: px from the middle); with
  // it hearts come by chance nowhere else, only the one that is certain when he is down to his last (`hearts`
  // true: by chance as well, as it was). The witch does not set out in a stretch's beginning, past its peak or
  // in its rest, and if he is in a rest or a beginning before she has dived she flies on (enemies.js Witch).
  // null: a stretch as it was (a rise from 0.92 to 1.48 of the line over its 75 m, a rest with no floor)
  wave: { intro: 1500, calm: 0.2, peakAt: 6000, tail: 0.3, level: 1, first: 0.85, seat: 4, meetBy: 3000, more: 0.6, moreTop: 1.5, dry: [0.8, 1.2], floor: true, gift: [120, 200], hearts: false },
  // what can be saved up (a creature costs 1): at the lawn, at `holdTop` px and above. Under 2 no row has two.
  // `heap`: with so many standing in the last ten metres nobody more does (a room's own neither): a peak high
  // up has two in a row, and not three such rows running (below the line's end no ten metres have more than
  // four anyway; 0: no guard).
  hold: [1.25, 2.2], holdTop: 60000, heap: 5,
  // rooms behind the doors (level.js enterVisit, pickVisit, makeRow; world.js switchPlace, onVisitEnd). Whoever
  // comes in by a door from outside is in a room: one of `themes` (level.js VISITS says what each is), drawn from
  // a shuffled bag, so that none comes again before all have been (below `gentleTo` px only the `gentle` ones;
  // the dark rooms from `darkFrom` on, their lights out for `darkMost` px at the most and on again `lit` px
  // before the room's end). No door leads out on the way: the room ends with a floor across the width where its
  // last arc does (`arc`, below), the door `doorGap` over it, and the picture stays with that
  // floor `shown` px above its lower edge until he has gone through (as at a stage's end, stages.js; who drops
  // out of the picture there is carried back up). From `late` px before it nothing long is begun. A golden door
  // to the treasury stands in `vault` of the rooms, where the treasury still lets him out below the room's end.
  // Outside again, the next door comes as the doors do (level.js GATE_EVERY above the one he came out of).
  // A room is a stretch of its own (`arc`; level.js stretchAt, wavePacing): the wave is counted from its door
  // and not by the height, so that a room has a beginning, a peak and an end whatever height its door stands
  // at. Its length is rolled (`len`, px from the door to its last floor); up to `two` it is one arc, the quiet
  // beginning `intro` px with only its lead (nobody in the first `hush` px, then the lead for certain) and
  // at `calm` of the peak's budget (a stretch outside begins at 0.2 after its rest: a room is entered by
  // choice and is inhabited from its door), the
  // peak at the same share of the climb as a stretch's, the last floor in the rest's place; longer, it is two
  // such arcs with a rest and its floor between. Its cast is of those who live in it, whoever has come into
  // the tower by the height (he has climbed outside, and a room is a place of its own). `arc` null: a room on
  // the height's stretches, as it was at first (it ended with the first rest's floor `min` px or more above
  // the way in, and began wherever in a stretch its door stood: a third of the rooms with a tail, a rest and
  // a quiet beginning, 30 to 45 m with nearly nobody, and the first room of every round with a cast of the
  // height's who did not live in it). `base`: where the budget's line begins in a room, the outside's, since
  // he comes in from there and a room is no gentler start (null: the inside's, 1.5, as it was at first).
  // Null: the tower as it was, doors both ways and the inside without end. A round begun inside by a helper
  // (`?place=inside`) is that too, until he has gone out by a door.
  visit: {
    min: 8000, doorGap: 270, shown: 110, late: 2500, vault: 0.35,
    arc: { len: [8000, 17000], two: 12000, intro: 1000, calm: 0.6, hush: 500 }, base: 3,
    themes: ['hall', 'guards', 'library', 'belfry', 'dark', 'greenhouse', 'kitchen', 'parlour', 'potions', 'observatory'],
    gentle: ['hall', 'library', 'kitchen', 'greenhouse'], gentleTo: 40000,
    darkFrom: 50000, darkMost: 9000, lit: 1200,
  },
  // a stretch's cast: so many beside the lead (in the first stretches, and from stretch `supportFrom` on); how much
  // likelier the lead's rolls are, and the others', and what their chance in a row is at the least
  support: [1, 2], supportFrom: 3, lead: 2.6, with: 1.6, leadAtLeast: 0.5, withAtLeast: 0.15,
  // who comes into the tower in which stretch (the first named is that stretch's lead)
  debut: {
    outside: [['crow', 'spider'], ['squirrel', 'bat'], ['hedgehog', 'wisp'], ['grabber', 'imp'], ['gargoyle'], ['guard', 'pot']],
    inside: [['bat', 'web'], ['guard', 'grabber'], ['ghost', 'cat']],
  },
  witchFrom: 18000,           // the witch's first dive is due from here (px): the second stretch has the squirrel and the bat to itself
  witchCalm: 1,               // she sets out only while no more creatures than this are in the picture
  crow: { edge: 78, most: 270 },        // where it turns, px inside the picture's edge; px/s at the most
  grabber: { windup: 0.75, level: 0.55 },      // seconds his pike is levelled before the thrust, and how far down it comes meanwhile (0 to 1)
  // the witch on her broom (enemies.js Witch): until she dives she keeps `keep` px above his feet (she follows
  // his climb at `follow` a second while she crosses, `followAim` while she takes aim), so that the dive comes
  // down at him and can be stepped out of, not level with him and along his way; at the far edge she hovers for
  // `windup` seconds before it; she dives at where he will be in `lead` seconds sideways (0.25 as it was) and at
  // the height he is at (she led him upward by 0.2 s: with that she flew level at a prince on his way up); the
  // dive's speed, px/s, at `witchFrom` and at `diveTop` px and above (860 as it was everywhere), and never so
  // fast that she is with him in under `least` seconds
  witch: { keep: 640, follow: 8, followAim: 20, windup: 0.55, lead: 0.25, dive: [620, 860], diveTop: 80000, least: 0.8 },
  // a guard on a balcony or a gallery (enemies.js Guard): he sees the prince from `below` px under his floor on
  // (100 as it was), levels his halberd and holds it levelled; `windup` seconds at the least from the "!" to a
  // thrust; out of his sight for `lose` seconds he stands down; `step`: how far he steps back as he levels it,
  // and forward into the thrust, px (the halberd reaches as far as it is drawn: 64 px past his body in the thrust,
  // 90 as it was); `parried`: seconds until he is ready again once the halberd has been come down on
  guard: { windup: 0.7, below: 420, lose: 1.2, step: 24, parried: 2.5 },
  // what a guard says (Simon's idea: a speech bubble, a word like "Achtung", as he levels his weapon and before he
  // thrusts): a bubble in the "!"'s place, over a balcony's or a gallery's guard and over a window's (enemies.js
  // Guard, Grabber, sayOf; speech.js). The words are short, so that the bubble hides little of the way up; they take
  // turns. `pop` and `fade`: seconds it takes to come up, and to go once he thrusts or stands down. For the eye
  // only: nothing in the simulator. null: the "!" as it was
  say: { guard: ['Halt!', 'Stop!', 'Hey!', 'Aha!'], grabber: ['Hey!', 'Aha!', 'Halt!', 'Oho!'], pop: 0.16, fade: 0.22 },
  // a bat (enemies.js Bat): woken, it lets go and drops clear of its roost before it swoops, `drop` seconds, `fall` px
  // down and `back` px to the side away from him, biting nobody (it bit in the moment it let go, and that was all it
  // did: he was at its roost then, at the top of his jump on the way onto its ledge); the pass begins where the drop
  // ends and bites only once it has been clear of him
  bat: { drop: 0.3, fall: 90, back: 70 },
  // a chain (world.js chained; player.js stomp, land): whoever is come down on or boosted through, one after
  // another with no landing in between. Coming down on a creature gives back `boost` of a charge, as a landing
  // does (it gave none: a head was worth less than a branch). From the chain's second link on: `more` of a charge
  // besides (a pogo's and a boost's alike), a sun for every link after the first, `suns` at the most, a rising
  // note, and the pogo throws him higher: `vy` px/s off the first, the second, the third and every further one
  // (1500 as it was off any; a landing's jump is 1650). A creature is a link once (a flock's backs and a broom that
  // gets up again are no well of boost and suns). Only a head pays (`heads`; Simon's choice, 2026-12-15, with the
  // boost made scarce, `refill`): `more` comes with a link come down on and not with one boosted through, and the
  // `fill`th link come down on fills the boost (0: never; `heads` false: a boost through pays `more` as well, as it
  // was). null: no chains, a pogo as it was
  chain: { boost: 0.5, more: 1, fill: 3, heads: true, suns: 3, vy: [1500, 1650, 1800] },
  // the boost a landing gives back in the endless tower (Simon's choice, 2026-12-15): measured (the bots, three lives),
  // all three charges were there 70 % of the time, the good one's and the beginner's alike, so the boost through
  // was the answer to everybody: the bold good climb went twice as far as the cautious one, with half the hits, and
  // ended only at the simulator's 15 minutes in a quarter of the runs. Less of it at a landing ends a good climb at
  // some point and leaves a beginner's as it was; heads pay it back (`chain`). null: config.js
  // BOOST_REFILL_PER_LANDING (half a charge), as it was; the towers' stages keep that. A number, or [px, charge]
  // points with straight lines between them: half a charge up to 500 m (a beginner's climb, which hardly gets past
  // it, as it was), less and less from there; past the last point its charge
  // (Then Simon, 2026-12-15, before playing it: a quarter of a charge from the start, `refill` 0.25 up to 3000 m and
  // as it was beyond, down to 0.15 at 4000 m; and a round begins with the boost empty, `startBoost`.)
  refill: [[300000, 0.25], [400000, 0.15]],
  // the boost's charges a round of the endless tower begins with (Simon, 2026-12-15: none; the boost is earned on
  // the way, a landing at a time, a head, a lantern). null: config.js BOOST_CHARGES, full, as it was; the towers'
  // stages keep that, and the good fairy, Rapunzel and the witch's games fill it as before
  startBoost: 0,
  // an edge that forgives (world.js collide): coming down past the end of something to land on by no more than
  // `reach` px, he lands on its end all the same (set onto it, with a puff of dust). 0: he lands only where his
  // body is over it, as it was
  edge: { reach: 16 },
  // a hit's throw (player.js hit): the hop it gives at the least (px/s), how much of the way up he had he keeps
  // (0: none, the hit stops him in the air, as it did; 1: all of it), and how fast it throws him aside (px/s; 380
  // as it was)
  hurt: { hop: 900, keep: 1, side: 220 },
  // whoever bites can be come down on (world.js `pogo`): the witch, her scissors, a window guard's pike, a
  // flowerpot, a flask. Not the hedgehog (the boost turns him over) nor the snapping plant's open mouth (it shuts
  // on its beat).
  pogo: true,
  // Rapunzel in the endless tower (Simon: can reaching her be built into the endless mode?): the tower without
  // end has a top after all, again and again, and each time the witch makes it higher. Her balcony stands over a
  // rest's floor outside (level.js `top`, makeRow): the first rest from `first` px on, the next one `gap` px
  // further and each time `more` px further still (due at 250, 600, 1040, 1570, 2190, 2900 m: the floors at about
  // 258, 617, 1065, 1605, 2238 and 2957 m). The wall ends
  // above it under the roof, so it is the only way on, and the picture stops with that floor as at a stage's end
  // (`shown`, `doorGap`); `late`: this far under it nothing long is begun and no door stands. He lands on it: all
  // his hearts and the boost full, `life` lives more (up to `lives`; who has those, or climbs with one life and
  // so without the good fairy, gets `suns` suns; `full`: the life and the suns only for one who landed with all
  // his hearts, a heart missing and she fills his hearts and gives nothing more; false: a life each time, as it
  // was: a climb gathered six lives and went on and on), and the
  // witch, angrier each time, gets him off it and makes the tower grow, up out of the picture (finale.js, `again`);
  // he is set down on the floor under it and climbs on from the height he had (world.js reachTop, passTop).
  // `shield`: seconds nothing touches him then. null: the tower has no top, as it was
  top: { first: 25000, gap: 35000, more: 9000, shown: 110, doorGap: 270, late: 1500, life: 1, lives: 3, full: true, suns: 10, shield: 2 },
  // Legs (Simon, 2026-12-17: a door could be jumped past and was, most of them; the inside is the change that keeps
  // a climb going, so it is no longer left to chance). A leg is what lies between two of Rapunzel's balconies, and
  // a row of `rows` says what it is made of, from the lawn: `out` stretches outside (90 m each, a wood of the
  // journey, each ending with its rest's floor); `doors`: after which of them a door stands (1: the leg's first),
  // over that floor as a room's door out stands over its last, the picture kept with the floor until he has gone
  // through (`shown`, `doorGap` of `visit`): no way past it; `room`: how long the room behind each is (px from the
  // door to its last floor, rolled within `roll` of it); `game`: the witch plays one of her games at the balcony
  // the leg begins at (spells.js: `order` in turn, whichever can be played there, never the one before again).
  // Her balcony stands over the last stretch's floor. So the heights are no longer said by `top` (`first`, `gap`,
  // `more`): they follow from the legs, about 256, 526, 1119, 1696, 2312, 3132, 4011 m (level.js legsAbout).
  // What is inside comes on top: while he is in a room or in one of the witch's games the journey outside waits
  // (journey.js outAt, the level's `detours`), and when he comes out the next stretch begins, its wood, its
  // weather, its lead. Beyond the table a leg has one door more with every second leg (`most` at the most) and
  // one stretch more than doors, and its rooms are longer by `longer` a leg up to `longest`.
  // `gentleTo`: up to this leg a room is one of `visit.gentle`; `darkFrom`: the dark rooms from this leg on.
  // `far`: nothing long is begun this far under a door's floor (as `top.late`).
  // null (`?legs=0`): the tower as it was, doors by chance beside the way (level.js GATE_EVERY), rooms of
  // `visit.arc.len`, her balconies by `top`, the witch's games by spells.js `at`.
  legs: {
    rows: [
      { out: 3 },                                              // the quiet start, to her first balcony
      { out: 3 },                                              // the edge of the forest: nobody's game, no door
      { out: 4, doors: [1], room: 6000, game: true },         // the first door early in the leg, the first of her games
      { out: 3, doors: [1, 2], room: 7000, game: true },
      { out: 3, doors: [1, 2], room: 9000, game: true },
      { out: 4, doors: [1, 2, 3], room: 10000, game: true },
      { out: 4, doors: [1, 2, 3], room: 12000, game: true },
    ],
    most: 5, longer: 1000, longest: 15000, roll: 0.1,
    game: 18000, order: ['squirrel', 'son', 'frog', 'fairy'],
    gentleTo: 3, darkFrom: 4, far: 1500,
  },
};

// The leg number n (0 from the lawn): its row of the table, and beyond the table by its rule.
// (The rows beyond the table are kept: the HUD's line asks in every frame, level.js legGuess.)
let beyond = [], bLast = null, bMost = 0, bLonger = 0, bLongest = 0;
export function legRow(n) {
  const L = FLOW.legs, T = L.rows;
  if (n < T.length) return T[n];
  const last = T[T.length - 1], more = n - (T.length - 1);
  if (bLast !== last || bMost !== L.most || bLonger !== L.longer || bLongest !== L.longest) { beyond = []; bLast = last; bMost = L.most; bLonger = L.longer; bLongest = L.longest; }
  if (beyond[more]) return beyond[more];
  const doors = Math.min(L.most, (last.doors || []).length + Math.floor((more + ((T.length - 1) % 2 ? 0 : 1)) / 2));
  return (beyond[more] = { out: doors + 1, doors: Array.from({ length: doors }, (_, k) => k + 1), room: Math.min(L.longest, (last.room || 0) + more * L.longer), game: !!last.game });
}
// The leg an outside stretch belongs to (`s`: the stretch's number from the lawn, 0 the first): { n, row, j: which
// of the leg's stretches it is, from 1, first: the number of the leg's first stretch }.
export function legOf(s) {
  let n = 0, first = 0, row = legRow(0);
  while (s >= first + row.out) { first += row.out; row = legRow(++n); }
  return { n, row, j: s - first + 1, first };
}

// What a landing gives back of the boost at height y in the endless tower (`refill`), or null where config.js says.
export function refillAt(y) {
  const r = FLOW.refill;
  if (r == null || typeof r === 'number') return r;
  if (y <= r[0][0]) return r[0][1];
  for (let i = 1; i < r.length; i++) if (y < r[i][0]) { const [y0, a] = r[i - 1], [y1, b] = r[i]; return a + (b - a) * (y - y0) / (y1 - y0); }
  return r[r.length - 1][1];
}

// ?flow=0 (read here and not with the other helpers in dev.js: the world's first rows are built before those are read)
if (typeof location !== 'undefined' && /[?&]flow=0(&|$)/.test(location.search)) FLOW.on = false;
// ?rapunzel=0: the endless tower without her balconies on the way (`top`), to compare and for the checks that build
// the tower ahead (read here for the same reason)
if (typeof location !== 'undefined' && /[?&]rapunzel=0(&|$)/.test(location.search)) FLOW.top = null;
// ?legs=0: the endless tower without its legs (`legs`): doors by chance beside the way, her balconies by `top`, the
// witch's games where spells.js `at` says, as it was (read here for the same reason)
if (typeof location !== 'undefined' && /[?&]legs=0(&|$)/.test(location.search)) FLOW.legs = null;

// Where a crow turns (px from the middle).
export const crowTurn = () => W / 2 - FLOW.crow.edge;
