# Plan: the endless climb's progression (a tower at a time)

Simon's list of 2026-12-11 on the endless mode ("Endless Mode Polish"),
what was measured on `master` that day, what was put to him, what he
decided, and what is built on `gameplay/endless-progression` (not
merged). The numbers of the rules are in `web/src/journey.js`
(`JOURNEY`), `web/src/spells.js` (`SPELLS.roll`) and `web/src/level.js`
(`GREATWEB`); the decision log has the entry of that day.

## Simon's points

A "tower" in his words is the climb up to one of Rapunzel's balconies.

- The game begins with everything at once. No build-up, the player is
  overwhelmed, and nothing new comes later.
- Tower 1: simple. No power-ups, no enemy or only one, a simple lay of
  branches and braids.
- Tower 2: slowly more. One simple power-up (the super jump), one more
  kind of enemy, not dense; the tower is longer.
- From there on, with every tower: more enemies, more power-ups, other
  kinds.
- The games in between (the squirrel, the frog, Lord Springalot, Lady
  Sparkalot): the frog and the squirrel always in the forest, no fixed
  order, they come now and then, by chance.
- The forest is the main part of the game: stay in it longer, let it
  build up slowly, and play its full state for a long time, with changes.
- Weather (rain, storm, thunder, snow): for variety over the first
  towers, not from the start; a storm is much harder, so later.
- Things are added over the course of the game; the difficulty must
  never stand still: easy at first, rising all the way.
