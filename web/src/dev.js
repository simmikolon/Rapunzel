// Development helpers, enabled through URL parameters (harmless in play):
//   ?at=150          start the round at 150 m
//   ?spawn=squirrel  put that element on the next branch above the prince
//   ?spawn=storm     turn the next cloud above the prince into a storm cloud
//   ?spawn=stork     send a stork across the screen now
//   ?spawn=guard     a guard on the next balcony above (a balcony is made if none is in view; inside: a gallery)
//   ?spawn=pot       a flowerpot on the next balcony above
//   ?spawn=updraft   put an updraft column under the next platform
//   ?spawn=grabber   a guard in the nearest window above the prince (inside: the nearest hatch in a pillar)
//   ?spawn=scissors  with ?at: plan a braid cut right above the start (the witch comes at once)
//   ?spawn=star      that power-up right above the prince (star|cloak|spring|magnet|feather)
//   ?spawn=bat       a bat under the next healthy branch above the prince
//   ?spawn=dark      with ?at: inside, a dark stretch begins five metres above the start; outside, the dark wood does (world.js WOOD)
//   ?spawn=gate      with ?at (below 400 m): a gate to the other place right above the start
//   ?spawn=vault     (inside) with ?at: a golden door to the treasury right above the start (vault1 to vault6: the room begins with that section)
//   ?spawn=chimney   (inside) with ?at: a fireplace right above the start, the way into Lord Springalot's chimney (chimney.js)
//   ?spawn=stairs    (inside) with ?at: a flight of stairs right above the start
//   ?spawn=cat       (inside) the witch's cat on the next healthy ledge above the prince
//   ?spawn=ghost     (inside) a ghost with its candle a few metres above the prince
//   ?spawn=web       (inside) a spider's web under the next healthy ledge above the prince (a ledge is made if none is in view)
//   ?spawn=cuckoo    (inside) a cuckoo clock over the next healthy ledge above the prince with a plain pillar over it (enemies.js
//                    Cuckoo; its room is the parlour: ?place=inside&room=parlour&at=50&spawn=cuckoo); a ledge is made if none will do
//   ?spawn=broom     (inside) a broom on the next healthy ledge above the prince (enemies.js Broom; its room is the potion
//                    room: ?place=inside&room=potions&at=50&spawn=broom); a ledge is made if none is in view
//   ?spawn=starsprite (inside) a star sprite round the next chandelier above the prince (enemies.js StarSprite; its room is the
//                    observatory, where the chandelier is a hoop of planets: ?place=inside&room=observatory&at=50&spawn=starsprite);
//                    a chandelier is hung if none is in view
//   ?spawn=flock     with ?at: a flock of starlings a dozen metres above the start
//   ?spawn=magpie    (outside) an arc of suns a bounce above the prince and a magpie who is after it (enemies.js Magpie)
//   ?spawn=hedgehog  (outside) a hedgehog on the next healthy branch above the prince that has room for him (enemies.js Hedgehog)
//   ?spawn=gargoyle  (outside) a living gargoyle at the end of the next free string course above the prince (enemies.js Gargoyle);
//                    with &wall=gargoyles he sits among the wall's own
//   ?spawn=apprentice  (outside) the witch's apprentice crosses the picture a few metres above the prince (enemies.js Apprentice)
//   ?spawn=wisp      a will-o'-the-wisp a few metres above the prince, outside or inside (enemies.js Wisp); inside
//                    they live where the lights are out: ?place=inside&at=200&spawn=dark has them by itself
//   ?spawn=imp       (outside) an imp on the next free branch above the prince, or (above the trees) on the next free balcony
//                    (enemies.js Imp); a balcony is made if none is in view
//   ?spawn=gingerbread  (inside) a gingerbread man on the next healthy ledge above the prince (enemies.js Gingerbread; his room
//                    is the kitchen: ?place=inside&room=kitchen&at=50&spawn=gingerbread); a ledge is made if none is in view
//   ?spawn=snapper   (inside) a snapping plant on the next healthy ledge above the prince (enemies.js Snapper; its room is the
//                    greenhouse: ?place=inside&room=greenhouse&at=50&spawn=snapper); a ledge is made if none is in view
//   ?place=inside    the round is climbed inside the tower (or outside), whatever the title's choice
//   ?room=kitchen    (inside) every height is that room, whatever the floor there: greenhouse|kitchen|parlour|potions|observatory (rooms.js)
//   ?dev=1           show altitude, zone and the wall's recipe (outside) in the corner
//   ?veil=0.5        how strongly the tower's wall is set back outside (0 not at all, up to 0.9; background.js TOWER_VEIL)
//   ?wall=ivy        one recipe of the tower's wall all the way up: what it is built of (stone|worn|mended|slate|timber), what
//                    grows on it (ivy|moss|briar|wisteria), what hangs on it (lanterns|banners|torches|niches), what runs
//                    under its string courses (arches|dentils|checker|tiles), what stands out at its edges (gargoyles), its
//                    landmarks (rings|oriels|both|clocks|turrets|all), or several (stone+ivy+lanterns+gargoyles+both);
//                    plain: none of them (towerwall.js)
//   ?len=stub        every branch gets that length class (stub|short|normal|long)
//   ?stages=1        the tower in stages for this visit (0: the endless game), whatever the title's choice (stages.js)
//   ?stage=3         start at the door into that stage (the first is 1; the stages are counted through all the towers)
//   ?tower=3         the round begins at the foot of that tower (the first is 1; stages.js STAGES.towers)
//   ?lives=5         how many lives a round has, in the towers (stages.js STAGES.lives) and in the endless climb
//                    (fairy.js FAIRY.lives; 1: a climb without the good fairy; inf: he goes on for ever)
//   ?story=1         tell the opening story on this visit (0: not; none given: once per device; story.js)
//   ?scene=finale    show a tower's finale by itself (finale.js): he reaches Rapunzel's balcony, the witch makes the tower
//                    grow; &tower=2 for another tower's number, &top=300 for its top at another height (m)
//   ?trick=frog      the witch's trick in every finale of this visit, by itself or in a round: bubble|shove|frog|bolt|poof
//   ?music=inside    the music of a round is that mood wherever he is: sign|outside|sky|inside|vault|storm|witch|dark|power|over|hollow (music.js MOODS);
//                    ?music=0: none on this visit
//   ?scene=origin    show how it began (origin.js): the story behind the game, on a lawn with no tower on it yet
//   ?origin=1        tell how it began at the start of this visit, as a first start on a device does (0: not)
//   ?splash=1        keep the splash up for its time and fade it into the game, as a plain start does (a visit with a
//                    helper has it only while the game loads); ?splash=8 keeps it for 8 s, ?splash=0 shows none (splash.js,
//                    which reads this itself: it is up before this module is)
//   ?perf=1          the performance readout: frame times, where they go, the longest frames; a tap on its numbers takes the next
//                    resolution, a tap on its graph scales the picture up with hard pixels or smoothly (perf.js)
//   ?res=1.5         the drawing resolution in pixels per logical pixel (1.5, 1.25, 1, 0.75 or 0.5; screen: the screen's own;
//                    none given: config.js RESOLUTION)
//   ?px=hard         the screen scales the picture up with hard pixels, not smoothly (what keeps a resolution below 1 sharp)
//   ?weather=snow    the weather outside for this visit: rain, storm, snow, blizzard, golden or clear (weather.js)
//   ?storm=8         the endless tower's first storm draws up after so many seconds of the round (weather.js STORM_CLOCK)
//   ?flow=0          the endless tower as it was before its casts and its budget (flow.js, which reads it itself: the world's
//                    first rows are built before these are read); such a visit counts nothing in the stats
//   ?spawn=willow    with ?at: the first branch above the start that will do is a willow rod, at any height
//                    (willow.js); ?at=560&figure=willows: three of them in a row; ?willow=0: none
//   ?spawn=liana     with ?at: a liana from the first branch above the start that will do, at any height (liana.js);
//                    ?at=560&figure=lianas: three of them in a row; ?liana=0: none
//   ?figures=0       the endless tower without the passages laid by hand (flow.js `figures`, which reads it itself);
//                    ?at=300&figure=crows: every one is that one, the first right over the start (figures.js FIGURES:
//                    strides, springs, crows, toads, slalom, lanterns, whirl); such a visit counts nothing in the stats
//   ?momentum=0      the endless tower without his momentum, every bounce the same (flow.js `momentum`, which reads it itself)
//   ?thin=0          the endless tower with as many branches as it had (flow.js `thin`, which reads it itself)
//   ?rapunzel=0      the endless tower without Rapunzel's balconies on the way (flow.js `top`, which reads it itself); such
//                    a visit counts nothing in the stats. ?at=240&reached=3: a climb in which he has reached her three times
//   ?spell=frog      the witch's spell at every one of Rapunzel's balconies on the way (spells.js, which reads it itself): he
//                    stays a frog and climbs with his tongue up to her kiss, ?at=240&spell=frog; ?spell=son: her bubble floats
//                    away with the prince and Lord Springalot climbs after it; ?spell=0: the endless tower without her
//                    spells. Such a visit counts nothing in the stats
//   ?hard=1          every one of her games cast at this hardness (spells.js `harder`: 0 as first met, 1 its table's, 1.5 the
//                    most; in a climb each game is a quarter harder than the one before it): ?at=470&hard=1
//   ?season=christmas  as at Christmas: the lawn and the title snowed in, and Christmas put up (art/xmas.js);
//                    winter: the snow without the decorations; summer: neither, whatever the settings say
//   ?tutorial=1      a first climb's hints pop up in the endless tower on this visit, all of them, whatever the device
//                    has passed (tips.js; a device that has not passed them has them on a plain start, with nothing
//                    after the `?`); with ?stages=1 the first tower is the one chosen and its lessons say what to
//                    do, in pictures (lessons.js); 0: neither says anything
//   ?controls=1      the scene in which the controls are chosen and tried, at the start of this visit (controls.js; a
//                    device with a touch screen has it once, at a plain start; with keys it shows what the keys are); 0: not
//   ?who=lord        Lord Springalot climbs the tower on this visit, whatever the title's switch says (prince: the prince; player.js FIGURES)
//   ?letters=0       paint every text with the browser as before the letter sheets (gfx/renderer.js _sheet), to compare
import { PX_PER_METER, PARALLAX_TOWER } from './config.js';
import { Platform, BRANCH_LEN, GALLERY_X } from './platforms.js';
import { treeline, cloudAmount } from './altitude.js';
import { woodAbout, levelAbout } from './level.js';
import { Lightning, Guard, Flowerpot, Grabber, Ghost, Magpie, Apprentice, Wisp } from './enemies.js';
import { windowsBetween } from './windows.js';
import { hatchesBetween, hasDoor } from './pillars.js';
import { STONE_STYLE } from './art/interior.js';
import { PowerUp, Sun } from './pickups.js';
import { stageAt, firstStageOf } from './stages.js';
import { POWERS } from './powerups.js';

