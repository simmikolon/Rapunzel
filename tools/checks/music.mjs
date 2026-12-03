// The music (web/src/music.js), measured: nothing here hears it. It is rendered into a buffer in the page
// (web/dev/sounds.js renderMusic: an OfflineAudioContext in the speaker's place, the mood asked for 50 times a
// second as the game asks) and its samples are read; and every note it puts down is written down (music.heard).
//   node tools/checks/music.mjs            (needs the dev server, port 8000)
//   node tools/checks/music.mjs table      prints every mood's numbers
// What is checked:
//   - the score: every bar of the tune is six eighths long, every chord and every mood's table is known;
//   - every mood renders, is there, stays under the effects (PEAK, and RMS between LOW and HIGH) and has no click
//     in it (no sample far from its neighbours); the moods are about as loud as each other; `dark` is the quietest;
//   - it is in tune: every note is on a white key (C major and its minor), in every mood, and the recorder's notes
//     are the tune as it is written, bar by bar, in time (an eighth is a sixth of a bar, a bar a bounce on the spot);
//   - one voice has the tune at a time: no two recorder notes sound together;
//   - it goes round: after the last bar the first one after the intro comes again, the intro does not;
//   - a mood asked for while another plays is taken at the next bar line and not before, and the tune goes on;
//   - a pause holds it (silent soon, then on from where it was), a stop begins it anew at the top with its lead;
//   - frames that take long (a quarter of a second) do not move a note; after the page was away for five seconds it
//     goes on without making up for them;
//   - silent when nobody asks, with MUSIC off (music.on) and with SOUND off (audio.muted);
//   - in the game: the signs have the signs' mood, the countdown none, a round its place's, a pause holds, a fall
//     with no life left ends it; ?music=0 has none, ?music=inside that mood in a round; MUSIC on the settings'
//     sign switches it and is kept.
import { launch, GAME, begin } from './lib.mjs';

