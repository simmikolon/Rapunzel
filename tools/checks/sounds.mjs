// The sounds (web/src/audio.js), measured: nothing here hears them. Every effect is rendered into a buffer in the
// page (web/dev/sounds.js render: an OfflineAudioContext in the speaker's place) and its samples are read.
//   node tools/checks/sounds.mjs            (needs the dev server, port 8000)
//   node tools/checks/sounds.mjs table      prints every sound's numbers
// What is checked:
//   - every sound of audio.js is in the list behind web/dev/sounds.html, and every entry of the list is a sound;
//   - each one renders without an error, is there (not silent), leaves room (no louder alone than PEAK of full
//     scale, behind the master's half) and has ended within its buffer;
//   - what is for the ear only (birds, an owl, a drop, the rooms' pieces) stays under the game's own sounds;
//   - a run of suns goes up a scale, five steps and no further, and begins again after a rest;
//   - the beds: rain and wind are there while they are asked for and silent soon after nobody asks (a pause, a
//     menu); the rain is half of what it was until 2026-12-03 and still heard; the wind is not steady under a steady gust; no two gusts sound alike; a storm's gust is quieter
//     than the one voice it was until 2026-12-03; the leaves are heard only where they are asked for; the rocket
//     is there while it burns and gone when it stops, and so is the air rushing past (the story's ride, a tower growing);
//   - a thing that is only drawn (audio.js cue) is silent at first sight and heard once each time its beat changes.
import { launch, GAME } from './lib.mjs';

const PEAK = 0.45, AMBIENT_PEAK = 0.07;
// a gust at its height as the one voice of before 2026-12-03 rendered it (the loudest quarter second's RMS,
// measured with this file's own method on the old audio.js): the wind is to stay under WIND_UNDER of it
const OLD_GUST = 0.0067, WIND_UNDER = 0.8;
// a storm's rain as it was until 2026-12-03 (the RMS of its hiss alone, this file's method): Simon found it loud
const OLD_RAIN = 0.0172, RAIN_UNDER = 0.6;
const table = process.argv[2] === 'table';
const browser = await launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`${GAME}/dev/sounds.html`);
await page.waitForFunction(() => window.__soundsReady, null, { timeout: 20000 });

