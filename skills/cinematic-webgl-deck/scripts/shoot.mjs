#!/usr/bin/env node
// Screenshot every beat of a cinematic WebGL deck and report console errors, blocked requests and fps.
// Usage: node shoot.mjs <deck.html> [outDir=shots] [--size 1920x1080]
// Needs: npm i -D playwright && npx playwright install chromium
// The deck must expose window.deck as in references/engine-spec.md.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const deckPath = args.find((a) => !a.startsWith('--'));
if (!deckPath) {
  console.error('usage: node shoot.mjs <deck.html> [outDir] [--size WxH]');
  process.exit(2);
}
const outDir = args.filter((a) => !a.startsWith('--'))[1] ?? 'shots';
const sizeArg = args[args.indexOf('--size') + 1];
const [width, height] = (args.includes('--size') ? sizeArg : '1920x1080').split('x').map(Number);
mkdirSync(outDir, { recursive: true });

const base = pathToFileURL(resolve(deckPath)).href + '?quick';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height } });

const errors = [];
const blocked = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
await page.route('**/*', (route) => {
  const url = route.request().url();
  if (url.startsWith('file:') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  blocked.push(url);
  return route.abort();
});

await page.goto(base);
await page.waitForFunction(() => window.deck && window.deck.ready, null, { timeout: 30000 });
await page.evaluate(() => window.deck.ready);
const scenes = await page.evaluate(() => window.deck.scenes.map((s) => ({ id: s.id, beats: s.beats.length })));

let failed = false;
for (const s of scenes) {
  for (let b = 0; b < s.beats; b++) {
    const before = errors.length;
    await page.evaluate(([id, beat]) => window.deck.goto(id, beat), [s.id, b]);
    await page.evaluate(() => window.deck.settled());
    await page.waitForTimeout(300); // let fps average settle on the final pose
    const stats = await page.evaluate(() => ({ ...window.deck.stats }));
    const file = join(outDir, `${s.id}-${b}.png`);
    await page.screenshot({ path: file });
    const newErrors = errors.slice(before);
    if (newErrors.length) failed = true;
    console.log(`${s.id}-${b}\tfps ${stats.fps?.toFixed?.(1) ?? '?'}\tscale ${stats.scale ?? '?'}\t${file}`);
    for (const e of newErrors) console.log(`    ${e}`);
  }
}

if (blocked.length) {
  failed = true;
  console.log('\nNetwork requests (blocked; the deck must be self-contained):');
  for (const u of [...new Set(blocked)]) console.log(`    ${u}`);
}
await browser.close();
console.log(failed ? '\nFAIL: fix the errors above.' : '\nOK: now look at every screenshot.');
process.exit(failed ? 1 : 0);
