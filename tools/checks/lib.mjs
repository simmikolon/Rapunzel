// Shared by the checks: Playwright's Chromium with software WebGL, and where things are.
import { createRequire } from 'module';
import { mkdirSync } from 'fs';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch (_) { pw = require('/opt/node-tools/node_modules/playwright'); }
export const launch = () => pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
export const GAME = process.env.GAME_URL || 'http://localhost:8000';      // tools/serve.py
export const SITE = process.env.SITE_URL || 'http://localhost:8002';      // tools/serve.py --site 8002
export const OUT = process.env.OUT || 'check-out';                        // where pictures go (ignored by git)
mkdirSync(OUT, { recursive: true });
// A round begun from the title: PLAY, and on the towers' screen it leads to (a round of the towers is begun from
// there) CLIMB, until the round runs. (An endless climb and a start at a stage begin at the first.)
export const begin = async (page, timeout = 20000) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game.mode !== 'title', null, { timeout: 6000 }).catch(() => {});
  if (await page.evaluate(() => window.game.mode === 'towers')) { await page.waitForTimeout(450); await page.keyboard.press('Space'); }
  await page.waitForFunction(() => window.game.mode === 'playing', null, { timeout });
};