const r = await page.evaluate(async () => {
  const { audio } = await import('/src/audio.js');
  const { SOUNDS, BEDS, INNER, render, renderBed } = await import('/dev/sounds.js');
  // (the same dice every time: a gust's voice and a bird's phrase are rolled)
  let seed = 12345;
  Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const RATE = 44100;
  const rms = (b, from = 0, to = b.length) => { let s = 0; for (let i = from; i < to; i++) s += b[i] * b[i]; return Math.sqrt(s / Math.max(1, to - from)); };
  const measure = (b) => {
    let peak = 0, last = 0, first = -1;
    for (let i = 0; i < b.length; i++) { const a = Math.abs(b[i]); if (a > peak) peak = a; if (a > 0.002) { last = i; if (first < 0) first = i; } }
    return { peak, from: Math.max(0, first) / RATE, len: last / RATE, rms: rms(b, Math.max(0, first), last + 1) };
  };
  // the loudest and the quietest stretch of `win` seconds between two instants
  const windows = (b, win, from, to) => { let hi = 0, lo = Infinity; for (let t = from; t + win <= to; t += win) { const v = rms(b, Math.floor(t * RATE), Math.floor((t + win) * RATE)); hi = Math.max(hi, v); lo = Math.min(lo, v); } return { hi, lo }; };
  // how often it crosses nothing, a second: higher for a higher pitched noise
  const crossings = (b, from, to) => { let n = 0; for (let i = Math.floor(from * RATE) + 1; i < Math.floor(to * RATE); i++) if ((b[i - 1] < 0) !== (b[i] < 0)) n++; return n / (to - from); };
  const out = { sounds: [], missing: [], unknown: [], failed: [] };

  // the list and audio.js agree
  const listed = new Set(), proto = Object.getPrototypeOf(audio);
  for (const [, list] of SOUNDS) for (const [, name] of list) listed.add(name);
  for (const name of Object.getOwnPropertyNames(proto)) if (!INNER.includes(name) && typeof Object.getOwnPropertyDescriptor(proto, name).value === 'function' && !listed.has(name)) out.missing.push(name);
  for (const name of listed) if (typeof audio[name] !== 'function') out.unknown.push(name);

  // every effect
  for (const [group, list] of SOUNDS) {
    for (const [label, name, args = [], isNew] of list) {
      if (typeof audio[name] !== 'function') continue;
      try { out.sounds.push({ group, label, name, isNew: !!isNew, ...measure(await render(audio, name, args, name === 'towerGrow' ? 4.5 : 3.2)), room: name === 'towerGrow' ? 4.4 : 3.1 }); }
      catch (e) { out.failed.push(`${name}: ${e.message}`); }
    }
  }

  // a run of suns
  const off = new OfflineAudioContext(1, 4096, RATE), was = { ctx: audio.ctx, master: audio.master, noise: audio.noiseBuf, muted: audio.muted };
  audio.muted = false; audio.use(off);
  const run = [];
  for (let i = 0; i < 8; i++) { audio.sun(); run.push(audio.sunRun); }
  audio.sunAt = -9; audio.sun();
  out.sunRun = run; out.sunAgain = audio.sunRun;
  // a thing that is only drawn
  let heard = 0;
  const tweet = audio.tweet; audio.tweet = () => { heard++; };
  const cues = [];
  for (const n of [4, 4, 4, 5, 5, 6]) { audio.cue(77, n, 'tweet'); cues.push(heard); }
  audio.tweet = tweet;
  out.cues = cues;
  audio.ctx = was.ctx; audio.master = was.master; audio.noiseBuf = was.noise; audio.muted = was.muted;

  // the beds
  const gust = BEDS.find((b) => b[0] === 'a gust')[2], storm = BEDS.find((b) => b[0].startsWith('a storm'))[2];
  const beds = out.beds = {};
  {
    const b = await renderBed(audio, storm, 20);
    beds.storm = { peak: measure(b).peak, ...windows(b, 0.25, 0.5, 20) };
  }
  {
    // a storm's rain by itself
    const b = await renderBed(audio, () => [1, 0, 0, 0], 5);
    beds.rain = rms(b, 2 * RATE, 5 * RATE);
  }
  {
    // asked for two seconds (a gust at its height, and rain), then nobody asks: a pause, a menu
    const b = await renderBed(audio, (t) => (t < 2 ? [1, 0.4, 0.9, 0.5] : null), 4);
    beds.hush = { while: rms(b, RATE, 2 * RATE), after: rms(b, 3.2 * RATE, 4 * RATE) };
  }
  {
    // a gust held at its height: what it does by itself
    const b = await renderBed(audio, () => [0, 0, 0.9, 0], 14);
    beds.steady = windows(b, 0.5, 2, 14);
  }
  {
    // eight gusts, each a new one: how loud at its height, how high pitched
    const loud = [], pitch = [];
    for (let i = 0; i < 8; i++) { const b = await renderBed(audio, gust, 3.6); loud.push(windows(b, 0.25, 0.5, 3.5).hi); pitch.push(Math.round(crossings(b, 1.6, 2.6))); }
    beds.gusts = { loud, pitch };
  }
  {
    const quiet = await renderBed(audio, () => [0, 0.4, 0, 0], 4), leafy = await renderBed(audio, () => [0, 0.4, 0, 1], 4);
    const hf = (b) => { let s = 0; for (let i = 2 * RATE + 1; i < 4 * RATE; i++) { const d = b[i] - b[i - 1]; s += d * d; } return Math.sqrt(s / (2 * RATE)); };      // (what is high in it: the leaves)
    beds.leaves = { without: hf(quiet), with: hf(leafy) };
  }
  {
    const b = await renderBed(audio, (t) => (t < 1 ? [0, 0, 0, 0] : null), 1.2);
    beds.nothing = measure(b).peak;
  }
  {
    // the rocket: it burns for a second (renderBed asks all the way: the last 0.4 s are cut off by hand)
    const off2 = new OfflineAudioContext(1, 2 * RATE, RATE), keep = { ctx: audio.ctx, master: audio.master, noise: audio.noiseBuf, muted: audio.muted };
    audio.muted = false; audio.use(off2); audio.rocket(1);
    for (let t = 0.02; t < 1; t += 0.02) off2.suspend(t).then(() => { audio.rocket(1); off2.resume(); });
    const b = (await off2.startRendering()).getChannelData(0);
    audio.ctx = keep.ctx; audio.master = keep.master; audio.noiseBuf = keep.noise; audio.muted = keep.muted; audio.jet = null; audio.wx = null; audio.air = null; audio.longBuf = null;
    beds.rocket = { peak: measure(b).peak, while: rms(b, 0.3 * RATE, RATE), after: rms(b, 1.5 * RATE, 2 * RATE) };
  }
  {
    // the air rushing past: at full speed for two seconds, at a tenth of it (a look on the story's way down), then nobody asks
    const b = await renderBed(audio, (t) => (t < 2 ? [1] : t < 4 ? [0.1] : null), 5.5, RATE, 'rush');
    beds.rush = { peak: measure(b).peak, fast: rms(b, RATE, 2 * RATE), slow: rms(b, 3 * RATE, 4 * RATE), after: rms(b, 5 * RATE, 5.5 * RATE) };
  }
  return out;
});
await browser.close();

