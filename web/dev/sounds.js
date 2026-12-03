// Every sound of the game, by where it belongs: the list behind web/dev/sounds.html (a button for each, to hear
// it) and tools/checks/sounds.mjs (which renders each one into a buffer and measures it). An entry is
// [what the button says, the audio.js call, its arguments, whether it is new]. `NEW` is the day the newest came.
// A sound that is added to audio.js goes in here too: the check fails for one that is in no group.
export const NEW = '2026-12-03';
const N = true;
export const SOUNDS = [
  ['The prince', [
    ['bounce', 'bounce', [0]], ['bounce, a combo of 8', 'bounce', [8]], ['on a dry branch', 'weakBounce'], ['bow spring', 'spring'],
    ['boost', 'boost'], ['boost, none left', 'boostEmpty'], ['head bumped', 'bonk'], ['pogo on an enemy', 'stomp'], ['hit', 'hurt'],
    ['hit: the horse whinnies', 'whinny', [1], N], ['hit: the pony', 'whinny', [1.3], N], ['down to the last heart', 'lowHeart', [], N],
    ['GO: the jingle', 'start'], ['GO: the horse neighs', 'neigh', [1], N], ['GO: the pony', 'neigh', [1.3], N],
    ['3', 'count', [3]], ['2', 'count', [2]], ['1', 'count', [1]], ['a hop on the lawn', 'hop'], ['the show-off flip', 'flourish', [], N],
    ['he falls', 'fall', [], N], ['a life lost', 'lifeLost', [], N], ['the last life', 'lastLife', [], N], ['the round is over', 'gameOver'],
  ]],
  ['What he lands on', [
    ['stone', 'surface', ['stone'], N], ['boards', 'surface', ['boards'], N], ['a branch', 'surface', ['leaf'], N], ['a ribbon', 'surface', ['silk'], N], ['iron', 'surface', ['metal'], N],
    ['snow on it', 'snowStep', [], N], ['rain on it', 'splash', [], N],
    ['it crumbles', 'crumble'], ['a cloud', 'poof'], ['a thin cloud', 'poof', [true]], ['a cloud comes apart', 'dissolve'], ['a paper lantern', 'paper'],
    ['the bell', 'bell'], ['a chandelier', 'clink'], ['its candles catch', 'candleLit'], ['the spell book', 'tome'], ['a chest', 'chest'], ['a stork', 'squawk'],
  ]],
  ['What he collects', [
    ['a sun (as in the summary)', 'pickup'], ['a sun; tap quickly for a run', 'sun', [], N], ['a lantern', 'lantern'], ['a heart', 'heart'],
    ['treasure, 3', 'treasure', [3]], ['treasure, 5', 'treasure', [5]], ['treasure, 10', 'treasure', [10]],
    ['the star', 'power', ['star']], ['the cloak', 'power', ['cloak']], ['the golden spring', 'power', ['spring']], ['the magnet', 'power', ['magnet']], ['the feather', 'power', ['feather']],
    ['a power-up runs out', 'powerWarn'], ['... and is over', 'powerEnd'], ['the bubble takes him', 'bubble'], ['... and pops', 'bubblePop'],
  ]],
  ['The way up', [
    ['a gate', 'gate'], ["a stage's door", 'stageDoor', [], N], ['a golden door', 'goldDoor'], ['"To the door!"', 'hint', [], N], ["a new floor's name", 'floor', [], N],
    ['100 m', 'mark', [], N], ['500 m', 'milestone'], ['the lights go out', 'lightsOut'], ['an updraft', 'whoosh'],
  ]],
  ['The tower and the forest', [
    ['a crow calls', 'caw', [], N], ['a crow, sent spinning', 'crowOut', [], N], ['a spider drops', 'spiderDrop', [], N], ['a spider, pogoed', 'spiderOut', [], N],
    ['a squirrel dashes', 'chirp'], ['a squirrel, knocked off', 'squirrelOut', [], N], ['a bat wakes', 'squeak'], ['a bat swoops', 'batFlap', [], N], ['a bat, knocked out', 'batOut', [], N],
    ['a guard winds up', 'grunt'], ['... and thrusts', 'thrust', [], N], ['a pogo on a helmet', 'clank'], ['a flowerpot wobbles', 'rattle'], ['... and shatters', 'shatter'],
    ['a window guard rises', 'creak'], ['... and grabs', 'grab'], ['the witch', 'witchWarn'], ['she sweeps by', 'witchSwoosh'], ['she is thrown off course', 'witchOuch', [], N],
    ['the scissors', 'snip'], ['the braid falls', 'braidFall'], ['a storm cloud charges', 'thunderWarn'], ['... and strikes', 'thunderCrack'],
    ['a flock is coming', 'flockWarn'], ['its wings', 'flockWings'], ['turned back by it', 'flockTurn'], ['a stork comes in', 'wings'],
    ['bats are coming', 'swarmWarn'], ['into a web', 'webCatch'], ['a tug at it', 'webTug', [2]], ['it tears', 'webTear'], ['its spider sets out', 'skitter'],
    ['the cat', 'meow'], ['it pounces', 'hiss'], ['it is sent off', 'yowl'], ['a ghost', 'ghostIn'], ['... popped', 'ghostPop'],
  ]],
  ['The eleven who came later', [
    ['the magpie', 'magpie'], ['she takes a sun', 'steal'], ['she is caught', 'magpieOut'],
    ['the hedgehog rolls up', 'bristle'], ['... is thrown on his back', 'hogFlip'], ['... is on his feet again', 'hogUp', [], N],
    ['a gargoyle wakes', 'grind'], ['... lands', 'stoneLand'], ['... is broken', 'stoneBreak'],
    ['the apprentice', 'giggle'], ['she flies into a trunk', 'thunk'], ['she tumbles', 'whee'],
    ['a wisp wakes', 'wisp'], ['... has burnt him', 'wispLaugh'], ['... is put out', 'wispOut'],
    ['the imp lifts a flask', 'fizz'], ['... throws', 'toss'], ['the flask bursts', 'flaskBurst'], ['the imp, knocked off', 'impDown'],
    ['the gingerbread man', 'eek'], ['... is away', 'teehee'], ['... is caught', 'crunch'],
    ['the plant opens', 'snapOpen'], ['... snaps shut', 'snap'], ['... burps a sun', 'burp'], ['... is knocked silly', 'daze', [], N],
    ["the cuckoo's clock ticks", 'cuckooTick'], ['cuckoo', 'cuckoo'], ['come down on it', 'cuckooSquawk'], ['broken', 'cuckooBroken'],
    ['the broom has seen him', 'broomWind'], ['it sweeps', 'broomSweep'], ['swept aside', 'broomShove'], ['knocked over', 'broomDown'], ['up again', 'broomUp'],
    ['stardust', 'starDust'],
  ]],
  ['For the ear only: forest, wall, rooms', [
    ['a small bird', 'tweet', [], N], ['... takes off', 'flutter', [], N], ['an owl', 'hoot', [], N], ['doves fly up', 'doves', [], N], ["the tower's clock", 'strike', [], N],
    ['a drop, inside', 'drip', [], N], ['the frog', 'ribbit', [], N], ['the bird in its cage', 'birdsong', [], N], ['a fire spits', 'crackle', [], N],
    ['the mouse', 'mouse', [], N], ['the brew', 'blub', [], N], ['the sphere', 'twinkle', [], N],
    ['a string of lights', 'chime', [0]], ['... the next', 'chime', [2]], ['sleigh bells', 'jingle'],
  ]],
  ['The weather', [
    ['thunder', 'thunder'], ['the storm has passed', 'stormPassed', [], N],
  ]],
  ["A tower's finale", [
    ["the witch's spell", 'spell'], ['a frog', 'croak'], ['the tower grows', 'towerGrow', [2.8]], ['... and stands', 'towerStop'],
  ]],
  ['The signs', [
    ['a board', 'click'], ['BACK, DONE, MENU', 'back', [], N], ['a sign comes down', 'sign', [], N], ['pause', 'pauseOn', [], N], ['on again', 'pauseOff', [], N],
    ['the first tower chosen', 'pick', [1], N], ['the fourth', 'pick', [4], N], ['the seventh', 'pick', [7], N], ["the summary's counter", 'tick'],
  ]],
];

