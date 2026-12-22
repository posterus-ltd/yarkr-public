#!/usr/bin/env node
// Bundle a deck into one offline HTML file.
// Usage: node inline.mjs <src/index.html> <assetsDir> <out.html> [--content <bundle.json>]
//  - inlines local <script src="..."> and <link rel="stylesheet" href="..."> (paths relative to the HTML file)
//  - assetsDir/fonts/*  -> window.__FONTS  = { name: "data:font/woff2;base64,..." }
//  - assetsDir/img/*    -> window.__ASSETS = { name: "data:image/png;base64,..." }
//    (keys are file names without extension), injected before the first <script>
//  - --content: the bundle from content.mjs becomes <script type="application/json" id="deck-content">, a block
//    of plain JSON that the app reads at start and that can be edited or replaced in the finished file
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join, extname, basename, resolve } from 'node:path';

const CONTENT_ID = 'deck-content';
const args = process.argv.slice(2);
const contentIndex = args.indexOf('--content');
const contentFile = contentIndex >= 0 ? args[contentIndex + 1] : undefined;
const [src, assetsDir, out] = args.filter((arg, index) => !arg.startsWith('--') && (contentIndex < 0 || index !== contentIndex + 1));
if (!src || !assetsDir || !out || (contentIndex >= 0 && !contentFile)) {
  console.error('usage: node inline.mjs <src/index.html> <assetsDir> <out.html> [--content <bundle.json>]');
  process.exit(2);
}
const root = dirname(resolve(src));
const MIME = {
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
};
const isLocal = (p) => !/^(https?:)?\/\//.test(p) && !p.startsWith('data:');

function dataMap(dir) {
  const map = {};
  if (!existsSync(dir)) return map;
  for (const f of readdirSync(dir)) {
    const full = join(dir, f);
    if (!statSync(full).isFile()) continue;
    const mime = MIME[extname(f).toLowerCase()];
    if (!mime) { console.warn(`skip ${full}: unknown type`); continue; }
    map[basename(f, extname(f))] = `data:${mime};base64,${readFileSync(full).toString('base64')}`;
  }
  return map;
}

let html = readFileSync(src, 'utf8');
const remote = [];

html = html.replace(/<script([^>]*?)\ssrc="([^"]+)"([^>]*)><\/script>/g, (m, a, p, b) => {
  if (!isLocal(p)) { remote.push(p); return m; }
  const code = readFileSync(join(root, p), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script${a}${b}>${code}</script>`;
});
html = html.replace(/<link([^>]*?)rel="stylesheet"([^>]*?)href="([^"]+)"([^>]*)>/g, (m, _a, _b, p) => {
  if (!isLocal(p)) { remote.push(p); return m; }
  return `<style>${readFileSync(join(root, p), 'utf8')}</style>`;
});

const fonts = dataMap(join(assetsDir, 'fonts'));
const assets = dataMap(join(assetsDir, 'img'));
let boot = `<script>window.__FONTS=${JSON.stringify(fonts)};window.__ASSETS=${JSON.stringify(assets)};</script>`;
if (contentFile) {
  // Re-serialised, so a broken bundle fails here; "<" is escaped so no text can close the script element.
  const json = JSON.stringify(JSON.parse(readFileSync(contentFile, 'utf8')), null, 1).replace(/</g, '\\u003c');
  const block = `<script type="application/json" id="${CONTENT_ID}">\n${json}\n</script>`;
  const placeholder = new RegExp(`<script[^>]*\\sid="${CONTENT_ID}"[^>]*>[\\s\\S]*?</script>`);
  if (placeholder.test(html)) html = html.replace(placeholder, () => block);
  else boot = `${block}\n${boot}`;
}
html = html.includes('<script') ? html.replace('<script', () => `${boot}\n<script`) : html.replace('</head>', () => `${boot}\n</head>`);

writeFileSync(out, html);
const mb = (Buffer.byteLength(html) / 1e6).toFixed(1);
console.log(`${out}: ${mb} MB, ${Object.keys(fonts).length} fonts, ${Object.keys(assets).length} images${contentFile ? ', content embedded' : ''}`);
if (remote.length) {
  console.error(`Remote references left (deck won't work offline):\n  ${remote.join('\n  ')}`);
  process.exit(1);
}
