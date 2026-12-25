# The endless climb in legs: doors that cannot be missed, and what changes from leg to leg

Simon, 2026-12-17: the endless mode is right in its outline (her
balcony again and again, more creatures and things as he gets higher),
but the doors into the tower can be jumped past, and are: the inside is
the best change the climb has, and most players never see it. His idea:
count by **legs** (what lies between two of Rapunzel's balconies) and
give each a fixed number of doors that cannot be passed; let the rooms
get longer and the doors more with the legs; show another room each
time, and play with light inside and with weather and the time of day
outside when he comes out. The aim: change, although the same things
come again.

The legs were first built on `master`. The same day Simon missed what
the table of levels had brought (`claude/youthful-faraday-7vrbc1`,
never merged: no boost at the start, a first level nobody loses, the
wall and the trunks bare at first, one new thing a stretch). His word:
the beginning and the systematic build-up are what matters, fetch the
levels. So the table of levels is the base, and the legs are laid on
it. This page says how they lie now.

## What is decided

- **A level is a leg.** The table of levels (`web/src/journey.js`
  `JOURNEY.woods`) is the climb outside, a row a stretch of 90 m, a
  level one to three rows up to her balcony. Simon counts legs from 0:
  his leg n is level n + 1.
- A leg's doors stand **over a rest's floor**, as a room's door out
  does: a floor across the width, the door 270 px over it, the picture
  kept with the floor. No way past it, and nothing new to learn: every
  room already ends this way. A row of the table says whether it has
  one and how long the room is (`door`).
- **What is inside comes on top.** While he is in a room or in one of
  the witch's games the climb outside waits, and with it everything
  the table counts by it: who comes in when, from which stretch on a
  thing is there, how many creatures, how hard the rows. Out of a room
  the table's next row begins (its look, its weather, its lead), out
  of a game the climb goes on from the floor it began on. So a door
  changes the scenery each time, and no row of the table is lost to a
  game: the four rows the table alone gives to the witch's games are
  left out.
- The table:

  | Level (Simon's leg) | Rows outside | Doors after | Room | Witch's game at its foot | Her balcony at its end, about |
  |---|---|---|---|---|---|
  | 1 (0): the lawn, the steering's | 1 | none | | | 76 m |
  | 2 (1): the boost, crow and spider | 2 | none | | | 256 m |
  | 3 (2) | 2 | the 1st, at 347 m | 60 m | | 489 m |
  | 4 (3) | 3 | the 1st, 2nd | 70 m | the squirrel | 1066 m |
  | 5 (4) | 3 | the 1st, 2nd | 90 m | the son | 1682 m |
  | 6 (5) | 3 | the 1st, 2nd | 100 m | the frog | 2318 m |
  | 7 (6) | 3 | the 1st, 2nd | 120 m | the fairy | 2995 m |
  | 8 (7): the birches | 4 | the 1st to 3rd | 130 m | the squirrel | 3904 m |
  | 9 | 4 | the 1st to 3rd | 140 m | the frog | 4844 m |
  | 10 | 5 | the 1st to 4th | 150 m | the fairy | 6047 m |
  | beyond | doors + 1 | one more every second leg, five at the most | 150 m | the frog and the fairy in turn | |

- Two doors a level in the forest, not three: a level of three rows
  has two rests before her balcony, and the rows (one new creature
  each) were not stretched to make room for a third door. Three come
  with the birches.
- The first door comes early in its level (after its first stretch).
- The golden door to the treasury stays a choice.
- The first rooms are gentle ones (hall, library, kitchen, greenhouse:
  levels 3 and 4) and short; any room from level 5, the dark ones from
  level 6.
- The witch's games **take turns**, and she plays one at every
  balcony from her third on: the squirrel, the son, the frog, the
  fairy, then again from the first that can be played where he is.
  The squirrel and the son need trees, so from the trees' end on the
  frog and the fairy take turns. (The table alone has a game at her
  third, sixth, ninth and eleventh balcony: `?legs=0`.) Her third
  balcony is the foot of Simon's leg 3; he had asked for leg 2. It
  is where the game stood on both branches (526 m with the quiet
  prologue, 435 m in the table of levels), and one balcony earlier
  (256 m) he has had the boost for 180 m and met two creatures.
  `FLOW.legs.games: 1` is that, if he wants it.
- The trees end with her eighth balcony (about 3900 m), one level of
  birches above the table; the evening sky from about 4380 m, night
  from about 5090 m.

## Measured

40 climbs, three lives, the doors open. As it is since 2026-12-21
(below: Simon played the first version); in brackets the first
version of 2026-12-17. The good bots' numbers are of before the
witch's games got harder: with that rule they are in the section
below.

- A cautious beginner (`tools/census.mjs 40 kid cautious 2000 3`):
  median 483 m (744 m), the first life lost at 174 m (226 m), no life
  lost in level 1, her first three balconies reached by 100 %, 95 %
  and 40 % (100 %, 88 %, 58 %).
- A good bold bot (`40 good bold 8000 3`): median 2999 m in 12
  minutes (4634 m in 19), the first life lost at 902 m (2124 m); her
  seventh balcony, the forest's last, reached by 48 % (85 %), her
  eighth by 18 %. A good cautious one: 2708 m in 12 minutes (3592 m
  in 16).
- The rooms against their level's climb outside, creatures to 100 m:
  5.6 (outside 5.7), 7.7 (7.4), 9.5 (9.4), 11.1 (11.0), 12.3 (11.9),
  13.4 (13.4) from level 3 to 8; in the first version 2.7 (3.2), 4.2
  (4.7), 5.4 (7.2), 7.3 (9.9), 8.4 (10.9), 10.7 (13.1).

## Played by Simon, 2026-12-21, and what was changed

He played the first version on his phone. Three things, all built
(the decision log, 2026-12-21):

- Too many lanterns: one to a section at the most. There is one, on
  the section's rest's floor (`FLOW.lantern`); none on the way.
- Nearly nobody about from her second balcony on: the table's
  creatures to 100 m about doubled in levels 2 to 4 and a quarter up
  at the forest's end (`journey.js` `n`).
- The rooms another matter than the climb outside: a room has as
  many creatures to 100 m as its level outside (`FLOW.visit.crowd`,
  the line of the stretch he comes out into), and the first rooms
  are gentler in how they are built only.

With these a good climb is about 3000 m again (his choice of
2026-12-15), without a room or a game taken out: the question below
is answered by the numbers, and his to confirm by playing.

Asked the same day what to take over from `gameplay/
endless-progression`, he chose the games that get harder (his rule
of 2026-12-11). Built: a game is a quarter harder than the one
before it in the climb (`spells.js` `SPELLS.harder`): the squirrel
at her third balcony as first met, the son's flight 0.25, the frog
0.5, the fairy 0.75, the squirrel's second tree 1, above the trees
the frog 1.25 and the fairy 1.5, where it stays. What a game has at
1: the frog more and faster crows, the son narrower gaps, more
brambles and webs, the fairy more of his drift, fewer clouds and
more crows, the squirrel faster with less room between the things
in its way. By the bots (40 climbs, two sets of seeds): the good
bold one 2687 and 3007 m (2999 and 3277 m without the rule), her
seventh balcony reached by 30 % and 48 % (48 % and 50 %); the
frog's and the fairy's games cost about half as many hits again, a
life in one game in ten at the most, 96 % and more come through
each; the beginner, who gets to the first game only, is not
touched. The bots take no hit in the squirrel's tree at any
hardness: only play says whether its second run is too fast.
`?at=470&hard=1` is that tree at once.

Played again that evening, to 1000 m: the witch not seen once, too
few creatures, dull. Changed (the decision log, 2026-12-21, the last
entry): the witch dives from about 370 m (level 3's second stretch),
and the table has half as many creatures again from level 3 on (12
to 100 m by 700 m, where there were 7 to 8). By the bots a good
climb is about 2200 m in 9 minutes now, a beginner's 465 m.
Asked, he chose denser still: 9 to 10 to 100 m in level 3 and 14 in
level 4 now (the decision log's last entry); from level 5 on 12 to
15 stand whatever the table asks, which is the rows' rolls' doing.

## Open, Simon's to say

- **How long a good climb is.** About 3000 m and 12 minutes by the
  bots now. If that is too short or too long after playing: the
  table's `n`, or a game at every second balcony only.
- The first game at her third balcony or her second (above).
- The games harder each time: is the step felt, and is the
  squirrel's second tree (2995 m, 440 to 520 px/s) still fair?
  `SPELLS.harder.step` 0.25 is the one number, `most` 1.5 the end.
- One lantern to a section: enough where a level is three stretches
  of creatures and two rooms? The boost is earned on heads in
  between (`FLOW.chain`).

## Built (`gameplay/legs-and-doors`)

`web/src/journey.js` (the rows' `door`, `legRow`, `legOf`, `outAt`,
`heightAt`, `useDetours`, `since`, `JOURNEY.legs`), `FLOW.legs` in
`web/src/flow.js`, `level.js` (`legAt`, the door's row `inRow`,
`enterDetour`, `leaveDetour`, `roomLen`, `legsAbout`, `topAbout`,
`levelAbout`, `legGuess`, `startLegs`, `spellDue`, `planFrom`, and
`legOwed`: a door or a balcony stands even where a flock was being
built over its rest), `world.js` (`onDoorEnd`, `atDoorEnd`, "To the
door!"), the title's picture, `?legs=0` (the table alone),
`tools/checks/legs.mjs`, `tools/census.mjs` (stretches by the climb
outside). The numbers are in the decision log of `docs/DESIGN.md`
(2026-12-17, two entries).

## Next, each a branch of its own

1. **Light inside as its own axis** (`element/room-light`): any room can
   be bright or dark (today "the dark room" is one room of ten). The
   bag of ten is gone through once in one light and the second time in
   the other, longer. To decide with Simon: which rooms read in the
   dark (the kitchen's fire, the observatory's stars), and whether the
   prince carries his lantern there.
2. **The mood outside, changed at the door** (`element/door-weather`):
   weather belongs to a stretch and is rolled as he comes out, so that
   coming out is into rain, snow, a storm or the golden hour, and not
   into the weather he left. A storm then has a beginning and an end
   (today it comes by a clock). The simulator does not know the wind:
   to switch on first.
3. **Night among the trees**: put off (Simon, 2026-12-17). The forest's
   night would need its own light on every row.

## Not tried

Nothing of this was played. Seen in still pictures of a headless
browser: the door over its floor, a room and its end, the way out into
the table's next row, the games at their balconies, the title's
picture. What Simon should look at on the phone: whether the door over
the floor reads at once as the way on (the first time at about 347 m);
whether 60 m is long enough for a first room, and whether a first room
is too hard for a beginner (the cautious bot is hit more often in it
than outside); whether coming out into another row of the table is
felt; a game at every balcony from her third on, too many or right;
how long a level feels from level 4 on (three stretches, two rooms and
a game: about 600 m between her balconies). Since 2026-12-21, seen as
one strip of still pictures only (level 3's first stretch before and
after): whether one lantern on the floor is found and is enough;
whether there are enough about from her first balcony on, and not too
many at once in level 2; whether a room now feels like its level.