const PEAK = 0.12, LOW = 0.006, HIGH = 0.024;      // (the bounce alone peaks at 0.2, a storm's rain is 0.008 RMS)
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
  const { music, MUSIC, MOODS, BARS, FREQ } = await import('/src/music.js');
  const { renderMusic, MUSIC_MOODS } = await import('/dev/sounds.js');
  let seed = 12345;
  Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const RATE = 44100, bar = MUSIC.bar, eighth = bar / 6;
  const rms = (b, from = 0, to = b.length) => { let s = 0; for (let i = Math.floor(from); i < Math.floor(to); i++) s += b[i] * b[i]; return Math.sqrt(s / Math.max(1, Math.floor(to) - Math.floor(from))); };
  const peakOf = (b) => { let p = 0; for (let i = 0; i < b.length; i++) { const a = Math.abs(b[i]); if (a > p) p = a; } return p; };
  // the biggest step between two samples, against the biggest sample: a click is a step as big as the sound itself
  const jump = (b) => { let j = 0; for (let i = 1; i < b.length; i++) { const d = Math.abs(b[i] - b[i - 1]); if (d > j) j = d; } return j; };
  const listen = async (ask, seconds) => {
    const notes = [];
    music.heard = (voice, hz, t, dur, step) => notes.push({ voice, hz, t, dur, step });
    const buf = await renderMusic(audio, music, ask, seconds, RATE);
    music.heard = null;
    return { buf, notes };
  };
  const out = { bar, moods: {}, listed: MUSIC_MOODS.map((m) => m[1]), names: Object.keys(MOODS) };

  // the score
  out.score = { bars: BARS.length, bad: [] };
  for (const [i, B] of BARS.entries()) {
    if (!B.a || !isFinite(B.a.bass)) out.score.bad.push(`bar ${i}: its chord`);
    if (B.tune) { let n = 0, last = 0; B.tune.forEach((x, s) => { if (x) { n += x.n; last = s + x.n; } }); if (last > 6) out.score.bad.push(`bar ${i}: its tune is longer than the bar`); }
  }
  const parts = new Set(BARS.map((b) => b.part));
  for (const [name, M] of Object.entries(MOODS)) for (const P of M.plays) for (const part of parts) if (!P[part]) out.score.bad.push(`${name}: nobody plays in ${part}`);
  const white = new Set(Array.from(FREQ, (f) => Math.round(f * 100)));

  // every mood, a minute of it
  for (const name of Object.keys(MOODS)) {
    const { buf, notes } = await listen(() => name, 62);
    const pitched = notes.filter((n) => n.step >= 0);
    out.moods[name] = {
      peak: peakOf(buf), rms: rms(buf, 4 * RATE, 60 * RATE), jump: jump(buf), notes: notes.length,
      offKey: pitched.filter((n) => !white.has(Math.round(n.hz * 100))).length,
      low: Math.min(...pitched.map((n) => n.hz)), high: Math.max(...pitched.map((n) => n.hz)),
      first: Math.min(...notes.map((n) => n.t)),
      voices: [...new Set(notes.map((n) => n.voice))].sort().join(' '),
      // (how far the notes are off the grid of eighths, at most: the lute is a little, on purpose)
      offGrid: Math.max(...notes.filter((n) => n.voice !== 'lute' && n.voice !== 'bass').map((n) => { const k = (n.t - MUSIC.lead[name === 'sign' ? 'sign' : 'round']) / eighth; return Math.abs(k - Math.round(k)) * eighth; }), 0),
    };
  }

  // the tune as it is written: outside, the recorder's notes of the first pass against the bars
  {
    const { notes } = await listen(() => 'outside', 122);
    const lead = MUSIC.lead.round, flute = notes.filter((n) => n.voice === 'flute');
    const wrong = [];
    let overlap = 0;
    for (let i = 1; i < flute.length; i++) if (flute[i].t < flute[i - 1].t + flute[i - 1].dur - 0.001) overlap++;
    // (bar by bar, as far as the first pass goes and the recorder has the tune)
    let checked = 0;
    for (const [i, B] of BARS.entries()) {
      const who = MOODS.outside.plays[0][B.part];
      if (!B.tune || !who.f) continue;
      B.tune.forEach((x, s) => {
        if (!x) return;
        const t = lead + (i * 6 + s) * eighth, n = flute.find((f) => Math.abs(f.t - t) < 0.01);
        checked++;
        if (!n || n.step !== x.s || Math.abs(n.dur - x.n * eighth) > 0.001) wrong.push(`bar ${i}, eighth ${s}`);
      });
    }
    // it goes round: the bar after the last is the first after the intro, with the next pass's players
    const loopAt = lead + BARS.length * bar, intro = BARS.filter((b) => b.part === 'intro').length;
    const inBar = (k) => notes.filter((n) => n.t >= lead + k * bar - 0.02 && n.t < lead + (k + 1) * bar - 0.02);
    const sig = (list, voice) => list.filter((n) => n.voice === voice).map((n) => n.step).join(',');
    out.tune = { checked, wrong, overlap, total: notes.length,
      again: sig(inBar(BARS.length), 'bass') === sig(inBar(intro), 'bass') && sig(inBar(BARS.length), 'lute') === sig(inBar(intro), 'lute'),
      // (the second pass has the music box in A1 where the first has the recorder)
      turn: inBar(BARS.length).some((n) => n.voice === 'box') && !inBar(intro).some((n) => n.voice === 'box'),
      seconds: loopAt };
  }

  // a mood asked for in the middle of a bar: taken at the next bar line (the minor's notes are two steps down)
  {
    const askAt = MUSIC.lead.round + 5 * bar + 2.5 * eighth;
    const { notes } = await listen((t) => (t < askAt ? 'outside' : 'inside'), 16);
    const line = MUSIC.lead.round + 6 * bar, bass = notes.filter((n) => n.voice === 'bass');
    const before = bass.filter((n) => n.t < line - 0.02), after = bass.filter((n) => n.t >= line - 0.02);
    // (bar 5 is G in the major, its second beat's string D3, step 22; bar 6 is C: in the minor A2, step 19)
    out.change = { last: before[before.length - 1].step, first: after[0].step, at: after[0].t - line, gap: Math.max(...notes.slice(1).map((n, i) => n.t - notes[i].t)) };
  }

  // a pause: held, silent, and on from where it was; a stop: anew
  {
    const { buf, notes } = await listen((t) => (t < 8 ? 'outside' : t < 11 ? 'hold' : 'outside'), 16);
    const flute = notes.filter((n) => n.voice === 'flute'), was = flute.filter((n) => n.t < 8).length, on = flute.filter((n) => n.t >= 11);
    out.pause = { before: rms(buf, 6 * RATE, 8 * RATE), during: rms(buf, 10 * RATE, 11 * RATE), soon: rms(buf, 8.4 * RATE, 9 * RATE), after: rms(buf, 12 * RATE, 14 * RATE), silentFrom: notes.filter((n) => n.t > 8.4 && n.t < 11).length, resumedAt: on.length ? on[0].t : -1, steps: flute.map((n) => n.step).join(',') };
    const whole = (await listen(() => 'outside', 13)).notes.filter((n) => n.voice === 'flute').map((n) => n.step).join(',');
    out.pause.sameTune = whole.startsWith(out.pause.steps.slice(0, Math.max(0, out.pause.steps.length - 12))) && flute.length > was;
  }
  {
    const { buf, notes } = await listen((t) => (t < 8 ? 'outside' : t < 9.5 ? null : 'outside'), 16);
    const again = notes.filter((n) => n.t >= 9.5);
    out.stop = { during: rms(buf, 9 * RATE, 9.5 * RATE), firstAt: again[0].t - 9.5, voice: again[0].voice, fluteAt: again.find((n) => n.voice === 'flute').t - 9.5 };
  }

  // frames that take long, and a page that was away: asked only now and then
  {
    const even = (await listen(() => 'outside', 20)).notes.filter((n) => n.voice === 'flute').map((n) => n.t);
    // (asked every 0.24 s instead of every 0.02 s)
    const slow = [];
    music.heard = (voice, hz, t) => { if (voice === 'flute') slow.push(t); };
    {
      const off = new OfflineAudioContext(1, 20 * RATE, RATE), keep = { ctx: audio.ctx, master: audio.master, noise: audio.noiseBuf, muted: audio.muted };
      audio.muted = false; audio.use(off); music.play('outside');
      for (let t = 0.24; t < 20; t += 0.24) off.suspend(Math.floor(t * RATE / 128) * 128 / RATE).then(() => { music.play('outside'); off.resume(); });
      await off.startRendering();
      audio.ctx = keep.ctx; audio.master = keep.master; audio.noiseBuf = keep.noise; audio.muted = keep.muted; music.play(null);
    }
    out.slow = { n: slow.length, of: even.length, off: Math.max(...slow.map((t, i) => Math.abs(t - even[i]))) };
    // (away from second 6 to second 11)
    const away = [];
    music.heard = (voice, hz, t) => away.push(t);
    {
      const off = new OfflineAudioContext(1, 16 * RATE, RATE), keep = { ctx: audio.ctx, master: audio.master, noise: audio.noiseBuf, muted: audio.muted };
      audio.muted = false; audio.use(off); music.play('outside');
      for (let t = 0.02; t < 16; t += 0.02) if (t < 6 || t > 11) off.suspend(Math.floor(t * RATE / 128) * 128 / RATE).then(() => { music.play('outside'); off.resume(); });
      await off.startRendering();
      audio.ctx = keep.ctx; audio.master = keep.master; audio.noiseBuf = keep.noise; audio.muted = keep.muted; music.play(null);
    }
    music.heard = null;
    out.away = { during: away.filter((t) => t > 6.5 && t < 11).length, burst: away.filter((t) => t >= 11 && t < 11.3).length, after: away.filter((t) => t >= 11.3).length };
  }

  // silent when it is to be
  {
    out.none = peakOf((await listen(() => null, 3)).buf);
    music.on = false;
    out.off = peakOf((await listen(() => 'outside', 4)).buf);
    music.on = true;
    // (SOUND off: audio.muted; renderMusic sets it on for the rendering, so it is said after its first asking)
    const off = new OfflineAudioContext(1, 4 * RATE, RATE), keep = { ctx: audio.ctx, master: audio.master, noise: audio.noiseBuf };
    audio.use(off); audio.muted = true; music.play('outside');
    const n0 = [];
    music.heard = () => n0.push(1);
    for (let t = 0.02; t < 4; t += 0.02) off.suspend(Math.floor(t * RATE / 128) * 128 / RATE).then(() => { music.play('outside'); off.resume(); });
    await off.startRendering();
    music.heard = null;
    audio.ctx = keep.ctx; audio.master = keep.master; audio.noiseBuf = keep.noise; audio.muted = false; music.play(null);
    out.muted = n0.length;
  }
  return out;
});

