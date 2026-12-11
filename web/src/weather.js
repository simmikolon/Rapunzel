import { W, H } from './config.js';
import { clamp, lerp, mixHex, hexToRgb, RNG, TAU } from './util.js';
import { nightAlpha, hash, sceneY } from './altitude.js';
import { woodWeather } from './journey.js';
import { TOWER_W } from './art/tiles.js';

// The weather outside the tower: rain, a storm, snow, and the golden hour.
// Each is a look of the whole picture (the sky pulled toward its colours, a
// light over everything) and something in the air, in depths that go by at
// different speeds when the camera climbs: far (behind the tower, seen in
// the gaps beside it), mid (in front of the wall, behind the trees and the
// prince) and near (in front of everything: few and thin, so that nothing
// hides a hazard). The rain is three sheets of streaks; the snow is a space
// of flakes, each at a depth of its own, from the sky's to just before the
// prince (SNOW).
//
//   rain    slanting streaks, a grey veil, a cooler, darker light
//   storm   harder rain, gusts that come as white curls, lean the rain over
//           and carry the prince along, the colours taken half out of the
//           picture, and lightning that turns it black and white for an
//           instant
//   snow    flakes swaying down, small and slow far off, big ones close by,
//           and snow lying on what one stands on and on the lawn
//   golden  a low sun, its rays across the picture, dust shining in them
//
// Which weather it is where is the world's to say (world.js weatherKind: a
// stage's own, a storm that comes over it, or in the endless tower the
// fronts below). A change is a blend from one weather to the next: the sky,
// the light, how much falls and how grey it is all go over together, so a
// storm draws up out of the rain. What falls is not kept as particles: a drop's place is worked
// out from the clock and the camera each frame, from tables made once (a flake's from the snow's own two clocks,
// how far it has fallen and how far the wind has carried it: `fallen`, `blown`).
// What is heard of it is the audio's to make (audio.js weather: the rain's hiss, the wind in three voices, the
// leaves): `hiss`, `air` and `gusting` say how much of each there is.
// All of it is for the eye and the ear but one thing: a storm's gust leans
// on the prince (`push`, read by world.js windPush where the world has
// gusts: the game's has, the simulator's bots are not blown about yet).
export const WEATHER = {
  clear: {},
  rain: { rain: 1, breeze: 0.22, sky: ['#2e3f4a', '#5b6e76'], skyMix: 0.6, light: ['#93a9bb', 0.2], haze: ['#6f8794', 0.1] },
  storm: { rain: 1.5, breeze: 0.4, gusts: true, lightning: true, grey: 0.5, sky: ['#18212b', '#3b4954'], skyMix: 0.8, light: ['#7389a3', 0.32], haze: ['#4f6272', 0.13] },
  snow: { snow: 1, breeze: 0.12, caps: true, sky: ['#56677f', '#b4c2d2'], skyMix: 0.55, light: ['#d9e6ff', 0.12], haze: ['#c5d2e2', 0.07] },
  // a storm where it snows: the flakes thick and driven sideways, the same gusts, no lightning
  blizzard: { snow: 1.6, breeze: 0.5, gusts: true, grey: 0.35, caps: true, sky: ['#3d4a5e', '#8793a6'], skyMix: 0.7, light: ['#b9c8e6', 0.24], haze: ['#aebbd0', 0.14] },
  golden: { sun: true, sky: ['#5d6db0', '#ffbf6b'], skyMix: 0.75, light: ['#ffc481', 0.3] },
};
const FADE = 3;              // seconds one weather takes to go over into the next,
const FADE_STORM = 5;        // ... and a storm to draw up or to pass
const CLEAR = WEATHER.clear;

