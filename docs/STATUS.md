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

As of 2026-12-15, `master` at "Merge gameplay/imp-flask" (after
"Merge element/hints-complete" and "Merge gameplay/late-climb", merged
together for Simon to play them at once; before them "Merge
element/game-center").

## The game

Sir Bouncealot, a prince on a pogo stick, climbs Rapunzel's tower by her
braid: he bounces by himself, the player steers and boosts. Three
hearts, enemies to stomp or dodge, power-ups in soap bubbles, suns to
collect. The game is the endless climb, and it is the one mode. It
starts on the lawn; a stretch of it is a wave (a quiet beginning, a
peak, a rest with a floor and a gift); its first 1080 m are a journey
through twelve woods of 90 m, each with its own light, trees, creatures
and weather, in three chapters that end at Rapunzel's first three
balconies, and above them come the birches, the trees' end at 1605 m,
the evening and the night sky; a door in the wall leads into a room,
one of ten, which ends with a door out (the doors are always open); and
Rapunzel's balcony comes on the way again and again,
further apart each time: she fills his hearts and gives a life, the
witch gets him off it and makes the tower higher, and he climbs on.
At four of the first six her trick does not wear off, and a
sub-stage of its own leads up to a balcony of Rapunzel's: at
her second the witch makes an acorn of him, and a squirrel snatches
him and carries him up the inside of its hollow tree, a leap from
wall to wall at a tap, until Rapunzel trades a nut for him; at her
third, the last among the trees, his son Lord Springalot flies on
his rocket through the forest's boughs after the bubble that floats
away with the prince; at her fourth, the first above the trees, the
prince climbs as a frog, whose boost is his tongue, up to her kiss;
at her sixth, under the night sky, he bounces on asleep and the
player steers the good fairy under him with a cushion, catch after
catch, until Rapunzel tickles him awake.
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

- **The imp's flask hits only on its way down** (2026-12-15,
  `gameplay/imp-flask`): `IMP.armed` 0.18 to 0.6 s, dull until then,
  glowing after; most hits had been the prince bouncing up into a
  flask passing over him. Good bold bots 30 % to 18 % of flasks hit.
- **A first climb tells all its cards, and FALLING? BOOST!**
  (2026-12-15, `element/hints-complete`, B4): a fifth card at the
  first fall with a charge and nothing under him; a crow and a
  squirrel laid while BOOST THROUGH and BOUNCE ON are due (`TIPS.lay`,
  `level.js` layTip). All four told in 36 to 37 of 40 first climbs of
  the beginner's bot (21 before). `?tutorial=1`.
- **The late climb: the boost scarce, chains of heads pay it back**
  (2026-12-15, `gameplay/late-climb`): a landing's charge 0.5 to
  500 m, 0.3 at 3000 m, 0.15 at 4000 m (`FLOW.refill`); a pogo 0.5,
  from the second link 1 more, the third link fills the boost ("Chain
  x3 Boost full!"), a boost-punch pays nothing back (`FLOW.chain`);
  beyond her sixth balcony a game at each, the frog's and the fairy's
  in turn (`SPELLS`). Good bold median 3402 to about 2950 m, the kids
  as before.

- **Game Center** (2026-12-14, `element/game-center`, B1): two
  leaderboards and fifteen achievements, worked out from the save and
  the stats (`gamecenter.js`; the shell `ios/App/GameCenter.swift`;
  bridge `gc.score`, `gc.achieve`, `gc.open`), a golden cup on the
  stats' screen in the app; the IDs, names and images
  (`docs/gamecenter/achievements/`, `tools/achievements.mjs`) in
  `docs/plans/game-center.md`. A browser unchanged (`identity.sh`).
- **What is out of the picture does not hold him** (2026-12-14,
  `gameplay/fall-line`, A11): only a lip of 24 px under the picture's
  edge still holds him (`config.js` FALL_LINE); the baselines set anew
  (outside good 1403 to 1323 m median). Open: a bounce in place now
  takes what he left out of the picture, so coming back down on it is
  a fall (Simon's to decide; `spell.mjs` and `tips.mjs` fail for it).
- **At most three lives, a life from Rapunzel only for full hearts**
  (2026-12-14, `gameplay/three-lives`, A10): `FLOW.top.lives` 3,
  `full`; with a heart missing she fills his hearts and nothing more.
  Good bold at the cap 39 then 28 of 40 runs to 3000 m.
- **Docs: the way to 1.0, and this page slimmed** (2026-12-14;
  `docs/launch-readiness`, `docs/slim-handoff`).
- **The squirrel in the hollow tree, and which spell at which balcony**
  (2026-12-10, `element/spell-squirrel`): at her second balcony the
  prince is an acorn, the squirrel is played up its hollow tree, a leap
  from wall to wall at a tap. A climb: the squirrel at her second
  balcony, the son at her third, the frog at her fourth, the fairy at
  her sixth (`SPELLS.at`). `?at=600&reached=1`.
- **The fairy's game: sleep, and she catches him** (2026-12-10,
  `element/spell-fairy`): the prince asleep, Lady Sparkalot steered
  under him with a cushion, he drifts (`catch.drift`).
  `?at=2900&reached=5`.
- **The son's flight through the forest** (2026-12-10,
  `element/son-flight`): Lord Springalot on an endless rocket through
  boughs, brambles and great webs, only where trees stand.
  `?at=1040&reached=2`.
