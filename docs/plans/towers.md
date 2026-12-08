# Plan: the towers, and reaching Rapunzel

The game has no end so far: Rapunzel is seen at the start and never
reached. This plan gives the climb a goal without taking the high score
away. Decided with Simon on 2026-11-29; what is marked ❓ is a first
guess of ours that he has not said yes to.

Since 2026-12-08 the towers are out of the menu (`web/src/stages.js`
TOWERS; the decision log): the endless climb is the game, and Rapunzel's
balcony is on its way again and again (`flow.js` `top`). What this plan
describes is kept in the code and reached by a visit with `?stages=1`.

## What was decided

- **Reaching her is a goal on the way, not the end of the game.** He
  climbs the tower, reaches Rapunzel at its top, there is a scene, and
  the game goes on.
- **It is always the same tower.** The witch does not carry her off to
  another one (that would want new pictures for every tower): when
  Rapunzel has been reached, the witch makes the tower higher by magic,
  and he starts again at its foot. So "tower 2" is the same tower grown,
  with more in it.
- **Every tower brings something new.** The first is very short and very
  easy, outside only and only the lower forest. Then the deep forest is
  added, then the inside of the tower, then more of its rooms, more of
  the outside, the sky. With every tower there are more creatures and
  more kinds of them, and it is a little harder. Atmosphere and flow are
  built up tower by tower.
- **The doors stay.** From the tower that first has an inside, the way
  leads through doors as in the tower in stages, so that the player has
  to go inside.
- **Five to seven towers**, whatever fits; not three.
- **The endless climbs stay as they are**, outside and inside, for the
  high score in metres.
- **The order of work:** write this down; then the scene at the top (the
  roof, Rapunzel reached) and the scene in which the witch takes her
  away again; then the first tower.

## The towers

Built on `element/rescue` (2026-11-29; merged into `master` on
2026-11-30): the title's TOWER climb is the towers now. A tower is a row of stages (`web/src/stages.js`,
`STAGES.towers`); its first stage begins on the lawn, its last one is
outside and ends not at a door but at Rapunzel's balcony under the roof.
Landing on the balcony is the tower climbed: the finale follows, and the
next tower begins at its foot with a countdown. The pieces are the
themes we have. The table is a first guess, to be tuned by playing and
with the simulator ❓:

| Tower | New in it | The way up | High |
|---|---|---|---|
| 1 | the forest floor: branches, bows, a crow or two; gentle. Its lower 43 m are the lessons (`src/lessons.js`: steer, the bow, the boost, the boost through a crow; the game waits), and nobody else who bites lives in it | one stretch outside, no door (`glade`) | 60 m |
| 2 | the deep forest: squirrels, bats, fog; still gentle | one stretch outside (`wood`) | 150 m |
| 3 | the inside: the first door, the hall, the treasury | the lawn, the hall, the deep forest | 279 m |
| 4 | the guard rooms and the kitchen | the lawn, the guard rooms, the ivy wall, the kitchen, the deep forest | 460 m |
| 5 | the dark rooms, the parlour, the library; the masons' site, the crumbling tower in a storm | seven stages | 680 m |
| 6 | above the trees; the greenhouse, the belfry, the rose and the wisteria wall | nine stages | 889 m |
| 7 | the evening and the night; the potion room, the observatory | eleven stages | 1100 m |

After the seventh the tower goes on growing for whoever wants more: the
seventh's stages again, harder for how far he has come.

How it is made:

- How hard a stretch is comes from how far he has come in all (`level.js`
  tierOf), so every tower is a little harder than the one before without
  a number of its own. A theme can be `gentle` (0 to 1: so much less
  crumbles and is small, so many fewer creatures, the rows closer, the
  branches longer): the first tower is 1, the second 0.8.
- Who lives where still comes from the height a stage is built at
  (`ZONES`), so the first tower has the forest floor's crows and spiders
  and the second meets the squirrels and bats from 120 m on. A list of
  its own per tower (so that a tower can leave out what a later one
  introduces) is not built ❓.
- The balcony is a platform of its own (`bower`, in the middle of the
  wall, on the tower's layer) over the stage's last floor, where a
  stage's door would stand; it is put where the wall's last tile ends,
  so the jump up to it is 170 to 380 px. The tower's top (roof,
  cornice, door, slab, rail; Rapunzel waiting in her door) is drawn by
  the background from the moment the level has built the stage's end.