// What falls, far to near: how many, how fast the layer goes by (the tower's
// is 0.9, the prince's plane 1), and how it looks.
const RAIN = [
  { n: 90, f: 0.7, len: 18, w: 2, v: [700, 900], a: 0.34 },
  { n: 96, f: 0.95, len: 30, w: 3, v: [1000, 1250], a: 0.52 },
  { n: 30, f: 1.25, len: 46, w: 4, v: [1400, 1700], a: 0.6 },
];
// The snow, far to near: four bands of depth, each drawn in its place in the picture (`pass`: `deep` behind the
// forest, `far` between the forest and the tower, `mid` in front of the wall and behind the trees and the prince,
// `near` in front of everything). A flake has a depth of its own within its band, and what it is follows from
// that, from the band's far end to its near one: how fast its plane goes by when the camera climbs (`f`: the sky's
// is 0.3, the forest's 0.42 and 0.62, the tower's 0.9, the prince's 1), how fast it falls (`v`, px/s), how far it
// sways (px) and how bright it is (`a`). So no two flakes go by alike, and there is no sheet of them to be seen
// sliding over another. A band's `f` lies between what is drawn behind it and what is drawn before it: a flake
// never rises against what it is seen against.
// The near band ends at 1.12 and no further out: a flake falls a metre a second and the camera climbs up to
// fifteen in a jump, so what a near flake does while he jumps is mostly its plane's doing, and at 1.3 it shot
// down past him four times as fast as it fell, with every jump (docs/DESIGN.md, the decision log, 2026-11-30).
// `n`: how many in a snowfall (a blizzard has more). `size`: a flake's side in px; `big`: the share of them, the
// nearest of the band, that are twice that. The near ones are the flake sprite (a plus of three art pixels).
const SNOW = [
  { pass: 'deep', n: 200, f: [0.32, 0.58], v: [12, 26], sway: [3, 6], a: [0.24, 0.42], size: 4 },
  { pass: 'far', n: 160, f: [0.62, 0.88], v: [28, 52], sway: [6, 11], a: [0.42, 0.7], size: 4 },
  { pass: 'mid', n: 140, f: [0.9, 1], v: [54, 96], sway: [12, 20], a: [0.62, 0.95], size: 4, big: 0.3 },
  { pass: 'near', n: 40, f: [1.03, 1.12], v: [100, 150], sway: [22, 30], a: [0.88, 0.96], size: 12, big: 0.3, sprite: true },
];
const SNOW_PASS = Object.fromEntries(SNOW.map((L, i) => [L.pass, i]));
// The picture's edge for a flake: it comes round again this far outside it (more than it sways and is wide).
const SNOW_PAD = 48;
// What the tower or the forest hides of the bands behind them is not drawn: from this far inside their edges.
const HIDDEN_IN = 12;
// A band's flakes, made once: where each is (shares of the way round), and what its depth makes of it.
function flakesOf(L, r, more) {
  const m = Math.ceil(L.n * more), arr = () => new Float32Array(m);
  const T = { x: arr(), y: arr(), f: arr(), v: arr(), sway: arr(), rate: arr(), ph: arr(), a: arr(), size: arr() };
  for (let j = 0; j < m; j++) {
    const d = r.next();      // 0 at the band's far end .. 1 at its near end
    T.x[j] = r.next(); T.y[j] = r.next(); T.ph[j] = r.range(0, TAU); T.rate[j] = r.range(0.6, 1.6);
    T.f[j] = lerp(L.f[0], L.f[1], d);
    T.v[j] = lerp(L.v[0], L.v[1], d) * r.range(0.9, 1.1);
    T.sway[j] = lerp(L.sway[0], L.sway[1], d);
    T.a[j] = lerp(L.a[0], L.a[1], d);
    T.size[j] = L.big && d > 1 - L.big ? L.size * 2 : L.size;
  }
  return T;
}
const MOTES = { n: 56, v: [10, 26], a: 0.9 };
const CURLS = { n: 8, v: [520, 760] };
export const RAIN_COLOR = '#c9dcf2', SNOW_COLOR = '#f4f8ff';
const SNOW_SHADE = '#cddbee', GOLD = '#ffe9a8';
// The lawn under snow: its body, the hollows in it, and the grass that still shows.
const LAWN = { body: '#e7eef9', far: '#d6e2f2', hollow: '#bccde3', grass: '#3f8a3a', grassDark: '#2c6a33' };
const SUN = { x: 0.8, y: 0.3 };
// A storm's gusts: so long calm, a moment in which the curls already show, then the blow.
// `push`: how fast the blow carries the prince sideways at its height, px/s (his own steering is 560).
export const GUSTS = { calm: [3.5, 6.5], warn: 0.9, blow: [1.8, 2.8], push: 230 };