const f = (v, n = 3) => v.toFixed(n);
if (table) {
  let group = '';
  for (const s of r.sounds) {
    if (s.group !== group) { group = s.group; console.log(`\n${group}`); }
    console.log(`  ${s.isNew ? '*' : ' '} ${(s.label + ' (' + s.name + ')').padEnd(52)} peak ${f(s.peak)}  rms ${f(s.rms)}  ${f(s.from, 2)} to ${f(s.len, 2)} s`);
  }
  console.log('\n(* new)');
}

const fails = [];
const ok = (cond, what) => { if (!cond) fails.push(what); };
ok(!errors.length, `the page has errors: ${errors.join(' | ')}`);
ok(!r.failed.length, `sounds that throw: ${r.failed.join(' | ')}`);
ok(!r.missing.length, `in audio.js and not in web/dev/sounds.js: ${r.missing.join(', ')}`);
ok(!r.unknown.length, `in web/dev/sounds.js and not in audio.js: ${r.unknown.join(', ')}`);
for (const s of r.sounds) {
  ok(s.peak >= 0.004, `${s.name} (${s.label}) is silent: peak ${f(s.peak, 4)}`);
  ok(s.peak <= PEAK, `${s.name} (${s.label}) is too loud by itself: peak ${f(s.peak)}`);
  ok(s.len < s.room, `${s.name} (${s.label}) has not ended after ${s.room} s`);
  if (s.group.startsWith('For the ear only') && s.isNew) ok(s.peak <= AMBIENT_PEAK, `${s.name} (${s.label}) is for the ear only and too loud for that: peak ${f(s.peak)}`);
}
ok(r.sunRun.join() === '0,1,2,3,4,5,5,5', `a run of suns goes up by ${r.sunRun.join()}`);
ok(r.sunAgain === 0, 'a sun after a rest does not begin the run again');
ok(r.cues.join() === '0,0,0,1,1,2', `a thing that is only drawn was heard ${r.cues.join()}`);
const B = r.beds;
ok(B.storm.peak < 0.3, `a storm's beds peak at ${f(B.storm.peak)}`);
ok(B.storm.lo > 0.002, `a storm falls silent between its gusts: ${f(B.storm.lo, 4)}`);
ok(B.rain < OLD_RAIN * RAIN_UNDER && B.rain > OLD_RAIN * 0.2, `a storm's rain is ${f(B.rain, 4)}: not between 0.2 and ${RAIN_UNDER} of the ${OLD_RAIN} it was`);
ok(B.hush.while > 0.005 && B.hush.after < 0.0002, `the beds after nobody asks: ${f(B.hush.while, 4)} while, ${f(B.hush.after, 5)} after`);
ok(B.nothing < 0.0005, `no weather is not silent: ${f(B.nothing, 5)}`);
ok(B.steady.hi / B.steady.lo > 1.25, `a gust held is steady: ${f(B.steady.lo, 4)} to ${f(B.steady.hi, 4)}`);
const loud = B.gusts.loud, pitch = B.gusts.pitch, mean = loud.reduce((a, b) => a + b, 0) / loud.length;
ok(Math.max(...pitch) / Math.min(...pitch) > 1.3, `the gusts are pitched alike: ${pitch.join(', ')} crossings a second`);
ok(Math.max(...loud) / Math.min(...loud) > 1.25, `the gusts are as loud as each other: ${loud.map((v) => f(v, 4)).join(', ')}`);
ok(mean < OLD_GUST * WIND_UNDER, `a gust is ${f(mean, 4)} at its height: not under ${WIND_UNDER} of the ${OLD_GUST} it was`);
ok(mean > OLD_GUST * 0.3, `a gust is ${f(mean, 4)} at its height: hardly heard`);
ok(B.leaves.with > B.leaves.without * 1.5, `the leaves are not heard: ${f(B.leaves.without, 5)} without, ${f(B.leaves.with, 5)} with`);
ok(B.rush.fast > 0.004 && B.rush.fast < 0.012 && B.rush.slow < B.rush.fast * 0.25 && B.rush.after < 0.0003 && B.rush.peak < 0.3, `the air rushing past: ${f(B.rush.fast, 4)} at full speed, ${f(B.rush.slow, 4)} at a tenth of it, ${f(B.rush.after, 5)} after, peak ${f(B.rush.peak)}`);
ok(B.rocket.while > 0.01 && B.rocket.after < 0.0005 && B.rocket.peak < 0.3, `the rocket: ${f(B.rocket.while, 4)} while it burns, ${f(B.rocket.after, 5)} after, peak ${f(B.rocket.peak)}`);

console.log(`${r.sounds.length} sounds rendered (${r.sounds.filter((s) => s.isNew).length} new); a gust ${f(mean, 4)} at its height (it was ${OLD_GUST}), pitched ${Math.min(...pitch)} to ${Math.max(...pitch)}; a storm ${f(B.storm.lo, 4)} to ${f(B.storm.hi, 4)}, its rain ${f(B.rain, 4)} (it was ${OLD_RAIN}); the air rushing past ${f(B.rush.fast, 4)}`);
if (fails.length) { console.log('FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('sounds: all good');
