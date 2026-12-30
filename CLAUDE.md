# Working on Sir Bouncealot

A prince on a pogo stick climbs Rapunzel's tower by her braid: he bounces
by himself, the player steers and boosts (or his son does, Lord
Springalot, with a rocket for the boost). The game is the endless climb;
the towers (a row of stages each) are out of the menu and kept in the
code. What is on `master`, what is
open and what nobody has tried yet is at the end of this file (Where we
are, `docs/STATUS.md`): read it first.

Browser game (plain ES modules, WebGL via a vendored PixiJS, no build
step) in `web/`; its landing page is `site/`. Deployed, the landing page
is `/` and the game `/play/` (`vercel.json` runs `tools/build_site.sh`,
which only copies the two folders together). The design document
`docs/DESIGN.md` is the guide for what we build and why;
`docs/ANALYSIS-phase1.md` shows how we measure.

## How we work
- The endless game is the sandbox: every element (enemy, platform, trap,
  effect, mechanic) is built and tuned there first; levels come later.
- One short branch per element (`element/<name>`), merged into `master`
  when it is fun. `master` deploys to Vercel; branches get preview URLs.
- A branch's name says what is done on it, as the existing ones do
  (`element/weather`, `docs/atlas-budget`): Simon finds them again by
  name. Where a session is handed a made-up name (`claude/...`), open
  one with a telling name instead and work there.
- An element is a module: a spawn rule in `web/src/level.js` (tier chance
  x pacing x zone multiplier in `ZONES`; in the endless tower a creature
  also has a stretch it comes in with, `FLOW.debut` in `web/src/flow.js`,
  or it stands by its own rule and the budget pays), its art in `web/src/art/` (in
  the sprite style below), its sound in `web/src/audio.js`, and either bot
  support in `web/dev/sim.js` or a note that it is purely visual.
- "Done" means: in the game, in its zone, in the simulator, one line in
  `docs/DESIGN.md` (status mark plus decision log).

## Working with Simon
- Answer in German. Code, comments, commit messages and the documents
  stay in English.
- Merge into `master` only when Simon says so, each time anew (`master`
  is the live site). Use a merge commit, and never delete a branch: they
  and their preview URLs are kept for his videos (unless he says of one
  that it can go). No pull request unless he asks for one.
- He plays on his iPhone and says what he saw, often at length and by
  voice. Nothing here can be played on a phone, Swift cannot be compiled
  here, and sound cannot be heard: say plainly what was only seen in
  still pictures or not tried at all, and what he should look at.
- To a question, give an answer and a recommendation, then wait if the
  choice is his. Given a free hand, build it and say what was decided.
- Show pictures: the same frame before and after, enlarged where it
  matters.
- One chat per topic, as there is one branch per element: a new one when
  a branch is merged and something else begins. `docs/STATUS.md` is the
  handoff; bring it up to date with every merge.
- `CLAUDE.md`, `docs/STATUS.md` and `docs/ART.md` are loaded into every
  session, and together they must stay well under 150,000 characters
  (2026-12-14: they had grown to 180,000). So `docs/STATUS.md` stays
  under about 15,000: a merge adds two or three lines to "On master"
  and moves its "Open" points, and the story of a change goes into the
  decision log of `docs/DESIGN.md`, not here; what is old goes to
  `docs/STATUS-archive.md`. A new helper goes into `docs/HELPERS.md`,
  a new check into `tools/checks/README.md`; `CLAUDE.md` keeps a
  pointer.

## A session on this machine
- The checks need both servers, and a new session has neither:
  `python3 tools/serve.py` (the game, port 8000) and
  `python3 tools/serve.py --site 8002` (the landing page).
- `identity.sh`, `flow.mjs`, `stages.mjs`, `story.mjs` and `settings.mjs`
  take about ten minutes together: run them in the background and go on
  with the documents.
- Scripts and pictures for trying things out go to the scratch directory,
  never into the repository.
- Commit and push on the element's branch before a turn ends; if checks
  are still running then, say so in the commit message and report their
  result afterwards.

