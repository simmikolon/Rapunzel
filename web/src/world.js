import { W, H, PX, PX_PER_METER, PLAYER_H, PUNCH_SUNS, PARALLAX_TOWER, HOP_VY, SHOWOFF_VY, COUNT_MIN_T, GRAVITY, FALL_LINE, MAGNET_RADIUS, MAGNET_SPEED, MAGNET_ACCEL, CAMERA_START_Y, BOOST_CHARGES, MAX_HEARTS, SAFE } from './config.js';
import { Camera } from './camera.js';
import { Particles } from './particles.js';
import { Player, TONGUE, middleOf } from './player.js';
import { Platform, fallDist, GALLERY_X } from './platforms.js';
import { cloudAmount, setScene, treeline } from './altitude.js';
import { JOURNEY, SCENE, nameAt, since, useDetours, woodFrom, heightAt } from './journey.js';
import { Updraft } from './updraft.js';
import { Level, CUT_ROOM, FLOCK_LEAD } from './level.js';
import { treeStyleIndexAt } from './altitude.js';
import { BEAT } from './config.js';
import { Background } from './background.js';
import { Witch, Scissors, Flock, HOG, GINGER, SNAP, CUCKOO, BROOM, STARSPRITE } from './enemies.js';
import { BROOM_LOOK } from './art/broom.js';
import { STARSPRITE_LOOK } from './art/starsprite.js';
import { audio } from './audio.js';
import { PAL as C } from './palette.js';
import { RNG, overlaps, clamp, lerp, TAU, easeOutBack } from './util.js';
import { hash } from './altitude.js';
import { GLOW } from './art/darkwood.js';
import { frontAt, isWinter, isChristmas, stormSpan, STORM_CLOCK, SEASON } from './weather.js';
import { nightAlpha } from './altitude.js';
import { CAMERA_PLAYER_OFFSET } from './config.js';
import { POWERS, RAINBOW, SWING_FX } from './powerups.js';
import { TOSS } from './figures.js';
import { Liana } from './liana.js';
import { drawWillow, throwAt, WILLOW } from './willow.js';
import { placeOf, TREASURY, CHIMNEY } from './places.js';
import { stageAt, STAGES } from './stages.js';
import { furnishVault, CHEST_SUNS } from './vault.js';
import { furnishChimney } from './chimney.js';
import { CHIMNEY_LOOK } from './art/chimney.js';
import { VAULT_LOOK } from './art/vault.js';
import { STONE_STYLE, INSIDE } from './art/interior.js';
import { ROOM } from './rooms.js';
import { Sun, Treasure, Heart, Lantern } from './pickups.js';
import { LESSONS } from './lessons.js';
import { Fairy, FAIRY } from './fairy.js';
import { Tips, TIPS } from './tips.js';
import { FLOW } from './flow.js';
import { speech } from './speech.js';
import { SPELLS, Chase, Catch } from './spells.js';
import { Hollow } from './hollow.js';

// Where the lights are out: how far the picture goes down (1 would be
// black: a ledge must still be a shape in it), and toward which colour.
const DARK_DEPTH = 0.86, DARK_COLOR = '#07061a';
// A wood's name on the endless tower's journey (journey.js): how it is written, and its toast's colour.
const cap = (s) => s[0].toUpperCase() + s.slice(1), WOOD_SAID = '#d6f2c4';
const NEST_OVER = 118, HEAP = [[0], [-16, 16], [-30, 0, 30]];      // how high over its branch a magpie's hoard lies (enemies.js Magpie; she sits on the nest's rim under it), and where the suns of a row of it are
const GARG_RUBBLE = [C.stoneLight, C.stone, C.stoneDark];      // what falls when a gargoyle moves (enemies.js Gargoyle)
const GINGER_CRUMBS = ['#c98a4b', '#e6b06e'];      // what is left of a gingerbread man (enemies.js Gingerbread)
// The dark wood (outside; background.js `wood` and woodLamps, art/darkwood.js): a stretch of the deep forest where no
// light comes through the leaves, so the prince carries a lantern and one sees what has a light of its own. In the
// endless tower a round has one only if `endless` says so (it does not for now: the wood was found nearly impossible to
// play as dark as it is; `?at=150&spawn=dark` still puts one above the start); it would begin between `from` and be
// `len` long (px, by the round's seed). In stages it is the middle of a
// stage whose theme says `gloom`, from `stage[0]` px above its door to `stage[1]` under its last breather. `depth`
// and `color`: how dark the frame is made and toward what (less than in the tower's dark rooms: what is not lit is
// still there as a shape). `lamp`: his lantern's two rings of light, each [radius, strength]; `hand`: where it hangs
// from, as shares of his height forward and up; `creature`: the light every creature out there is given.
const WOOD = { endless: false, from: [14500, 17500], len: [4500, 5500], stage: [1500, 300], span: [700, 500], depth: 0.84, color: '#03100e', lamp: [[500, 0.38], [300, 0.92]], hand: [0.27, 0.6], creature: [120, 0.6] };

// Through a gate: the door takes GATE_OPEN to open, then the picture closes
// in on the prince and opens again, GATE_IRIS each way.
const GATE_OPEN = 0.28, GATE_IRIS = 0.3;
// The treasury's ceiling, for a head that meets it.
const CEILING = { hitFromBelow() {} };
const ENDS = [-1, 1];
const MIDDLE_GLOW = { glow: 0.7 };      // (the golden line on a middle, drawMiddles)
// A prince who dropped out of the treasury's picture is carried back up to
// the lowest thing he can stand on that is at least this far above its bottom edge.
const RESCUE_MIN = 100;
// What the good fairy's bubble waits under by choice (fairySpot): something that stays where it is and holds.
const HOLDS = { branchL: 1, branchR: 1, ribbon: 1, balcony: 1, gallery: 1, chandelier: 1, cloud: 1, skyLantern: 1 };

const LORD_LEFT = { flip: true }, LORD_ON_MANTEL = 112;      // (the mantel's top over the fireplace's landing, art/chimney.js)

// What is heard besides the bounce (audio.js): what a thing to land on is made of (`surface`; a ledge inside the
// tower is stone whatever it is); which of them rain splashes on and snow lies on (weather.js CAPPED, and the
// landings); and the voice of an enemy sent off by a pogo or the boost, for those that say nothing themselves.
// (How high the mount under him neighs is the figure's: player.js FIGURES, `neigh`.)
const MATERIAL = { branchL: 'leaf', branchR: 'leaf', boughL: 'leaf', boughR: 'leaf', ribbon: 'silk', balcony: 'stone', step: 'stone', gate: 'stone', vaultFloor: 'stone', flue: 'stone', gallery: 'boards', swing: 'boards', kettle: 'metal', damper: 'metal' };
const WEATHERED = { branchL: 1, branchR: 1, boughL: 1, boughR: 1, balcony: 1, swing: 1, step: 1, gate: 1 };
const KO = { crow: 'crowOut', spider: 'spiderOut', squirrel: 'squirrelOut', bat: 'batOut', witch: 'witchOuch', scissors: 'witchOuch' };
// Inside the tower, where nothing else is to be heard: a drop of water every so many seconds (not in the rooms
// above the belfry, which have sounds of their own, rooms.js; not in the treasury).
const DRIPS = [5, 13];

// Before the round starts the prince hops on the lawn by himself.
const UNDER_AT = 0.08;      // what hangs under a ledge in a room above the belfry (rooms.js): this far from the ledge's middle toward its tip, in its lengths
const IDLE_INPUT = { axis: 0, usingTilt: false, boostHeld: false, consumeBoost: () => false };

// Things that pop into the picture (World.popIn): the tower's next rows when the witch has made it higher (a top
// on the way, flow.js `top`), which would otherwise all stand there at once. For the eye and the ear.
export const POP = {
  time: 0.26,      // a thing has popped up in so long (s),
  over: 2.6,       // a little too big on the way (easeOutBack's overshoot),
  step: 0.035,     // no two of them nearer to each other in time than this (s),
  after: 0.07,     // what is collected by a thing follows it by so much, and whoever stands on it or hangs by it by twice that
  sparks: 4,       // the spell's sparks at each
};

// One round of the game: entities, collisions, generation, FX callbacks.
export class World {
  constructor(game) {
    this.game = game;
    this.art = game.art;
    this.input = game.input;
    this.audio = audio;
    this.particles = new Particles();
    this.sparkles = [];           // this frame's glints: [sx, sy, alpha, scale] (drawPlatform collects them)
    this.cam = new Camera();
    this.bg = new Background(this.art);
    this.player = new Player(this);
    this.rng = new RNG();
    this.level = new Level(this, this.rng);
    this.placeName = (game.round && game.round.place) || 'outside';
    this.who = 'prince';          // who climbs this tower (player.js FIGURES): the prince, or Lord Springalot; set before reset() like the route
    this.route = null;            // the tower in stages (stages.js): set before reset() by whoever starts the round; null is the endless game
    this.teach = false;           // the first tower's lessons say what to do, in pictures (lessons.js; whoever runs the round sets it)
    this.taught = null;           // a first climb's hints are given (tips.js): the game's record of those passed, set before reset() like the route; null: nobody is taught
    this.tips = new Tips();
    this.endlessLives = FAIRY.lives;      // the lives of an endless climb (fairy.js: the good fairy brings him back); set before reset() like the route (the simulator measures the tower by one)
    this.fairy = new Fairy();     // Lady Sparkalot, while she is about (fairyRescue)
    this.clock = 0;               // a clock that never stands still (what moves while the fairy holds time: her, her bubble)
    this.reset();
  }

  // A fresh round from `seed`, in `place` (places.js; the one it was in when none is named).
  reset(seed, place = this.placeName) {
    if (place === TREASURY.name || place === CHIMNEY.name) place = (this.vault && this.vault.from) || 'inside';   // a round is never begun in the treasury, or in the chimney
    if (this.route) place = stageAt(this.route, 0).place;                                // the route says where a round in stages begins
    this.level.route = this.route;
    this.placeName = place;
    this.place = placeOf(place);
    this.level.place = this.place;
    this.bg.setPlace(this.place);
    setScene(this.scene);      // what a height is to the eye in this round (altitude.js): the endless tower's journey, or the height itself
    // Streams from one seed: the level geometry, the hearts (their timing
    // depends on the prince's state), the events (the witch), the
    // background's gusts, what the tower itself does (window guards) and
    // the power-ups, so a seeded round lays out the same tower however it is
    // played and the tower's hazards or the power-ups can be switched off
    // without moving a branch.
    this.rng = new RNG(seed);
    this.rngEvents = new RNG(seed == null ? undefined : hash(seed + 1));
    this.level.rng = this.rng;
    this.level.rngHearts = new RNG(seed == null ? undefined : hash(seed + 2));
    this.level.rngTower = new RNG(seed == null ? undefined : hash(seed + 4));
    this.level.rngPower = new RNG(seed == null ? undefined : hash(seed + 5));
    this.level.rngStar = new RNG(seed == null ? undefined : hash(seed + 25));
    this.level.rngFauna = new RNG(seed == null ? undefined : hash(seed + 6));
    this.level.rngCuckoo = new RNG(seed == null ? undefined : hash(seed + 23));
    this.cuckooSaid = false;      // this round has said what a cuckoo is
    this.level.rngBroom = new RNG(seed == null ? undefined : hash(seed + 24));
    this.broomSaid = false;       // this round has said what the broom does
    this.starSaid = false;        // this round has said what a star sprite is
    this.level.rngGates = new RNG(seed == null ? undefined : hash(seed + 7));
    this.level.rngDark = new RNG(seed == null ? undefined : hash(seed + 8));
    this.level.rngVault = new RNG(seed == null ? undefined : hash(seed + 9));
    this.level.rngMagpie = new RNG(seed == null ? undefined : hash(seed + 15));
    this.level.rngHog = new RNG(seed == null ? undefined : hash(seed + 16));
    this.level.rngGarg = new RNG(seed == null ? undefined : hash(seed + 17));
    this.level.rngApprentice = new RNG(seed == null ? undefined : hash(seed + 18));
    this.level.rngWisp = new RNG(seed == null ? undefined : hash(seed + 19));
    this.level.rngImp = new RNG(seed == null ? undefined : hash(seed + 20));
    this.level.rngGinger = new RNG(seed == null ? undefined : hash(seed + 21));
    this.level.rngSnap = new RNG(seed == null ? undefined : hash(seed + 22));
    this.level.rngFlow = new RNG(seed == null ? undefined : hash(seed + 26));
    this.level.rngVisit = new RNG(seed == null ? undefined : hash(seed + 27));
    this.level.rngSpell = new RNG(seed == null ? undefined : hash(seed + 28));
    this.level.rngFigure = new RNG(seed == null ? undefined : hash(seed + 29));
    this.level.rngLiana = new RNG(seed == null ? undefined : hash(seed + 30));
    this.level.rngWillow = new RNG(seed == null ? undefined : hash(seed + 31));
    this.spell = null;            // the witch's spell he climbs under, as somebody else (spells.js: the chase, beginSpell), or null
    this.spellSky = null;         // the weather his last sub-stage with a weather of its own had in this climb (spellWeather)
    this.passage = null;          // { gate, t, switched }: going through a gate (enterGate), or back to the last door (`retry`)
    this.vault = null;            // the treasury he is in (enterVault): its floor, ceiling, doors, and what he had when he came
    this.checkpoint = null;       // in stages: the door he goes on from after a fall, and where the camera was ({ door, camY }); null is the lawn
    this.topReached = false;      // he has landed on Rapunzel's balcony, the tower's top (reachTop): the finale is due
    this.bg.top = null;           // (no tower has a top until a tower's last stage has built its end)
    this.tops = 0;                // how often he has reached Rapunzel in this endless climb (flow.js `top`; reachTop)
    this.topsWay = 0;             // ... and how many of her balconies on the way that was (one that ends a spell of the witch's is none of those)
    this.topGift = null;          // what she gave him the last time (giveTop)
    this.topGrown = null;         // the witch has made the tower higher and he is not back on the floor yet: { floorY, bower, next } (growTop, passTop)
    this.pops = null;             // things that are popping into the picture: { t, list, next } (popIn)
    this.said = null;             // what he says just now, in a bubble over him: { text, t, life } (say)
    this.retries = 0;             // how often he has lost a life this round and gone on (the good fairy has brought him back, or he went on from a door)
    this.fairy.reset();
    this.held = false;            // time stands still: the good fairy has him, or a hint waits for him (updateHeld)
    this.tips.reset(this.taught);
    this.fairySaid = false;       // this round has said who she is
    this.lives = this.route ? this.route.lives : this.endlessLives;   // how often he may still fall or lose his last heart, this time included: the good fairy brings him back (retry)
    this.topY = 0;                // the highest he was in this stage before he last went back to its door (the score counts it)
    this.scoreBase = 0;           // in stages: what he had climbed of this tower before the stage he is in (px), and the height that stage began at
    this.scoreFrom = 0;
    this.towerBase = 0;           // and what he climbed in the towers before this one (px): how hard it is goes by all of it
    this.tally = { t: 0, suns: 0, hurts: 0, lives: 0 };      // this tower so far: seconds of climbing, the suns he had when it began, hearts and lives lost in it (towerTally)
    this.bg.reset(new RNG(seed == null ? undefined : hash(seed + 3)));
    this.bg.rollWall(seed == null ? (Math.random() * 0x7fffffff) | 0 : hash(seed + 13), this.scene);      // the tower's wall (towerwall.js): another tower every round
    this.time = 0;
    this.platforms = [new Platform('ground', 0)];
    this.enemies = [];
    this.pickups = [];
    this.fields = [];             // updrafts
    this.braidCut = { ly: -Infinity, pieces: [] };   // where the braid ends now, and the pieces falling away
    this.particles.clear();
    this.cam.reset();
    this.player.be(this.who);
    this.player.reset(0, 0);
    this.level.reset();
    this.bg.setWall(this.route ? this.level.stage : null, this.cam);      // a stage has a wall of its own
    this.woodSpan = null;      // the dark wood of this round, if the endless tower has one (for the eye: a stream of its own)
    this.woodDepth = WOOD.depth;
    if (WOOD.endless) { const r = new RNG(seed == null ? undefined : hash(seed + 14)), from = r.range(WOOD.from[0], WOOD.from[1]); this.woodSpan = { from, to: from + r.range(WOOD.len[0], WOOD.len[1]) }; }
    // (the journey's dark wood, journey.js: the climb of the stretch that is it, and only as dark as it says)
    this.journeyWood();
    this.setWood();
    if (this.journey && this.bg.wood) this.bg.wood.said = true;      // (its name is said as every wood's is)
    // the weather (weather.js): its fronts in the endless tower and its gusts come from the round's seed
    this.weatherSeed = seed == null ? (Math.random() * 0x7fffffff) | 0 : hash(seed + 10);
    this.phase = 'idle';      // (before the weather is asked for: the lawn is snowed in only in a round)
    this.seasonChanged();     // (the season as it is now: by the date or the settings, or ?season=)
    this.bg.weather.reset(new RNG(seed == null ? undefined : hash(seed + 11)));
    // the endless tower's storms keep their own time (stepStorm): calm, a storm, the sun after it
    this.rngStorm = new RNG(seed == null ? undefined : hash(seed + 12));
    this.stormClock = { phase: 'calm', t: 0, dur: this.stormFirst != null ? this.stormFirst : this.rngStorm.range(STORM_CLOCK.first[0], STORM_CLOCK.first[1]) };
    this.bg.weather.want(this.weatherKind(), true);
    this.suns = 0;
    this.stomps = 0;
    this.nextWitchY = this.journey ? JOURNEY.from.witch : this.flow ? FLOW.witchFrom : 12000;      // (the endless tower: a stretch later, flow.js; on its journey from her stretch on, journey.js `from`)
    this.nextStorkY = treeline() + 1000;      // storks cross the sky every 1200 to 2000 px of climb
    this.woodName = null;         // the wood he is in on the endless tower's journey (events() says its name when it changes)
    this.nextMilestone = 100;
    this.hintShown = false;
    this.floorName = 'the hall';    // the floor he is on inside the tower (events() says so when it changes)
    this.webHints = 0;            // how often this round has said how to get out of a web
    this.magpieSaid = false;      // this round has said what a magpie is after
    this.willowSaid = false;      // this round has said where on a willow rod to land
    this.lianaSaid = 0;           // ... and on a liana, that a tap lets go (1), and when (2)
    this.swingSaid = 0;           // this round has said what the middle is for (1), and that he has all of it (2)
    this.hogSaid = 0;             // what this round has said about the hedgehog (1: not to land on him, 2: his belly)
    this.gargSaid = false;        // this round has said that a gargoyle wakes
    this.apprenticeSaid = false;  // this round has said who the little witch is
    this.wispSaid = false;        // this round has said what a will-o'-the-wisp does
    this.impSaid = false;         // this round has said what an imp does
    this.gingerSaid = false;      // this round has said what a gingerbread man is for
    this.snapSaid = false;        // this round has said what a snapping plant is
    this.toasts = [];
    this.dripIn = DRIPS[0];        // seconds until a drop is heard inside (ambience)
    this.over = false;
    this.overT = 0;
    this.started = false;
    // The lawn before the round: 'idle' (title hops), 'countdown' (3-2-1 on
    // the landings), then 'play' from start() on.
    this.phase = 'idle';
    this.count = 3;
    this.countT = 0;
    this.hopN = 0;
    this.nextShowoff = 4 + Math.floor(Math.random() * 3);
    this.showoff = null;          // { t, dur } while a show-off hop flips
    this.showoffPending = false;
    this.level.generateUpTo(H + 900);
  }