- What was made for one place or figure (Lord Springalot's great webs)
  is to be used in the plain tower too.

## What was measured on `master`

As played (three lives, the doors open, 40 runs each): a cautious kid's
bot ended at a median of 575 m and lost its first life at 138 m, with
1.2 hits to 100 m in the first 100 m; a bold kid 495 m (first life at
153 m); a good cautious run 2695 m (586 m); a good bold run at the
simulator's cap. Built ahead on 12 seeds, the climb to her first balcony
(258 m) had six kinds that bite, 4.4 of them to 100 m, three power-ups
of all five kinds, a door from 120 to 170 m and the first storm after 35
to 60 s whatever the height; from one balcony to the next the creatures
to 100 m were 4.4, 7.7, 10.2, 12.7, 13.3, 15.1. The trees ended at
1605 m, her fourth balcony.

## The plan as put to Simon, and his choice

A table of what each tower adds, her balconies where they stand (258,
617, 1065, 1605, 2238, 2957, 3770 m), and one question: how far the
forest reaches. Recommended was her fifth balcony; Simon chose her
sixth (2957 m). So: five towers of forest, the sixth among the birches
with the trees thinning out, the sky from the seventh.

## What is built

### Chapters: a tower at a time (`JOURNEY.chapters`, `woods`, `upper`)

The journey is 25 woods of 90 m in five chapters of 3, 4, 5, 6 and 7
woods, each ending at one of her balconies, and above them the birch
wood up to her sixth. A kind comes into the tower as the lead of one
wood (`debut`) and stays. What each tower adds (the height is where it
is first met, built ahead on 12 seeds):

| Tower | Height | Woods | New who bite | New power-up | Weather | Else |
|---|---|---|---|---|---|---|
| 1 | 0 to 258 m | the edge of the forest, the old oaks, the bright clearing | the crow (92 m) | none | clear | no door, nothing short and nothing that crumbles, more rows with a branch at either side |
| 2 | to 617 m | the acorn wood, the lantern wood, the deep forest, the falling leaves | the squirrel (288 m); the magpie (362 m), who costs no heart | the super jump (271 m), two or three of it | the golden hour now and then | |
| 3 | to 1065 m | the misty wood, the rainy wood, the mossy giants, the sunny glade, the twilight wood | the spider (630 m), the witch's apprentice (737 m), the bat (810 m) | the feather (632 m), the magnet (662 m) | the first rain: the rainy wood, always | the first door (645 to 695 m), behind it only the hall, the kitchen and the greenhouse |
| 4 | to 1605 m | the whispering wood, the bramble thicket, the witch's wood, the cobweb wood, the winter wood, the high wood | the wisp (1082 m), the hedgehog (1170 m), flocks of starlings, the witch (1260 m), great webs (1372 m) | the star (1131 m) | the first snow: the winter wood, always | all rooms but the dark ones; ghosts and guards in them |
| 5 | to 2238 m | the imps' wood, the watchful wall, the stormy wood, the old keep, the dark wood, the autumn wood, the last oaks | the imp (1620 m), the window guard (1714 m), the witch's scissors (1710 m), the gargoyle (1890 m) | the cloak (1656 m) | the first storm: the stormy wood, always (1800 m); storms by the clock from 1890 m | the dark rooms; the dark wood, half as dark |
| 6 | to 2957 m | the birch wood, the trees thinning out from about 2700 m | balconies with guards (2251 m), flowerpots (2371 m) | | as it comes | clouds from about 2790 m, the trees' end at 2955 m |
| 7 and on | from 2957 m | above the trees, the evening sky (3280 m), the night sky (3820 m) | the sky's own (storks, storm clouds, updraughts) | | storms more often | a heart only on every second rest's floor |

### The curve (`JOURNEY.curve`, `beyond`, `crowd`, `heap`)

How hard a height is no longer follows the height of old. One line to a
balcony says: by which tier of old its rows are built (gaps, short and
crumbling branches, how keen a creature is), how many creatures stand
to 100 m (the budget's line), and how much likelier than by its tier a
creature is rolled into a row.

| At | Rows as at (of old) | Creatures to 100 m | Rolls |
|---|---|---|---|
| the lawn | 0 m | 1 | 1 |
| 270 m | 32 m | 2.2 | 1 |
| 630 m | 95 m | 4.5 | 1 |
| 1080 m | 220 m | 8.5 | 1.1 |
| 1620 m | 400 m | 13 | 1.3 |
| 2250 m | 580 m | 17 | 1.6 |
| 2970 m | 700 m | 20 | 2 |
| 3780 m | 700 m | 23 | 2.2 |

Beyond the last line the budget rises by 2.8 with every 1000 m and the
rolls by 0.2, up to three times; ten metres hold five creatures at the
most, six from 2970 m, seven from 4600 m. So it never stands still.

Built ahead on 12 seeds, who bites to 100 m, tower by tower: 1.6, 3.7,
6.5, 9.5, 12.5, 14.2, then 15.1 (to 3770 m) and 16.9 (to 4560 m); on
`master` 4.4, 7.7, 10.2, 12.7, 13.3, 15.1. Power-ups to 100 m: 0, 0.8
(the super jump only), 1.0, 1.2, 1.1, 1.2.

### Weather by the wood (`woodWeather`, `JOURNEY.storms`)

A wood has its weather as before, and three have theirs for certain:
the rainy wood (720 m), the winter wood (1440 m, snow that lies) and
the stormy wood (1800 m, a storm with its gusts as long as he is in
it). The first chapter is clear, the second has the golden hour only.
The storms that come by a clock are held back below 1890 m; from there
the calm between two is 80 to 130 s, from the sky 50 to 100 s, from
3780 m 35 to 70 s (on `master` the first came 35 to 60 s into a round,
whatever the height, and the calm between two was 50 to 100 s).

### The games in between, rolled (`SPELLS.roll`; `level.js` spellRoll)

No table any more. None at her first balcony; from her second one is
cast with a chance of 0.7, and for certain at the balcony after one that
had none. Where trees stand all the way up it, which is her first five
balconies now, it is the next out of a shuffled bag of the squirrel, the
frog and the son: none again before all three have been, never the same
twice running, another order in every climb. In the sky it is the
fairy's, which her sixth balcony, the first up there, casts for
certain. On 40 seeds: at her second balcony 26 climbs have one, at her
third 37, at her fourth 25, at her fifth 35, at her sixth all 40, at
her seventh and eighth 34. A table in the roll's place still works
(`SPELLS.at`, the simulator's `TUNE='{"spells":{"at":[...]}}'`, and the
four checks of the games set the one of old for what they step by
hand), and so does `?spell=frog`.

### Great webs in the tower (`GREATWEB`; `level.js` spawnGreatWeb)

The great web of the son's flight hangs between the trees of the plain
tower too: in the cobweb wood most of all (1350 m), and now and then in
the high wood, the imps' wood, the old keep, the last oaks and among
the birches. Over a ribbon's row with room above it, a little beside
the braid, so there is a way past on the other side. It holds him;
three taps tear it and toss him up; who waits is bitten by its spider;
the boost and the star go through. `?spawn=greatweb` hangs one above
the prince.

### Smaller things

- The first door stands from 645 m on (it was 120 m); the rooms behind
  the doors are the gentle three up to 1080 m and the dark ones from
  1620 m; ghosts and guards in a room from 1080 m, the hand in the
  hatch from 1620 m.
- Power-ups hang half as far apart again in the second tower and a
  fifth further in the third (`JOURNEY.powers`).
- From the sky on a rest's floor has a heart only every second time, a
  lantern on the others (`JOURNEY.spare`).
- The witch herself comes from 1260 m (it was 270 m); below that, from
  the third tower, her apprentice.

## By the bots

As played (three lives, the doors open, 40 runs each, to 3800 m), on
`master` and on the branch:

| Bot | Median, `master` | Median, branch | First life lost, `master` | branch |
|---|---|---|---|---|
| a cautious kid | 575 m | 1015 m | 138 m | 329 m |
| a bold kid | 495 m | 1050 m | 153 m | 298 m |
| a good cautious run | 2695 m | 3305 m | 586 m | 1304 m |
| a good bold run | 3800 m (the cap, 38 runs) | 3800 m (39 runs) | 1851 m | 2025 m |

Hits to 100 m in bands of 400 m, a good cautious run: on `master` 0.9,
1.1, 1.4, 1.7, 1.4, 2.6, 2.5, 2.0, 2.1; on the branch 0.5, 0.8, 1.2,
1.5, 1.2, 1.7, 2.1, 2.0, 1.9. A good bold run: 0.35, 0.48, 0.60, 0.72,
0.74, 1.05, 0.96, 0.81, 1.17, 0.86, then 0.12, 0.28, 0.51, 0.68, 0.66,
0.70, 0.84, 0.79, 0.99, 1.08. (A band with a game in between in it
reads lower: the bots are hit 0.2 to 0.6 times to 100 m in those.) A
cautious kid's first 100 m: 1.2 hits on `master`, 0.33 on the branch.

So the beginning is far gentler and everybody gets further; from her
sixth balcony the tower is as hard as it was up there and goes on
rising. What the numbers do not say: more than half of the good
cautious runs and nearly all good bold ones end at the simulator's
clock or cap and not at a last life, so nothing here measures the tower
above 3800 m; and the bots know no wind, so the stormy wood and the
storms from 1890 m are not in any of it.

The kids' spells: 37 cast in 40 runs (the squirrel 17, the frog 10, the
son 10), all climbed to their end, 0.08 lives lost in one.

By one life and without doors (the baselines, set anew on purpose): a
good bold run to 3000 m, median 1866 m (on `master` 1403 m), hits 0.48
to 100 m (0.68); a cautious kid 329 m (133 m), 0.91 hits (1.39); the
sky, now measured from 3000 m to 3700 m, median 3402 m, 1.05 hits. The
two inside reports are the same.

## Open: Simon's to say after playing

- Whether tower 1 is now too plain for somebody who plays again and
  again (258 m with crows only), and tower 2 with one power-up.
- The order in which things come in, and the names of the woods.
- The three woods with a weather for certain: whether a storm that
  begins and ends with a wood reads as meant, and whether the snow of
  one wood should lie on into the next.
- Great webs in the plain tower: how often (`GREATWEB.share`), and
  whether a web beside the braid is a hazard or a nuisance.
- The games in between by chance: whether 0.7 is right, and that the
  sky has only the fairy's (certain at her sixth balcony, then at most
  of them).