// A storm comes over a stage now and then (the tower in stages): from the third stage on, an outside stage is a
// stormy one with this chance, by the round's seed, whatever its own weather is; never two outside stages
// running. (The crumbling tower always has its storm.) It is not there when the stage begins: it draws up when
// he has climbed `start` of the stage (somewhere between the two shares, by the seed), and it has passed
// `before` px under the stage's end, so that the last stretch and the door are found in peace. A stage too short
// for `least` px of storm has none.
export const STORMS = { from: 2, chance: 0.3, start: [0.25, 0.5], before: 1500, least: 2500 };
const stormRoll = (seed, n) => n >= STORMS.from && (hash(seed + n * 977) % 1000) / 1000 < STORMS.chance;
export const stormStage = (seed, n) => stormRoll(seed, n) && !stormRoll(seed, n - 2);
// Where in a stage its storm is: { from, to } in px above the stage's start, or null if it has none.
// `st`: the stage (stages.js stageAt: n, from, to, weather).
export function stormSpan(seed, st) {
  if (st.weather !== 'storm' && !stormStage(seed, st.n)) return null;
  const len = st.to - st.from, u = (hash(seed + st.n * 613 + 7) % 1000) / 1000;
  const from = len * lerp(STORMS.start[0], STORMS.start[1], u), to = len - STORMS.before;
  return to - from >= STORMS.least ? { from, to } : null;
}

// Around Christmas the lawn is snowed in, and the title with it: from the first of December to Epiphany.
// (?season=winter|summer says which it is for a visit.)
export const WINTER = { from: [12, 1], to: [1, 6] };
export function isWinter(d = new Date()) {
  const m = d.getMonth() + 1, day = d.getDate();
  return (m === WINTER.from[0] && day >= WINTER.from[1]) || (m === WINTER.to[0] && day <= WINTER.to[1]);
}
// Christmas is put up for as long (art/xmas.js; world.js `christmas`, background.js setFestive): Advent to Epiphany.
// The same days as the winter's now, and a table of its own, so that either can be moved without the other.
// (?season=christmas says that it is, for a visit: snowed in and decorated; ?season=winter is the snow without it.)
export const CHRISTMAS = { from: [12, 1], to: [1, 6] };
export function isChristmas(d = new Date()) {
  const m = d.getMonth() + 1, day = d.getDate(), X = CHRISTMAS;
  return (m === X.from[0] && day >= X.from[1]) || (m === X.to[0] && day <= X.to[1]);
}
// Whether it is: by the date (the two tables above) only where `byDate` says so; it said so until 2026-12-01 and
// is off for now. Christmas is the player's choice instead (settings.js `xmas`, which sets `xmas` here): put up
// wherever the world is drawn, and the lawn snowed in only in a round, from the countdown on (world.js `winter`),
// never on the title, the towers' screen or in the opening story.
export const SEASON = { byDate: false, xmas: false };
const SPAN_PAD = 120;
const mod = (v, m) => ((v % m) + m) % m;

// In the endless tower the weather comes in fronts: bands of the height,
// each with its own weather or none, by the round's seed and by what the
// height is like (rain in the forest and above the trees, the golden hour
// most of all toward sunset, snow at night). The first band is always
// clear, or in winter snowed in. Storms are not in the fronts: they keep
// their own time (STORM_CLOCK). (On the endless tower's journey a wood says
// its own weather, one of them a storm, and no storm comes by the clock
// below the height the journey says: journey.js `weather`, `storms`.)
// The endless tower's storms: so many seconds of calm (the first stretch
// of a round, and every one after), then a storm draws up, stays so long
// and passes, and for so long after it the sun is out (the golden hour,
// where the weather would be clear and it is not night). world.js keeps
// the clock, on a stream of the round's seed.
export const STORM_CLOCK = { first: [35, 60], calm: [50, 100], storm: [18, 28], after: [16, 24] };
const FRONT = 9000;
// (`journey`: the endless tower's journey, journey.js. A band is a wood there, with its own chances of rain and of the
// golden hour, and above the woods the weather is that of the height of old the tower is at.)
export function frontAt(seed, y, winter, journey = false) {
  const k = Math.floor(y / FRONT);
  if (k < 1) return winter ? 'snow' : 'clear';
  const r = hash(seed + k * 101) % 100, at = (k + 0.5) * FRONT, own = journey ? woodWeather(y, r) : null;      // (a wood's own, by the height itself: one has a storm that draws up and passes within it)
  if (own) return own;
  const mid = journey ? sceneY(at) : at;
  if (mid < 42000) return r < 22 ? 'rain' : r < 34 ? 'golden' : 'clear';
  if (mid < 56000) return r < 18 ? 'rain' : r < 34 ? 'golden' : 'clear';
  if (mid < 70000) return r < 60 ? 'golden' : 'clear';
  return r < 45 ? 'snow' : 'clear';
}

