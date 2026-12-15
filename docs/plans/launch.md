# Plan: the way to 1.0 in the App Store

What is left before the game goes live as a finished app, with the focus
on the game itself (Simon, 2026-12-14: "analyse the game; what is still
to do before a go-live, what is missing for a final app in the App
Store"). Written from the code, the documents and the simulator's
reports as `master` stood at "Merge element/spell-squirrel"; nothing was
played or run for it. What is decided and what is Simon's to say is
marked. Strike a point through, with its branch, when it is done.

## Where it stands

The iOS shell is nearly ready for the store: the icon, the privacy
manifest (`PrivacyInfo.xcprivacy`, UserDefaults only, no data
collected), export compliance in the Info.plist, the game offline from
the bundle, haptics, a pause when the app resigns active, the safe
area. No external links in the game. The game has a great deal in it,
but it is not closed yet: things that decide reviews and whether a
player comes back are missing, and the newest parts were not played
through on a phone.

## A. Before a go-live (blockers)

1. **Play the new games through on the iPhone.** By `docs/STATUS-archive.md`
   the squirrel's faster pace and its music, the fairy's game with his
   drift, the son's flight and the frog above the trees were seen in
   still pictures only. One whole climb from the lawn to beyond 3000 m
   on the phone, with sound.
2. **Hear the sound and the music once, all of it.** Not one sound was
   heard here; Simon has heard some (the rain, halved since).
   `web/dev/sounds.html`, then a round outside, a storm, the inside, a
   room, each spell, `?story=1`, `?scene=origin`.
3. **Older phones and memory.** The deployment target is iOS 16, which
   takes in the iPhone 8 and X (2 to 3 GB). The sprites' canvases are
   89 MB at the start, the WebGL textures on top. If iOS ends the web
   content process, the shell loads the game again
   (`GameViewController` webViewWebContentProcessDidTerminate) and the
   round is lost. Only the iPhone Air was played and measured. Either a
   test on an older phone (the oldest that iOS 16 runs on, or an iPhone
   11 / SE 2) or the deployment target raised (iOS 17 or 18). Frame
   times over a long round besides: the lantern wood, a storm,
   Christmas. The slimming owed to the atlas (Performance in
   `docs/STATUS-archive.md`) belongs here if an older phone shows it.
4. **A good climb hardly ends.** A good bold bot reaches the cap of
   3000 m in 39 runs of 40; to 6000 m, 19 of 20 still climb at 4000 m.
   At about 4 m/s a climb to 3000 m is some 13 minutes, the scenes and
   the spells' sub-stages on top. A heart on every rest's floor, a life
   at every balcony of Rapunzel's (up to five) and a budget that stops
   growing at 1130 m (`FLOW.most`) keep him going. A score game wants a
   climb to tip at some point. The first step is Simon's own rule for
   the lives (A10); after it, measured again, perhaps from about
   2000 m harder besides (rests that give a heart only now and then,
   the budget growing on). Simon's to say how long a good climb should
   last.
5. **Thin above 1600 m.** The sky above the trees is short on variety
   (`docs/STATUS-archive.md`, the journey), and beyond her sixth balcony only
   the frog comes, at every third (`SPELLS.at`). A good player sees
   repetition after a quarter of an hour. At the least: the four games
   in turn beyond her sixth balcony. More: set pieces of the sky's own
   (the wild geese, already noted).
6. **Suns with no use.** They are collected and counted and buy
   nothing (the store, roadmap phase 6, is not built). Decided (Simon,
   2026-12-14): for 1.0 they are only there to be collected, as now; a
   use can come later. Nothing to build for 1.0.
7. **The first minute is long.** A first start: the splash (1.8 s),
   how it began (45 s, a tap skips), the controls' scene, the title,
   PLAY, the screen behind PLAY with its one choice, CLIMB. And the app
   tells the opening story at every start (`story.js` STORY.again.app
   0; in a browser once). Proposed: the opening story once in the app
   too (or once a day), PLAY begins the climb at once and the weather
   goes to the settings (the screen behind PLAY was put to Simon before
   and left; worth asking again for the store).
8. **Leftovers for the developer in a release build.**
   - The keys T, C, O and I (the towers, Lord Springalot, inside and
     outside) work in a release too, with a hardware keyboard
     (`input.js`). Only in a debug build, or only with `?` helpers.
   - `web/dev/` (the simulator, the sprite sheet, the sounds' page) is
     copied into the bundle with the rest of `web/` (`ios/project.yml`,
     the folder reference). Leave it out of the release.
   - The version is 0.1.0, build 2 (`ios/Version.xcconfig`).
9. **Known faults, mended or accepted on purpose.**
   - A lantern rolled under Rapunzel's balcony rises above it before
     the tower grows (what `rapunzel.mjs` fails at now and then): a
     real fault in the picture.
   - The good fairy's bubble is cut by a few pixels at the picture's
     edge in her game, and her "Boost to go on!" lies over her.
   - The gift's row can lie over the roof's flag.
   - Checks that fail again and again: `wisp.mjs` at its count,
     `magpie.mjs` by her nest now and then, `lessons.mjs` at the ring
     about the crow. Either mended or each marked as known in the
     checks' README.

10. ~~**At most three lives, and a life from Rapunzel only for full
    hearts** (Simon, 2026-12-14). Now each of her balconies on the way
    gives a life, up to five (`flow.js` FLOW.top: `life` 1, `lives`
    5; who has five gets `suns`, 10), so a climb gathers six lives and
    goes on and on. His rule: never more than three lives; and she
    gives a life only if he lands on her balcony with all three
    hearts, otherwise she fills his hearts and nothing more. So
    `lives` 3, and the life made to hang on the hearts he had when he
    landed (`world.js` reachTop). With three lives and full hearts he
    gets the suns, as now. The spells' rescues give all hearts and no
    life already, and stay so. The HUD shows at most three heads
    then. To measure with the simulator before and after (a good bold
    run and a cautious kid, three lives, to 3000 m): it is the life
    that made the climb longer (`docs/STATUS-archive.md`, Rapunzel on the way),
    so good climbs will be much shorter. The scene's ribbon says what
    she gave: a line for "hearts only".~~ Done on
    `gameplay/three-lives` (her hearts alone in the gift row; the
    numbers in the decision log, 2026-12-14).
11. **Platforms below the picture still hold him** (Simon,
    2026-12-14). He falls only once his head is 10 px under the
    picture's bottom edge (`world.js`, `pl.headY < this.cam.y - 10`),
    and the prince is 232 px tall: his feet can be some 240 px under
    the edge, out of sight, and still land on a branch there (what is
    under the picture is kept to 320 px below it, `cull`) and bounce
    back up. Simon saw about 50 px; it is up to 2.4 m, and it can be
    used to cheat. Proposed: a fall as soon as his feet are under the
    edge on the way down (or nothing under the edge holds him), the
    edge that forgives (`FLOW.edge`) and the good fairy's places
    looked at with it. A tiny lip, a few px, may stay so that a
    landing at the very edge does not look like a fall. Measured with
    the simulator: more falls, most for the cautious kid.
12. **What grows on the wall: moss nearly everywhere?** (Simon,
    2026-12-14: he sees mostly moss, the ivy, briar roses and
    wisteria hardly or not at all.) By the tables, the journey's
    twelve woods each have a wall of their own (`journey.js`, `wall`):
    moss is weighted high in five of them (the old oaks, the deep
    forest, the keep and others), briar in three, wisteria in two; above
    the woods the heights' recipes (`towerwall.js` RECIPES) are more
    even. Not counted yet what is laid in a climb. To do: count the
    growth over a climb on fixed seeds (a chart by height), look at
    each kind at the phone's size (ivy and moss may read alike, the
    roses be too small), then share it out more evenly.

## B. For a finished app

1. **Game Center.** A leaderboard (best height; Rapunzel in one
   climb) and achievements. The stats count what is needed already; on
   the bridge it is one more message type (`platform.js`,
   `NativeBridge.swift`). For an endless game the main reason to come
   back, and it keeps the best on a new phone.
2. **German.** Every word in the game is English: the cards, the
   witch, Rapunzel, the fairy, the signs, the stats. Children in
   Germany do not read it. The letter sheets hold ASCII only
   (`gfx/renderer.js` ALL), so Ä, Ö, Ü and ß are missing besides; the
   font (Press Start 2P) has them. Every line would want a table of its
   own per language.
3. **Unlocks.** Lord Springalot is out of a player's reach (`?who=` or
   the key C only). Simon wanted the characters unlocked once the
   game's shape is settled; not for 1.0 (the suns stay a thing to
   collect, A6), a candidate for later.
