// Every sound of the game, by where it belongs: the list behind web/dev/sounds.html (a button for each, to hear
// it) and tools/checks/sounds.mjs (which renders each one into a buffer and measures it). An entry is
// [what the button says, the audio.js call, its arguments, whether it is new]. `NEW` is the day the newest came.
// A sound that is added to audio.js goes in here too: the check fails for one that is in no group.
export const NEW = '2026-12-10';
const N = true;
export const SOUNDS = [
  ['The prince', [
    ['bounce', 'bounce', [0]], ['bounce, a combo of 8', 'bounce', [8]], ['on a dry branch', 'weakBounce'], ['bow spring', 'spring'],
    ['boost', 'boost'], ['boost, none left', 'boostEmpty'], ['head bumped', 'bonk'], ['pogo on an enemy', 'stomp'], ['a landing in the middle: the first', 'swing', [1], N], ['... the third', 'swing', [3], N], ['... all his momentum', 'swing', [4, true], N], ['a toadstool throws him', 'toad'], ['a willow rod bends', 'willowBend'], ['... whips him up', 'willowSnap', [true], N], ['... by the trunk', 'willowSnap', [false], N], ['a liana: he takes hold', 'lianaHold'], ['... it turns', 'lianaTurn'], ['... its flower is gold', 'lianaRipe'], ['... it throws him', 'lianaLet', [true], N], ['... it lets him go', 'lianaLet', [false], N], ['a figure in one go', 'figure'], ['a chain: the second in a row', 'chain', [2], N], ['... the fourth', 'chain', [4], N], ['hit', 'hurt'],
    ['hit: the horse whinnies', 'whinny', [1], N], ['hit: the pony', 'whinny', [1.3], N], ['down to the last heart', 'lowHeart', [], N],
    ['GO: the jingle', 'start'], ['GO: the horse neighs', 'neigh', [1], N], ['GO: the pony', 'neigh', [1.3], N],
    ['3', 'count', [3]], ['2', 'count', [2]], ['1', 'count', [1]], ['a hop on the lawn', 'hop'], ['the show-off flip', 'flourish', [], N],
    ['he falls', 'fall', [], N], ['a whistle down, 0.8 s', 'whistle', [0.8], N], ['a life lost', 'lifeLost', [], N], ['the last life', 'lastLife', [], N], ['the round is over', 'gameOver'],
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
    ['the good fairy comes', 'fairy', [], N], ['Lady Sparkalot: "Don\'t give up!"', 'voice', ['mum', "Don't give up!"], N], ['Lady Sparkalot: "Careful now!"', 'voice', ['mum', 'Careful now!'], N],
  ]],
  ['The way up', [
    ['a gate', 'gate'], ["a stage's door", 'stageDoor', [], N], ['a golden door', 'goldDoor'], ['"To the door!"', 'hint', [], N], ["a new floor's name", 'floor', [], N],
    ['100 m', 'mark', [], N], ['500 m', 'milestone'], ['the lights go out', 'lightsOut'], ['an updraft', 'whoosh'],
  ]],
  ['The tower and the forest', [
    ['a crow calls', 'caw', [], N], ['a crow, sent spinning', 'crowOut', [], N], ['a spider drops', 'spiderDrop', [], N], ['a spider, pogoed', 'spiderOut', [], N],
    ['a squirrel dashes', 'chirp'], ['a squirrel, knocked off', 'squirrelOut', [], N], ['a bat wakes', 'squeak'], ['a bat swoops', 'batFlap', [], N], ['a bat, knocked out', 'batOut', [], N],
    ['a guard winds up', 'grunt'], ['... and thrusts', 'thrust', [], N], ['a pogo on a helmet', 'clank'], ['a flowerpot wobbles', 'rattle'], ['... and shatters', 'shatter'],
    ['a window guard rises', 'creak'], ['... and grabs', 'grab'], ['the witch', 'witchWarn'], ['she sweeps by', 'witchSwoosh'], ['she takes aim', 'witchAim', [], N], ['she is thrown off course', 'witchOuch', [], N],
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
  ["The opening story and a tower's finale", [
    ['Rapunzel: "Rescue me!"', 'voice', ['rapunzel', 'Rescue me!'], N], ['Rapunzel: "My hero!"', 'voice', ['rapunzel', 'My hero!'], N], ['Rapunzel: "Even higher?!"', 'voice', ['rapunzel', 'Even higher?!'], N],
    ['the witch: "Not so fast!"', 'voice', ['witch', 'Not so fast!'], N], ['the witch: "Grow, tower, grow!"', 'voice', ['witch', 'Grow, tower, grow!'], N], ['the witch: "Zap!"', 'voice', ['witch', 'Zap!'], N],
    ['the prince: "On my way!"', 'voice', ['prince', 'On my way!'], N], ['Lord Springalot: "Here I come!"', 'voice', ['lord', 'Here I come!'], N], ['Emma: "Daddy, look!"', 'voice', ['emma', 'Daddy, look!'], N], ['Mum: "I want to play too!"', 'voice', ['mum', 'I want to play too!'], N],
    ["Rapunzel's fright", 'gasp', [], N],
    ["the witch's spell", 'spell'], ['a frog', 'croak'], ["the frog's tongue", 'tongue', [1], N], ['... at the air', 'tongue', [0], N], ['the frog lands', 'frogLand', [], N], ["Rapunzel's kiss", 'kiss', [], N], ["the fairy's cushion", 'pillow', [], N], ['he snores', 'snore', [], N], ['he yawns', 'yawn', [], N], ['the braid tickles', 'tickle', [], N], ['he sneezes', 'sneeze', [], N], 
    ["the squirrel's leap", 'leap', [], N], ['... its squeak', 'leapSqueak', [0], N], ['... the next one', 'leapSqueak', [1], N], ['... its claws on the bark', 'clawLand', [], N], ['the woodpecker knocks', 'peck', [0], N], ['... the third knock', 'peck', [2], N], ['its beak through the wall', 'peckOut', [], N],
    ['into the resin', 'resin', [], N], ['a tug at it', 'resinTug', [1], N], ['... the second', 'resinTug', [2], N], ['torn free', 'resinTear', [], N], ['an acorn taken', 'acorn', [1], N], ['... the third of a row', 'acorn', [3], N],
    ['the owl sets out', 'swoop', [], N], ["out of the tree's top", 'treeOut', [], N], ['the squirrel chatters', 'chatter', [], N], ['it gnaws its nut', 'gnaw', [], N], ['he is an acorn', 'acornPop', [], N], ['the squirrel: "Mine!"', 'voice', ['squirrel', 'Mine!'], N],
    ['the tower grows', 'towerGrow', [2.8]], ['... and stands', 'towerStop'], ['its next rows pop up: the first', 'plop', [0, 12], N], ['... the seventh', 'plop', [6, 12], N], ['... the last', 'plop', [11, 12], N],
  ]],
  ['The signs', [
    ['a board', 'click'], ['BACK, DONE, MENU', 'back', [], N], ['a sign comes down', 'sign', [], N], ['pause', 'pauseOn', [], N], ['on again', 'pauseOff', [], N],
    ['the first tower chosen', 'pick', [1], N], ['the fourth', 'pick', [4], N], ['the seventh', 'pick', [7], N], ["the summary's counter", 'tick'],
  ]],
];

// What stays as long as it is asked for (audio.js weather, rocket, rush): [what the button says, seconds, what is
// asked for at second t of it, whether it is new, and of which of them: the weather by default (rain, breeze, gust,
// leaves), or `rocket` or `rush` (how much of it)]. A gust is weather.js's: its curls show for 0.9 s, then it
// blows, swelling and sinking. The story's ride is story.js's: the braid's end falls fast, and slowly three times.
const gust = (t, at = 0, dur = 2.4) => { const u = t - at; return u < 0 ? 0 : u < 0.9 ? 0.3 * u / 0.9 : u < 0.9 + dur ? 0.9 * Math.sin((Math.PI * (u - 0.9)) / dur) ** 2 : 0; };
// (how fast the braid's end falls in the story, 0..1: fast, and slow where there is something to look at)
const ride = (t) => (t < 0.3 || t > 8.3 ? 0 : Math.max(0, Math.min(1, 0.9 * Math.abs(Math.sin((Math.PI * (t - 0.4)) / 1.75)) ** 1.5)));
export const BEDS = [
  ['rain', 6, (t) => [0.67, 0.22, 0, 0]],
  ['rain in the forest', 6, (t) => [0.67, 0.22, 0, 0.11], N],
  ['a gust', 4, (t) => [0, 0, gust(t), 0], N],
  ['a storm: 20 s, four gusts', 20, (t) => [1, 0.4, gust(t, 1.5) + gust(t, 6.5, 1.9) + gust(t, 11, 2.7) + gust(t, 16, 2.1), 0], N],
  ['the same in the forest', 20, (t) => { const g = gust(t, 1.5) + gust(t, 6.5, 1.9) + gust(t, 11, 2.7) + gust(t, 16, 2.1); return [1, 0.4, g, g + 0.2]; }, N],
  ['a blizzard: 12 s, two gusts', 12, (t) => [0, 0.5, gust(t, 2) + gust(t, 7.5, 2.6), 0], N],
  ['snow falling', 6, (t) => [0, 0.12, 0, 0], N],
  ['a gust in the leaves, on a fine day', 4, (t) => [0, 0, 0, 0.45 * Math.sin((Math.PI * Math.min(t, 3.2)) / 3.2) ** 2], N],
  ["Lord Springalot's rocket", 2.5, () => [1], N, 'rocket'],
  ["the opening story: the night's wind at her window", 5, () => [0, 1, 0, 0], N],
  ["the opening story: the air rushing past on the way down", 8.6, (t) => [ride(t)], N, 'rush'],
  ['a tower grows: the air rushing past', 2.8, (t) => [Math.sin((Math.PI * t) / 2.8) ** 2], N, 'rush'],
];
// The music's moods (src/music.js MOODS): [what the button says, the mood].
export const MUSIC_MOODS = [
  ['the signs: title, towers, stats', 'sign'], ['the treasury', 'vault'], ['a round outside', 'outside'], ['above the trees', 'sky'],
  ['inside the tower', 'inside'], ['a storm', 'storm'], ['the witch is about', 'witch'], ['the lights are out', 'dark'],
  ['a power-up runs', 'power'], ["a round's end, the summary", 'over'], ["in the squirrel's hollow tree", 'hollow'],
];
// One step of a bed: what `ask` says there is at second t is asked of `audio` (its weather, or `method`).
export const askBed = (audio, ask, t, method = 'weather') => { const v = ask(t); if (v) audio[method](...v); };

// What of audio.js is not a sound to list: how it works.
export const INNER = ['constructor', 'unlock', 'use', 'setThroughSilent', 'primeSession', 'setMuted', 'toggleMute', 'tone', 'noise', 'bed', 'hold', 'weather', 'rocket', 'rush', 'cue', 'running', 'ready'];

// `call` on `audio`, rendered into a buffer of `seconds` instead of played: its samples (Float32Array, at `rate`).
// (An effect is all scheduled in the instant it is called, so it is called once and the buffer is rendered.)
export async function render(audio, name, args = [], seconds = 3.2, rate = 44100) {
  const live = audio.ctx, liveMaster = audio.master, liveNoise = audio.noiseBuf, muted = audio.muted, saved = { long: audio.longBuf, wx: audio.wx, jet: audio.jet, air: audio.air };
  const off = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
  audio.muted = false;
  audio.use(off);
  try { audio[name](...args); } finally {
    audio.ctx = live; audio.master = liveMaster; audio.noiseBuf = liveNoise; audio.muted = muted; audio.longBuf = saved.long; audio.wx = saved.wx; audio.jet = saved.jet; audio.air = saved.air;
  }
  return (await off.startRendering()).getChannelData(0);
}
// A bed rendered for `seconds`: `ask(t)` is asked 50 times a second what there is, as the game's world would
// (of the weather, or of `method`).
export async function renderBed(audio, ask, seconds, rate = 44100, method = 'weather') {
  const live = audio.ctx, liveMaster = audio.master, liveNoise = audio.noiseBuf, muted = audio.muted, saved = { long: audio.longBuf, wx: audio.wx, jet: audio.jet, air: audio.air };
  const off = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
  audio.muted = false;
  audio.use(off);
  askBed(audio, ask, 0, method);
  for (let t = 0.02; t < seconds; t += 0.02) off.suspend(t).then(() => { askBed(audio, ask, t, method); off.resume(); });
  const buf = (await off.startRendering()).getChannelData(0);
  audio.ctx = live; audio.master = liveMaster; audio.noiseBuf = liveNoise; audio.muted = muted; audio.longBuf = saved.long; audio.wx = saved.wx; audio.jet = saved.jet; audio.air = saved.air;
  return buf;
}
// The music (src/music.js) rendered for `seconds`: `ask(t)` says 50 times a second which mood is wanted there
// (a name of MOODS, 'hold', or none), as the game does in every frame. `also(t)`: called beside it (effects over it).
export async function renderMusic(audio, music, ask, seconds, rate = 44100, also = null) {
  const live = audio.ctx, liveMaster = audio.master, liveNoise = audio.noiseBuf, muted = audio.muted, saved = { long: audio.longBuf, wx: audio.wx, jet: audio.jet, air: audio.air };
  const off = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
  audio.muted = false;
  audio.use(off);
  music.play(ask(0)); if (also) also(0);
  for (let t = 0.02; t < seconds; t += 0.02) off.suspend(t).then(() => { music.play(ask(t)); if (also) also(t); off.resume(); });
  const buf = (await off.startRendering()).getChannelData(0);
  audio.ctx = live; audio.master = liveMaster; audio.noiseBuf = liveNoise; audio.muted = muted; audio.longBuf = saved.long; audio.wx = saved.wx; audio.jet = saved.jet; audio.air = saved.air;
  music.play(null);      // (its players are built anew on the speaker's context)
  return buf;
}
