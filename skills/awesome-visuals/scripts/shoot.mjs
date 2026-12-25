#!/usr/bin/env node
// Screenshot a page or artboard at several sizes, add a "squint" copy of each, and count what the design uses.
// Usage: node shoot.mjs <file.html | url> [outDir=shots] [--sizes 1440x900,768x1024,390x844] [--full] [--wait 500]
//   --sizes  viewports to capture. For a fixed artboard pass its own size, e.g. --sizes 1920x1080
//   --full   capture the whole scroll height, not only the first screen
//   --wait   extra milliseconds after load, for entrance animations
// Needs: npm i -D playwright && npx playwright install chromium
// Writes <outDir>/<WxH>.png and <outDir>/<WxH>-squint.png (grey and blurred: what is left is the hierarchy).
import { chromium } from 'playwright';
import { mkdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const valued = new Set(['--sizes', '--wait']);
const positional = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
const target = positional[0];
if (!target) {
  console.error('usage: node shoot.mjs <file.html | url> [outDir] [--sizes WxH,WxH] [--full] [--wait ms]');
  process.exit(2);
}
const outDir = positional[1] ?? 'shots';
const sizes = flag('--sizes', '1440x900,768x1024,390x844').split(',').map((s) => s.split('x').map(Number));
if (sizes.some(([w, h]) => !(w > 0 && h > 0))) {
  console.error('--sizes takes WxH pairs separated by commas, e.g. 1440x900,390x844');
  process.exit(2);
}
const fullPage = args.includes('--full');
const wait = Number(flag('--wait', 500));
const isUrl = /^https?:\/\//.test(target);
if (!isUrl && !existsSync(target)) {
  console.error(`no such file: ${target}`);
  process.exit(2);
}
const url = isUrl ? target : pathToFileURL(resolve(target)).href;
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
let problems = 0;
try {
  for (const [width, height] of sizes) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('requestfailed', (r) => errors.push(`failed to load ${r.url()}`));
    await page.goto(url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(wait);

    const name = `${width}x${height}`;
    await page.screenshot({ path: join(outDir, `${name}.png`), fullPage });

    // Everything below reads the page as the viewer sees it: visible text only.
    const audit = await page.evaluate(() => {
      const families = new Map(), sizes = new Map(), colours = new Map();
      const bump = (map, key, n) => map.set(key, (map.get(key) ?? 0) + n);
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let smallest = Infinity, longest = 0;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent.trim();
        const el = node.parentElement;
        if (!text || !el) continue;
        const cs = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0 || !box.width || !box.height) continue;
        const size = parseFloat(cs.fontSize);
        bump(families, cs.fontFamily.split(',')[0].trim().replace(/["']/g, ''), text.length);
        bump(sizes, Math.round(size * 10) / 10, text.length);
        bump(colours, cs.color, text.length);
        smallest = Math.min(smallest, size);
        // Characters per line, estimated from the block's width, for running text only.
        if (text.length > 200) longest = Math.max(longest, Math.round(box.width / (size * 0.5)));
      }
      const top = (map) => [...map].sort((a, b) => b[1] - a[1]).map(([k]) => k);
      const root = document.scrollingElement;
      return {
        families: top(families), sizes: top(sizes).sort((a, b) => b - a), colours: top(colours),
        smallest: Number.isFinite(smallest) ? smallest : null, longest,
        overflowX: root.scrollWidth - root.clientWidth,
      };
    });

    await page.addStyleTag({ content: `html { filter: grayscale(1) blur(${Math.max(4, Math.round(width / 180))}px) !important; }` });
    await page.screenshot({ path: join(outDir, `${name}-squint.png`), fullPage });

    const warn = [];
    if (audit.families.length > 2) warn.push(`${audit.families.length} font families (keep to 2)`);
    if (audit.sizes.length > 7) warn.push(`${audit.sizes.length} font sizes (keep to a scale of 7 or fewer)`);
    if (audit.colours.length > 5) warn.push(`${audit.colours.length} text colours (ink, muted, accent and their inverses are enough)`);
    if (audit.smallest !== null && audit.smallest < 12) warn.push(`smallest text is ${audit.smallest}px`);
    if (audit.longest > 80) warn.push(`running text is about ${audit.longest} characters per line (aim 45 to 75)`);
    if (audit.overflowX > 0) warn.push(`page is ${audit.overflowX}px wider than the viewport`);
    for (const e of errors) warn.push(`console: ${e}`);
    problems += warn.length;

    console.log(`\n${name}  →  ${join(outDir, name)}.png, ${name}-squint.png`);
    console.log(`  fonts    ${audit.families.join(' · ') || 'none'}`);
    console.log(`  sizes    ${audit.sizes.map((s) => `${s}px`).join(' · ') || 'none'}`);
    console.log(`  colours  ${audit.colours.join(' · ') || 'none'}`);
    for (const w of warn) console.log(`  warn     ${w}`);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(`\n${problems ? `${problems} warning(s). ` : ''}Now open every PNG and look at it.`);
