# Plan: the witch's spells (a stretch as someone else)

An idea, written down so that it is not lost (Simon, 2026-12-09). Nothing
of it is built; what is decided and what is his to say is marked.

## Simon's idea

Watching the witch turn the prince into a frog at Rapunzel's balcony on
the way (`finale.js` `again`, the trick `frog`): take that up as an
element of the endless climb. Now and then the witch's spell does not
wear off on the floor under the balcony: he stays changed for a short
while and has to climb the next stretch as somebody else, Lord
Springalot, perhaps the good fairy, perhaps the frog. For the frog,
Rapunzel kisses him at the end and he is the prince again. The jump's
geometry may want a look for it; or the frog is a very big one, so that
the geometry can stay as it is.

## The frame (proposed)

- **When.** At Rapunzel's balcony on the way (`FLOW.top`): the witch's
  trick there is the spell, and its form is the next stretch's climber.
  Not at the first balcony (260 m): the player meets the loop plainly
  once. From the second (620 m) on, a spell at every other balcony, or
  at each one, the plain trick between (his to say).
- **How long.** One stretch of the flow: from the floor under the
  balcony to the next rest's floor, 75 to 90 m. The stretch is an arc as
  ever (quiet beginning, peak, rest): the quiet beginning is where the
  new form is learned.
- **The end.** The rest's floor breaks the spell, each form in its own
  way (below), with a puff, a chime and the prince as he was. The rest's
  gift is there as always.
- **Hearts, lives, the fairy.** The form has his hearts and his lives.
  A fall or a last heart in the stretch: the good fairy brings him back
  as he is, in the form, and the stretch goes on.
- **Doors.** The balcony has no door near it (`visits.mjs`), and the
  stretch after it is outside. A door in the spell's stretch is left
  out, so a room is never entered as a frog (a room is a stretch of its
  own, the two would overlap).
- **Seen first.** The HUD's lives show the form's head while it lasts;
  the first time a form comes, a card of `tips.js` says what it does
  (FROG: TONGUE, and so on), time standing still as for the boost.
- **Measured.** Each form is a figure in `player.js` `FIGURES` and a
  climber the simulator knows (the twelfth argument, as `lord` is now),
  so the stretch is measured by bots before it is played.

## The geometry