- The magpie comes in tower 2 beside the squirrel; she costs no heart,
  but she is a second new creature there.
- Night falls only at about 3820 m now, and the evening at 3280 m: few
  climbs see them.
- How fast it rises beyond her sixth balcony (`beyond`, `crowd`,
  `heap`, `spare`): a good bold bot still reaches the simulator's cap.

## Not tried

Nothing of it was played, seen moving or heard here. The plan was built
ahead and counted, the bots measured it, and still pictures of a
headless browser were taken (every wood a few metres above its foot;
the same heights on `master` and on the branch). The winter wood's snow
and the stormy wood's storm were seen in such pictures only; a storm's
gusts push the prince in the game alone, not the bots.

## Second round, the same day (2026-12-11)

Simon played the branch and asked for four things more; they are built,
and where this page's heights and numbers above differ, these hold (the
decision log has the whole entry, `docs/DESIGN.md` section 12, the last).

- The first tower is one wood, about 90 m (his choice on a card: 90 m,
  180 m or another length). The old oaks and the bright clearing are out:
  23 woods, and every height above is 180 m lower. Rapunzel's balconies
  at about 77, 436, 887, 1428, 2057 and 2776 m; the trees end at 2775 m.
- Rooms from the second tower on: the first door from 105 m.
- A mini-game after every scene with the witch from her second balcony
  on (`SPELLS.roll.chance` 1). Above the trees that is the fairy's every
  time: the other three need trees.
