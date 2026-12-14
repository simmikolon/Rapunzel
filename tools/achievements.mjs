// The images of the Game Center achievements, made from the game's own sprites: saves every canvas of
// web/dev/achievements.html (1024 x 1024 each, named by the achievement's ID, and an overview of them in Game
// Center's circle), and with Python's PIL, where there is one, takes the alpha channel out of the medals (App
// Store Connect wants them flattened).
//   python3 tools/serve.py                  (in another terminal)
//   node tools/achievements.mjs [out dir]   (default: docs/gamecenter/achievements)
import { mkdirSync, writeFileSync } from 'fs';
import { execFileSync } from 'child_process';
import { launch, GAME } from './checks/lib.mjs';
const out = process.argv[2] || 'docs/gamecenter/achievements';
mkdirSync(out, { recursive: true });
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(GAME + '/dev/achievements.html');
await page.waitForFunction(() => window.__achievements, null, { timeout: 60000 });
const pictures = await page.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => ({ name: c.dataset.name, w: c.width, h: c.height, png: c.toDataURL('image/png').split(',')[1] })));
const files = [];
for (const p of pictures) {
  const file = `${out}/${p.name}.png`;
  writeFileSync(file, Buffer.from(p.png, 'base64'));
  if (p.name !== 'overview') files.push(file);
  console.log(`${file}  ${p.w} x ${p.h}`);
}
try {
  execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nfor f in sys.argv[1:]:\n    Image.open(f).convert("RGB").save(f, optimize=True)', ...files]);
  console.log('flattened (RGB, no alpha)');
} catch (_) { console.log('not flattened: python3 with PIL not found'); }
if (errors.length) console.log('ERRORS:', errors.join(' | '));
await browser.close();
process.exit(errors.length ? 1 : 0);
