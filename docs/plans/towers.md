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

## The towers ❓

A tower is a route of stages (`web/src/stages.js`) with Rapunzel's
balcony at its end instead of a door. The pieces are the themes we have;
a tower's last stage is always outside, because the top is. A first
table, to be tuned by playing and with the simulator:

| Tower | New in it | The way up | About |
|---|---|---|---|
| 1 | the forest floor: branches, bows, crows | one stretch outside, no door | 90 m |
| 2 | the deep forest: squirrels, bats, fog; rain | one stretch outside, twice as long | 180 m |
| 3 | the inside: the hall, the first door, the treasury | the rose wall, the hall, the deep forest | 300 m |
| 4 | the guard rooms and the kitchen; spiders, guards | the ivy wall, the guard rooms, the deep forest, the kitchen, the masons' site | 450 m |
| 5 | the dark rooms, the parlour, the library; the crumbling tower in a storm; the witch with her scissors | seven stages | 650 m |
| 6 | above the trees: clouds, storks, lanterns; the greenhouse, the belfry, the wisteria wall | nine stages | 850 m |
| 7 | the night: the evening sky, the potion room, the observatory; the witch herself | eleven stages, and the showdown | 1050 m |

How hard a stretch is comes from how far he has come (`level.js`
tierOf), as in the tower in stages now; a tower would add its own step
to that. Which creatures a tower knows would be a list of its own per
tower (a filter over `ZONES`), so that the first tower can leave out
what a later one introduces.

After the seventh tower the witch is beaten and Rapunzel comes down with
him (a scene of its own, later). After that the tower can go on growing
for whoever wants more: the stages' `loop`, as now.

## Open ❓

- **What a lost round costs.** Proposal: the towers are levels. A tower
  reached stays reached: whoever loses his last life in tower 3 starts
  tower 3 again, not tower 1, and the title's TOWER board says which
  tower is next (earlier ones can be chosen again). Every tower begins
  with all lives.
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
words: it ends where the story ends, on the lawn with "On my way!".
`?scene=finale` shows it by itself (`&tower=2` for another tower's
number, `&top=300` for another height of the top, `&who=lord` for the
son); `tools/checks/finale.mjs` goes through it.

The tower's top is the opening story's (the slate roof with its pennant,
the cornice, roses up to it), but where her window is in the story, the
towers have **Rapunzel's balcony**: an arched door into her lit room, a
stone slab on corbels and a balustrade, the braid tied round its rail
with a bow. The balcony is what he lands on: the goal.

1. **Reached** (about 4 s). He lands on the balcony. Rapunzel runs out
   of her door, throws her arms up: "My hero!" They hop together, hearts
   rise between them, the sky's lanterns rise round the tower, a ribbon
   says which tower was climbed.
2. **The witch** (about 8 s). A cackle, the light turns violet. She
   sweeps round the roof on her broom and stops before the wall, right
   over Rapunzel (there she reads, dark on the light stone): "Not so
   fast!" A flash of her magic, and he is in a soap bubble that lifts
   him off the balcony (nobody is hurt: the bubble is the treasury's,
   which carries and does not harm). "Grow, tower, grow!": the ground
   shakes and the tower pushes up out of the earth, the balcony with
   Rapunzel on it, the roof and then the wall, storey after storey, up
   and out of the picture. She calls "Rescue me!" from above; the witch
   flies after her, laughing. His bubble sinks.
3. **The lawn again** (about 5 s). The tower's foot. The bubble sets him
   down and bursts. A board says "TOWER 2" and how high it is now. The
   braid comes tumbling down as in the opening story, and he answers as
   he did then: "On my way!" Then the next tower's countdown (for now,
   shown by itself, the title).

A tap skips to the lawn.

Rapunzel is drawn as a whole figure for the first time (the title's
portrait and the story's window show her head and shoulders): a little
shorter than the prince on his pogo stick, in the portrait's pink dress,
her plait down her side, in four poses (standing, cheering, frightened,
calling down from the rail). Neither a kiss nor a wedding: the son
climbs too, and it has to be right for whoever comes up.

What is left before it is in a round:

- The balcony as something to land on (a platform of its own at a
  tower's end, where a stage has its door), and the scene taking over
  from there with the round's own tower, wall and weather. The scene
  draws him behind the rail; the game draws him in front of everything
  he stands on, so the hand-over wants to happen as he comes down over
  the rail.
- The lawn it ends on is the next tower's, and its countdown follows.
- Sounds of its own: it borrows the game's (the witch's cackle, thunder
  for the spell and the rumble, the treasury's bubble, the round's
  jingle for the cheer).
