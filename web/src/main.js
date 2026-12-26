import { W, H, SAFE, setViewport, STORAGE_KEY, LEGACY_STORAGE_KEY, FX, CAMERA_START_Y, INTRO_FROM, INTRO_T, RESOLUTION } from './config.js';
import { buildAllArt } from './art/index.js';
import { Input } from './input.js';
import { audio, isIOS } from './audio.js';
import { music, MUSIC, MOODS, moodOf } from './music.js';
import { World } from './world.js';
import { HUD, SIGNS, signTravel, towersLayout, ENDLESS_WEATHER } from './hud.js';
import { drawTitle, drawTowers, drawCount } from './title.js';
import { clamp, easeOutBack, easeInOutCubic, easeOutCubic } from './util.js';
import { createRenderer, PRESETS } from './gfx/renderer.js';
import { Settings } from './settings.js';
import { Stats, statsLayout } from './stats.js';
import { GameCenter } from './gamecenter.js';
import { devParams, startAt, startStage, startTower, spawnNear, forceLen, devLabel } from './dev.js';
import { platform } from './platform.js';
import { PLACES } from './places.js';
import { STAGES, TOWERS, towerHeight } from './stages.js';
import { Story, STORY } from './story.js';
import { Finale } from './finale.js';
import { Origin } from './origin.js';
import { Controls } from './controls.js';
import { Perf, RES } from './perf.js';
import { CLIMBERS } from './player.js';
import { ROOM } from './rooms.js';
import { VISITS } from './level.js';
import { FIGURES } from './figures.js';
import { splash } from './splash.js';
import { TIPS } from './tips.js';
import { loadBuild } from './build.js';

// Sir Bouncealot - browser port of the SpriteKit prototype (which was called Rapunzel).
// Logical resolution is fixed at 768 x 1364 (portrait phone); CSS scales the
// canvas to the viewport while keeping that aspect ratio. Rendering is WebGL
// through PixiJS (see src/gfx/), which makes the bloom and CRT passes possible.

const SIGN_HEARD = { title: 1, towers: 1, stats: 1 };      // the modes whose sign is heard coming down (audio.js sign; the round's end has its tune)
export const FX_LABELS = { full: 'glow and scan lines', bloom: 'glow', lines: 'scan lines', off: 'off' };