4. **The hints are often not all told.** Simon (2026-12-14) has seen
   it: a first climb does not always get all four cards. They come
   only when the moment comes by itself (`tips.js`): by a beginner's
   bot in 40 climbs, BOOST THROUGH ENEMIES was asked in 24 and BOUNCE
   ON ENEMIES in 9 (in 27 he had come down on one by himself), all
   four passed in 25. A climb that ends early leaves the rest to the
   next. Proposed: in a first climb that has not been taught, the
   moment laid on purpose within the first 100 m or so (a creature
   right above him at the top of a bounce, one under his fall a little
   later). Besides, nothing teaches the pogo rule (everybody but the
   hedgehog can be come down on), chains or dodging.
5. **Small things.** The four spells' games are not counted in the
   stats; the stats cannot be set back; the frog, the son and the fairy
   have no music of their own; the simulator does not know the wind, so
   a storm all the way is neither measured nor played.
6. **An interruption in a scene.** A call or the app switcher in the
   middle of a spell's scene, a balcony's scene or the fairy's hold:
   not tried.

## C. Simon's to decide

- **How it is paid for.** Decided (Simon, 2026-12-14): paid once,
  0.99 EUR (price tier 1); no in-app purchases, no ads, no paywall. So
  there is no store code in the game, the privacy label stays "no data
  collected", and the suns are a use in the game only (A6), never
  bought. In App Store Connect it wants the Paid Applications
  Agreement, tax and bank details signed before the app can be put on
  sale. The roadmap's phase 6 (suns as a currency, upgrades,
  cosmetics) is then a matter of the game alone, not of the store.
