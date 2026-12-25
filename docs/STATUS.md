# Where we are

A handoff for whoever picks the work up, a new chat mostly: what is on
`master`, what is open, what nobody has tried yet. Short on purpose, and
loaded into every session: keep it under about 15,000 characters
(`CLAUDE.md`, Working with Simon). The why of everything is in
`docs/DESIGN.md` (the catalogue of elements in section 7, the numbers in
section 10, the decision log in section 12, newest last); this page as
it stood until 2026-12-14, with every merge told at length, is
`docs/STATUS-archive.md`. Bring this page up to date with every merge
into `master`: two or three lines under "On master", and the "Open"
points moved.

As of 2026-12-25, `master` at "Merge gameplay/legs-and-doors": the
table of levels (`claude/youthful-faraday-7vrbc1`) and the legs laid
on it are live.

## The game

Sir Bouncealot, a prince on a pogo stick, climbs Rapunzel's tower by her
braid: he bounces by himself, the player steers and boosts. Three
hearts, enemies to stomp or dodge, power-ups in soap bubbles, suns to
collect. The game is the endless climb, and it is the one mode. It
builds up level by level, a level ending at Rapunzel's balcony
(`web/src/journey.js`, one table): the first, the lawn to 75 m, is
the steering's (nobody, suns only, bare bricks, bare trunks, no
boost, and a fall costs no life); on her first balcony she gives
the boost (a landing gives none back: a lantern fills it, one to a
section, on its rest's floor; she does, the good fairy, and a head
pays), and from there every stretch of 90 m brings one new
creature and one new thing (the crow, the spider, the squirrel, the
magpie and the witch, the bat, a door, the wisp, the hedgehog, the
imp, the flock, the window guard, the gargoyle, the guard), the
wall's materials and the forest's air one at a time: seven levels
in the forest up to about 3000 m, then the birches, the trees' end at
about 3900 m, the evening and the night sky. A stretch is a wave (a
quiet beginning, a peak, a rest with a floor and a gift). A level is
a leg: from level 3 on a door stands over a rest's floor and cannot
be passed (one in level 3, at 347 m, two a level from level 4, more
above the forest); it leads into a room, one of ten, which ends with
a door out, and what is inside comes on top, the climb outside
waiting meanwhile. At her balcony she fills his hearts and gives a
life, the witch gets him off it and makes the tower higher, and he
climbs on. From her third balcony on (489 m) the witch's trick does
not wear off, and a sub-stage of its own leads up to a balcony of
Rapunzel's, four games in turn: she makes an acorn of him, and a
squirrel snatches him and carries him up the inside of its hollow
tree, a leap from wall to wall at a tap, until Rapunzel trades a nut
for him; his son Lord Springalot flies on his rocket through the
forest's boughs after the bubble that floats away with the prince;
the prince climbs as a frog, whose boost is his tongue, up to her
kiss; he bounces on asleep and the player steers the good fairy
under him with a cushion, catch after catch, until Rapunzel tickles
him awake.
Three lives: a fall or a last heart costs one, and the good fairy, Lady
Sparkalot, brings him back in a bubble, time standing still until he
boosts. The endless tower has rules of its own for flow (who is met when
and how many, every danger seen first, whoever bites beaten from above,
chains of pogos). A first climb is taught by cards that pop up in the
round as it comes (steer, boost, boost through enemies, bounce on
enemies), the picture climbing as always. The towers are out of the
menu and kept in the code (`stages.js` TOWERS; `?stages=1` or the key T
has them for a visit): seven, each a row of stages up to her balcony
with a finale, each higher than the last, three lives in each; their
stages still have the old rules, and the first tower's lower part is
the first tutorial, laid by hand, where the game waits until a thing is
done. The title is a small sign with PLAY, over it his best height once
he has one and no word for a mode, which leads to the endless climb's
screen: a picture of the tower with her balconies on the way,
the weather to choose, his best and how often he reached her in one
climb, and CLIMB. STATS
shows what he has done in all his rounds, STORY tells how the game began
(a device's first start tells it too). A device with a touch screen is
asked once, at a start before the title, how it wants to steer: a scene
on a lawn with nothing on it where each way and the boost are tried. A
splash is up while the game starts. Music plays under all of it, a piece
for each place and for what happens. Live at <https://www.bouncealot.de> (landing page at `/`, the
game at `/play/`). The iOS shell around the same `web/` folder runs on
Simon's iPhone Air from the checkout; nothing is on TestFlight yet.

## Next: the way to 1.0