class Game {
  constructor(canvas, gfx, art) {
    this.canvas = canvas;
    this.gfx = gfx;
    this.art = art;
    this.input = new Input(canvas);
    this.input.anyInteraction = () => audio.unlock();
    // In the app the shell lets sound start without a tap (ios/App/GameViewController.swift), and there the opening
    // story is told at every start: its sounds are to be there from its first second. (A browser allows no sound
    // before a gesture; the phone's silent switch still mutes the app.)
    if (platform.isNative) audio.unlock();
    this.hud = new HUD(this);
    this.world = new World(this);
    this.stats = new Stats(this);      // what was done in all the rounds, counted and kept; and its screen (stats.js)
    this.gc = new GameCenter(this);    // the leaderboards and achievements, in the app (gamecenter.js; nothing in a browser)
    // intro -> title -> towers -> countdown -> playing -> paused | gameover; MENU leads back to 'towers', the
    // screen behind PLAY: a sign as high as the screen with nothing of the game behind it, where every round is
    // begun (title.js drawTowers: the endless climb's, or, on a visit that asks for the towers, theirs, which
    // gave it its name; an endless climb chosen by a helper goes from the title to the countdown). 'scene': a
    // tower's finale is shown (finale.js). 'stats': the stats' screen, from the title and back to it. 'controls':
    // the scene in which the controls are chosen and tried (controls.js), once on a device, before the title.
    this.mode = 'title';
    this.intro = null;      // { from, dur, t, ease } while the camera rides down to the lawn
    this.story = null;      // the opening story while it is told instead of that ride (story.js)
    this.scene = null;      // a tower's finale while it is shown (finale.js), or how it began (origin.js)
    this.seenFinale = false; // one has been shown since the game was opened (the next offers "tap to skip")
    this.topDue = false;    // he has landed on Rapunzel's balcony in this step (world.onTop): the finale follows
    this.plainCount = false; // the countdown that runs is a next tower's: no title sign is pulled up over it
    this.seenStory = false; // it has been told on this device (Rapunzel on the title sign tells it again)
    this.storyAt = 0;       // when it was last told (ms; 0: a save from before this was kept)
    this.tellStory = false; // the next intro tells it
    this.seenOrigin = false; // how it began has been told on this device (origin.js): a first start tells it
    this.controls = null;    // the scene in which the controls are chosen and tried, while it is shown (controls.js)
    this.asked = false;      // this device has been asked how it wants to steer (that scene's DONE)
    this.learned = false;    // all there is to be taught has been passed on this device (the first tower's lessons, lessons.js, or a first climb's hints, tips.js): nothing is said any more
    this.taught = {};        // which of a first climb's hints have been passed on this device (tips.js: kind: 1)
    this.shown = {};         // (and on a visit that asks for them, ?tutorial=1: this visit's own, kept nowhere)
    this.modeT = 0;
    // What startRound() plays: the mode ('stages': the tower in stages, in and out through its doors, stages.js;
    // 'endless': one place all the way up) and, for the endless game, where (places.js); a tower with its seed later.
    this.round = { mode: 'endless', place: 'outside', who: 'prince' };      // (who: who climbs, player.js FIGURES)
    // The towers (stages.js; docs/plans/towers.md): the highest one he may climb (the first is 1: one more with every
    // tower climbed) and, for each, how high he has been in it (m; its height once he has climbed it), the stars he
    // has for it (climbed: 1 for reaching Rapunzel, 2 without losing a life, 3 without a hit either), his best time
    // up it (s) and the most suns he took from it, which are kept; and the one PLAY climbs, the choice on the
    // towers' screen among those (the highest, until he chooses another).
    this.towers = { open: 1, best: [], stars: [], time: [], suns: [] };
    this.pick = 1;
    // The endless climb, which is the game (since 2026-12-08 the towers are out of the menu, stages.js TOWERS: they
    // are for a visit that asks for them, ?stages=1, ?tower=, ?stage=, the key T). What the screen behind PLAY
    // sets up of it: the weather it is climbed in ('auto': as it comes), which is kept. It always starts on the
    // lawn (where it starts was a choice until 2026-12-05; a best height from a start inside is kept and not
    // shown), and its doors are always open, a room behind each (flow.js `visit`; a choice until 2026-12-08: a
    // save that had them shut has them open). `endlessOn`: with the towers in the menu, the switch stands on it
    // (kept then; with them out of it, always: a save that chose the towers comes up with the endless climb).
    // `direct`: this visit's round was chosen by a helper or a key (?place=, ?at=, ?spawn=, O, I), for trying
    // things out: PLAY begins it at once, and nothing of the screen's choices is in it.
    this.endless = { weather: 'auto' };
    this.endlessOn = true;
    this.direct = false;
    this.fromTowers = false; // PLAY was pressed on the towers' screen: its sign is the one pulled up over the countdown
    // a best height per climb for each of them (`best` is the one of the climb and the climber chosen), and `tops`: how
    // often he has reached Rapunzel in one endless climb at the most (flow.js `top`; keepTops)
    this.allBests = { prince: { outside: 0, inside: 0, stages: 0, tops: 0 }, lord: { outside: 0, inside: 0, stages: 0, tops: 0 } };
    this.bestBeaten = false;  // this round has already beaten it (in stages it is kept at every door)
    this.isNewBest = false;
    this.noticeText = '';
    this.noticeT = 0;
    this.iosSoundHintShown = false;
    this.settings = new Settings(this);      // steering, effects, sound in silent mode, haptics (settings.js)
    this.fxForced = false;    // ?fx= has set the effects for this visit: the settings leave them alone
    this.dev = devParams();
    // The drawing resolution (pixels of the backing store per logical pixel: RESOLUTION unless ?res=1.5 asks for
    // another; null, ?res=screen: the screen's own) and the performance readout, ?perf=1 (perf.js).
    const res = this.dev.res;
    this.resScale = res === 'screen' || res === '0' ? null : RES.includes(+res) && +res > 0 ? +res : RESOLUTION;
    this.hardPixels = this.dev.px === 'hard';
    this.gfx.letters = this.dev.letters !== '0';      // ?letters=0: every text painted by the browser, as before the letter sheets (to compare)
    this.perf = new Perf(this);
    this.perf.on = this.dev.perf === '1';
    window.__perf = () => this.perf.summary();
    if (this.dev.len) { forceLen(this.world, this.dev.len); this.world.reset(); }   // regenerate with the forced class
    if (this.dev.veil != null && this.dev.veil !== '' && isFinite(+this.dev.veil)) this.world.bg.towerVeil.alpha = Math.max(0, Math.min(0.9, +this.dev.veil));   // ?veil= for this visit
    if (this.dev.wall) this.world.bg.forceRecipe(this.dev.wall);                      // ?wall= for this visit
    if (this.dev.weather) this.world.forceWeather = this.dev.weather;                 // ?weather= for this visit
    if (this.dev.season) this.world.season = this.dev.season;                         // ?season=winter|summer for this visit
    if (this.dev.storm != null && this.dev.storm !== '' && isFinite(+this.dev.storm)) {      // ?storm=8: the endless tower's first storm after 8 s
      this.world.stormFirst = Math.max(0, +this.dev.storm);
      this.world.stormClock.dur = this.world.stormFirst;      // (the round under way too: ?at= starts in it)
    }
    this.world.gusts = true;                                                          // a storm's gusts lean on the prince (weather.js)
    this.loadSave();
    loadBuild();      // which build this is, for the title's foot (build.js; it comes when it comes)
    if (this.dev.tower) this.pick = this.dev.tower;                                   // ?tower=3 for this visit
    if (this.dev.tutorial === '1' && this.dev.stages === '1') this.pick = 1;          // ?stages=1&tutorial=1 for this visit: the first tower, its lessons spoken
    if (PLACES[this.dev.place]) this.round.place = this.dev.place;                    // ?place= for this visit
    if (ROOM[this.dev.room]) { this.world.level.forceRoom = this.dev.room; this.round.place = 'inside'; }      // ?room= for this visit: inside, and every height is that room
    if (FIGURES[this.dev.figure]) this.world.level.forceFigure = this.dev.figure;      // ?figure=crows for this visit: every passage laid by hand is that one (figures.js), with ?at= the first at once
    if (VISITS[this.dev.visit]) this.world.level.forceVisit = this.dev.visit;         // ?visit=library for this visit: that room is behind every door of the endless tower (flow.js `visit`)
    if (CLIMBERS.includes(this.dev.who)) this.round.who = this.dev.who;               // ?who= for this visit
    // What is climbed is the endless tower. ?stages=1 asks for the towers on this visit (they are out of the menu,
    // stages.js TOWERS), ?stage=3 starts at that stage, ?tower=3 at that tower's foot; the helpers that put something
    // into the endless tower (?place=, ?at=, ?spawn=, ?stages=0) mean it as it comes, begun from the title at once.
    // (?tutorial=1 is the endless tower too, with a first climb's hints, tips.js)
    if (this.dev.stages === '1' || this.dev.stage || this.dev.tower) this.round.mode = 'stages';
    else if (this.dev.stages === '0' || this.dev.place || this.dev.at || this.dev.spawn || ROOM[this.dev.room] || VISITS[this.dev.visit] || this.dev.tutorial === '1') { this.round.mode = 'endless'; this.direct = true; }
    else this.round = { ...this.round, mode: this.endlessOn && this.endlessOpen ? 'endless' : 'stages', place: 'outside' };      // (the towers only where they are in the menu and its switch was left on them)
    this.route = { ...STAGES };
    if (this.dev.lives === 'inf') this.route.lives = Infinity;                                                       // ?lives=5 (or inf) for this visit
    else if (this.dev.lives && isFinite(+this.dev.lives)) this.route.lives = Math.max(1, Math.floor(+this.dev.lives));
    if (this.dev.lives) this.world.endlessLives = this.world.lives = this.route.lives;                               // (the endless climb's too, and the one that is already set up: ?lives=1 is a climb without the good fairy)
    // The opening story, where the title's world is the outside of the tower: the first time on a device, and
    // after that when a start is due one (story.js STORY.again: in the app every start, in a browser none).
    // ?story=1 tells it on this visit, ?story=0 does not.
    const hours = platform.isNative ? STORY.again.app : STORY.again.web;
    const due = !this.seenStory || hours === 0 || Date.now() - this.storyAt >= hours * 3600e3;
    this.tellStory = this.dev.story === '1' || (this.dev.story !== '0' && due && this.climb !== 'inside' && this.dev.tutorial === '');      // (a visit for the lessons begins with them)
    // How it began (origin.js), the story behind the game: before everything else the first time the game is
    // started on a device, in place of the opening story (it ends as that one does: the braid comes down, and the
    // title follows; the opening story is told at the start after it). Not on a visit that begins somewhere else
    // (a helper, ?story=): ?origin=1 tells it on this visit, ?origin=0 does not.
    const plain = !this.direct && !this.dev.stage && !this.dev.tower && !this.dev.scene && this.dev.story === '' && this.dev.tutorial === '' && this.dev.controls === '';
    this.tellOrigin = this.dev.origin === '1' || (this.dev.origin !== '0' && plain && !this.seenOrigin);
    // How he wants to steer (controls.js): a device with a touch screen is asked once, in a scene where each way
    // can be tried, at a plain start (nothing after the `?`) before the title: after how it began on a first
    // start, before the ride down on a device that has been started before. With keys there is nothing to choose.
    // ?controls=1 shows the scene on this visit, whatever the device.
    this.askControls = this.dev.controls === '1' || (this.dev.plain && !this.asked && (this.input.isTouch || platform.isNative));
    this.world.onStage = () => this.keepBest();
    this.world.onRetry = () => this.keepBest();
    this.world.onFairy = () => this.keepBest();      // (the good fairy has brought him back)
    this.world.onTop = () => { this.topDue = true; this.keepTops(); };
    // the lessons are passed: they are not said again, not on a later visit and not after a fall in this round
    this.world.onLessons = () => { if (!this.learned) { this.learned = true; this.save(); } this.world.teach = this.teaching; };
    // a hint of a first climb is passed: kept, and with the last of them the device has learned all there is
    this.world.onTip = (kind, left) => { if (this.dev.tutorial === '1') return; if (!left) this.learned = true; this.save(); };
    this.stats.forVisit(this.dev);
    this.stats.load();
    this.stats.watch(this.world);
    this.gc.watch(this.world);
    this.gc.start();      // (signed in to Game Center: what is kept is sent, and his best from its boards taken)
    if (this.staged || !this.direct || this.round.place !== this.world.placeName || this.round.who !== this.world.who) this.resetWorld();      // (the endless climb as it was set up, too)
    // ?fx=off|bloom|lines|full forces the effects for this visit; otherwise they are the player's settings.
    const param = new URLSearchParams(location.search).get('fx');
    if (PRESETS.includes(param)) { this.fxForced = true; this.gfx.setPreset(param); }
    this.input.onTilt = (ok) => { if (!ok) this.settings.tiltRefused(); };      // (said on the settings' sign, or under the controls' scene's)
    this.settings.apply();
    this.last = performance.now();
    this.dt = 0;
    this.STEP = 1 / 120;      // longest physics step: a frame is split into equal steps no longer than this
    this.MAX_STEPS = 8;       // slower than that the game runs in slow motion rather than spiralling
    this.frameErrors = 0;
    this.halted = false;
    this.setupDpr();
    window.addEventListener('resize', () => this.setupDpr());
    // a mobile browser's toolbars collapsing, or the safe-area insets arriving late
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this.setupDpr());
    // Pause when the page goes away. The native shell also calls this when the
    // app resigns active (Control Centre, a call, the lock screen), which a
    // WKWebView does not report as visibilitychange.
    const hide = () => {
      if (this.mode === 'playing') this.setMode('paused');
      else if (this.mode === 'countdown') this.toTitle();
    };
    document.addEventListener('visibilitychange', () => { this.perf.skip = 3; if (document.hidden) hide(); });      // (the frame after a pause is not the game's)
    platform.onPause(() => { this.perf.skip = 3; hide(); });
    // the dev teleport goes straight to the title; everyone else rides down to the lawn first
    // (?scene=finale shows a tower's finale by itself: &tower=2 another tower's, &top=300 its top at another height)
    if (this.dev.scene === 'finale') { this.round.mode = 'stages'; this.showFinale({ tower: this.dev.tower || 1, at: this.dev.top, trick: this.dev.trick, stars: 3 }); }
    else if (this.dev.scene === 'origin' || this.tellOrigin) { this.tellStory = false; this.showOrigin(); }      // (how it began, origin.js: a first start, or ?scene=origin; the controls are asked after it)
    else {
      const first = (this.dev.at || this.dev.spawn || this.dev.stage) && this.dev.story !== '1' ? 'title' : 'intro';
      if (this.askControls) this.showControls(this.dev.controls === '1' && this.dev.story !== '1' ? 'title' : first);      // (how he wants to steer, controls.js; a visit that asks for the scene has the title after it at once)
      else this.setMode(first);
    }
    requestAnimationFrame((t) => this.frame(t));
  }

  get muted() { return audio.muted; }
  // What the music plays now (music.js; asked in every frame): on the signs its quiet arrangement, in a round the
  // one of where he is and what is about, and none while a round is counted in and in a scene (a story and a
  // finale have their own sounds). At a round's end none until its tune is over, then the summary's plain piece.
  // A pause holds it. ?music=0 for a visit: none; ?music=inside: a round is played in that mood wherever he is.
  get tune() {
    if (this.dev.music === '0') return null;
    switch (this.mode) {
      case 'title': case 'towers': case 'stats': case 'controls': return 'sign';
      case 'intro': return this.story ? null : 'sign';
      case 'gameover': return this.modeT > MUSIC.after ? 'over' : null;
      case 'paused': return 'hold';
      case 'playing': { const mood = moodOf(this.world); return MOODS[mood] && MOODS[this.dev.music] ? this.dev.music : mood; }
      default: return null;
    }
  }
  get staged() { return this.round.mode === 'stages'; }
  get climb() { return this.staged ? 'stages' : this.round.place; }      // what is climbed: the towers, or (for trying things out) the endless tower in one place
  get who() { return this.round.who || 'prince'; }                      // who climbs
  get bests() { return this.allBests[this.who]; }
  // The tower he is in (in a round), or the one chosen on the title; and the best height: in the towers that
  // tower's, in an endless climb that climb's.
  // Whether the first tower's lessons say what to do (lessons.js): until they have been passed once on this
  // device; ?tutorial=1 has them say it on this visit, ?tutorial=0 not.
  get teaching() { return this.dev.tutorial === '1' || (this.dev.tutorial !== '0' && !this.learned); }
  // Whether a first climb's hints are given (tips.js): on a plain start (nothing after the `?`: no helper's
  // visit, and no check, is stopped by one) until they have been passed on this device; ?tutorial=1 gives them
  // all on this visit, whatever has been passed.
  get tipping() { return this.dev.tutorial === '1' || (this.dev.plain && !this.learned); }
  get hinted() { return this.dev.tutorial === '1' ? this.shown : this.taught; }      // the record they are kept in
  get endlessOpen() { return true; }      // the endless climb is open from the start (it waited for the second tower before 2026-12-01)
  get towerNow() { const st = this.world.route && this.world.level.stage; return st ? st.tower + 1 : this.pick; }
  get best() { return (this.staged ? this.towers.best[this.towerNow - 1] : this.bests[this.round.place]) || 0; }
  set best(v) { if (this.staged) this.towers.best[this.towerNow - 1] = v; else this.bests[this.round.place] = v; }
  // The title's choice of a tower: one he may climb. Its lawn is behind the sign at once.
  setPick(n) {
    if (!this.staged) return;
    if (n > this.towers.open) { audio.boostEmpty(); return; }      // (not yet)
    n = Math.max(1, n);
    if (n === this.pick) return;
    this.pick = n;
    this.resetWorld();
    audio.pick(n);
  }
  // He has landed on Rapunzel's balcony: the tower is climbed, the next one is his to climb. What the climb was
  // like is its stars (one for reaching her, a second if it cost no life, a third if it cost no heart either); the
  // best of each is kept. Returns the stars of this climb.
  climbed(tower) {
    const T = this.towers, i = tower - 1, y = this.world.towerTally();
    const stars = 1 + (y.lives === 0 ? 1 : 0) + (y.lives === 0 && y.hurts === 0 ? 1 : 0), time = Math.max(1, Math.round(y.time));
    T.best[i] = towerHeight(this.route, i);
    T.stars[i] = Math.max(T.stars[i] || 0, stars);
    T.time[i] = T.time[i] ? Math.min(T.time[i], time) : time;
    T.suns[i] = Math.max(T.suns[i] || 0, y.suns);
    T.open = Math.max(T.open, tower + 1);
    this.pick = tower + 1;
    this.save();
    return stars;
  }

  // A fresh world for the round chosen: in stages the route says where it begins.
  resetWorld(seed) {
    this.stats.end(this.world);      // (the round that was is over: what it got up and collected is counted)
    // (an endless climb as the screen behind PLAY set it up: its weather; its doors are open)
    const E = !this.staged && !this.direct ? this.endless : null;
    this.world.level.gates = true;
    this.world.forceWeather = this.dev.weather || (E && E.weather !== 'auto' ? E.weather : null);
    this.world.who = this.who;
    this.world.teach = this.teaching;
    this.world.taught = this.tipping ? this.hinted : null;
    this.world.route = this.staged ? this.route : null;
    this.world.reset(seed, this.round.place);
    if (this.staged && this.pick > 1 && !this.dev.scene) startTower(this.world, this.pick);      // at the foot of the tower chosen
  }

  // The switch on the screen behind PLAY, while the towers are in the menu (stages.js TOWERS; they are not): the
  // towers, or the endless climb with the choice made there.
  setTab(name) {
    if (!TOWERS.menu || (!this.direct && (name === 'endless') === !this.staged)) return;
    this.direct = false;
    this.endlessOn = name === 'endless';
    this.round = this.endlessOn ? { ...this.round, mode: 'endless', place: 'outside' } : { ...this.round, mode: 'stages' };
    this.resetWorld();
    this.save();
    audio.click();
  }
  // The endless climb's choice: { weather }.
  setEndless(change) {
    const E = this.endless, was = E.weather;
    if (ENDLESS_WEATHER.includes(change.weather)) E.weather = change.weather;
    if (E.weather === was) return;
    if (!this.staged && !this.direct) this.resetWorld();
    this.save();
    audio.click();
  }
  // What is climbed, for trying things out (the keys T, O and I): the towers, or the endless tower outside or
  // inside as it comes, begun from the title at once; for the visit and not kept.
  setClimb(name) {
    if (name === this.climb || (name !== 'stages' && !PLACES[name])) return;
    this.direct = name !== 'stages';
    this.round = name === 'stages' ? { ...this.round, mode: 'stages' } : { ...this.round, mode: 'endless', place: name };
    this.resetWorld();
    this.world.hop();
    this.save();
    audio.click();
  }
  // Who climbs, the prince or Lord Springalot. Nothing on the title chooses any more (the key C does, for trying
  // things out, and ?who=); it is for the visit and not kept.
  setWho(name) {
    if (name === this.who || !CLIMBERS.includes(name)) return;
    this.round = { ...this.round, who: name };
    this.resetWorld();
    this.world.hop();
    this.save();
    audio.click();
  }
  get fxLabel() { return FX_LABELS[this.gfx.preset] || this.gfx.preset; }

  notice(text, seconds = 3.5) { this.noticeText = text; this.noticeT = seconds; }

  // iOS mutes Web Audio with the ring/silent switch; tell the player once.
  maybeIosSoundHint() {
    if (!isIOS || audio.muted || this.iosSoundHintShown || (platform.isNative && audio.throughSilent)) return;
    this.iosSoundHintShown = true;
    this.notice('No sound? Flip the ring/silent switch on the side of the phone', 4.5);
  }

  loadSave() {
    try {
      const s = JSON.parse(platform.storage.get(STORAGE_KEY) || platform.storage.get(LEGACY_STORAGE_KEY) || '{}');
      this.allBests = { prince: { outside: s.best || 0, inside: s.bestInside || 0, stages: s.bestStages || 0, tops: +s.tops || 0, way: +s.way || +s.tops || 0 }, lord: { outside: +(s.lord && s.lord.best) || 0, inside: +(s.lord && s.lord.bestInside) || 0, stages: +(s.lord && s.lord.bestStages) || 0, tops: +(s.lord && s.lord.tops) || 0, way: +(s.lord && (s.lord.way || s.lord.tops)) || 0 } };
      // (what a save from before the towers chose to climb, and who, is not read: the title offers the towers and
      // the prince; nor its best height in the twenty stages, which no tower's is)
      const tw = s.tw || {}, list = (a) => (Array.isArray(a) ? a.map((v) => +v || 0) : []);
      this.towers = { open: Math.max(1, Math.floor(+tw.n || 1)), best: list(tw.b), stars: list(tw.s), time: list(tw.t), suns: list(tw.u) };
      this.pick = this.towers.open;
      const en = s.en || {};
      this.endless = { weather: ENDLESS_WEATHER.includes(en.w) ? en.w : 'auto' };      // (a start inside that was kept, `p`, and doors that were shut, `g`, are not read any more)
      this.endlessOn = !TOWERS.menu || en.on !== 0;      // (with the towers in the menu, 0: the towers were chosen; nothing kept: the endless climb)
      this.seenStory = !!s.story;
      this.storyAt = +s.storyAt || 0;
      this.seenOrigin = !!s.origin;
      this.asked = !!s.ctl;
      this.learned = !!s.learned || this.towers.open > 1;      // (who has climbed the first tower needs no lesson)
      for (const k of String(s.tips || '').split(',')) if (TIPS.kinds.includes(k)) this.taught[k] = 1;
      // (An effects preset from before the settings, `fx` or `fxPick`, is not read: the effects are off until
      // they are switched on there.)
      this.settings.load(s.set);
    } catch (_) { this.allBests = { prince: { outside: 0, inside: 0, stages: 0, tops: 0 }, lord: { outside: 0, inside: 0, stages: 0, tops: 0 } }; }
  }
  save() {
    const P = this.allBests.prince, L = this.allBests.lord, lord = L.outside || L.inside || L.stages ? { best: L.outside || undefined, bestInside: L.inside || undefined, bestStages: L.stages || undefined, tops: L.tops || undefined, way: L.way || undefined } : undefined;
    try { platform.storage.set(STORAGE_KEY, JSON.stringify({ best: P.outside, bestInside: P.inside || undefined, bestStages: P.stages || undefined, tops: P.tops || undefined, way: P.way || undefined, lord, tw: this.towers.open > 1 || this.towers.best.length ? { n: this.towers.open, b: this.towers.best, s: this.towers.stars, t: this.towers.time, u: this.towers.suns } : undefined, en: this.endlessOpen ? { on: TOWERS.menu ? (this.endlessOn ? 1 : 0) : undefined, w: this.endless.weather } : undefined, story: this.seenStory ? 1 : undefined, storyAt: this.storyAt || undefined, origin: this.seenOrigin ? 1 : undefined, ctl: this.asked ? 1 : undefined, learned: this.learned ? 1 : undefined, tips: (!this.learned && Object.keys(this.taught).join(',')) || undefined, set: this.settings.toSave() })); } catch (_) { /* ignore */ }
  }
  recordBest() {
    this.isNewBest = this.world.heightM > this.best || this.bestBeaten;
    if (this.world.heightM > this.best) { this.best = this.world.heightM; this.save(); }
    this.gc.end();      // (Game Center: the round's scores, and what it has earned)
  }
  // In stages a round can go on for a long time: the best height is kept at every door and every time he goes on from one.
  keepBest() {
    if (this.world.heightM <= this.best) return;
    this.best = this.world.heightM; this.bestBeaten = true; this.save();
  }
  // He has landed on Rapunzel's balcony on the way up the endless tower (flow.js `top`): how often in one climb at
  // the most is kept beside the best height, and the towers' screen shows it. (A visit with a helper that makes
  // the round another one keeps none, as the stats count nothing then: ?at=600&reached=3.)
  // (`way`: how many of her balconies on the way that was, for the picture's stars: one that ends a spell of the
  // witch's, spells.js, is reached too and is none of those. A save from before the spells has the one number.)
  keepTops() {
    const w = this.world, B = this.bests;
    if (w.route || !this.stats.on || (w.tops <= (B.tops || 0) && w.topsWay <= (B.way || 0))) return;
    B.tops = Math.max(B.tops || 0, w.tops); B.way = Math.max(B.way || 0, w.topsWay); this.save();
  }

  // The F key: the four combinations of the two effects, one after the other.
  cycleFx() {
    const next = PRESETS[(PRESETS.indexOf(this.gfx.preset) + 1) % PRESETS.length], v = this.settings.v;
    v.glow = next === 'bloom' || next === 'full'; v.lines = next === 'lines' || next === 'full';
    this.fxForced = false;
    this.settings.apply();
    this.save();
    audio.click();
    this.notice(`Effects: ${this.fxLabel}`, 1.6);
  }

  // The backing store has `resScale` pixels to a logical pixel (RESOLUTION: pixel art loses nothing at whole art
  // pixels, and the screen scales the picture up), or the screen's own where that is fewer or `resScale` is null:
  // then it matches the CSS size in device pixels and nothing is resampled. All drawing stays in logical
  // coordinates, 768 wide and as tall as the screen's shape asks for.
  setupDpr() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const rect = measureViewport(this.canvas);
    const cssW = rect.width || W;
    const scale = (cssW * dpr) / W;
    this.gfx.resize(this.resScale ? Math.min(scale, this.resScale) : scale);
    // (how the screen scales a smaller picture up: smoothly, as a browser does, or with hard pixels: ?px=hard)
    const hard = this.hardPixels ? 'pixelated' : '';
    if (this.canvas.style.imageRendering !== hard) this.canvas.style.imageRendering = hard;
  }

  setMode(m) {
    this.stats.keep(this.world);    // (a pause, the round's end, a tower climbed: the stats are written)
    this.cameFrom = this.mode;      // (the sign of the screen left behind is pulled up while the new one's comes down)
    this.mode = m; this.modeT = 0;
    this.world.audio = audio;       // (the opening story has the lawn's world silent while it is far above it: story.js)
    if (SIGN_HEARD[m] && this.cameFrom !== m) audio.sign();      // its sign comes down
    if (m === 'title' || m === 'intro') this.world.hop();
    if (m === 'intro') this.startIntro();
  }

  // A tower's finale (finale.js): he has reached Rapunzel's balcony, the witch makes the tower grow, and the
  // scene ends on the lawn of the next one. In a round (`live`) it takes the round's own world over where he
  // landed, and the next tower's countdown follows; ?scene=finale shows it by itself, and the title follows.
  showFinale(opts) {
    this.intro = null; this.story = null;
    this.world.audio = audio;      // (a story cut short had its world silent: story.js)
    this.scene = new Finale(this, opts);
    this.mode = 'scene'; this.modeT = 0;
  }
  // How it began (origin.js): the story behind the game, on a lawn of its own. A first start tells it, and the
  // title's STORY board tells it again. The title follows.
  showOrigin() {
    this.intro = null; this.story = null;
    this.world.audio = audio;
    this.scene = new Origin(this);
    if (!this.seenOrigin) { this.seenOrigin = true; this.save(); }
    this.mode = 'scene'; this.modeT = 0;
  }
  // The controls, chosen and tried (controls.js): a scene on a lawn of its own, shown once to a device with a
  // touch screen, at a start; TRY THEM OUT on the settings' sign shows it again. `after`: the mode that follows.
  showControls(after = 'title') {
    this.askControls = false;
    this.intro = null; this.story = null;
    this.world.audio = audio;
    this.settings.open = false;
    this.controls = new Controls(this);
    this.afterControls = after;
    this.mode = 'controls'; this.modeT = 0;
    audio.sign();
  }
  // Its DONE: the device has been asked (a visit that asked for the scene, ?controls=1, keeps nothing of that).
  controlsAsked() { if (!this.asked && this.dev.controls !== '1') { this.asked = true; this.save(); } }
  endControls() {
    this.controls = null;
    this.hud.hint = { kind: null, a: 0, t: 0 };      // (its pictures are the lessons': none is left over for a round)
    this.setMode(this.afterControls || 'title');
  }
  endFinale() {
    const live = this.scene.live, again = this.scene.again;
    this.scene = null;
    if (!live) { if (this.askControls) this.showControls('title'); else this.setMode('title'); return; }      // (after how it began on a first start: how he wants to steer)
    if (again) { this.setMode('playing'); return; }      // (a top on the way, in the endless tower: he is on the floor under it and the round goes on)
    // the next tower: "3" now, "2" and "1" on his next landings, as a round begins
    this.plainCount = true;
    this.world.countdown();
    this.setMode('countdown');
  }

  // The ride down: the camera is drawn INTRO_FROM px above the lawn and eases
  // down over INTRO_T s while the world already runs on the lawn (the lift is
  // applied in draw() only, so nothing is generated or culled for it; the
  // rows it passes are made once here). A tap shortens the rest to half a second.
  startIntro() {
    this.world.level.generateUpTo(CAMERA_START_Y + INTRO_FROM + H + 900);
    if (this.tellStory && !this.world.place.inside) {
      // the opening story instead of the plain ride (it ends on the same picture)
      this.tellStory = false;
      this.intro = null;
      this.story = new Story(this);
      this.seenStory = true; this.storyAt = Date.now();
      this.save();
      return;
    }
    this.story = null;
    this.intro = { from: INTRO_FROM, dur: INTRO_T, t: 0, ease: easeInOutCubic };
  }
  introLift() { const i = this.intro; return i ? i.from * (1 - i.ease(clamp(i.t / i.dur, 0, 1))) : 0; }
  skipIntro() {
    const i = this.intro;
    if (!i || i.t > i.dur - 0.5) return;
    this.intro = { from: this.introLift(), dur: 0.5, t: 0, ease: easeOutCubic };
  }

  // The one way into a round. `config` names the mode (endless now; a tower
  // with its seed later, once there is a selection screen). The prince is on
  // the lawn, hopping; the countdown runs on his next landings.
  startRound(config = this.round) {
    this.round = config;
    this.bestBeaten = false;
    this.plainCount = false; this.topDue = false;
    this.fromTowers = this.mode === 'towers';
    if (this.world.started || !!this.world.route !== this.staged || (!this.staged && this.world.placeName !== config.place) || this.world.who !== this.who) this.resetWorld(config.seed);
    else this.world.hints(this.tipping ? this.hinted : null);      // (the title's own world is the round's: the hints are said in it too)
    if (this.staged && this.dev.stage) {
      // the dev start at a stage skips the countdown, like the teleport below
      startStage(this.world, this.dev.stage - 1);
      this.world.start();
      this.beginPlaying();
      return;
    }
    if (this.dev.at) {
      // the dev teleport skips the countdown; it needs the fresh lawn state first
      startAt(this.world, this.dev.at, this.dev.spawn, true);
      if (this.dev.reached) this.world.tops = this.dev.reached;      // (?at=240&reached=3: he has reached Rapunzel three times in this climb already, and the witch is as angry)
      this.world.start();
      this.beginPlaying();
      return;
    }
    audio.click();
    this.world.countdown();
    this.setMode('countdown');
  }

  // The round is live: world.start() has run (the GO landing or the dev path).
  beginPlaying() {
    this.fromTowers = false;
    this.stats.begin(this.world);
    this.perf.roundStart();
    if (this.dev.spawn) spawnNear(this.world, this.dev.spawn);
    this.maybeIosSoundHint();
    this.setMode('playing');
  }

  // Out of a round: to the title, or (`hub`: MENU on the pause's and the game over's sign) to the screen behind
  // PLAY, which is where a round is begun from and where one sees how far he came.
  toTitle(hub = false) {
    if (this.mode === 'paused' || (this.mode === 'countdown' && this.plainCount)) this.recordBest();      // (a round was under way)
    this.plainCount = false;
    this.resetWorld();
    this.setMode(hub && (this.staged || !this.direct) ? 'towers' : 'title');
  }
  // PLAY on the title: the screen behind it, where he sees how far he is (and chooses the weather), and from
  // there the round. (A start at a stage, and an endless climb chosen by a helper or a key, are for trying
  // things out: they begin at once.)
  play() {
    if (this.dev.stage || this.direct) this.startRound(); else { this.setMode('towers'); audio.click(); }
  }

  frame(now) {
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.25) dt = 0.25;        // tab was hidden: don't fast-forward
    if (dt < 0) dt = 0;
    this.dt = dt;
    // A thrown error must not end the loop: the frame is abandoned, the next
    // one runs, and only a persistent error stops the game with a message
    // instead of a frozen picture.
    try {
      const t0 = performance.now();
      this.input.poll(dt);
      this.update(dt);
      music.play(this.tune);
      const t1 = performance.now();
      this.draw();
      this.perf.frame(now - this.perfLast, t1 - t0, performance.now() - t1);
      this.perfLast = now;
      this.frameErrors = 0;
    } catch (err) {
      this.onFrameError(err);
    } finally {
      this.input.endFrame();
    }
    if (!this.halted) requestAnimationFrame((t) => this.frame(t));
  }

  onFrameError(err) {
    console.error('frame failed', err);
    this.frameErrors++;
    if (this.frameErrors < 3) { this.notice('Something went wrong, carrying on', 2); return; }
    this.halted = true;
    showFallback(`Sir Bouncealot hit an error and stopped: ${err && err.message ? err.message : err}. Reload the page to play again.`);
  }

  // Semi-fixed step: the frame's time is split into equal steps no longer
  // than STEP, so the simulation advances exactly once per display refresh
  // at any rate (no skipped or doubled frames at 90 or 144 Hz, no tap lost in
  // a frame without a step) while every step stays short enough for stable
  // collisions at high speeds. The lawn phases use it too, so a countdown
  // landing is as exact as a bounce in the round.
  stepWorld(dt) {
    if (dt <= 0) return;
    let n = Math.ceil(dt / this.STEP);
    if (n > this.MAX_STEPS) { n = this.MAX_STEPS; dt = n * this.STEP; }
    const h = dt / n;
    for (let i = 0; i < n; i++) this.world.update(h);
  }

  update(dt) {
    this.modeT += dt;
    const input = this.input;
    this.hud.layout(this.mode);
    if (this.perf.on) {      // a tap on the readout's numbers: the next resolution; on its graph: smooth or hard pixels
      input.buttonZones.push(this.perf.zone, this.perf.zonePixels);
      if (input.consumeButton('perf')) this.perf.nextRes();
      if (input.consumeButton('perfpx')) this.perf.nextPixels();
    }
    if (this.noticeT > 0) this.noticeT -= dt;
    if (input.consumeMute() || input.consumeButton('sound')) {
      audio.unlock();
      const muted = audio.toggleMute();
      audio.click();
      if (!muted) this.maybeIosSoundHint();
    }
    if (input.consumeFx()) this.cycleFx();
    const tapOutsideButtons = () => input.consumeTap() && !input.taps.some((t) => input.zoneAt(t.x, t.y));

    switch (this.mode) {
      case 'intro': {
        this.stepWorld(dt);
        const tap = input.consumeTap(), boost = input.consumeBoost(), pause = input.consumePause();
        if (this.story) {
          if (tap || boost || pause) this.story.skip();
          this.story.update(dt);
          if (this.story.done) { this.story = null; this.setMode('title'); }
          break;
        }
        if (tap || boost || pause) this.skipIntro();
        this.intro.t += dt;
        if (this.intro.t >= this.intro.dur) { this.intro = null; this.setMode('title'); }
        break;
      }
      case 'controls': {
        // (the scene moves its own lawn, and what is tapped is its own)
        this.controls.update(dt);
        if (this.controls.done) this.endControls();
        break;
      }
      case 'scene': {
        // (the scene moves the worlds it shows itself)
        if (input.consumeTap() || input.consumeBoost() || input.consumePause()) this.scene.skip();
        this.scene.update(dt);
        if (this.scene.done) this.endFinale();
        break;
      }
      case 'title': {
        this.stepWorld(dt);
        input.consumeBoost();            // clicks, space and tilt-taps queue boosts; none belongs to the title
        if (this.settings.open) {
          // the settings' sign hangs in the title's place: taps are its own, Esc closes it
          if (input.consumePause()) { this.settings.open = false; audio.back(); }
          else {
            const asked = this.settings.update(dt, input);
            if (asked === 'story') { this.tellStory = true; this.setMode('intro'); }
            else if (asked === 'controls') { input.consumeTap(); this.showControls('title'); break; }      // TRY THEM OUT: the scene in which the controls are tried
          }
          input.consumeTap(); input.consumePlace(); input.consumeStep();
          break;
        }
        input.consumePause();
        if (input.consumeButton('settings')) { this.settings.show(); audio.click(); audio.sign(); break; }
        if (input.consumeButton('stats')) { input.consumeTap(); this.setMode('stats'); audio.click(); break; }
        if (input.consumeButton('origin')) { input.consumeTap(); audio.click(); this.showOrigin(); break; }      // the STORY board: how it began
        const play = input.consumeButton('play');
        input.consumeStep(); input.consumeGo();
        // (for trying things out: T, O and I for what is climbed, C for who climbs)
        const pick = input.consumePlace(), who = input.consumeWho() ? (this.who === 'prince' ? 'lord' : 'prince') : null;
        if (who) this.setWho(who);
        if (pick) this.setClimb(pick);
        else if (input.consumeButton('story') && !this.world.place.inside) { this.tellStory = true; audio.click(); this.setMode('intro'); }      // a tap on Rapunzel: she tells it again
        else if (this.modeT > 0.3 && (play || tapOutsideButtons())) this.play();
        break;
      }
      case 'towers': {
        // the screen behind PLAY: the world behind it stands still and is not drawn. CLIMB (or space) begins the
        // round; BACK (or Esc) is the title again. (On the towers', a tap on a tower of the chart, or left and
        // right, chooses the one to climb.)
        input.consumeBoost();
        const key = input.consumeGo();
        if (input.consumePause() || input.consumeButton('back')) { input.consumeTap(); this.setMode('title'); audio.back(); break; }
        // the endless climb's choice (the weather); the towers to choose from on theirs; and its switch between
        // the two, which is there only while the towers are in the menu (stages.js TOWERS)
        if (input.consumeButton('tab.stages')) this.setTab('stages');
        if (input.consumeButton('tab.endless')) this.setTab('endless');
        let tower = 0;
        for (let n = 1; n <= 7; n++) if (input.consumeButton('tower' + n)) tower = n;
        const step = input.consumeStep();
        if (!tower && step && this.staged) tower = Math.min(this.pick + step, Math.max(this.pick, this.towers.open));
        if (tower) this.setPick(tower);
        for (const weather of ENDLESS_WEATHER) if (input.consumeButton('en.weather.' + weather)) this.setEndless({ weather });
        const play = input.consumeButton('play') || key;
        input.consumeTap(); input.consumePlace(); input.consumeWho();
        if (play && this.modeT > 0.3) this.startRound();
        break;
      }
      case 'stats': {
        // the stats' screen: the world behind it stands still and is not drawn. BACK (or Esc) is the title again
        input.consumeBoost(); input.consumeGo(); input.consumeStep(); input.consumePlace(); input.consumeWho();
        if (input.consumePause() || input.consumeButton('back')) { this.setMode('title'); audio.back(); }
        else if (input.consumeButton('gc')) { platform.gc.open(); audio.click(); }      // (Game Center, in the app: stats.js)
        input.consumeTap();
        break;
      }
      case 'countdown': {
        this.stepWorld(dt);
        input.consumeTap(); input.consumeBoost();   // taps during the count never reach the round's first step
        if (input.consumePause()) { this.toTitle(); break; }
        if (this.world.started) this.beginPlaying();
        break;
      }
      case 'playing': {
        if (input.consumePause() || input.consumeButton('pause')) { this.setMode('paused'); audio.pauseOn(); break; }
        this.stepWorld(dt);
        this.stats.tick(dt);
        this.gc.tick(this.world);
        if (this.topDue) {
          // he has landed on Rapunzel's balcony: the tower is climbed, its finale takes the world over
          this.topDue = false;
          // (in the endless tower it is a top on the way, flow.js `top`: the shorter scene, and the round goes on)
          // (the witch's spell, spells.js: `spell`, one is cast at this balcony; `rescue`, this balcony ends one)
          if (!this.world.route) { const w = this.world, tp = w.level.top; this.showFinale({ live: true, again: w.tops, gift: w.topGift, next: Math.round(w.level.topGuess(true) / 100), trick: this.dev.trick, spell: w.level.spellDue(), rescue: w.spell && tp && tp.extra ? w.spell.kind : null }); break; }
          const tower = this.world.level.stage.tower + 1, stars = this.climbed(tower);
          this.showFinale({ tower, live: true, trick: this.dev.trick, stars });
          break;
        }
        if (this.world.over) { this.recordBest(); this.setMode('gameover'); this.hud.beginSummary(this.world, this.isNewBest); }
        break;
      }
      case 'paused': {
        if (input.consumeButton('menu')) { this.toTitle(true); audio.back(); break; }
        if (input.consumePause() || input.consumeButton('pause') || tapOutsideButtons()) { input.consumeBoost(); this.setMode('playing'); audio.pauseOff(); }
        break;
      }
      case 'gameover': {
        input.consumeBoost();
        this.hud.updateSummary(this.modeT);
        if (input.consumeButton('menu')) { this.toTitle(true); audio.back(); break; }
        const again = input.consumeButton('again') || tapOutsideButtons();
        if (!this.hud.summaryDone(this.modeT)) {
          // a tap while the summary counts finishes it; the next one starts the round
          if (again && this.modeT > 0.8) this.modeT = this.hud.skipSummary();
        } else if (again) this.startRound(this.round);
        break;
      }
    }
  }

  draw() {
    const g = this.gfx, cam = this.world.cam;
    g.begin();
    const camY = cam.y;
    if (this.mode === 'scene') this.scene.draw(g);                 // a tower's finale draws the worlds it shows
    else if (this.mode === 'controls') this.controls.draw(g);      // and the controls' scene its lawn and its sign
    else if ((this.mode === 'towers' || this.mode === 'stats') && this.modeT >= 0.25) { /* a screen of its own covers the picture: the world is not drawn */ }
    else if (this.mode === 'intro' && this.story) this.story.draw(g);   // the opening story draws the world itself
    else {
      if (this.mode === 'intro') cam.y = camY + this.introLift();   // the ride is a drawing offset only
      this.world.draw(g);
      cam.y = camY;
    }
    switch (this.mode) {
      case 'title': {
        // the sign is lowered in on its ropes and settles with a small dip (back from the towers' screen, that one's
        // is pulled up meanwhile and the picture comes out from behind it)
        const k = clamp(this.modeT / 0.7, 0, 1), up = clamp(this.modeT / 0.3, 0, 1);
        if (this.cameFrom === 'towers' && up < 1) { const S = towersLayout().sign; drawTowers(g, this, this.last / 1000, { dy: -(S.y + S.h + 24) * up * up, back: 1 - up }); }
        if (this.cameFrom === 'stats' && up < 1) { const S = statsLayout().sign; this.stats.draw(g, this.last / 1000, { dy: -(S.y + S.h + 24) * up * up, back: 1 - up }); }
        const hang = { dy: -signTravel(SIGNS.title) * (1 - easeOutBack(k, 0.8)) };
        if (this.settings.open) this.settings.draw(g, this.world.time, hang);
        else drawTitle(g, this, this.world.time, hang);
        break;
      }
      case 'towers': {
        // the towers' sign is lowered in as the title's is, the picture behind it covered at once (the title's sign
        // is pulled up under it)
        const S = towersLayout().sign, k = clamp(this.modeT / 0.5, 0, 1), up = clamp(this.modeT / 0.25, 0, 1);
        if (this.cameFrom === 'title' && up < 1) drawTitle(g, this, this.world.time, { dy: -signTravel(SIGNS.title) * up * up });
        drawTowers(g, this, this.last / 1000, { dy: -(S.y + S.h + 24) * (1 - easeOutBack(k, 0.6)), back: up });
        break;
      }
      case 'stats': {
        // the stats' sign, lowered in as the towers' is
        const S = statsLayout().sign, k = clamp(this.modeT / 0.5, 0, 1), up = clamp(this.modeT / 0.25, 0, 1);
        if (this.cameFrom === 'title' && up < 1) drawTitle(g, this, this.world.time, { dy: -signTravel(SIGNS.title) * up * up });
        this.stats.draw(g, this.last / 1000, { dy: -(S.y + S.h + 24) * (1 - easeOutBack(k, 0.6)), back: up });
        break;
      }
      case 'countdown': {
        // and pulled up out of the way as the count runs
        const k = clamp(this.modeT / 0.55, 0, 1);
        if (this.fromTowers) { const S = towersLayout().sign; drawTowers(g, this, this.world.time, { dy: -(S.y + S.h + 24) * k * k, back: 1 - clamp(this.modeT / 0.35, 0, 1) }); }
        else if (!this.plainCount) drawTitle(g, this, this.world.time, { dy: -signTravel(SIGNS.title) * k * k });
        drawCount(g, this.world);
        break;
      }
      case 'playing': this.hud.drawPlaying(g, this.world); drawCount(g, this.world); break;
      case 'paused': this.hud.drawPlaying(g, this.world); this.hud.drawPaused(g); break;
      case 'gameover': this.hud.drawPlaying(g, this.world); this.hud.drawGameOver(g, this.world, this.modeT, this.isNewBest); break;
    }
    if (this.noticeT > 0) this.hud.drawNotice(g, this.noticeText, this.noticeT);
    if (this.dev.dev) { g.layer('overlay'); g.text(devLabel(this.world), W / 2, H - 24 - SAFE.bottom, 12, '#8fd1c7', 'center'); }
    this.perf.draw(g);
    g.end(this.dt);
  }
}