- **The towers.** Decided (Simon, 2026-12-14): out of 1.0, as they
  are now, the code kept as it is; only the key T is to go from a
  release build (A8). They have the old rules and their tuning was put
  off; they may come back in an update as a second mode, with the
  endless tower's rules and tuned anew.
- **Age rating.** 4+, and not the Kids category (its rules are
  stricter and it brings nothing here).
- **The store's page** (not the game, but required): a privacy policy
  URL (needed even with no data collected), a support URL, screenshots
  at 6.9" and 6.5", a description in German and English, the age
  questionnaire. The app is for the iPhone only, but the review often
  runs it on an iPad in compatibility mode: look at it once in the iPad
  simulator.

## The order proposed

A branch each, as always:

1. `release/first-minute`: the opening story once, PLAY straight into
   the climb, the keys and `web/dev` out of a release build (and the
   build's line at the title's foot, `web/src/build.js`, kept or not).
2. ~~`gameplay/three-lives`~~ (done): at most three lives, a life from Rapunzel
   only for full hearts (A10); measured with the simulator.
3. ~~`gameplay/fall-line`: a fall as soon as he is out of the picture
   (A11); measured.~~ Built on `gameplay/fall-line` (2026-12-14).
4. ~~`gameplay/late-climb`: measured after the two above; harder from
   about 2000 m if a good climb still hardly ends, the four games in
   turn beyond her sixth balcony.~~ Built on `gameplay/late-climb`
   (2026-12-15): the boost scarcer from 500 m, chains of heads pay it
   back, a good bold climb's median 3402 to about 2950 m (Simon's
   3000 m); the frog and the fairy in turn beyond her sixth.
