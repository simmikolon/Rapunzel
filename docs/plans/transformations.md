# Plan: the witch's spells (a climb as somebody else)

An idea, written down so that it is not lost (Simon, 2026-12-09). Its
first two steps are built and on `master` since 2026-12-10 (the frame,
and Lord Springalot after the bubble, `element/spell-son`; the frog and
Rapunzel's kiss, `element/spell-frog`; "Built", below); the son's
chase is a flight through the forest since `element/son-flight`, and
the good fairy has her game, she catches him, since
`element/spell-fairy`, both merged that day too (two "Built"
sections of their own); the squirrel in the hollow tree, his choice
of the next one, has its game since `element/spell-squirrel`, merged
that day as well, and with it Simon said which spell comes at which
balcony: the squirrel at her second, the son at her third, the frog
at her fourth, the fairy at her sixth (the section before the last);
the rest is a plan, and what is
decided and what is his to say is marked. The last section is the
pool of ideas for more games as it was put to Simon on 2026-12-10.

## Simon's idea

Watching the witch turn the prince into a frog at Rapunzel's balcony on
the way (`finale.js` `again`, the trick `frog`): take that up as an
element of the endless climb. Now and then the witch's spell does not
wear off: he stays changed and climbs as somebody else, Lord
Springalot, perhaps the good fairy, perhaps the frog. For the frog,
Rapunzel kisses him at the end and he is the prince again.

Then, the same day, how it is to be (his words, the frame below):

- **Sub-stages, each built on its own.** A spell is a scene of its own,
  laid for its figure, not the endless tower's rows with another
  sprite. So each form is its own piece of work.
- **The chimney** (`chimney.js`, hidden behind `?spawn=chimney`) can be
  taken up again for a small form.
- **Not all the time.** Only now and then, for variety.
- **Scenes of their own** for it (the spell, the way back).
- **Until Rapunzel.** The whole sub-stage is played in the form until
  he reaches Rapunzel again; only she turns him back.

## The frame

- **Where it begins.** At Rapunzel's balcony on the way (`FLOW.top`).
  Mostly the scene is as it is (one of her five tricks, the tower grows,
  he lands on the floor and climbs on). Now and then the trick is a
  spell instead: the witch says another line, the form stays, and the
  climb that follows is the spell's sub-stage.
- **How often (his to say).** Proposed: never at the first balcony
  (260 m, the loop is met plainly once), the first spell at the second
  or third, then about one balcony in three, never two in a row, and no
  form again before each has come once (a bag, as the rooms behind the
  doors have).
- **The sub-stage.** A place of its own, as a room behind a door is
  (`FLOW.visit`): its own rows, written down by hand or by rules of its
  own, laid for the form's jump and size, with its own scenery, its own
  creatures (or none) and a length of its own. Since it is laid for the
  form, a form may jump less or otherwise than the prince: the tower's
  geometry does not bind it.
- **Its end: Rapunzel.** The sub-stage ends at her: her balcony (or a
  window, below), the landing there is a reaching of her as ever
  (hearts, a life, the count of her in one climb) and her turning him
  back is the scene there in place of the witch's trick. Then the tower
  grows and the endless climb goes on as the prince.
- **How long, and her balconies after it (his to say).** Her balconies
  are 360 m and more apart, which is too long for one form in a scene
  laid by hand. Proposed: the sub-stage has its own length, about 80 to
  150 m, and ends at a balcony of hers of its own; the balconies after
  it keep their rule, counted from there. So a spell brings her one
  time nearer, as a reward for getting through it.
- **Seen first.** A short scene for the spell (the witch's line, the
  puff, the form looking down at itself), a card of `tips.js` the first
  time with what the form does, and the HUD's lives as the form's head
  while it lasts.
- **Hearts, lives, the fairy.** The form has his hearts and his lives.
  A fall or a last heart: the good fairy brings him back as he is, in
  the form, and the sub-stage goes on.
- **No doors.** No door in a sub-stage: it is a room of its own.
- **Measured.** Each form is a figure in `player.js` `FIGURES`; a
  sub-stage written by hand gets a check that it can be climbed by the
  form (as `chimney.mjs` does), and the simulator gets the form where
  the sub-stage has rules of its own.

## The chimney, again

The chimney is such a sub-stage already, laid by hand for a smaller
figure: a fireplace inside the tower, a brick shaft half as wide as the
tower and some 20 m high, dark, walls that stop him, ledges, kettles on
the pot chain, iron dampers that are a ceiling from below, a soot door
at the top. Who is played hops short and quick (`kid` in `FIGURES`, 0.68
of the prince's push), drawn as Lord Springalot for now.

What it taught (decision log, 2026-11-27): as Lord Springalot's part it
was no fun and rather an insult to him; a figure whose own thing is
that he can do less is no part for a main character. As the witch's
spell it is another thing: being made small is her mischief, he is the
prince the whole time, and it ends. So the chimney fits **the tiny
prince** ("Shrink!", below), and a sweep who is no part of the family
is no longer needed for it.

To make a sub-stage of it: longer (20 m is a moment: several shafts one
over the other, or a written shaft three to five times as long, with a
rest's ledge between), a way in from the spell (he is put down at the
hearth, not walking in through the fireplace), and at its top, in place
of the soot door, the way out to Rapunzel (a hatch onto her balcony, or
her window at the top of the flue, which is a good gag: he comes out of
her own fireplace).

## The forms

### The frog (Simon's)

- **The spell.** The trick `frog` as it is; the frog does not hop back
  into the prince on the floor.
- **Where.** Outside, a sub-stage of its own: a pond's world up the
  tower? Proposed: lily pads and reeds on the branches, dragonflies,
  rain (frogs like it). His to say.
- **How it climbs.** It leaps by itself as the pogo bounces, but sits a
  beat longer on every landing (a frog's crouch), so the rhythm is
  another. Its boost is its **tongue**: it flicks up to the nearest
  thing above in the direction it faces and pulls the frog up to it;
  on the way it takes a sun it touches. A pogo on a creature is the
  frog landing on it. Since the sub-stage is laid for it, the frog can
  be the size it reads best at, small or very big (Simon's thought).
- **The end: Rapunzel's kiss.** On her balcony at the end. A kiss,
  hearts, a puff, the prince. (Or at a window of hers lower down: she
  ran down the stairs inside, "I ran all the way down!")
- **New art:** the frog in its poses (sit, leap, tongue, hurt, X eyes),
  the tongue, the kiss. Sounds: a croak on the leap, the tongue's flick,
  the kiss.

### Lord Springalot (the son to the rescue)

- **The spell.** The trick `bubble`: the bubble does not set the prince
  down, it floats away up the tower with dad inside, knocking on its
  wall.
- **How he climbs.** As he does now (`FIGURES.lord`): the prince's
  jump, the rocket for the boost. The bubble is seen above now and then,
  further up, so the goal is in the picture.
- **The end.** At Rapunzel's balcony the bubble hangs; he reaches it and
  pops it, father and son on the balcony, a high five, the son goes
  home down the braid on his rocket (a gag).
- **Why first.** The figure, the art, the rocket and the simulator's
  climber are there. And it is a debut: he is to be unlocked some day,
  and this is where a player meets him. He is the hero here, not the
  one who can do less.

### Lady Sparkalot, the good fairy: a minigame of her own

Simon (2026-12-09): the fairy perhaps wants a minigame of her own,
whatever it looks like. So hers is not a climb on a pogo with another
sprite: she has wings, and her sub-stage is another kind of play. It
still begins with a spell at a balcony and ends at Rapunzel.

- **The spell.** The trick `poof`: the prince is gone in a puff of
  smoke and does not come out of another. The fairy goes to find him.
- **Ideas for her game (his to choose, or another):**
  1. **The lantern flight** (recommended). The tower by night, dark
     (`g.dark`, as the dark rooms and the dark wood are). She does not
     bounce, she flies: a tap or a hold is a beat of her wings (up a
     little), gravity is the feather's, steering as always. Every
     lantern she flies past lights up (`g.lamp`) and shows the way on;
     the prince's sooty puffs hang in the air as a trail to follow.
     Wisps lead her astray, bats are in the dark. At the top the
     prince is a grumpy puff of smoke on Rapunzel's balcony, a touch of
     her wand and he is himself. Built on what is there: the dark, the
     lamps, the feather's fall, the wisps.
  2. **The wand's trail.** She flies up by herself, slowly; the player
     draws with a finger, and where the finger goes her wand leaves a
     trail of sparkles that is a platform for a moment, for the prince
     who bounces up behind her in his puff. Playing with a pencil: new
     controls, so a tutorial of its own.
  3. **The fairy's dance.** Rings of stars to fly through in time with
     the music (`music.js` knows the bar), a ring missed costs a star,
     not a heart. The gentlest; no creature at all.
- **Open:** her looks are the scene's first drawing (`STATUS.md`, How
  it began): she is to be drawn for play first, with her wings in
  frames that beat. And her game wants its own controls card.

### The tiny prince, in the chimney

- **The spell.** The trick `shove` turned into "Shrink!": he is half
  his size, squeaks, and the witch sweeps him into the tower's
  fireplace.
- **How he climbs.** The chimney's figure (`kid`): short quick hops,
  the boost. A pogo on anything bigger than him only bounces him off.
- **The end.** Out of the flue into Rapunzel's own fireplace; she
  laughs, a cake ("Eat me") or a kiss on the head, and he is his size.
- **New art:** the tiny prince (the `kid` figure drawn as him; the
  chimney's art is there).
- **What it lacked, and an answer** (2026-12-10, the last section):
  the witch lights the fire under him, and he has to keep ahead of
  the smoke.

## More ideas

Each with its own rule, so a spell is a new way to play and not only a
new look.

- **Stone** (the trick `bolt`, "Turn to stone!"): a statue on a pogo.
  Nothing hurts him (stone), but what he lands on crumbles under him,
  so he must keep moving. The end: Rapunzel's tears, or her watering
  can, and the stone cracks.
- **A mouse, inside:** a room of the tower with the witch's cat, who
  hunts him for once. A sub-stage laid for a mouse's jump.
- **Topsy-turvy** (a curse, not a form): left and right swapped, the
  picture tinted green. Nearly free, may feel unfair on a phone: only
  if play says it is fun.
- **The witch's misfire:** once, much later, her spell rebounds and she
  is the frog for the scene (Rapunzel laughs). For the scene only.
- **More of them**, put to Simon on 2026-12-10 (the squirrel in the
  hollow tree, the chimney with a fire under it, the witch's body, the
  braid as a swing, the giant, the moon leap, small tasks in the plain
  tower): the last section.

Around all of them:

- **Each trick its form:** bubble the son, frog the frog, poof the
  fairy, shove the tiny prince, bolt the stone. The order of her tricks
  (`ORDER` in `finale.js`) gives the order the spells come in.
- **A spell's own music:** one piece per form (a croaking bassoon for
  the frog, the rocket's brass for the son, a celesta for the fairy,
  something small and quick for the chimney).
- **Stats:** each form's sub-stages climbed; a crown for the frog's
  without a hit.

## The order to build in (recommended)

1. **The frame with Lord Springalot after the bubble**
   (`element/spell-son`): when a spell comes, the sub-stage as a place
   of its own, its end at Rapunzel, her balconies counted on from there.
   Of the form only the bubble above is new. **Built** (below).
2. **The frog and Rapunzel's kiss** (`element/spell-frog`): new art, the
   tongue, a sub-stage laid for it. **Built** (below).
3. **The tiny prince in the chimney** (`element/spell-chimney`): the
   chimney made longer and its way out to her.
4. **The fairy's minigame**, once her looks are decided and her game
   is chosen. **Built** before the chimney, with another game than
   the three above: she catches him (`element/spell-fairy`, below).
   Then stone and the mouse, if the first ones are fun.
5. **The squirrel in the hollow tree** (`element/spell-squirrel`):
   Simon's choice of 2026-12-10, before the chimney. **Built**
   (below), at her second balcony.

## His to say

- How often: one balcony in three from the second or third, as
  proposed?
- The sub-stage's length, and that it brings her balcony nearer (or the
  whole climb to her next balcony in the form, which is long).
- Where the frog climbs: outside with a pond's look, or a room of its
  own.
- Which form comes first, if not Lord Springalot.
- The fairy's game: the lantern flight, the wand's trail, the dance,
  or another.

## Built: the frame, and the son to the rescue (2026-12-09)

`element/spell-son`, merged on 2026-12-10 with the frog's
(`web/src/spells.js`;
`tools/checks/spell.mjs`; the decision log's third entry of that day
has the why and the numbers). Simon gave a free hand, so his questions
above were decided for now, each one number or one table to change:

- **How often:** at every second of her balconies on the way from the
  second on (about 620, 1610, 2960 m; `SPELLS.from`, `every`). With a
  second form this becomes the bag proposed above.
- **The sub-stage's length and her balconies after it:** otherwise than
  proposed. The chase ends where the next stretch's rest begins (87 to
  90 m on) at a balcony of hers of its own, and her balconies on the
  way stay where they were: the journey's chapters end at them, and
  what is met above a chase is unchanged. A spell is one more time at
  her balcony, not a nearer one.
- **A place of its own, by rules and not by hand:** the chase is the
  tower outside with rows of its own, laid for a rocket (rows just
  beyond a bounce and never out of the picture under a missed flight;
  a floor and two perches in turn; a landing fills the tank; suns
  along the way; crows and nobody else; no door, no power-up, no
  storm). Its scenery is the wood it lies in.
- **Seen first:** the scene in which it is cast (her bubble goes up
  out of the picture with the tower's top, the prince calling for his
  son, who comes up on his rocket), a toast, the son's word, a card
  ROCKET with the boost's picture until he has burned it (up a moment
  after his word, so that the bubble ahead is seen first); the HUD's
  lives are his head. The card comes every time, not only the first.
