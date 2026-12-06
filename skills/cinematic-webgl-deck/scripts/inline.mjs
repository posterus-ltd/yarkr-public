#!/usr/bin/env node
// Bundle a deck into one offline HTML file.
// Usage: node inline.mjs <src/index.html> <assetsDir> <out.html>
//  - inlines local <script src="..."> and <link rel="stylesheet" href="..."> (paths relative to the HTML file)
//  - assetsDir/fonts/*  -> window.__FONTS  = { name: "data:font/woff2;base64,..." }
//  - assetsDir/img/*    -> window.__ASSETS = { name: "data:image/png;base64,..." }
//    (keys are file names without extension), injected before the first <script>
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join, extname, basename, resolve } from 'node:path';

const [src, assetsDir, out] = process.argv.slice(2);
if (!src || !assetsDir || !out) {
  console.error('usage: node inline.mjs <src/index.html> <assetsDir> <out.html>');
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
const boot = `<script>window.__FONTS=${JSON.stringify(fonts)};window.__ASSETS=${JSON.stringify(assets)};</script>`;
html = html.includes('<script') ? html.replace('<script', `${boot}\n<script`) : html.replace('</head>', `${boot}\n</head>`);

writeFileSync(out, html);
const mb = (Buffer.byteLength(html) / 1e6).toFixed(1);
console.log(`${out}: ${mb} MB, ${Object.keys(fonts).length} fonts, ${Object.keys(assets).length} images`);
if (remote.length) {
  console.error(`Remote references left (deck won't work offline):\n  ${remote.join('\n  ')}`);
  process.exit(1);
}