## Where things are (`web/src/`)
- `splash.js` the splash (what is on screen until the game is up: the
  wordmark, the prince bouncing, whose game it is; its box and its line
  are in `index.html` and `style.css`);
  `main.js` the game's loop and modes (intro, title, the screen behind
  PLAY, countdown, playing, paused, game over, a tower's finale); `world.js` a round: platforms, enemies, pickups, the
  prince, the weather's choice, stages and retries; `level.js` what is
  built where (tiers, pacing, `ZONES`); `flow.js` who is met when in the
  endless tower (a stretch's cast, the budget that says how many stand,
  a stretch as an arc, quiet beginning, peak, a rest's floor with its
  gift, `FLOW.wave`, his momentum, `FLOW.momentum`: a landing in the
  middle makes the next bounces higher, only a hit takes it, fewer
  branches from level 3 on, `FLOW.thin`, the lanterns, one to a
  section and on that floor, `FLOW.lantern`, the rooms behind its doors, `FLOW.visit`: a door
  from outside leads into one of ten rooms, each a stretch of its own
  that ends with a door out, Rapunzel's balcony on the way, `FLOW.top`:
  a top again and again, further apart each time, where she fills his
  hearts (a life too if he landed with all three, never more than
  three lives) and the witch makes the tower higher, the legs,
  `FLOW.legs`: what lies between two of her balconies, a table's row
  each: its stretches outside, the doors that stand over a rest's
  floor and cannot be passed, how long the rooms are, the witch's game
  it begins with; what is inside comes on top, `docs/plans/legs.md`,
  the crow's patrol and the window guard's stance, the witch's aim
  and the guard's halberd, the word the guards say in a speech bubble,
  the bat's drop, what can be come
  down on and what a hit does to his jump, chains, an edge that
  forgives, `FLOW`; the towers' stages keep the old rules); `journey.js`
  the climb as ONE TABLE OF LEVELS, which everything that builds up
  reads (`JOURNEY.woods`: a row is a stretch of 90 m of the climb
  outside, a level is one to three of them and ends at Rapunzel's
  balcony, seven levels in the forest; a row says its level, its sky
  and light, trees and how much grows on them, fog, leaves, lights,
  how many creatures to 100 m, how hard its rows are built, who lives
  in it, the ONE creature that comes into the tower with it, its
  weather, its wall: skins, growths, what hangs on it, and `door`: a
  door over its rest's floor and how long the room behind it is;
  `JOURNEY.from`: from which stretch on a thing is there at all, the
  boost, each power-up, short and crumbling branches, the witch, a
  storm. Level 1, the lawn to her first balcony at 75 m, is the
  steering's: nobody, bare bricks, bare trunks, no boost (she gives
  it there, `world.js` hasBoost), and a fall costs no life,
  freeFall. A level is a leg, `FLOW.legs`: what is inside comes on
  top, a room or one of the witch's games takes none of the table's
  rows and the climb outside waits meanwhile, `outAt`, so her
  balconies stand at about 76, 256, 489, 1066, 1682, 2318, 2995 m.
  Above the table the tower of old at a slower pace, the trees' end
  with her eighth balcony; `SCENE`, which `altitude.js` reads a
  height through, setScene; a tower's stage knows none of it. A
  change to what comes when is a change to this table, measured with
  `tools/census.mjs`); `figures.js` the passages laid by hand (one to
  a stretch outside while trees stand, each one idea: strides, bows,
  toadstools, crows, a slalom, lianas, willow rods, lanterns, a whirl;
  what each is made of, its way and its net; the table's `figure` says where one comes
  in, `level.js` layFigure lays it, `FLOW.figures`); `liana.js` a
  liana he swings on (one hangs now and then from a branch two rows
  up: he takes hold of it by himself, a tap lets go, in the swing
  out, its flower gold, it throws him 10 m; `level.js` hangLiana,
  `player.js` hang, `FLOW.liana`; `art/liana.js`); `willow.js` a
  willow rod (a row's branch is one now and then: it bends under him
  and whips him up and across to the other tree, the further out he
  lands the higher, 6.5 to 13 m; `level.js` bendWillow, `player.js`
  updateBend, `FLOW.willow`; `art/willow.js`);
  `player.js` (who is played: the prince with his
  boost, Lord Springalot with his rocket; `FIGURES`), `chimney.js` (a hidden
  room), `enemies.js`,
  `platforms.js`, `pickups.js`, `powerups.js`; `fairy.js` the good fairy
  (Lady Sparkalot: an endless climb's three lives, `FAIRY`, and how she
  is seen bringing him back in a bubble, in the towers too; the rule is
  `world.js` fairyRescue, the time she holds until he boosts is
  updateHeld; what somebody says in a bubble is `speech.js`);
  `spells.js` the witch's spells (at Rapunzel's balcony on the way her
  trick does not wear off and somebody else climbs a sub-stage of its
  own up to a balcony of hers; from her third balcony on (489 m) she
  plays one at every balcony, and they take turns: the squirrel, the
  son, the frog, the fairy, the squirrel, and above the trees the frog
  and the fairy (`FLOW.legs.games`, `order`, `level.js` spellDue; with
  `?legs=0` by `SPELLS.at`, on the table's rows marked `game`), each
  a quarter harder than the one before it in the climb
  (`SPELLS.harder`, spellHarden);
  `frog`, he stays a frog, whose boost is his tongue, which pulls him
  up to the next row, a sub-stage of 180 m laid for it with lily
  pads, its weather rolled each time (rain, the golden hour, or the
  tower's own), and at its end Rapunzel kisses him: all his hearts,
  no life (`player.js` FIGURES.frog,
  TONGUE; `world.js` tongueTarget; `art/frog.js`); `son`: her bubble
  floats away with the prince and Lord Springalot flies after it, a
  flight through the forest, only where trees stand: his rocket's tank
  endless, the trees' boughs, some with a bramble under them, and
  great spiders' webs in his way, a floor now and then (`level.js`
  planFlight; `platforms.js` boughL, boughR; `enemies.js` GreatWeb;
  `world.js` meetBough; `art/trees.js` drawBough); `fairy`: her word
  is "Sleep!", the prince bounces on asleep and the player steers
  Lady Sparkalot under him with a cushion, every catch higher than
  the last; he drifts on in his sleep, so she has to keep up with
  him, and where he comes down on it adds to his drift (its middle:
  on he drifts; ahead: further; behind: held back or turned), a
  miss is a heart, her wand the boost, and at its end Rapunzel
  tickles him awake with her braid (`Catch`; `player.js`
  FIGURES.sleeper; `level.js` planCatch; `platforms.js` cushion;
  `art/sleep.js`); `squirrel`: her word makes an acorn of him, a
  squirrel snatches him ("Mine!") and carries him up the inside of its hollow tree, a
  narrow shaft: it runs up the bark by itself, a press is its leap
  to the other wall, past beetles, a woodpecker's beak, resin and
  the owls, acorns taken in the leap, and at the top Rapunzel trades
  a nut for him (`hollow.js` Hollow; `player.js` FIGURES.squirrel,
  updateRunner; `level.js` planHollow; `world.js` walls, drawHollow;
  `art/hollow.js`); `SPELLS`, `Chase`;
  the rows are `level.js` planSpell and makeSpellRow, who climbs
  `world.js` beginSpell and endSpell, the two scenes `finale.js` `spell` and
  `rescue`; the plan is `docs/plans/transformations.md`).