5. ~~`element/hints-complete`: a first climb that tells all four cards
   (B4).~~ Built on `element/hints-complete` (2026-12-15): the
   creatures for two of them laid while they are due, all four told in
   36 to 37 first climbs of 40 by a beginner's bot (21 before), and a
   fifth card, FALLING? BOOST!
5a. `gameplay/slow-build` (not in the plan; Simon, 2026-12-15, after
   playing): the game builds up slowly again, a quiet prologue of
   270 m to her first balcony in every climb (nobody, no power-up, one
   wall), the journey moved up by it, the power-ups one at a time; a
   good bold climb's median about 2950 to 3300 m. The decision log
   under its date.
6. `element/wall-growth`: what grows on the wall counted and shared
   out (A12).
7. `element/game-center`: a leaderboard and achievements.
8. `element/german`: the German version.
9. A week on devices: TestFlight for family and friends, one older
   iPhone at least; then 1.0.

## Handoffs, a branch each

What a session needs to take a branch up without asking first: start it
from `master` once this plan is merged there. Each block says what is
decided, what is Simon's to answer first (ask him before building, in
one message, with a recommendation), where it lies, what to measure
and check, when it is done, and a prompt to start the session with.

### For every branch

- Read `CLAUDE.md`, `docs/STATUS.md` and this plan; then only the
  section of `docs/DESIGN.md` that is needed.
- Open the branch under the name given here, from `master`. Start both
  servers (`python3 tools/serve.py`, `python3 tools/serve.py --site
  8002`).
- A change to how the game plays is measured with the simulator before
  and after, on the same seeds, and the numbers go into the commit
  message and the decision log. `tools/checks/identity.sh` must stay
  the same for a change that is only for the eye; where it does not, a
  baseline is set anew on purpose and said so.
- Show Simon pictures: the same frame before and after, enlarged where
  it matters. Say plainly what was only seen in still pictures and what
  he should try on the phone.
- Before a merge is asked for: the whole row of checks
  (`tools/checks/README.md`), with the known failures of
  `docs/STATUS.md` named as such.
- Done means, besides what the block says: a line in `docs/DESIGN.md`
  (the decision log, and the catalogue's status mark if an element is
  touched), the point here struck through with its branch, and the
  commit pushed. No merge into `master` without Simon's word; a merge
  commit; `docs/STATUS.md` brought up to date with the merge.

### 1. `release/first-minute` (A7, A8)

- **Goal:** from the app's icon to the first bounce quickly, and
  nothing of the developer's left in a release build.
- **Decided:** the towers stay out of reach (C). The scene of how it
  began stays at a device's first start, the controls' scene stays
  once on a touch screen.
- **Simon first:** (a) the opening story in the app: once, as in a
  browser, or once a day? Recommended: once (`story.js`
  STORY.again.app from 0 to Infinity; INTRO on the settings' sign
  tells it again). (b) Does PLAY begin the climb at once, the weather
  going to the settings' sign and the screen behind PLAY gone?
  Recommended: yes; his best and her balconies stay on the title. (c)
  The keys T, C, O, I: gone in the app only, or in a browser too
  (they help him try things on the live site)? Recommended: in the
  app's release only (`window.__native` without `debug`).