- A tower begins with all hearts and all three lives; within a tower a
  life lost went on from the last door (in its first stage, from the
  lawn), as in the tower in stages before. Since 2026-12-04 the good
  fairy brings him back where he is, time standing still until he
  boosts (`src/fairy.js`; `docs/DESIGN.md`, decision log), and the
  door is what is left when nothing in the picture can hold him. With
  the last life gone the round is over, and the next one begins at the foot of the tower he
  was in. The height is the height in the tower he climbs, from the
  lawn; how hard it is goes by all he has climbed, the towers before
  too (`World.towerBase`, `climbM`).
- `?tower=3` begins a round at that tower's foot, whatever is open.

Measured (the simulator, 60 runs each, three lives a tower): a bold
child climbs the first tower in 93 % of the runs (25 s) and the second
in 37 %, a cautious one in 93 % and 20 %; a good bold player climbs the
first two every time. At 90 m the first tower was climbed by 77 % of the
children, at 45 m by 97 %. The second is too hard for a child as it is.

## Open ❓

- **What a lost round costs.** Built with the title's chart (below), as
  proposed and not yet said yes to in so many words: a tower reached
  stays reached. Whoever loses his last life in tower 3 starts tower 3
  again, and earlier ones can be chosen again. Every tower begins with
  all lives.
- **What the score is.** The height counts in the tower he climbs, from
  the lawn (it ran on through the towers at first, which the finale's
  "now 150 m high" contradicted); the best height is kept per tower.
  Proposal for more: how well a tower was climbed (the time, the suns,
  lives lost: up to three stars), so that an easy tower is worth
  climbing again. The chart has room for stars under each tower.
- **What reaching her gives.** Ideas: Rapunzel ties a ribbon of hers to
  his pogo stick, in a colour of its own for every tower (a knight's
  favour, and progress one can see on him); a tower unlocks a climber
  (Lord Springalot after the second, the mother after the fifth).
- **The last tower's end**: the witch as something to beat at the
  balcony, and the way down the braid together.

## The title and the towers' screen (`web/src/title.js`)

Simon, with the towers and their scenes played: the status has to be on
the main menu; the modes go and the choice of a climber too (they come
back inside the game later); perhaps a display of progress with a
picture of the tower. A first version put a chart of the towers on the
title's sign. He liked the idea and named what had bothered him before:
the sign is fixed in height, so whatever is added to the menu has to
fit into it. He wants it rebuilt: the first screen stays small, with the
game behind it and PLAY; a second screen, with nothing of the game
behind it, has the room for choosing a tower, for each tower's rating
and numbers, and for the settings later.

**Signs are as high as their rows** (`sign.js` signOf): a menu is a table
of rows with heights, the sign is as many boards high as they need, and
where things are follows the rows. A row more is a line more in the
table. The title's, the settings' and the towers' signs are laid out
this way (the pause's and the game over's are as they were).

**The title** is a small sign over the lawn (540 px high where it was
684, so the prince and the tower's foot are seen, and the scene behind
it is no longer dimmed: it was dimmed so that a big sign read, and this
one needs no help): the name; PLAY, with a line over it that says how
far he is (the tower he is at, the seven as a row of marks, a bow for
one climbed and gold for the one he is at, and the stars he has); and
under it STATS, SETTINGS and sound. STATS leads to a screen of its own
like the towers': what was done in all the rounds on this device
(`web/src/stats.js`; the decision log in `docs/DESIGN.md`, 2026-11-30).