- `background.js` sky, tower, forest, trees and the drawing order;
  `atmosphere.js` fog, leaves, forest life; `weather.js` rain, snow,
  storm, golden hour, and when it is winter and Christmas (`art/xmas.js` what is put up for it; `lights.js` the
  strings of lights between the trees); `interior.js` the inside of the tower;
  `rooms.js` (the rooms above the belfry: greenhouse, kitchen, parlour,
  potion room, observatory; what each brings, its art in
  `art/greenhouse.js`, `art/kitchen.js`, `art/parlour.js`,
  `art/potions.js`, `art/observatory.js`; the parlour is a light room,
  its wall clad in panelling);
  `towerwall.js` (the wall in sections: what it is built of, what grows
  on it, what hangs on it and stands out from it, rolled for every round),
  `art/tower.js` the wall's looks, `art/cladding.js` more of them (slates, timber, wisteria),
  `art/hung.js` lanterns, torches, banners, niches, the clock, doves, gargoyles,
  `art/outline.js` the gallery round the tower, the oriel and the stair turret.
- `stages.js` the stages' themes and the towers they make; `lessons.js`
  the first tower's lessons (its lower part laid by hand,
  where the game waits; the pictures that say what to do are `hud.js`
  drawHint); `tips.js` a first climb's hints (the tutorial of the
  endless climb: cards that pop up in the round as it comes, STEER,
  BOOST, FALLING? BOOST!, BOOST THROUGH ENEMIES, BOUNCE ON ENEMIES,
  time standing still for the last four until it is done, the
  creatures for the last two laid while they are due, `level.js`
  layTip; `TIPS`; the card is `hud.js`
  drawTip, what is passed is kept by `main.js` `taught`); `story.js` the
  opening story; `origin.js` how it began (the story behind the game, a
  scene; art in `art/origin.js`); `finale.js` a tower's finale (he reaches Rapunzel's
  balcony, the witch makes the tower grow; art in `art/finale.js`; the
  plan is `docs/plans/towers.md`; and the shorter scene at her balcony
  on the way up the endless tower, `again`, `AGAIN`, the witch angrier
  each time and other lines each time, `AGAIN_LINES`; the tower's next
  rows pop up one after another while it grows, `world.js` growTop,
  popIn, `POP`);
  `settings.js` the settings and their sign; `controls.js` the
  controls, chosen and tried (a scene a device with a touch screen is
  shown once, at a start: a sign with the ways to steer and a lawn
  with nothing on it where each is tried, and the boost; `CONTROLS`;
  `main.js` mode `controls`); `stats.js` what was done in
  all the rounds (counted on the world's hooks, kept under a key of its
  own) and the screen that shows it; `input.js` keys, touch
  (hold, slide), tilt; `hud.js`, `title.js`, `sign.js` what is on screen
  beside the game.