`docs/plans/launch.md` is the plan, with a handoff for every branch
(goal, what is decided, Simon's questions first, where, what to
measure and check, when it is done, a prompt to start with). Decided
(2026-12-14): paid once at 0.99 EUR, no in-app purchases, no ads, no
paywall; the towers stay out of 1.0, their code kept; the suns are
only to be collected. The order: `release/first-minute`,
~~`gameplay/three-lives`~~ and ~~`gameplay/fall-line`~~ (merged,
2026-12-14), ~~`gameplay/late-climb`~~ and ~~`element/hints-complete`~~
(merged, 2026-12-15; a good climb about 3000 m, Simon's choice),
`element/wall-growth`, ~~`element/game-center`~~ (merged, 2026-12-14;
left on Simon's Mac: App Store Connect, `xcodegen generate`, a build,
the sandbox, `docs/plans/game-center.md`),
`element/german`, then a week on devices and TestFlight.

## On master, newest first

One line each; the whole entry is in `docs/STATUS-archive.md` and the
decision log under its date.

- **The table of levels, and the legs on it** (merged 2026-12-25,
  `gameplay/legs-and-doors`, built 2026-12-17; it holds
  `claude/youthful-faraday-7vrbc1`; all in the decision log).
  `journey.js` `JOURNEY.woods` and `from` say what comes when.
  Level 1 cannot be lost and has no boost (`world.js` freeFall, hasBoost). Simon's word,
  played: a landing gives no boost (`FLOW.refill` 0), nothing out of
  the picture holds him (`FALL_LINE.lip` 0). A level is a leg
  (`FLOW.legs`, a row's `door`): doors that cannot be passed, rooms
  and the witch's games (one at every balcony from her third) on
  top of the table (`outAt`), a climb's first rooms gentler
  (`ease`); `?legs=0` is the table alone. Simon played it
  (2026-12-21) and it was changed: one lantern to a section, on its
  rest's floor (`FLOW.lantern`); creatures to 100 m (`journey.js` `n`)
  raised three times, 14 by 700 m now, the witch from 370 m; a room as full as its level outside
  (`FLOW.visit.crowd`); and, his choice, the witch's games a quarter
  harder each in a climb (`SPELLS.harder`, `?hard=1`). Measured
  (`tools/census.mjs`, three lives): the cautious kid 464 m, no life
  lost in level 1, 93 % at her second balcony; the good bold bot
  about 2300 m in 9 minutes.
- **The quiet start kept in the app** (2026-12-15,
  `fix/quiet-start-after-story`): check the app's path too
  (`?story=1`).
- **The boost a quarter a landing** (`gameplay/boost-quarter`), **the
  slow build** (`gameplay/slow-build`; 2026-12-15, both replaced by
  the table).
- **The imp's flask hits only on its way down** (2026-12-15,
  `gameplay/imp-flask`): `IMP.armed` 0.18 to 0.6 s, dull until then,
  glowing after.
- **A first climb tells all its cards, and FALLING? BOOST!**
  (2026-12-15, `element/hints-complete`, B4): a fifth card at the
  first fall with a charge; a crow and a squirrel laid while BOOST
  THROUGH and BOUNCE ON are due (`TIPS.lay`). `?tutorial=1`.
- **The late climb: chains of heads pay the boost back**
  (2026-12-15, `gameplay/late-climb`): a pogo 0.5, from the second
  link 1 more, the third link fills the boost ("Chain x3 Boost
  full!"), a boost-punch pays nothing back (`FLOW.chain`).

- **Game Center** (2026-12-14, `element/game-center`, B1): two
  leaderboards and fifteen achievements from the save and the stats
  (`gamecenter.js`; the shell `ios/App/GameCenter.swift`), a golden
  cup on the stats' screen; `docs/plans/game-center.md`.
- **What is out of the picture does not hold him** (2026-12-14,
  `gameplay/fall-line`, A11): only a lip of 24 px under the picture's
  edge still holds him (`config.js` FALL_LINE). A bounce in place
  takes what he left out of the picture: see "Open".
- **At most three lives, a life from Rapunzel only for full hearts**
  (2026-12-14, `gameplay/three-lives`, A10): `FLOW.top.lives` 3,
  `full`; with a heart missing she fills his hearts and nothing more.
- 2026-12-10 to 14 (in `docs/STATUS-archive.md`): the way to 1.0
  planned, the squirrel's hollow tree, the fairy's catch, the son's
  flight.
- 2026-12-04 to 10 (in `docs/STATUS-archive.md`): the witch's spells
  (frog, son), the controls chosen and tried, one mode (the endless
  climb), the journey's twelve woods, waves, rooms, Rapunzel on the
  way, the hints as cards, the flow, the good fairy and the lives.
- Before that, 2026-12-02 to 04 (in `docs/STATUS-archive.md`): the
  music, the first tower's lessons, the splash and how it began, the
  sounds gone through, the ribbons as a safety net, the prince's hobby
  horse, old stone, grass and bark worn, the game tidied up.
- Before that (in `docs/STATUS-archive.md`): eleven new enemies,
  Christmas, the towers and their finale, the title and the towers'
  screen, the stats, the rooms above the belfry, the tower's wall, the
  dark wood (in no round), the tower's foot, Lord Springalot, the
  chimney (hidden), the HUD in pixels, weather, settings, the opening
  story, performance, the stages.

## Open

Beyond the plan for 1.0 (above). Each point's whole text is in
`docs/STATUS-archive.md`, "Open", under the same name.

- **The table of levels and the legs are Simon's to play**: is
  level 1 short enough and is "no boost yet" clear; the
  scene at her first balcony (three flames, "The boost is yours!");
  is one new thing a stretch the right pace; the wall and the trunks
  bare at first; does the door over the floor read as the way on
  (347 m); a game at every balcony from her third, too many? **Built
  on his word of 2026-12-21, not played:** one lantern to a section
  (enough?), more creatures (after his second round to 1000 m,
  "too few, dull": raised twice more; enough now, too many?
  From level 5 on the rolls, not the table, cap them at 12 to 15),
  rooms as full as their level, the games harder (the squirrel's
  second tree too fast?). A good climb is about
  2300 m by the bots, not 3000 m: the table's `n` is the number.
  `docs/plans/legs.md`. Do not call the start "prologue" to him.
- **`gameplay/upper-density`** (2026-12-25, not merged): from level
  5 on the cast is rolled oftener (`FLOW.rolls`), 14 to 19 to 100 m
  there for 12 to 15; a good bot about 2000 m. Simon's to play.
- **`gameplay/endless-progression`** (2026-12-11, not merged, built
  anew as the levels and the legs; its harder games taken over):
  only it has great webs in the plain tower and three woods with
  their weather for certain. His to say whether to take one over.
- **Not played since built**, Simon's to say after playing: the
  chain's "Boost full!" (the bots did not turn to heads: is it worth
  going for?); the fall card's moment
  and the laid crow and squirrel (pushed on him?); the flask's glow as
  it turns, and bouncing up through it unhurt; the
  squirrel's faster pace and its music; the fairy's game with the
  drift; the son's flight; the frog above the trees; the controls'
  scene's words and place; the hints (time standing still three
  times, the cards' words); the rooms (inhabited enough, length);
  Rapunzel on the way (a life only for full hearts now: is it clear
  on the phone why there was none?); the waves (a heart at every
  rest).
- **Known and left:** the frog, the son and the fairy have no music
  of their own; the stats count the four spells' games and the most
  in a climb (for Game Center) but do not show them;
  above the trees only the frog and the fairy, in turn; the sky
  above the trees short on variety; the son only where trees stand; the
  weather's sky by day darker than its table means (kept on
  purpose); the gift's row can lie over the roof's flag; the good
  fairy's bubble cut by a few px at the cushion's edge.
