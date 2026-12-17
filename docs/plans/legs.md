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

Measured before (40 good bold bots, three lives, to 3000 m): 3.0 rooms
a run, 13 % of the climb inside. A cautious beginner: 0.3 rooms a run.

Measured after: 6.8 rooms a run, 20 % of the climb inside, as many
climbs at 3000 m as before (27 of 40, it was 28). To 6000 m a good bold
bot's median is 3601 m (3123 m before) with 8.1 rooms, 23 % inside. A
cautious beginner: 0.1 rooms a run, for the first door is at about
796 m and the median climb 434 m; a quarter of them reach the
squirrel's game now (3 % reached a game before).

## What is decided

- A leg's doors stand **over a rest's floor**, as a room's door out
  does: a floor across the width, the door 270 px over it, the picture
  kept with the floor. No way past it, and nothing new to learn: every
  room already ends this way.
- **What is inside comes on top.** While he is in a room or in one of
  the witch's games the journey outside waits; out of a room the next
  stretch begins (another wood, its weather, its lead), out of a game
  the climb goes on from the floor it began on. So a door changes the
  scenery each time, and no wood is lost to a game any more.
- The table (Simon: "deine Tabelle ist gut"; the witch's game from
  leg 2 on and taking turns is his):

  | Leg (from 0, as Simon counts) | Stretches outside | Doors after | Room | Witch's game | Her balcony at its end, about |
  |---|---|---|---|---|---|
  | 0 (the quiet start) | 3 | none | | | 256 m |
  | 1 (the edge of the forest) | 3 | none | | | 526 m |
  | 2 | 4 | the 1st | 60 m | the squirrel | 1119 m |
  | 3 | 3 | the 1st, 2nd | 70 m | the son | 1696 m |
  | 4 | 3 | the 1st, 2nd | 90 m | the frog | 2312 m |
  | 5 | 4 | the 1st to 3rd | 100 m | the fairy | 3132 m |
  | 6 | 4 | the 1st to 3rd | 120 m | the frog | 4011 m |
  | beyond | doors + 1 | one more every second leg, five at the most | 10 m more a leg, 150 m at the most | the fairy and the frog in turn | |

- The legs are longer than they were (her third balcony at 1119 m, it
  was 890 m): Simon takes that ("ich nehme es hin").
- The first door comes early in its leg (after the first stretch).
- The golden door to the treasury stays a choice.
- The first rooms are gentle ones (up to leg 3) and short; the dark
  rooms come from leg 4 on.
- Decided here, Simon's to overrule: with the legs **two woods are left
  out** ("the watch" and "the dark wood": the squirrel's game has stood
  on those two in every climb since the game builds up slowly, so
  nobody has seen them). With ten woods the forest ends at her fourth
  balcony and the trees at her fifth, evening in leg 5, night from her
  sixth balcony on: what a height looks like at each balcony is as it
  was. The other way: leg 3 with five stretches (her fourth balcony
  180 m higher) and all twelve woods.
- The witch's games **take turns**: the squirrel, the son, the frog,
  the fairy, then again from the first that can be played where he is.
  The squirrel and the son need trees, so above the trees the frog and
  the fairy take turns. Counted from the lawn the games come earlier
  than they did: the squirrel's at her second balcony (it was her
  third), the son's at her third, the frog's at her fourth, among the
  last woods (it was her fifth, the first above the trees), the
  fairy's at her fifth, where the trees end, by day (it was her
  seventh, at night).

## Built (`gameplay/legs-and-doors`)

`FLOW.legs` in `web/src/flow.js` (the table, `legRow`, `legOf`),
`journey.js` (`outAt`, `heightAt`, `useDetours`, `JOURNEY.legs`),
`level.js` (`legAt`, the door's row `inRow`, `enterDetour`,
`leaveDetour`, `roomLen`, `legsAbout`, `topAbout`, `legGuess`,
`startLegs`, `spellDue`, and `legOwed`: a door or a balcony stands
even where a flock was being built over its rest), `world.js` (`onDoorEnd`, `atDoorEnd`, "To the
door!"), the title's picture, `?legs=0` (the tower as it was),
`tools/checks/legs.mjs`. The numbers are in the decision log of
`docs/DESIGN.md` (2026-12-17).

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
   night would need its own light on every wood.

## Not tried

Nothing of this was played. Seen in still pictures of a headless
browser: the door over its floor, a room and its end, the way out into
the next wood, the four games at their new places, the title's picture.
What Simon should look at on the phone: whether the door over the floor
reads at once as the way on (the first time at about 796 m); whether
60 m is long enough for a first room; whether coming out into another
wood is felt; the fairy's game by day among the last trees; whether the
legs feel long from leg 4 on (three and four stretches with two and
three rooms: 600 to 900 m between her balconies).