- `gfx/renderer.js` the facade `g` (layers, pooled sprites, letter sheets,
  the effects), `gfx/atlas.js` the sprite atlas, `gfx/filters.js` the
  shaders; `art/` every sprite, drawn by code; `audio.js` every sound,
  synthesised; `music.js` the music (six scores played note by note on
  `audio.js`'s synthesizer: the signs' ballad, a round's romp, the
  tower's inside, a power-up's, a round's end, the squirrel's tree;
  who plays, the moods by
  where he is and what is about, a storm, the witch; `main.js` tune
  asks for one in every frame); `platform.js` the iOS shell's bridge; `perf.js` the
  readout; `dev.js` the URL helpers.
- `web/dev/sim.js` the simulator's bots; `tools/checks/` the checks;
  `docs/DESIGN.md` is long (4100 lines): read the section that is needed,
  not all of it.

## Run and test
- Serve: `python3 tools/serve.py` (port 8000, caching off). A plain
  `python3 -m http.server` lets the browser keep a stale module next to a
  fresh one after a change; if that happens, hard-reload (Cmd+Shift+R).
- Landing page: `python3 tools/serve.py --site` serves `site/` at `/` and
  `web/` at `/play/`, as deployed. `site/landing.js` draws with the game's
  modules (`art/*.js` builders, `sign.js` drawSign / drawRibbon /
  drawPlankTag / drawPlaque, `art/logo.js` drawWord): renaming or
  reshaping those breaks the landing page's pictures (the page then falls
  back to plain CSS), so check `/` after such a change. On a deployed URL
  the dev helpers go after `/play/`; `/?at=150` forwards there.
  A devlog episode: `python3 tools/devlog_add.py <youtube-url> "Title" "Text"`.
  Pictures for social media (Instagram profile pictures, from the game's
  own sprites): `node tools/social.mjs` saves the canvases of
  `site/dev/social.html` to `docs/social/instagram/` (needs `--site 8002`).
  The Game Center achievements' images, the same way: `node
  tools/achievements.mjs` saves `web/dev/achievements.html` to
  `docs/gamecenter/achievements/`.
- Dev helpers (all of them, word for word: `docs/HELPERS.md`; the
  code is `web/src/dev.js`): `?at=150` starts at 150 m (no ride down,
  no countdown); `?spawn=<kind>` puts a creature, power-up, weather or
  set piece near the start (`?at=150&spawn=hedgehog`,
  `?spawn=star`, `?at=150&spawn=gate`); `?place=inside|outside`,
  `?room=kitchen`, `?visit=kitchen`, `?wood=mist`, `?level=3` (that
  level's foot); `?at=60` is under Rapunzel's first balcony on the
  way (`&reached=3`, `&trick=frog`), `?at=336` under a climb's first
  door, `?at=470` under her third balcony (the squirrel's spell);
  `?legs=0` the endless tower without its legs (the table alone, doors
  by chance beside the way),
  `?spell=frog|son|fairy|squirrel|0`, `?hard=1` (her games at a
  hardness), `?rapunzel=0`; `?weather=`,
  `?season=christmas`, `?storm=8`; `?flow=0`, `?journey=0` the endless
  tower as it was; `?lives=1|5|inf`; `?who=lord`; `?dev=1` altitude,
  zone and the wall's recipe, `?wall=stone+ivy+...`; `?stages=1`,
  `?tower=3`, `?stage=4`, `?scene=finale|origin`; `?tutorial=1`,
  `?controls=1`, `?story=1`, `?origin=1`, `?splash=0`;
  `?perf=1`, `?res=`, `?fx=`; `?music=0|<mood>`. A plain start
  (nothing after the `?`) is the game as a player has it: how it
  began on a device's first start, the controls' scene once on a touch
  screen, the opening story, the hints. `window.game` is the canvas
  until the game is up: a check waits for `window.game.gfx`. A check
  that starts plainly in a phone's window keeps `ctl: 1` beforehand,
  or the controls' scene comes first; `begin(page)`
  (`tools/checks/lib.mjs`) is PLAY and CLIMB.
- Sounds: `web/dev/sounds.html` has a button for every sound of
  `web/src/audio.js` and every mood of `music.js` (the list is
  `web/dev/sounds.js`: a new sound goes in there too, or `sounds.mjs`
  fails). Nothing here can hear: a sound is rendered into a buffer and
  measured.
- Sprite sheet: `web/dev/sprites.html`. A drawn picture can be brought
  onto the art grid with `python3 tools/pixelate.py <src.png> <out.png>
  --width 150` (one image pixel = one art pixel).
- Simulator: `node tools/analyze.mjs http://localhost:8000/dev/sim.html
  40 good bold` (also `kid`, `cautious`); then `<cap> <seedBase>
  <startM> <place> <gates> <vaults> <towers> <who> <lives>`. The game as
  played: `... 40 good bold 3000 1 0 outside on on off prince 3` (three
  lives, the good fairy); the baselines are by one life. `TUNE='{...}'`
  before it tries other numbers or switches a rule off
  (`{"flow":{"on":false}}`, `{"flow":{"legs":null}}`,
  `{"spells":{"on":false}}`, `{"doors":"all"}`, ...): every argument
  and switch is in `docs/HELPERS.md`. The measure of the endless climb
  is the census: `node tools/census.mjs 40 good bold 5000 3` (also
  `kid cautious 2000 3`) says stretch by stretch who is new, how many
  creatures there are to 100 m, hits, lives lost, when her balconies
  are reached, and what is off against its targets (one new creature
  to a stretch, no step in the creatures' number, a first level nobody
  loses, a beginner at her second balcony). A first climb's cards the
  same way: `node tools/firstclimb.mjs 40 kid cautious 150`.
- Checks before a push: `tools/checks/` (its README says what each one
  goes through, one row each). `tools/checks/identity.sh` runs the
  simulator on fixed seeds against the reports in
  `tools/checks/baseline/`: a change that is only for the eye must leave
  them exactly as they are. `levels.mjs` holds the table of levels to
  what it promises. Most element checks were written against the
  climb as it was before the levels (heights, `?prologue=0`) and
  fail for that alone: bring one up to date when its element is
  touched. `shots.mjs outside 20,180,420` takes
  pictures at heights. After any change to the art, `atlas.mjs`: every
  sprite on the art grid, and the art within its budget (it says where
  the size goes). A new check gets its row in the README, not here.
- Headless browser checks need Playwright (on this machine:
  `/opt/node-tools/node_modules/playwright`, Chromium with
  `--enable-unsafe-swiftshader` for WebGL). Software WebGL is slow, so
  screenshots are reliable but the climb bot is not; use the simulator for
  gameplay numbers.

## iOS shell
- `ios/` wraps `web/` in a native WKWebView app (Swift, UIKit, no
  Capacitor). The project references `../web` as a folder, so the current
  checkout is what runs on the phone. `ios/README.md` has the details and
  the TestFlight steps.
- Phone first, TestFlight later: changes are played on Simon's own iPhone
  ("Simmi") from the checkout, `tools/ios_run.sh [device] [launch args]`
  builds, installs and launches (or Run in Xcode). TestFlight is for a
  first version worth handing out, not for every change.
- The project is generated: edit `ios/project.yml`, run `xcodegen generate`
  in `ios/`, commit both. Version and build number are in
  `ios/Version.xcconfig` (bump the build before every upload).
- TestFlight: `tools/ios_upload.sh` archives and uploads from the checkout
  (master, committed); `ios/README.md` has the sign-in fallbacks.
- The game talks to the shell only through `web/src/platform.js` (storage,
  tilt, haptics, pause, safe area); in a browser every call there is the
  plain web API, so the web version must stay byte-for-byte the same in
  behaviour. Platform workarounds stay in `audio.js`, `input.js`, `main.js`.
- Debug builds take launch arguments `-gameQuery "at=150&dev=1"` (the URL
  helpers above) and `-gameEval "<js>"` (a script after load).

## Conventions
- Logical width 768; the height is 1364 in a 9:16 window and in the
  simulator and follows the screen on phones (`H` in `config.js`, read live;
  `SAFE` keeps the HUD out of the notch and the home indicator; the sign
  screens are laid out for 1364 and centred). World y up, 100 px = 1 m,
  `beat` = 300 px. The picture is drawn at one backing pixel per logical
  pixel on every screen (`RESOLUTION` in `config.js`) and scaled up by
  the screen.
- Drawing goes through the renderer facade `g` (`web/src/gfx/renderer.js`);
  gameplay code never touches PixiJS. Pass `glow` on draw calls for bloom.
  `g.dark(amount)` makes a frame dark and `g.lamp(x, y, r)` lights it.
  `g.mark()` before a thing's draw calls and `g.scaleSince(x, y, s)`
  after them set it smaller or bigger as a whole (a thing that pops up).
  A rectangle, a line and a letter are sprites from the one atlas (one
  draw call); a vector shape (`g.path`, `g.circle`) is built again every
  frame, so none in anything that is drawn in numbers.
- What a frame costs matters on the phone (`docs/plans/performance.md`):
  nothing allocated per frame for what there is much of, no text whose
  words change outside the game's font, no new full-screen pass that runs
  all the time.
- Who plays: mostly adults (they are the ones who have the iPhone and buy
  it), children too. So it is cute, cheerful and easy to pick up for
  anybody; hazards telegraphed, no trap without a way out. Children are
  no longer the measure of how hard a thing may be.
- It is a fairy tale: an enemy may well be a fabled creature, the
  witch's side above all (her apprentice, wisps, imps), a little
  uncanny and still sweet.
- Commit messages describe the change and the measured effect; no model
  names in commits, code or docs.

## Sprite style
The procedural sprites follow `docs/ART.md`, imported here so every
session starts with it (keep it to about a page, it costs context each
time):

@docs/ART.md

## Where we are
The handoff, imported so every session starts with it (keep it to a page):

@docs/STATUS.md