// in the game
const game = {};
{
  const context = await browser.newContext({ viewport: { width: 432, height: 768 } });
  const p = await context.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  const state = () => p.evaluate(async () => { const { music } = await import('/src/music.js'); const g = window.game; return { mode: g.mode, tune: g.tune, state: music.state, name: music.name, bar: music.bar, on: music.on, set: g.settings.v.music }; });
  const up = async (query) => { await p.goto(`${GAME}/?story=0&origin=0&splash=0${query}`); await p.waitForFunction(() => window.game && window.game.gfx && window.game.mode === 'title', null, { timeout: 60000 }); };
  await up('');
  game.silent = await state();                  // (no tap yet: a browser allows no sound)
  await p.mouse.click(30, 30); await p.waitForTimeout(900);
  game.title = await state();
  await p.keyboard.press('Space'); await p.waitForTimeout(900);
  game.towers = await state();
  await p.keyboard.press('Space'); await p.waitForTimeout(500);
  game.count = await state();
  await p.waitForFunction(() => window.game.mode === 'playing', null, { timeout: 30000 }); await p.waitForTimeout(1200);
  game.round = await state();
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  game.paused = await state();
  await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  game.again = await state();
  // a fall with a life left holds it; with none it is over
  await p.evaluate(() => { const w = window.game.world; w.lives = 3; w.player.die('fell'); });
  await p.waitForTimeout(200);
  game.fallen = await state();
  await p.evaluate(() => { const w = window.game.world; w.lives = 1; });
  await p.waitForTimeout(200);
  game.last = await state();
  // the settings' sign: MUSIC off, kept
  await up('');
  await p.mouse.click(30, 30); await p.waitForTimeout(500);
  await p.evaluate(() => { const g = window.game; g.settings.show(); });
  await p.waitForTimeout(200);
  const zone = await p.evaluate(() => { const g = window.game, z = g.settings.zones().find((z) => z.id === 'set.music'), c = g.canvas.getBoundingClientRect(); return z ? { x: c.left + (z.x + z.w / 2) * c.width / 768, y: c.top + (z.y + z.h / 2) * c.height / (g.canvas.height / (g.canvas.width / 768)) } : null; });
  game.row = !!zone;
  if (zone) { await p.mouse.click(zone.x, zone.y); await p.waitForTimeout(500); }
  game.switched = await state();
  await up('');
  await p.mouse.click(30, 30); await p.waitForTimeout(700);
  game.kept = await state();
  await p.evaluate(() => { const g = window.game; g.settings.v.music = true; g.settings.apply(); g.save(); });
  // the helpers
  await up('&music=0'); await p.mouse.click(30, 30); await p.waitForTimeout(600);
  game.none = await state();
  await up('&music=inside&at=30'); await p.mouse.click(30, 30); await begin(p); await p.waitForTimeout(900);
  game.forced = await state();
  await up('&place=inside&at=30'); await p.mouse.click(30, 30); await begin(p); await p.waitForTimeout(900);
  game.inside = await state();
  await context.close();
}
await browser.close();