What a row of the tower can be reached by is the jump's speed and
gravity, not the climber's size: `FIGURES` scales the push (`jump`),
and the rows are laid for the prince's (`jump: 1`, an apex of about
6.5 m). So a small frog with the prince's jump reaches every row the
prince does, and no giant frog is needed. What size does change: the
body's width on a landing (`bodyW`; the forgiving edge's 16 px helps),
and how big a target he is for what bites. A form with a lower jump
(Lord Springalot's kid hop, `KID_JUMP` 0.68, an apex of 3 m) would need
rows laid for it: not for a stretch of the endless tower.

Recommendation: every form keeps `jump: 1`. The frog drawn about as big
as Lord Springalot (some 20 x 18 art px, the finale's frog is 14 x 12),
wide when it sits, which lands well and reads at the phone's size. A
very big frog stays a fallback if a small one does not read.

## The forms

### The frog (Simon's)

- **The spell.** The balcony's trick `frog` as it is, only the frog
  does not hop back into the prince on the floor.
- **How it climbs.** It leaps by itself, as the pogo bounces, but sits
  a beat longer on every landing (a frog's crouch: 0.25 s more), so the
  rhythm is another. Its boost is its **tongue**: it flicks up to the
  nearest thing above in the direction it faces (within some 3 m) and
  pulls the frog up to it, three charges as ever. On the way the tongue
  takes a sun it touches. A pogo on a creature is a frog landing on it.
- **The end: Rapunzel's kiss.** Two ways, his to choose:
  1. She is at a window of the wall beside the rest's floor (she ran
     down the stairs inside: "I ran all the way down!"); the frog hops
     to her, a kiss, hearts, poof, the prince. What Simon described.
  2. She blows the kiss from her balcony and it comes down the braid as
     a pink heart in a bubble; he catches it on the floor. No new
     scene, cheaper.
  Recommendation: the window. It is the fairy tale's moment, and the
  wall has windows already (`art/tower.js`).
- **New art:** the frog in its poses (sit, leap, tongue, hurt, X eyes),
  the tongue, Rapunzel at a window. Sounds: a croak on the leap, the
  tongue's flick, the kiss.

### Lord Springalot (the son to the rescue)

- **The spell.** The balcony's trick `bubble`: only the bubble does not
  set the prince down; it floats up and hangs over the stretch's rest,
  dad inside, knocking on its wall.
- **How he climbs.** As he does now (`FIGURES.lord`): the prince's
  jump, the rocket for the boost (held). Nothing new to tune.
- **The end.** He reaches the bubble over the rest's floor and pops it;
  father and son on the floor, a high five, the son goes home (down the
  braid on his rocket, the wrong way round, a gag).
- **Why first.** Everything is there: the figure, the art, the rocket,
  the simulator's climber. It is also a debut: he is to be unlocked
  some day, and this is where a player meets him.

### Lady Sparkalot, the good fairy

- **The spell.** The trick `poof`: the prince is gone in a puff of
  smoke and does not come out of another. The fairy, who brings his
  lives anyway, goes up to find him.
- **How she climbs.** She hops on branches as he does (`jump: 1`), but
  comes down as the feather does (`FEATHER_GRAVITY`), her wings beating.
  Her boost is her **wand**: a spark that turns the creature it hits
  into something harmless for a moment (a flower, a butterfly), and
  carries her up as a boost does.
- **The end.** The prince sits in a puff of smoke over the rest's
  floor, grumpy and sooty; a touch of her wand and he is himself.
- **Open:** her looks are the scene's first drawing (`STATUS.md`, How
  it began); she would want to be drawn for play, about Lord
  Springalot's size.

## More ideas (from this session)

Each with its own rule, so a spell is a new way to play and not only a
new look. The last two are cheap but may annoy.

- **Stone** (the trick `bolt`, "Turn to stone!"): a statue on a pogo.
  Nothing hurts him (stone), but what he lands on crumbles under him,
  every branch, so he must keep moving; he falls a little faster. The
  rule turned round: safe from the creatures, never safe to stand. The
  end: the rain or the rest's lantern softens him, cracks, and out he
  hops.
- **Tiny** (the trick `shove`, "Shrink!"): the prince at half his size,
  the same jump. A smaller target (easier to slip between), but a pogo
  on anything bigger than a squirrel only bounces him off without
  beating it. The end: he eats a cake on the rest's floor ("Eat me").
- **A mouse, inside only:** for a room with the witch's cat, who hunts
  him for once. Needs a lower jump and rows of its own, so for a room
  laid for it, not for a stretch outside.
- **Topsy-turvy** (a curse, not a form): left and right swapped for a
  stretch, the picture with a green tint. A classic and nearly free;
  may feel unfair on a phone. Only if play says it is fun.
- **A form's look for the witch:** at the sixth balcony she misfires
  and turns herself into a frog for the scene (Rapunzel laughs). For
  the scene only, nothing to play.

Around all of them:

- **Each trick its form:** bubble the son, frog the frog, poof the
  fairy, bolt the stone, shove the tiny prince. The order of her tricks
  (`ORDER` in `finale.js`) is then the order of the spells.
- **A spell's own music:** the dash's way of four bars that go round,
  one per form (a croaking bassoon for the frog, the rocket's brass for
  the son, a celesta for the fairy).
- **Stats:** metres climbed as each form; the frog's crown on the
  stats' board for a stretch as a frog without a hit.
- **The landing page and the social pictures:** the frog with a crown
  is a good picture.

## The order to build in (recommended)

1. **Lord Springalot after the bubble.** The frame (a stretch as
   someone else, the HUD, the card, the fairy, the end on the rest's
   floor) is built with a figure that exists, so only the frame is
   new. A branch `element/spell-son`.
2. **The frog and Rapunzel's kiss.** New art, the tongue, the kiss at a
   window. `element/spell-frog`.
3. **The fairy**, once her looks are decided. Then stone and tiny, if
   the first three are fun.

## His to say

- At every balcony from the second on, or at every other one?
- The frog's end: Rapunzel at a window, or the kiss down the braid?
- Small frog with the prince's jump (recommended) or a very big one?
- Which of the other forms are worth a branch.