export function devParams() {
  const q = new URLSearchParams(location.search);
  // (?wood=mist: a start at the foot of that wood of the endless tower's journey, journey.js; with ?at= that height)
  // (?level=3: at the foot of that level of the climb, the stretch above the balcony before it; level 1 is the lawn)
  // (in legs, flow.js, about where it begins when every room below it is as long as its row says)
  const lv = +q.get('level') > 1 ? levelAbout(Math.floor(+q.get('level'))) : -1, wood = lv >= 0 ? lv : woodAbout(q.get('wood') || '');
  return { plain: [...q.keys()].length === 0, controls: q.get('controls') || '', at: +q.get('at') || (wood >= 0 ? wood / 100 + 4 : 0), spawn: q.get('spawn') || '', dev: q.get('dev') === '1', flow: q.get('flow') === '0' ? 'off' : '', len: q.get('len') || '', place: q.get('place') || '', veil: q.get('veil'), wall: q.get('wall') || '',
    stages: q.get('stages') || '', reached: Math.max(0, Math.floor(+q.get('reached') || 0)), room: q.get('room') || '', visit: q.get('visit') || '', figure: q.get('figure') || '', stage: Math.max(0, Math.floor(+q.get('stage') || 0)), scene: q.get('scene') || '', trick: q.get('trick') || '', tower: Math.max(0, Math.floor(+q.get('tower') || 0)), top: Math.max(0, +q.get('top') || 0), lives: q.get('lives') || '', story: q.get('story') || '', origin: q.get('origin') || '', perf: q.get('perf') || '', res: q.get('res') || '', letters: q.get('letters') || '', px: q.get('px') || '', weather: q.get('weather') || '', season: q.get('season') || '', storm: q.get('storm'), who: q.get('who') || '', tutorial: q.get('tutorial') || '', music: q.get('music') || '' };
}