**Every round of the towers is begun from the towers' screen.** Simon:
"You press play, then comes the second screen, where you see once more
where you are and which tower you can choose, and then the game." One
sees where one is, which is worth a great deal, and the flow is nicer;
and it is where more can be lined up later: the choice of a climber
once more than one is unlocked, other modes, an endless climb with the
weather of one's choice. So PLAY on the title leads there, CLIMB there
begins the round, and MENU out of a round (the pause's sign, the game
over's) leads back there, not to the title; TRY AGAIN begins again at
once. (A first version had a board TOWERS on the title beside a PLAY
that began the round at once; with PLAY leading there the board went.)

**The towers' screen** (BACK or Esc leads to the title) is a sign as
high as the screen; the world behind it stands still and is not drawn.
On a taller phone the chart is taller. From the top:

- BACK, the name, the stars he has of the twenty-one there are;
- **the tower's growth chart**: seven towers side by side, each as high
  as the witch has made it by then, like the marks on a door frame, each
  before the sky its top stands in (the forest's dusk with tree tops,
  the open sky with clouds, the sunset, the night with stars and the
  moon). A tower he has climbed is whole and lit, with Rapunzel's bow on
  its roof; the one he is at has her at its window and is lit as far up
  as he has been, with a gold mark there; those to come are shadows.
  Under each its number and its three stars. A tap on a tower he may
  climb chooses it (a gold frame and an arrow; left and right on a
  keyboard): the chart is the choice of a level;
- **the tower chosen**: its name, what it is in a few words
  (`STAGES.about`), its three stars with what each is for, and its
  numbers: how high it is, how far he has been (or "climbed"), his best
  time, his most suns;
- CLIMB, which begins the round (space or Enter on a keyboard).

**The stars** ❓ (a first rule, built so that the screen has something to
show; Simon has asked for ratings per tower and not said which): one
for reaching Rapunzel, a second for losing no life on the way, a third
for taking no hit either. They need no tuning, a child understands
them, and each is harder than the one before. The finale shows the
stars of the climb under its ribbon. Time and suns are kept and shown
as numbers; they could become stars once played times are known.

What is kept (`tw` in the save): the highest tower he may climb, and
for each tower the best height, the stars, the best time, the most
suns. A first start has the first tower; each tower climbed opens the
next; the title opens on the highest one.

Gone from the title: the three boards TOWER, OUTSIDE, INSIDE and the
two heads. The endless climb is on the towers' screen (its switch,
below); Lord Springalot is still in the game for trying things out and
for the simulator (`?who=`; on a keyboard C), for the visit only. An
old save's choice of a climb or a climber is not read.

**The switch, and the endless climb** (2026-11-30). Under the screen's
head is a switch: TOWERS, or ENDLESS. Simon: it would be cool to have
the endless modes again later, where one chooses what to start with,
the tower or its inside, and sets a few conditions; decided to build it
now, and that it opens once the second tower is climbed (the towers
explain the game, the endless climb is what they earn). Before that its
board has a padlock, and a tap says when it opens.

On ENDLESS the picture is the tower without end: from the lawn up
through the forest's dusk, the open sky, the sunset and the night and
out of the picture's top, for it has no roof; a mark every 200 m and
his best in gold. Started outside it is its wall with the braid down
it; started inside it is cut open (the shaft, the chain, ledges and
candles). The weather chosen lies over its sky and falls through it.
Under it a board with the choices, each a row of boards:

- START: OUTSIDE (the lawn) or INSIDE (the tower's hall);
- WEATHER: as it comes, or one kind all the way: clear, rain, a storm,
  snow, a blizzard, the golden hour (seven small boards with a sign
  each; the line under them names the one chosen, and says of the storm
  and the blizzard that they are hard: gusts all the way, which the
  simulator's bots do not know);
- DOORS: OPEN (in and out of the tower on the way, as the endless tower
  is) or SHUT (the place it starts in, all the way). Started inside
  with the doors shut there is no weather, and its boards are dimmed;
- his best height from that start.

Every choice is in the world at once (`main.js` setEndless: the
level's `gates`, the world's `forceWeather`, the place), so the title
behind the small sign shows it too. The switch and the choices are kept
(`en` in the save). The best height is one per start, whatever the
weather and the doors: a best per combination would be fourteen lists.
All of it is open with the endless climb; unlocking a weather or a
climber one by one is for later, as is the choice of a climber.

For trying things out nothing has changed: `?place=`, `?at=`, `?spawn=`
and the keys O and I mean the endless tower as it comes, begun from the
title at once (`main.js` direct), with none of the screen's choices in
it and nothing kept.

What is left: the settings could move to a screen of their own like the
towers' (their sign is as high as its rows now, and still hangs over
the lawn); the choice of a climber on the towers' screen, once more
than one is unlocked; more conditions for the endless climb (the dark
wood, a room all the way, a harder or a gentler tower: each would be a
rule of its own to measure first); an eighth tower and beyond have no
place on the chart; the landing page still shows the old title.

## The scene at the top (`web/src/finale.js`, art in `art/finale.js`)

Told in the game's own world, as the opening story is, and with its
words: it ends where the story ends, on the lawn with the braid coming
down and his answer. `?scene=finale` shows it by itself (`&tower=2` for
another tower's, `&top=300` for another height of the top, `&who=lord`
for the son, `&trick=frog` for one of the witch's tricks);
`tools/checks/finale.mjs` goes through it.

The tower's top is the opening story's (the slate roof with its pennant,
the cornice, roses up to it), but where her window is in the story, the
towers have **Rapunzel's balcony**: an arched door into her lit room, a
stone slab on corbels and a balustrade, the braid tied round its rail
with a bow. The balcony is what he lands on: the goal.

1. **Reached** (about 4 s). He lands on the balcony. Rapunzel runs out
   of her door, throws her arms up: "My hero!" They hop together, hearts
   rise between them, the sky's lanterns rise round the tower, a ribbon
   says which tower was climbed.
2. **The witch** (about 5 s). A cackle, the light turns violet. She
   sweeps round the roof on her broom and stops before the wall, right
   over Rapunzel (there she reads, dark on the light stone): "Not so
   fast!" Then one of her tricks gets him off the balcony (below).
3. **The tower grows** (about 4 s). "Grow, tower, grow!" Its top goes up
   by what the next tower is higher, slowly, then very fast, then it
   stands with a thud; and the picture goes up with it, a little behind,
   so that the forest drops away, the air rushes past, the sky changes
   and a counter runs from the old height to the new. Rapunzel calls
   down from her balcony all the way; the witch rides along and is off.
4. **The lawn again** (about 5 s). The tower's foot. He arrives as the
   trick left him. A board says which tower is next and how high it is
   now. The braid comes tumbling down as in the opening story, and he
   answers. Then the next tower's countdown (shown by itself, the title).

A tap skips to the lawn.

**It is another scene from tower to tower** (Simon, having played three
towers: the same scene comes every time; and the witch could do other
things to him than a bubble). Three things change, each on a round of
its own length, so the same scene does not come back for a long while:

- **The witch's trick** (`TRICKS`, five, in this order):
  - the bubble: a soap bubble closes round him and carries him off; on
    the lawn it sets him down and bursts;
  - the shove: she dives at him on her broom and sweeps him off, head
    over heels; he comes down the same way, sits there red in the face
    and sees stars;
  - the frog: she turns him into a frog, which has kept his crown; it
    hops onto the rail, says "Ribbit?" and is off; on the lawn the frog
    hops twice toward the tower and is himself again in a puff;
  - the bolt: a storm cloud over him, her lightning; he stands there
    black with soot and goes up like a cork; he comes down as fast, and
    the soot wears off;
  - the puff: gone in a puff of smoke, and out of another on the lawn.
  Nobody is hurt in any of them: no heart is lost, and each ends with
  him hopping on the lawn.
- **The side**: every second tower the picture is mirrored, he on the
  right and she on the left, the witch from the other side.
- **What is said** (`LINES`): Rapunzel's welcome, the witch's two lines,
  Rapunzel's call from above, his answer; and the witch's word to her
  trick ("Bubble!", "Shoo!", "Ribbit!", "Zap!", "Begone!").

Rapunzel is drawn as a whole figure for the first time (the title's
portrait and the story's window show her head and shoulders): a little
shorter than the prince on his pogo stick, in the portrait's pink dress,
her plait down her side, in four poses (standing, cheering, frightened,
calling down from the rail). Neither a kiss nor a wedding: the son
climbs too, and it has to be right for whoever comes up.

In a round the scene takes the round's own world over where he landed:
he lands in front of the rail, as the game draws him, and the scene's
first hop takes him over it. What hangs on the tower is taken down then
(it would not go up with it; the branches stay, the trees do not grow).
When the picture is shut the world is told that the tower has grown
(`World.nextTower`), so the lawn it opens on is the next tower's, and its
countdown follows.

What is left:

- Its sounds were written without anybody hearing them: the spell, the
  frog, the tower growing and standing are its own (`audio.js`), the
  rest is borrowed (the witch's cackle, thunder, the treasury's bubble,
  the round's jingle).
- More tricks, if five are too few (bats that carry him off; a broom
  that sweeps by itself), and more of the celebration (it is the same
  hearts and lanterns every time).
- The seventh tower ends as the others do; its own end is to come.
- Nothing is kept between rounds: which towers were climbed, how well.