  // Is this round the endless tower by flow.js's rules (who is met when, how many, seen before it hurts)?
  get flow() { return FLOW.on && !this.route; }
  // Is this round the endless tower's journey (journey.js): a height a wood with its own look and its own creatures?
  // Not a world that only shows something (`plain`: the opening story's tower, a finale's, the lawn of how it began).
  get journey() { return this.flow && JOURNEY.on && !this.plain; }
  get scene() { return this.journey ? SCENE : null; }
  // Whoever bites can be come down on (flow.js `pogo`; the endless tower for now): what had no head to land on
  // (the witch on her broom, with her scissors or without, a window guard's pike, a flowerpot, a flask in the air)
  // says by `pogo` when a pogo from above beats it, and by `pogoed` what happens to it then.
  get pogo() { return this.flow && FLOW.pogo; }
  // His momentum (flow.js `momentum`), the rule or null where there is none: the towers' stages, the lawn, a treasury,
  // a room with walls, the witch's games.
  get momentum() { return this.flow && this.started && !this.plain && !this.spell && !this.vault && !this.walls ? FLOW.momentum : null; }
  // How many creatures that can take a heart are in the picture.
  creaturesInView() {
    let n = 0;
    for (const e of this.enemies) if (e.alive && !e.dead && e.kind !== 'magpie' && e.kind !== 'gingerbread' && e.y > this.cam.y && e.y < this.cam.top) n++;
    return n;
  }
  // How high he has climbed (px, m). In the endless game that is the height he reached; in the towers, where a stage
  // is built at its theme's height, it is how high he is in the tower he climbs: what its stages before this one are
  // long plus how far up this one he has been. `climbM` is all he has climbed in the round, the towers before too.
  get scoreY() { return this.scoreBase + Math.max(this.topY, this.player.maxY) - this.scoreFrom; }
  get heightM() { return Math.max(0, Math.floor(this.scoreY / PX_PER_METER)); }
  get climbM() { return Math.max(0, Math.floor((this.towerBase + this.scoreY) / PX_PER_METER)); }
  // How the climb of this tower has gone so far: the time it took (s), the suns collected in it, the hearts and the
  // lives it cost. (What a tower climbed is rated by: main.js climbed.)
  towerTally() { const y = this.tally; return { time: y.t, suns: this.suns - y.suns, hurts: y.hurts, lives: y.lives }; }
  // In stages: the stage he is in (its number from 1, its name), or null.
  // The weather here (weather.js): none inside; a stage has its own (stages.js THEMES); the endless tower has
  // fronts by height. ?weather= sets one for a visit (forceWeather).
  // Around Christmas the lawn is snowed in: the first stage, and the endless tower's first band.
  weatherKind() {
    if (this.place.inside) return 'clear';
    if (this.forceWeather) return this.forceWeather;
    if (this.route) {
      const st = this.level.stage;
      if (!st) return 'clear';
      // the stage's own weather; a storm that comes over it (now and then, and always over the crumbling tower)
      // is not there when the stage begins: it draws up once he has climbed into its span, and it passes before
      // the stage's end (weather.js stormSpan). Where it snows, it is a blizzard.
      const own = st.weather && st.weather !== 'storm' ? st.weather : st.first && this.winter ? 'snow' : 'clear';
      const span = stormSpan(this.weatherSeed || 0, st), h = this.cam.y + CAMERA_PLAYER_OFFSET - st.y0;
      if (span && h >= span.from && h < span.to) return own === 'snow' ? 'blizzard' : 'storm';
      return span && h >= span.to ? this.afterStorm(own) : own;
    }
    // the endless tower: the front of this height, and over it the storm when its time has come
    const own = frontAt(this.weatherSeed || 0, this.cam.y, this.winter, this.journey), c = this.stormClock;
    if (this.spell && this.spell.weather !== 'own' && own !== 'snow' && own !== 'blizzard') return this.spell.weather;      // (the witch's spell: a sub-stage with a weather of its own, the frog's rain or his golden hour; spellWeather)
    if (c && c.phase === 'storm' && !this.spell) return own === 'snow' ? 'blizzard' : 'storm';      // (a storm holds off while the witch's spell is on: its sub-stage is flown, spells.js)
    return c && c.phase !== 'calm' ? this.afterStorm(own) : own;
  }
  // After a storm the sun comes out: the golden hour, where the weather would be clear and it is not night.
  afterStorm(own) { return (own === 'clear' || own === 'golden') && nightAlpha(this.cam.y) < 0.5 ? 'golden' : own; }
  // The endless tower's storm keeps its own time (weather.js STORM_CLOCK): so long calm, then a storm draws up,
  // stays a while and passes, and the sun is out for a bit. From the round's start, whatever he does: it can be
  // waited out. (In stages the storm belongs to the stage instead, by how far he has climbed in it.)
  stepStorm(dt) {
    if (this.route || !this.started || this.over) return;
    if (this.journey && !since('storm', this.player.maxY)) return;      // (on the tower's journey the storms' clock begins at its stretch, journey.js `from`)
    const c = this.stormClock;
    c.t += dt;
    if (c.t < c.dur) return;
    c.phase = c.phase === 'calm' ? 'storm' : c.phase === 'storm' ? 'after' : 'calm';
    c.dur = this.rngStorm.range(STORM_CLOCK[c.phase][0], STORM_CLOCK[c.phase][1]);
    c.t = 0;
  }
  // Whether the lawn is snowed in: by the date (weather.js SEASON.byDate, off for now), or at Christmas as the player
  // chose it (SEASON.xmas), and then only in a round, from the countdown on: not on the title, the towers' screen or
  // in the opening story. ?season= says it for a visit, the title too.
  get winter() {
    if (this._winter == null) this._winter = this.forceSeason ? this.forceSeason === 'winter' || this.forceSeason === 'christmas' : SEASON.byDate && isWinter();
    return this._winter || (!this.forceSeason && SEASON.xmas && this.phase !== 'idle');
  }
  // Whether Christmas is put up (weather.js CHRISTMAS, SEASON; art/xmas.js). For the eye only.
  get christmas() { if (this._christmas == null) this._christmas = this.forceSeason ? this.forceSeason === 'christmas' : SEASON.xmas || (SEASON.byDate && isChristmas()); return this._christmas; }
  set season(v) { this.forceSeason = v || null; this.seasonChanged(); }      // ?season=christmas|winter|summer for a visit
  seasonChanged() { this._winter = this._christmas = null; this.bg.setFestive(this.christmas); }      // (... or the settings' CHRISTMAS)
  // How fast a storm's gust carries the prince sideways now, px/s. Only where the world has gusts (`gusts`: the
  // game's world; the simulator's and the opening story's have none, so the bots are not blown about yet).
  // A room with walls (the chimney): how far they are from its middle; 0 where the picture's edges lead to each other.
  get walls() { return this.vault && this.vault.half ? this.vault.half : this.hollowed ? this.spell.half : 0; }
  // He is inside the squirrel's hollow tree (the witch's spell `squirrel`, hollow.js): a place of its own, with
  // nothing of the tower in it. The picture is the tree's, and nothing of the tower's is met.
  get hollowed() { return !!this.spell && !!this.spell.inside; }
  windPush() { return this.gusts && !this.place.inside ? this.bg.weather.push : 0; }
  get stageInfo() { const st = this.route && this.level.stage; return st ? { n: st.n + 1, name: st.name, tower: st.tower + 1 } : null; }

  start() {
    this.started = true;
    this.phase = 'play'; this.count = 0; this.countT = 0;
    this.showoff = null; this.showoffPending = false; this.player.flip = 0;
    this.player.maxY = this.player.y;    // the hops on the lawn were not a climb
    if (this.flow && FLOW.startBoost != null) { this.player.boost = FLOW.startBoost; this.tips.boostWas = null; }      // (and gave no boost: the endless tower begins with it as flow.js says; the hints are not to take it for a boost of his)
    this.player.launch();
    this.audio.start();
    this.audio.neigh(this.player.fig.neigh, 0.3);
  }

  // The title's idle hop; a no-op while he is already in the air.
  hop() { if (this.player.state === 'standing') this.player.launch(HOP_VY[this.count]); }

  // PLAY was pressed: "3" now, "2" and "1" on the next landings, then the launch.
  countdown() {
    if (this.phase !== 'idle') return;
    this.phase = 'countdown'; this.countT = 0;
    this.hop();
    this.audio.count(3);
  }

  // A toast that is already up is not said twice (two lanterns the magnet brings in at once).
  toast(text, color = '#fff2a8', life = 1.6) {
    const same = this.toasts.find((t) => t.text === text && t.life > 0.4);
    if (same) { same.life = Math.max(same.life, life * 0.75); return; }
    this.toasts.push({ text, color, life, maxLife: life });
  }

  // ------------------------------------------------------------------ update
  update(dt) {
    setScene(this.scene);      // (this world's reading of a height: another world may have set its own since, altitude.js)
    useDetours(this.level.detours);      // (and what has lain between its climb outside, flow.js `legs`: the same)
    this.clock += dt;
    if (this.held) { this.updateHeld(dt); return; }      // the good fairy has him: time stands still
    this.time += dt;
    if (this.said && (this.said.t += dt) >= this.said.life) this.said = null;
    if (this.pops) this.updatePops(dt);
    this.countT += dt;
    if (this.started && !this.topReached && !this.over) this.tally.t += dt;
    this.stepStorm(dt);
    // Ribbons ride on the braid, so a wilder braid is the 'moving platform' mechanic.
    this.bg.swayAmp = 12 + clamp(this.level.difficulty.index, 0, 4) * 14;
    this.bg.updateFireflies(dt, this.cam, this.time, this);
    this.bg.updateAtmosphere(dt, this.cam, this.time, this);
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);

    // (inside the tower it is the chain down the shaft that sways, with the chandeliers on it)
    const braidX = this.place.inside ? (y) => this.bg.interior.chainX(y, this.time) : (ly) => this.bg.braidX(ly, this.time);
    for (const p of this.platforms) p.update(dt, this.time, braidX, this.cam);

    const pl = this.player;
    pl.update(dt, this.started ? this.input : IDLE_INPUT);
    if (this.showoff) { this.showoff.t += dt; pl.flip = clamp(this.showoff.t / this.showoff.dur, 0, 1) * TAU; }
    if (pl.alive && !pl.frozen && !pl.carried && !this.hollowed) this.collide();
    if (this.passage) this.updatePassage(dt);

    for (const e of this.enemies) e.update(dt, this);
    for (const f of this.fields) f.update(dt, this);
    for (const k of this.pickups) k.update(dt);
    if (this.spell) this.spell.update(dt, this);      // (the witch's spell: the bubble ahead of him, spells.js)
    this.lick();
    this.magnet(dt);
    this.fairy.update(dt, this);
    this.particles.update(dt);
    if (this.inLessons) this.cam.cap = this.lessonCap();      // (a lesson waits: its floor stays in the picture)
    this.cam.follow(pl, dt);

    this.level.generateUpTo(this.cam.top + 900);
    this.giveRest();
    this.cull();
    if (this.started) { this.events(); this.ambience(dt); }
    // cut braid pieces fall out of the view and are forgotten
    if (this.braidCut.pieces.length) {
      const camF = this.cam.layerY(PARALLAX_TOWER);
      for (const pc of this.braidCut.pieces) pc.t += dt;
      this.braidCut.pieces = this.braidCut.pieces.filter((pc) => pc.top - fallDist(pc.t) > camF - 200);
    }