// Teleport a fresh round to an altitude (in metres) before it starts.
// `spawn` is the ?spawn element: a braid cut must be planned before the
// rows above are generated, so it is handled here.
export function startAt(world, metres, spawn = '', overBranch = false) {
  const y = Math.max(0, metres) * PX_PER_METER;
  if (!y) return;
  if (spawn === 'liana') world.level.forceLiana = true;
  if (spawn === 'willow') world.level.forceWillow = true;
  if (spawn === 'scissors') world.level.nextCutY = y - 400;
  if (spawn === 'dark' && !world.place.inside) world.bg.setWood({ from: y + 500, to: y + 5500 });   // outside: the dark wood begins five metres above the start
  if (spawn === 'dark' && world.place.inside) world.level.nextDarkY = y + 500;          // the lights go out five metres above the start
  else if (world.level.nextDarkY < y + 2500) world.level.nextDarkY = y + 2500 + world.level.rngDark.range(0, 6000);   // not on top of the start (a dark stretch that was due below it)
  if (spawn === 'gate') world.level.nextGateY = y + 100;                               // the first row above the start is a gate's
  else world.level.nextGateY = Math.max(world.level.nextGateY, y + 2500);              // not on top of the start
  const vault = /^vault(\d)?$/.exec(spawn);
  if (vault && world.place.inside) { world.level.nextVaultY = y + 100; if (vault[1]) world.level.forcePlan = +vault[1] - 1; }   // the first row above the start has a golden door
  else world.level.nextVaultY = Math.max(world.level.nextVaultY, y + 2500);              // not on top of the start
  if (spawn === 'chimney' && world.place.inside) world.level.nextChimneyY = y + 100;   // the first row above the start has a fireplace: the way into the chimney
  if (spawn === 'stairs' && world.place.inside) world.level.forceLayout = 'stairsR';   // the row above the start is a flight of stairs
  // the flock a dozen metres up (so its stream is whole before he gets there), and no braid cut in its way
  if (spawn === 'flock') { world.level.nextFlockY = y + 1200; world.level.nextCutY = Math.max(world.level.nextCutY, y + 5000); }
  else world.level.nextFlockY = Math.max(world.level.nextFlockY, y + 2500);   // not on top of the start
  const p = world.player;
  p.y = y; p.prevY = y; p.maxY = y; p.vy = 0;
  world.cam.y = y - 520; world.cam.target = world.cam.y; world.cam.maxY = world.cam.y;
  world.level.nextY = y - 200; world.level.lastSafeY = y - 200;
  world.level.modelCam = world.cam.y;
  world.level.flowY = y - 200; world.level.bank = 0;      // (the endless tower's budget, flow.js: counted from the start)
  world.level.skipTops(y - 200);                           // (and Rapunzel's balcony: not where it was due below the start)
  if (world.level.forceFigure) world.level.nextY = y + 320;      // (?figure=: that passage begins a bounce above the start)
  world.nextWitchY = Math.max(world.nextWitchY, y + 3000);
  world.nextStorkY = Math.max(world.nextStorkY, y + 400);
  world.level.nextPowerY = y + world.level.rngPower.range(600, 2500);   // one within the first 25 m of the start
  world.level.nextMagpieY = Math.max(world.level.nextMagpieY, y + 1500);   // not on top of the start
  world.level.nextApprenticeY = Math.max(world.level.nextApprenticeY, y + 2500);   // not on top of the start
  world.nextMilestone = Math.floor(metres / 100) * 100 + 100;   // no stacked milestone toasts
  world.hintShown = true;
  world.platforms = world.platforms.filter((q) => q.kind === 'ground');
  world.platforms.push(y > treeline() && world.place.sky ? new Platform('cloud', y - 10, { x: -190, cloud: 'thick' }) : new Platform('branchL', y - 10, { style: world.place.inside ? STONE_STYLE : 0 })); // something to land on at the start
  // In the browser the prince starts over that branch, so a round nobody
  // steers bounces there instead of dropping past it (the simulator keeps
  // its start in the middle: its reports are measured from there).
  if (overBranch) p.x = world.platforms[world.platforms.length - 1].x;
  world.enemies.length = 0; world.pickups.length = 0;
  world.level.generateUpTo(world.cam.top + 900);
}