// A colour as the sky has them, "#rrggbb" or "rgb(r,g,b)", and one gone over into another.
const rgbOf = (c) => (c[0] === '#' ? hexToRgb(c) : c.slice(4, -1).split(',').map(Number));
const mixRgb = (a, b, t) => { const p = rgbOf(a), q = rgbOf(b); return `rgb(${Math.round(lerp(p[0], q[0], t))},${Math.round(lerp(p[1], q[1], t))},${Math.round(lerp(p[2], q[2], t))})`; };
// What a weather's sky is laid over: the night's sky (the one that comes as "#rrggbb"), and by day nothing.
const under = (c) => (c[0] === '#' ? c : '#000000');

export class Weather {
  constructor(art) {
    this.art = art;
    this.kind = 'clear';      // the weather it is, or is going over into
    this.from = 'clear';      // ... and the one it comes from
    this.t = 1;               // how far it has gone over, 0..1
    this.fade = FADE;         // ... and in how many seconds it does
    this.slant = 0;           // how far the rain leans: px sideways per px down
    // the snow's two clocks: how long it has fallen, in seconds of a calm snowfall (a gust drives it down faster),
    // and how far the wind has carried it, in px sideways for every px/s a flake falls. A flake's place is these
    // times its own speed. (Were it the round's clock times a speed that changes with the wind, every change of
    // the wind would move a flake by all the time gone by at once.)
    this.fallen = 0; this.blown = 0;
    this.flakeOpt = { alpha: 1, sx: 1, sy: 1 };      // (one for every flake drawn: nothing is made per frame)
    this.flash = 0;           // lightning, 1 fading to 0
    this.hiss = 0; this.air = 0; this.gusting = 0;      // what is heard of it: the rain, the breeze, the gust (update)
    this.flashIn = 6;
    this.rng = new RNG();
    this.gust = { phase: 'calm', t: 0, dur: 5, dir: 1 };
    const r = new RNG(4711), rs = new RNG(1225);
    const table = (n, more = 1) => { const m = Math.ceil(n * more); return { x: Float32Array.from({ length: m }, () => r.next()), y: Float32Array.from({ length: m }, () => r.next()), u: Float32Array.from({ length: m }, () => r.next()), ph: Float32Array.from({ length: m }, () => r.range(0, TAU)) }; };
    this.rainT = RAIN.map((L) => table(L.n, 1.5));
    this.snowT = SNOW.map((L) => flakesOf(L, rs, 1.6));
    this.motesT = table(MOTES.n);
    this.curlsT = table(CURLS.n);
  }

  get a() { return WEATHER[this.from] || CLEAR; }
  get b() { return WEATHER[this.kind] || CLEAR; }
  // A number of the weather, gone over from the old one's to the new one's (rain, snow, breeze, grey), and a
  // thing it has or has not, as how much of it is there (caps, sun, gusts, lightning).
  num(name) { return lerp(this.a[name] || 0, this.b[name] || 0, this.t); }
  has(name) { return lerp(this.a[name] ? 1 : 0, this.b[name] ? 1 : 0, this.t); }
  // How much weather there is at all, 0..1.
  get amount() { return lerp(this.a === CLEAR ? 0 : 1, this.b === CLEAR ? 0 : 1, this.t); }

  // A new round: the gusts' times come from the round's seed.
  reset(rng) {
    this.rng = rng || new RNG();
    this.gust = { phase: 'calm', t: 0, dur: this.rng.range(GUSTS.calm[0], GUSTS.calm[1]), dir: this.rng.sign() };
    this.flash = 0;
  }

  // The weather that is to be here. `snap`: at once (a stage begins behind a shut picture).
  want(kind, snap) {
    if (!WEATHER[kind]) kind = 'clear';
    if (snap) { this.kind = this.from = kind; this.t = 1; return; }
    if (kind === this.kind) return;
    // (a change in the middle of a change starts from whichever of the two it was nearer to)
    this.fade = WEATHER[kind].gusts || this.b.gusts ? FADE_STORM : FADE;
    this.from = this.t >= 0.5 ? this.kind : this.from;
    this.kind = kind;
    this.t = 0;
  }

  // How hard the gust blows now, 0..1 (the warning already shows a little of it), and which way.
  get blow() { const g = this.gust; return g.phase === 'blow' ? Math.sin((Math.PI * g.t) / g.dur) ** 2 : 0; }
  get warn() { const g = this.gust; return g.phase === 'warn' ? g.t / g.dur : g.phase === 'blow' ? 1 : 0; }
  // What the gust leans on the prince with, px/s sideways.
  get push() { return this.blow * this.gust.dir * GUSTS.push * this.has('gusts'); }