// What stays as long as it is asked for (audio.js weather, rocket): [what the button says, seconds, and what is
// asked for at second t of it: rain, breeze, gust, leaves; or `rocket`]. A gust is weather.js's: its curls show for
// 0.9 s, then it blows, swelling and sinking.
const gust = (t, at = 0, dur = 2.4) => { const u = t - at; return u < 0 ? 0 : u < 0.9 ? 0.3 * u / 0.9 : u < 0.9 + dur ? 0.9 * Math.sin((Math.PI * (u - 0.9)) / dur) ** 2 : 0; };
export const BEDS = [
  ['rain', 6, (t) => [0.67, 0.22, 0, 0]],
  ['rain in the forest', 6, (t) => [0.67, 0.22, 0, 0.11], N],
  ['a gust', 4, (t) => [0, 0, gust(t), 0], N],
  ['a storm: 20 s, four gusts', 20, (t) => [1, 0.4, gust(t, 1.5) + gust(t, 6.5, 1.9) + gust(t, 11, 2.7) + gust(t, 16, 2.1), 0], N],
  ['the same in the forest', 20, (t) => { const g = gust(t, 1.5) + gust(t, 6.5, 1.9) + gust(t, 11, 2.7) + gust(t, 16, 2.1); return [1, 0.4, g, g + 0.2]; }, N],
  ['a blizzard: 12 s, two gusts', 12, (t) => [0, 0.5, gust(t, 2) + gust(t, 7.5, 2.6), 0], N],
  ['snow falling', 6, (t) => [0, 0.12, 0, 0], N],
  ['a gust in the leaves, on a fine day', 4, (t) => [0, 0, 0, 0.45 * Math.sin((Math.PI * Math.min(t, 3.2)) / 3.2) ** 2], N],
  ["Lord Springalot's rocket", 2.5, 'rocket', N],
];