- **Where:** `web/src/main.js` (the modes `title`, `towers`; how a
  start is begun, `tellStory`, `tellOrigin`, `askControls`),
  `web/src/title.js` (drawTowers, drawEndless), `web/src/settings.js`
  (a WEATHER row), `web/src/input.js` (the keys), `web/src/platform.js`
  (`isNative`, the debug flag), `ios/project.yml` (`web/dev` left out
  of a release: a folder reference cannot leave out a subfolder, so a
  script phase after the copy that removes `web/dev` from a Release
  build; it needs `xcodegen generate` and Xcode, so on Simon's Mac or
  written here and tried by him), `ios/Version.xcconfig` (stays at
  0.1.0 until 1.0 is uploaded).
- **Checks:** `flow.mjs`, `endless.mjs`, `story.mjs`, `origin.mjs`,
  `controls.mjs`, `splash.mjs`, `settings.mjs`, `tips.mjs`,
  `stats.mjs`; `identity.sh` the same (nothing in a round changes).
  Every check that starts a round goes by `begin(page)`
  (`tools/checks/lib.mjs`, PLAY and CLIMB): it changes with (b).
- **Pictures:** a first start and a second start in a phone's window,
  step by step, as it was and as it is, with the time to the first
  bounce for each.
- **Done when:** the answers of (a) to (c) are built, the checks pass,
  and Simon has the steps of a first and a second start in pictures.
  The script phase for `web/dev` is either tried on his Mac or marked
  as not tried.
- **Prompt:** "Build point 1 of the handoffs in `docs/plans/launch.md`
  (`release/first-minute`). Ask me the three questions there first."

### 2. `gameplay/three-lives` (A10)

- **Goal:** at most three lives in the endless climb; Rapunzel gives a
  life only to a prince who lands on her balcony with all three
  hearts, otherwise she fills his hearts.
- **Decided:** all of it (Simon, 2026-12-14). With three lives and full
  hearts he gets her suns, as now (`FLOW.top.suns`, 10). The spells'
  rescues stay as they are (all hearts, no life).
- **Simon first:** nothing. What the scene's ribbon says when she gave
  hearts only (now it shows the hearts and "1 life" or the suns): put
  the pictures to him afterwards.
- **Where:** `web/src/flow.js` FLOW.top (`lives` 5 to 3; a switch for
  the rule, so that the old one can be measured: e.g. `full: true`),
  `web/src/world.js` giveTop (it knows `missing`, whether a heart was
  missing as he landed: the life only when none was),
  `web/src/finale.js` the gift's row (about line 1391), the HUD's heads
  (`hud.js`, they follow `world.lives`). The good fairy's lives
  (`fairy.js`, `?lives=`) are not touched: `?lives=5` still sets five
  for a visit.
- **Measure:** three lives to 3000 m, 40 runs each, before and after:
  `node tools/analyze.mjs http://localhost:8000/dev/sim.html 40 good
  bold 3000 1 0 outside on on off prince 3`, the same with `good
  cautious`, `kid cautious`, `kid bold`; and a good bold run to 6000 m
  (cap 6000), to see where a good climb ends now. Report: median
  height, runs at the cap, lives given by her, hearts-only landings.
  The baselines are by one life (no life from her there): they should
  stay the same; say so if they do not.
- **Checks:** `rapunzel.mjs` (it expects lives up to five and suns
  beyond: to be written for the new rule, a landing with a heart
  missing and one with all three), `fairy.mjs`, `spell.mjs`,
  `frog.mjs`, `catch.mjs`, `squirrel.mjs`, `stats.mjs`,
  `identity.sh`.
- **Pictures:** her scene's gift with a life and with hearts only; the
  HUD with three heads.
- **Done when:** built, measured, the checks pass. Then Simon answers
  how long a good climb should last (point 4).
- **Prompt:** "Build point 2 of the handoffs in `docs/plans/launch.md`
  (`gameplay/three-lives`)."

### 3. ~~`gameplay/fall-line` (A11)~~ built, 2026-12-14

- **Goal:** what is out of the picture does not hold him. He falls as
  soon as he is out of sight below its bottom edge.
- **Decided:** the platforms under the picture are no help any more
  (Simon, 2026-12-14).