- The mini-games get harder the higher they are cast (`SPELLS.harder`).
- Above the trees the number of creatures goes on rising (the curve's
  rolls), where it stood still from 2200 m to 3600 m.

Bots as played (3 lives, 40 runs, to 3800 m), `master`, the first round,
this one: a cautious kid 575 m, 1011 m, 1235 m; a bold kid 495 m, 1050 m,
1281 m; a good cautious run 2695 m, 3294 m, 3096 m.

Not tried: nothing of this round was played or heard; the pictures of
the first round (the same heights on `master` and on the branch) are of
the tower with its first tower at 258 m.

## Third round, the same day (2026-12-11): doors that have to be gone through, the wall by the chapter

Simon played the second round: better, still a jumble. The woods should end as the rooms do: from tower 3 on he
has to go through a door (one in tower 3, two in tower 4, three in tower 5 and so on), another theme behind each,
the rooms of a fixed length. And, with his yes to the proposal: the tower's textures and ornaments and the strings
of lights should come in later, not all at the start. The decision log's entry of that name has all of it; in short:

| tower | stretches | what they are |
|---|---|---|
| 1 | 1 | the edge of the forest |
| 2 | 4 | acorns, lanterns, deep forest, falling leaves |
| 3 | 7 | spell, spell, mist, **room**, mossy giants, bramble thicket, sunny glade |
| 4 | 8 | spell, spell, whispers, **room**, dark wood, **room**, winter, high wood |
| 5 | 9 | spell, spell, imps, **room**, watchful wall, **room**, stormy wood, **room**, old keep |
| 6 | 9 | spell, spell, birches with three rooms |
| 7 on | 10, 11, ... | the sky, three rooms each |

The numbers to play with: `JOURNEY.chapters` (how long a tower is), the ROOM rows in `JOURNEY.woods` (which
stretch is a room), `doors.upper` (above the woods); a room is as long as its stretch. The wall:
a wood's `wall` in the same table (`skin`, `growth`, `hung`, `course`, `edge`, `mark`; what it does not name it has
not).

Her balconies: about 77, 437, 1067, 1787, 2597, 3407 m. Bots as played: a cautious kid 916 m (1235 m in the second
round), a bold kid 989 m (1281 m), a good cautious run 3246 m (3096 m).

