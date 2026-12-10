# Plan: the witch's spells (a climb as somebody else)

An idea, written down so that it is not lost (Simon, 2026-12-09). Its
first two steps are built and on `master` since 2026-12-10 (the frame,
and Lord Springalot after the bubble, `element/spell-son`; the frog and
Rapunzel's kiss, `element/spell-frog`; "Built", below); the son's
chase is a flight through the forest since `element/son-flight`, and
the good fairy has her game, she catches him, since
`element/spell-fairy`, both merged that day too (the last two
sections); the rest is a plan, and what is decided and what is his to
say is marked.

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
  above.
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
  fairy at her second, third and fourth.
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
