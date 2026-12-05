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
// `?flow=0` is a visit to the tower as it was; the simulator takes `TUNE='{"flow":{"on":false}}'`.
export const FLOW = {
  on: true,
  // the budget: creatures to 100 m of climb. At the foot (the lawn outside, the hall inside: each as gentle as it
  // was), more with every 100 m, and the most there are.
  base: { outside: 3, inside: 1.5 }, per100: 1.15, most: 16,
  // what can be saved up (a creature costs 1): at the lawn, at `holdTop` px and above. Under 2 no row has two.
  hold: [1.25, 2.2], holdTop: 60000,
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
  // a hit's throw (player.js hit): the hop it gives at the least (px/s), how much of the way up he had he keeps
  // (0: none, the hit stops him in the air, as it did; 1: all of it), and how fast it throws him aside (px/s; 380
  // as it was)
  hurt: { hop: 900, keep: 1, side: 220 },
  // whoever bites can be come down on (world.js `pogo`): the witch, her scissors, a window guard's pike, a
  // flowerpot, a flask. Not the hedgehog (the boost turns him over) nor the snapping plant's open mouth (it shuts
  // on its beat).
  pogo: true,
};

// ?flow=0 (read here and not with the other helpers in dev.js: the world's first rows are built before those are read)
if (typeof location !== 'undefined' && /[?&]flow=0(&|$)/.test(location.search)) FLOW.on = false;

// Where a crow turns (px from the middle).
export const crowTurn = () => W / 2 - FLOW.crow.edge;