const f = (v, n = 4) => v.toFixed(n);
if (table) for (const [name, m] of Object.entries(r.moods)) console.log(`  ${name.padEnd(8)} peak ${f(m.peak, 3)}  rms ${f(m.rms)}  step ${f(m.jump, 3)}  ${String(m.notes).padStart(4)} notes  ${Math.round(m.low)} to ${Math.round(m.high)} Hz  ${m.voices}`);

const fails = [];
const ok = (cond, what) => { if (!cond) fails.push(what); };
ok(!errors.length, `the page has errors: ${errors.join(' | ')}`);
ok(!r.score.bad.length, `the score: ${r.score.bad.join('; ')}`);
ok(r.names.every((n) => r.listed.includes(n)), `a mood is not on web/dev/sounds.html: ${r.names.filter((n) => !r.listed.includes(n)).join(', ')}`);
ok(Math.abs(r.bar - 3300 / 2100) < 1e-9, `a bar is ${f(r.bar)} s: not a bounce on the spot`);
const M = r.moods, loud = Object.entries(M).filter(([n]) => n !== 'dark').map(([, m]) => m.rms);
for (const [name, m] of Object.entries(M)) {
  ok(m.peak <= PEAK, `${name} peaks at ${f(m.peak, 3)}: over ${PEAK}`);
  ok(m.rms >= (name === 'dark' ? LOW * 0.6 : LOW) && m.rms <= HIGH, `${name} is ${f(m.rms)} RMS: not between ${LOW} and ${HIGH}`);
  ok(m.jump < m.peak * 0.8, `${name} has a click in it: a step of ${f(m.jump, 3)} between two samples (its peak is ${f(m.peak, 3)})`);
  ok(m.offKey === 0, `${name} has ${m.offKey} notes off the white keys`);
  ok(m.low > 80 && m.high < 2800, `${name} goes from ${Math.round(m.low)} to ${Math.round(m.high)} Hz`);
  ok(m.offGrid < 0.002, `${name}: a note is ${f(m.offGrid)} s off the beat`);
  ok(Math.abs(m.first - (name === 'sign' ? 0.25 : 0.45)) < 0.02, `${name} begins after ${f(m.first, 2)} s`);
}
ok(Math.max(...loud) / Math.min(...loud) < 1.6, `the moods are not as loud as each other: ${loud.map((v) => f(v)).join(', ')}`);
ok(M.dark.rms < Math.min(...loud), `the dark is not the quietest: ${f(M.dark.rms)}`);
ok(!M.dark.voices.includes('flute') && !M.dark.voices.includes('box'), `in the dark somebody has the tune: ${M.dark.voices}`);
ok(M.outside.voices === 'bass box flute lute tamb', `outside plays ${M.outside.voices}`);
ok(!M.inside.voices.includes('tamb') && !M.sign.voices.includes('tamb'), 'a tambourine where there is to be none');
ok(M.inside.low < M.outside.low, `inside is not lower than outside: ${Math.round(M.inside.low)} and ${Math.round(M.outside.low)} Hz`);
const T = r.tune;
ok(T.checked > 60 && !T.wrong.length, `the recorder does not play the tune as written: ${T.checked} notes looked at, wrong at ${T.wrong.slice(0, 6).join('; ')}`);
ok(T.overlap === 0, `${T.overlap} recorder notes sound into the next`);
ok(T.again && T.turn, `it does not go round as it should: the same bars again ${T.again}, the players take turns ${T.turn}`);
const C = r.change;
ok(C.last === 22 && C.first === 19 && Math.abs(C.at) < 0.02, `a mood asked for in a bar: the bass was at step ${C.last} before the bar line and at ${C.first} after it (${f(C.at, 3)} s off it)`);
ok(C.gap < r.bar / 6 + 0.02, `the tune stops for ${f(C.gap, 2)} s where the mood changes`);
const P = r.pause;
ok(P.before > 0.008 && P.soon < P.before * 0.35 && P.during < 0.0015 && P.after > 0.008, `a pause: ${f(P.before)} before, ${f(P.soon)} half a second into it, ${f(P.during)} later, ${f(P.after)} after`);
ok(P.silentFrom === 0 && P.resumedAt > 11 && P.resumedAt < 11.6 && P.sameTune, `a pause does not hold the tune: ${P.silentFrom} notes in it, on again at ${f(P.resumedAt, 2)}, the same tune ${P.sameTune}`);
const S = r.stop;
ok(S.during < 0.0015 && Math.abs(S.firstAt - 0.45) < 0.03 && S.voice === 'bass' && Math.abs(S.fluteAt - (0.45 + 2 * r.bar)) < 0.03, `after a stop it does not begin anew: ${f(S.during)} while stopped, the first note ${f(S.firstAt, 2)} s after (${S.voice}), the tune ${f(S.fluteAt, 2)} s after`);
ok(r.slow.n === r.slow.of && r.slow.off < 0.001, `slow frames move the notes: ${r.slow.n} of ${r.slow.of}, ${f(r.slow.off)} s off`);
ok(r.away.during === 0 && r.away.burst <= 5 && r.away.after > 20, `the page away: ${r.away.during} notes while it was, ${r.away.burst} at once when it came back, ${r.away.after} after`);
ok(r.none < 1e-6 && r.off < 1e-6 && r.muted === 0, `not silent: ${f(r.none, 6)} with nobody asking, ${f(r.off, 6)} with MUSIC off, ${r.muted} notes with SOUND off`);
const G = game;
ok(G.silent.state === 'off' && G.silent.tune === 'sign', `before a tap: ${JSON.stringify(G.silent)}`);
ok(G.title.state === 'on' && G.title.name === 'sign', `the title: ${JSON.stringify(G.title)}`);
ok(G.towers.state === 'on' && G.towers.name === 'sign' && G.towers.mode === 'towers', `the towers' screen: ${JSON.stringify(G.towers)}`);
ok(G.count.tune === null && G.count.state === 'off', `the countdown: ${JSON.stringify(G.count)}`);
ok(G.round.state === 'on' && G.round.name === 'outside', `a round: ${JSON.stringify(G.round)}`);
ok(G.paused.state === 'held' && G.again.state === 'on' && G.again.bar >= G.round.bar, `a pause: ${JSON.stringify(G.paused)}, then ${JSON.stringify(G.again)}`);
ok(G.fallen.tune === 'hold' && G.fallen.state === 'held', `a fall with lives left: ${JSON.stringify(G.fallen)}`);
ok(G.last.tune === null && G.last.state === 'off', `a fall with none: ${JSON.stringify(G.last)}`);
ok(G.row && G.switched.set === false && G.switched.on === false && G.switched.state === 'off', `MUSIC on the settings' sign: ${JSON.stringify(G.switched)}`);
ok(G.kept.set === false && G.kept.state === 'off', `MUSIC off is not kept: ${JSON.stringify(G.kept)}`);
ok(G.none.tune === null && G.none.state === 'off', `?music=0: ${JSON.stringify(G.none)}`);
ok(G.forced.name === 'inside' && G.forced.mode === 'playing', `?music=inside: ${JSON.stringify(G.forced)}`);
ok(G.inside.name === 'inside', `a round inside: ${JSON.stringify(G.inside)}`);

console.log(`${r.score.bars} bars, ${f(r.bar, 2)} s each, round again after ${Math.round(T.seconds)} s; ${Object.keys(M).length} moods, ${f(Math.min(...loud))} to ${f(Math.max(...loud))} RMS (the dark ${f(M.dark.rms)}), peaks up to ${f(Math.max(...Object.values(M).map((m) => m.peak)), 3)}; ${T.checked} notes of the tune as written`);
if (fails.length) { console.log('FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('music: all good');