- **The goal in the picture:** the bubble waits over the first row and
  over every floor and floats on up when he has come up to it; at the
  end it hangs by her roof.
- **The end:** he lands on her balcony, his rocket takes him to the
  bubble, it bursts, father and son by Rapunzel; hearts and suns (no
  life: with one every climb was longer, by the bots); the son says
  goodbye and is off on his rocket (the high five and the ride down
  the braid were left for what is drawn already); the witch's trick
  there is never the bubble.
- **Hearts, lives, the fairy; no doors; measured:** as the frame says.

What the frame gives the next form: `spellAt` (which balcony casts
what), `level.js` planSpell and makeSpellRow (a sub-stage's rows,
keyed by the spell's kind), `world.js` beginSpell and endSpell (who
climbs, and back), `top.extra` (a balcony of the spell's own, with the
ones on the way untouched), the scene's `spell` and `rescue`, the
simulator's line. The frog needs of it: its figure in `FIGURES`, a
`makeSpellRow` of its own, the two middles of the scene (the kiss),
and art.

## Built: the frog and Rapunzel's kiss (2026-12-09)

`element/spell-frog`, on top of `element/spell-son`, merged on
2026-12-10 (`web/src/spells.js` SPELLS.frog, `web/src/art/frog.js`;
`tools/checks/frog.mjs`; the decision log's fourth entry of that day
has the why and the numbers). Simon: build the frog now, draw him anew
and bigger. What was open above, decided for now:

- **Small or very big:** neither. 34 x 36 art px (18 x 14 before):
  about as wide as the prince and half as high, so that he reads and
  still fits between two rows and into Rapunzel's arms.
- **Where:** outside, on the tower as it is, with a pond's look laid
  over it: lily pads and bulrushes on his rows, rain while he is a
  frog. No room of its own, no dragonflies.
- **How it climbs:** as proposed (he leaps by himself, lower, and sits
  a beat on every landing), and the tongue otherwise in one point: it
  goes to the nearest thing above that he is under (no more than
  170 px to a side), not in the direction he faces, and a ring marks
  where it would stick. It costs a charge that the landing gives
  back. The rows are beyond his leap, so every row wants it.
- **The end:** the kiss at her balcony at the end (not at a window
  lower down): he lands on the rail, leaps into her arms, she kisses
  him on his crown.
- **Which spell when:** the two take turns (`SPELLS.order`), the frog
  first: about 620 m, the son at 1610 m, the frog at 2960 m. The bag
  proposed above comes with a third form.

Left of this form: flies to catch with the tongue, dragonflies, a
croak on a leap, a music of its own, a pond's backdrop.

Simon played it on 2026-12-10: super, all of it positive, and had it
merged into `master` with the son's (decision log, that day). From
it:

- **Longer:** by half at the least. It is two stretches of the
  tower's now, about 180 m and 30 rows (`SPELLS.frog.min`), so that
  it still ends on a rest's floor; the son's chase is as it was.
