# Plan: the towers, and reaching Rapunzel

The game has no end so far: Rapunzel is seen at the start and never
reached. This plan gives the climb a goal without taking the high score
away. Decided with Simon on 2026-11-29; what is marked ❓ is a first
guess of ours that he has not said yes to.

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

Built on `element/rescue` (2026-11-29): the title's TOWER climb is the
towers now. A tower is a row of stages (`web/src/stages.js`,
`STAGES.towers`); its first stage begins on the lawn, its last one is
outside and ends not at a door but at Rapunzel's balcony under the roof.
Landing on the balcony is the tower climbed: the finale follows, and the
next tower begins at its foot with a countdown. The pieces are the
themes we have. The table is a first guess, to be tuned by playing and
with the simulator ❓:

| Tower | New in it | The way up | High |
|---|---|---|---|
| 1 | the forest floor: branches, bows, a crow or two; gentle | one stretch outside, no door (`glade`) | 60 m |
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
  life lost goes on from the last door (in its first stage, from the
  lawn), as in the tower in stages before. With the last life gone the
  round is over, and the next one begins at the first tower ❓ (see
  Open). The height in metres goes on counting through the towers and
  is still the TOWER climb's best.
- `?tower=3` begins a round at that tower's foot.

Measured (the simulator, 60 runs each, three lives a tower): a bold
child climbs the first tower in 93 % of the runs (25 s) and the second
in 37 %, a cautious one in 93 % and 20 %; a good bold player climbs the
first two every time. At 90 m the first tower was climbed by 77 % of the
children, at 45 m by 97 %. The second is too hard for a child as it is.

## Open ❓

- **What a lost round costs.** As built, a round that is over begins
  again at the first tower. Proposal: the towers are levels. A tower
  reached stays reached: whoever loses his last life in tower 3 starts
  tower 3 again, not tower 1, and the title's TOWER board says which
  tower is next (earlier ones can be chosen again). Every tower begins
  with all lives (that much is built).
- **What the score is.** Proposal: the height in metres stays the score
  of the endless climbs. A tower has its own: reached or not, and how
  well (the time, the suns, lives lost: up to three stars), so that an
  easy tower is worth climbing again.
- **What reaching her gives.** Ideas: Rapunzel ties a ribbon of hers to
  his pogo stick, in a colour of its own for every tower (a knight's
  favour, and progress one can see on him); a tower unlocks a climber
  (Lord Springalot after the second, the mother after the fifth).
- **The last tower's end**: the witch as something to beat at the
  balcony, and the way down the braid together.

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