    // Out of the bottom of the picture: a life lost, except in the treasury, on a stage's last floor and in the
    // first tower's lessons (rescue). (Not in a bubble: it comes up from down there.)
    if (pl.alive && !pl.carried && pl.headY < this.cam.y - 10) { if (!this.vault && !this.atStageEnd && !this.atVisitEnd && !this.atDoorEnd && !this.atTopEnd && !this.inLessons) pl.die('fell'); else this.rescue(); }
    if (!pl.alive) {
      this.overT += dt;
      // (with a life left he goes on: the good fairy has him, and sooner than the round's end or a door: retry())
      const caught = this.canRetry && this.fairyComes ? FAIRY.catch : 1.3;
      if (((pl.deathCause === 'caught' && this.overT > caught) || pl.headY < this.cam.y - 200 || this.overT > 3) && !this.retry()) this.over = true;
    }
    if (this.hinting) this.tips.update(dt, this);      // a first climb's hints (tips.js)
  }

  // Time stands still (the good fairy has him, fairyRescue): no clock of
  // the round runs, nothing of the tower moves, is made, met or taken away,
  // and the picture stays where it is. What goes on is him in her bubble,
  // her, what sparkles, and what is said. It ends with a boost, once the
  // bubble is where it waits (fairyLetGo); a press before that is not kept.
  updateHeld(dt) {
    if (this.tips.holding) return this.tips.hold(dt, this);      // (a hint waits for him: tips.js; nothing at all moves)
    const pl = this.player, wx = this.bg.weather;
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
    if (wx.flash > 0) wx.flash = Math.max(0, wx.flash - dt / 0.45);      // (a lightning's flash is not kept up)
    pl.update(dt, IDLE_INPUT);
    this.fairy.update(dt, this);
    this.particles.update(dt);
    const press = this.input.consumeBoost();
    if (!pl.carried) this.held = false;                  // (cannot be: nothing else lets him go)
    else if (press && this.fairyWaits) this.fairyLetGo();
  }

  // A world nobody plays in (the opening story's ride down the tower,
  // story.js): time passes and things move, but nothing is made, met or
  // taken away. `guests` are things of another world that are only shown
  // here: that world moves them.
  tick(dt, guests) {
    this.time += dt;
    this.bg.updateFireflies(dt, this.cam, this.time, this);
    this.bg.updateAtmosphere(dt, this.cam, this.time, this);
    const braidX = (ly) => this.bg.braidX(ly, this.time);
    for (const p of this.platforms) if (!guests.has(p)) p.update(dt, this.time, braidX, this.cam);
    for (const e of this.enemies) if (!guests.has(e) && e.y > this.cam.y - 600 && e.y < this.cam.top + 600) e.update(dt, this);
    for (const k of this.pickups) if (!guests.has(k)) k.update(dt);
    this.particles.update(dt);
    this.updatePops(dt);
  }

  collide() {
    const pl = this.player;
    const left = pl.bodyLeft, right = pl.bodyRight;
    const xOverlap = (p) => right > p.left && left < p.right;

    // Platforms: one-way surfaces, plus plank swings that are solid from below.
    if (pl.vy <= 0 && pl.state !== 'bouncing' && !pl.heldBy) {
      let best = null, gone = null;
      for (const p of this.platforms) {
        if (!p.landable) continue;
        if (pl.prevY >= p.y && pl.y <= p.y && xOverlap(p)) {
          if (this.unseen(p.y)) { gone = p; continue; }      // (out of the picture: it does not hold him, FALL_LINE)
          if (!best || p.y > best.y) best = p;
        }
      }
      // In the endless tower an edge forgives (flow.js `edge`): past the end of something by a hand's breadth, with
      // nothing under him that he is over, he lands on its end all the same.
      const reach = this.flow && FLOW.edge ? FLOW.edge.reach : 0;
      if (!best && reach > 0) {
        let gap = reach;
        for (const p of this.platforms) {
          if (!p.landable || !(pl.prevY >= p.y && pl.y <= p.y) || this.unseen(p.y)) continue;
          const d = Math.max(p.left - right, left - p.right);
          if (d < gap || (d === gap && best && p.y > best.y)) { gap = d; best = p; }
        }
        if (best) {
          pl.x = pl.x < best.x ? best.left - pl.bodyW / 2 + 2 : best.right + pl.bodyW / 2 - 2;
          this.particles.landingDust(pl.x, best.y, 0.6);
          this.onEdge(pl, best, gap);
        }
      }
      if (best) { if (best.y < this.cam.y) this.onUnseen(pl, best, true); pl.land(best); }
      else if (gone) this.onUnseen(pl, gone, false);
    } else if (pl.vy > 0) {
      for (const p of this.platforms) {
        if (!p.solidBelow || !p.landable) continue;
        const prevHead = pl.prevY + pl.h, head = pl.headY;
        if (prevHead <= p.bottom && head >= p.bottom && xOverlap(p)) { pl.bonk(p); break; }
      }
      // the treasury has a ceiling
      if (this.vault && pl.headY >= this.vault.top && pl.state !== 'bonk') { CEILING.bottom = this.vault.top; pl.bonk(CEILING); }
    }
    // a bough is wood all through: nobody is in it (the son's flight, spells.js)
    if (!pl.heldBy && !pl.carried && pl.alive) for (const p of this.platforms) if (p.def.bough && p.landable && !this.unseen(p.y) && right > p.left && left < p.right && pl.headY > p.bottom && pl.y < p.y) { this.meetBough(p); break; }
    if (!this.started) return;        // hopping on the lawn: nothing to collect, nothing that hurts

    // Enemies
    const r = pl.rect;
    const sunk = pl.vy < 0 && this.unseen(pl.y);      // (coming down with his feet out of the picture: nobody there is come down on, FALL_LINE)
    for (const e of this.enemies) {
      if (sunk || !e.alive || e.dead || !overlaps(r, e.rect) || (e.hits && !e.hits(r))) continue;
      if (e.kind === 'lightning') { if (e.hurtful && !pl.shielded) pl.hit(e); continue; }
      if (e.kind === 'flock') { this.meetFlock(e); continue; }
      if (e.kind === 'web') { this.meetWeb(e); continue; }
      if (e.kind === 'hedgehog') { this.meetHedgehog(e); continue; }
      if (e.kind === 'flask') { this.meetFlask(e); continue; }
      if (e.kind === 'snapper') { this.meetSnapper(e); continue; }
      if (e.kind === 'cuckoo') { this.meetCuckoo(e); continue; }
      if (e.kind === 'broom') { this.meetBroom(e); continue; }
      if (e.kind === 'guard' && e.soft) { this.meetGuard(e); continue; }
      if (pl.shielded && (e.hurtful || e.prey)) { this.boostPunch(e); continue; }      // (`prey`: what does not hurt just now and is knocked away all the same: the magpie, a dazed apprentice, a small wisp, the imp)      // (`prey`: what does not hurt just now and is knocked away all the same)
      const above = pl.vy < 0 && pl.y > e.y - 10;
      if (e.stompable && above) { e.stomped(this); pl.stomp(e); }
      else if (e.pogo && this.pogo && pl.vy < 0 && pl.prevY > e.y - 10) { e.pogoed(this); pl.stomp(e); }      // (the endless tower's rule, below: the witch, a pike, a pot; over it when the step began: a pike is thin)
      else if (e.hurtful && !pl.hidden) { pl.hit(e); if (e.onHit) e.onHit(this); }   // under the cloak he passes through
    }

    // Pickups
    for (const k of this.pickups) {
      if (!k.alive || !overlaps(r, k.rect)) continue;
      k.alive = false;
      this.collect(k);
    }
  }

  // A bough in his way (platforms.js boughL, boughR; spells.js, the son's flight): a limb of the tree, thick and
  // heavy with leaves. On top of it one stands as on any branch (the landing above). Otherwise nobody is in it,
  // the rocket's shield, the star and the cloak no more than he himself: he is turned back out of it by the
  // nearest way. From under it down again: a bump, the leaves shake, and it costs nothing; with thorns under it
  // (`thorny`) a heart, unless he has just lost one. Its free end forgives, as an edge does (flow.js `edge`): in
  // it by no more than `graze` from its tip, or nearer to the tip than to its underside, he is only pushed
  // aside past it, thorns or none. And sunk into its top from the side he is set on it.
  meetBough(p) {
    const pl = this.player, F = this.spell && this.spell.S.flight ? this.spell.S.flight : SPELLS.son.flight;
    const down = pl.headY - p.bottom, up = p.y - pl.y, tip = p.tip, side = p.def.dir > 0 ? tip - pl.bodyLeft : pl.bodyRight - tip;
    if (side <= F.graze || side <= Math.min(down, up)) {
      pl.turnBack('aside', tip + p.def.dir * (pl.bodyW / 2 + 1), p.def.dir * F.aside, false, F.hold);
      this.onBough(pl, p, 'tip', false);
    } else if (down <= up) {
      const hurt = p.thorny && pl.prick(p);
      if (!pl.alive) return;
      pl.turnBack('down', p.bottom - pl.h - 1, hurt ? F.knock : F.bump, hurt);
      p.hitFromBelow();
      this.onBough(pl, p, 'under', hurt);
    } else { pl.y = p.y; pl.prevY = p.y; pl.vy = Math.min(pl.vy, 0); pl.land(p); }
  }
  onBough(pl, p, where, hurt) {
    if (where === 'tip') { this.particles.leaves(pl.x, pl.y + pl.h * 0.5, 3); return; }
    if (!hurt) { this.audio.bonk(); this.audio.surface('leaf'); this.cam.shake(4, 0.15); }
    this.particles.leaves(pl.x, p.bottom, hurt ? 4 : 8);
    this.particles.stars(pl.x, pl.headY);
  }
  // The endless tower's guard (flow.js `guard`, enemies.js Guard): his body hurts nobody. A pogo on his helmet beats
  // him as ever and the boost knocks him out; his halberd, levelled or thrust, can be come down on like a window
  // guard's pike (a clank, and he has to gather himself); from below or from the side its thrust costs a heart.
  meetGuard(e) {
    const pl = this.player, r = pl.rect;
    const body = overlaps(r, e.body), blade = e.levelled && e.halberd(r);
    if (!body && !blade) return;
    if (pl.shielded) { this.boostPunch(e); return; }
    if (body && pl.vy < 0 && pl.y > e.y - 10) { e.stomped(this); pl.stomp(e); return; }
    if (!blade) return;
    if (this.pogo && pl.vy < 0 && pl.prevY > e.shaftY - 10) { e.parried(this); pl.stomp(e, e.shaftY + 26); return; }
    if (e.hurtful && !pl.hidden) pl.hit(e);
  }

  // The flock of starlings is a gate, not a bite: the boost shield (or the
  // star) bursts through it for the usual three suns, a prince coming down
  // on it bounces off a bird's back, and one who flies into it without a
  // boost is turned back down without losing a heart. Under the cloak he
  // slips through like through everything else.
  meetFlock(e) {
    const pl = this.player;
    if (pl.hidden) return;
    if (pl.shielded) {
      e.burst(this);
      e.x = pl.x;                     // where the sparks of the punch go
      this.suns += PUNCH_SUNS;
      this.onBoostPunch(pl, e);
      this.onFlockPass(pl, e);
    } else if (pl.vy < 0 && pl.y > e.y - 10) {
      e.stomped(this);
      pl.stomp(e);
    } else {
      e.turnedBack(this);
      pl.shoo(e.hitBottom, e.span);
      this.onFlockTurn(pl, e);
    }
  }
  onFlockPass(pl, e) { this.audio.flockWings(); if (e.bats) this.particles.sparkles(pl.x, pl.y + 120, 8, '#a595cc'); else this.particles.feathers(pl.x, pl.y + 120, false, 6); }
  onFlockTurn(pl, e) { this.audio.flockTurn(); if (e.bats) this.particles.sparkles(pl.x, pl.headY, 6, '#a595cc'); else this.particles.feathers(pl.x, pl.headY, false, 5); this.cam.shake(4, 0.18); }

  // --- Gates ------------------------------------------------------------------
  // He landed on a gate's landing: the door opens, the picture closes in on
  // him, the place is the other one, the picture opens again and he bounces
  // on, on the same landing at the same height. Nothing can touch him on
  // the way (he waits, `frozen`), and a gate leads through once.
  enterGate(gate) {
    gate.used = true;
    this.passage = { gate, t: 0, switched: false };
    this.player.frozen = true;
    if (gate.gold && !gate.chimney) this.audio.goldDoor(); else if (gate.exit || gate.leave) this.audio.stageDoor(); else this.audio.gate();
  }
  updatePassage(dt) {
    const ps = this.passage, pl = this.player;
    ps.t += dt;
    if (!ps.switched && ps.t >= GATE_OPEN + GATE_IRIS) { ps.switched = true; if (ps.retry) this.backToDoor(); else this.switchPlace(ps.gate); }
    if (ps.t >= GATE_OPEN + 2 * GATE_IRIS) {
      this.passage = null;
      pl.frozen = false;
      pl.invuln = Math.max(pl.invuln, 0.8);
      pl.launch();
    }
  }
  // How far the picture has closed in on him, 0 to 1.
  get iris() { const ps = this.passage; if (!ps) return 0; const u = (ps.t - GATE_OPEN) / GATE_IRIS; return clamp(u < 1 ? u : 2 - u, 0, 1); }
  // What a platform below a gate is on the other side (the place he is in
  // now): a branch is a ledge and a ledge a branch, a ribbon a chandelier
  // and a bow a bell (and back, where the braid still hangs), a gallery a
  // branch, a board a board. Above the trees, where no trunk stands to
  // carry a branch, a ledge and a gallery are clouds out there, and coming
  // in a cloud is a ledge (one in the middle a chandelier) and a balcony a
  // gallery. What has no like there is gone.
  twin(p) {
    const inside = this.place.inside, style = inside ? STONE_STYLE : treeStyleIndexAt(p.y);
    const sky = !inside && cloudAmount(p.y) >= 0.5;
    const onBraid = (kind) => { const ly = Platform.worldToLayer(p.y, PARALLAX_TOWER, this.cam.y); return ly > this.braidCut.ly ? new Platform(kind, p.y, { ly }) : null; };
    const cloud = (wide) => new Platform('cloud', p.y, { x: clamp(p.x, -190, 190), cloud: 'thick', size: wide ? 'wide' : 'normal', phase: p.id % 6, variant: p.id % 2 });
    switch (p.kind) {
      case 'branchL': case 'branchR': if (sky) return cloud(p.len === 'long'); p.style = style; return p;
      case 'willowL': case 'willowR': return inside ? new Platform(p.kind === 'willowL' ? 'branchL' : 'branchR', p.y, { style, lenScale: p.lenScale, variant: p.variant }) : p;
      case 'swing': return p;
      case 'ribbon': return inside ? new Platform('chandelier', p.y) : null;
      case 'bow': return inside ? new Platform('bell', p.y) : null;
      case 'chandelier': return inside ? null : onBraid('ribbon');
      case 'bell': case 'tome': return inside ? null : onBraid('bow');
      case 'gallery': return inside ? null : sky ? cloud(false) : new Platform(p.side === 'L' ? 'branchL' : 'branchR', p.y, { style });
      case 'cloud': return !inside ? null : Math.abs(p.x) < 90 ? new Platform('chandelier', p.y) : new Platform(p.x < 0 ? 'branchL' : 'branchR', p.y, { style, len: p.size === 'wide' ? 'long' : 'normal', variant: p.variant });
      case 'balcony': return inside ? new Platform('gallery', p.y, { side: p.side, x: p.side === 'L' ? -GALLERY_X : GALLERY_X, variant: p.id % 2 }) : null;
      default: return null;
    }
  }
  // The other place, from the gate's height on. What was built above goes
  // (the level builds the new place's rows there), everything alive goes;
  // below, what he could stand on stays as its like on this side (`twin`),
  // so a prince who drops back off the landing still has something under him.
  setPlace(name) {
    this.fairy.reset(); this.held = false;      // (the good fairy, if she was still about, stays where he came from)
    this.placeName = name;
    this.place = placeOf(name);
    this.level.place = this.place;
    this.bg.setPlace(this.place);
  }
  switchPlace(gate) {
    if (gate.gold === 'in') return this.enterVault(gate);
    if (gate.gold === 'out') return this.leaveVault(gate);
    if (gate.exit) return this.nextStage(gate);
    const pl = this.player;
    // The endless tower's rooms (flow.js `visit`): a door from outside leads into one, and its own door (`leave`)
    // out again; the picture, which had stayed with the room's last floor, goes on with him.
    const into = this.flow && !!FLOW.visit && !this.place.inside && !this.place.vault, out = !!gate.leave;
    this.setPlace(this.place.other);
    if (out || into) this.cam.cap = null;      // (and so at a leg's door, flow.js `legs`: the picture had stayed with the floor under it)
    if (!this.route && this.level.top && this.level.top.end) { this.level.clearTopEnd(); this.clearTop(); this.cam.cap = null; }      // (a door under Rapunzel's balcony: what stood of the tower's top is gone with the rows)
    const top = gate.y + 60;
    this.platforms = this.platforms.map((p) => (p === gate || p.kind === 'ground' ? p : p.y > top || !p.landable ? null : this.twin(p))).filter(Boolean);
    this.enemies.length = 0;
    this.fields.length = 0;
    this.pickups = this.pickups.filter((k) => k.y <= top);
    this.particles.clear();
    const room = into ? this.level.enterVisit(gate.y, BEAT * 0.9) : null, left = out ? this.level.leaveVisit(gate.y, BEAT * 0.9) : null;
    if (!into && !out) this.level.restartFrom(gate.y, BEAT * 0.9);
    if (left) this.woodAgain();
    this.level.generateUpTo(this.cam.top + 900);
    this.bg.weather.want(this.weatherKind(), true);      // through a gate: the weather out there is there when the picture opens
    this.nextWitchY = Math.max(this.nextWitchY, pl.maxY + 3000);
    this.floorName = this.level.zone(pl.maxY).name;      // the place is said, not the floor
    if (room) this.toast(room.name[0].toUpperCase() + room.name.slice(1), '#fff2a8', 2.4);      // (a room behind a door: which one it is)
    else if (this.journey && !this.place.inside) { this.woodName = nameAt(Math.max(pl.maxY, gate.y)); this.toast(cap(this.woodName), WOOD_SAID, 2.4); }      // (on the journey: the wood he comes out into)
    else this.toast((!this.place.inside && cloudAmount(gate.y) >= 0.5 && this.place.arriveHigh) || this.place.arrive, '#fff2a8', 2);      // (above the trees it is the sky he comes out into)
    if (room) this.onVisit(pl, room); else if (left) this.onVisitLeft(pl, left, gate.y - left.from);
    this.onGatePass(pl, gate);
  }
  // The level has built a room's end (flow.js `visit`): the picture stops with its last floor, as at a stage's.
  onVisitEnd(vis) { this.cam.cap = vis.end.floorY - FLOW.visit.shown; }
  // The level has built a leg's door (flow.js `legs`): the picture stops with the floor under it in the same way,
  // so that there is no way on but through it. Who drops out of the picture there is carried back up.
  onDoorEnd(d) { this.cam.cap = d.end.floorY - FLOW.visit.shown; }
  get atDoorEnd() { const d = this.level.doorIn; return !!d && !!d.end && !this.place.inside && !this.vault && this.player.maxY >= d.end.floorY; }
  // He is on a room's last floor or over it: who drops out of the picture there is carried back up (rescue).
  get atVisitEnd() { const v = this.level.visit; return !!v && !!v.end && this.place.inside && !this.vault && this.player.maxY >= v.end.floorY; }
  // The level has built the endless tower's top (flow.js `top`): the picture stops with the floor under Rapunzel's
  // balcony, as at a tower's; the wall ends above it, and she stands in her door and waits. Who drops out of the
  // picture there is carried back up.
  onTopEnd(tp) { this.cam.cap = tp.end.floorY - FLOW.top.shown; this.raiseTop(tp.end.door); if (this.spell && tp.extra) this.spellRoof(tp); }
  // About how high her balcony is, the next one he is to reach (m; the HUD says it). 0: the tower has no top.
  get topGoalM() { return !this.route && FLOW.top && FLOW.on && this.level.top ? Math.round(this.level.topGuess() / 100) : 0; }
  get atTopEnd() { const tp = this.route ? null : this.level.top; return !!tp && !!tp.end && !this.place.inside && !this.vault && this.player.maxY >= tp.end.floorY; }
  onVisit(pl, room) {}                      // he is in a room behind a door (the simulator counts here)
  onWood(pl, name) {}                       // he has climbed into another wood of the journey (journey.js)
  onVisitLeft(pl, room, len) {}             // and out of it again, `len` px higher
  onGatePass(pl, gate) {}                   // the simulator counts here
  onStage(pl, stage) {}
  onRetry(pl, stage, cause) {}

  // --- Stages (stages.js) -----------------------------------------------------
  // Through a stage's door (the picture is shut): the next stage is another
  // piece of the tower altogether, built at its theme's height, so nothing
  // comes along but the prince and what he has. He stands on a landing like
  // the one he left, at the same place in the picture, the door behind him;
  // the wall has the stage's look, the braid is whole again, and what he has
  // climbed so far is kept apart from the height he is at now (scoreY).
  nextStage(gate) {
    const pl = this.player, base = this.scoreY, lift = gate.y - this.cam.y;
    const st = stageAt(this.route, this.level.stage.n + 1), y = st.from;
    this.setPlace(st.place);
    this.platforms = this.platforms.filter((p) => p.kind === 'ground');
    this.enemies.length = 0; this.fields.length = 0; this.pickups.length = 0;
    this.particles.clear();
    this.braidCut = { ly: -Infinity, pieces: [] };
    this.cam.cap = null;
    this.cam.jumpTo(y - lift);
    const door = new Platform('gate', y, { side: gate.side, x: gate.x, ly: Platform.worldToLayer(y, Platform.layerFactor('gate'), this.cam.y) });
    door.used = true;
    this.platforms.push(door);
    pl.x = door.x; pl.y = y; pl.prevY = y; pl.maxY = y; pl.landedOn = door;
    this.scoreBase = base; this.scoreFrom = y; this.topY = y;
    this.bg.setWall(st, this.cam);
    this.setWood(st);      // (the level is still in the stage he leaves)
    this.level.enterStage({ ...st, base: this.towerBase + base }, y, BEAT * 0.9);
    this.bg.weather.want(this.weatherKind(), true);      // the next stage's weather is there when the picture opens
    this.level.generateUpTo(this.cam.top + 900);
    this.nextWitchY = Math.max(12000, y + 3000);      // she and the storks keep to the heights they have in the endless tower
    this.nextStorkY = Math.max(47000, y + 400);
    this.floorName = this.level.zone(y).name;
    this.checkpoint = { door, camY: this.cam.y };      // from here he goes on after a fall
    this.toast(st.name, '#fff2a8', 2.4);
    this.onStage(pl, this.level.stage);
    this.onGatePass(pl, gate);
  }
  // The level has built a stage's end: the camera stops with its last floor
  // in the picture (camera.js `cap`), so he can bounce there until he has
  // found the door, and whoever drops out of the picture there is carried
  // back up (rescue) instead of ending his round below a floor.
  onStageEnd(st) { this.cam.cap = st.end.floorY - this.route.floorShown; if (st.end.top) this.raiseTop(st.end.door); }

  // --- A tower's top (docs/plans/towers.md) -----------------------------------
  // A tower's last stage has built its end: the wall ends above Rapunzel's
  // balcony, under the roof (background.js `top`), and she stands in her
  // door and waits.
  raiseTop(bower) {
    const R = this.art.finale.rapunzel;
    this.bg.top = { ly: bower.ly + (this.route || STAGES).topBelow, sill: bower.ly, balcony: true, on: (g, x, fy) => g.blit(R.stand, x, fy - Math.round(Math.abs(Math.sin(this.time * 2.2)) * 2) * 4) };
  }
  clearTop() { this.bg.top = null; this.topReached = false; }
  // He has landed on her balcony: the tower is climbed. He waits there, and
  // nothing can touch him; whoever runs the round shows what happens next
  // (the game: finale.js) and then calls nextTower().
  // In the endless tower (flow.js `top`) it is a top on the way: she gives him what she has (giveTop), and
  // whoever runs the round shows the witch making the tower higher (the game: finale.js, `again`) and then calls
  // passTop().
  reachTop(bower) {
    this.topReached = true;
    this.player.frozen = true;
    this.enemies.length = 0; this.fields.length = 0;
    if (!this.route) this.giveTop();
    this.onTop(this.player, this.level.stage);
  }
  onTop(pl, stage) {}
  // What Rapunzel gives him in the endless tower: all his hearts, the boost full, and a life more (FLOW.top `life`,
  // up to `lives`; who has those gets suns). With `full` the life and the suns are only for a prince who landed
  // with all his hearts: a heart missing, and she fills his hearts and nothing more (`only`). `topGift` says what
  // it was to whoever shows it.
  giveTop() {
    const F = FLOW.top, pl = this.player, missing = pl.hearts < MAX_HEARTS, boost = !this.hasBoost;      // (`boost`: it is not his yet, her first balcony on the tower's journey: the boost is what she gives there)
    this.tops++;
    if (!(this.level.top && this.level.top.extra)) this.topsWay++;
    pl.hearts = MAX_HEARTS; pl.boost = BOOST_CHARGES; pl.boostCooldown = 0;
    // (a climb of one life is a climb without the good fairy, ?lives=1 and the simulator's measure: none to give there)
    // (and the balcony a spell of the witch's ends at, spells.js, gives one only if its table says so)
    const tp = this.level.top, own = tp && tp.extra && !SPELLS[tp.extra].life;
    // (`full`: a heart missing as he landed, and she gives no more than the hearts; not where no life is given at
    // all, a climb of one life and a spell's balcony: suns there, as before)
    const gives = isFinite(this.lives) && this.endlessLives > 1 && !own, only = gives && F.full && missing;
    const life = gives && !only && !boost ? Math.max(0, Math.min(F.life, F.lives - this.lives)) : 0, suns = life || only || boost ? 0 : F.suns;
    this.lives += life; this.suns += suns;
    this.topGift = { n: this.tops, life, suns, hearts: missing, only: only && !boost, boost, y: this.level.topGuess() };      // (`y`: how high her balcony stands)
    this.toasts.length = 0;      // (what was said on the way up is over)
    this.onTopGift(pl, this.topGift);
  }
  onTopGift(pl, gift) {}                     // (the stats and the simulator count here)
  // The witch has made the endless tower higher (her balcony has gone up out of the picture with it): he is on
  // the floor under where it was, at `at` (px from the middle, and above that floor) or straight under where he
  // stood, the picture goes on with him again, and the tower's rows go on from that floor. Nothing touches him
  // for a moment.
  passTop(at = null) {
    const pl = this.player, tp = this.level.top, F = FLOW.top;
    const G = this.topGrown || (tp && tp.end ? { floorY: tp.end.floorY, bower: tp.end.door } : null);
    if (!G) return;
    const floorY = G.floorY, bower = G.bower;
    this.platforms = this.platforms.filter((p) => p !== bower);
    this.clearTop();
    this.cam.cap = null;
    // where he comes down: over the nearest thing of that floor
    const floor = this.platforms.filter((p) => p.under && p.landable && Math.abs(p.y - floorY) < 80);
    let x = at ? at.x : pl.x, on = null;
    for (const p of floor) if (!on || Math.abs(clamp(x, p.left + 30, p.right - 30) - x) < Math.abs(clamp(x, on.left + 30, on.right - 30) - x)) on = p;
    if (on) x = clamp(x, on.left + 30, on.right - 30);
    pl.frozen = false; pl.landedOn = null; pl.vx = 0; pl.vy = 0; pl.flip = 0;
    pl.x = x; pl.y = (on ? on.y : floorY) + Math.max(4, at ? at.y : 4); pl.prevY = pl.y;
    pl.setState('falling');
    pl.invuln = Math.max(pl.invuln, F.shield);
    if (!this.topGrown) this.growTop();      // (nobody has shown the tower growing: its rows are simply there)
    const { next, cast, rescue } = this.topGrown;
    this.topGrown = null;
    this.endPops();                          // (and whatever was still popping up is there when he is)
    this.nextWitchY = Math.max(this.nextWitchY, pl.maxY + 3000);
    if (rescue) this.endSpell();             // (the witch's spell is over: he is himself again, spells.js)
    if (cast) this.beginSpell(cast);         // (or it begins: somebody else climbs from here, and says so; the HUD's line has her height)
    else this.toast(this.topGift && this.topGift.boost ? 'The boost is yours!' : `Rapunzel: ${this.topGoalM} m now!`, '#ffd0dc', 2.6);
    this.onTopPassed(pl, next);
  }
  onTopPassed(pl, next) {}
  // The witch makes the endless tower higher: its rows go on from the floor under her balcony (level.js passTop),
  // before he is back on that floor (passTop, which does it itself if nobody has). Whoever shows the tower
  // growing calls it as it begins to (finale.js `again`), with `pop`: what of the new rows is in the picture is
  // not there all at once but pops up, between `from` and `to` seconds from now (popIn).
  growTop(pop = null) {
    const tp = this.level.top;
    if (this.topGrown || !tp || !tp.end) return;
    const was = pop ? new Set([...this.platforms, ...this.enemies, ...this.pickups, ...this.fields]) : null;
    // (the witch's spell, spells.js: `cast`, one begins on this floor; `rescue`, this balcony ends one)
    this.topGrown = { floorY: tp.end.floorY, bower: tp.end.door, next: null, cast: this.level.spellDue(), rescue: tp.extra || null };
    this.topGrown.next = this.level.passTop(BEAT * 0.9);
    this.woodAgain();
    this.level.generateUpTo(this.cam.top + 900);
    if (pop) this.popIn([...this.platforms, ...this.enemies, ...this.pickups, ...this.fields].filter((o) => !was.has(o)), pop.from, pop.to, pop.color);
  }
  // --- The witch's spells (spells.js) ---
  // Who is played just now: who climbs this tower, or whoever the witch's spell has put in his place.
  get climber() { return this.spell ? this.spell.S.who : this.who; }
  // The witch's trick has not worn off (passTop, on the floor under the balcony it was cast at): somebody else
  // climbs from here, the sub-stage the level has planned (level.js planSpell), up to a balcony of Rapunzel's of
  // its own. `son`: the bubble has floated away up the tower with the prince, and Lord Springalot is after it,
  // his tank full. The bubble waits over the sub-stage's floors, the last time by her roof.
  // `frog`: he is a frog still, and climbs on as one.
  beginSpell(kind) {
    const S = SPELLS[kind], B = S.bubble, pl = this.player, sp = this.level.spell, tp = this.level.top;
    if (!sp) return;
    pl.be(S.who);
    pl.boost = BOOST_CHARGES; pl.boostCooldown = 0;
    let stations = null;
    if (B) {
      // (the bubble's stations: over the chase's first row, over each of its floors, and by Rapunzel's roof at the end)
      stations = [];
      // (in a flight: over the floor it begins on, where it is seen as he sets out, and on the side away from the way on)
      const away = (next) => -(next.side || Math.sign(next.x) || 1) * B.x;
      if (S.flight) stations.push({ x: away(sp.rows[1]), y: sp.from + B.first[0], floor: sp.from + B.first[1] });
      sp.rows.forEach((row, k) => { const next = sp.rows[k + 1]; if ((row.floor || (!k && !S.flight)) && next) stations.push({ x: away(S.flight ? sp.rows[k + 2] || next : next), y: row.y + B.over, floor: row.y }); });
      stations.push({ x: 0, y: sp.to + FLOW.top.doorGap + B.roof[1], floor: sp.to });
    }
    // (`fairy`: the good fairy's cushion under him, which is what is steered from here, and the picture has him higher)
    // (`squirrel`: the hollow tree it runs up, a place of its own, and the picture has it lower: what comes is seen sooner)
    this.spell = S.catch ? new Catch(kind, new RNG(hash(sp.to + 7)), this, sp.from) : S.hollow ? new Hollow(kind, new RNG(hash(sp.to + 7)), this, sp) : new Chase(kind, stations, new RNG(hash(sp.to + 7)));
    if (S.catch) this.cam.offset = S.catch.offset;
    if (S.hollow) this.cam.offset = S.hollow.offset;
    this.spell.weather = this.spellWeather(S);
    if (tp && tp.extra && tp.end) this.spellRoof(tp);
    this.toast(S.toast, SPELLS.magic, 3);
    this.say(S.hello[this.tops % S.hello.length], 1.6);
    this.onSpell(pl, kind, sp);
  }
  // The weather of a spell's sub-stage (spells.js `weather`: a kind's chance, and what is left over is the tower's own
  // there, 'own'): rolled as the spell is cast, on the weather's own seed, and never what the last such sub-stage
  // had in this climb, so that it takes turns (the next of the table then).
  spellWeather(S) {
    const T = S.weather;
    if (!T) return 'own';
    const kinds = [...Object.keys(T), 'own'], r = (hash((this.weatherSeed || 0) + 131 * this.tops) % 1000) / 1000;
    let k = kinds.length - 1, sum = 0;
    for (let i = 0; i < kinds.length - 1; i++) if (r < (sum += T[kinds[i]])) { k = i; break; }
    if (kinds[k] === this.spellSky) k = (k + 1) % kinds.length;
    return (this.spellSky = kinds[k]);
  }
  // Rapunzel's balcony at the sub-stage's end stands: the bubble's last place is by its roof, on the side away
  // from the last perch below it.
  spellRoof(tp) {
    const sp = this.level.spell, perch = sp ? [...sp.rows].reverse().find((r) => !r.floor) : null;
    this.spell.roof(tp.end.door, perch ? -(perch.side || Math.sign(perch.x) || 1) : -1, tp.end.floorY);      // (a flight's rows have no side: away from the way through the last thing then)
  }
  // He has reached that balcony and is on the floor under it again (passTop): the spell is over, and who climbs
  // this tower is himself again.
  endSpell() {
    const sp = this.spell;
    if (!sp) return;
    this.spell = null;
    if (sp.end) sp.end(this);      // (the good fairy's cushion goes with her)
    this.cam.offset = null;
    this.player.be(this.who);
    this.onSpellEnd(this.player, sp.kind);
  }
  onSpell(pl, kind, plan) {}                // the witch's spell begins (the simulator counts here)
  onSpellEnd(pl, kind) {}
  onLeap(pl, spell) {}                      // the squirrel has leapt to the other wall of its tree (hollow.js), taken an acorn, stuck in resin
  onAcorn(pl, acorn) {}
  onStuck(pl, resin) {}
  onCatch(pl, spell) {}                     // the good fairy has caught him on her cushion (spells.js Catch), or missed him
  onMiss(pl, spell) {}
  // Asleep, he is turned back before the picture's edge (player.js `adrift`): a puff of her light where it happens.
  onDriftTurn(pl, side) { this.particles.sparkles(pl.x + side * 30, pl.y + pl.h * 0.5, 6, FAIRY.light); }
  // --- things that pop into the picture (POP) ---
  // `things` have just been made. Those in the picture are not there yet: each pops up at a time of its own
  // between `from` and `to` seconds from now, by its height, from the lowest upwards, and whoever stands on a
  // thing or hangs by it a moment after it; no two at once. Until its time a thing is not drawn; then it is drawn
  // growing out of a point, a little too big, and settles (draw), with a plop that climbs a scale and a few
  // sparks in `color`. For the eye and the ear only: the things are in the world from the start, so nobody is in
  // the round while they pop up, or endPops() has been called.
  popIn(things, from, to, color = C.sun1) {
    const cam = this.cam, list = [], braidX = (ly) => this.bg.braidX(ly, this.time);
    for (const o of things) if (o instanceof Platform) o.update(0, this.time, braidX, cam);      // (what is on the tower or the braid is where the picture has it)
    for (const o of things) if (o.y > cam.y - 60 && o.y < cam.top + 60 && Math.abs(o.x) < W / 2 + 60 && o.kind !== 'ground' && o.kind !== 'bower') list.push(o);
    if (!list.length) return;
    let y0 = Infinity, y1 = -Infinity;
    for (const o of list) { y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y); }
    const after = (o) => (o instanceof Platform ? 0 : this.enemies.includes(o) ? 2 : 1) * POP.after;
    for (const o of list) o.popAt = from + (to - from) * (y1 > y0 ? (o.y - y0) / (y1 - y0) : 0) + after(o);
    list.sort((a, b) => a.popAt - b.popAt);
    for (let i = 1; i < list.length; i++) list[i].popAt = Math.max(list[i].popAt, list[i - 1].popAt + POP.step);
    const last = list[list.length - 1].popAt;
    if (last > to) for (const o of list) o.popAt = from + (o.popAt - from) * (to - from) / (last - from);      // (many of them: nearer to each other, and done in time all the same)
    this.pops = { t: 0, list, next: 0, color };
  }
  updatePops(dt) {
    const q = this.pops;
    if (!q) return;
    q.t += dt;
    while (q.next < q.list.length && q.list[q.next].popAt <= q.t) {
      const o = q.list[q.next];
      this.audio.plop(q.next, q.list.length);
      this.particles.sparkles(this.popX(o), o.y + (o instanceof Platform ? 0 : 20), POP.sparks, q.color);
      q.next++;
    }
    if (q.next >= q.list.length && q.t >= q.list[q.list.length - 1].popAt + POP.time) this.endPops();
  }
  // Whatever was still to pop up is there.
  endPops() {
    const q = this.pops;
    if (!q) return;
    for (const o of q.list) o.popAt = null;
    this.pops = null;
  }
  // How far a thing has popped up: 0 it is not there yet, 1 it is there (as is whatever does not pop up).
  popOf(o) { const q = this.pops; return !q || o.popAt == null ? 1 : clamp((q.t - o.popAt) / POP.time, 0, 1); }
  // The point it grows out of (world x): a branch out of its tree, a ledge out of its pillar, anything else out of its middle.
  popX(o) { return o.kind === 'branchL' ? o.left : o.kind === 'branchR' ? o.right : o.def && (o.def.bough || o.def.willow) ? o.def.root : o.x; }
  // He says something, in a speech bubble that goes with him for `life` seconds (his answer to Rapunzel as he
  // climbs on: finale.js rejoin). For the eye only.
  say(text, life = 1.5) { this.said = { text, t: 0, life }; }
  // The witch has made the tower higher: he is at its foot again, on the
  // lawn, and the next tower's first stage goes up from there. The height
  // begins at nothing again (it is the height in the tower he climbs); what
  // he has collected stays his, and he has all his hearts and all his
  // lives again. The round waits as before its start (the countdown, then
  // start()).
  nextTower() {
    const pl = this.player;
    this.towerBase += this.scoreY;
    const st = stageAt(this.route, this.level.stage.n + 1);
    this.setPlace(st.place);
    this.platforms = this.platforms.filter((p) => p.kind === 'ground');
    this.enemies.length = 0; this.fields.length = 0; this.pickups.length = 0;
    this.particles.clear();
    this.braidCut = { ly: -Infinity, pieces: [] };
    this.clearTop();
    this.passage = null; this.checkpoint = null;
    this.cam.reset();
    pl.reset(0, 0);
    this.lives = this.route.lives;
    this.scoreBase = 0; this.scoreFrom = 0; this.topY = 0;
    this.tally = { t: 0, suns: this.suns, hurts: 0, lives: 0 };
    this.nextMilestone = 100;
    this.bg.setWall(st, this.cam);
    this.setWood(st);      // (the level is still in the stage he leaves)
    this.level.enterStage({ ...st, base: this.towerBase }, 0, 300);
    this.bg.weather.want(this.weatherKind(), true);
    this.level.generateUpTo(this.cam.top + 900);
    this.nextWitchY = 12000; this.nextStorkY = 47000;
    this.floorName = this.level.zone(0).name;
    this.over = false; this.overT = 0;
    this.started = false; this.phase = 'idle'; this.count = 3; this.countT = 0;
    this.hopN = 0; this.showoff = null; this.showoffPending = false;
    this.onStage(pl, this.level.stage);
  }
  get atStageEnd() { const st = this.route && this.level.stage; return !!st && !!st.end && this.player.maxY >= st.end.floorY; }
  // He fell or lost his last heart: that costs a life. With one left the
  // good fairy brings him back where he is (fairyRescue), in the endless
  // tower and in the towers alike. Without her in the towers (FAIRY.towers
  // off, or nothing in the picture to hold him) he goes on from the last
  // door he came through (the first time, from the lawn): the picture
  // closes, and backToDoor() puts everything in its place. False: it was
  // his last, the round is over.
  get canRetry() { return !this.vault && (this.lives > 1 || this.freeFall); }
  // The first level cannot be lost (journey.js `from.fall`): under that height a fall costs no life, the good
  // fairy brings him back for nothing, however many lives the climb has.
  get freeFall() { return !!this.journey && !this.spell && this.player.maxY < JOURNEY.from.fall; }
  // Is the boost his? On the tower's journey Rapunzel gives it at her first balcony (journey.js `from.boost`):
  // until then he has none, a landing fills none (player.js land) and the HUD shows none (hud.js drawBoost).
  get hasBoost() { return !this.journey || this.tops > 0 || !!this.spell || this.player.maxY >= JOURNEY.from.boost; }
  get fairyComes() { return !this.route || FAIRY.towers; }
  retry() {
    if (this.passage && this.passage.retry) return true;
    if (!this.canRetry) return false;
    const to = this.fairyComes ? this.fairySpot() : null;
    if (!this.route && !to) return false;      // (nothing to hold him over: there always is)
    this.fairyFree = this.freeFall;
    if (!this.fairyFree) { this.lives--; this.tally.lives++; }
    this.retries++;
    if (to) return this.fairyRescue(to);
    this.passage = { retry: true, gate: null, t: GATE_OPEN, switched: false };
    this.audio.gate();
    return true;
  }
  // --- The good fairy (fairy.js) ----------------------------------------------
  // Lady Sparkalot comes for him, and time stands still (`held`, updateHeld):
  // her bubble (the treasury's) has him where he is, under the picture after
  // a fall or in the air after a last heart, and he is himself again in it,
  // with all his hearts and the boost full. It carries him to a place under
  // `to` and waits there with him; she flies in, leads it with her wand,
  // says her word, and how many lives he has left is said (onCarryThere).
  // Then it is his turn: a boost, which costs him none, bursts the bubble
  // and throws him up through `to`, and the tower goes on (fairyLetGo);
  // nothing can touch him for a moment more. He comes down on `to`, should
  // he do nothing else: a boost takes the picture up with him, so what was
  // under him would be out of it.
  fairyRescue(to) {
    const pl = this.player, cause = pl.deathCause;
    const had = this.hasBoost;
    pl.revive();
    if (!had) pl.boost = 0;      // (the boost is not his yet: she gives him none to keep)
    pl.invuln = 9;
    pl.carry(to, true, -FAIRY.under);
    this.held = true;
    this.over = false; this.overT = 0;
    if (this.spell && this.spell.cushion && !this.fairy.on) this.fairy.from(this.spell.fx, this.spell.fy);      // (she has been under her cushion all along, spells.js Catch: from there)
    this.fairy.come(this, to, this.lives);
    this.audio.fairy(); this.audio.bubble();
    if (!this.fairySaid) { this.fairySaid = true; this.toast('Lady Sparkalot to the rescue!', FAIRY.light, 2); }
    this.onFairy(pl, to, cause, this.fairyFree);
    return true;
  }
  // The bubble is where it waits.
  onCarryThere(pl) {
    if (!this.held) return;
    this.fairy.arrive();
    this.audio.voice('mum', this.fairy.line);
    if (this.fairyFree) { this.toast('Try again!', '#fff2a8', 2.2); return; }      // (the first level: it cost no life)
    this.toast(this.lives === 1 ? 'Last life!' : `${this.lives} lives left`, this.lives === 1 ? '#ff9ab0' : '#fff2a8', 2.2);
    if (this.lives === 1) this.audio.lastLife();
  }
  // It waits for his boost (the picture that says so: `hint`).
  get fairyWaits() { const c = this.held && this.player.carried; return !!c && c.there && c.thereT >= FAIRY.ready; }
  fairyLetGo() {
    const pl = this.player;
    this.held = false;
    pl.kick();
    this.onCarryEnd(pl);
  }
  // What her bubble waits under: the lowest thing in the picture that will
  // hold him, at least FAIRY.min above its bottom edge (in a row of two, the
  // nearer): by choice one that stays where it is and that nobody stands on
  // (no dry branch, no wisp of cloud or drifting one, no spring, no gate);
  // else the lowest thing in the picture there is to land on. Null: there
  // is nothing (the rows are closer than that: it does not happen).
  fairySpot() {
    const pl = this.player, bottom = Math.max(this.cam.y, this.cam.target), floor = bottom + FAIRY.min, top = bottom + H - 20;      // (the picture's bottom edge where it is going to be: it may still be on its way up)
    const lower = (p, q) => !q || p.y < q.y - 40 || (Math.abs(p.y - q.y) <= 40 && Math.abs(p.x - pl.x) < Math.abs(q.x - pl.x));
    if (this.spell && this.spell.cushion) return this.spell.cushion;      // (the witch's spell `fairy`: under her own cushion, wherever it is in the picture)
    if (this.hollowed) return this.spell.air(bottom, FAIRY.under);          // (`squirrel`: in the middle of its tree's shaft, hollow.js)
    let good = null, any = null;
    for (const p of this.platforms) {
      if (!p.landable || p.def.ground || p.def.bough || p.y < floor || p.y > top) continue;      // (no bough: there is no getting up through one)
      if (!p.def.gate && lower(p, any)) any = p;
      if (HOLDS[p.kind] && !p.dry && !p.vx && !p.drift && p.cloud !== 'storm' && !this.standsOn(p) && lower(p, good)) good = p;
    }
    return good || any || this.fairyAir(bottom);
  }
  // In the son's flight (spells.js `flight`) there is mostly nothing in the picture that he gets up through. Her
  // bubble waits in the air then: under the way through the next thing above it (and over a thing it would be in),
  // and his rocket, which is endless there, takes him on from it. What is given is a place and nothing to land on.
  fairyAir(bottom) {
    const sp = this.level.spell;
    if (!sp || !this.spell || !this.spell.S.flight) return null;
    let y = bottom + FAIRY.air, x = this.player.x;
    for (const row of sp.rows) {
      if (row.floor || row.form === 'open' || row.y <= y - FAIRY.clear[0]) continue;
      if (row.y < y + FAIRY.clear[1]) { y = row.y + FAIRY.clear[0]; continue; }      // (the bubble would be in the boughs: over them then, and the way on is through the next thing)
      x = row.x;
      break;
    }
    return { kind: 'air', x, y: y + FAIRY.under, w: 0, boxW: 0, landable: false, def: {} };
  }
  // Whether somebody stands on a thing to land on, or right over it.
  standsOn(p) {
    for (const e of this.enemies) if (e.alive && !e.dead && Math.abs(e.x - p.x) < p.boxW / 2 + 70 && e.y > p.y - 80 && e.y < p.y + 260) return true;
    return false;
  }
  onFairy(pl, to, cause) {}                 // she has him (the game keeps the best height here, the simulator counts)
  // Back at the door (the picture is shut): the stage's rows are built anew
  // from there, he stands on its landing with all his hearts, and what he
  // collected and how high he was stay his.
  backToDoor() {
    const pl = this.player, cp = this.checkpoint, door = cp ? cp.door : null, cause = pl.deathCause;
    this.topY = Math.max(this.topY, pl.maxY);
    this.clearTop();
    this.platforms = this.platforms.filter((p) => p.kind === 'ground');
    this.enemies.length = 0; this.fields.length = 0; this.pickups.length = 0;
    this.particles.clear();
    this.cam.cap = null;
    this.cam.jumpTo(cp ? cp.camY : CAMERA_START_Y);
    if (door) { if (door.layer < 1) door.y = Platform.layerToWorld(door.ly, door.layer, this.cam.y); this.platforms.push(door); }      // where the door is on the wall with the camera there
    const y = door ? door.y : 0;
    pl.reset(door ? door.x : 0, y);
    pl.maxY = y;
    pl.landedOn = door || this.platforms[0];
    pl.frozen = true;
    this.over = false; this.overT = 0;
    this.level.retryStage(y, door ? BEAT * 0.9 : 300);
    this.level.generateUpTo(this.cam.top + 900);
    this.bg.weather.want(this.weatherKind(), true);      // at the door again: the weather the stage begins with
    this.nextWitchY = Math.max(this.nextWitchY, y + 3000);
    this.toast(this.lives === 1 ? 'Last life!' : `${this.lives} lives left`, this.lives === 1 ? '#ff9ab0' : '#fff2a8', 2.2);
    if (this.lives === 1) this.audio.lastLife();
    this.onRetry(pl, this.level.stage, cause);
  }
  onDark(pl, d) {}                          // and here

  // --- The first tower's lessons (lessons.js) ---------------------------------
  // Its lower part is laid by hand in sections, each a screen high over a
  // floor. While he is in one the camera stays with its floor in the picture
  // (update: `cap`) and a fall out of the picture is a ride back up (rescue):
  // the game waits until he has done what leads on. A landing says how far
  // he is; the section is left by its exit (the floor above, or the bow that
  // throws him there), the last one into the tower as it is everywhere.
  // Whoever is carried up over a section's exit (a boost through a floor, the
  // rocket held) has the picture go with him as far as the next section
  // allows: nobody flies out of its top. The picture never comes back down:
  // what it has left is gone (level.js), and a fall from up there is a ride
  // back to the lowest floor it shows.
  get lessons() { const st = this.route && this.level.stage; return (st && st.lessons) || null; }
  get inLessons() { const L = this.lessons; return !!L && !L.done; }
  lessonLanding(p) {
    const L = this.lessons;
    if (!L || L.done || !this.started) return;
    L.last = p.kind === 'ground' ? 0 : p.y;
    if (p.kind === 'ground') return;
    L.high = Math.max(L.high, p.y);
    while (L.i < L.sections.length && (p === L.sections[L.i].on || L.high >= L.sections[L.i].y - LESSONS.slack)) L.i++;
    if (L.i < L.sections.length) return;
    L.done = true;
    this.cam.cap = null;
    this.onLessons(this.player);
  }
  onLessons(pl) {}                          // the lessons are passed (the game keeps it: main.js `learned`)
  lessonCap() {
    const L = this.lessons, S = L.sections, y = this.player.y;
    if (L.seen < L.i) L.seen = L.i;
    while (L.seen < S.length && y >= S[L.seen].y) L.seen++;
    return L.seen < S.length ? S[L.seen].cap : null;
  }
  // What he is to do now, for the picture that says so (hud.js drawHint), or null: 'right' on the lawn, 'left' on
  // the branch at the right, nothing on the one at the left (by what he last bounced on: back on the lawn it is
  // 'right' again), 'boost' on the floor a bounce does not lead on from, and 'punch' on the one after it while the
  // crow is over him (the boost again, through it). Only where somebody is taught (`teach`).
  get hint() {
    const L = this.lessons, pl = this.player;
    if (this.held && !this.tips.holding) return pl.carried && pl.carried.there ? 'go' : null;      // (the good fairy waits for his boost: said to everybody)
    const tip = this.tip;
    if (tip && (tip.kind === 'rocket' || tip.kind === 'tongue')) return tip.state === 'show' ? 'boost' : null;
    if (tip && (tip.kind === 'catch' || tip.kind === 'leap')) return null;      // (the good fairy's game: its card says it all)      // (the witch's spell: what the rocket is for, or the tongue, spells.js)
    if (this.hinting) return tip ? this.tips.hint : null;      // (a first climb's hints, tips.js: the same pictures, and 'stomp')
    if (!this.teach || !L || L.done || !this.started || this.over || !pl.alive || pl.carried) return null;
    const under = (y, mark) => y < L.marks[mark] - LESSONS.slack;
    if (L.i === 0) return under(L.last, 'right') ? 'right' : under(L.last, 'left') ? 'left' : null;
    if (L.i === 2 && !under(L.high, 'boost')) return 'boost';
    if (L.i === 3) return L.crow.alive && !L.crow.dead ? 'punch' : 'boost';
    return null;
  }
  // A first climb's hints are given in this round (tips.js): somebody is taught, and it is not the first
  // tower's stage, which has its lessons.
  get hinting() { return this.tips.on && !this.lessons; }
  // Whom the picture's rings are about: the lesson's crow, or the creature a hint is about.
  get hintAt() { const L = this.lessons; return L ? L.crow : this.tips.target; }
  // The hint that is up, for its card (hud.js drawTip), or null: { kind, state, t }. None while the round is not
  // his (before GO, after its end, in a bubble).
  // (And the card of the witch's spell, spells.js: what the rocket is for, or the frog's tongue, each time its sub-stage begins.)
  get tip() {
    const pl = this.player, n = this.hinting ? this.tips.now : null, ok = this.started && !this.over && pl.alive && !pl.carried;
    if (n) return ok ? n : null;
    const c = this.spell && !this.topReached ? this.spell.card : null;
    return c && (c.state === 'show' || c.state === 'cheer') && ok ? { kind: c.kind, state: c.state, t: c.t } : null;
  }
  // Whoever runs the round says whether its hints are given, for a world that is not set up anew (reset does it too).
  hints(taught) { this.taught = taught; this.tips.reset(taught); }
  onTip(kind, left) {}                      // a hint has been passed, `left` are still to come (the game keeps it: main.js `taught`)
  // The journey's dark wood (journey.js): the climb of the stretch that is it, and only as dark as it says. (In legs,
  // flow.js, a wood is a stretch of the climb outside, and the height it lies at is known once he is out of whatever
  // lies below it: asked again whenever he comes out; and a wood that is left out is no wood of this climb.)
  journeyWood() {
    if (!this.journey) return;
    const w = JOURNEY.woods.find((q) => q.dark);
    if (!w) return;
    const o = woodFrom(w.key);
    this.woodSpan = o < 0 ? null : { from: heightAt(o + WOOD.span[0]), to: heightAt(o + JOURNEY.stretch - JOURNEY.rest - WOOD.span[1]) };
    this.woodDepth = w.dark;
  }
  // (he is out of a room or a game of the witch's, in legs: where the dark wood lies is asked again)
  woodAgain() { if (!this.level.legs || !this.journey) return; this.journeyWood(); this.setWood(); if (this.bg.wood) this.bg.wood.said = true; }
  // Where the dark wood is now: in stages the middle of a stage whose theme says so, else this round's own stretch.
  setWood(st = this.route && this.level.stage) {
    this.bg.setWood(st ? (st.gloom && st.place === 'outside' ? { from: st.from + WOOD.stage[0], to: st.to - this.route.calmBefore - WOOD.stage[1] } : null) : this.woodSpan);
  }

  // --- The treasury (vault.js) --------------------------------------------------
  // Through a golden door: the tower is gone and he stands on the floor of
  // the witch's treasury, at the height he was at. Nothing of the tower
  // comes along. The room is furnished at once, the camera starts at its
  // floor as at a round's lawn (camera.js), and the power-up he brought
  // waits (player.js).
  enterVault(gate) {
    const pl = this.player, from = this.placeName, chimney = !!gate.chimney;      // (a fireplace: the room behind it is the chimney, and the lord is played in it)
    if (this.route) { this.level.stage.vaulted = true; this.level.clearStageEnd(); this.cam.cap = null; this.clearTop(); }      // one treasury to a stage; what stood of the stage above goes with the tower
    else if (this.level.visit) { this.level.clearVisitEnd(); this.cam.cap = null; }      // (and of a room behind a door of the endless tower)
    this.setPlace(chimney ? CHIMNEY.name : TREASURY.name);
    this.platforms = this.platforms.filter((p) => p.kind === 'ground');
    this.enemies.length = 0; this.fields.length = 0; this.pickups.length = 0;
    this.particles.clear();
    const room = chimney ? furnishChimney(this, pl.y, new RNG(hash(Math.round(pl.y) + 77))) : furnishVault(this, pl.y, gate.side, this.level.child(this.level.rngVault), this.level.forcePlan);
    if (chimney) pl.be('kid');
    this.vault = { ...room, from, entryY: pl.y, suns0: this.suns, hearts0: pl.hearts, t0: this.time };
    pl.landedOn = this.platforms.find((p) => p.kind === 'vaultFloor');
    this.cam.setRoom({ lo: room.camLo, hi: room.camHi });
    this.toast(this.place.arrive, chimney ? CHIMNEY_LOOK.emberLight : VAULT_LOOK.doorLight, 2.2);
    this.onVaultEnter(pl, this.vault);
  }
  // Out by the door at the top: the tower again, from this height on, and
  // the door he came out of shut behind him.
  leaveVault(gate) {
    const pl = this.player, v = this.vault;
    pl.be(this.climber);      // out of the chimney it is the one who climbs the tower again
    this.setPlace(v.from);
    this.platforms = this.platforms.filter((p) => p === gate || p.kind === 'ground');
    this.enemies.length = 0; this.fields.length = 0; this.pickups.length = 0;
    this.particles.clear();
    this.cam.setRoom(null);
    this.level.leaveVault(gate.y, BEAT * 0.9, v.entryY);
    if (this.route) { this.level.planStage(); this.checkpoint = { door: gate, camY: this.cam.y }; }      // the stage goes on, and this door is the one he goes on from now
    this.level.generateUpTo(this.cam.top + 900);
    this.nextWitchY = Math.max(this.nextWitchY, pl.maxY + 3000);
    const got = this.suns - v.suns0;
    if (v.chimney) this.toast(got ? `${got} suns from the chimney!` : 'Out of the chimney!', CHIMNEY_LOOK.emberLight, 2.4);
    else this.toast(got ? `${got} suns from the hoard!` : 'Back into the tower!', VAULT_LOOK.doorLight, 2.4);
    this.vault = null;
    this.onVaultLeave(pl, { suns: got, of: v.suns, hearts: pl.hearts - v.hearts0, time: this.time - v.t0 });
  }
  // Nobody falls in the treasury. He dropped out of the bottom of the
  // picture: in the tower that is the end of the round; in here a golden
  // bubble takes him, carries him back up to the lowest thing in the
  // picture he can stand on (in a row of two, the nearer) and lets him down
  // on it. The camera stays where it is: it is the tower's, it only climbs.
  rescue() {
    const pl = this.player, floor = this.cam.y + RESCUE_MIN;
    let to = null;
    for (const p of this.platforms) {
      if (!p.landable || p.kind === 'chest' || p.y < floor) continue;
      if (!to || p.y < to.y - 40 || (Math.abs(p.y - to.y) <= 40 && Math.abs(p.x - pl.x) < Math.abs(to.x - pl.x))) to = p;
    }
    if (!to) return;                        // (the door out is always there)
    pl.carry(to);
    this.audio.bubble();
    this.onRescue(pl, to);
  }
  // The bubble has let him go (the treasury's by itself, over what he lands on; the fairy's at his boost: nothing
  // can touch him for a moment more, and she looks after him).
  onCarryEnd(pl) {
    this.audio.bubblePop(); this.particles.sparkles(pl.x, pl.y + PLAYER_H * 0.5, 12, VAULT_LOOK.goldLight);
    if (!this.fairy.busy) return;
    pl.invuln = FAIRY.grace;
    this.fairy.letGo();
  }
  onVaultEnter(pl, room) {}                 // the simulator counts here
  onVaultLeave(pl, got) {}
  onChest(pl, chest) {}
  onRescue(pl, platform) {}

  // The spider's web holds whoever flies into it (enemies.js Web says how
  // he gets out); the boost shield or the star tear through it and knock
  // the spider out, for the usual three suns.
  meetWeb(e) {
    const pl = this.player;
    if (e.torn || pl.heldBy || pl.carried || !pl.alive) return;      // (nor whoever a bubble carries, nor him knocked out: thrown into a web with his last heart gone, he hung in it when the good fairy took him, and neither let go)
    if (pl.shielded && !(e.great && pl.power !== 'star')) {      // (a great web between the trees holds a burning rocket too: only the star goes through)
      e.tear(this, true);
      this.suns += PUNCH_SUNS;
      this.onBoostPunch(pl, e);
      return;
    }
    pl.catchIn(e);
    e.caught(this);
  }
  onWebCatch(pl, e) {
    this.audio.webCatch();
    this.particles.silk(pl.x, pl.y + 170, 5);
    if (this.webHints < 2) { this.webHints++; this.toast('Tap to tear free!', '#f6f3ff', 1.8); }
  }
  onWebTug(pl, e) { this.audio.webTug(e.tugs); this.particles.silk(pl.x, pl.y + 170, 6); this.cam.shake(2, 0.1); }
  onWebTear(pl, e, punched) { this.audio.webTear(); this.particles.silk(e.x, e.y, 14); }
  onWebBite(pl, e) {}

  // The magpie (enemies.js Magpie): she calls, takes a sun, is caught, flees, builds her hoard, is gone with it.
  // What she took comes back doubled when she is caught: the suns burst out of her and fly to him as under the
  // magnet. On her nest lies what she took, and a stone of her own.
  onMagpieCall(e) { this.audio.magpie(); if (!this.magpieSaid) { this.magpieSaid = true; this.toast('A magpie! She steals suns!', '#ffe9a0', 2.2); } }
  onMagpieSteal(e, sun) { this.audio.steal(); this.particles.sparkles(sun.x, sun.y, 5); }
  onMagpieCaught(e, loot) {
    this.audio.magpieOut();
    if (!loot) return;
    for (let i = 0; i < 2 * loot; i++) {
      const a = (i / (2 * loot)) * TAU + 0.4, r = 46 + (i % 3) * 34;
      const s = new Sun(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.8, e.rng);
      s.pulled = true; s.pullV = 60 + (i % 4) * 50;      // one after the other, as under the magnet (magnet())
      this.pickups.push(s);
    }
    this.particles.sparkles(e.x, e.y, 16, C.sun1);
    this.toast('Double suns!', '#ffe9a0', 1.4);
  }
  onMagpieFlee(e) { this.audio.magpie(); }
  onMagpieNest(e, b, loot) {
    // a small heap over the nest: three at the most side by side, the rest on them, her stone on top
    const x = b.nest, y = b.y + NEST_OVER, low = Math.min(3, loot), high = Math.min(2, loot - low);
    for (const dx of HEAP[low - 1] || []) this.pickups.push(new Sun(x + dx, y, e.rng));
    for (const dx of HEAP[high - 1] || []) this.pickups.push(new Sun(x + dx, y + 30, e.rng));
    this.pickups.push(new Treasure('gem', x, y + (high ? 64 : 36), e.rng));
  }
  onMagpieGone(e, loot) {}
  onMagpieOff(e) { this.audio.magpie(); this.particles.feathers(e.x, e.y, true, 3); }

  // The hedgehog (enemies.js Hedgehog): no pogo. On his back his belly is a trampoline for one who comes down on
  // it and nothing to one who touches him otherwise; on his feet the boost throws him over (a punch like any
  // other) and everything else is a prick, from above too. Under the cloak he passes through.
  meetHedgehog(e) {
    const pl = this.player;
    if (e.state === 'falling') return;      // (his branch went: he is nothing to anybody any more)
    if (e.over) {
      if (pl.vy < 0 && pl.y > e.y - 10) { e.bounced(this); pl.spring(e.top, HOG.spring); this.onHedgehogSpring(pl, e); }
      return;
    }
    if (pl.shielded) { this.boostPunch(e); return; }
    if (!pl.hidden) pl.hit(e);
  }
  onHedgehogBristle(e) { this.audio.bristle(); if (!this.hogSaid) { this.hogSaid = 1; this.toast('A hedgehog! Not to be landed on!', '#ffd98a', 2.4); } }
  onHedgehogFlip(e) { this.audio.hogFlip(); if (this.hogSaid < 2) { this.hogSaid = 2; this.toast('His belly is bouncy!', '#ffe9a0', 2); } }
  onHedgehogSpring(pl, e) { this.audio.spring(); this.particles.landingDust(e.x, e.top, 0.7); this.cam.shake(2, 0.1); }
  onHedgehogUp(e) { if (this.inView(e)) this.audio.hogUp(); }

  // The gargoyle (enemies.js Gargoyle): he wakes on the wall (stone grinds, crumbs fall), leaps, lands on the other
  // edge, and a pogo or the boost breaks him.
  onGargoyleWake(e) {
    this.audio.grind();
    this.particles.crumble(e.x, e.y - 20, 60, true, GARG_RUBBLE);
    if (!this.gargSaid) { this.gargSaid = true; this.toast('A gargoyle wakes!', '#ffd98a', 2); }
  }
  onGargoyleLeap(e) { this.audio.whoosh(); }
  onGargoyleLand(e) { this.audio.stoneLand(); this.particles.crumble(e.x, e.y - 20, 50, true, GARG_RUBBLE); }
  onGargoyleBreak(e) { this.audio.stoneBreak(); this.particles.crumble(e.x, e.y, 80, true, GARG_RUBBLE); this.cam.shake(5, 0.2); }

  // The witch's apprentice (enemies.js Apprentice): she peeks in and giggles, flies into a trunk, is sent tumbling.
  onApprenticeCome(e) { this.audio.giggle(); if (!this.apprenticeSaid) { this.apprenticeSaid = true; this.toast("The witch's apprentice!", '#d9b8ff', 2); } }
  onApprenticeBonk(e) { this.audio.thunk(); this.particles.stars(e.x - e.dir * 10, e.y + 50); this.particles.leaves(e.x + e.dir * 30, e.y + 20, 5); this.cam.shake(3, 0.15); }
  onApprenticeDown(e) { this.audio.whee(); }

  // The will-o'-the-wisp (enemies.js Wisp): it wakes and is after him, it has burnt him, it is put out.
  onWispWake(e) { this.audio.wisp(); if (!this.wispSaid) { this.wispSaid = true; this.toast('A wisp! It follows you!', '#bff3e2', 2.2); } }
  onWispBurn(e) { this.audio.wispLaugh(); }
  onWispOut(e) { this.audio.wispOut(); this.particles.cloudPuff(e.x, e.y, 40, 6); }

  // The imp (enemies.js Imp) and his flasks. A flask that meets the prince bursts on him and costs a heart; the
  // boost's shield bursts it for nothing (no suns: an imp has as many as he likes); under the cloak it goes through.
  meetFlask(e) {
    const pl = this.player;
    if (pl.hidden) return;
    if (pl.shielded) { e.burst(this); return; }
    if (this.pogo && pl.vy < 0 && pl.prevY > e.y - 10) { e.burst(this); pl.stomp(e); return; }      // come down on: it bursts under the pogo
    if (pl.hit(e)) e.burst(this);
  }
  onImpWind(e) { this.audio.fizz(); if (!this.impSaid) { this.impSaid = true; this.toast('An imp! Mind his flasks!', '#c9f0b0', 2.2); } }
  onImpThrow(e) { this.audio.toss(); }
  onImpDown(e) { this.audio.impDown(); }
  onFlaskBurst(e) { this.audio.flaskBurst(); this.particles.powerBurst(e.x, e.y, '#7fe08a', 9); this.particles.shards(e.x, e.y); }

  // The gingerbread man (enemies.js Gingerbread): he takes fright, he is away, or he is caught, and then he is
  // crumbs and suns that fly to the prince as under the magnet.
  onGingerFright(e) { this.audio.eek(); if (!this.gingerSaid) { this.gingerSaid = true; this.toast('A gingerbread man! Catch him!', '#ffd9a0', 2.2); } }
  onGingerAway(e) { this.audio.teehee(); }
  onGingerCaught(e) {
    this.audio.crunch();
    this.particles.crumble(e.x, e.y, 50, true, GINGER_CRUMBS);
    for (let i = 0; i < GINGER.suns; i++) {
      const a = (i / GINGER.suns) * TAU + 0.5, s = new Sun(e.x + Math.cos(a) * 60, e.y + 30 + Math.sin(a) * 44, e.rng);
      s.pulled = true; s.pullV = 60 + i * 45;      // one after the other (magnet())
      this.pickups.push(s);
    }
  }

  // The snapping plant (enemies.js Snapper): open, it bites whoever touches it, from above too, and the boost knocks
  // it silly (a punch like any other); shut, stirring or silly it is a spring for one who comes down on it and
  // nothing otherwise, and the first one to bounce on it is burped a sun. Under the cloak he passes through.
  meetSnapper(e) {
    const pl = this.player;
    if (e.state === 'falling') return;
    if (e.open) { if (pl.shielded) this.boostPunch(e); else if (!pl.hidden) pl.hit(e); return; }
    if (pl.vy < 0 && pl.y > e.y - 10) {
      e.bounced(this); pl.spring(e.top, SNAP.spring);
      this.audio.spring(); this.cam.shake(2, 0.1);
      if (!e.fed) { e.fed = true; this.suns++; this.audio.burp(); this.particles.sparkles(e.x, e.top + 20, 8); this.toast('+1', '#ffe9a0', 0.9); }
      this.onSnapperSpring(pl, e);
    }
  }
  onSnapperOpen(e) { if (this.inView(e)) { this.audio.snapOpen(); if (!this.snapSaid) { this.snapSaid = true; this.toast('It snaps! Bounce on it when it is shut', '#d9a0e0', 2.6); } } }
  onSnapperShut(e) { if (this.inView(e)) this.audio.snap(); }
  onSnapperDazed(e) { this.audio.daze(); this.particles.stars(e.x, e.top + 10); }
  onSnapperSpring(pl, e) {}
  inView(e) { return e.y > this.cam.y - 40 && e.y < this.cam.top + 40; }

  // The parlour's cuckoo (enemies.js Cuckoo), out on its tongs: who comes down on it is thrown up as off a spring
  // and it is back in its clock at once; who comes up through it or runs into it is pecked. The boost knocks it
  // silly for good (a punch like any other). Under the cloak he passes through. In its clock it is nothing.
  meetCuckoo(e) {
    const pl = this.player;
    if (!e.out) return;
    if (pl.shielded) { this.boostPunch(e); return; }
    if (pl.vy < 0 && pl.y > e.y - 10) {
      e.bounced(this); pl.spring(e.top, CUCKOO.spring);
      this.audio.spring(); this.audio.cuckooSquawk(); this.cam.shake(2, 0.1);
      this.particles.sparkles(e.x, e.top, 6);
      this.onCuckooSpring(pl, e);
    } else if (!pl.hidden) pl.hit(e);
  }
  onCuckooTick(e) { if (this.seesCuckoo(e)) this.audio.cuckooTick(); }
  onCuckooOut(e) { if (this.seesCuckoo(e)) { this.audio.cuckoo(); if (!this.cuckooSaid) { this.cuckooSaid = true; this.toast('Cuckoo! Come down on it and it throws you up', '#bfe6ff', 2.6); } } }
  onCuckooBroken(e) { this.audio.cuckooBroken(); this.particles.stars(e.root + e.dir * 40, e.y); }
  onCuckooSpring(pl, e) {}
  seesCuckoo(e) { return e.y > this.cam.y - 40 && e.y < this.cam.top + 40; }

  // The potion room's broom (enemies.js Broom): it takes no heart, it sweeps him aside, away from itself (a shove
  // he cannot steer against for a moment, with a hop to recover from). A pogo on its head knocks it over, and so
  // does the boost (a punch like any other); it gets up again. Knocked over it is nothing, and under the cloak
  // he passes through it.
  meetBroom(e) {
    const pl = this.player;
    if (!e.up) return;
    if (pl.shielded) { this.boostPunch(e); return; }
    if (pl.vy < 0 && pl.y > e.y - 10) { e.stomped(this); pl.stomp(e); return; }
    if (pl.hidden || e.cool > 0) return;
    pl.shove(pl.x === e.x ? e.dir : pl.x > e.x ? 1 : -1, BROOM.shove, BROOM.hop, BROOM.hold);
    e.swept();
    this.audio.broomShove(); this.cam.shake(3, 0.12);
    this.particles.landingDust(pl.x, pl.y, 1.4);
    if (!this.broomSaid) { this.broomSaid = true; this.toast('Swept aside! Come down on the broom', '#f6dc8a', 2.6); }
    this.onBroomShove(pl, e);
  }
  onBroomWind(e) { if (this.seesBroom(e)) this.audio.broomWind(); }
  onBroomSweep(e) { if (this.seesBroom(e)) this.audio.broomSweep(); }
  onBroomDown(e) { this.audio.broomDown(); this.particles.fountain(e.x, e.y - 20, BROOM_LOOK.water, 12); }
  onBroomUp(e) { if (this.seesBroom(e)) this.audio.broomUp(); }
  onBroomShove(pl, e) {}
  seesBroom(e) { return e.y > this.cam.y - 40 && e.y < this.cam.top + 40; }

  // The observatory's star sprite (enemies.js StarSprite) is burst, by a pogo or by the boost: stardust, and its
  // suns fly to him.
  onStarDust(e) {
    const pl = this.player;
    this.audio.starDust();
    this.particles.fountain(e.x, e.y, STARSPRITE_LOOK.dust, 14);
    for (let i = 0; i < STARSPRITE.dust; i++) { const s = new Sun(e.x + (i - 1) * 34, e.y + 30 + (i % 2) * 24, e.rng); s.pulled = true; s.pullV = 60 + i * 45; this.pickups.push(s); }      // one after the other (magnet())
    if (!this.starSaid) { this.starSaid = true; this.toast('Stardust!', '#ffe9a0', 1.6); }
  }

  // Boosting through an enemy knocks it away instead of hurting the prince.
  boostPunch(e) {
    if (e.kind === 'witch' || e.kind === 'scissors') { if (e.phase === 'warn' || e.deflected) return; e.deflect(this); }
    else e.stomped(this);
    this.chained(this.player, e, true);
    this.suns += PUNCH_SUNS;
    if (this.teach && this.lessons && e === this.lessons.crow) this.toast('Boost through enemies!', '#fff2a8', 2.4);      // (the lesson's crow: what he has just done, in words)
    this.onBoostPunch(this.player, e);
  }

  // A chain, in the endless tower (flow.js `chain`): whoever is come down on (player.js stomp) or boosted through
  // (boostPunch), one after another with no landing in between (player.js land ends it, and a hit). Coming down on
  // a creature gives boost back as a landing does; from the second link on there is more of it, a sun or two, a
  // rising note and the chain's count, and the pogo throws him higher (stomp asks which link it is: returned).
  // A creature is a link once: what can be come down on again and again (a flock's backs, a broom that gets up, a
  // guard's halberd and then his helmet) is a pogo as it was every time after the first, 0 returned.
  chained(pl, e, punched) {
    if (this.hinting) this.tips.did(punched ? 'punch' : 'pogo', this);      // (what a first climb's hints ask for: done)
    const c = this.flow ? FLOW.chain : null;
    if (!c || e.linked) return 0;
    e.linked = true;
    const n = ++pl.chain, was = pl.boost;
    // (a head pays: `boost`, and from the second link `more`, and the link `fill` fills it; a boost through pays nothing
    // back: with `heads` false a boost through pays `more` too from the second link, as it was)
    const pays = !punched || !c.heads;
    pl.boost = clamp(pl.boost + (punched ? 0 : c.boost) + (n > 1 && pays ? c.more : 0), 0, BOOST_CHARGES);
    if (c.fill && n >= c.fill && !punched) pl.boost = BOOST_CHARGES;
    if (n > 1) {
      const suns = Math.min(n - 1, c.suns);
      this.suns += suns;
      this.audio.chain(n);
      this.particles.sparkles(pl.x, pl.y + 60, 6 + 2 * suns, '#ffe9a0');
      this.toast(pl.boost >= BOOST_CHARGES && was < BOOST_CHARGES && c.fill ? `Chain x${n}  Boost full!` : `Chain x${n}  +${suns}`, '#ffe9a0', 1.1);
    }
    this.onChain(pl, n);
    return n;
  }
  onChain(pl, n) {}
  // A landing higher than the last one, by flow.js `momentum` (player.js swing): in the middle of `p` or not, and how
  // many steps he had before.
  onMomentum(pl, p, mid, was) {
    if (!mid) return;
    const n = pl.momentum, full = pl.fullSwing;
    if (n === was) { this.particles.sparkles(pl.x, pl.y + 6, 4, SWING_FX.line); return; }      // (he had all of it)
    this.audio.swing(n, full);
    this.particles.sparkles(pl.x, pl.y + 6, 4 + 2 * n, SWING_FX.line);
    if (full) this.particles.powerBurst(pl.x, pl.y + 20, SWING_FX.ghost, 14);
    if (p.kind === 'gate') return;      // (a door says where it leads; and on a willow rod the good place is not the middle: said on the next branch)
    if (n === 1 && this.swingSaid < 1 && !p.def.willow) { this.swingSaid = 1; this.toast('Right in the middle! Higher!', '#ffe9a0', 1.8); }
    else if (full && this.swingSaid < 2) { this.swingSaid = 2; this.toast('Full swing!', '#cfe6ff', 1.6); }
  }
  onEdge(pl, p, gap) {}      // (an edge has forgiven: collide)
  // A passage laid by hand (figures.js): he has touched something of it, the thing he landed on, the crow he came down
  // on, the whirl he got into. Whoever takes the whole of its way in one go, off nothing of its net and with no hit,
  // has it when he comes down at its end: its name and some suns.
  figureTouch(o) {
    const f = o.fig;
    if (f.over) return;
    if (o.figNet && f.done.size) f.broken = true;      // (before he is on its way he may have come down anywhere)
    if (o.figWay != null) f.done.add(o.figWay);
  }
  // (its end is its last floor, or what he comes down on over it: a bow or a whirl can throw him past it)
  figureLanding(p) {
    if (p.fig) this.figureTouch(p);
    for (const f of this.level.figs) {
      if (f.over || p.y < f.to - 40) continue;
      f.over = true;
      f.clean = !f.broken && f.done.size >= f.ways - f.skip;
      if (f.clean) {
        const pl = this.player, n = FLOW.figures ? FLOW.figures.prize : 0;
        this.suns += n;
        this.audio.figure();
        this.particles.fountain(pl.x, pl.y + 10, VAULT_LOOK.chestSuns, 16);
        this.toast(`${f.name}!  +${n}`, '#ffe9a0', 1.8);
      }
      this.onFigure(f);
    }
  }
  onFigureLaid(f) {}      // (a figure stands, and one is behind him: for the simulator and the checks)
  onFigure(f) {}
  // What is out of the picture does not hold him (config.js FALL_LINE): a height more than the lip under the picture's
  // bottom edge, where he no longer lands, comes down on nobody and no updraft lifts him. The camera never comes down,
  // so what he falls to there is gone for good: the fall out of the picture (update) follows.
  unseen(y) { return FALL_LINE.on && y < this.cam.y - FALL_LINE.lip; }
  onUnseen(pl, p, held) {}      // (a landing out of sight: held, with the rule off; or passed through, with it on; for the simulator)

  // A stretch's rest or its quiet beginning at this height (the endless tower's wave: the witch keeps out of both).
  quietAt(y) { const P = this.level.pacingAt(y); return !!(P.breather || P.intro); }
  // Whether the witch may set out for a prince at this height: not into a rest, and in the endless tower's wave
  // neither into a stretch's beginning nor past its peak (her dive would come down in the rest).
  witchMay(y) { const P = this.level.pacingAt(y); return !P.breather && !P.intro && !P.late && !this.level.figureAt(y + 300) && !this.level.figureAt(y); }
  // The rest's floor (the endless tower's wave, flow.js `wave`; level.js makeRow): what lies on it is said when it
  // comes into the picture, so that it is what he needs then: a heart if he is missing one, else a lantern that
  // stays where it is.
  giveRest() {
    const G = this.level.gifts;
    while (G.length && G[0].y + 96 < this.cam.top) {
      const g = G.shift(), r = this.level.rngHearts;
      // (before the boost is his nothing is given but a missing heart: no lantern, journey.js)
      const missing = this.player.hearts < MAX_HEARTS, boost = !this.journey || since('lantern', g.y);
      // (the endless tower's lanterns, flow.js `lantern`: the section's one stands here whatever his hearts, the
      // heart on the floor's other side; not on a room's floor half way)
      const both = this.level.flow && FLOW.lantern && FLOW.lantern.rest;
      const lay = (k) => { if (k.kind === 'lantern') k.vy = 0; else this.level.rowsSinceHeart = 0; k.rest = true; this.pickups.push(k); this.onRest(k, g); };
      if (missing) lay(new Heart(g.x, g.y + 96, r));
      if (boost && (both ? !g.mid : !missing)) lay(new Lantern(both && missing ? -g.x : g.x, g.y + 100, r));
    }
  }
  onRest(k, g) {}      // (a rest's floor has its gift)

  collect(k) {
    const pl = this.player;
    if (k.kind === 'sun') {
      this.suns++;
      this.audio.sun();
      this.particles.sparkles(k.x, k.y, 8);
    } else if (k.kind === 'lantern') {
      pl.boost = 3;
      this.audio.lantern();
      this.particles.sparkles(k.x, k.y, 16, '#ffb347');
      this.toast('Boost refilled!', '#ffd98a', 1.2);
    } else if (k.kind === 'heart') {
      pl.heal();
      this.audio.heart();
      this.particles.hearts(k.x, k.y);
    } else if (k.kind === 'power') {
      this.givePower(k.power, k.x, k.y);
    } else if (k.kind === 'treasure') {
      // a piece of the hoard: its worth in suns
      this.suns += k.value;
      this.audio.treasure(k.value);
      this.particles.sparkles(k.x, k.y, 8 + k.value, VAULT_LOOK.goldLight);
      this.toast(`+${k.value}`, '#ffe9a0', 0.9);
    }
  }

  // A power-up starts (a pickup, or the dev helper). One at a time: the one
  // that ran is over without a word.
  givePower(kind, x = this.player.x, y = this.player.y + PLAYER_H * 0.5) {
    const P = POWERS[kind];
    this.player.givePower(kind);
    this.audio.power(kind);
    this.particles.powerBurst(x, y, P.color);
    if (kind === 'star') for (let i = 0; i < 12; i++) this.particles.rainbowSpark(x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 80, RAINBOW[i * 2]);
    this.toast(P.toast, P.color, 1.6);
    this.onPowerStart(this.player, kind);
  }
  onPowerStart(pl, kind) {}                 // the simulator counts here
  onPowerWarn(pl, kind) { this.audio.powerWarn(); }
  onPowerEnd(pl, kind) { this.audio.powerEnd(); this.particles.powerBurst(pl.x, pl.y + PLAYER_H * 0.5, POWERS[kind].color, 10); }

  // The sun magnet: suns, lanterns and hearts within its reach fly to the
  // prince's middle and are collected there. Never another power-up (it
  // would end the magnet). What is on its way keeps coming when the magnet
  // runs out, so nothing stops in mid-air.
  // The frog's tongue (player.js updateTongue) takes the suns it touches: they fly to him as under the magnet.
  lick() {
    const pl = this.player, tg = pl.tongue;
    if (!tg || tg.state === 'miss' || !pl.alive) return;
    const [mx, my] = pl.mouth, [tx, ty] = pl.tongueTip, vx = tx - mx, vy = ty - my, len2 = vx * vx + vy * vy || 1;
    for (const k of this.pickups) {
      if (!k.alive || k.pulled || k.kind !== 'sun') continue;
      const u = clamp(((k.x - mx) * vx + (k.y - my) * vy) / len2, 0, 1);
      if (Math.hypot(k.x - mx - vx * u, k.y - my - vy * u) > TONGUE.lick) continue;
      k.pulled = true; k.pullV = MAGNET_SPEED[0] * 2;
    }
  }
  // What his tongue would stick to just now: the nearest thing above him that will hold him, within reach of his
  // mouth and not too far to his side (he is steered under it): { on, x: where on it, d }, or null.
  tongueTarget(pl) {
    const T = pl.fig.tongue;
    if (!T || !pl.alive || pl.carried) return null;
    const [mx, my] = pl.mouth;
    let best = null;
    for (const p of this.platforms) {
      if (!p.landable || p.y < pl.y + T.min || p.y - my > T.reach) continue;
      const end = Math.min(T.end, (p.right - p.left) / 2 - 4), x = clamp(pl.x, p.left + end, p.right - end), d = Math.hypot(x - mx, p.y - my);
      if (Math.abs(x - pl.x) <= T.side && d <= T.reach && (!best || d < best.d)) best = { on: p, x, d };
    }
    return best;
  }
  onTongue(pl, on) { this.audio.tongue(on ? 1 : 0); }                          // it flicks out: at something, or at the air
  onTongueStuck(pl, on) { this.audio.plop(4); this.particles.sparkles(on.x + pl.tongue.dx, on.y, 5, '#ffc6d2'); }      // it sticks, and pulls

  magnet(dt) {
    const pl = this.player;
    if (!pl.alive || !this.started) return;
    const on = pl.power === 'magnet';
    const tx = pl.x, ty = pl.y + PLAYER_H * 0.5;
    for (const k of this.pickups) {
      if (!k.alive || k.kind === 'power') continue;
      const dx = tx - k.x, dy = ty - k.y, d = Math.hypot(dx, dy);
      if (!k.pulled) {
        if (!on || d > MAGNET_RADIUS) continue;
        k.pulled = true; k.pullV = MAGNET_SPEED[0];
      }
      k.pullV = Math.min(MAGNET_SPEED[1], k.pullV + MAGNET_ACCEL * dt);
      const step = Math.min(d, k.pullV * dt);
      if (d > 0.01) k.shift((dx / d) * step, (dy / d) * step);
      if (Math.random() < dt * 40) this.particles.pullSpark(k.x, k.y, k.kind === 'heart' ? C.heartHi : C.sun1);
    }
  }

  cull() {
    const floor = this.cam.y - 320;
    this.platforms = this.platforms.filter((p) => p.alive && (p.y > floor || p.kind === 'ground'));
    this.enemies = this.enemies.filter((e) => e.alive && (e.kind === 'witch' || e.y > floor - 200));
    const far = this.vault ? Infinity : this.cam.top + 2500;       // (a treasury is furnished to its ceiling at once)
    this.pickups = this.pickups.filter((k) => k.alive && k.y > floor && k.y < far);
    this.fields = this.fields.filter((f) => f.alive);
  }

  // What is heard where nothing happens: inside the tower, under the belfry's rooms, water drips somewhere.
  // (For the ear only; Math.random, so no stream of the round's is touched.)
  ambience(dt) {
    if (!this.place.inside || this.vault || this.over) return;
    this.dripIn -= dt;
    if (this.dripIn > 0) return;
    this.dripIn = DRIPS[0] + Math.random() * (DRIPS[1] - DRIPS[0]);
    if (!this.roomOf(this.player)) this.audio.drip();
  }

  // Height milestones
  milestones() {
    if (this.heightM < this.nextMilestone) return;
    this.toast(`${this.nextMilestone} m`, '#fff2a8', 1.4);
    if (this.nextMilestone % 500 === 0) this.audio.milestone(); else this.audio.mark();
    this.nextMilestone += 100;
  }

  events() {
    const pl = this.player;
    if (!pl.alive) return;
    if (this.vault) return this.milestones();      // nothing happens in the treasury but the climb
    // The witch: telegraphed dives from a fixed altitude on, never during a
    // breather stretch, and with a long cooldown so she is an event.
    const witchAbout = this.enemies.some((e) => e.kind === 'witch' || e.kind === 'scissors');
    // The flock: the generator built its two floors; once the prince comes
    // within FLOCK_LEAD of the height the birds fly at and no witch is
    // about, they are announced and come. A plan he has already climbed
    // past (a long boost chain) is dropped. The witches keep away while a
    // flock is near.
    const fp = this.level.flockPlan;
    const flockNear = this.enemies.some((e) => e.kind === 'flock') || (!!fp && pl.maxY > fp.from - 1600);
    if (fp && !fp.fired) {
      if (pl.maxY > fp.y) this.level.flockDone();
      else if (pl.maxY >= fp.y - FLOCK_LEAD && !witchAbout) {
        fp.fired = true;
        const rf = this.level.rngFauna;
        const bats = this.place.inside;      // in the tower the gate is a swarm of bats
        this.enemies.push(new Flock(fp.y, rf.sign(), this.level.child(rf), fp.span, bats));
        if (bats) this.audio.swarmWarn(); else this.audio.flockWarn();
        this.toast(bats ? 'Bats! Boost through!' : 'A flock! Boost through!', '#ffd98a', 2.2);
      }
    }
    if (this.place.witch && !this.spell && pl.maxY > this.nextWitchY && (!this.journey || since('witch', pl.maxY)) && !witchAbout && !flockNear && pl.seen && this.witchMay(pl.maxY) && (!this.flow || this.creaturesInView() <= FLOW.witchCalm)) {   // she does not set out for a prince she cannot see (nor, in the endless tower, into a picture that is busy, into a stretch's quiet beginning or past its peak, when her dive would come down in its rest: flow.js)
      const side = this.rngEvents.sign();
      const dives = this.level.difficulty.index >= 3.5 ? 2 : 1;
      this.enemies.push(new Witch(pl, side, dives));
      this.audio.witchWarn();
      this.toast('The witch!', '#ff8a8a', 1.4);
      this.nextWitchY = pl.maxY + this.rngEvents.range(7500, 10500);
    }
    // The witch with scissors: the generator planned a cut stretch; once the
    // prince has reached its foot and no witch is about, she comes for the
    // braid above him, but only while he still has CUT_ROOM below the
    // stretch's top (so the cut lands above him however fast he climbs); a
    // plan that waited too long is dropped. Her side rolls on the tower
    // stream so the diving witch's own rolls stay untouched.
    const plan = this.level.cutPlan;
    if (plan && !plan.fired) {
      if (pl.maxY > plan.yc - CUT_ROOM) this.level.cutDone();
      else if (pl.maxY >= plan.from && !witchAbout && !flockNear) {
        plan.fired = true;
        this.enemies.push(new Scissors(this.level.rngTower.sign(), plan.from, plan.yc, pl));
        this.audio.witchWarn();
        this.toast('The witch has scissors!', '#ff8a8a', 1.6);
      }
    }
    // Storks: once the clouds are fully in, a stork crosses the screen a few
    // bounces above the prince, from one edge to the other.
    if (this.place.storks && !this.spell && pl.maxY > this.nextStorkY && cloudAmount(pl.maxY) >= 1) {      // (none across a spell's sub-stage: its rows are its own)
      this.spawnStork();
      this.nextStorkY = pl.maxY + this.rngEvents.range(1200, 2000);
    }
    // Teach the boost shield the first time an enemy comes into view (where a first climb's hints are given, their card does).
    if (!this.hintShown && !this.hinting && this.enemies.some((e) => e.alive && !e.dead && e.kind !== 'witch' && e.y < this.cam.top && e.y > this.cam.y)) {
      this.hintShown = true;
      this.toast('Boost to punch through enemies!', '#ffd98a', 2.6);
    }
    // Where the lights are out, it is said as he comes up to it.
    if (this.place.inside) {
      for (const d of this.level.darks) {
        if (d.said || pl.maxY < d.from - 800) continue;
        d.said = true;
        if (pl.maxY < d.to) { this.toast('The lights are out!', '#cfc8ff', 2.4); this.audio.lightsOut(); this.onDark(pl, d); }
      }
    }
    // On the endless tower's journey a wood says its name as he climbs into it (journey.js).
    if (this.journey && !this.place.inside && !this.vault && !this.hollowed && !this.level.doorIn) {      // (not in the squirrel's tree: it is said once he is out; nor under a leg's door, where a high bounce is already at the next row's foot: it is said when he comes out of the room)
      const name = nameAt(pl.maxY);
      if (name !== this.woodName) { const first = this.woodName == null; this.woodName = name; if (!first) { this.toast(cap(name), WOOD_SAID, 2.6); this.audio.floor(); this.onWood(pl, name); } }
    }
    // The dark wood says its name as he comes up to it.
    const wood = !this.place.inside && this.bg.wood;
    if (wood && !wood.said && pl.maxY > wood.from - 500 && pl.maxY < wood.to) { wood.said = true; this.toast('The dark wood', '#bff3e2', 2.4); }
    // A stage's end comes into view: where it goes on is said.
    const st = this.route && this.level.stage;
    if (st && st.end && !st.end.said && pl.maxY > st.end.floorY - 700) { st.end.said = true; this.toast(st.top ? 'To Rapunzel!' : 'To the door!', '#fff2a8', 2); this.audio.hint(); }
    // (and so does the endless tower's top: flow.js `top`)
    const tp = this.route ? null : this.level.top;
    if (tp && tp.end && !tp.end.said && !this.place.inside && pl.maxY > tp.end.floorY - 700) { tp.end.said = true; this.toast('To Rapunzel!', '#fff2a8', 2); this.audio.hint(); }
    // (and so does the end of a room behind a door of the endless tower: flow.js `visit`)
    const vis = this.place.inside ? this.level.visit : null;
    if (vis && vis.end && !vis.end.said && pl.maxY > vis.end.floorY - 700) { vis.end.said = true; this.toast('To the door!', '#fff2a8', 2); this.audio.hint(); }
    // (and so does a leg's door outside: flow.js `legs`)
    const din = this.place.inside ? null : this.level.doorIn;
    if (din && din.end && !din.end.said && pl.maxY > din.end.floorY - 700) { din.end.said = true; this.toast('To the door!', '#fff2a8', 2); this.audio.hint(); }
    // Inside the tower a new floor says its name (in stages the stage has said it).
    if (this.place.inside && !this.route) {
      const floor = this.level.zone(pl.maxY).name;
      if (floor !== this.floorName) { this.floorName = floor; this.toast(floor[0].toUpperCase() + floor.slice(1), '#e9e6f7', 2.2); this.audio.floor(); }
    }
    this.milestones();
  }

  // The witch cut the braid at layer height `ly`: the braid ends there now,
  // the piece below falls away with every ribbon and bow on it.
  cutBraid(ly, braidX, y) {
    const cut = this.braidCut;
    cut.pieces.push({ top: ly, bottom: cut.ly, t: 0 });
    cut.ly = ly;
    for (const p of this.platforms) if (p.def.onBraid && p.ly < ly) p.fallAway();
    this.audio.snip(); this.audio.braidFall();
    this.particles.hairStrands(braidX, y);
    this.cam.shake(8, 0.3);
    this.toast('The braid is cut!', '#ffd98a', 1.6);
    this.level.cutDone();
  }
  // The shield threw her off before the snip.
  onCutAborted() { this.toast('Saved the braid!', '#c8ff7a', 1.4); this.level.cutDone(); }

  // An updraft column under a lane, from just above a row to just below the next.
  spawnUpdraft(x, bottom, top, steady = false) {
    const u = new Updraft(x, bottom, top, steady);
    this.fields.push(u);
    return u;
  }
  // A liana (liana.js) from `branch`, at `x`, `len` px long.
  hangLiana(branch, x, len, opts) {
    const l = new Liana(branch, x, len, opts);
    this.fields.push(l);
    return l;
  }
  onLianaHold(pl, l) {
    if (l.fig) this.figureTouch(l);
    this.audio.lianaHold(); this.audio.surface('leaf');
    this.particles.leaves(l.endX, l.endY, 5);
    if (this.lianaSaid < 1) { this.lianaSaid = 1; this.toast('Tap to let go!', '#d8ffb0', 1.8); }
  }
  onLianaTurn(pl, l) { this.audio.lianaTurn(); this.particles.leaves(l.ax, l.ay, 1); }
  onLianaRipe(pl, l) { this.audio.lianaRipe(); this.particles.sparkles(l.endX, l.endY - 10, 5, '#ffd45e'); }
  onLianaLet(pl, l, good) {
    this.audio.lianaLet(good);
    this.particles.petals(l.endX, l.endY, good ? 9 : 3);
    if (!good) { if (this.lianaSaid === 1) { this.lianaSaid = 2; this.toast('Let go when the flower is gold!', '#ffe9a0', 2.2); } return; }
    this.lianaSaid = 3;
    this.particles.powerBurst(pl.x, pl.y + 100, '#ffd45e', 12);
    this.particles.cloudPuff(pl.x, pl.y + 20, 60, 5);
  }
  onUpdraftEnter(pl, u) { if (u.fig) this.figureTouch(u); this.audio.whoosh(); this.audio.spring(); this.particles.cloudPuff(pl.x, pl.y + 40, 60, 6); this.particles.petals(pl.x, pl.y + 60, 6); }

  // Storks depend on where the prince is, so like the witch they roll on the
  // events stream and leave the tower's geometry untouched.
  spawnStork() {
    const pl = this.player, r = this.rngEvents, side = r.sign();
    const stork = new Platform('stork', pl.y + r.range(380, 640), { x: -side * (W / 2 + 140), vx: side * r.range(150, 210), phase: r.range(0, 6.28) });
    this.platforms.push(stork);
    this.audio.wings();
    return stork;
  }

  // ---------------------------------------------------------------- callbacks
  onPlayerLand(pl, p) {
    if (p.kind === 'ground' && !this.started) return this.groundLanding(pl);
    this.lessonLanding(p);
    if (this.hinting) this.tips.landed(p, this);
    if (p.kind === 'gate' && !p.used && this.started && !this.passage) this.enterGate(p);
    if (p.kind === 'bower' && this.started && !this.topReached) this.reachTop(p);
    if (p.fig || this.level.figs.length) this.figureLanding(p);
    if (p.def.cushion) { if (this.spell && this.spell.caught) this.spell.caught(pl, this); return; }      // (the good fairy's: where on it says which way it throws him, spells.js)
    if (p.kind === 'chest') {
      // the first landing opens it: its suns at once, in a fountain
      if (!p.opened) {
        p.opened = true; p.openedAt = this.time;
        this.suns += CHEST_SUNS;
        this.audio.chest();
        this.particles.fountain(p.x, p.y + 10, VAULT_LOOK.chestSuns);
        this.toast(`+${CHEST_SUNS}`, '#ffe9a0', 0.9);
        this.cam.shake(3, 0.15);
        this.onChest(pl, p);
      } else { this.audio.bounce(pl.combo); this.particles.sparkles(pl.x, pl.y, 4, '#ffe9a0'); }
      return;
    }
    if (p.kind === 'bow') { this.audio.spring(); this.particles.petals(pl.x, pl.y, 10); this.particles.sparkles(pl.x, pl.y, 6, '#ffd1e3'); }
    else if (p.kind === 'bell') {
      // (in a room above the belfry the spring is the room's own: a mushroom, a jelly, the cauldron, the moon)
      const R = this.roomOf(p);
      p.rungAt = this.time;
      if (!R) { this.audio.bell(); this.particles.sparkles(pl.x, pl.y, 8, '#ffe9a0'); return; }
      this.audio[R.spring.sound]();
      if (R.spring.puff) this.particles.cloudPuff(pl.x, pl.y, 60, 6);
      if (R.spring.feathers) this.particles.feathers(pl.x, pl.y, true, 6);
      this.particles.sparkles(pl.x, pl.y, 8, R.spring.spark);
      return;
    }
    else if (p.kind === 'tome') { this.audio.tome(); this.particles.pages(pl.x, pl.y + 10, 8); this.particles.sparkles(pl.x, pl.y, 8, '#d9c8ff'); return; }
    else if (p.kind === 'chandelier') {
      this.audio.bounce(pl.combo); this.audio.clink();
      // where the lights are out, a landing lights its candles: he brings the light back as he climbs
      const R = this.roomOf(p), light = R ? R.lamp.light : INSIDE.candleLight;
      if (p.unlit) { p.unlit = false; this.audio.candleLit(); this.particles.sparkles(pl.x, pl.y + 20, 14, light); }
      else this.particles.sparkles(pl.x, pl.y + 8, 5, light);
      return;
    }
    else if (p.kind === 'cloud') { this.audio.poof(p.dry); this.particles.cloudPuff(pl.x, pl.y, 70, p.dry ? 6 : 9); return; }
    else if (p.def.toad) { this.audio.toad(); this.particles.cloudPuff(pl.x, pl.y, 60, 5); this.particles.sparkles(pl.x, pl.y, 7, '#ffd9c8'); return; }
    else if (p.def.willow) { this.audio.willowBend(); this.audio.surface('leaf'); this.particles.leaves(pl.x, pl.y, 3); return; }
    else if (p.kind === 'skyLantern') { this.audio.paper(); this.particles.sparkles(pl.x, pl.y + 10, 7, '#ffd04a'); return; }
    else if (p.kind === 'stork') {
      // riding a stork is the timing reward: suns and a squawk
      this.audio.squawk(); this.particles.feathers(pl.x, pl.y, true);
      this.suns += 3; this.toast('+3', '#ffe9a0', 0.9);
      return;
    }
    else if (p.dry) { this.audio.weakBounce(); this.particles.crumble(pl.x, pl.y, 60, true, p.style === STONE_STYLE ? INSIDE.rubble : null); }
    else { if (pl.fig.tongue) this.audio.frogLand(); else this.audio.bounce(pl.combo); this.audio.surface(p.style === STONE_STYLE ? 'stone' : MATERIAL[p.kind]); }      // (the frog has no spring under him: a plop)
    this.landedIn(p);
    if (p.style === STONE_STYLE) this.particles.landingDust(pl.x, pl.y, 0.9);      // a stone ledge: dust, no leaves
    else if (p.kind === 'branchL' || p.kind === 'branchR') this.particles.leaves(pl.x, pl.y, p.dry ? 2 : 5);
    else if (p.def.bough) this.particles.leaves(pl.x, pl.y, 9);
    else if (p.kind === 'ribbon') this.particles.petals(pl.x, pl.y, 4);
    else if (p.kind === 'swing') this.particles.landingDust(pl.x, pl.y, 0.6);
    else this.particles.landingDust(pl.x, pl.y, 1.4);
  }
  // What lies on the thing he landed on, out in the weather: snow packs down under him, rain flies up.
  landedIn(p) {
    if (this.place.inside || this.vault || !WEATHERED[p.kind]) return;
    const w = this.bg.weather;
    if (w.has('caps') > 0.5) this.audio.snowStep(); else if (w.num('rain') > 0.3) this.audio.splash();
  }
  // The lawn before the round: small hops at rest, the countdown's beats, then
  // the launch. Player.land() set bounceVy from the ground; this has the last word.
  groundLanding(pl) {
    pl.flip = 0; this.showoff = null;
    if (this.phase === 'countdown' && this.countT >= COUNT_MIN_T) {
      this.count--; this.countT = 0;
      if (this.count === 0) {
        this.start();                 // GO: launch() set JUMP_VY, audio.start() is the jingle
        this.particles.landingDust(pl.x, pl.y, 1.4);
        this.particles.sparkles(pl.x, pl.y + 60, 14, '#ffd04a');
        return;
      }
      this.audio.count(this.count);
    }
    pl.bounceVy = HOP_VY[this.count];
    if (this.phase === 'idle') {
      this.audio.hop();
      if (++this.hopN >= this.nextShowoff) {
        this.hopN = 0; this.nextShowoff = 4 + Math.floor(Math.random() * 3);
        pl.bounceVy = SHOWOFF_VY; this.showoffPending = true;
      }
    } else this.audio.bounce(0);
    this.particles.landingDust(pl.x, pl.y, 0.8);
  }

  onPlayerJump(pl, p) {
    if (p && p.def.toad) pl.toss(p.def.toad * TOSS.vx, TOSS.hold);      // (a toadstool: up and across, to the other tree)
    if (p && p.def.willow) this.onWillow(pl, p);
    if (p && p.def.cushion && this.spell && this.spell.thrown) this.spell.thrown(pl);      // (the good fairy's cushion throws him: spells.js Catch)
    if (this.showoffPending) {
      // a show-off hop: a full flip over the flight, sparkles on the way up
      this.showoffPending = false;
      this.showoff = { t: 0, dur: (2 * SHOWOFF_VY) / GRAVITY };
      this.particles.sparkles(pl.x, pl.y + 40, 10, '#ffd04a');
      this.audio.flourish();
    }
    if (p && p.dry && p.used) {
      if (p.kind === 'cloud') { this.audio.dissolve(); this.particles.cloudPuff(p.x, p.y, p.w, 16); }
      else { this.audio.crumble(); this.particles.crumble(p.x, p.y, p.w, true, p.style === STONE_STYLE ? INSIDE.rubble : null); }
    }
  }
  // A willow rod whips him up (willow.js): far out on it with all it has.
  onWillow(pl, p) {
    const far = throwAt(p, pl.x) > lerp(WILLOW.throw[0], WILLOW.throw[1], 0.75);
    p.flungAt = this.time;
    pl.fling(p, far);
    this.audio.willowSnap(far);
    this.particles.leaves(pl.x, pl.y, far ? 9 : 4);
    if (far) { this.particles.cloudPuff(pl.x, pl.y, 60, 5); this.particles.powerBurst(pl.x, pl.y + 60, '#fff3e6', 10); }
    else if (!this.willowSaid) { this.willowSaid = true; this.toast('Further out it throws higher!', '#ffd2b0', 2); }
  }
  onPlayerBoost(pl) { this.audio.boost(); this.particles.sparkles(pl.x, pl.y, 8, '#ffd04a'); if (this.spell && this.spell.boosted) this.spell.boosted(pl, this); }      // (asleep, it is the good fairy's wand that throws him: spells.js Catch)
  onPlayerBonk(pl, p) { this.audio.bonk(); this.particles.stars(pl.x, pl.headY); this.cam.shake(5, 0.2); }
  onPlayerStomp(pl, e) { if (e.fig) this.figureTouch(e); this.audio.stomp(); if (KO[e.kind]) this.audio[KO[e.kind]](); this.stomps++; this.cam.shake(3, 0.15); }
  onBoostPunch(pl, e) {
    this.audio.stomp(); if (KO[e.kind]) this.audio[KO[e.kind]](); this.stomps++;
    this.particles.sparkles(e.x, e.y, 14, '#ffd04a');
    this.cam.shake(4, 0.15);
    this.toast(`+${PUNCH_SUNS}`, '#ffe9a0', 0.9);
  }
  // (the mount under him whinnies; down to his last heart, it is heard beating)
  onPlayerHurt(pl, src) {
    this.tally.hurts++;
    const f = this.level.figureAt(pl.y); if (f) f.broken = true;
    this.audio.hurt(); this.audio.whinny(pl.fig.neigh); if (pl.hearts === 1) this.audio.lowHeart();
    this.particles.hurtPuff(pl.x, pl.y + 100); this.cam.shake(10, 0.35);
  }
  // (a fall is heard falling; no game-over tune while he goes on from a door: a life lost has three notes of its own)
  onPlayerDie(pl, cause) {
    const fell = cause === 'fell';
    if (fell) this.audio.fall();
    // (a last heart has just been heard: onPlayerHurt; a life lost is the fairy's coming, fairyRescue, or without her a door's three notes)
    if (!this.canRetry) this.audio.gameOver(fell ? 0.5 : 0); else if (!this.fairyComes) this.audio.lifeLost(fell ? 0.45 : 0);
    this.cam.shake(14, 0.5);
  }

  // ------------------------------------------------------------------- draw
  // The room above the belfry a platform belongs to (rooms.js), or null: the
  // tower's own chandeliers, bells and ledges. (The treasury keeps its own.)
  roomOf(p) { return this.vault || !this.place.inside ? null : ROOM[this.level.zone(p.y).room] || null; }
  // The slope of the shaft's chain at height y, as a rotation for what hangs on it.
  chainLean(y) { const c = this.bg.interior; return (c.chainX(y + 30, this.time) - c.chainX(y - 30, this.time)) / 60; }

  // (a thing that is popping up, popIn; drawn since g.mark()) As small as it is yet, out of the point it grows from.
  drawPop(g, o, k) { g.scaleSince(this.cam.sx(this.popX(o)), this.cam.sy(o.y), Math.max(0.02, easeOutBack(k, POP.over))); }
  // The middle of what he can come down on next (flow.js `momentum`): a golden bar on it, as wide as what counts, bright
  // along its top and on a dark edge, for gold alone was lost on a branch (Simon, 2026-12-30: he had not taken the
  // middle for what gives the momentum), its ends turned up, with a glint running along it. Only on what the bounce he is in gets him
  // over (player.js apexY): how high that is changes with his momentum, and what has a line can be reached.
  drawMiddles(g, visible, pops) {
    const M = this.momentum, pl = this.player, cam = this.cam;
    if (!M || !pl.alive) return;
    const top = pl.apexY - M.sure;
    for (const p of visible) {
      if (!p.landable || p.y > top || p.y <= pl.swungY + M.rise || p.def.bounce > M.upTo || p.kind === 'bower' || (pops && this.popOf(p) < 1)) continue;
      const m = middleOf(p, M), x = cam.sx(p.sweet), y = cam.sy(p.y);
      const braid = p.def.onBraid || p.def.willow;      // (on gold hair and on red wood a white one)
      const line = braid ? SWING_FX.braid : SWING_FX.line, low = braid ? SWING_FX.braidLow : SWING_FX.lineLow, edge = braid ? SWING_FX.braidShade : SWING_FX.lineShade;
      g.rect(x - m, y + PX, 2 * m, PX, edge, 1);
      g.rect(x - m, y - PX, 2 * m, PX, line, 1, MIDDLE_GLOW); g.rect(x - m, y, 2 * m, PX, low, 1);
      for (const e of ENDS) { const ex = e < 0 ? x - m - PX : x + m; g.rect(ex, y - 3 * PX, PX, 3 * PX, line, 1, MIDDLE_GLOW); g.rect(ex, y, PX, 2 * PX, edge, 1); }      // (its ends: from here to there)
      const u = (this.time * 0.9 + p.id * 0.37) % 1.4;
      if (u < 1) g.rect(x - m + Math.floor(u * (2 * m / PX - 2)) * PX, y - PX, 3 * PX, PX, SWING_FX.lineHi, 1);
    }
  }
  // A bough: its tree's own, out of the trunk's inner edge (the right tree's drawing, mirrored for the left one's);
  // a bramble laid over its underside if it has thorns. It gives a little under him and shakes when he bumps it.
  drawBough(g, p) {
    const T = this.art.trees, cam = this.cam, L = p.kind === 'boughL';
    const x = cam.sx(p.def.root), y = cam.sy(p.y) + p.squash * 8, o = { flip: L, rot: p.wobble ? p.wobble * 0.006 * (L ? -1 : 1) : 0 };
    g.blit(T.styles[Math.min(p.style, T.styles.length - 1)].boughR[p.reach], x, y, o);
    if (p.thorny) g.blit(T.brambleR[p.reach], x, y, o);
  }
  drawPlatform(g, p) {
    if (p.kind === 'bower') return;      // (Rapunzel's balcony is the tower's top's own, background.js)
    if (p.def.bough) return this.drawBough(g, p);
    if (p.def.willow) return drawWillow(g, this.cam, p, this.time, this.art);
    if (p.def.cushion) return;           // (the good fairy's cushion is drawn with her: spells.js Catch)
    const A = this.art.platforms;
    let s;
    const T = this.art.trees, I = this.art.interior;
    const opts = {};
    // a ledge inside the tower is a branch in stone: the same lengths and variants
    const stone = p.style === STONE_STYLE;
    const R = stone || p.kind === 'chandelier' || p.kind === 'bell' ? this.roomOf(p) : null, RA = R && this.art[R.key];
    let under = null;      // what hangs under a ledge in a room above the belfry
    switch (p.kind) {
      case 'branchL': case 'branchR': {
        // one drawing for both sides: what grows from the left tree (or pillar) is the right one's, mirrored
        const dry = stone ? I.stone.dryR : T.branchRDry;
        s = p.dry ? (dry[p.len] || dry.normal) : (stone ? I.stone : T.styles[p.style]).branchR[p.len][p.variant];
        if (p.kind === 'branchL') opts.flip = true;
        // In a room above the belfry the ledges that have a pennant or moss elsewhere are plain,
        // with something of the room's hanging under them, where nobody hangs or sits already.
        if (R && R.under && stone && !p.dry && p.len !== 'stub' && (p.variant === 3 || p.variant === 5) && !this.enemies.some((e) => e.platform === p)) { s = I.stone.branchR[p.len][0]; under = RA.under; }
        break;
      }
      case 'chandelier': s = R ? RA.lamp[p.unlit ? 2 : Math.floor(this.time * 8 + p.id) % 2] : p.unlit ? I.chandelierOut : I.chandelier[Math.floor(this.time * 8 + p.id) % 2]; break;
      case 'bell': s = R ? RA.spring[p.squash > 0.4 ? 1 : 0] : I.bell; break;
      case 'tome': s = I.tome[p.squash > 0.4 ? 1 : 0]; break;
      case 'gallery': s = I.gallery[p.side][p.variant % 2]; break;
      case 'gate': {
        const open = this.passage && this.passage.gate === p ? 1 : 0;
        if (!p.gold) { s = I.gate[this.place.inside ? 'out' : 'in'][open]; break; }      // it shows where it leads
        // the chimney's: the fireplace that leads into it, the soot door out of it, and that door from the tower's side
        if (p.chimney) { const D = this.art.chimney; s = p.gold === 'in' ? D.fireplace[open] : this.vault ? D.hatch[open] : D.hatchSpent; break; }
        // a golden door: into the treasury, out of it, or (in the tower, gone through) shut for good
        const V = this.art.vault.door;
        s = p.gold === 'in' ? V.in[open] : this.vault ? V.out[open] : V.spent;
        break;
      }
      case 'chest': s = this.art.vault.chest[p.opened ? 1 : 0]; break;
      case 'flue': s = this.art.chimney.ledge; if (p.side === 'R') opts.flip = true; break;
      case 'damper': s = this.art.chimney.damper; if (p.side === 'R') opts.flip = true; break;
      case 'kettle': s = this.art.chimney.kettle; opts.rot = this.chainLean(p.y) * 0.5; break;
      case 'step': if (!p.flight) return; s = I.stairs[p.side]; if (this.vault) opts.tint = VAULT_LOOK.stone; break;      // the flight is one piece, drawn for its lowest tread (in the treasury, in its warmer stone)
      case 'ribbon': s = p.squash > 0.4 ? A.ribbonSquash : A.ribbon; break;
      case 'bow': s = p.squash > 0.4 ? A.bowSquash : A.bow; break;
      case 'swing': s = A.plank; break;
      case 'balcony': s = this.art.balconies[p.side][p.dry ? 4 : p.variant]; break;
      case 'cloud': s = this.art.clouds[p.cloud === 'storm' ? 'storm' : p.dry ? 'wispy' : 'thick'][p.size][p.variant]; break;
      case 'toadL': case 'toadR': s = A.toad[p.variant][p.squash > 0.45 ? 1 : 0]; if (p.kind === 'toadL') opts.flip = true; break;
      case 'skyLantern': s = this.art.lanterns.big[p.variant]; break;
      case 'stork': s = (p.vx > 0 ? this.art.creatures.storkR : this.art.creatures.storkL)[Math.floor(this.time * 7 + p.phase) % 2]; break;
      default: return;
    }
    const cam = this.cam;
    // a stage's door shines until he has gone through: it is the way on
    if ((p.exit || p.leave) && !p.used) g.halo(cam.sx(p.x), cam.sy(p.y) - 96, 190, '#ffe9a0', 0.34 + 0.12 * Math.sin(this.time * 4), { glow: 0.8 });
    const dip = p.kind === 'balcony' || p.kind === 'step' || p.kind === 'gate' || p.kind === 'chest' ? 0 : p.kind === 'gallery' ? p.squash * 4 : p.squash * 10;   // stone does not give, a wooden landing hardly
    if (p.kind === 'stork') { opts.sy = 1 - p.squash * 0.15; opts.rot = (p.vx > 0 ? 1 : -1) * p.squash * 0.08; }
    else if (p.kind === 'skyLantern') {
      // the glow breathes around the bright dome above the flame; the paper
      // crumples on a landing
      const fl = 0.3 + 0.08 * Math.sin(this.time * 7 + p.phase) + 0.05 * Math.sin(this.time * 2.3 + p.phase);
      g.halo(cam.sx(p.x), cam.sy(p.y) + 108, 170, p.variant ? '#ff9ab8' : '#ffbe50', fl, { glow: 1 });
      opts.sy = 1 - p.squash * 0.22; opts.sx = 1 + p.squash * 0.1;
      opts.rot = Math.sin(this.time * 0.7 + p.phase) * 0.05;
      opts.glow = 0.5;
    } else if (p.kind === 'cloud') {
      // breathing, a soft squash on landing, translucent when wispy, and a
      // dissolve in place when it goes
      const br = Math.sin(this.time * 1.4 + p.phase) * 0.03;
      opts.sx = 1 + br + p.squash * 0.12; opts.sy = 1 - br - p.squash * 0.25;
      if (p.dry) opts.alpha = 0.78;
      if (p.state === 'breaking') { const k = p.t / 0.5; opts.alpha = (p.dry ? 0.78 : 1) * (1 - k); opts.sx += k * 0.5; opts.sy += k * 0.3; }
      if (p.vx) {
        // a drifting cloud trails thin streaks behind it
        const sx = cam.sx(p.x), sy = cam.sy(p.y), d = p.vx > 0 ? -1 : 1, half = p.w / 2;
        for (let i = 0; i < 3; i++) { const yy = sy + 10 + i * 10, x0 = sx + d * (half - 10 + i * 6); g.line(x0, yy, x0 + d * (34 + i * 10 + Math.sin(this.time * 3 + i) * 6), yy, '#e9f1f5', 3, 0.45 - i * 0.1); }
      }
    } else if (p.state === 'breaking') { opts.rot = (p.kind === 'branchL' || p.side === 'L' ? -1 : 1) * p.t * 0.9; opts.alpha = clamp(1 - p.t / 0.6, 0, 1); }
    else if (p.wobble) opts.rot = p.wobble * 0.004;
    if (p.def.root != null) { opts.sx = p.lenScale; if (p.tint && !p.dry) opts.tint = p.tint; }
    if (p.kind === 'swing') {
      // ropes up into the canopy; inside the tower the board hangs on chains
      const sx = cam.sx(p.x), sy = cam.sy(p.y) + dip;
      const lean = (opts.rot || 0) * 60;
      for (const dx of [-94, 94]) {
        if (!this.place.inside) { g.line(sx + dx, sy + 4, sx + dx + lean, -40, C.rope, 4); continue; }
        g.line(sx + dx, sy + 4, sx + dx + lean, -40, INSIDE.chainDark, 6);
        g.line(sx + dx, sy + 4, sx + dx + lean, -40, INSIDE.chain, 2);
      }
    }
    if (p.kind === 'chandelier') {
      // its candles: a halo on the ring and a pool of light in the room
      const sx = cam.sx(p.x), sy = cam.sy(p.y) + dip;
      const fl = 0.88 + 0.12 * Math.sin(this.time * 9 + p.id) * Math.sin(this.time * 2.7 + p.id * 2);
      if (!p.unlit) {
        const light = R ? R.lamp.light : INSIDE.candleLight;
        g.halo(sx, sy - 14, 96, light, 0.42 * fl, { glow: 0.45 });
        this.bg.interior.glow(sx, sy - 10, 300, light, 0.2 * fl);
        opts.glow = 0.25;
      }
      opts.rot = this.chainLean(p.y) * 0.5;              // it leans a little the way the chain hangs there
    }
    if (p.kind === 'tome') {
      // it hangs the way the chain hangs, and there is magic in it
      const sx = cam.sx(p.x), sy = cam.sy(p.y) + dip;
      g.halo(sx, sy + 20, 80, '#b9a0ff', 0.2 + 0.08 * Math.sin(this.time * 2.4 + p.id), { glow: 0.35 });
      this.bg.interior.glow(sx, sy + 10, 180, '#b9a0ff', 0.1);
      opts.rot = this.chainLean(p.y) * 0.5;
    }
    if (p.kind === 'gate' && p.chimney) this.drawHearthGlow(g, p);
    else if (p.kind === 'gate' && p.gold && (p.gold === 'in' || this.vault)) {
      // a golden door that still leads somewhere shines, and glints
      const sx = cam.sx(p.x), sy = cam.sy(p.y), t = this.time;
      g.halo(sx, sy - 92, 150, VAULT_LOOK.doorLight, 0.3 + 0.08 * Math.sin(t * 2.6 + p.id), { glow: 0.5 });
      this.bg.interior.glow(sx, sy - 80, 320, VAULT_LOOK.goldLight, 0.2);
      opts.glow = 0.25;
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.8 + i / 3 + p.id * 0.37) % 1, a = i * 2.1 + Math.floor(t * 0.8 + i / 3 + p.id * 0.37) * 2.4, sc = 0.5 + 0.6 * Math.sin(Math.PI * k);
        this.sparkles.push([sx + Math.cos(a) * 78, sy - 96 + Math.sin(a) * 86, Math.sin(Math.PI * k), sc]);
      }
    }
    if (p.kind === 'chest') {
      // it gives a little under him; just opened, the gold in it flares
      opts.sy = 1 - p.squash * 0.1;
      const dt = this.time - p.openedAt;
      if (p.opened) g.halo(cam.sx(p.x), cam.sy(p.y) + 8, 70, VAULT_LOOK.goldLight, 0.22 + (dt < 0.6 ? 0.5 * (1 - dt / 0.6) : 0), { glow: 0.4 });
    }
    if (p.kind === 'bell') {
      // rung by a landing: it rocks under its headstock and comes to rest
      const dt = this.time - p.rungAt;
      opts.rot = this.chainLean(p.y) * 0.5 + (dt < 3 ? Math.sin(dt * 13) * 0.2 * Math.exp(-dt * 1.8) : 0);
    }
    g.blit(s, cam.sx(p.x), cam.sy(p.y) + dip, Object.keys(opts).length ? opts : undefined);
    // (under the slab, two fifths of the way out from the pillar: where the pennant hangs elsewhere)
    if (under) g.blit(under, cam.sx(p.x + p.def.dir * UNDER_AT * p.w), cam.sy(p.y) + dip + 28, { rot: Math.sin(this.time * 1.1 + p.id) * 0.05, flip: p.kind === 'branchL' });
    // a magpie's nest on it (enemies.js Magpie), by the trunk, a little sunk into the bough: it goes with the branch
    if (p.nest != null) g.blit(this.art.magpie.nest, cam.sx(p.nest), cam.sy(p.y) + dip + 6, opts.alpha != null ? { alpha: opts.alpha } : undefined);
    if (p.kind === 'gate' && p.chimney) this.drawLordAt(g, p);
  }

  // The coals in the chimney's fireplace light the wall around it.
  drawHearthGlow(g, p) {
    if (p.gold !== 'in') return;
    const sx = this.cam.sx(p.x), sy = this.cam.sy(p.y);
    g.halo(sx, sy - 30, 110, CHIMNEY_LOOK.emberLight, 0.22 + 0.06 * Math.sin(this.time * 7 + p.id), { glow: 0.4 });
    this.bg.interior.glow(sx, sy - 40, 240, CHIMNEY_LOOK.emberLight, 0.16);
  }
  // Lord Springalot at a door of his chimney, while it is the prince who is
  // played: on the fireplace's mantel until the prince has come (he hops on
  // the spot, he cannot wait), and on the soot door's landing once they are
  // out of it. In the chimney he is the one played.
  drawLordAt(g, p) {
    if (this.vault) return;
    const cam = this.cam, out = p.side === 'L' ? 1 : -1;                           // toward the room
    const hop = Math.abs(Math.sin(this.time * 4.2 + p.id)), L = this.art.lord, hearth = p.gold === 'in';
    g.blit(hop > 0.75 ? L.right.jumpUp : hop < 0.12 ? L.right.bounceDown : L.right.standing, cam.sx(p.x + out * (hearth ? 50 : 62)), cam.sy(p.y + (hearth ? LORD_ON_MANTEL : 0)) - hop * 26, p.side === 'R' ? LORD_LEFT : undefined);
  }

  // Where the lights are out (level.js, the dark stretches): the picture is
  // multiplied down to nearly nothing and brought back around every light.
  // His own light goes with the prince; the room's lamps are the pools the
  // painter and the platforms already registered this frame (the lit
  // chandeliers, a ghost's candle, the spell book; the torches and windows
  // of a dark stretch are out and register none); what one picks up
  // glimmers; and every creature has a light of its own, so nothing that
  // bites comes out of the black.
  get darkness() { return this.vault ? this.vault.dark || 0 : this.place.inside ? this.level.darkAt(this.cam.y + H * 0.45) : this.bg.woodAt(this.cam.y + H * 0.45); }      // (a room has its own: the chimney is dark, the treasury is not)
  drawDarkness(g) {
    const dk = this.darkness, hush = Math.max(this.fairy.dim * FAIRY.hush, this.tips.dim * TIPS.hush);      // (time stands still: the good fairy's, or a hint's)
    if (dk <= 0.01) { if (hush > 0.01) this.drawHush(g, hush); return; }
    const cam = this.cam, pl = this.player, wood = !this.vault && !this.place.inside;
    g.dark(Math.max(dk * (wood ? this.woodDepth : DARK_DEPTH), hush), wood ? WOOD.color : DARK_COLOR);
    const mid = pl.who === 'prince' ? 120 : pl.h * 0.5, k = (this.vault && this.vault.lamp) || 1;      // (a room may make his light smaller)
    if (wood) {
      // the dark wood: his lantern's light (a breath of flicker in it), the wood's own lights, the mushrooms on the branches
      const fl = 1 + 0.03 * Math.sin(this.time * 11) * Math.sin(this.time * 2.9);
      for (const [r, a] of WOOD.lamp) g.lamp(cam.sx(pl.x), cam.sy(pl.y + mid), r * fl, '#ffe2b4', a);
      this.bg.woodLamps(g, cam, this.time);
      for (const p of this.platforms) if (p.y > cam.y - 120 && p.y < cam.top + 120) this.branchGlow(g, p, true);
    } else {
      g.lamp(cam.sx(pl.x), cam.sy(pl.y + mid), 560 * k, '#ffe6c4', 0.4);
      g.lamp(cam.sx(pl.x), cam.sy(pl.y + mid), 340 * k, '#fff0da', 0.9);
      for (const [x, y, r, color, a] of this.bg.interior.glows) g.lamp(x, y, r * 1.15, color, a * 4.5);
    }
    for (const p of this.platforms) {
      if (p.y < cam.y - 200 || p.y > cam.top + 200) continue;
      if (p.kind === 'gate') g.lamp(cam.sx(p.x), cam.sy(p.y + 90), 230, '#ffe2b0', 0.8);
      else if (p.kind === 'gallery') g.lamp(cam.sx(p.x + (p.side === 'L' ? -70 : 70)), cam.sy(p.y + 70), 190, '#ffd596', 0.6);   // the light in its door
    }
    this.fairy.lamp(g, cam);      // the good fairy is seen in the dark, and the bubble she leads
    if (this.fairy.busy) g.lamp(cam.sx(pl.x), cam.sy(pl.y + pl.h * 0.5), 220, VAULT_LOOK.goldLight, 0.8);
    for (const k of this.pickups) {
      if (!k.alive || k.y < cam.y - 100 || k.y > cam.top + 100) continue;
      const r = k.kind === 'sun' ? 62 : k.kind === 'lantern' ? 170 : k.kind === 'power' ? 150 : 90;
      g.lamp(cam.sx(k.x), cam.sy(k.y), r, k.kind === 'sun' ? '#fff3a0' : k.kind === 'heart' ? '#ffb0c0' : '#ffd98a', k.kind === 'sun' ? 0.75 : 0.9);
    }
    for (const e of this.enemies) {
      if (!e.alive || e.dead || e.y < cam.y - 200 || e.y > cam.top + 200) continue;
      if (e.kind === 'bat') g.lamp(cam.sx(e.x), cam.sy(e.y), e.state === 'hang' ? 70 : 120, '#d9c8ff', e.state === 'hang' ? 0.45 : 0.8);        // its eyes
      else if (e.kind === 'ghost') g.lamp(cam.sx(e.x), cam.sy(e.y), 150, '#e9e6f7', 0.75 * e.vis);
      else if (e.kind === 'cat') g.lamp(cam.sx(e.x), cam.sy(e.y + 12), 84, '#fff3a0', 0.75);                                                // its eyes
      else if (e.kind === 'guard') g.lamp(cam.sx(e.x), cam.sy(e.y), 190, '#ffd596', 0.7);                                                    // he has a lantern by him
      else if (e.kind === 'grabber') { if (e.head > 0) g.lamp(cam.sx(e.win.x), cam.sy(e.armY), 170, '#ffd596', 0.8 * e.head); }              // light from behind him as he looks out
      else if (e.kind === 'web') { if (!e.torn) g.lamp(cam.sx(e.x), cam.sy(e.y), 130, '#f6f3ff', 0.4); g.lamp(cam.sx(e.spX), cam.sy(e.spY), 60, '#ffb0b0', 0.5); }   // dew on the threads, the spider's eyes
      else if (wood) g.lamp(cam.sx(e.x), cam.sy(e.y + (e.h || 0) * 0.5), WOOD.creature[0], '#fff0d0', WOOD.creature[1]);                    // out in the wood: whoever lives there is seen
    }
  }

  // The good fairy holds time (updateHeld): the tower that stands still is set back a little, into the dusk, and
  // the two of them are in her light. (Where the lights are out anyway she and her bubble are lamps: above.)
  drawHush(g, hush) {
    const cam = this.cam, pl = this.player, x = cam.sx(pl.x), y = cam.sy(pl.y + pl.h * 0.5);
    g.dark(hush, FAIRY.dusk);
    g.lamp(x, y, 520, FAIRY.light, 0.45); g.lamp(x, y, 300, '#ffffff', 0.9);
    this.fairy.lamp(g, cam);
    const e = this.tips.dim > 0 ? this.tips.target : null;      // (a hint's creature is in the light as he is)
    if (e) g.lamp(cam.sx(e.x), cam.sy(e.y), 190, '#ffffff', 0.9 * this.tips.dim);
  }

  // Where the frog's tongue would stick if it were flicked now (tongueTarget): a ring there, while he is in the air
  // and has a charge for it. So it is seen when to press, and that he has to be under the thing.
  drawReach(g) {
    const pl = this.player;
    if (!pl.fig.tongue || pl.tongue || !pl.alive || pl.carried || this.over || !this.started || (pl.state !== 'jumping' && pl.state !== 'falling') || pl.boost < 1) return;
    const at = this.tongueTarget(pl);
    if (!at) return;
    const s = 1 + 0.18 * Math.sin(this.time * 14);
    g.blit(this.art.frog.mark, this.cam.sx(at.x), this.cam.sy(at.on.y) - 4, { sx: s, sy: s, glow: 0.6 });
  }
  // What the frog climbs has a pond's look (spells.js `pond`; art/frog.js): lily pads lie along a branch's top, one
  // of them in flower, and bulrushes stand at its tree. (A cloud has a pad or two.) For the eye only.
  drawPond(g, p) {
    if (p.state === 'breaking' || p.state === 'gone') return;
    if (this.popOf(p) < 1) return;      // (they are there once the branch has popped up)
    const A = this.art.frog, cam = this.cam, sy = cam.sy(p.y), branch = p.def.root != null, span = p.right - p.left - 110;
    const n = branch ? clamp(Math.round(span / 105), 1, 4) : 2;
    for (let i = 0; i < n; i++) {
      const h = hash(p.pond + i * 31), x = p.left + 55 + (n > 1 ? i / (n - 1) : 0.5) * span + (h % 17) - 8;
      g.blit(A.pad[(h >>> 4) % 5 === 0 ? 1 : 0], cam.sx(x), sy + 8 + (h >>> 8) % 2 * 4, { flip: (h & 1) > 0 });
    }
    if (branch) g.blit(A.rushes, cam.sx(p.def.dir > 0 ? p.left + 18 : p.right - 18), sy + 6, { flip: p.def.dir < 0, rot: Math.sin(this.time * 1.3 + p.pond) * 0.03 });
  }
  // In the dark wood glowing mushrooms stand on the branches (art/darkwood.js): one to three on each, where the
  // branch's height puts them, so that the next branch is seen in the dark. `lamp`: not the mushrooms but their light.
  branchGlow(g, p, lamp) {
    if ((p.kind !== 'branchL' && p.kind !== 'branchR') || p.dry || p.state === 'breaking' || p.state === 'gone') return;
    const a = this.bg.woodAt(p.y);
    if (a <= 0.02) return;
    const A = this.art.darkwood, cam = this.cam, h = hash(Math.round(p.y) * 3 + 1), n = 1 + (h % 3), span = p.right - p.left - 60;
    for (let i = 0; i < n; i++) {
      const hi = hash(h + i * 17), x = p.left + 30 + (span > 0 ? (hi % 1000) / 1000 * span : 0), sx = cam.sx(x), sy = cam.sy(p.y);
      if (lamp) g.lamp(sx, sy - 12, 78, GLOW.light, 0.75 * a * (0.84 + 0.16 * Math.sin(this.time * 1.4 + (hi % 10))));
      else g.blit(A.shrooms[(hi >>> 5) % A.shrooms.length], sx, sy + 4, { alpha: a, glow: 0.5, flip: (hi & 1) > 0 });
    }
  }
  // The lantern he carries in the dark wood: it hangs from his forward hand, swings against the way he goes, and is
  // there for as long as the wood is dark where he is.
  drawHandLantern(g) {
    const pl = this.player, a = this.place.inside || this.vault || !pl.alive ? 0 : this.bg.woodAt(pl.y + pl.h * 0.5);
    if (a <= 0.02) return;
    const cam = this.cam, x = cam.sx(pl.x + pl.facing * pl.h * WOOD.hand[0]), y = cam.sy(pl.y + pl.h * WOOD.hand[1]);
    const rot = clamp(-pl.vx / 1500, -0.45, 0.45) + 0.1 * Math.sin(this.time * 5.3);
    g.halo(x - Math.sin(rot) * 24, y + 26, 54, '#ffb347', 0.3 * a, { glow: 0.6 });
    g.blit(this.art.darkwood.lantern, x, y, { rot, alpha: Math.min(1, a * 2), glow: 0.7 });
  }

  // The bubble that carries him (the treasury's rescue, the good fairy's): the power-ups' soap bubble at his size, in gold.
  drawCarried(g) {
    if (!this.player.carried) return;
    const cam = this.cam, V = this.art.vault, bx = cam.sx(this.player.x), by = cam.sy(this.player.y + this.player.h * 0.5), wob = Math.sin(this.clock * 5) * 0.03, sc = this.player.run ? 0.62 : this.player.h / PLAYER_H;      // (a squirrel's: big enough to hold it)
    g.halo(bx, by, 200 * sc, VAULT_LOOK.goldLight, 0.3, { glow: 0.4 });
    g.blit(V.bubbleFill, bx, by, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.16, tint: VAULT_LOOK.goldLight });
    g.blit(V.bubble, bx, by, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.95, glow: 0.2 });
  }
  // What he has just said (say), in a bubble by him.
  drawSaid(g) {
    if (!this.said) return;
    const cam = this.cam, q = this.said, pl = this.player, px = cam.sx(pl.x), py = cam.sy(pl.y + pl.h), half = 13 * q.text.length + 34, side = px > W / 2 ? -1 : 1;
    speech(g, q.text, clamp(px + side * 150, half, W - half), Math.max(py - 96, SAFE.top + 500), px + side * 30, py - 10, clamp(q.t / 0.22, 0, 1), clamp((q.life - q.t) / 0.2, 0, 1));      // (under a toast's row: thrown up by the good fairy's cushion he is higher in the picture than else)
  }
  // The picture inside the squirrel's hollow tree (hollow.js): the tree's inside and what is in it, the squirrel,
  // the good fairy and her bubble if she has come, what is said and what flies about; over it the dark it came out
  // of or the day it goes out into. Nothing of the tower, its weather or its light.
  drawHollow(g) {
    const cam = this.cam, sp = this.spell;
    g.layer('bg');
    sp.drawBack(g, cam, this.art, this.time);
    g.layer('world');
    sp.draw(g, cam, this.art);
    this.player.draw(g, cam, this.art);
    this.drawCarried(g);
    this.fairy.draw(g, cam, this.art, this.clock);
    this.drawSaid(g);
    this.particles.draw(g, cam);
    g.layer('light');
    const hush = Math.max(this.fairy.dim * FAIRY.hush, this.tips.dim * TIPS.hush);      // (time stands still: the good fairy's dusk)
    if (hush > 0.01) this.drawHush(g, hush);
    sp.drawOver(g);
  }

  // The winds, or the lianas.
  drawFields(g, lianas, pops) {
    for (const f of this.fields) {
      if ((f.kind === 'liana') !== lianas) continue;
      const k = pops ? this.popOf(f) : 1;
      if (k <= 0) continue;
      if (k < 1) g.mark();
      f.draw(g, this.cam, this.time, this.art);
      if (k < 1) this.drawPop(g, f, k);
    }
  }

  // `g` is the renderer facade (gfx/renderer.js); everything is drawn in
  // screen coordinates, back to front, into the layer named by g.layer().
  draw(g) {
    setScene(this.scene); useDetours(this.level.detours);
    const cam = this.cam;
    if (this.hollowed) return this.drawHollow(g);      // (in the squirrel's tree: nothing of the tower is seen)
    g.layer('bg');
    this.bg.drawBack(g, cam, this.time, this);
    g.layer('world');
    const order = { swing: 0, step: 0, gate: 1, balcony: 1, gallery: 1, ribbon: 1, bow: 1, chandelier: 1, bell: 1, tome: 1, branchL: 2, branchR: 2, willowL: 2, willowR: 2, cloud: 2, skyLantern: 2, toadL: 1, toadR: 1, stork: 3, chest: 3 };
    this.sparkles.length = 0;
    const loose = this.braidCut.loose ? this.braidCut.ly : null;      // the opening story: the braid is still coming down, and nothing hangs on it below its end
    // (what is popping into the picture, popIn: not drawn before its time, then drawn as ever and set as small as it is yet)
    const pops = this.pops;
    const visible = this.platforms.filter((p) => p.kind !== 'ground' && p.y > cam.y - (p.flight ? 360 : 120) && p.y < cam.top + (p.flight ? 220 : 120) && !(loose != null && p.def.onBraid && p.ly < loose) && !(pops && this.popOf(p) <= 0));   // a flight of stairs reaches well above and below its lowest tread
    visible.sort((a, b) => (order[a.kind] || 0) - (order[b.kind] || 0));
    this.drawFields(g, false, pops);
    for (const p of visible) { const k = pops ? this.popOf(p) : 1; if (k < 1) g.mark(); this.drawPlatform(g, p); if (k < 1) this.drawPop(g, p, k); }
    if (this.bg.wood && !this.place.inside) for (const p of visible) this.branchGlow(g, p, false);
    for (const p of visible) if (p.pond) this.drawPond(g, p);
    if (!this.place.inside) this.bg.weather.drawCaps(g, cam, pops ? visible.filter((p) => this.popOf(p) >= 1) : visible, this.time);      // rain splashes and snow lies on what one stands on
    this.drawMiddles(g, visible, pops);
    this.drawFields(g, true, pops);      // (the lianas: in front of the branch they swing past)
    for (const [x, y, a, sc] of this.sparkles) g.blit(this.art.sign.sparkle, x, y, { alpha: a, sx: sc, sy: sc, glow: 0.5 });   // the golden doors' glints, over everything one stands on
    for (const k of this.pickups) if (k.y > cam.y - 100 && k.y < cam.top + 100) { const q = pops ? this.popOf(k) : 1; if (q <= 0) continue; if (q < 1) g.mark(); k.draw(g, cam, this.art); if (q < 1) this.drawPop(g, k, q); }
    for (const e of this.enemies) { const k = pops ? this.popOf(e) : 1; if (k <= 0) continue; if (k < 1) g.mark(); e.draw(g, cam, this.art); if (k < 1) this.drawPop(g, e, k); }
    if (this.spell) this.spell.draw(g, cam, this.art);      // (the witch's bubble with the prince in it, ahead of his son)
    this.drawReach(g);
    this.player.draw(g, cam, this.art);
    this.drawHandLantern(g);
    this.drawCarried(g);
    this.fairy.draw(g, cam, this.art, this.clock);      // Lady Sparkalot, whose bubble it is when a life was lost
    this.drawSaid(g);
    this.particles.draw(g, cam);
    this.bg.drawFront(g, cam, this.time);
    this.bg.drawFrontAtmosphere(g, cam, this.time, this);
    g.layer('light');
    this.bg.drawLighting(g, cam);
    this.bg.drawVignette(g);
    this.drawDarkness(g);
    // going through a gate: the picture closes in on the prince and opens again
    const k = this.iris;
    if (k > 0) {
      const cx = clamp(cam.sx(this.player.x), 0, W), cy = clamp(cam.sy(this.player.y + this.player.h * 0.5), 0, H);
      const e = k * k * (3 - 2 * k), l = cx * e, r = W - (W - cx) * e, t = cy * e, b = H - (H - cy) * e;
      g.rect(0, 0, W, t, '#0b0a12'); g.rect(0, b, W, H - b, '#0b0a12'); g.rect(0, t, l, b - t, '#0b0a12'); g.rect(r, t, W - r, b - t, '#0b0a12');
    }
  }
}