- **The towers** (out of the menu, out of 1.0): old rules, tuning
  put off.
- **The simulator does not know the wind:** storms are not in any
  number; to switch on in `web/dev/sim.js` and measure.
- **Performance:** the sprites' canvases are 89 MB at the start, the
  budget raised to 100 MB on purpose (`atlas.mjs`); to slim (draw at
  art size from the start); only the iPhone Air was played and
  measured.
- **The fall line is Simon's rule** (2026-12-15, played): what is
  out of the picture holds nobody, the thing he just left included;
  do not soften it again.
- **The element checks are of the climb as it was** (heights):
  not brought up to date; `tools/checks/README.md` says which fail
  for what.
- **Checks that fail without a fault being known:** `wisp.mjs` at its
  count (every run); `lessons.mjs` at the ring about the crow (often);
  `magpie.mjs` by her nest, `rapunzel.mjs` at a lantern above her
  balcony (A9 of the plan), `stages.mjs`, `tips.mjs`, `gates.mjs`,
  `catch.mjs` now and then. A check that builds the tower ahead of a
  prince who is not there opens the game with `?rapunzel=0`.
- **Smaller things:** the dark wood too dark for a round; the braid
  plaited (`element/braid`, not merged, Simon liked it less); the
  stats cannot be set back; the sounds' levels a first setting;
  Christmas's sprites per frame not read on a phone; Lord Springalot
  not choosable; the chimney's figure to be somebody else; the
  landing page's tower without its foot; the worn look not on
  balconies, windows and gates.
- **Ideas noted:** a life for every 100 suns; wild geese as a chain's
  staircase in the sky; his best height as a band on the wall; a
  life won back; more games for the witch's spells
  (`docs/plans/transformations.md`); a second tower; Android.

## Not tried, or only by eye

Nothing here can be played on a phone or heard. Each element's own
list of what was only seen in still pictures and what to look at is
in `docs/STATUS-archive.md`, "Not tried, or only by eye". In short:

- Seen here in still pictures of a headless browser only, and
  measured with the bots: everything built since the towers. Simon
  played on the phone: the frog (first version), the squirrel (twice,
  before its pace and music), the fairy (before the drift), the son's
  first chase, the flow, the waves, the rooms, Rapunzel on the way,
  the towers and the finale, Lord Springalot's rocket, the wall's
  first steps, the weather and the settings.
- Never heard here: every sound and every note of music; Simon has
  heard renderings and some of it in the game.
- Never compiled, never on a device: Game Center (Swift written on
  Linux, the project file edited by hand: `xcodegen generate` first;
  the sign-in kept off the game, the cup, the banners over the HUD).
- Never on a device: tilt in the controls' scene (the browser's
  prompt on an iPhone); "sound in silent mode" against another app's
  music; the stats kept after the app is closed; frame times with
  Christmas, snow, the lantern wood, a storm; any phone but the iPhone
  Air.