// The canvas is sized by style.css (the whole screen on a phone, a 9:16 box
// on a wide window); the logical height follows its shape, and the safe-area
// insets come in through the custom properties the stylesheet sets from env().
function measureViewport(canvas) {
  const rect = canvas.getBoundingClientRect();
  const cssW = rect.width || W, cssH = rect.height || cssW * 1364 / W;
  const perCss = W / cssW;
  const native = platform.safeArea;
  const cs = native ? null : getComputedStyle(document.documentElement);
  const inset = (name) => ((native ? native[name] : parseFloat(cs.getPropertyValue('--safe-' + name))) || 0) * perCss;
  setViewport(W * cssH / cssW, { top: inset('top'), bottom: inset('bottom'), left: inset('left'), right: inset('right') });
  return rect;
}

function showFallback(message) {
  splash.leave(true);
  if (document.getElementById('nowebgl')) return;
  const stage = document.getElementById('stage');
  const box = document.createElement('div');
  box.id = 'nowebgl';
  box.textContent = message;
  stage.appendChild(box);
}

const boot = async () => {
  const canvas = document.getElementById('game');
  try {
    await splash.seen;           // building the art holds the page up: the splash is on screen first
    measureViewport(canvas);     // H must be known before the renderer and the world exist
    const art = buildAllArt();
    let gfx;
    try {
      gfx = await createRenderer(canvas, art, FX);
    } catch (err) {
      console.error('WebGL renderer failed to start', err);
      showFallback('Sir Bouncealot needs WebGL for this preview, and the browser did not provide it.');
      return;
    }
    await splash.held;           // a plain start keeps the splash up for its time, and begins when it goes
    window.game = new Game(canvas, gfx, art);
    splash.leave();
  } catch (err) {
    console.error('Sir Bouncealot failed to start', err);
    showFallback(`Sir Bouncealot could not start: ${err && err.message ? err.message : err}`);
  }
};
// Errors outside the frame loop (event handlers, async work) are logged and,
// while the game is not up yet, shown instead of leaving a blank page.
const running = () => !!(window.game && window.game.gfx);
window.addEventListener('error', (e) => { if (!running()) showFallback(`Sir Bouncealot could not start: ${e.message}`); });
window.addEventListener('unhandledrejection', (e) => { const r = e.reason; console.error('unhandled rejection', r); if (!running()) showFallback(`Sir Bouncealot could not start: ${r && r.message ? r.message : r}`); });
if (document.fonts && document.fonts.load) {
  // Give the pixel font a moment to arrive; fall back to monospace if offline.
  Promise.race([document.fonts.load('16px "Press Start 2P"'), new Promise((r) => setTimeout(r, 1500))]).then(boot, boot);
} else boot();
