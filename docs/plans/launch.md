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

1. **Play the new games through on the iPhone.** By `docs/STATUS.md`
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
   `docs/STATUS.md`) belongs here if an older phone shows it.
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
   (`docs/STATUS.md`, the journey), and beyond her sixth balcony only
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

10. **At most three lives, and a life from Rapunzel only for full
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
    that made the climb longer (`docs/STATUS.md`, Rapunzel on the way),
    so good climbs will be much shorter. The scene's ribbon says what
    she gave: a line for "hearts only".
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
   the climb, the keys and `web/dev` out of a release build.
2. `gameplay/three-lives`: at most three lives, a life from Rapunzel
   only for full hearts (A10); measured with the simulator.
3. `gameplay/fall-line`: a fall as soon as he is out of the picture
   (A11); measured.
4. `gameplay/late-climb`: measured after the two above; harder from
   about 2000 m if a good climb still hardly ends, the four games in
   turn beyond her sixth balcony.
5. `element/hints-complete`: a first climb that tells all four cards
   (B4).
6. `element/wall-growth`: what grows on the wall counted and shared
   out (A12).
7. `element/game-center`: a leaderboard and achievements.
8. `element/german`: the German version.
9. A week on devices: TestFlight for family and friends, one older
   iPhone at least; then 1.0.
