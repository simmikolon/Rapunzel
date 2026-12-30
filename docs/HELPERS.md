# Dev helpers, the simulator's arguments

Moved out of `CLAUDE.md` on 2026-12-14 (it is loaded into every session
and had grown past the limit), word for word. Read the part that is
needed; `CLAUDE.md` keeps the ones used most and points here.

## URL helpers

`?at=150` starts at 150 m (and skips the ride down and the title's countdown), `?spawn=squirrel` puts one on the
  next branch, `?spawn=storm|stork|updraft` for the sky elements,
  `?spawn=guard|pot` on the next balcony, `?spawn=grabber` in the nearest
  window above, `?at=660&spawn=scissors` brings the witch with scissors at once (in the endless tower she has them from 630 m),
  `?spawn=star|cloak|spring|magnet|feather` hangs that power-up above the prince,
  `?spawn=bat` hangs a bat under the next branch, `?at=370&spawn=flock` builds a
  flock of starlings a dozen metres above the start (the endless tower has flocks from 360 m), `?spawn=magpie` hangs an arc of suns above the prince with a
  magpie who is after it (`art/magpie.js`; she costs no heart), `?at=150&spawn=hedgehog` puts a hedgehog on the next branch
  (`art/hedgehog.js`; not to be landed on, the boost throws him on his back), `?at=480&spawn=gargoyle&wall=gargoyles` wakes a living gargoyle
  among the wall's own (`art/gargoyle.js`; he glides to the other edge), `?at=70&spawn=apprentice` has the witch's apprentice cross the
  picture (`art/apprentice.js`; her hat over her eyes, she flies into the trunk), `?at=150&spawn=wisp` hangs a will-o'-the-wisp above the prince
  (`art/wisp.js`; it follows him for a few seconds; inside they live where the lights are out), `?at=260&spawn=imp` seats an imp on the next branch (above the
  trees, `?at=1700`, on a balcony; `art/imp.js`; he lobs the witch's potion flasks), `?place=inside&room=kitchen&at=50&spawn=gingerbread` stands a gingerbread man on the next ledge (`art/gingerbread.js`; he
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
  `?at=336&visit=kitchen` puts that room behind every door of the endless
  tower (`hall|guards|library|belfry|dark|greenhouse|kitchen|parlour|potions|observatory`;
  `level.js` VISITS, `flow.js` `visit`: the first door of a climb, over
  the floor at about 347 m, leads into it, and it ends with a door out
  about 60 m higher; `?at=150&spawn=gate&visit=kitchen` puts a door
  beside the way there, as the doors stand without the legs);
  the legs (`flow.js` `legs`, the rows' `door` in `journey.js`,
  `docs/plans/legs.md`): a level is a leg, and a start at a height has
  the legs below it as they lie when every room is as long as its row
  says (`level.js` legsAbout), so `?at=336` is under level 3's door,
  `?at=750` under level 4's first, `?at=1325` under level 5's first;
  `?momentum=0` is the endless tower without his momentum, every bounce
  the same (`flow.js` `momentum`; for the bots
  `TUNE='{"flow":{"momentum":null}}'`), to compare;
  `?thin=0` is the endless tower with as many branches as it had until
  2026-12-30 (`flow.js` `thin`; for the bots `TUNE='{"flow":{"thin":null}}'`);
  `?figures=0` is the endless tower without the passages laid by hand
  (`figures.js`; for the bots `TUNE='{"flow":{"figures":null}}'`), and
  `?at=460&figure=toads` puts one a bounce over the start and makes
  every other one the same (`strides`, `springs`, `toads`, `crows`,
  `slalom`, `lianas`, `willows`, `lanterns`, `whirl`; such a visit counts
  nothing);
  `?spawn=willow` with `?at=` makes the first branch above the start that
  will do a willow rod (`willow.js`), at any height, `?willow=0` is the
  endless tower without them and without their passage (for the bots
  `TUNE='{"flow":{"willow":null}}'`);
  `?spawn=liana` with `?at=` hangs a liana (`liana.js`) from the first
  branch above the start that will do, at any height, `?liana=0` is the
  endless tower without them and without their passage (for the bots
  `TUNE='{"flow":{"liana":null}}'`);
  `?legs=0` is the endless tower without them, the table alone (doors
  by chance beside the way from 720 m, her balconies at about 75, 255,
  435, 885, 1155, 1425, 1875 m, the witch's games at her third, sixth,
  ninth and eleventh, on the table's rows marked `game`: the checks of
  an element laid out on those heights open with it);
  `?at=60` starts the endless tower under Rapunzel's first balcony on
  the way (at about 76 m, the first level's end, where she gives the
  boost; the next ones at about 256, 489, 1066, 1682, 2318, 2995 m, a
  level's end each, `web/src/journey.js`: `?at=240`, `?at=470`,
  `?at=1050`, `?at=1665`, `?at=2300`, `?at=2980`), `&reached=3` is a
  climb in which he has
  reached her three times already (the witch as angry), `&trick=frog`
  her trick (`flow.js` `top`, `finale.js` `again`); `?rapunzel=0` is
  the endless tower without her balconies on the way, and so without
  legs (to compare, and for a check that builds the tower ahead: the
  plan ends at a balcony);
  `?at=240&spell=frog` casts the witch's spell at every one of her
  balconies on the way (he stays a frog and climbs with his tongue up
  to Rapunzel's kiss), `?at=240&spell=son` the other one (her bubble
  floats away with the prince, Lord Springalot flies after it through
  the trees' boughs; only where trees stand, so at none of her
  balconies above the trees' end, at about 3900 m); in a climb the
  witch's games take turns from her third balcony on (`flow.js`
  `legs`, `games` and `order`): the squirrel at her third balcony
  (`?at=470`), the son at her fourth (`?at=1050`), the frog at her
  fifth (`?at=1665`), the fairy at her sixth (`?at=2300`), the
  squirrel again at her seventh (`?at=2980`), and from her eighth,
  where the trees end (`?at=3890`), the frog and the fairy in turn; a
  start at a height knows which of her balconies is next and whose
  turn it is, `&reached=` is only how angry the witch is;
  `?level=3` starts at the foot of that level of the climb (the
  stretch above the balcony before it, and above the witch's game
  where she plays one; `web/src/journey.js`, the rows' `lv`,
  `level.js` levelAbout: 2 at 90 m, 3 at 270 m, 4 at 683 m, 5 at
  1260 m, 6 at 1876 m, 7 at 2512 m; with `?legs=0` 4 at 630 m, 5 at
  900 m, 6 at 1170 m, 7 at 1620 m);
  `?at=240&spell=fairy` casts the third one at every balcony (the
  prince asleep, Lady Sparkalot under him with her cushion);
  `?at=240&spell=squirrel` the fourth (the prince an acorn, the
  squirrel up its hollow tree; only where trees stand);
  `?spell=0` is the endless tower without her spells
  (`web/src/spells.js`); `?hard=1` casts every game at that
  hardness (`SPELLS.harder`: 0 as first met, 1 the table's, up to
  1.5; in a climb a game is a quarter harder than the one before
  it): `?at=470&hard=1` is the squirrel's tree at 1,
  `?at=240&spell=fairy&hard=1.5` the fairy's game at its hardest;
  `?room=greenhouse|kitchen|parlour|potions|observatory` makes every height inside
  that room (`web/src/rooms.js`; in the endless tower they come from 550 m
  on, in stages a theme names its room);
  outside, `?at=150&spawn=dark` puts the dark wood there (no light through the
  leaves, the prince carries a lantern; `world.js` WOOD, `art/darkwood.js`).
  The endless tower's journey (`web/src/journey.js`): `?wood=mist` starts
  at that wood's foot
  (`foot|edge|ivy|oaks|lights|deep|deep2|mist|glade|lanterns|leaves|watch|dark|keep|balconies|high|high2`,
  a row of the table each, 90 m of the climb outside, so where it
  begins is said by the legs below it; `oaks3`, `oaks4`, `keep2` and
  `keep3`, the rows of the witch's games, only with `?legs=0`; `&at=`
  another height), `?at=3300` among the birches, `?at=4200` above the
  trees, `?at=5200` under the night sky (with `?legs=0` at 2000, 2500
  and 3100 m); `?journey=0` is the endless tower with its scenery by the height,
  as it was (the trees' end at 460 m, night at 700 m), to compare.
  `?weather=rain|storm|snow|blizzard|golden|clear` sets the weather outside for a
  visit (`web/src/weather.js`), `?season=christmas|winter|summer` whether the lawn
  is snowed in and Christmas put up (`web/src/art/xmas.js`: a fir and a snowman on the lawn, garlands and wreaths on
  the tower, the strings of lights in its colours, the prince's cap, a garland on the title's sign, a sleigh across the
  moon at night (`&at=2400`), and inside a fir in the hall and in the parlour, garlands on the walkways and a star in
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

## Sounds and music

`web/dev/sounds.html` has a button for every sound of
  `web/src/audio.js` (the list is `web/dev/sounds.js`: a new sound goes
  in there too, or `sounds.mjs` fails). Nothing here can hear: a sound
  is rendered into a buffer and measured.
  The music (`web/src/music.js`): a button for each of its moods on the
  same page; `?music=0` is a visit without it, `?music=inside` (or
  `sign|outside|sky|vault|storm|witch|dark|power|over|hollow`) a round in that mood
  wherever he is; MUSIC on the settings' sign is the player's switch.

## The census

`node tools/census.mjs [runs] [skill] [policy] [cap m] [lives|inf] [seedBase]`
is the measure of the endless climb (the game needs to be served,
`python3 tools/serve.py`): the bots climb, and it says stretch by
stretch (90 m, a row of `web/src/journey.js`) which level and wood it
is, how many runs got there, the seconds, the metres climbed outside
(not in a room or a witch's game), the creatures to 100 m of those
(and what the table says), hits, lives lost and free falls; `NEW:`
who and what is there for the first time; who, what he stands on, what
he gets, who hit him. Then the rooms behind the doors by the level
they are in (per room: seconds, metres, creatures to 100 m of room
beside the level's own outside, hits, lives lost), the witch's games
in the order a climb plays them (which, how hard it was cast, seconds,
hits and by whom, lives lost, how many came through), her balconies (how
many runs reached each, at what height, after how many seconds), the
median height and time,
where the first life was lost, and what is off against its targets
(the head of the file has them). `30 kid cautious 2000 3` is a
beginner, `40 good bold 5000 3` a good player, `12 good bold 2000 inf`
what is built whoever plays. `TUNE='{"journey":{"from":{"witch":
108000}},"flow":{"refill":0.25},"fall":{"lip":24}}'` before it tries
other numbers (`JOURNEY`, its `from`, `FLOW`, `FALL_LINE`, `SPELLS`:
`{"spells":{"harder":null}}` is every game as first met).

`node tools/firstclimb.mjs [runs] [skill] [policy] [seconds]` is the
same for a first climb's hints (`web/src/tips.js`): the simulator's
bot climbs as a device that has not been taught and presses when a
card waits. Card by card it says in how many climbs it was asked and
passed, when and how high, when her first balcony was reached, and
the longest a card ever waited (a round that stands for good shows
there). `40 kid cautious 150` is a beginner's first two and a half
minutes.

## The simulator's arguments

`node tools/analyze.mjs http://localhost:8000/dev/sim.html 40 good bold`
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
  and its creatures by the height, as it was; `TUNE='{"flow":{"refill":0.25}}'` the boost a quarter of a charge
  a landing, as it was until a landing gave nothing back (2026-12-15); `TUNE='{"flow":{"startBoost":null,"refill":[[50000,0.5],[300000,0.3],[400000,0.15]]}}'` the boost as it was before the quarter (full at the start, half a charge a landing to 500 m); `TUNE='{"spells":{"on":false}}'`
  the endless tower without the witch's spells, `{"spells":{"force":"frog"}}`
  (or `"son"`, `"fairy"`, `"squirrel"`) one at every balcony, `{"spells":{"at":[null,"son","son"]}}` the son
  at her second and third balcony (the report has a line for them); the bots go through
  a door only when its landing is the better thing to land on, so
  `TUNE='{"doors":"all"}'` has them take every door beside the way, which
  is how the rooms were measured before the legs (the report has a line
  for them; a leg's door cannot be passed, so the bots go through each
  as it is; `TUNE='{"flow":{"legs":null}}'` is the tower as it was before
  the legs, `?legs=0`; `TUNE='{"flow":{"lantern":null}}'` has the
  lanterns by the rows' chance again, as they were until 2026-12-21;
  where they are scarce the bold bot keeps its last charge for a
  fall),
  and `TUNE='{"doors":"all","flow":{"visit":null}}'` is the same with the
  inside without end, as it was). Target for
  a good bold run: 0.8 to 1.5 hits per 100 m in every zone, median height
  not collapsing, falls not above half the deaths. (The endless tower
  begins under that on purpose: its hits rise from 0.3 at the lawn to
  about 0.9 at 1200 m, 0.7 inside; 1.1 was meant, and `FLOW.per100`
  makes the line steeper, `web/src/flow.js`. Within a stretch of 90 m
  they come in a wave, most at its peak and nearly none in its rest:
  the report says where in a stretch they fell, and what the rests
  gave; `TUNE='{"flow":{"wave":null}}'` is the stretch as it was.)
  `TUNE='{"fall":{"on":false}}'` is the fall line as it was: what lay
  under the picture's bottom edge still held him until his head was
  out of it (`config.js` FALL_LINE; `{"fall":{"lip":24}}` the lip
  under the edge that still held him until 2026-12-15, none now). The report counts the landings out of sight: held, by the old
  rule, and how deep; passed through, by the new.

## Which build this is

The title's foot says which build runs (`web/src/build.js`): the
branch, the commit (`+`: with changes in `web/` not committed), the
app's build number and when it was built. `tools/stamp_build.sh`
writes `web/build.json` (not committed); `tools/ios_run.sh`,
`tools/ios_upload.sh` (with `app`: the build number) and
`tools/build_site.sh` (into `dist/play/`, the branch and commit from
Vercel's variables) call it; `tools/serve.py` answers for it from the
checkout, said to be `local`. Without the file the line is not drawn.