// A fresh round in stages begins at stage n (0 is the first) instead of on
// the lawn: he stands where that stage's door would have let him in, in its
// place, and goes on from there after a fall.
export function startStage(world, n) {
  if (!world.route || n <= 0) return;
  const st = stageAt(world.route, n);
  if (st.first) return startTower(world, st.tower + 1);      // (a tower's first stage has no door: it begins on the lawn)
  // as if he had come through every door below without going back once: he has climbed what those stages are long
  // (`before`: the towers before this one; `base`: this tower's stages before this one)
  let base = 0, before = 0;
  for (let i = 0; i < n; i++) { const q = stageAt(world.route, i); if (q.tower < st.tower) before += q.len * PX_PER_METER; else base += q.len * PX_PER_METER; }
  world.towerBase = before;
  world.setPlace(st.place);
  world.level.stage = { ...st, base: before + base, y0: st.from };
  world.level.restartFrom(st.from, 300);      // (the place's zones)
  world.level.beginStage();
  startAt(world, st.from / PX_PER_METER, '', true);
  world.scoreBase = base; world.scoreFrom = st.from; world.topY = st.from;
  world.bg.setWall(st, world.cam);
  world.setWood();
  world.nextMilestone = Math.floor(world.heightM / 100) * 100 + 100;
  // the branch startAt put under him stands in for the door
  const start = world.platforms.find((q) => q.kind !== 'ground' && Math.abs(q.y - (st.from - 10)) < 1);
  world.checkpoint = start ? { door: start, camY: world.cam.y } : null;
}