- **The weather takes turns:** it does not rain every time. Rolled as
  the spell is cast: rain, the golden hour, or the tower's own there,
  never the same twice running in a climb (`SPELLS.frog.weather`).
- **The kiss:** no life, and all his hearts. So it was built; it
  stays.
- **The lines:** good for now; the variety is to be kept in the
  forms to come.
- **Which spell when, and how often:** decided at the end, when more
  sub-stages and characters are built. Until then the two take turns
  at every second balcony, as built.

## Built: the son's chase as a flight through the forest (2026-12-10)

`element/son-flight`, on `master` since 2026-12-10 (`web/src/spells.js` SPELLS.at,
SPELLS.son.flight; `level.js` planFlight; `tools/checks/spell.mjs`;
the decision log's entry of that day has the why and the numbers).
Simon played the chase: the son did not get from row to row, and if
that was because he has to boost for every row, then obstacles in
place of the platforms, a platform only now and then, and the boost
endless. Of the first obstacles, the witch's violet thorn hedges: they
do not fit, as if we had had no idea; rather something that grows out
of the trees. So, changed from the section above:

- **A place of its own:** a flight, about 178 m (two stretches, as the
  frog's). The tank does not run down, the rocket is tamer (820 px/s),
  with the flame out he sinks. Something in his way every 6 m: two
  thick boughs full of leaves out of the trunks with a gap between
  them (a bump from below at no heart, a low hop on top, a tip that
  forgives), some with a bramble under them (a heart, from below
  only; none at the beginning, most at the end), and now and then a
  great spider's web between the trees (it holds him, three taps tear
  it, the spider bites who hangs too long). The way through winds, no
  further than he can steer. Every sixth row a floor across the width,
  nothing in the row after it.
- **Where:** only where trees stand all the way up it (`forest`).
- **Which spell when:** a table (`SPELLS.at`): the frog at her second
  balcony (620 m) and her sixth (2960 m), the son at her third
  (1070 m, the last among the trees: his flight is among the birches),
  none at her fourth and fifth. Still to be decided at the end, as
  above. (Decided since, with the squirrel's game: its section,
  below.)
- **The good fairy:** with nothing to stand on, her bubble waits in
  the air under the way through the next thing above.
- **The goal in the picture, the scenes, the end:** as they were.

What this gives the next form: a sub-stage need not be rows to stand
on (`planFlight`: a plan of forms row by row, a way through that the
suns and the bubble follow), the good fairy can bring him back
without a platform (`world.js` fairyAir), a spell can be tied to a
place (`forest`), and the table says who comes where.

## Built: the fairy catches him (2026-12-10)

`element/spell-fairy`, on `master` since 2026-12-10 (`web/src/spells.js`
SPELLS.fairy, Catch; `tools/checks/catch.mjs`; the decision log's last
two entries of that day have the why and the numbers). Simon, asked what her
game could be and given a fourth idea beside the three above: yes,
build "she catches him". Changed from the section above:

- **The spell** is not `poof` but a word of its own, "Sleep!": the
  prince nods off on his pogo stick and bounces on blind. He stays in
  the picture and is what her game is about.
- **Her game:** she flies under him with a cushion on a little cloud;
  steering moves her, he comes down on the cushion and is thrown up
  again, every catch higher than the last. He drifts on in his sleep
  (so she has to keep up: a cushion that waits has lost him at the
  next fall), and where he comes down on it adds to that: in its
  middle on he drifts, ahead further, behind held back or turned.
  So he is aimed through the suns' lane, past the crows.
  A sparkle marks where he will come down. A miss is a heart and her
  bubble; the boost is her wand. No new controls and no card to
  learn but "CATCH HIM".
- **Where:** Rapunzel's fourth balcony (about 1610 m), the sky: it
  needs nothing to stand on. So the table is the frog, the son, the
  fairy at her second, third and fourth. (Her sixth, about 2960 m,
  since the squirrel's game: its section, below.)
- **The end:** the last catch throws him onto her balcony; she
  tickles his nose with the end of her braid, he sneezes and is
  awake. All his hearts, no life, as the kiss.
- **Her looks** are still the scene's drawing: drawing her for play
  (wings in frames) is left.

What this gives the next form: a sub-stage can be played by somebody
who is not the one that climbs (`Catch`: the round's player goes on
by himself, `adrift`, and steering goes to something else); the
camera's hold on him can be a spell's own (`camera.js` offset); and a
spell's word need not be one of her five tricks (`trick: 'sleep'`,
`finale.js` sleepTop).

## Built: the squirrel in the hollow tree (2026-12-10)

`element/spell-squirrel`, on `master` since 2026-12-10
(`web/src/spells.js` SPELLS.squirrel, SPELLS.at; `web/src/hollow.js` Hollow; `player.js`
FIGURES.squirrel, updateRunner; `level.js` planHollow; `finale.js`
ACORN, ACORN_LINES, acornTop, acornBack, squirrelRescue;
`art/hollow.js`; `web/dev/sim.js` leapUp; `tools/checks/squirrel.mjs`;
the decision log's entry of that day has the why and the numbers).
Simon's own idea, as he wrote it down for the build: the trunk a
narrow shaft, the squirrel running up the bark by itself, a tap its
leap to the other wall; on the walls a woodpecker that knocks first
and then puts its beak through the bark, resin, beetles, at the top
the owl; acorns in the middle, taken in the leap; and the story: the
witch turns the prince into an acorn, the squirrel snatches him
("Mine!") and carries him into its tree, and at the top Rapunzel
trades him for a real nut. Built so. What was open in the last
section, and how it is settled for now:

- **The story** is the acorn's, as he wrote it. The witch's word is
  one of her own ("Be an ACORN!", no trick of her five): a big acorn
  with his crown and his moustache sits on the rail. The squirrel,
  the game's own, leaps in from the trees, "Mine!", hugs him and is
  off the balcony with him; while the tower grows it sits on the
  floor with him, then runs for its tree, and the picture goes dark
  into the hollow.
- **The place** is a spell's sub-stage like the others (about 178 m,
  two stretches), but none of its rows is built: the trunk's inside
  is a shaft half as wide as the tower (the chimney's width, and the
  world's walls as there: `world.walls`), drawn over the tower, its
  walls the trunk's wood cut through, with knotholes that show the
  day, bracket fungi and moss, its back dark heartwood that goes by
  a little slower. Only where trees stand all the way up (`forest`,
  as the son's flight).
- **The verb** is the leap's timing. The squirrel runs up a wall by
  itself (390 px/s at the foot, 460 px/s at the top; 300 and 370
  as it was first built), and a press is
  its leap across (0.3 s, keeping nine tenths of its pace): the
  boost's button, a side newly held or a key. Steering does nothing
  else, and the lean and a sliding finger nothing at all. A press in
  the last 0.14 s of a leap is the next leap. Nothing bounces, and
  the picture has its feet lower (300 px over the lower edge), so
  what comes is seen two and a half seconds before.
- **It cannot fall.** What sits on a wall costs a heart and throws
  it across to the other wall; a last heart is a life, and the good
  fairy's bubble waits in the shaft's middle, the boost a leap to
  the wall that is free.
- **What is in its way,** every 430 px at the foot and every 320 px
  at the top, nothing for the first 10 m: stag beetles that walk a
  stretch of the wall up and down (the first four sit still); a
  woodpecker, from an eighth of the way up: its hole in the wall is
  seen from afar, it knocks when the squirrel is 800 px under it,
  0.85 s later its beak is through the wall for 1.5 s, then it draws
  back and knocks again; resin, from a quarter of the way up: it
  holds whoever runs into it until three taps have torn it free, and
  a woodpecker hears the struggle and comes through the wall there
  after 1.8 s; and at the top three owls on stubs, 680 px apart: an
  owl that is awake hoots when it sees the squirrel and flies to the
  wall the squirrel is on when that is 600 px under it, so the leap
  comes after the owl has moved; one of the three is asleep and
  stays where it is.
- **Acorns** hang across the middle in rows of three where a leap
  is due anyway, and now and then between two things on the same
  wall (a leap there and one back): a sun each. A third and two
  thirds of the way up the middle one is a heart if one is missing.
- **The end:** the day falls in through the trunk's broken top, the
  squirrel runs out into it, and the rescue plays at a balcony of
  Rapunzel's of its own: it comes out of the light onto the rail with
  the acorn, she sees the crown ("That crown! My prince?!"), offers a
  walnut ("A big nut for him?"), "Deal!", the nut flies one way and
  the acorn the other, a puff, and it is the prince beside her. All
  his hearts and ten suns, no life, as the kiss. The squirrel says
  goodbye and is off with its nut; the witch scolds ("Beaten by a
  SQUIRREL?!"), the tower grows and the prince climbs on.
- **Which balcony:** her second, about 620 m (Simon's order, below;
  as built it was in no climb, since which spell comes when was his
  to decide at the end). `?at=600&reached=1` is a climb just under
  it; `?at=240&spell=squirrel` casts it at every balcony among the
  trees.
- **The card** says LEAP with the boost's picture until it has leapt
  twice; the HUD's flames are labelled "leap" (they do not run down:
  a leap costs nothing), the lives are squirrels' heads.

By the bots, the spell forced at every balcony among the trees (40
runs each, three lives, to 3000 m), at the pace it has now: every
one gets up every tree, in about 43 s (54 s at the first pace); a
good bold run leaps 27 times and takes 65 acorns a tree and is not
hit, a cautious kid leaps 21 times, takes 40 and is hit 0.33 times
to 100 m of tree (0.04 at the first pace). So the bots do not test
the tree:
they leap on time by the numbers, and the gaps, the paces and the
woodpecker's beat are guesses for the thumb to try.

Simon played it on the branch (2026-12-10): really well done, a
splendid diversion. Two things from it, both built there: the
squirrel squeaks as it leaps (his daughter's idea; four pitches in
turn, `audio.js` leapSqueak), and the trunk's walls and the back of
the hollow, which he found drawn a little lovelessly, are drawn
anew: the wood cut along its length with its bark, its year rings
and a chipped lip, the back in flutes, and over both small pieces
that make the tree somebody's home (a window with curtains, a blue
door, a pantry, the washing, a picture, a young squirrel in its
hole, glowing mushrooms, a bunting, chalk drawings, eyes in a den;
`hollow.js` WALL_BITS, FAR_BITS).

He played that too (2026-12-10): all of it fits so far. Two more
things, both built there: the squirrel was very slow at the
beginning and may well be 30 % faster there (it runs at 390 px/s at
the foot now and 460 px/s at the top, and the woodpecker's knock and
the owls' eyes reach a quarter further down, so that their warnings
come as long beforehand as they did); and the tree had the round's
music, where a funny, quick, squirrel-like one should play: a piece
of its own, the scamper, a galop a third quicker than the round's
with a xylophone (`music.js` `hollow`). The decision log's entry
"The squirrel is faster, and its tree has a music of its own" has
both.

**In the climb, and which spell at which balcony** (2026-12-10).
Asked whether to merge and at which balcony the squirrel should
come, Simon: from the second balcony, the frog at the fourth then,
the son at the sixth, then merge into `master`. The son cannot fly
at her sixth (about 2960 m): his flight is through the trees'
boughs, and it is cast only where trees stand all the way up it
(`forest`; the trees end at 1605 m), so the table would have cast
nothing there and the son would have been out of the climb. Put to
him so, with the choice of leaving the son where he was and giving
the fairy the sixth, or leaving the fairy out: the son stays at her
third, the fairy has her sixth. So the table (`SPELLS.at`) is

| her balcony | about | the spell |
| --- | --- | --- |
| first | 260 m | none |
| second | 620 m | the squirrel in its hollow tree |
| third | 1070 m | the son's flight through the forest |
| fourth | 1610 m | the frog and Rapunzel's kiss |
| fifth | 2240 m | none |
| sixth | 2960 m | sleep, and the good fairy catches him |

and beyond it every third balcony, the frog's (`every`, `order`), as
before. Nothing of a game is changed by its new place: the frog's
rows above the trees are clouds with lily pads (as they were at
2960 m), the fairy's game has the night sky about it. One thing was
mended on the way: where a weather sets in over a sky that shows
(the frog's rain or golden hour at 1610 m, the first balcony above
the trees), the sky was black for the seconds of the fade
(`weather.js` sky; the decision log has it). By the bots as played
(three lives, doors open, to 3000 m, 40 runs; the old table and the
new) nobody gets less far: a good bold run at the cap both times
(39 runs of 40), a good cautious one 2666 m, then 2695 m, a bold
kid 495 m and a cautious kid 575 m both times. A third of the kids'
runs reach her second balcony, and there they meet the squirrel
now, where they met the frog: 13 trees each in 40 runs, every one
climbed, and in all their spells no life lost (with the old table
the good fairy gave one back three times to the bold kids and twice
to the cautious ones).

What this gives the next form: a sub-stage need not be the tower at
all (`Hollow`: a place drawn over it, with walls of its own, nothing
of the tower's built or met meanwhile), a figure need not jump
(`FIGURES.squirrel`, a runner: `player.js` updateRunner), and a
creature of the game can be the one who is played.

## More games: the ideas of 2026-12-10, and the squirrel next

Simon, with the fairy's game merged: what other small games or tasks
could come in, for variety? His own thoughts with it: the chimney is
still there; playing a squirrel, perhaps inside a tree; perhaps even
playing the witch; or something else altogether. And he asked which
ideas there are. What was put to him is written down here so that
none of it is lost, with a note in brackets here and there on what
it could stand on. **His answer: the squirrel in the tree comes
first.** Nothing else of this section is decided, and nothing of it
is built: it is a pool to draw from.

### What makes one worth building

- **A verb of its own.** Every game has the same two inputs (steer,
  and the boost's button), and each one built so far gives the thumb
  something else to do with them: the frog **pulls** himself up (the
  tongue), the son **flies** (hold to rise, let go to sink), the fairy
  **catches** (the player steers what he comes down on, not him). A
  new one is worth its work when it brings another verb and not only
  another look.
- **Another tension.** Care (the frog), dodging (the son), keeping up
  (the fairy) are there. Not there yet: hurry, timing, and a romp in
  which nothing can go wrong.
- **Where it can stand.** The son's flight needs trees (up to 1605 m),
  the fairy's needs nothing to stand on. The sky above the trees is
  where variety is missing most (`STATUS.md`, the journey): of her
  balconies up there (about 1610, 2240, 2960, 3770 m) the fairy has
  the first and the frog's second turn the third.

### Simon's three, and what could be made of each

- **The squirrel in the hollow tree: run and leap. Chosen, and built
  since (the section before this one).**
  The trunk's inside is a narrow shaft (the chimney's is there:
  `chimney.js`, half as wide as the tower, walls that stop him). The
  squirrel runs up the bark by itself, as the pogo bounces by itself;
  a tap is its leap across to the other wall, where it runs on. What
  is in its way sits on the walls and is leapt past: a woodpecker
  that knocks first and then puts its beak through the bark, resin
  that holds, beetles, and near the top the owl. Acorns hang in the
  middle and are taken in the leap. So its verb is the leap's timing,
  and its rhythm is another one again: nothing bounces.
  The story put to him: the witch turns the prince into an **acorn**;
  the squirrel, the game's own with the acorn in its paws, snatches
  him ("Mine!") and carries him into its tree; at the top it comes
  out by Rapunzel's balcony, and she trades it a real nut for him.
  The creature that was in his way is the one who helps. (The other
  way: the prince himself is the squirrel. Simon's words were "one
  plays the squirrel then, or something like it".)
  Open, to be settled as it is built (his where marked): the story,
  acorn or squirrel (his); what steering does when the tap is the
  leap (nothing, or which wall a leap makes for, or how high it
  goes); whether the tap is the boost's button or anywhere; what a
  hit and a miss are (a heart; whether it can fall at all, clinging
  as it does); the way in (a knothole in the trunk beside her
  balcony, in the scene) and out (a knothole at the height of the
  spell's own balcony); how long (the others are about 178 m and a
  minute); the inside's looks, which are all new art (the wood's
  rings and grain, knotholes with daylight, mushrooms, the squirrel
  in frames that run and leap; the art's start is at 87 MB of 100);
  and at which of her balconies it comes. Trees stand at her first
  three (about 260, 620, 1070 m); the frog has the second, the son
  the third, and the first was to be met plainly once. Which spell
  comes when is decided at the end (his word of 2026-12-10), so for
  the build a helper is enough, as the others have one (it would be
  `?at=240&spell=squirrel`; there is none yet).
- **The chimney: flee.** Played as it is, the chimney had no tension
  (and as Lord Springalot's part it was no fun, above). The answer
  put to him: the witch shrinks him, sweeps him into the fireplace
  and **lights the fire under him**. The smoke rises, and he has to
  keep ahead of it with his short quick hops. He comes out of
  Rapunzel's own fireplace, black with soot. Its verb is hurry, which
  no game has yet. (Sparks could come up first, so that it is seen
  coming. A cauldron that boils over in the potion room, the brew
  rising, would be the same game in another room.)
- **Playing the witch: the world upside down.** Her spell rebounds
  and the two **swap bodies**. The player flies up as "the witch" on
  her broom: her crows and guards greet her and do not bite, and
  Rapunzel's side defends itself instead (flowerpots, doves). Below,
  the witch curses in the prince's body on the pogo stick; at the top
  Rapunzel knows him by his hobby horse. As
  a gag it is the strongest of all of them. As a game it is a flight
  again, which the son has, so it wants to come late and seldom,
  and to live on the reversal (what bit him for 2000 m now bows).
  It is kin to the witch's misfire above.

### Four more that were put to him

- **Rapunzel hauls him up: swing.** The witch ties him up as a
  parcel; Rapunzel lets her braid down and hauls him up hand over
  hand. He hangs on the braid's end and the player swings it as a
  pendulum, to take suns and to keep clear of the crows. The braid
  is the game's picture and no
  game's rule yet, and Rapunzel does something herself for once. It
  needs nothing to stand on, so it fits the sky. Recommended as the
  one after the squirrel.
- **The giant: trample.** The spell goes wrong and he is huge.
  Branches break under him, creatures flee, nothing hurts him, but he
  cannot stay anywhere, since what he lands on gives way. Short and
  easy, a romp; "You don't fit on my balcony!". Cheap to build (the
  prince drawn big, `g.scaleSince`; the tower's rows as they are).
  It is the stone's rule (above) with a merrier face, and the tiny
  prince's opposite.
- **The moon leap.** A curse and no form: he is as light as a
  feather, and climbs in long slow arcs from star to star. Next to
  free (the feather's fall is there; stars to land on would be new)
  and made for the night sky above 2250 m.
- **Small tasks in the plain tower, no spell.** They cost little and
  fill the stretches between the big pieces. A **race** against the
  witch's apprentice to the next balcony (she is there, and bumbles
  into trunks). **Rapunzel's wishes**: she asks him to bring
  something up, and a hit makes him drop it (it could tumble down a
  few metres, a magpie after it). A **staircase of wild geese** in
  the sky, a wedge to climb by pogo from back to back (noted before,
  `STATUS.md`, the flow's ideas).

### The order recommended, and his answer

1. The squirrel in the hollow tree: his own idea, a rhythm unlike
   the others, and it belongs to the forest.
2. Rapunzel hauls him up, for the sky.
3. Rapunzel's wishes as a small piece in between.
4. The chimney with its fire, the giant and the swapped bodies later.

Simon: it begins with the squirrel in the tree (built since, the
section before this one). Of the rest he said nothing yet.

### Thought of beside these, and not put to him

Kept so that they need not be thought of twice; none is recommended
over the ones above.

- **A ghost** ("Boo!"): he floats up through branches and walls, the
  creatures flee from him, and light is what hurts (lanterns, the
  strings of lights, lit windows: `g.dark`, `g.lamp` are there). A
  third game that floats, so behind the others.
- **The witch's bubble as a ride:** he floats up in it and a tap
  blows it along. The son's flight again.
- **A flea:** hold to wind up, let go to leap, very far. A charged
  jump is a verb nobody has; where a flea would live (the witch's
  cat) is the open part.
- **From flower to flower:** something that holds him, swings its
  aim to and fro and throws him on a tap (the greenhouse's plants,
  bells, the gargoyles). Timing with one button.
- **The bells' tune** in the belfry, landed on in the right order.
  It hangs on the sound, which many play without (as the fairy's
  dance did).
- **A double:** a shadow prince who mirrors his steering, both to be
  brought up. Likely unfair on a phone, as topsy-turvy is.
- **Rapunzel fishes:** she lowers her braid's end and the player
  steers it to hook him. The swing above is the better use of the
  braid.
