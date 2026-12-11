// The music (web/src/music.js), measured: nothing here hears it. It is rendered into a buffer in the page
// (web/dev/sounds.js renderMusic: an OfflineAudioContext in the speaker's place, the mood asked for 50 times a
// second as the game asks) and its samples are read; and every note it puts down is written down (music.heard).
//   node tools/checks/music.mjs            (needs the dev server, port 8000)
//   node tools/checks/music.mjs table      prints every mood's numbers
// What is checked:
//   - the score: every bar of every piece is as long as its piece's bar (the tune, the answers, what runs under
//     it), every chord, every mood's piece, table and players are known;
//   - every mood renders, is there, stays under the effects (PEAK, and RMS between LOW and HIGH) and has no click
//     in it (no sample far from its neighbours); the moods are about as loud as each other; `dark` is the quietest;
//   - it is in tune: every note is on a white key (C major and its minor), in every mood but the witch's, whose
//     notes are the harmonic minor's (no G, and a G sharp is heard); and the tune is as it is written, bar by bar,
//     in time: the romp's by the recorder outside, the prowl's by the bassoon inside with a bass string an octave
//     under every note of it, the ballad's on the signs, the dash's with what the music box runs under it, the
//     recap's by the lute, the scamper's by the xylophone in the squirrel's tree, with the bassoon an octave
//     under it in its middle part and nowhere else (the romp's and the prowl's eighths are swung: MUSIC.swing; the
//     scamper's are even, and a third quicker); the tower's tune is lower than the forest's; the squirrel's tree
//     is busier than a round outside and has no wood blocks (the woodpecker's knock is a warning);
//   - one voice has the tune at a time: no two recorder notes sound together;
//   - it goes round: after the last bar the first one after the intro comes again, the intro does not, and the
//     players take turns;
//   - a mood asked for while another plays is taken at the next bar line and not before, and the tune goes on;
//   - the witch's is taken on the next beat, with its sting (a run down in the tune's place), is kept for its
//     bars although she is gone, and is left with a run up, inside the tower too (up D minor there, and the
//     prowl goes on in the bar it was left in); a storm's is taken at the bar line with its sting;
//   - a power-up's is taken on the next beat, begins at its top, and is left on the next beat for the bar the
//     round's piece was left in; the next power-up's begins at its top again;
//   - a round's end has the recap, a lute alone, and the signs' ballad follows it on the next beat with its tune;
//   - the treasury's is the other piece: taken at the bar line, in its own time, and the round's goes on where it
//     was when he is out again;
//   - a pause holds it (silent soon, then on from where it was), a stop begins it anew at the top with its lead;
//   - frames that take long (a quarter of a second) do not move a note; after the page was away for five seconds it
//     goes on without making up for them;
//   - silent when nobody asks, with MUSIC off (music.on) and with SOUND off (audio.muted);
//   - which mood a round asks for (moodOf): a power-up, the witch about, a storm, the inside, the treasury, the
//     dark, the sky, the squirrel's tree (that it is asked for in a round is tools/checks/squirrel.mjs);
//   - in the game: the signs have the signs' mood, the countdown none, a round its place's, a pause holds, a fall
//     with no life left ends it and the recap follows; a storm, the witch's scissors and a star have theirs;
//     ?music=0 has none, ?music=inside that mood in a round; MUSIC on the settings' sign switches it and is kept.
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
      for (const line of [B.tune, B.reply, B.fig]) if (line && line.len !== P.steps) out.score.bad.push(`${name} bar ${i}: a line of ${line.len} eighths`);
      if (B.tune && B.reply) B.tune.forEach((x, s) => { if (x) for (let k = s; k < s + x.n; k++) if (B.reply[k]) out.score.bad.push(`${name} bar ${i}: an answer while the tune plays`); });
    }
  }
  const KNOWN = { ballad: 'ursfblt', romp: 'ondxrsflbatkc', prowl: 'gpebnsatkc', dash: 'fiyecj', recap: 'qm', scamper: 'wflgonatcj' };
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
      // (the middle pitch of whoever has the tune)
      tune: ((list) => (list.length ? list.sort((a, b) => a - b)[list.length >> 1] : 0))(notes.filter((n) => n.voice === 'flute' || n.voice === 'reed').map((n) => n.hz)),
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
        if (who.g) { checked++; const n = at('reed'); if (!n || n.step !== x.s + M.shift) wrong.push(`${name} bar ${i}, eighth ${s}: the bassoon`); }
        if (who.p) { checked++; const n = at('bass'); if (!n || n.step !== x.s + M.shift - 7) wrong.push(`${name} bar ${i}, eighth ${s}: the string under the bassoon`); }
        if (who.m) { checked++; const n = notes.find((q) => q.voice === 'lute' && Math.abs(q.t - t) < 0.01 && q.step === x.s + M.shift); if (!n) wrong.push(`${name} bar ${i}, eighth ${s}: the lute's tune`); }
        if (who.b) { checked++; const n = at('box'); if (!n || n.step !== x.s + M.shift + (who.f ? 7 : P.high)) wrong.push(`${name} bar ${i}, eighth ${s}: the music box`); }
        if (who.w) { checked++; const n = at('xylo'); if (!n || n.step !== x.s + M.shift + (who.g ? 7 : 0)) wrong.push(`${name} bar ${i}, eighth ${s}: the xylophone`); }
      });
      if (B.fig && who.i) B.fig.forEach((x, s) => {
        const t = dueOf(P, lead, i, s);
        if (!x || t > seconds - 1) return;
        checked++;
        if (!notes.some((q) => q.voice === 'box' && Math.abs(q.t - t) < 0.01 && q.step === x.s + M.shift)) wrong.push(`${name} bar ${i}, eighth ${s}: what the music box runs`);
      });
      // (and the answers, where somebody answers)
      if (B.reply && who.a) B.reply.forEach((x, s) => {
        const t = dueOf(P, lead, i, s);
        if (!x || t > seconds - 1) return;
        checked++;
        const n = notes.find((q) => (q.voice === 'box' || q.voice === 'flute' || q.voice === 'boing' || (who.w && q.voice === 'xylo')) && Math.abs(q.t - t) < 0.01);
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
    const I = await written('inside', 62), S = await written('sign', 62), D = await written('power', 8), O = await written('over', 18), H = await written('hollow', 48);
    out.tune.checked += I.checked + S.checked + D.checked + O.checked + H.checked;
    out.tune.wrong.push(...I.wrong, ...S.wrong, ...D.wrong, ...O.wrong, ...H.wrong);
    out.tune.parts = [W.checked, I.checked, S.checked, D.checked, O.checked, H.checked];
    // the squirrel's: nobody plays between two eighths (it is not swung), and in its middle part the xylophone is
    // an octave over the bassoon
    const SC = PIECES.scamper, mid = SC.bars.findIndex((b) => b.part === 'B'), t0 = LEAD + mid * SC.bar;
    const xy = H.notes.filter((n) => n.voice === 'xylo'), inMid = (n) => n.t >= t0 - 0.01 && n.t < t0 + 0.9 * SC.bar;
    out.hollow = { even: (xy[1].t - xy[0].t) / (SC.bar / 8), eighth: SC.bar / 8,
      reed: H.notes.filter((n) => n.voice === 'reed' && inMid(n)).map((n) => n.step).join(','), over: xy.filter(inMid).map((n) => n.step - 7).join(','),
      reedElsewhere: H.notes.filter((n) => n.voice === 'reed' && (n.t < t0 - 0.01 || n.t >= t0 + 8 * SC.bar - 0.01)).length };
    const sf = S.notes.filter((n) => n.voice === 'flute');
    for (let i = 1; i < sf.length; i++) if (sf[i].t < sf[i - 1].t + sf[i - 1].dur - 0.001) out.tune.overlap++;
  }

  // a mood asked for in the middle of a bar: taken at the next bar line (the minor's notes are two steps down)
  {
    const askAt = LEAD + 5 * R.bar + 2.5 * beat;
    const { notes } = await listen((t) => (t < askAt ? 'outside' : 'inside'), 16);
    const line = LEAD + 6 * R.bar, bass = notes.filter((n) => n.voice === 'bass');
    const before = bass.filter((n) => n.t < line - 0.02), after = bass.filter((n) => n.t >= line - 0.02);
    // (bar 5 of the romp is F, its third beat's string C3, step 21; the prowl begins with its tune, a D, and the
    // string under it is D3, step 22)
    const times = notes.map((n) => n.t).sort((a, b) => a - b);
    out.change = { last: before[before.length - 1].step, first: after[0].step, at: after[0].t - line, gap: Math.max(...times.slice(1).map((t, i) => t - times[i])),
      reed: notes.filter((n) => n.voice === 'reed' && n.t >= line - 0.02).slice(0, 3).map((n) => n.step).join(','), early: notes.filter((n) => n.voice === 'reed' && n.t < line - 0.02).length };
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

  // the witch inside the tower: her mood is of another piece. Her sting on the next beat, the run up D minor
  // when her bars are over, and the prowl goes on in the bar it was left in
  {
    const Pw = PIECES.prowl, M = MOODS.witch, askAt = LEAD + 5 * Pw.bar + 0.1, gone = askAt + 0.6;
    const { notes } = await listen((t) => (t < askAt || t >= gone ? 'inside' : 'witch'), 24);
    const taken = LEAD + 5.5 * Pw.bar, left = taken + M.stay * R.bar;
    const box = notes.filter((n) => n.voice === 'box'), names = (list) => list.map((n) => n.step).join(',');
    const sting = box.filter((n) => n.t >= taken - 0.01 && n.t < taken + 0.7 * R.bar), up = box.filter((n) => n.t >= left - 0.01 && n.t < left + 0.6 * Pw.bar);
    const reed = notes.filter((n) => n.voice === 'reed');
    out.witchIn = { sting: names(sting), stingAt: sting.length ? sting[0].t - taken : -1, up: names(up), upAt: up.length ? up[0].t - left : -1,
      reedDuring: reed.filter((n) => n.t >= taken - 0.01 && n.t < left - 0.01).length,
      // (bar 5 of the prowl was left in its middle and begins again: the run is in its tune's place, then bar 6)
      after: names(reed.filter((n) => n.t >= left - 0.01).slice(0, 4)), afterAt: (reed.find((n) => n.t >= left - 0.01) || { t: -1 }).t - left, wants: Pw.bars[6].tune.filter(Boolean).slice(0, 4).map((x) => x.s).join(',') };
  }

  // a power-up: its mood on the next beat, from its top; left on the next beat for the bar the romp was left in;
  // and from its top again the next time
  {
    const D = PIECES.dash, askAt = LEAD + 5 * R.bar + 0.1, taken = LEAD + 5.5 * R.bar, endAt = taken + 2 * D.bar + 0.1, back = taken + 2.5 * D.bar;
    const again = back + 2 * R.bar + 0.1, taken2 = back + 2.5 * R.bar;
    const { notes } = await listen((t) => ((t >= askAt && t < endAt) || t >= again ? 'power' : 'outside'), 30);
    const names = (list) => list.map((n) => n.step).join(','), fig = (i) => D.bars[i].fig.filter(Boolean).map((x) => x.s);
    const during = notes.filter((n) => n.t >= taken - 0.02 && n.t < back - 0.02), box = during.filter((n) => n.voice === 'box');
    const flute = notes.filter((n) => n.voice === 'flute' && n.t >= back - 0.02 && n.t < again);
    out.power = {
      firstAt: during.length ? Math.min(...during.map((n) => n.t)) - taken : -1, box: names(box.slice(0, 8)), wants: fig(0).join(','),
      offGrid: Math.max(...box.map((n) => offGrid(D, taken, n.t)), 0), swung: notes.filter((n) => n.voice === 'block' && n.t >= taken - 0.02 && n.t < back - 0.02).length,
      bass: names(during.filter((n) => n.voice === 'bass').slice(0, 4)),
      backAt: flute.length ? flute[0].t - back : -1, tune: names(flute.slice(0, 3)), tuneWants: R.bars[5].tune.filter(Boolean).slice(0, 3).map((x) => x.s).join(','),
      second: names(notes.filter((n) => n.voice === 'box' && n.t >= taken2 - 0.02).slice(0, 4)), secondWants: fig(0).slice(0, 4).join(','),
      quick: !!MOODS.power.quick, brief: !!MOODS.power.brief, early: MUSIC.early,
    };
  }

  // a round's end: the recap, a lute alone; the signs' ballad follows on the next beat, with its tune
  {
    // (asked a tenth of a second into a bar, when the notes of its first quarter are down: taken on its second)
    const C = PIECES.recap, askAt = LEAD + 3 * C.bar + 0.1, taken = LEAD + 3.25 * C.bar;
    const { notes } = await listen((t) => (t < askAt ? 'over' : 'sign'), 16);
    const before = notes.filter((n) => n.t < taken - 0.02), after = notes.filter((n) => n.t >= taken - 0.02);
    out.over = { voices: [...new Set(before.map((n) => n.voice))].sort().join(' '), bar: C.bar, wet: MOODS.over.wet,
      signAt: after.length ? Math.min(...after.map((n) => n.t)) - taken : -1, box: after.filter((n) => n.voice === 'box').slice(0, 3).map((n) => n.step).join(','),
      wants: PIECES.ballad.bars[PIECES.ballad.loop].tune.filter(Boolean).slice(0, 3).map((x) => x.s).join(',') };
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
    const witch = [{ kind: 'crow' }, { kind: 'witch' }], storm = { weather: { kind: 'storm' } }, star = (t, alive = true) => ({ alive, power: 'star', powerT: t });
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
      ['a power-up', moodOf(world({ player: star(6) })), 'power'],
      ['a power-up, the witch about, inside, in the dark', moodOf(world({ player: star(6), enemies: witch, place: { inside: true }, darkness: 0.9 })), 'power'],
      ['a power-up in the treasury', moodOf(world({ player: star(1), vault: {}, place: { inside: true } })), 'power'],
      ["a power-up's last moment", moodOf(world({ player: star(MUSIC.early - 0.1) })), 'outside'],
      ["in the squirrel's hollow tree", moodOf(world({ hollowed: true })), 'hollow'],
      ["in the squirrel's tree, whatever else there is", moodOf(world({ hollowed: true, player: star(6), enemies: witch, darkness: 0.9, bg: storm })), 'hollow'],
      ["in the squirrel's tree, the last heart gone and a life left (the good fairy has it in a moment): it plays on", moodOf(world({ hollowed: true, player: { alive: false }, canRetry: true, fairyComes: true })), 'hollow'],
      ["in the squirrel's tree, none left", moodOf(world({ hollowed: true, player: { alive: false }, fairyComes: true })), null],
      ['fallen in a tower without the good fairy, with a power-up, a life left: a door, it is held', moodOf(world({ player: star(6, false), canRetry: true, route: {}, fairyComes: false })), 'hold'],
      ['fallen in a tower without her, a life left', moodOf(world({ player: { alive: false }, canRetry: true, route: {}, fairyComes: false })), 'hold'],
      ['fallen in a tower, a life left (the good fairy has him in a moment): it plays on', moodOf(world({ player: { alive: false }, canRetry: true, route: {}, fairyComes: true })), 'outside'],
      ['fallen in a tower, none left', moodOf(world({ player: { alive: false }, route: {}, fairyComes: true })), null],
      ['fallen in the endless tower, a life left: it plays on', moodOf(world({ player: { alive: false }, canRetry: true, route: null, fairyComes: true })), 'outside'],
      ['fallen in the endless tower inside, a life left', moodOf(world({ player: { alive: false }, canRetry: true, route: null, fairyComes: true, place: { inside: true } })), 'inside'],
      ['fallen in the endless tower, none left', moodOf(world({ player: { alive: false }, route: null, fairyComes: true })), null],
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
  // (the music is put where a waiting function can see it: one that is asked again and again cannot import)
  const up = async (query) => { await p.goto(`${GAME}/?story=0&origin=0&splash=0${query}`); await p.waitForFunction(() => window.game && window.game.gfx && window.game.mode === 'title', null, { timeout: 60000 }); await p.evaluate(async () => { window.__music = (await import('/src/music.js')).music; }); };
  await up('&stages=1');                        // (a round of the towers: a plain start is the endless climb since 2026-12-07, and the fall without the fairy below wants a stage's door)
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
  // a fall with a life left: the good fairy has him in a moment and it plays on, while he falls and while she
  // holds time (without her, in a tower, a door: it is held); with none it is over
  await p.evaluate(() => { const w = window.game.world; w.lives = 3; w.player.die('fell'); });
  await p.waitForTimeout(200);
  game.fallen = await state();
  await p.waitForFunction(() => window.game.world.held, null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(300);
  game.heldUp = { ...(await state()), held: await p.evaluate(() => window.game.world.held) };
  await p.evaluate(async () => { const { FAIRY } = await import('/src/fairy.js'); const w = window.game.world; FAIRY.towers = false; w.held = false; w.fairy.reset(); w.player.carried = null; w.lives = 3; w.player.die('fell'); });
  await p.waitForTimeout(200);
  game.door = await state();
  // (he is back at the door, and falls again with no life left: no waiting on the clock between the two)
  await p.waitForFunction(() => { const w = window.game.world; return !w.passage && w.player.alive; }, null, { timeout: 20000 }).catch(() => {});
  await p.evaluate(async () => { const { FAIRY } = await import('/src/fairy.js'); FAIRY.towers = true; const w = window.game.world; w.lives = 1; w.player.die('fell'); });
  await p.waitForTimeout(200);
  game.last = await state();
  // a round's end: its own tune first, then the recap under the summary
  // (an endless climb's last life: with one left the good fairy brings him back and the music plays on)
  await up('&at=30'); await p.mouse.click(30, 30); await begin(p);
  await p.evaluate(() => { const w = window.game.world; w.lives = 1; w.player.die('fell'); });
  await p.waitForFunction(() => window.game.mode === 'gameover', null, { timeout: 30000 }).catch(() => {});
  game.ended = await state();
  await p.waitForFunction(() => window.game.tune === 'over' && window.__music.name === 'over', null, { timeout: 30000 }).catch(() => {});
  game.over = await state();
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
  await up('&at=2180&spawn=scissors');      // (in the endless tower she has her scissors from the watchful wall on, 2160 m: journey.js)
  await p.mouse.click(30, 30); await begin(p);
  await p.waitForFunction(() => window.game.world.enemies.some((e) => e.kind === 'scissors' || e.kind === 'witch'), null, { timeout: 30000 }).catch(() => {});
  game.witch = await state();
  await p.waitForFunction(() => window.__music.name === 'witch', null, { timeout: 8000 }).catch(() => {});
  game.witchPlays = await state();
  await up('&at=100&spawn=star'); await p.mouse.click(30, 30); await begin(p);
  await p.waitForFunction(() => !!window.game.world.player.power, null, { timeout: 30000 }).catch(() => {});
  game.power = await state();
  await p.waitForFunction(() => window.__music.name === 'power', null, { timeout: 8000 }).catch(() => {});
  game.powerPlays = await state();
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
ok(M.inside.voices === 'bass block boing box clap flute lute reed tamb', `inside plays ${M.inside.voices}`);
ok(M.power.voices === 'bass box clap flute lute tamb', `a power-up's mood plays ${M.power.voices}`);
ok(M.over.voices === 'bass lute', `a round's end is played by ${M.over.voices}`);
ok(M.sign.voices === 'bass box flute lute' && M.vault.voices === 'bass box lute', `the ballad is played by ${M.sign.voices} on the signs and by ${M.vault.voices} in the treasury`);
ok(M.inside.tune > 0 && M.inside.tune < M.outside.tune * 0.6, `the tower's tune is not lower than the forest's: ${Math.round(M.inside.tune)} and ${Math.round(M.outside.tune)} Hz in the middle`);
ok(M.power.notes > M.storm.notes && M.over.notes < M.sign.notes, `how busy: a power-up ${M.power.notes} notes a minute (a storm ${M.storm.notes}), a round's end ${M.over.notes} (the signs ${M.sign.notes})`);
ok(M.storm.notes > M.outside.notes, `a storm does not drive: ${M.storm.notes} notes a minute, outside ${M.outside.notes}`);
// (the squirrel's tree: the xylophone's, quicker and busier than a round outside, and no wood blocks, which the woodpecker's knock would be lost in)
ok(M.hollow.voices === 'bass boing clap flute lute reed tamb xylo', `the squirrel's tree plays ${M.hollow.voices}`);
ok(M.hollow.notes > M.outside.notes * 1.2, `the squirrel's tree is not busier than a round outside: ${M.hollow.notes} notes a minute, outside ${M.outside.notes}`);
const B = r.pieces.ballad, R = r.pieces.romp, PR = r.pieces.prowl, DA = r.pieces.dash, RC = r.pieces.recap, SC = r.pieces.scamper;
ok(SC.steps === 8 && SC.bars === 36 && SC.loop === 2 && Math.abs(SC.bar - R.bar * 0.75) < 1e-9, `the squirrel's piece: ${JSON.stringify(SC)}`);
const HO = r.hollow;
ok(Math.abs(HO.even - 1) < 0.02 && HO.eighth < 0.15 && HO.reed !== '' && HO.reed === HO.over && HO.reedElsewhere === 0, `the squirrel's tune: its second note ${f(HO.even, 2)} eighths after the first (an eighth is ${f(HO.eighth, 3)} s), the bassoon in its middle part ${HO.reed}, the xylophone an octave over ${HO.over}, the bassoon elsewhere ${HO.reedElsewhere} times`);
ok(B.steps === 6 && R.steps === 8 && R.bars === 38 && B.bars === 38 && PR.bars === 38 && DA.bars === 4 && DA.loop === 0 && RC.bars === 8 && RC.bar > R.bar * 1.1, `the pieces: ${JSON.stringify(r.pieces)}`);
const T = r.tune;
ok(T.parts.every((n) => n > 10) && !T.wrong.length, `the tunes are not played as written: ${T.parts.join(', ')} notes looked at (outside, inside, the signs, a power-up, a round's end, the squirrel's tree), wrong at ${T.wrong.slice(0, 6).join('; ')}`);
ok(T.overlap === 0, `${T.overlap} recorder notes sound into the next`);
ok(T.again && T.turn, `it does not go round as it should: the same bars again ${T.again}, the players take turns ${T.turn}`);
ok(T.swing > 0.52 && T.swing < 0.67, `the romp's first eighth is ${f(T.swing, 2)} of a beat: not swung`);
const C = r.change;
ok(C.last === 21 && C.first === 22 && Math.abs(C.at) < 0.02 && C.early === 0 && C.reed === '29,31,33', `a mood asked for in a bar: the bass was at step ${C.last} before the bar line and at ${C.first} after it (${f(C.at, 3)} s off it), the bassoon began with ${C.reed}, ${C.early} of its notes before the line`);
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
const WI = r.witchIn;
ok(WI.sting.startsWith('39,38,36,34,33') && Math.abs(WI.stingAt) < 0.01 && WI.reedDuring === 0 && WI.up.startsWith('36,37,38,40,43') && Math.abs(WI.upAt) < 0.01 && WI.after === WI.wants && Math.abs(WI.afterAt - 1.5714) < 0.02, `the witch inside the tower: ${JSON.stringify(WI)}`);
const PO = r.power;
ok(PO.quick && PO.brief && PO.early > 0.3 && Math.abs(PO.firstAt) < 0.02 && PO.box === PO.wants && PO.offGrid < 0.002 && PO.swung === 0 && PO.bass === '21,28,21,28', `a power-up's music: ${JSON.stringify(PO)}`);
ok(Math.abs(PO.backAt) < 0.02 && PO.tune === PO.tuneWants && PO.second === PO.secondWants, `after a power-up, and the next one: ${JSON.stringify(PO)}`);
const OV = r.over;
ok(OV.voices === 'bass lute' && OV.wet < 0.1 && Math.abs(OV.signAt) < 0.02 && OV.box === OV.wants, `a round's end and the signs after it: ${JSON.stringify(OV)}`);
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
ok(G.fallen.tune === G.again.tune && G.fallen.state === 'on' && G.heldUp.held && G.heldUp.tune === G.again.tune && G.heldUp.state === 'on', `a fall with lives left, and the good fairy's bubble: ${JSON.stringify(G.fallen)}, ${JSON.stringify(G.heldUp)}`);
ok(G.door.tune === 'hold' && G.door.state === 'held', `a fall with lives left and no fairy (a door): ${JSON.stringify(G.door)}`);
ok(G.last.tune === null && G.last.state === 'off', `a fall with none: ${JSON.stringify(G.last)}`);
ok(G.ended.mode === 'gameover' && G.ended.tune === null && G.over.mode === 'gameover' && G.over.tune === 'over' && G.over.name === 'over' && G.over.state === 'on', `a round's end: ${JSON.stringify(G.ended)}, then ${JSON.stringify(G.over)}`);
ok(G.row && G.switched.set === false && G.switched.on === false && G.switched.state === 'off', `MUSIC on the settings' sign: ${JSON.stringify(G.switched)}`);
ok(G.kept.set === false && G.kept.state === 'off', `MUSIC off is not kept: ${JSON.stringify(G.kept)}`);
ok(G.none.tune === null && G.none.state === 'off', `?music=0: ${JSON.stringify(G.none)}`);
ok(G.forced.name === 'inside' && G.forced.mode === 'playing', `?music=inside: ${JSON.stringify(G.forced)}`);
ok(G.inside.name === 'inside', `a round inside: ${JSON.stringify(G.inside)}`);
ok(G.storm.tune === 'storm' && G.storm.name === 'storm', `a round in a storm: ${JSON.stringify(G.storm)}`);
ok(G.witch.tune === 'witch' && G.witchPlays.name === 'witch', `the witch's scissors in a round: ${JSON.stringify(G.witch)}, then ${JSON.stringify(G.witchPlays)}`);
ok(G.power.tune === 'power' && G.powerPlays.name === 'power', `a star in a round: ${JSON.stringify(G.power)}, then ${JSON.stringify(G.powerPlays)}`);

console.log(`six pieces (the ballad, the romp and the prowl ${R.bars} bars of ${f(r.bar, 2)} s, round again after ${Math.round(R.seconds)} s; the dash ${DA.bars}, the recap ${RC.bars} of ${f(RC.bar, 2)} s, the scamper ${SC.bars} of ${f(SC.bar, 2)} s, round again after ${Math.round(SC.seconds)} s); ${Object.keys(M).length} moods, ${f(Math.min(...loud))} to ${f(Math.max(...loud))} RMS (the dark ${f(M.dark.rms)}), peaks up to ${f(Math.max(...Object.values(M).map((m) => m.peak)), 3)}; ${T.checked} notes of the tunes as written`);
if (fails.length) { console.log('FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('music: all good');