// What of audio.js is not a sound to list: how it works.
export const INNER = ['constructor', 'unlock', 'use', 'setThroughSilent', 'primeSession', 'setMuted', 'toggleMute', 'tone', 'noise', 'bed', 'hold', 'weather', 'rocket', 'cue', 'running', 'ready'];

// `call` on `audio`, rendered into a buffer of `seconds` instead of played: its samples (Float32Array, at `rate`).
// (An effect is all scheduled in the instant it is called, so it is called once and the buffer is rendered.)
export async function render(audio, name, args = [], seconds = 3.2, rate = 44100) {
  const live = audio.ctx, liveMaster = audio.master, liveNoise = audio.noiseBuf, muted = audio.muted, saved = { long: audio.longBuf, wx: audio.wx, jet: audio.jet };
  const off = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
  audio.muted = false;
  audio.use(off);
  try { audio[name](...args); } finally {
    audio.ctx = live; audio.master = liveMaster; audio.noiseBuf = liveNoise; audio.muted = muted; audio.longBuf = saved.long; audio.wx = saved.wx; audio.jet = saved.jet;
  }
  return (await off.startRendering()).getChannelData(0);
}
// A bed rendered for `seconds`: `ask(t)` is asked 50 times a second what there is, as the game's world would.
export async function renderBed(audio, ask, seconds, rate = 44100) {
  const live = audio.ctx, liveMaster = audio.master, liveNoise = audio.noiseBuf, muted = audio.muted, saved = { long: audio.longBuf, wx: audio.wx, jet: audio.jet };
  const off = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
  audio.muted = false;
  audio.use(off);
  const say = (t) => { if (ask === 'rocket') audio.rocket(1); else { const v = ask(t); if (v) audio.weather(v[0], v[1], v[2], v[3]); } };
  say(0);
  for (let t = 0.02; t < seconds; t += 0.02) off.suspend(t).then(() => { say(t); off.resume(); });
  const buf = (await off.startRendering()).getChannelData(0);
  audio.ctx = live; audio.master = liveMaster; audio.noiseBuf = liveNoise; audio.muted = muted; audio.longBuf = saved.long; audio.wx = saved.wx; audio.jet = saved.jet;
  return buf;
}
