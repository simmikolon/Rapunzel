import { easeOutBack } from './util.js';

// What somebody says: paper in ink, as the scenes have it (story.js,
// finale.js, origin.js) and the good fairy in a round (fairy.js).
const INK = '#3b2a1e', PAPER = '#fffdf6';

// A speech bubble with its middle at (x, y) and its tail toward (tx, ty); `k` pops it up, `out` fades it.
export function speech(g, text, x, y, tx, ty, k, out) {
  const a = Math.min(1, k * 1.5) * out, pop = easeOutBack(k), w = 26 * text.length + 44, h = 64;
  const l = Math.round(x - (w / 2) * pop), top = Math.round(y - (h / 2) * pop), ww = Math.round(w * pop), hh = Math.round(h * pop);
  // the tail: three steps toward whoever speaks
  for (let i = 1; i <= 3; i++) { const f = i / 4, s = 16 - i * 4; g.rect(Math.round(x + (tx - x) * f * 0.9 - s / 2 - 4), Math.round(y + (ty - y) * f - s / 2 - 4), s + 8, s + 8, INK, a); }
  for (let i = 1; i <= 3; i++) { const f = i / 4, s = 16 - i * 4; g.rect(Math.round(x + (tx - x) * f * 0.9 - s / 2), Math.round(y + (ty - y) * f - s / 2), s, s, PAPER, a); }
  g.rect(l + 8, top - 4, ww - 16, hh + 8, INK, a); g.rect(l - 4, top + 8, ww + 8, hh - 16, INK, a); g.rect(l, top, ww, hh, INK, a);
  g.rect(l + 8, top, ww - 16, hh, PAPER, a); g.rect(l, top + 8, ww, hh - 16, PAPER, a); g.rect(l + 4, top + 4, ww - 8, hh - 8, PAPER, a);
  if (k > 0.6) g.text(text, x, y + 2, 22, INK, 'center', false, { alpha: a });
}
