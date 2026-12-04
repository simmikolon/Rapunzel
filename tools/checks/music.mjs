// The music (web/src/music.js), measured: nothing here hears it. It is rendered into a buffer in the page
// (web/dev/sounds.js renderMusic: an OfflineAudioContext in the speaker's place, the mood asked for 50 times a
// second as the game asks) and its samples are read; and every note it puts down is written down (music.heard).
//   node tools/checks/music.mjs            (needs the dev server, port 8000)
//   node tools/checks/music.mjs table      prints every mood's numbers
// What is checked:
//   - the score: every bar of both pieces is as long as its piece's bar (the tune and the answers), every chord,
//     every mood's piece, table and players are known;
//   - every mood renders, is there, stays under the effects (PEAK, and RMS between LOW and HIGH) and has no click
//     in it (no sample far from its neighbours); the moods are about as loud as each other; `dark` is the quietest;
//   - it is in tune: every note is on a white key (C major and its minor), in every mood but the witch's, whose
//     notes are the harmonic minor's (no G, and a G sharp is heard); and the tune is as it is written, bar by bar,
//     in time: the romp's by the recorder outside, the minor's by the low recorder and the music box inside, the
//     ballad's on the signs (the romp's eighths are swung: MUSIC.swing);
//   - one voice has the tune at a time: no two recorder notes sound together;
//   - it goes round: after the last bar the first one after the intro comes again, the intro does not, and the
//     players take turns;
//   - a mood asked for while another plays is taken at the next bar line and not before, and the tune goes on;
//   - the witch's is taken on the next beat, with its sting (a run down in the tune's place), is kept for its
//     bars although she is gone, and is left with a run up; a storm's is taken at the bar line with its sting;
//   - the treasury's is the other piece: taken at the bar line, in its own time, and the round's goes on where it
//     was when he is out again;
//   - a pause holds it (silent soon, then on from where it was), a stop begins it anew at the top with its lead;
//   - frames that take long (a quarter of a second) do not move a note; after the page was away for five seconds it
//     goes on without making up for them;
//   - silent when nobody asks, with MUSIC off (music.on) and with SOUND off (audio.muted);
//   - which mood a round asks for (moodOf): the witch about, a storm, the inside, the treasury, the dark, the sky;
//   - in the game: the signs have the signs' mood, the countdown none, a round its place's, a pause holds, a fall
//     with no life left ends it; a storm and the witch's scissors have theirs; ?music=0 has none, ?music=inside
//     that mood in a round; MUSIC on the settings' sign switches it and is kept.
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
  const { music, MUSIC, MOODS, PIECES, FREQ, SHARP, moodOf } = await import('/src/music.js');
  const { TREELINE_Y } = await import('/src/altitude.js');
  const { renderMusic, MUSIC_MOODS } = await import('/dev/sounds.js');
  let seed = 12345;
  Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const RATE = 44100, bar = MUSIC.bar, R = PIECES.romp, beat = R.bar / 4, LEAD = MUSIC.lead.round;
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
  const leadOf = (name) => MUSIC.lead[name === 'sign' ? 'sign' : 'round'];
  // (when the eighth s of bar i of a piece is due, and how far a time is off the piece's grid of eighths)
  const dueOf = (P, lead, i, s) => lead + (i + P.off[s]) * P.bar;
  const offGrid = (P, lead, t) => { const x = (((t - lead) / P.bar) % 1 + 1) % 1; let d = 1; for (const o of P.off) d = Math.min(d, Math.abs(x - o)); return d * P.bar; };
  const key = (f) => Math.round(f * 100);
  const white = new Set(Array.from(FREQ, key)), sharp = new Set(Array.from(SHARP, key)), gSharp = new Set(Array.from(SHARP, key).filter((k) => !white.has(k)));
  const out = { bar, moods: {}, listed: MUSIC_MOODS.map((m) => m[1]), names: Object.keys(MOODS), pieces: {} };

  // the score
  out.score = { bad: [] };
  for (const [name, P] of Object.entries(PIECES)) {
    out.pieces[name] = { bars: P.bars.length, loop: P.loop, steps: P.steps, bar: P.bar, seconds: (P.bars.length - P.loop) * P.bar };
    if (Math.abs(P.off[P.steps] - 1) > 1e-6 || P.off[0] !== 0) out.score.bad.push(`${name}: its eighths do not fill the bar`);
    for (let s = 1; s <= P.steps; s++) if (!(P.off[s] > P.off[s - 1])) out.score.bad.push(`${name}: its eighths are out of order`);
    for (const [i, B] of P.bars.entries()) {
      if (!B.a || !isFinite(B.a.bass) || !B.a.st.every(isFinite)) out.score.bad.push(`${name} bar ${i}: its chord`);
      for (const line of [B.tune, B.reply]) if (line && line.len !== P.steps) out.score.bad.push(`${name} bar ${i}: a line of ${line.len} eighths`);
      if (B.tune && B.reply) B.tune.forEach((x, s) => { if (x) for (let k = s; k < s + x.n; k++) if (B.reply[k]) out.score.bad.push(`${name} bar ${i}: an answer while the tune plays`); });
    }
  }
  const KNOWN = { ballad: 'ursfblt', romp: 'ondxrsflbatkc' };
  for (const [name, M] of Object.entries(MOODS)) {
    const P = PIECES[M.piece];
    if (!P) { out.score.bad.push(`${name}: its piece`); continue; }
    for (const T of M.plays) for (const part of new Set(P.bars.map((b) => b.part))) {
      if (!T[part]) out.score.bad.push(`${name}: nobody plays in ${part}`);
      else for (const ch of Object.keys(T[part])) if (!KNOWN[M.piece].includes(ch)) out.score.bad.push(`${name}: who is ${ch} in ${part}?`);
    }
  }

  // every mood, a minute of it
  for (const [name, M] of Object.entries(MOODS)) {
    const { buf, notes } = await listen(() => name, 62);
    const pitched = notes.filter((n) => n.step >= 0), P = PIECES[M.piece], keys = M.sharp ? sharp : white;
    out.moods[name] = {
      peak: peakOf(buf), rms: rms(buf, 4 * RATE, 60 * RATE), jump: jump(buf), notes: notes.length,
      offKey: pitched.filter((n) => n.voice !== 'block' && !keys.has(key(n.hz))).length,
      leading: pitched.filter((n) => gSharp.has(key(n.hz))).length,
      low: Math.min(...pitched.map((n) => n.hz)), high: Math.max(...pitched.map((n) => n.hz)),
      first: Math.min(...notes.map((n) => n.t)),
      voices: [...new Set(notes.map((n) => n.voice))].sort().join(' '),
      // (how far the notes are off the grid of eighths, at most: the lute is a little, on purpose)
      offGrid: Math.max(...notes.filter((n) => n.voice !== 'lute' && n.voice !== 'bass').map((n) => offGrid(P, leadOf(name), n.t)), 0),
    };
  }

  // the tune as it is written: a mood's first pass against its piece's bars (the recorder, the low recorder, the
  // music box, each where the mood's table has it)
  const written = async (name, seconds) => {
    const M = MOODS[name], P = PIECES[M.piece], lead = leadOf(name);
    const { notes } = await listen(() => name, seconds);
    const wrong = [];
    let checked = 0;
    for (const [i, B] of P.bars.entries()) {
      const who = M.plays[0][B.part];
      if (B.tune) B.tune.forEach((x, s) => {
        const t = dueOf(P, lead, i, s);
        if (!x || t > seconds - 1) return;
        const len = (P.off[s + x.n] - P.off[s]) * P.bar * (P.steps === 6 ? 1 : 0.88);
        const at = (voice) => notes.find((n) => n.voice === voice && Math.abs(n.t - t) < 0.01);
        if (who.f || who.l) { checked++; const n = at('flute'); if (!n || n.step !== x.s + M.shift - (who.l ? 7 : 0) || Math.abs(n.dur - len) > 0.001) wrong.push(`${name} bar ${i}, eighth ${s}: the recorder`); }
        if (who.b) { checked++; const n = at('box'); if (!n || n.step !== x.s + M.shift + (who.f ? 7 : 0)) wrong.push(`${name} bar ${i}, eighth ${s}: the music box`); }
      });
      // (and the answers, where somebody answers)
      if (B.reply && who.a) B.reply.forEach((x, s) => {
        const t = dueOf(P, lead, i, s);
        if (!x || t > seconds - 1) return;
        checked++;
        const n = notes.find((q) => (q.voice === 'box' || q.voice === 'flute' || q.voice === 'boing') && Math.abs(q.t - t) < 0.01);
        if (!n || n.step !== x.s + M.shift || (n.voice === 'boing') !== !!x.boing) wrong.push(`${name} bar ${i}, eighth ${s}: the answer`);
      });
    }
    return { checked, wrong, notes };
  };
  {
    const W = await written('outside', 122), notes = W.notes, flute = notes.filter((n) => n.voice === 'flute');
    let overlap = 0;
    for (let i = 1; i < flute.length; i++) if (flute[i].t < flute[i - 1].t + flute[i - 1].dur - 0.001) overlap++;
    // it goes round: the bar after the last is the first after the intro, with the next pass's players
    const inBar = (k) => notes.filter((n) => n.t >= LEAD + k * R.bar - 0.02 && n.t < LEAD + (k + 1) * R.bar - 0.02);
    const sig = (list, voice) => list.filter((n) => n.voice === voice).map((n) => n.step).join(',');
    const last = R.bars.length, first = R.loop;
    out.tune = { checked: W.checked, wrong: W.wrong, overlap,
      again: sig(inBar(last), 'bass') === sig(inBar(first), 'bass') && sig(inBar(last), 'lute') === sig(inBar(first), 'lute') && sig(inBar(last), 'bass') !== '',
      // (the second pass has the music box in A1 where the first has the recorder)
      turn: inBar(last).some((n) => n.voice === 'box') && !inBar(last).some((n) => n.voice === 'flute') && inBar(first).some((n) => n.voice === 'flute') && !inBar(first).some((n) => n.voice === 'box'),
      // (the swing: the second eighth of a beat comes late)
      swing: (flute[1].t - flute[0].t) / beat };
    const I = await written('inside', 62), S = await written('sign', 62);
    out.tune.checked += I.checked + S.checked;
    out.tune.wrong.push(...I.wrong, ...S.wrong);
    const sf = S.notes.filter((n) => n.voice === 'flute');
    for (let i = 1; i < sf.length; i++) if (sf[i].t < sf[i - 1].t + sf[i - 1].dur - 0.001) out.tune.overlap++;
  }

  // a mood asked for in the middle of a bar: taken at the next bar line (the minor's notes are two steps down)
  {
    const askAt = LEAD + 5 * R.bar + 2.5 * beat;
    const { notes } = await listen((t) => (t < askAt ? 'outside' : 'inside'), 16);
    const line = LEAD + 6 * R.bar, bass = notes.filter((n) => n.voice === 'bass');
    const before = bass.filter((n) => n.t < line - 0.02), after = bass.filter((n) => n.t >= line - 0.02);
    // (bar 5 is F in the major, its third beat's string C3, step 21; bar 6 is C: in the minor A2, step 19)
    const times = notes.map((n) => n.t).sort((a, b) => a - b);
    out.change = { last: before[before.length - 1].step, first: after[0].step, at: after[0].t - line, gap: Math.max(...times.slice(1).map((t, i) => t - times[i])),
      run: notes.filter((n) => n.voice === 'box' && n.t >= line - 0.02 && n.t < line + R.bar).length };
  }

  // the witch: taken on the next beat with her sting, kept for her bars, left with a run up
  {
    const M = MOODS.witch, askAt = LEAD + 5 * R.bar + 0.1, gone = askAt + 0.6;
    const { notes } = await listen((t) => (t < askAt || t >= gone ? 'outside' : 'witch'), 22);
    const taken = LEAD + 5.5 * R.bar, left = LEAD + (6 + M.stay) * R.bar;
    const box = notes.filter((n) => n.voice === 'box'), names = (list) => list.map((n) => n.step).join(',');
    const sting = box.filter((n) => n.t >= taken - 0.01 && n.t < taken + 0.75 * R.bar), up = box.filter((n) => n.t >= left - 0.01 && n.t < left + 0.6 * R.bar);
    const hers = notes.filter((n) => gSharp.has(key(n.hz)));
    out.witch = {
      stingAt: sting.length ? sting[0].t - taken : -1, sting: names(sting), stingHz: sting.length ? sting[0].hz : 0,
      // (while the sting runs, nobody has the tune)
      tuneInSting: notes.filter((n) => n.voice === 'flute' && n.t >= taken - 0.01 && n.t < taken + 5 * (R.bar / 8)).length,
      before: notes.filter((n) => n.voice === 'flute' && n.t < taken - 0.01 && n.t > taken - R.bar / 2).length,
      firstHers: hers.length ? hers[0].t - taken : -1, lastHers: hers.length ? left - hers[hers.length - 1].t : -1,
      up: names(up), upAt: up.length ? up[0].t - left : -1,
      // (her bass: long, short, long, long)
      bass: notes.filter((n) => n.voice === 'bass' && n.t >= LEAD + 6 * R.bar - 0.02 && n.t < LEAD + 7 * R.bar - 0.02).map((n) => Math.round(((n.t - LEAD) / R.bar - 6) * 8)).join(','),
      waver: M.waver, quick: !!M.quick, stay: M.stay,
    };
    // a storm: at the bar line, with its sting
    const askStorm = LEAD + 5 * R.bar + 0.1;
    const S = await listen((t) => (t < askStorm ? 'outside' : 'storm'), 14);
    const line = LEAD + 6 * R.bar, sbox = S.notes.filter((n) => n.voice === 'box' && n.t >= line - 0.01 && n.t < line + 0.8 * R.bar);
    out.storm = { sting: names(sbox), at: sbox.length ? sbox[0].t - line : -1, early: S.notes.filter((n) => n.t > askStorm && n.t < line - 0.02 && n.voice === 'flute' && n.step < 30).length,
      bass: S.notes.filter((n) => n.voice === 'bass' && n.t >= line + R.bar - 0.02 && n.t < line + 2 * R.bar - 0.02).length };
  }

  // the treasury: the other piece at the bar line, and the round's goes on where it was
  {
    const B = PIECES.ballad, askAt = LEAD + 5 * R.bar + 0.3, line = LEAD + 6 * R.bar, outAt = line + 2.4 * B.bar, back = line + 3 * B.bar;
    const { notes } = await listen((t) => (t < askAt || t >= outAt ? 'outside' : 'vault'), 24);
    const there = notes.filter((n) => n.t >= line - 0.02 && n.t < back - 0.02), after = notes.filter((n) => n.t >= back - 0.02);
    out.vault = {
      first: there.length ? there[0].t - line : -1, voices: [...new Set(there.map((n) => n.voice))].sort().join(' '),
      offGrid: Math.max(...there.filter((n) => n.voice === 'box').map((n) => offGrid(B, line, n.t)), 0),
      // (back in bar 6 of the romp, the theme's fifth bar: E5 G5 C6 by the recorder)
      tune: after.filter((n) => n.voice === 'flute').slice(0, 3).map((n) => n.step).join(','), wants: R.bars[6].tune.filter(Boolean).slice(0, 3).map((x) => x.s).join(','),
      backAt: after.length ? after[0].t - back : -1,
    };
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
    const even = (await listen(() => 'outside', 20)).notes.filter((n) => n.voice === 'flute' && n.t < 19.5).map((n) => n.t);
    // (asked every 0.24 s instead of every 0.02 s)
    const slow = [];
    music.heard = (voice, hz, t) => { if (voice === 'flute' && t < 19.5) slow.push(t); };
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

  // which mood a round asks for
  {
    const world = (o = {}) => ({ player: { alive: true }, canRetry: false, darkness: 0, vault: null, enemies: [{ kind: 'crow' }], place: { inside: false }, bg: { weather: { kind: 'clear' } }, cam: { y: 2000 }, ...o });
    const witch = [{ kind: 'crow' }, { kind: 'witch' }], storm = { weather: { kind: 'storm' } };
    out.asks = [
      ['a round among the trees', moodOf(world()), 'outside'],
      ['rain', moodOf(world({ bg: { weather: { kind: 'rain' } } })), 'outside'],
      ['above the trees', moodOf(world({ cam: { y: TREELINE_Y + 100 } })), 'sky'],
      ['inside', moodOf(world({ place: { inside: true } })), 'inside'],
      ['a storm', moodOf(world({ bg: storm })), 'storm'],
      ['a blizzard above the trees', moodOf(world({ bg: { weather: { kind: 'blizzard' } }, cam: { y: TREELINE_Y + 100 } })), 'storm'],
      ['a storm outside while he is inside', moodOf(world({ bg: storm, place: { inside: true } })), 'inside'],
      ['the witch', moodOf(world({ enemies: witch })), 'witch'],
      ['her scissors, in a storm', moodOf(world({ enemies: [{ kind: 'scissors' }], bg: storm })), 'witch'],
      ['the witch, inside', moodOf(world({ enemies: witch, place: { inside: true } })), 'witch'],
      ['the treasury, the witch outside it', moodOf(world({ enemies: witch, vault: {}, place: { inside: true } })), 'vault'],
      ['the dark', moodOf(world({ darkness: 0.8, enemies: witch })), 'dark'],
      ['fallen, a life left', moodOf(world({ player: { alive: false }, canRetry: true })), 'hold'],
      ['fallen, none left', moodOf(world({ player: { alive: false } })), null],
    ].filter(([, got, want]) => got !== want).map(([what, got, want]) => `${what}: ${got}, not ${want}`);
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
  // a storm, and the witch with her scissors
  await up('&weather=storm&at=100'); await p.mouse.click(30, 30); await begin(p); await p.waitForTimeout(900);
  game.storm = await state();
  await up('&at=300&spawn=scissors'); await p.mouse.click(30, 30); await begin(p);
  await p.waitForFunction(() => window.game.world.enemies.some((e) => e.kind === 'scissors' || e.kind === 'witch'), null, { timeout: 30000 }).catch(() => {});
  game.witch = await state();
  await p.waitForFunction(async () => (await import('/src/music.js')).music.name === 'witch', null, { timeout: 8000 }).catch(() => {});
  game.witchPlays = await state();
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
  ok(m.offKey === 0, `${name} has ${m.offKey} notes off its keys`);
  ok(name === 'witch' ? m.leading > 20 : m.leading === 0, `${name} has ${m.leading} leading notes (G sharp)`);
  ok(m.low > 80 && m.high < 2800, `${name} goes from ${Math.round(m.low)} to ${Math.round(m.high)} Hz`);
  ok(m.offGrid < 0.002, `${name}: a note is ${f(m.offGrid)} s off the beat`);
  ok(Math.abs(m.first - (name === 'sign' ? 0.25 : 0.45)) < 0.02, `${name} begins after ${f(m.first, 2)} s`);
}
ok(Math.max(...loud) / Math.min(...loud) < 1.6, `the moods are not as loud as each other: ${loud.map((v) => f(v)).join(', ')}`);
ok(M.dark.rms < Math.min(...loud), `the dark is not the quietest: ${f(M.dark.rms)}`);
ok(!M.dark.voices.includes('flute') && !M.dark.voices.includes('box'), `in the dark somebody has the tune: ${M.dark.voices}`);
ok(M.outside.voices === 'bass block boing box clap flute lute tamb', `outside plays ${M.outside.voices}`);
ok(M.witch.voices === 'bass block box flute lute', `the witch's mood plays ${M.witch.voices}`);
ok(M.sign.voices === 'bass box flute lute' && M.vault.voices === 'bass box lute', `the ballad is played by ${M.sign.voices} on the signs and by ${M.vault.voices} in the treasury`);
ok(M.inside.low < M.outside.low, `inside is not lower than outside: ${Math.round(M.inside.low)} and ${Math.round(M.outside.low)} Hz`);
ok(M.storm.notes > M.outside.notes, `a storm does not drive: ${M.storm.notes} notes a minute, outside ${M.outside.notes}`);
const B = r.pieces.ballad, R = r.pieces.romp;
ok(B.steps === 6 && R.steps === 8 && R.bars === 38 && B.bars === 38, `the pieces: ${JSON.stringify(r.pieces)}`);
const T = r.tune;
ok(T.checked > 400 && !T.wrong.length, `the tune is not played as written: ${T.checked} notes looked at, wrong at ${T.wrong.slice(0, 6).join('; ')}`);
ok(T.overlap === 0, `${T.overlap} recorder notes sound into the next`);
ok(T.again && T.turn, `it does not go round as it should: the same bars again ${T.again}, the players take turns ${T.turn}`);
ok(T.swing > 0.52 && T.swing < 0.67, `the romp's first eighth is ${f(T.swing, 2)} of a beat: not swung`);
const C = r.change;
ok(C.last === 21 && C.first === 19 && Math.abs(C.at) < 0.02, `a mood asked for in a bar: the bass was at step ${C.last} before the bar line and at ${C.first} after it (${f(C.at, 3)} s off it)`);
ok(C.gap < R.bar / 4 + 0.02, `the tune stops for ${f(C.gap, 2)} s where the mood changes`);
const Wi = r.witch;
// (her sting: G sharp, F, D, B, A, by the music box: steps 39, 38, 36, 34, 33, the first of them 830.6 Hz)
ok(Wi.quick && Wi.stay >= 2 && Wi.waver > 15, `the witch's mood: quick ${Wi.quick}, stays ${Wi.stay} bars, wavers ${Wi.waver} cents`);
ok(Math.abs(Wi.stingAt) < 0.01 && Wi.sting.startsWith('39,38,36,34,33') && Math.abs(Wi.stingHz - 830.61) < 0.5, `the witch's sting: ${f(Wi.stingAt, 3)} s off the beat she is taken on, steps ${Wi.sting}, its first note ${f(Wi.stingHz, 1)} Hz`);
ok(Wi.tuneInSting === 0 && Wi.before > 0, `the tune and the sting: ${Wi.tuneInSting} recorder notes in the sting, ${Wi.before} in the half bar before`);
ok(Wi.firstHers >= -0.01 && Wi.firstHers < 0.02 && Wi.lastHers > 0 && Wi.lastHers < R.bar, `the witch's notes: the first ${f(Wi.firstHers, 2)} s after she is taken, the last ${f(Wi.lastHers, 2)} s before her bars are over`);
ok(Wi.up.startsWith('35,36,37,39,42') && Math.abs(Wi.upAt) < 0.01, `the witch gone: the run up is ${Wi.up}, ${f(Wi.upAt, 3)} s off the bar line`);
ok(Wi.bass === '0,3,4,6', `the witch's bass is on the eighths ${Wi.bass}`);
const St = r.storm;
ok(St.sting.startsWith('40,39,37,36,35,33') && Math.abs(St.at) < 0.01 && St.early === 0 && St.bass === 4, `a storm: its sting ${St.sting}, ${f(St.at, 3)} s off the bar line, ${St.early} of its notes before it, ${St.bass} bass notes to a bar`);
const V = r.vault;
ok(Math.abs(V.first) < 0.02 && V.voices === 'bass box lute' && V.offGrid < 0.002 && V.tune === V.wants && Math.abs(V.backAt) < 0.02, `the treasury in a round: ${JSON.stringify(V)}`);
const P = r.pause;
ok(P.before > 0.008 && P.soon < P.before * 0.35 && P.during < 0.0015 && P.after > 0.008, `a pause: ${f(P.before)} before, ${f(P.soon)} half a second into it, ${f(P.during)} later, ${f(P.after)} after`);
ok(P.silentFrom === 0 && P.resumedAt > 11 && P.resumedAt < 11.6 && P.sameTune, `a pause does not hold the tune: ${P.silentFrom} notes in it, on again at ${f(P.resumedAt, 2)}, the same tune ${P.sameTune}`);
const S = r.stop;
ok(S.during < 0.0015 && Math.abs(S.firstAt - 0.45) < 0.03 && S.voice === 'bass' && Math.abs(S.fluteAt - (0.45 + 2 * r.bar)) < 0.03, `after a stop it does not begin anew: ${f(S.during)} while stopped, the first note ${f(S.firstAt, 2)} s after (${S.voice}), the tune ${f(S.fluteAt, 2)} s after`);
ok(r.slow.n === r.slow.of && r.slow.off < 0.001, `slow frames move the notes: ${r.slow.n} of ${r.slow.of}, ${f(r.slow.off)} s off`);
ok(r.away.during === 0 && r.away.burst <= 8 && r.away.after > 20, `the page away: ${r.away.during} notes while it was, ${r.away.burst} at once when it came back, ${r.away.after} after`);
ok(r.none < 1e-6 && r.off < 1e-6 && r.muted === 0, `not silent: ${f(r.none, 6)} with nobody asking, ${f(r.off, 6)} with MUSIC off, ${r.muted} notes with SOUND off`);
ok(!r.asks.length, `the mood a round asks for: ${r.asks.join('; ')}`);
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
ok(G.storm.tune === 'storm' && G.storm.name === 'storm', `a round in a storm: ${JSON.stringify(G.storm)}`);
ok(G.witch.tune === 'witch' && G.witchPlays.name === 'witch', `the witch's scissors in a round: ${JSON.stringify(G.witch)}, then ${JSON.stringify(G.witchPlays)}`);

console.log(`the ballad ${B.bars} bars and the romp ${R.bars}, ${f(r.bar, 2)} s each, round again after ${Math.round(R.seconds)} s; ${Object.keys(M).length} moods, ${f(Math.min(...loud))} to ${f(Math.max(...loud))} RMS (the dark ${f(M.dark.rms)}), peaks up to ${f(Math.max(...Object.values(M).map((m) => m.peak)), 3)}; ${T.checked} notes of the tunes as written`);
if (fails.length) { console.log('FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('music: all good');