- **The witch's spells: the frog and Rapunzel's kiss** (2026-12-09/10,
  `element/spell-frog`, `element/spell-son`): her trick does not wear
  off and somebody else climbs a sub-stage of its own; the frog's
  tongue as his boost. `?at=240&spell=frog`.
- **The controls, chosen and tried** (2026-12-09,
  `element/choose-controls`): a touch screen is asked once, in a scene
  of its own, how it wants to steer.
- **One mode: the endless climb is the game** (2026-12-08/09,
  `gameplay/endless-only`, `cleanup/title-no-endless`): the towers out
  of the menu, kept in the code (`?stages=1`); the doors always open.
- **The endless tower's journey** (2026-12-08,
  `gameplay/endless-forest`): twelve woods of 90 m before the sky.
  `?wood=mist`, `?journey=0`.
- **The endless climb as the game** (2026-12-05 to 07, five branches):
  waves with a rest (`FLOW.wave`), rooms behind the doors
  (`FLOW.visit`), Rapunzel's balcony on the way again and again
  (`FLOW.top`), the endless climb as the default, a first climb's
  hints as cards (`tips.js`).
- **The endless tower's flow** (2026-12-05, `gameplay/endless-flow`):
  a cast and a budget, every danger seen first, the pogo from above,
  chains, an edge that forgives, doors all the way up. `?flow=0`.
- **The good fairy and the lives** (2026-12-04,
  `element/fairy-rescue`): three lives in the endless climb too, time
  standing still until he boosts.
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

- **Not played since built**, Simon's to say after playing: the
  scarce boost above 500 m and the chain's "Boost full!" (the bots did
  not turn to heads: is it worth going for?); the fall card's moment
  and the laid crow and squirrel (pushed on him?); the flask's glow as
  it turns, and bouncing up through it unhurt; the
  squirrel's faster pace and its music; the fairy's game with the
  drift; the son's flight; the frog above the trees; the controls'
  scene's words and place; the hints (time standing still three
  times, the cards' words); the rooms (inhabited enough, length);
  Rapunzel on the way (a life only for full hearts now: is it clear
  on the phone why there was none?); the fall line (beginners fall
  much more: the cautious kid 575 to 393 m); the waves (a heart at every rest).
- **Known and left:** the frog, the son and the fairy have no music
  of their own; the stats count the four spells' games and the most
  in a climb (for Game Center) but do not show them;
  beyond her sixth balcony only the frog, at every third; the sky
  above 1605 m short on variety; the son only where trees stand; the
  weather's sky by day darker than its table means (kept on
  purpose); the gift's row can lie over the roof's flag; the good
  fairy's bubble cut by a few px at the cushion's edge.
- **The towers** (out of the menu, out of 1.0): old rules, tuning put
  off, the stars' rule and what reaching her gives undecided.
- **The simulator does not know the wind:** storms are not in any
  number; to switch on in `web/dev/sim.js` and measure.
- **Performance:** the sprites' canvases are 89 MB at the start, the
  budget raised to 100 MB on purpose (`atlas.mjs`); to slim (draw at
  art size from the start); only the iPhone Air was played and
  measured.
- **The fall line's bounce in place** (`gameplay/fall-line`, open):
  a bounce (648 px) lifts the picture past what he bounced off
  (`CAMERA_PLAYER_OFFSET` 520 px), so coming back down on it is a
  fall now; the son waiting on his floor for the bubble falls through
  it (`spell.mjs`), and `tips.mjs` fails at BOOST. Simon's to decide.
- **`tips.mjs` "asked for three times in vain"** fails since the fall
  line (on `master` before these merges too, with two more).
- **Checks that fail without a fault being known:** `wisp.mjs` at its
  count (every run); `lessons.mjs` at the ring about the crow (often);
  `magpie.mjs` by her nest (now and then); `rapunzel.mjs` at a lantern
  above her balcony before the tower grows (now and then: a real
  fault in the picture, A9 of the plan); `stages.mjs`, `tips.mjs`,
  `gates.mjs`, `catch.mjs` by chance at times, passing alone. The
  checks that build the tower ahead of a prince who is not there open
  the game with `?rapunzel=0`.
- **Smaller things:** the dark wood too dark for a round; the braid
  plaited (`element/braid`, not merged, Simon liked it less); the
  stats cannot be set back; the music's and sounds' levels a first
  setting, heard by Simon in part; Christmas's sprites per frame not
  read on a phone; Lord Springalot not choosable; the chimney's
  figure to be somebody else; the landing page's tower without its
  foot; the worn look not on balconies, windows and gates.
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