  // `sound`: the world's audio (the opening story's world has a silent one).
  update(dt, time, sound) {
    if (this.t < 1) this.t = Math.min(1, this.t + dt / this.fade);
    // gusts: calm, the warning, the blow (only once the storm is mostly there, and no new one as it goes)
    const g = this.gust, gusty = this.b.gusts && this.t > 0.6;
    g.t += dt;
    if (!gusty && g.phase !== 'blow') { g.phase = 'calm'; g.t = 0; }
    else if (g.t >= g.dur) {
      const r = this.rng;
      if (g.phase === 'calm') { g.phase = 'warn'; g.dur = GUSTS.warn; g.dir = r.sign(); }
      else if (g.phase === 'warn') { g.phase = 'blow'; g.dur = r.range(GUSTS.blow[0], GUSTS.blow[1]); }
      else { g.phase = 'calm'; g.dur = r.range(GUSTS.calm[0], GUSTS.calm[1]); }
      g.t = 0;
    }
    // what falls leans with the breeze and far over in a gust
    const breeze = this.num('breeze'), gusts = this.has('gusts');
    const lean = breeze * (0.5 + 0.2 * Math.sin(time * 0.37)) * (gusts > 0.5 ? g.dir : 1) + this.blow * g.dir * 0.75 * gusts;
    this.slant += (lean - this.slant) * Math.min(1, dt * 3);
    // the snow's clocks: driven by a gust it comes down faster, and goes sideways 1.6 px for every px down that
    // the rain's lean would have it go
    const fast = 1 + Math.abs(this.slant) * 1.2;
    this.fallen += dt * fast; this.blown += dt * fast * this.slant * 1.6;
    // lightning, now and then
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt / 0.45);
    if (this.has('lightning') > 0.6) {
      this.flashIn -= dt;
      if (this.flashIn <= 0) { this.flash = 1; this.flashIn = 5 + Math.random() * 9; if (sound && sound.thunder) sound.thunder(); }
    }
    // what is heard of it (background.js hands it on, with what the leaves add): the rain's hiss, the breeze, and
    // the gust, of which a little is heard already while its curls only show
    this.hiss = Math.min(1, this.num('rain') / 1.5); this.air = breeze;
    this.gusting = (this.blow * 0.9 + (g.phase === 'warn' ? 0.3 * g.t / g.dur : 0)) * gusts;
  }

  // The sky's colours under this weather. At night it stays a night.
  // By day a weather's sky stands by itself, darker by what `skyMix` leaves out of it, and only the night's own
  // sky is mixed into it: so it has been drawn from the start (the day's sky comes as "rgb(...)", which mixHex
  // reads as black), and that is the look that was seen and found good, so it is kept, said here in so many
  // words (`under`). What it did to a change is mended: a weather that set in began at black and one that passed
  // ended there, for the seconds of its fade (seen above the trees, where the sky shows: the frog's rain at
  // Rapunzel's fourth balcony). The sky goes over from the look it had to the look it gets.
  sky(sky, y) {
    if (this.a === CLEAR && this.b === CLEAR) return sky;
    const night = 1 - 0.55 * nightAlpha(y);
    const look = (def) => (def.sky ? { top: mixHex(under(sky.top), def.sky[0], def.skyMix * night), bot: mixHex(under(sky.bot), def.sky[1], def.skyMix * night) } : sky);
    const to = look(this.b);
    if (this.t >= 1) return to;
    const from = look(this.a);
    return { top: mixRgb(from.top, to.top, this.t), bot: mixRgb(from.bot, to.bot, this.t) };
  }

  // --- what falls -----------------------------------------------------------
  rain(g, i, cam, time, k) {
    const L = RAIN[i], T = this.rainT[i], span = H + SPAN_PAD * 2, wide = W + 320;
    const n = Math.min(T.x.length, Math.round(L.n * k)), scroll = cam.layerY(L.f), slope = this.slant;
    const a = L.a * Math.min(1, k * 1.4);
    for (let j = 0; j < n; j++) {
      const y = mod(T.y[j] * span + time * lerp(L.v[0], L.v[1], T.u[j]) + scroll, span) - SPAN_PAD;
      const x = mod(T.x[j] * wide + slope * y, wide) - 160;
      g.line(x - slope * L.len, y - L.len, x, y, RAIN_COLOR, L.w, a);
    }
  }
  // The band `pass` of the snow, `k` of a snowfall. The camera's climb moves a flake straight down, by its own
  // plane's share of it. What is hidden is not drawn. `top`: the tower hides this band from that line of the
  // picture down (the wall's upper edge, 0 where it has none). `cover`, `side`: from that line down the forest
  // hides it too, in a column this wide at either edge of the picture.
  snow(g, pass, cam, time, k, top = -1, cover = Infinity, side = 0) {
    const i = SNOW_PASS[pass], L = SNOW[i], T = this.snowT[i], span = H + SNOW_PAD * 2, wide = W + SNOW_PAD * 2;
    const n = Math.min(T.x.length, Math.round(L.n * k)), fade = Math.min(1, k * 1.4), fallen = this.fallen, blown = this.blown, climb = cam.y;
    // (a line at the picture's top or above it hides all the way up: a flake comes round again above the picture)
    const hide = top >= 0, wall = top > 0 ? top : -Infinity, l = W / 2 - TOWER_W / 2 + HIDDEN_IN + cam.ox, r = W / 2 + TOWER_W / 2 - HIDDEN_IN + cam.ox;
    const wood = cover > 0 ? cover : -Infinity, cl = side - HIDDEN_IN + cam.ox, cr = W - side + HIDDEN_IN + cam.ox;
    const flake = this.art.weather.flake, o = this.flakeOpt;
    for (let j = 0; j < n; j++) {
      const v = T.v[j], s = T.size[j], sway = T.sway[j];
      const y = mod(T.y[j] * span + fallen * v + climb * T.f[j], span) - SNOW_PAD;
      let x = mod(T.x[j] * wide + blown * v, wide) - SNOW_PAD;
      if (hide && y >= wall && x - sway >= l && x + sway + s <= r) continue;
      if (y >= wood && (x + sway + s <= cl || x - sway >= cr)) continue;
      x += Math.sin(time * T.rate[j] + T.ph[j]) * sway;
      if (L.sprite) { o.alpha = T.a[j] * fade; o.sx = o.sy = s / L.size; g.blit(flake, Math.round(x), Math.round(y), o); }
      else g.rect(Math.round(x), Math.round(y), s, s, SNOW_COLOR, T.a[j] * fade);
    }
  }
  // A gust: white curls that cross the picture with it, and thin lines of the same wind beside them.
  curls(g, time, near) {
    const s = this.warn * (0.35 + 0.65 * this.blow) * this.has('gusts');
    if (s <= 0.01) return;
    const T = this.curlsT, dir = this.gust.dir, wide = W + 520, sprites = this.art.weather.curls;
    for (let j = near ? 0 : 1; j < CURLS.n; j += 2) {
      const v = lerp(CURLS.v[0], CURLS.v[1], T.u[j]);
      const run = mod(T.x[j] * wide + time * v, wide);                 // how far along its way it is
      const x = dir > 0 ? run - 260 : W + 260 - run;
      const y = (0.1 + 0.8 * T.y[j]) * H + Math.sin(time * 2.2 + T.ph[j]) * 14;
      const a = s * Math.sin((Math.PI * run) / wide) * (near ? 0.85 : 0.6), sc = near ? 2 : 1;
      g.blit(sprites[j % sprites.length], x, y, { flip: dir < 0, alpha: a, sx: sc, sy: sc });
      g.rect(x - dir * 170 * sc - 70 * sc, y + 20 * sc, 140 * sc, 4 * sc, '#ffffff', a * 0.55);
      g.rect(x - dir * 60 * sc - 45 * sc, y - 22 * sc, 90 * sc, 4 * sc, '#ffffff', a * 0.4);
    }
  }
  // The golden hour's dust: specks that rise slowly through the rays and glint.
  motes(g, cam, time, k) {
    const T = this.motesT, span = H + 200, scroll = cam.layerY(1.1);
    for (let j = 0; j < MOTES.n; j++) {
      const y = mod(T.y[j] * span - time * lerp(MOTES.v[0], MOTES.v[1], T.u[j]) + scroll, span) - 100;
      const x = T.x[j] * (W + 80) - 40 + Math.sin(time * 0.5 + T.ph[j]) * 26;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * (0.8 + T.u[j]) + T.ph[j])), s = T.u[j] > 0.8 ? 8 : 4;
      g.rect(Math.round(x), Math.round(y), s, s, GOLD, MOTES.a * tw * k, { glow: 0.7 * tw * k });
    }
  }

  // --- the layers, far to near (background.js draws them in their places) ----
  // Behind the forest: the farthest of the snow. `wallTop`: where the tower's wall begins in the picture (screen y;
  // 0 where it has no end), behind which none of it is drawn; `cover`, `side`: nor is it where the forest stands
  // before it, from that line down in a column that wide at either edge.
  drawDeep(g, cam, time, wallTop = 0, cover = Infinity, side = 0) {
    const snow = this.num('snow');
    if (snow > 0.02) this.snow(g, 'deep', cam, time, snow, wallTop, cover, side);
  }
  // Behind the tower: the sun, the veil, what falls far away.
  drawFar(g, cam, time, wallTop = 0) {
    if (this.amount <= 0) return;
    const sun = this.has('sun'), rain = this.num('rain'), snow = this.num('snow');
    if (sun > 0) {
      const x = W * SUN.x, y = H * SUN.y;
      g.halo(x, y, 460, '#ffcf80', 0.24 * sun);
      g.halo(x, y, 190, '#ffe2a8', 0.5 * sun, { glow: 0.4 * sun });
      g.halo(x, y, 78, '#fff6d8', 0.95 * sun, { glow: 0.8 * sun });
    }
    if (this.a.haze && this.t < 1) g.rect(0, 0, W, H, this.a.haze[0], this.a.haze[1] * (1 - this.t));
    if (this.b.haze) g.rect(0, 0, W, H, this.b.haze[0], this.b.haze[1] * this.t);
    if (rain > 0.02) this.rain(g, 0, cam, time, rain);
    if (snow > 0.02) this.snow(g, 'far', cam, time, snow, wallTop);
  }
  // In front of the wall, behind the trees and the prince.
  drawMid(g, cam, time) {
    if (this.amount <= 0) return;
    const sun = this.has('sun'), rain = this.num('rain'), snow = this.num('snow');
    if (sun > 0) {
      // the sun's rays, fanned out from it across the picture, breathing
      const x = W * SUN.x, y = H * SUN.y;
      for (let i = 0; i < 5; i++) {
        const rot = 2.05 + i * 0.26 + Math.sin(time * 0.11 + i) * 0.03, len = 2400;
        const a = (0.05 + 0.035 * Math.sin(time * 0.23 + i * 1.7)) * sun;
        g.beam(x + Math.cos(rot) * len / 2, y + Math.sin(rot) * len / 2, len, 110 + i * 26, rot, '#ffd89a', a, { glow: a * 0.6 });
      }
    }
    if (rain > 0.02) this.rain(g, 1, cam, time, rain);
    if (snow > 0.02) this.snow(g, 'mid', cam, time, snow);
    this.curls(g, time, false);
  }
  // The lawn under snow: white from its edge down to the picture's foot, humps along the edge, hollows in it, and
  // here and there a tuft of grass that still shows.
  drawGround(g, cam) {
    const k = this.has('caps');
    if (k <= 0 || cam.y > 400) return;
    const y = Math.round(cam.sy(0));
    if (y > H + 20) return;
    g.rect(0, y + 4, W, H - y, LAWN.body, k);
    g.rect(0, y + 72, W, H - y, LAWN.far, k);
    this.drawEdge(g, y, k);
    for (let i = 0; i < 46; i++) {
      const hx = hash(i * 13 + 1), hy = hash(i * 29 + 7), yy = y + 20 + (hy % 60) * 4;
      if (yy < H) g.rect((hx % 190) * 4, yy, 16 + (hx % 3) * 8, 4, LAWN.hollow, k * (0.45 + 0.1 * (hy % 4)));
    }
    for (let i = 0; i < 9; i++) {
      const x = (hash(i * 71 + 5) % 186) * 4, yy = y + 12 + (hash(i * 31 + 2) % 9) * 4;
      g.rect(x, yy - 8, 4, 8, LAWN.grass, k); g.rect(x + 8, yy - 12, 4, 12, LAWN.grass, k); g.rect(x + 4, yy - 4, 4, 4, LAWN.grassDark, k);
    }
  }
  // The snow's edge along the lawn's line (screen y) from x0 to x1: a strip of it and humps on that.
  drawEdge(g, y, k, x0 = 0, x1 = W) {
    g.rect(x0, y - 8, x1 - x0, 12, SNOW_COLOR, k);
    for (let x = Math.floor(x0 / 32) * 32; x < x1; x += 32) { const h = hash(x) % 3; if (h) g.rect(x + (hash(x + 5) % 12), y - 8 - h * 4, 12 + (hash(x + 9) % 3) * 8, h * 4, SNOW_COLOR, k); }
  }
  // The same edge once more over the foot of what stands on the lawn and is drawn after it (the trees' feet,
  // background.js), so that it stands in the snow and not on it. Returns how much snow lies (0 to 1).
  drawDrift(g, cam, x0, x1) {
    const k = this.has('caps');
    if (k > 0) this.drawEdge(g, Math.round(cam.sy(0)), k, x0, x1);
    return k;
  }
  // On what one stands on (world.js hands over the platforms in the picture): rain splashing, snow lying.
  drawCaps(g, cam, platforms, time) {
    if (this.amount <= 0) return;
    const rain = Math.min(1, this.num('rain')), k = this.has('caps');
    if (rain > 0.05) {
      // two drops at a time on each, at a new spot nine times a second: two pixels that leap apart and fade
      for (const p of platforms) {
        if (!(CAPPED[p.kind] || p.def.cloud) || !p.landable) continue;
        const y = cam.sy(p.y), x0 = cam.sx(p.left) + 8, w = p.boxW - 16;
        for (let j = 0; j < 2; j++) {
          const beat = time * 9 + p.id * 0.37 + j * 0.5, ph = beat - Math.floor(beat);
          const x = x0 + ((hash(Math.floor(beat) * 31 + p.id * 7 + j) % 1000) / 1000) * w;
          const a = (1 - ph) * 0.7 * rain, up = 4 + ph * 10, out = 3 + ph * 7;
          g.rect(Math.round(x - out) - 2, Math.round(y - up) - 4, 4, 4, RAIN_COLOR, a);
          g.rect(Math.round(x + out) - 2, Math.round(y - up) - 4, 4, 4, RAIN_COLOR, a);
        }
      }
    }
    if (k <= 0) return;
    for (const p of platforms) {
      if (!CAPPED[p.kind] || !p.landable) continue;
      const inset = CAPPED[p.kind], x0 = Math.round(cam.sx(p.left) + inset), w = Math.round(p.boxW - inset * 2), y = Math.round(cam.sy(p.y));
      if (w < 16) continue;
      g.rect(x0, y - 8, w, 8, SNOW_COLOR, k);
      g.rect(x0 + 4, y, w - 8, 4, SNOW_SHADE, k * 0.9);
      // a few humps, the same ones every frame
      for (let j = 0, x = x0 + 4; x < x0 + w - 20; j++, x += 28) { const h = hash(p.id * 31 + j) % 3; if (h) g.rect(x + (hash(p.id + j * 7) % 8), y - 8 - h * 4, 12 + (h > 1 ? 8 : 0), h * 4, SNOW_COLOR, k); }
    }
  }
  // In front of everything: a few big drops or flakes, the gust's nearest curls.
  drawFront(g, cam, time) {
    if (this.amount <= 0) return;
    const sun = this.has('sun'), rain = this.num('rain'), snow = this.num('snow');
    if (sun > 0) {
      // two of the sun's rays come all the way forward, over the trees too, and the dust shines in them
      const x = W * SUN.x, y = H * SUN.y, len = 2600;
      for (let i = 0; i < 2; i++) { const rot = 2.2 + i * 0.42 + Math.sin(time * 0.09 + i * 2) * 0.03, a = (0.07 + 0.03 * Math.sin(time * 0.19 + i * 2.3)) * sun; g.beam(x + Math.cos(rot) * len / 2, y + Math.sin(rot) * len / 2, len, 190 + i * 70, rot, '#ffdca0', a); }
      this.motes(g, cam, time, sun);
    }
    if (rain > 0.02) this.rain(g, 2, cam, time, rain);
    if (snow > 0.02) this.snow(g, 'near', cam, time, snow);
    this.curls(g, time, true);
  }
  // The weather's light over everything, on top of the time of day's, and its mood: the storm's grey, and the
  // lightning, black and white for an instant, twice (a flicker, then the flash).
  drawLight(g) {
    if (this.amount <= 0 && this.flash <= 0) return;
    const dim = 1 - 0.5 * clamp(this.flash, 0, 1);
    if (this.a.light && this.t < 1) g.lighting(this.a.light[0], this.a.light[1] * (1 - this.t) * dim);
    if (this.b.light) g.lighting(this.b.light[0], this.b.light[1] * this.t * dim);
    const f = this.flash, bolt = f > 0.75 ? 1 : f > 0.62 ? 0.15 : f / 0.62, grey = this.num('grey');
    if (grey > 0 || f > 0) g.mood(grey, f > 0 ? bolt : 0);
  }
}
// What snow lies on, and how far in from the landing box's ends.
const CAPPED = { branchL: 10, branchR: 10, balcony: 6, swing: 6, step: 4 };
