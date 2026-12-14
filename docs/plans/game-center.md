# Game Center

Point 7 of `docs/plans/launch.md` (`element/game-center`, B1): two
leaderboards and fifteen achievements, all worked out from what the game
keeps already. Built on its branch on 2026-12-14 with the recommended
answers to the handoff's questions (a) and (b); Simon can still change
the list before anything is created in App Store Connect (c).

Where: `web/src/gamecenter.js` (the IDs, what counts, when it is sent),
`web/src/platform.js` `gc` (the messages), `web/src/stats.js` (the
spells' games and the most in one climb, kept with the stats; the cup on
the stats' screen), `ios/App/GameCenter.swift` (GameKit),
`ios/App/NativeBridge.swift`, `ios/App/SirBouncealot.entitlements`,
`ios/project.yml`. The bridge: `docs/PORTING.md`. The check:
`tools/checks/gamecenter.mjs`.

## The IDs, to create in App Store Connect

Every ID below must be typed exactly so (the page sends these). App
Store Connect: the app, Features (or Services), Game Center.

### Leaderboards (classic, not recurring)

| ID | Name (en / de) | Sort | Format | Range |
|---|---|---|---|---|
| `bouncealot.height` | Best height / Größte Höhe | high to low, best score | Integer, suffix " m" | 0 to 100000 |
| `bouncealot.rapunzel` | Rapunzel in one climb / Rapunzel in einem Aufstieg | high to low, best score | Integer, suffix "x" (or none) | 0 to 1000 |

The height is the round's height in metres, as the game over shows it;
how often he reached Rapunzel is `world.tops` (every balcony, a spell's
too), the number the screen behind PLAY shows.

### Achievements

Not hidden, not to be earned more than once. Points: 785 of the 1000 a
game may have, so there is room for more later. Each needs an image:
`docs/gamecenter/achievements/<ID>.png`, 1024 x 1024, RGB without alpha
(made from the game's sprites by `node tools/achievements.mjs`, from
`web/dev/achievements.html`; `overview.png` beside them shows all
fifteen in Game Center's circle). Each is a medal, a golden ring round
a little scene and its number on a pink ribbon where it has one.

| ID | Name (en / de) | Description, earned (en) | Points | Counts |
|---|---|---|---|---|
| `bouncealot.height_100` | Off the Lawn / Vom Rasen weg | Bounce 100 m up the tower. | 10 | best height |
| `bouncealot.height_500` | Into the Woods / Ab in den Wald | Bounce 500 m up the tower. | 25 | best height |
| `bouncealot.height_1000` | A Thousand Metres / Tausend Meter | Bounce 1000 m up the tower. | 50 | best height |
| `bouncealot.height_2000` | Above the Trees / Über den Bäumen | Bounce 2000 m up the tower. | 75 | best height |
| `bouncealot.height_3000` | Among the Stars / Bei den Sternen | Bounce 3000 m up the tower. | 100 | best height |
| `bouncealot.rapunzel_1` | Hello, Rapunzel / Hallo, Rapunzel | Reach Rapunzel's balcony. | 25 | times reached, all rounds |
| `bouncealot.rapunzel_3` | Again and Again / Immer wieder | Reach Rapunzel three times in one climb. | 75 | most in one climb |
| `bouncealot.spell_squirrel` | Traded for a Nut / Gegen eine Nuss getauscht | Climb the squirrel's hollow tree to Rapunzel. | 50 | spells' games ended |
| `bouncealot.spell_son` | Lord Springalot to the Rescue / Lord Springalot eilt herbei | Fly through the forest after the bubble. | 50 | |
| `bouncealot.spell_frog` | The Frog Prince / Der Froschkönig | Climb to Rapunzel's kiss as a frog. | 50 | |
| `bouncealot.spell_fairy` | Sweet Dreams / Süße Träume | Catch the sleeping prince all the way up. | 50 | |
| `bouncealot.chain_3` | Chain of Three / Dreierkette | Bounce off three enemies in a row without landing. | 25 | longest chain |
| `bouncealot.suns_100` | Sunny Side Up / Sonnenschein | Collect 100 suns in one climb. | 50 | most suns in one climb |
| `bouncealot.beaten_100` | Pest Control / Ungezieferjagd | Beat 100 enemies. | 50 | enemies beaten, all rounds |
| `bouncealot.beaten_every` | Know Your Foes / Alle Feinde kennen | Beat every kind of enemy at least once. | 100 | kinds on the stats' shelves (21) |

The "before earned" description can be the same text. What is short of
its number is sent as a percent (Game Center shows the progress): a best
of 1500 m is 50 % of `height_3000`. Height's progress is sent at a
round's end, at her balcony and when the good fairy brings him back;
crossing an achievement's height in a round earns it at once, banner and
all. All 21 kinds can be beaten in the endless climb: 12 good bold
climbs to 3000 m beat 12 to 17 kinds each and 20 together (the
gingerbread man, in the kitchen, is the rare one; caught, he counts).

## What Simon does

1. App Store Connect: create the two leaderboards and the fifteen
   achievements with the IDs above (for each achievement its image from
   `docs/gamecenter/achievements/`, the file named by its ID).
   Game Center is on for every App ID already; nothing to tick in the
   developer portal. The app's Game Center page has to be added to the
   version when it is submitted.
2. On the Mac, in the checkout of the branch: `cd ios && xcodegen
   generate` (the project file was edited by hand here: the regenerated
   one replaces it, same content, other IDs) and commit that; then
   `tools/ios_run.sh`.
3. On the iPhone: Settings, Game Center, Sandbox account (a Debug build
   talks to the sandbox). Start the app plainly (no `-gameQuery`: a
   helper makes a round count for nothing). Look at: no sheet over the
   game at the start; STATS has a golden cup at the right of its head;
   a tap opens Game Center (or its sign-in); a round's end puts the
   height on the board; 100 m earns its banner during the climb.

## Open

- The achievements' images are made (2026-12-14); seen only here, at
  their size and in a circle, not yet in Game Center on the phone.
- Never compiled: Swift cannot be built here. `GameCenter.swift` uses
  only the completion-handler APIs of GameKit (iOS 14 and later).
- Lord Springalot's heights go to the same board as the prince's (he is
  not choosable in 1.0); a best height from the boards is taken as the
  prince's.
- The banner Game Center shows for an achievement comes over the top of
  the picture (the HUD) for a moment; to be looked at on the phone.
- The stats count the spells' games now (`spells`) and the most in one
  climb (`most`: the chain, the suns), but the stats' screen does not
  show them.
