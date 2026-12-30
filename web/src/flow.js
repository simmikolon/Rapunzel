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
  base: { outside: 3, inside: 1.5 }, per100: 1.15, most: 19,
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
  // (On the tower's journey, journey.js, the line is its table's, a number to a stretch, and what can be saved up
  // goes by the line: the least where it is at `holdLine`'s first or under it, the most at its second.)
  hold: [1.25, 2.2], holdTop: 60000, holdLine: [3, 10], heap: 5,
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
    crowd: [[6, 0.9], [8, 1.25], [11, 1.4]],
    themes: ['hall', 'guards', 'library', 'belfry', 'dark', 'greenhouse', 'kitchen', 'parlour', 'potions', 'observatory'],
    gentle: ['hall', 'library', 'kitchen', 'greenhouse'], gentleTo: 40000,
    darkFrom: 50000, darkMost: 9000, lit: 1200,
  },
  // a stretch's cast: so many beside the lead (in the first stretches, and from stretch `supportFrom` on); how much
  // likelier the lead's rolls are, and the others', and what their chance in a row is at the least
  support: [1, 2], supportFrom: 3, lead: 2.6, with: 1.6, leadAtLeast: 0.5, withAtLeast: 0.15,
  // `rolls`: on the journey outside a stretch's cast is rolled oftener the more its line asks for, from 1 at
  // `line`'s first number to `more` times at its second (creatures to 100 m). Without it 12 to 15 stood from
  // level 5 on whatever the table said: the budget only takes from what a row has rolled. null: as it was.
  rolls: { line: [14, 18], more: 2 },
  // who comes into the tower in which stretch (the first named is that stretch's lead)
  debut: {
    outside: [['crow', 'spider'], ['squirrel', 'bat'], ['hedgehog', 'wisp'], ['grabber', 'imp'], ['gargoyle'], ['guard', 'pot']],
    inside: [['bat', 'web'], ['guard', 'grabber'], ['ghost', 'cat']],
  },
  witchFrom: 18000,           // the witch's first dive is due from here (px): the second stretch has the squirrel and the bat to itself
  witchCalm: 3,               // she sets out only while no more creatures than this are in the picture (1 until the rows were as full as they are since 2026-12-21: she would hardly have set out)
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
  // (And with the climb as a table of levels, journey.js, 2026-12-15: scarce a thousand metres sooner, 0.25 up
  // to 2000 m, where the forest's levels end, and 0.15 from 3000 m. The levels below cost a good climb next to
  // nothing, so it came 700 m further, 3100 to 3850 m; with this the bold good bot's median is back near 3500 m.
  // On the tower's journey the boost is not his in the first level at all: world.js hasBoost.)
  // (And Simon, 2026-12-15, having played that: a landing gives back nothing at all. With a quarter at every
  // landing the boost was there all the time, and that made the climb easy. The boost is what is collected: a
  // lantern fills it, Rapunzel does at her balcony, the good fairy when she brings him back, and a head pays
  // as before, `chain`. [[200000, 0.25], [300000, 0.15]] was the number before.)
  refill: 0,
  // the lanterns (Simon, 2026-12-21, played: too many lay about, about four to a stretch and each a full boost, and
  // the boost makes the game unfair in the player's favour; one to a section at the most, a section being what
  // lies between two doors or balconies). `rows`: how likely a lantern in a row is against its tier's chance (0:
  // none on the way; 1: as it was, level.js TIERS). `rest`: the one there is stands on the rest's floor, whatever
  // his hearts, and a heart beside it if he is missing one (false: a heart or else a lantern, as it was); in a
  // room only on its last floor, under the door out (a long room's floor half way has a heart or nothing). So he
  // comes through a door with a boost and has to make it last, or earn more on heads (`chain`). `flock`: how many
  // stand on the floor under a flock of starlings, which only the boost gets through (2 as it was).
  // null: lanterns by the rows' chance, as they were (the towers' stages keep that).
  lantern: { rows: 0, rest: true, flock: 1 },
  // the boost's charges a round of the endless tower begins with (Simon, 2026-12-15: none; the boost is earned on
  // the way, a lantern, a head; no longer a landing at a time, `refill`). null: config.js BOOST_CHARGES, full, as it was; the towers'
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
  // Momentum (player.js swing, jumpVy; world.js `momentum`, onMomentum, drawMiddles; Simon, 2026-12-25: more flow, and
  // not by more of what there is). Measured before: 86 % of the landings outside are branches and every bounce off
  // one is the same 6.5 m, whoever plays; from level 4 on, where the rows stand further apart, a bounce takes one of
  // them where it took two, so that the climb gets slower the higher he is (4.6 m/s in level 3, 3.6 in level 6). Now
  // a landing can be a good one: in the middle of what he lands on (`mid`: that share of its half width to either
  // side, `least` px at the least and `most` at the most; a golden line on it shows where, on whatever the bounce he
  // is in gets him over by `sure` px) he has a step more, `steps` at the most, and every step makes what pushes him up
  // off a landing or a head stronger by `gain` (none to four: 6.5, 7.3, 8.1, 9.0, 10 m; the golden spring's bounce is
  // 10 m too, and the two do not add up). Beside the middle he has `miss` steps fewer: none since 2026-12-30 (1 until
  // then), so what he has he keeps until something takes it. A hit takes all of it, and so does a bounce in place, and
  // a new life begins without. Only what is higher than the thing before
  // (by `rise` px) counts: a floor in two halves gives nothing for going to and fro on it. A bow, a bell and the
  // boost throw him as ever (`upTo`: what is stronger than this is no bounce, px/s). It waits while he is in a
  // treasury; in the witch's games there is none. null (`?momentum=0`): every bounce the same, as it was
  momentum: { steps: 4, gain: 0.06, mid: 0.45, least: 28, most: 52, miss: 0, rise: 60, sure: 16, upTo: 2000 },
  // Fewer branches (level.js thinAt, makeRow; Simon, 2026-12-30: many more of them than he needs). Measured before: a
  // good bot touched one in four of them, and had four or five in the picture at once. From journey.js `from.thin` on
  // (level 3) the rows between two of the net's marks stand further apart, `gap` times as far, no nearer than `lo` and
  // no further than `hi` px by that; from `from.alone` on (level 4) the row on the mark is the braid's ribbon alone,
  // without the branch beside it, where a bounce off the row below gets him over it (config.js LAYER_GAP_CAP). Not in a
  // stretch's rest, in a planned cut, in a figure, inside, above the trees or in the towers; levels 1 and 2 keep all of
  // theirs. Level 3 is thinned with care: both at once and further apart cost a beginner's bot half as many lives again
  // there (0.8 to 100 m, 0.57 before; as it is 0.59). `rolls`: a row rolls its cast so much oftener where it is so, for
  // there are fewer rows to stand on (1.5 has as many creatures as before, but on fewer branches they cost a good bot half
  // as many lives again in level 4, 0.28 to 100 m, 0.18 before; with 1.2 it is 0.22, and they are 7 in 100 fewer); and a willow rod and a liana are due again after so
  // much of their way (`willow`, `liana`), for there are fewer branches that can be one or hold one. null (`?thin=0`): as many branches as ever
  thin: { gap: 1.2, lo: 310, hi: 400, rolls: 1.2, willow: 0.4, liana: 0.5 },
  // Figures: passages laid by hand (figures.js says what each is; level.js figureDue, layFigure; world.js
  // figureTouch). One to a stretch of the climb outside, begun `from` px into it (rolled; not before the stretch's
  // lead has been met, or `wave.meetBy`) and over by `to`; `prize`: the suns for whoever takes it in one go;
  // `above`: how far over its last floor the rows go on; `crowd`: how many times as many creatures the budget pays for
  // in the rest of its stretch, so that there it is as full as the table says (measured: a figure takes the middle of
  // the stretch's wave, where most would stand). null (`?figures=0`): none, the tower as it was
  figures: { from: [2200, 3600], to: 7000, prize: 5, above: [300, 380], crowd: 1.7 },
  // Lianas (liana.js says what one is and how it swings; level.js hangLiana): from journey.js `from.liana` on, while
  // trees stand, one hangs now and then from a branch two rows over what he bounces on, beside the rows and in
  // nobody's way. `every`: so far apart (px, rolled; the first as soon as a branch will do); `low`: its end hangs so
  // far over the row it is reached from (his feet are then `low` less liana.js `hand` over it, so he has hold of it in
  // mid-flight), `len`: how long one may be for that; `free`: nothing that one stands on in the row between so near
  // to it to either side. null (`?liana=0`): none
  liana: { every: [3500, 7000], low: [500, 640], len: [230, 440], free: 34 },
  // Willow rods (willow.js says what one is and how it throws him; level.js bendWillow): from journey.js `from.willow`
  // on, while trees stand, a branch of a row is one now and then: a normal one that holds, with nobody on it or near
  // it (`near`, px). `every`: so far apart (px, rolled; then the first branch that will do). null (`?willow=0`): none
  willow: { every: [2600, 5600], near: 150 },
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
  // a climb going, so it is no longer left to chance). A leg is what lies between two of Rapunzel's balconies: a
  // level of the climb's table (journey.js, which says how many stretches each has and after which of them a door
  // stands, `door`: none in the first two levels, one in the third, two from the fourth). A door stands over a
  // stretch's rest's floor as a room's door out stands over its last, the picture kept with the floor until he has
  // gone through (`shown`, `doorGap` of `visit`): no way past it. The room behind it is as long as its row says,
  // rolled within `roll` of it. Her balcony stands over the level's last floor.
  // `games`: from the balcony with this number on (0 her first) the witch plays one of her games at every one
  // (spells.js: `order` in turn, whichever can be played there, never the one before again), `game`: how long
  // its sub-stage is (px).
  // What is inside comes on top: while he is in a room or in one of the witch's games the climb outside waits
  // (journey.js outAt, the level's `detours`), and when he comes out of a room the next stretch begins, its wood,
  // its weather, its lead. So her balconies stand at about 76, 256, 489, 1066, 1682, 2318, 2995 m (level.js
  // legsAbout), not where the table's rows alone would have them. Above the table a leg has one door more with
  // every second leg (`most` at the most) and one stretch more than doors, and its rooms are longer by `longer`
  // a leg up to `longest` (journey.js legRow).
  // `far`: nothing long is begun this far under a door's floor (as `top.late`).
  // `ease`: a climb's first rooms are gentler (journey.js, a row's `ease`: 1 the third level's room, 0.5 the
  // fourth's): at 1 `enemy` of those who would live in it, its rows as close and its ledges as long as a rest's
  // (`gap`, `long`), nothing crumbling or short; in between by the share (level.js wavePacing).
  // null (`?legs=0`): the tower of the table alone, its doors by chance beside the way (level.js GATE_EVERY, from
  // journey.js `from.gate`), rooms of `visit.arc.len`, the witch's games by spells.js `at`, each on two rows of
  // the table.
  legs: { games: 2, most: 5, longer: 1000, longest: 15000, roll: 0.1, game: 18000, order: ['squirrel', 'son', 'frog', 'fairy'], far: 1500, ease: { enemy: 1, gap: 0.85, long: 1.6 } },
};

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
// ?momentum=0: the endless tower without his momentum (`momentum`), every bounce the same
if (typeof location !== 'undefined' && /[?&]momentum=0(&|$)/.test(location.search)) FLOW.momentum = null;
// ?thin=0: the endless tower with as many branches as it had (`thin`)
if (typeof location !== 'undefined' && /[?&]thin=0(&|$)/.test(location.search)) FLOW.thin = null;
// ?willow=0: the endless tower without its willow rods (`willow`), their passage laid by hand (figures.js) included
if (typeof location !== 'undefined' && /[?&]willow=0(&|$)/.test(location.search)) FLOW.willow = null;
// ?liana=0: the endless tower without its lianas (`liana`), their passage laid by hand (figures.js) included
if (typeof location !== 'undefined' && /[?&]liana=0(&|$)/.test(location.search)) FLOW.liana = null;
// ?figures=0: the endless tower without the passages laid by hand (`figures`)
if (typeof location !== 'undefined' && /[?&]figures=0(&|$)/.test(location.search)) FLOW.figures = null;
// ?legs=0: the endless tower without its legs (`legs`), the table alone: doors by chance beside the way, her
// balconies over the rows the table marks `top`, the witch's games where spells.js `at` says (read here for the
// same reason)
if (typeof location !== 'undefined' && /[?&]legs=0(&|$)/.test(location.search)) FLOW.legs = null;

// Where a crow turns (px from the middle).
export const crowTurn = () => W / 2 - FLOW.crow.edge;