- **Simon first:** whether the towers' stages get the same rule
  (recommended: yes, one rule; they are out of the menu, `stages.mjs`
  and `lessons.mjs` show what it does to them). The lip under the edge
  is the session's to choose and show (a few px, so that a landing at
  the very edge does not read as a fall); a number, `FALL_LIP` or the
  like in `config.js` or `FLOW`.
- **Where:** `web/src/world.js` about line 420 (`pl.headY < this.cam.y
  - 10`; the prince is 232 px tall, `PLAYER_H`), what may hold him: the
  landing loop (around line 490), `cull` (things kept to 320 px under
  the edge), `FLOW.edge` (the edge that forgives), the good fairy's
  places (`fairySpot`, they are inside the picture already), the
  places where a fall is a ride back up and not a life (a room's end,
  her balcony's floor, a stage's last floor, the treasury, the
  lessons: `atStageEnd`, `atVisitEnd`, `atTopEnd`, `vault`,
  `inLessons`), the frog, the sleeper and the squirrel (each falls by
  its own rule: look at each). The camera's own rule (it does not come
  down) stays. The simulator uses the same world: its bots fall more.
- **Measure:** the four runs of point 2, before and after; the
  baselines by one life will change (more falls): set anew on purpose,
  with the numbers. A count of how often a landing happened out of
  sight before (the simulator's report can say it in one line).
- **Checks:** `edge.mjs`, `fairy.mjs`, `visits.mjs`, `rapunzel.mjs`,
  `stages.mjs`, `lessons.mjs`, `treasury_room.mjs`, `spell.mjs`,
  `frog.mjs`, `catch.mjs`, `squirrel.mjs`, `identity.sh` (baselines
  anew).
- **Pictures:** a film of frames of the same fall before (he lands out
  of sight and comes back) and after (he falls).
- **Done when:** built, measured, baselines set anew, the checks pass.
- **Prompt:** "Build point 3 of the handoffs in `docs/plans/launch.md`
  (`gameplay/fall-line`). Ask me the question there first."

### 4. ~~`gameplay/late-climb` (A4, A5)~~ built, 2026-12-15

- **Goal:** a good climb ends at some point, and what comes late is not
  the same thing again and again.
- **Decided:** to be measured after points 2 and 3 first.
- **Simon first, with the numbers of 2 and 3 in hand:** how long a good
  climb should last (minutes, or metres: at about 4 m/s, 3000 m are
  some 13 minutes and the scenes on top). Put the median and the share
  of runs at the cap to him, good and cautious, and recommend.
- **Where:** `web/src/flow.js` (`FLOW.wave.more`, `moreTop`,
  `FLOW.most`: the budget stops growing at 1130 m; a rest's gift,
  `wave.gift`, `wave.floor`: a heart at every rest), `web/src/spells.js`
  SPELLS.at (beyond her sixth balcony: the frog at every third; the
  four games in turn there).
- **Measure:** a good bold and a good cautious run to 6000 m, three
  lives, before and after; the kids to 3000 m (they must not get less
  far than now: they hardly reach 1000 m).
- **Checks:** `waves.mjs`, `cast.mjs`, `rapunzel.mjs`, `spell.mjs`,
  `identity.sh`.
- **Done when:** Simon's length is met by the numbers, the kids'
  climbs are as before, the four games come in turn.
- **Prompt:** "Build point 4 of the handoffs in `docs/plans/launch.md`
  (`gameplay/late-climb`). Show me the numbers first and ask me how
  long a good climb should last."

### 5. ~~`element/hints-complete` (B4)~~ built, 2026-12-15

- **Goal:** a first climb tells all four cards, and early.
- **Decided:** the cards stay as they are (words, pictures, time
  standing still for the last three); what changes is that their
  moments are laid on purpose in a first climb that has not been
  taught.
- **Simon first:** whether a card for the pogo rule's wider sense
  ("everybody but the hedgehog") or for chains is wanted too.
  Recommended: no new card for 1.0.
- **Where:** `web/src/tips.js` (TIPS, when each is asked),
  `web/src/level.js` (the rows: a creature laid right above him at
  the top of a bounce for BOOST THROUGH ENEMIES, about 40 to 70 m; one
  laid under his fall for BOUNCE ON ENEMIES, about 70 to 110 m; only
  when the climb is a taught one's first and the card is still due),
  `web/src/main.js` (`taught`, who is told). The flow's budget and a
  stretch's cast (`flow.js`) must not be upset by them: they are
  laid in place of a roll, not on top of one.
- **Measure:** the beginner's bot in the game (`tips.mjs` has it): all
  four passed in 25 of 40 climbs before; aim for 38 or more, and by
  what height.
- **Checks:** `tips.mjs`, `cast.mjs`, `waves.mjs`, `identity.sh` the
  same (the simulator is a taught device).
- **Pictures:** each card's moment in a phone's window.
- **Done when:** the aim is met and the checks pass.
- **Prompt:** "Build point 5 of the handoffs in `docs/plans/launch.md`
  (`element/hints-complete`). Ask me the question there first."

### 6. `element/wall-growth` (A12)

- **Goal:** ivy, briar roses and wisteria are seen on a climb, not moss
  nearly everywhere.
- **Decided:** to be counted first, then shared out.
- **Simon first:** nothing before the count; after it, the chart and
  the pictures, and a proposal of the new shares for him to say yes to.
- **Where:** `web/src/journey.js` (each wood's `wall.growth`: moss
  high in five woods, briar in three, wisteria in two),
  `web/src/towerwall.js` (RECIPES above the woods, PAIRS, `LOOPS`),
  `web/src/art/tower.js` and `art/cladding.js` (how each reads).
  `tools/checks/journey.mjs` reads the wall through `page.evaluate`
  (around its line 200): the way to count. A script for counting goes
  to the scratch directory; a check of it may stay, if it is worth
  keeping (`journey.mjs` could count the shares).
- **Measure:** the share of each growth by height on ten fixed seeds,
  0 to 3000 m, before and after (a chart).
- **Checks:** `journey.mjs`, `atlas.mjs` if art changes; `identity.sh`
  the same (only for the eye).
- **Pictures:** each kind at the phone's size beside the others; the
  same height before and after.
- **Done when:** Simon has said yes to the shares, and the check
  passes.
- **Prompt:** "Build point 6 of the handoffs in `docs/plans/launch.md`
  (`element/wall-growth`). Count first and show me."

### 7. `element/game-center` (B1)

- **Goal:** a leaderboard and achievements in Game Center; the best
  kept beyond a phone.
- **Built** (2026-12-14, on the branch, not merged): the web side, the
  Swift side and a check, with the recommended answers to (a) and (b);
  the IDs, names and what Simon does are in `docs/plans/game-center.md`.
  The achievements' images are in `docs/gamecenter/achievements/`.
  Left: (c) in App Store Connect, `xcodegen generate` and a build on
  the Mac, the sandbox test.
- **Decided:** nothing yet. It is native work: Swift and Xcode, so a
  session on Simon's Mac (Claude Code in the terminal or the desktop
  app), not in the cloud. The web side can be written anywhere.
- **Simon first:** (a) which leaderboards: recommended two, best
  height and Rapunzel in one climb. (b) Which achievements:
  recommended 10 to 15 from what the stats count already (her first
  balcony, each of the four spells' games ended, 1000 m, 2000 m,
  3000 m, a chain of three, every kind of creature beaten once, 100
  suns in a climb, ...); a list to say yes to. (c) He creates them in
  App Store Connect (the session writes down the IDs to use) and turns
  on the Game Center capability for the App ID.
- **Where:** `web/src/platform.js` (two new calls, e.g.
  `gc.score { board, value }`, `gc.achieve { id }`; nothing in a
  browser), `web/src/stats.js` and `main.js` (where a round ends and
  what is counted: the hooks are there), `ios/App/NativeBridge.swift`
  (the messages), a new `ios/App/GameCenter.swift` (GameKit:
  `GKLocalPlayer.local.authenticateHandler` at launch, without a
  sign-in sheet over the game; `GKLeaderboard.submitScore`,
  `GKAchievement.report`), `ios/project.yml` (the capability, the
  entitlement; `xcodegen generate`). A board to open Game Center from
  the title or the stats' screen. `docs/PORTING.md` gets the two
  messages.
- **Checks:** `stats.mjs`, `flow.mjs` (a browser is unchanged);
  `identity.sh` the same. On the Mac: a build, the Sandbox account,
  a score and an achievement seen in Game Center.
- **Done when:** a score and an achievement arrive in the sandbox from
  the phone, and a browser behaves byte for byte as before.
- **Prompt (on the Mac):** "Build point 7 of the handoffs in
  `docs/plans/launch.md` (`element/game-center`). Ask me the three
  questions there first."

### 8. `element/german` (B2)

- **Goal:** the game in German on a German device, in English
  elsewhere.
- **Decided:** nothing yet.
- **Simon first:** (a) by the device's language, or a setting, or
  both? Recommended: the device's language, and a LANGUAGE row on the
  settings' sign. (b) The names stay English (Sir Bouncealot, Lord
  Springalot, Lady Sparkalot), Rapunzel is Rapunzel: recommended yes.
  (c) Who reads the German lines over (tone, a child's ear): Simon, or
  the family. (d) The App Store page in German too (needs the same
  words).
- **Where:** every line said or written: about 120 lines in
  `finale.js`, `world.js`, `spells.js`, `origin.js`, `story.js`,
  `powerups.js`, `places.js`, `fairy.js`, `hud.js`, `tips.js`,
  `controls.js`, `journey.js` (the woods' names), `speech.js`, the
  signs (`title.js`, `settings.js`, `stats.js`, `hud.js`: PLAY, CLIMB,
  SETTINGS, ...). One table per language (`web/src/words.js` or the
  like) and a function that looks a line up; the lines leave the code
  for it. Letters: the letter sheets hold ASCII only
  (`gfx/renderer.js` ALL): Ä, Ö, Ü, ß added (the font, Press Start 2P,
  has them); the gold headings are drawn from a table of their own
  (`art/logo.js` GLYPHS): the umlauts drawn for it, on the grid.
  German words are longer: every sign and board looked at
  (`sign.js` signOf makes a sign as high as its rows, not as wide as
  its words). Performance: no text whose words change outside the
  game's font (CLAUDE.md, Conventions).
- **Steps:** first the frame (the table, the lookup, the letters) with
  English as it is, `identity.sh` and every check the same; then
  German line by line, area by area, pictures of each sign and scene
  in German.
- **Checks:** all of them in English (nothing may change), then the
  ones with words (`story.mjs`, `origin.mjs`, `tips.mjs`,
  `controls.mjs`, `settings.mjs`, `stats.mjs`, `rapunzel.mjs`,
  `spell.mjs`) in German too, by a `?lang=de` helper; `atlas.mjs` for
  the new letters.
- **Done when:** every line has its German, every sign and scene seen
  in German in pictures, Simon (or whom he named) has read them over.
- **Prompt:** "Build point 8 of the handoffs in `docs/plans/launch.md`
  (`element/german`). Ask me the four questions there first, then
  build the frame with English only."

### 9. A week on devices

Simon's, with the session's help where asked: a TestFlight build from
`master` (`tools/ios_upload.sh`, the build number bumped), family and
friends as testers, one older iPhone at least (A3: memory, frame times
over a long round, the reload after the web process died). Then the
store's page (C), the version 1.0 (`ios/Version.xcconfig`
MARKETING_VERSION), and the upload for review.