// The round begins at the foot of that tower (the first is 1), as if he had climbed the ones before it without
// going back once: the title's choice (main.js `pick`), or ?tower=3. For a fresh world on the lawn.
export function startTower(world, tower) {
  if (!world.route || tower <= 1) return;
  const n = firstStageOf(world.route, tower - 1);
  let before = 0;
  for (let i = 0; i < n; i++) before += stageAt(world.route, i).len * PX_PER_METER;
  world.level.stage = { ...stageAt(world.route, n - 1), base: 0, y0: 0 };
  world.towerBase = before; world.scoreBase = 0; world.scoreFrom = 0; world.topY = 0; world.player.maxY = 0;
  world.nextTower();
}

// Force a branch length class for the whole round (before the level generates).
export function forceLen(world, len) {
  if (len && BRANCH_LEN[len]) world.level.forceLen = len;
}

// Spawn an element on the first healthy branch above the prince.
export function spawnNear(world, element) {
  if (!element) return;
  const p = world.player;
  const branches = world.platforms.filter((q) => (q.kind === 'branchL' || q.kind === 'branchR') && !q.dry && q.y > p.y + 50).sort((a, b) => a.y - b.y);
  if (element === 'squirrel' && branches[0]) world.level.spawnSquirrel([branches[0]]);
  if (element === 'bat') {
    // the first branch above that has room for one (no stub, no spider on it)
    for (const b of branches) { const bat = world.level.spawnBat([b]); if (bat) { bat.rest = 0; break; } }
  }
  if (element === 'hedgehog' && !world.place.inside) {
    // on the first branch above that has room for him; a long one is made if none is in view
    let hog = null;
    for (const b of branches) { hog = world.level.spawnHedgehog([b]); if (hog) break; }
    if (!hog) { const b = new Platform('branchR', p.y + 430, { len: 'long' }); world.platforms.push(b); world.level.spawnHedgehog([b]); }
  }
  if (element === 'imp' && !world.place.inside) {
    // on the first seat above that is free; above the trees a balcony is made if none is in view
    const seats = world.platforms.filter((q) => (q.kind === 'branchL' || q.kind === 'branchR' || q.kind === 'balcony') && !q.dry && q.y > p.y + 50).sort((a, b) => a.y - b.y);
    let imp = null;
    for (const b of seats) { imp = world.level.spawnImp([b]); if (imp) break; }
    if (!imp) { const y = p.y + 420, b = new Platform('balcony', y, { side: 'R', x: 210, variant: 0, ly: Platform.worldToLayer(y, Platform.layerFactor('balcony'), world.cam.y) }); world.platforms.push(b); imp = world.level.spawnImp([b]); }
    if (imp) imp.rest = 0.4;
  }
  if (element === 'gingerbread' && world.place.inside) {
    let man = null;
    for (const b of branches) { man = world.level.spawnGingerbread([b]); if (man) break; }
    if (!man) { const b = new Platform('branchR', p.y + 430, { style: STONE_STYLE, len: 'long' }); world.platforms.push(b); world.level.spawnGingerbread([b]); }
  }
  if (element === 'snapper' && world.place.inside) {
    let plant = null;
    for (const b of branches) { plant = world.level.spawnSnapper([b]); if (plant) break; }
    if (!plant) { const b = new Platform('branchR', p.y + 430, { style: STONE_STYLE, len: 'long' }); world.platforms.push(b); world.level.spawnSnapper([b]); }
  }
  if (element === 'cat') {
    // on the first ledge above that has room for it; a ledge is made if none is in view
    let cat = null;
    for (const b of branches) { cat = world.level.spawnCat([b]); if (cat) break; }
    if (!cat) { const b = new Platform('branchR', p.y + 430, { style: STONE_STYLE }); world.platforms.push(b); cat = world.level.spawnCat([b]); }
    if (cat) cat.rest = 0;
  }
  if (element === 'web') {
    // under the first ledge above that can carry one; a ledge is made if none is in view
    let web = null;
    for (const b of branches) { web = world.level.spawnWeb([b]); if (web) break; }
    if (!web) { const b = new Platform('branchR', p.y + 430, { style: STONE_STYLE }); world.platforms.push(b); world.level.spawnWeb([b]); }
  }
  if (element === 'guard' || element === 'pot') {
    // on the next healthy balcony above; make one if there is none in view
    // (inside the tower: on a gallery)
    const kind = world.place.inside ? 'gallery' : 'balcony';
    let b = world.platforms.filter((q) => q.kind === kind && !q.dry && q.y > p.y + 50).sort((a, c) => a.y - c.y)[0];
    if (!b) {
      const y = p.y + 420, side = 'R';
      b = kind === 'gallery' ? new Platform('gallery', y, { side, x: GALLERY_X })
        : new Platform('balcony', y, { side, x: 210, variant: 0, ly: Platform.worldToLayer(y, Platform.layerFactor('balcony'), world.cam.y) });
      world.platforms.push(b);
    }
    world.enemies.push(element === 'guard' ? new Guard(b, world.level.child()) : new Flowerpot(b, world.level.child()));
  }
  if (element === 'cuckoo' && world.place.inside) {
    let cuckoo = null;
    for (const b of branches) { cuckoo = world.level.spawnCuckoo([b]); if (cuckoo) break; }
    for (let up = 430; !cuckoo && up < 1400; up += 96) { const b = new Platform('branchR', p.y + up, { style: STONE_STYLE, len: 'long' }); cuckoo = world.level.spawnCuckoo([b]); if (cuckoo) world.platforms.push(b); }
  }
  if (element === 'broom' && world.place.inside) {
    let broom = null;
    for (const b of branches) { broom = world.level.spawnBroom([b]); if (broom) break; }
    if (!broom) { const b = new Platform('branchR', p.y + 430, { style: STONE_STYLE, len: 'long' }); world.platforms.push(b); world.level.spawnBroom([b]); }
  }
  if (element === 'starsprite' && world.place.inside) {
    const hoops = world.platforms.filter((q) => q.kind === 'chandelier' && q.y > p.y + 50).sort((a, b) => a.y - b.y);
    let star = null;
    for (const h of hoops) { star = world.level.spawnStarSprite([h]); if (star) break; }
    if (!star) { const h = new Platform('chandelier', p.y + 430, { style: STONE_STYLE }); world.platforms.push(h); world.level.spawnStarSprite([h]); }
  }
  if (element === 'grabber' && world.place.inside) {
    // the nearest hatch in a pillar above the prince
    const h = hatchesBetween(p.y + 100, p.y + 3000, world.platforms.filter(hasDoor))[0];
    if (h) world.enemies.push(new Grabber(h, world.level.child(world.level.rngTower), 180, world.cam.y));
  } else if (element === 'grabber') {
    // the nearest window above the prince, in layer coordinates
    const ly = Platform.worldToLayer(p.y, PARALLAX_TOWER, world.cam.y);
    const balconies = world.platforms.filter((q) => q.kind === 'balcony');
    const w = windowsBetween(ly + 100, ly + 3000, balconies)[0];
    if (w) world.enemies.push(new Grabber(w, world.level.child(world.level.rngTower), 150, world.cam.y));
  }
  if (element === 'magpie' && world.place.magpies) {
    // an arc of suns a bounce above him, and she comes for it from the left
    const arc = [], y = p.y + 520;
    for (let i = 0; i < 4; i++) { const t = (i / 3) * 2 - 1; arc.push(new Sun(t * 110, y + (1 - t * t) * 70)); }
    world.pickups.push(...arc);
    world.enemies.push(new Magpie(arc, -1, world.level.child(world.level.rngMagpie)));
  }
  if (element === 'gargoyle' && !world.place.inside) {
    // at the first storey from three metres above him on whose course is free at both ends
    for (let up = 700; up < 3400; up += 400) if (world.level.spawnGargoyle(p.y + up, world.cam.y, true)) break;
  }
  if (element === 'apprentice' && world.place.witch) world.enemies.push(new Apprentice(p.y + 430, -1, cloudAmount(p.y) < 0.5, world.level.child(world.level.rngApprentice)));
  if (element === 'wisp') world.enemies.push(new Wisp(p.x < 0 ? 150 : -150, p.y + 430, 0.3, world.level.child(world.level.rngWisp)));
  if (element === 'ghost') world.enemies.push(new Ghost(-120, p.y + 460, 1, 90, 0.5, world.level.child(world.level.rngFauna)));
  if (element === 'stork') world.spawnStork();
  if (POWERS[element]) world.pickups.push(new PowerUp(element, p.x, p.y + 360));
  if (element === 'updraft') {
    const next = world.platforms.filter((q) => q.kind !== 'ground' && q.y > p.y + 380).sort((a, b) => a.y - b.y)[0];
    if (next) world.spawnUpdraft(next.x, p.y + 80, next.y - 90);
  }
  if (element === 'storm') {
    const cloud = world.platforms.filter((q) => q.kind === 'cloud' && !q.dry && q.y > p.y + 50).sort((a, b) => a.y - b.y)[0];
    if (cloud) { cloud.cloud = 'storm'; cloud.drift = null; cloud.vx = 0; world.enemies.push(new Lightning(cloud)); }
  }
}

export function devLabel(world) {
  const st = world.route && world.level.stage;
  return `${world.heightM} m  ${world.vault ? 'the treasury' : world.level.zone(world.player.maxY).name}  e${world.enemies.length}${st ? `  stage ${st.n + 1} ${st.key}: at ${Math.round(world.player.maxY / PX_PER_METER)} of ${Math.round(st.from / PX_PER_METER)}-${Math.round(st.to / PX_PER_METER)} m` : ''}${world.place.inside || world.vault ? '' : `  wall ${world.bg.wallName(world.cam, world.player.y - world.cam.y)}`}`;
}
