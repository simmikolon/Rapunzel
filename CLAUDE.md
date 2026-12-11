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
  gift, `FLOW.wave`, the rooms behind its doors, `FLOW.visit`: a door
  from outside leads into one of ten rooms, each a stretch of its own
  that ends with a door out, Rapunzel's balcony on the way, `FLOW.top`:
  a top again and again, further apart each time, where she fills his
  hearts and gives a life and the witch makes the tower higher,
  the crow's patrol and the window guard's stance, the witch's aim
  and the guard's halberd, the word the guards say in a speech bubble,
  the bat's drop, what can be come
  down on and what a hit does to his jump, chains, an edge that
  forgives, `FLOW`; the towers' stages keep the old rules); `journey.js`
  what a height of the endless tower is to the eye, who lives there and
  how hard it is (twenty-three woods of 90 m in five chapters, the first of one wood, a chapter
  the climb to one of Rapunzel's first five balconies; from the third on
  a chapter begins with the two stretches of the witch's spell and has
  rooms among its woods, behind doors that have to be gone through, one
  in the third, two in the fourth, three from the fifth on, `doors`,
  `level.js` planMust: a stretch marked ROOM in the table; each wood a row
  of a table: its sky and light, trees, fog, leaves, lights, who lives
  in it and who comes into the tower with it, which power-ups hang in
  it, its weather, its wall (bare but for what the wood names: the
  wall's skins, growths and ornaments come in a chapter at a time); one goes over into the next in a stretch's
  rest and its name is said; above them the birches up to her sixth
  balcony, the trees' end at 3405 m, and the tower of old from there;
  `curve` says how hard a height is, a line to a balcony: the tier its
  rows are built by, the creatures to 100 m, how likely one is rolled;
  the plan is `docs/plans/endless-progression.md`; `JOURNEY`, `SCENE`,
  which `altitude.js` reads a height through, setScene; a tower's stage
  knows none of it); `player.js` (who is played: the prince with his
  boost, Lord Springalot with his rocket; `FIGURES`), `chimney.js` (a hidden
  room), `enemies.js`,
  `platforms.js`, `pickups.js`, `powerups.js`; `fairy.js` the good fairy
  (Lady Sparkalot: an endless climb's three lives, `FAIRY`, and how she
  is seen bringing him back in a bubble, in the towers too; the rule is
  `world.js` fairyRescue, the time she holds until he boosts is
  updateHeld; what somebody says in a bubble is `speech.js`);
  `spells.js` the witch's spells (at Rapunzel's balcony on the way her
  trick does not wear off and somebody else climbs a sub-stage of its
  own up to a balcony of hers; which at which balcony a climb rolls,
  `SPELLS.roll`: none at her first, from her second at every one, each harder the
  higher it is cast (`SPELLS.harder`),
  among the trees the squirrel's, the frog's or the son's out of a
  shuffled bag, in the sky the fairy's; a table in the roll's place is
  `SPELLS.at`;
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
  BOOST, BOOST THROUGH ENEMIES, BOUNCE ON ENEMIES, time standing still
  for the last three until it is done; `TIPS`; the card is `hud.js`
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
- Dev helpers: `?at=150` starts at 150 m (and skips the ride down and the title's countdown), `?spawn=squirrel` puts one on the
  next branch, `?spawn=storm|stork|updraft` for the sky elements,
  `?spawn=guard|pot` on the next balcony, `?spawn=grabber` in the nearest
  window above, `?at=2180&spawn=scissors` brings the witch with scissors at once (in the endless tower she has them from 2160 m),
  `?spawn=star|cloak|spring|magnet|feather` hangs that power-up above the prince,
  `?spawn=bat` hangs a bat under the next branch, `?at=1640&spawn=flock` builds a
  flock of starlings a dozen metres above the start (the endless tower has flocks from 1620 m), `?at=1180&spawn=greatweb` hangs a great web above the prince
  (the web of the son's flight, in the plain tower from the cobweb wood on; `level.js` GREATWEB), `?spawn=magpie` hangs an arc of suns above the prince with a
  magpie who is after it (`art/magpie.js`; she costs no heart), `?at=150&spawn=hedgehog` puts a hedgehog on the next branch
  (`art/hedgehog.js`; not to be landed on, the boost throws him on his back), `?at=480&spawn=gargoyle&wall=gargoyles` wakes a living gargoyle
  among the wall's own (`art/gargoyle.js`; he glides to the other edge), `?at=70&spawn=apprentice` has the witch's apprentice cross the
  picture (`art/apprentice.js`; her hat over her eyes, she flies into the trunk), `?at=150&spawn=wisp` hangs a will-o'-the-wisp above the prince
  (`art/wisp.js`; it follows him for a few seconds; inside they live where the lights are out), `?at=260&spawn=imp` seats an imp on the next branch (above the
  trees, `?at=3600`, on a balcony; `art/imp.js`; he lobs the witch's potion flasks), `?place=inside&room=kitchen&at=50&spawn=gingerbread` stands a gingerbread man on the next ledge (`art/gingerbread.js`; he
  runs away and costs no heart), `?place=inside&room=greenhouse&at=50&spawn=snapper` stands a snapping plant on the next ledge (`art/snapper.js`; shut it
  is a spring, open it bites), `?place=inside&room=parlour&at=50&spawn=cuckoo` hangs a cuckoo clock on the pillar over the next ledge (`art/cuckoo.js`;
  on the tick the cuckoo shoots out over the ledge), `?place=inside&room=potions&at=50&spawn=broom` sets a broom walking on the next ledge (`art/broom.js`; it sweeps him aside
  and costs no heart), `?place=inside&room=observatory&at=50&spawn=starsprite` sends a star sprite round the next chandelier (`art/starsprite.js`;
  in that room the hoop of planets),
  `?len=stub|short|long` makes every branch that class, `?dev=1` shows
  altitude, zone and the wall's recipe, `?fx=off|bloom|lines|full` (the glow, the scan lines, both), `?veil=0.3` sets how strongly the
  tower's wall is set back outside (0 to 0.9), `?wall=stone+ivy+lanterns+gargoyles+both` shows one
  recipe of the tower's wall all the way up (what it is built of, `stone|worn|mended|slate|timber`, what
  grows on it, `ivy|moss|briar|wisteria`, what hangs on it, `lanterns|banners|torches|niches`, what runs under its
  string courses, `arches|dentils|checker|tiles`, what stands out at its
  edges, `gargoyles`, its landmarks, `rings|oriels|both|clocks|turrets|all`; any of them alone, or `plain`;
  `web/src/towerwall.js`), `?place=inside|outside` picks
  where an endless round is climbed, begun from the title at once (a round
  begun inside is the inside as it was, by its height and without end, until
  he goes out by a door; inside,
  `?spawn=guard` stands on the next gallery, `?spawn=grabber` in the
  nearest hatch of a pillar, `?spawn=bat` hangs under the next ledge,
  `?spawn=web` spins a spider's web under it, `?spawn=cat` sits the witch's cat on it, `?spawn=ghost` sends a ghost, `?at=150&spawn=stairs` builds a flight
  of stairs above the start). `?at=150&spawn=gate` puts a gate to the
  other place above the start, in either place;
  `?place=inside&at=50&spawn=vault` puts a golden door to the treasury
  above the start (`vault1` to `vault6` pick the room's first section);
  `?place=inside&at=200&spawn=dark` puts the lights out above the start;
  `?at=150&visit=kitchen` puts that room behind every door of the endless
  tower (`hall|guards|library|belfry|dark|greenhouse|kitchen|parlour|potions|observatory`;
  `level.js` VISITS, `flow.js` `visit`: a door some 25 m above the start
  leads into it, and it ends with a door out 80 to 170 m higher; without
  the helper the only doors into the tower are those that have to be
  gone through, the first at about 710 m, `?at=690`, each over a floor
  across the width with nothing above it, the room behind it 90 m;
  `?doors=0` is the journey without them, every stretch a wood and doors
  by chance from 105 m, as it was);
  `?at=60` starts the endless tower under Rapunzel's first balcony on
  the way (at about 77 m; the next ones at about 437, 1067, 1787 m:
  `?at=420`, `?at=1050`), `&reached=3` is a climb in which he has
  reached her three times already (the witch as angry), `&trick=frog`
  her trick (`flow.js` `top`, `finale.js` `again`); `?rapunzel=0` is
  the endless tower without her balconies on the way (to compare, and
  for a check that builds the tower ahead: the plan ends at a balcony);
  `?at=60&spell=frog` casts the witch's spell at every one of her
  balconies on the way (he stays a frog and climbs with his tongue up
  to Rapunzel's kiss), `?at=60&spell=son` the other one (her bubble
  floats away with the prince, Lord Springalot flies after it through
  the trees' boughs; only where trees stand, so at her first five
  balconies and not at her sixth); in a climb they are rolled
  (`SPELLS.roll`): none at her first balcony, from her second
  (`?at=420&reached=1`) every balcony casts one, among the trees the
  squirrel's, the frog's or the son's, in another order every climb,
  and her sixth (`?at=3390&reached=5`), the first above the trees,
  casts the fairy's for certain;
  `?at=60&spell=fairy` casts the third one at every balcony (the
  prince asleep, Lady Sparkalot under him with her cushion);
  `?at=60&spell=squirrel` the fourth (the prince an acorn, the
  squirrel up its hollow tree; only where trees stand);
  `?spell=0` is the endless tower without her spells
  (`web/src/spells.js`);
  `?room=greenhouse|kitchen|parlour|potions|observatory` makes every height inside
  that room (`web/src/rooms.js`; in the endless tower they come from 550 m
  on, in stages a theme names its room);
  outside, `?at=150&spawn=dark` puts the dark wood there (no light through the
  leaves, the prince carries a lantern; `world.js` WOOD, `art/darkwood.js`).
  The endless tower's journey (`web/src/journey.js`): `?wood=mist` starts
  at that wood's foot
  (`edge`, then `acorns|lanterns|deep|leaves`, then
  `rain|twilight|mist|giants|thicket|glade`, then
  `witch|cobwebs|whispers|dark|winter|high`, then
  `autumn|oaks|imps|watch|storm|keep`: the five chapters, the first two
  of each from the third on the witch's spell's backdrop; `&at=`
  another height), `?at=2700` among the
  birches, `?at=3500` above the trees, `?at=4100` under the night
  sky; `?journey=0` is the endless tower with its scenery by the height,
  as it was (the trees' end at 460 m, night at 700 m), to compare.
  `?weather=rain|storm|snow|blizzard|golden|clear` sets the weather outside for a
  visit (`web/src/weather.js`), `?season=christmas|winter|summer` whether the lawn
  is snowed in and Christmas put up (`web/src/art/xmas.js`: a fir and a snowman on the lawn, garlands and wreaths on
  the tower, the strings of lights in its colours, the prince's cap, a garland on the title's sign, a sleigh across the
  moon at night (`&at=4100`), and inside a fir in the hall and in the parlour, garlands on the walkways and a star in
  every window; `winter` is the snow without it), `?storm=8` brings the endless tower's
  first storm after 8 s. `?flow=0` is the endless tower as it was before
  its casts, its budget and its other rules (who can be come down on,
  what a hit does to his jump, the witch who takes aim, the guard
  whose halberd is what hurts, the bat that drops clear first, chains,
  an edge that forgives; `web/src/flow.js`), to compare.
  The towers (`docs/plans/towers.md`): a
  tower is a row of stages from the lawn to Rapunzel's balcony, and each
  tower climbed makes the next one higher. What each stage is
  (place, the height it is taken from, length, wall, weather, dark, golden door) and
  which stages make which tower are written down in `web/src/stages.js`
  (`THEMES`, `STAGES.towers`).
  A first climb's hints (`web/src/tips.js`; the tutorial): cards that
  pop up in the endless climb as it comes, the picture climbing as
  always, for a device that has not been taught, on a plain start
  (nothing after the `?`: no helper's visit and no check has them).
  `?tutorial=1` tells them all on a visit, in the endless tower, and
  keeps nothing; in the app `-gameQuery "tutorial=1"`.
  The first tower's lessons (`web/src/lessons.js`): its
  lower 43 m are the same every time (steer right, steer left, the bow,
  the boost, the boost through a crow), and pictures say what to do until
  they have been passed once on a device; `?stages=1&tutorial=1` shows
  the pictures on a visit (and begins at the first tower), `?tutorial=0`
  never.
  The towers are out of the menu since 2026-12-08 (`stages.js` TOWERS,
  `menu`: true, and the switch ENDLESS or TOWERS is back on the screen
  behind PLAY): they are for a visit that asks for them.
  `?stages=1` has the towers for a visit (`?stages=0` the endless tower
  as it comes), `?tower=3`
  begins at that tower's foot, `?stage=4` at that stage's door (counted
  through all the towers), `?lives=5` (or `inf`) sets the lives of a
  tower, and of an endless climb (three in each: a fall or a last heart
  costs one and the good fairy brings him back, time standing still
  until he boosts, `web/src/fairy.js`; `?at=150&lives=1` is a climb
  without her) (`?place=`, `?at=` and
  `?spawn=` mean the endless tower).
  The title is a small sign with PLAY (over it his best height, once he
  has one; no word for a mode), which leads to the screen behind
  it (a sign as high as the screen, nothing of the game behind it; the
  mode `towers`, `web/src/title.js` drawTowers): the endless climb's,
  which is the game. Its picture of the tower without end with
  Rapunzel's balconies on the way, its board with one choice, the
  weather all the way (`main.js` endless, setEndless; `title.js`
  drawEndless), his best height and how often he has reached her in one
  climb (`main.js` keepTops), and CLIMB, which begins the round; MENU
  out of a round leads back to it. It always starts on the lawn, and the
  tower's doors are always open, a room behind each (no choice: they
  were one until 2026-12-08). The title's STORY board tells how it began
  (`web/src/origin.js`), its STATS board leads to the stats' screen
  (`web/src/stats.js`). A menu's sign is as high as its rows (`sign.js`
  signOf): add a row to its table, not a y by hand. In a check,
  `begin(page)` (`tools/checks/lib.mjs`) is PLAY and CLIMB. A plain
  start is the endless climb, whatever a device has kept; a visit with
  `?stages=1` (or the key T on the title) has the towers' screen in its
  place: the chart of the seven, a tap chooses the one to climb, each
  tower's stars and numbers, and CLIMB (a check that wants the towers
  asks with `?stages=1`). Nothing chooses a climber: Lord Springalot is
  for trying things out, by `?who=` or the key C. `?place=`, `?at=`,
  `?spawn=` and the keys O, I mean the endless tower as it comes, begun
  from the title at once and with none of the screen's choices in it
  (`main.js` direct), for the visit only.
  How it began (`web/src/origin.js`, art in `art/origin.js`): the story
  behind the game told as a scene, the family on a lawn where the tower
  comes up out of the grass. A device's first plain start tells it, in
  the opening story's place, and the title's STORY board tells it
  again; `?scene=origin` shows it, `?origin=1` tells it at a visit's
  start, `?origin=0` does not (a visit with `?story=`, `?at=`,
  `?spawn=`, `?place=`, `?stage=` or `?tower=` never does).
  The opening story (`web/src/story.js`, told before the title: once per
  device in a browser, at every start in the iOS shell; a device's very
  first start tells how it began instead; INTRO on the settings' sign
  tells it again): `?story=1` tells it on a visit, `?story=0` does not.
  The controls, chosen and tried (`web/src/controls.js`): a device with
  a touch screen is asked once how it wants to steer, on a plain start
  before the title (after how it began on a first start), in a scene
  where each way and the boost can be tried; `?controls=1` shows it on
  a visit (with keys: what the keys are) and keeps nothing, in the app
  `-gameQuery "controls=1"`; TRY THEM OUT on the settings' sign shows
  it again. A check that starts plainly in a phone's window keeps
  `ctl: 1` beforehand, or the scene comes first.
  The splash (`web/src/splash.js`): up while the game loads; a plain
  start (nothing after the `?`) keeps it for 1.8 s at least and fades it
  into the game, a tap ends the wait. `?splash=1` shows it so on a visit
  with a helper, `?splash=8` keeps it for 8 s, `?splash=0` shows none.
  `window.game` is the canvas until the game is up: a check waits for
  `window.game.gfx`.
  A tower's finale (`web/src/finale.js`; in a round it follows the landing
  on Rapunzel's balcony): `?scene=finale` shows it by itself, `&tower=3`
  another tower's, `&top=300` its top at another height, `&who=lord` with
  Lord Springalot; `?trick=bubble|shove|frog|bolt|poof` is the witch's
  trick in every finale of a visit (they take turns from tower to tower).
  Performance (`docs/plans/performance.md`): `?perf=1` shows frame times,
  where they go and the longest frames (`web/src/perf.js`; a tap on its
  numbers takes the next drawing resolution, a tap on its graph hard or
  smooth pixels), `?res=1.5|1.25|1|0.75|0.5|screen` sets the resolution in
  backing pixels per logical pixel, `?px=hard` scales the picture up
  with hard pixels, `?letters=0` has the browser paint every text as
  before the letter sheets (to compare).
  Who climbs (`web/src/player.js` FIGURES; nothing on the title chooses): `?who=lord`
  has Lord Springalot climb the tower on a visit, with the prince's jump and
  a rocket for the boost (hold it); `?who=prince` the prince.
  The chimney (a hidden room, `web/src/chimney.js`):
  `?place=inside&at=50&spawn=chimney` puts a fireplace above the start;
  through it somebody small is played, up the shaft and out by its soot door.
- Sounds: `web/dev/sounds.html` has a button for every sound of
  `web/src/audio.js` (the list is `web/dev/sounds.js`: a new sound goes
  in there too, or `sounds.mjs` fails). Nothing here can hear: a sound
  is rendered into a buffer and measured.
  The music (`web/src/music.js`): a button for each of its moods on the
  same page; `?music=0` is a visit without it, `?music=inside` (or
  `sign|outside|sky|vault|storm|witch|dark|power|over|hollow`) a round in that mood
  wherever he is; MUSIC on the settings' sign is the player's switch.
- Sprite sheet: `web/dev/sprites.html`. A drawn picture can be brought onto
  the art grid with `python3 tools/pixelate.py <src.png> <out.png> --width 150`
  (one image pixel = one art pixel); the title uses the procedural wordmark
  in `web/src/art/logo.js` for now.
- Simulator: `node tools/analyze.mjs http://localhost:8000/dev/sim.html 40 good bold`
  (also `kid`, `cautious`; then `<cap> <seedBase> <startM> <place> <gates> <vaults>`, e.g.
  `... 40 good bold 2300 100 1650` measures the sky from 1650 m and
  `... 40 good bold 1500 1 0 inside` the inside of the tower; `off`
  for `<gates>` runs the tower without gates, a second `off` without
  treasuries: `... inside off off` is the inside's baseline; an eleventh argument
  `on` (or a number of lives, or `inf`) climbs the towers:
  `... 40 kid bold 300 1 0 outside on on on`; a twelfth says who climbs,
  `prince` or `lord`: `... 40 good bold 1500 1 0 outside off on off lord`,
  and `TUNE='{"rocket":{"accel":2500}}'` before it tries other numbers for him;
  a thirteenth is the endless tower's lives: it is measured by one, how
  far a life gets, as the baselines are, and `... 40 good bold 3000 1 0
  outside on on off prince 3` is the game as played, with the good
  fairy; the towers are measured with her, and
  `TUNE='{"fairy":{"towers":false}}'` is the towers with the door for a
  life lost, as they were; `TUNE='{"flow":{"on":false}}'` is the endless
  tower without its casts and its budget, as it was,
  `TUNE='{"journey":{"on":false}}'` the endless tower with its scenery
  and its creatures by the height, as it was; `TUNE='{"spells":{"on":false}}'`
  the endless tower without the witch's spells, `{"spells":{"force":"frog"}}`
  (or `"son"`, `"fairy"`, `"squirrel"`) one at every balcony, `{"spells":{"at":[null,"son","son"]}}` a table in the roll's place, the son
  at her second and third balcony (`[null,"squirrel","son","frog",null,"fairy"]` is the order of old; the report has a line for them); the bots go through
  a door only when its landing is the better thing to land on, so
  `TUNE='{"doors":"all"}'` has them take every door, which is how the
  rooms behind the doors are measured (the report has a line for them),
  and `TUNE='{"doors":"all","flow":{"visit":null}}'` is the same with the
  inside without end, as it was). Target for
  a good bold run: 0.8 to 1.5 hits per 100 m in every zone, median height
  not collapsing, falls not above half the deaths. (The endless tower
  begins under that on purpose: outside its hits rise from about 0.1 at
  the lawn to 0.7 at 1300 m and 1.0 from 2500 m, by `JOURNEY.curve`,
  one line to a balcony, `web/src/journey.js`; inside, in a round begun
  there, 0.7, by `FLOW.per100`, `web/src/flow.js`. Within a stretch of 90 m
  they come in a wave, most at its peak and nearly none in its rest:
  the report says where in a stretch they fell, and what the rests
  gave; `TUNE='{"flow":{"wave":null}}'` is the stretch as it was.)
- Checks before a push: `tools/checks/` (its README says what each does).
  `tools/checks/identity.sh` runs the simulator on fixed seeds against the
  reports in `tools/checks/baseline/`: a change that is only for the eye
  must leave them exactly as they are. `flow.mjs` plays through the
  browser flow and the landing page, `stages.mjs` through a stage's end,
  its door and a fall, `story.mjs` through the opening story, `finale.mjs` through a tower's finale, `origin.mjs` through how it began (the scene behind the game: the lawn without a tower, the drawing, the little tower, ten years, mum, who each becomes, the tower and the braid, whom it is for; a device's first start, the title's STORY board), `settings.mjs` through the
  settings' sign and the ways to steer, `splash.mjs` through the splash (its picture, the wait of a plain start, a tap, a helper's visit, a start that fails), `tips.mjs` through a first climb's hints (who is told: a plain start on a device that has not been taught, `?tutorial=1`; not a visit with a helper, not the first tower; STEER with the round going on, BOOST, BOOST THROUGH ENEMIES and BOUNCE ON ENEMIES with time standing still, each with its card, its pictures and its deed; the picture climbing meanwhile; a press too early; what he does by himself; three times in vain; kept on the device, learned with the last; the good fairy's hold beside it), `controls.mjs` through the controls' scene (who is asked: a plain start of a device with a touch screen that has not been asked, after how it began on a first start; not a visit with a helper, not with keys, not twice; the lawn with nothing on it; the ways' boards, the choice kept at once, DONE; trying, stepped by hand: the hop under the sign, right, left, the boost, the stars, the picture going up with a boost and down again; the touches themselves, a held side, the flame, a sliding finger, the lean granted and refused; with keys by `?controls=1`; in the app; TRY THEM OUT on the settings' sign), `lessons.mjs` through the first tower's lessons (the layout and what is in whose reach, the waiting, the pictures, the rescue, the crow that keeps over him and the boost through it, passed and kept, who sees none), `stats.mjs` through the counting, the keeping and the stats' screen, `endless.mjs` through the endless climb as the one mode on the screen behind PLAY (no switch and no towers there, a device that had chosen the towers; its one choice, the weather; the doors always open; no start to choose; the towers on a visit that asks for them), `rooms.mjs` through the rooms above the belfry, `snow.mjs` through how the snow's flakes move, `christmas.mjs` through when Christmas is and what is put up for it, `magpie.mjs` through the magpie (her theft, the pogo that gives it back doubled, her nest, her plan), `hedgehog.mjs` through the hedgehog (no pogo, the boost throws him over, his belly a trampoline, where he lives), `gargoyle.mjs` through the living gargoyle (asleep on the wall, his waking and his glide, how he is broken, where he sits), `apprentice.mjs` through the witch's apprentice (her crossing, the trunk, how she is sent tumbling, her plan), `wisp.mjs` through the will-o'-the-wisp (dozing, waking, following, tiring, how it is put out, its light in the dark, where it lives), `imp.mjs` through the imp (his seat, the wind-up and the flask's arc, what a flask is to the shield and the cloak, how he is knocked off, where he sits), `gingerbread.mjs` through the kitchen's gingerbread man (his fright, his run and his leap, the crumbs and the suns, the cloak, where he stands), `snapper.mjs` through the greenhouse's snapping plant (its beat, the spring and the burped sun, the bite, the boost, the cloak, where it stands), `cuckoo.mjs` through the parlour's cuckoo (its beat, the peck, the springboard, the ledge's free end, the cloak, the boost, where its clock hangs), `broom.mjs` through the potion room's broom (its walk, the sweep, the shove, the cloak, how it is knocked over and gets up again, where it walks), `starsprite.mjs` through the observatory's star sprite (its ring, near and far, the sting, the stardust, the cloak, the boost, where it rides), `fairy.mjs` through the good fairy (the endless climb's three lives, a fall and a last heart, the time that stands still, the bubble and where it waits, her word and what the picture asks, the boost that costs none, what cannot touch him, the round's end, the towers with her and without, the treasury as it was, the simulator's one life and three), `cast.mjs` through the endless tower's flow (a stretch's cast and who comes in when, the budget's line and no heaps, a room's own, the crow's patrol, the window guard seen and his wind-up, the witch's wait, the old rules for the towers and with `?flow=0`), `pogo.mjs` through what can be come down on in the endless tower and a hit's throw (the witch, her scissors, a window guard's pike, a flowerpot, a flask beaten from above; the hedgehog and the plant's open mouth not; he keeps his way up when hit; the towers and `?flow=0` as they were), `witch.mjs` through the endless tower's witch (she keeps above him, takes aim at the far edge and only then dives, slower low down; the old rule), `guard.mjs` through the endless tower's guard (his body hurts nobody, the halberd levelled and held, the thrust from below and from the side, the halberd come down on, the word he says in a speech bubble; the old rule), `bat.mjs` through the endless tower's bat (woken it drops clear of its roost, the pass bites only once clear of him, a pogo and the boost from the moment it lets go; the old rule), `chain.mjs` through the endless tower's chains (a pogo gives boost back, a second and third with no landing in between give more, suns, a higher throw, the count and its note; a landing and a hit end it; the boost through a creature is a link, and a creature is one once; the old rule), `edge.mjs` through the endless tower's forgiving edge (past an end by less than 16 px he lands on it, further out he falls, over it nothing changes, not on the way up; the old rule), `gates.mjs` through the endless tower's gates (one every 100 to 160 m all the way up, outside and inside; what stands opposite the landing, above the trees a cloud; through one at 1000 m both ways and what is under him then; none in a tower's stage), `visits.mjs` through the rooms behind the endless tower's doors (walked on fixed seeds to 6000 m: every door from outside leads into a room, its name said; the bag of ten, none again before all have been, the gentle four low down, the dark rooms from 500 m; a room its zone, its looks and its own creature at any height; no door out on the way; a room a stretch of its own, 80 to 170 m, one arc or two with a rest between, its cast of those who live in it, inhabited from its door; its end a floor across the width, the door over it, nothing above, the picture kept; outside again at that height and the next door 100 to 160 m on; the dark rooms' lights; a golden door in one room of three; then stepped by hand: "To the door!", a fall at the end that is a ride back up and one lower down that costs a life, a treasury in a room and the end built again, out into the sky; the old rule, `?flow=0`, a round begun inside, a tower's stage), `waves.mjs` through the endless tower's waves (a stretch as an arc in the plan: the quiet beginning with only its lead, the peak at two thirds, nobody in the rest; who opens a stretch; higher peaks above the line's end and no heap; the rest's floor across the width and its gift, a heart if one is missing, else a lantern that stays; no hearts by chance; the witch who keeps to the rise and flies on over a rest; the old rule, a tower's stage, `?flow=0`), `journey.mjs` through the endless tower's journey (the table: twenty-three woods, five chapters that end at Rapunzel's first five balconies, the trees' end at her sixth, everybody coming in with one wood; what a chapter has: crows alone and no power-up in the first (one wood), the super jump alone in the second, rain from the third, snow in the winter wood and a storm in the stormy wood alone; the curve, rising all the way and beyond its last line; the scene: a few leaves from the start, the deep forest with leaves and no fog, the misty wood with fog, nothing jumping on the way up, the tower of old above the woods at a slower pace; who has the journey and who has none: `?journey=0`, `?flow=0`, a tower's stage, the story's tower; the plan on fixed seeds to 3100 m: nobody below his wood or in a wood that does not name him, more from chapter to chapter, the power-ups a chapter at a time, balconies only among the birches and above, no cloud below 2600 m, the first door from 105 m, great webs from the cobweb wood on; a wood's weather and wall; its name said; the dark wood; a picture of every wood), `doors.mjs` through the doors that have to be gone through and the wall that comes in a chapter at a time (the table: no room in the first two chapters, one in the third, two in the fourth, three from the fifth on, never a chapter's last stretch; no door below the first; its floor across the width, nothing above, the picture kept, "To the door!", a fall that is a ride back up; the room a stretch long, out again in its stretch's rest, the next door planned; `?doors=0`, a round begun inside, a tower's stage; the wall on fixed seeds: nothing on the first chapter's, ivy, moss and lanterns in the second, and so on up to the gargoyles and landmarks of the fifth; no strings of lights before the lantern wood), `rapunzel.mjs` through Rapunzel in the endless tower (the plan built ahead on fixed seeds to 3200 m: her balcony six times on the way, further apart each time, over the first rest's floor from its height, nothing above, no door near, the picture kept; the same through every door: never inside, built again outside after a room; then stepped by hand: the HUD's line, "To Rapunzel!", a fall that is a ride back up, the landing with hearts and a life, the shorter scene and what is said and shown, the tower's top going up out of a picture that does not move, its next rows popping up from the floor upwards while it grows and all there before he is back, the round on again; six times in a climb: her five tricks in turn, the witch angrier and other lines each time, lives up to five and suns beyond; a tap skips, and nothing pops then; a climb of one life; the summary's row; who has none: `top` null, `?flow=0`, a tower's stage, the inside; the simulator), `spell.mjs` through the witch's spell, the son to the rescue, a flight through the forest (the rule: a climb rolls its spells, none at her first balcony, from her second at every one, among the trees a shuffled bag of the squirrel, the frog and the son, in the sky the fairy's; a table in the roll's place; forced, the son at her first five and not at her sixth, above the trees; the plan built ahead on fixed seeds to 3200 m without the spells, as the game has them and with the son's forced: her six balconies where they stood, a balcony of the spell's own after each one it is cast at, the flight between them: a row every 600 px, every sixth a floor, the row after a floor empty, in every other boughs out of the trunks with a gap between them or a great web with a way past on either side, the gap narrower toward the end, the first four boughs without thorns and more with a bramble after, the way through winding no further than he can steer, a bough its tree's own, nobody but crows, suns along the way through; then stepped by hand: the scene in which it is cast, Lord Springalot climbing, his bounce the prince's, his card, the rocket's tank that does not run down, its pace, the sink with the flame out, from floor to floor with the bubble ahead a station at a time; a bough from below, a bramble and none right after one, a bough's tip, a landing on it; a fall, the good fairy's bubble waiting in the air under the way on; a great web that holds a burning rocket, three taps, the spider's bite, the star; the bubble by her roof, the rescue moment by moment, the prince climbing on, the counts; a tap skips; a heart on a floor; who has none: `?spell=0`, above the trees, Lord Springalot himself, `?flow=0`, a tower's stage; the simulator; `rapunzel.mjs` runs with the spells switched off), `frog.mjs` through the witch's other spell, the frog and Rapunzel's kiss (by the table of old, which the check sets in the roll's place: the frog at her fourth balcony; the frog's art; the plan built ahead on fixed seeds to 3200 m: rows beyond his leap and within his tongue's reach from the row below, a floor and two perches in turn, lily pads on them and on nothing else, nobody but crows, suns; then stepped by hand: the scene in which it is cast, Rapunzel's call, a frog still when the tower stands, the frog climbing, the HUD's word, rain where the roll says so, his leap and his sitting, the card, a flick at the air, the ring, the tongue out, the pull, the landing and its charge, a sun taken, a crow knocked out of the way, the good fairy bringing the frog back, the rescue moment by moment: the rail, the leap, the kiss, the prince; the prince climbing on with all his hearts and no life more; a tap skips; the player's weather kept; `?spell=frog`; its length, two stretches of the tower's; its weather, rolled as the spell is cast and never the same twice running; the simulator), `catch.mjs` through the witch's third spell, sleep, and the good fairy who catches him (by the table of old, which the check sets in the roll's place, the fairy at her sixth balcony, the first above the trees, where the roll casts hers for certain; the sleeper, the cushion and their art; the plan built ahead on fixed seeds to 3200 m: a balcony of the fairy's own after her sixth, a row every 520 px, a lane that winds, nothing to land on but small clouds and the last floor, nobody but crows, suns; then stepped by hand: the scene in which it is cast, the sleeper over her cushion, the picture higher, the HUD's word, the card; steering moves the cushion and not him; he drifts on in his sleep: a catch in its middle, ahead of it, behind it, the sparkle, every catch higher than the last, the picture's edge, a miss and her bubble, a cushion that stays where it is and loses him at the next fall, the last heart and the good fairy's hold under her own cushion, the wand, a crow, a cloud, the last catch that throws him onto Rapunzel's balcony, the rescue moment by moment: asleep, the tickle, the sneeze, awake, the fairy's goodbye; the prince climbing on with all his hearts and no life more; a tap skips; `?spell=fairy` among the trees; nobody steering, from the start and with the fairy parked at the picture's edge: a miss after every catch; `?spell=0`; the simulator), `squirrel.mjs` through the witch's fourth spell, the acorn, and the squirrel in its hollow tree (by the table of old, which the check sets in the roll's place: the squirrel at her second balcony; forced, cast where trees stand and not at her sixth balcony; the squirrel a runner, its art; the plan built ahead on fixed seeds: a balcony of its own, the tree 130 m at the least, beetles first, the woodpecker and the resin from further up, three owls at the top, a wall to pass every thing on, rows of three acorns where a leap takes them, nothing of the tower's in there; then stepped by hand: the scene in which it is cast, "Mine!", the run for its tree; the squirrel in the shaft, the picture lower, the HUD's word, the card; it runs up by itself, a press is the leap, a press at a leap's end the next, a side newly held; it cannot fall; a beetle, the woodpecker's knock and beak, resin and its three taps, acorns, a heart's row, an owl awake and one asleep, the last heart and the good fairy's bubble in the shaft, the way out into the light; the rescue moment by moment: over the rail, the crown, the nut, the trade, the prince, the squirrel off; the prince climbing on with all his hearts and no life more; a tap skips; `?spell=0`; a climb as it comes: none at her first balcony; by the table the squirrel's at her second; the simulator, the bots meeting it there), `sounds.mjs` through the sounds (each one rendered into a buffer: there, not too loud, ended; the wind's variety and level; rain, wind, the rocket and the air rushing past silent when nobody asks), `music.mjs` through the music (the six scores, every mood rendered and measured: there, under the effects, no click, in tune and in time; the bar line, the witch's beat, sting and stay, a storm's, the treasury's other piece, the tower's piece through a gate, a power-up's from its beat to its end, a round's end, a pause, slow frames, silence when it is off; which mood the game asks for when), `shots.mjs outside 20,180,420` takes
  pictures at heights. After any change to the art, `atlas.mjs`: every
  sprite on the art grid, and the art within its budget (it says where
  the size goes).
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
