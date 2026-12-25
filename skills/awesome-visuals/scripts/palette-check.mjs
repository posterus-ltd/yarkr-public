#!/usr/bin/env node
// Check a colour palette's roles against contrast and restraint rules before any layout work.
// Usage: node palette-check.mjs <palette.json>            one palette object or an array of them
//        node palette-check.mjs --bg '#F6F2EA' --ink '#1C1A17' --muted '#6B655C' --accent '#B4411F' \
//                               [--surface '#FFFDF8'] [--line '#DDD5C7'] [--onAccent '#FFFDF8']
// Roles: bg, ink, muted, accent are required; surface, line, onAccent are optional. Hex only (#rgb or #rrggbb).
// Exit code 1 if any palette has a FAIL. No dependencies.
import { readFileSync } from 'node:fs';

const REQUIRED = ['bg', 'ink', 'muted', 'accent'];
const ROLES = [...REQUIRED, 'surface', 'line', 'onAccent'];

function rgb(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`not a hex colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
const lin = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const luminance = (hex) => { const [r, g, b] = rgb(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
// Chroma: distance between the strongest and weakest channel, 0..1. Near 0 is grey.
function chroma(hex) {
  const [r, g, b] = rgb(hex).map((c) => c / 255);
  return Math.max(r, g, b) - Math.min(r, g, b);
}

function check(p) {
  const rows = [];
  const add = (level, label, value, rule) => rows.push({ level, label, value, rule });
  const ratio = (label, fg, bg, fail, aim) => {
    const c = contrast(fg, bg);
    const level = c < fail ? 'FAIL' : aim && c < aim ? 'warn' : 'ok';
    add(level, label, `${c.toFixed(2)}:1`, aim ? `≥ ${fail} (aim ${aim})` : `≥ ${fail}`);
  };

  for (const role of REQUIRED) if (!p[role]) throw new Error(`missing role "${role}"`);

  ratio('ink on bg', p.ink, p.bg, 4.5, 7);
  ratio('muted on bg', p.muted, p.bg, 4.5);
  ratio('accent on bg (large text, rules, icons)', p.accent, p.bg, 3);
  const accentText = contrast(p.accent, p.bg);
  add(accentText >= 4.5 ? 'ok' : 'note', 'accent as body-size text or links', `${accentText.toFixed(2)}:1`,
    accentText >= 4.5 ? '≥ 4.5' : 'below 4.5: use the accent for large type and shapes only');
  if (p.surface) {
    ratio('ink on surface', p.ink, p.surface, 4.5, 7);
    ratio('muted on surface', p.muted, p.surface, 4.5);
    const s = contrast(p.surface, p.bg);
    add(s > 1.35 ? 'warn' : 'ok', 'surface vs bg', `${s.toFixed(2)}:1`, '≤ 1.35 (a surface is a whisper, not a box)');
  }
  if (p.onAccent) ratio('onAccent on accent', p.onAccent, p.accent, 4.5);
  if (p.line) {
    const l = contrast(p.line, p.bg);
    add(l < 1.1 || l > 2 ? 'warn' : 'ok', 'line vs bg', `${l.toFixed(2)}:1`, '1.1 to 2 (visible, quiet)');
  }

  const pure = (hex) => ['000000', 'ffffff'].includes(rgb(hex).map((c) => c.toString(16).padStart(2, '0')).join(''));
  if (pure(p.bg)) add('warn', 'bg is pure black or white', p.bg, 'tint it slightly towards the palette hue');
  if (pure(p.ink)) add('warn', 'ink is pure black or white', p.ink, 'soften it; pure extremes glare');
  for (const role of ['bg', 'surface', 'ink', 'muted', 'line']) {
    if (!p[role]) continue;
    const c = chroma(p[role]);
    if (c > 0.15) add('warn', `${role} is too colourful for a neutral`, `chroma ${c.toFixed(2)}`, '≤ 0.15');
  }
  const a = chroma(p.accent);
  if (a < 0.25) add('warn', 'accent is close to grey', `chroma ${a.toFixed(2)}`, '≥ 0.25, or it will not read as the accent');
  return rows;
}

function fromFlags(argv) {
  const p = {};
  for (let i = 0; i < argv.length; i += 2) {
    const role = argv[i].replace(/^--/, '');
    if (!ROLES.includes(role) || argv[i + 1] === undefined) throw new Error(`unknown or empty flag: ${argv[i]}`);
    p[role] = argv[i + 1];
  }
  return [p];
}

const argv = process.argv.slice(2);
if (!argv.length) {
  console.error('usage: node palette-check.mjs <palette.json> | --bg # --ink # --muted # --accent # [--surface # --line # --onAccent #]');
  process.exit(2);
}
let palettes;
try {
  palettes = argv[0].startsWith('--') ? fromFlags(argv) : [JSON.parse(readFileSync(argv[0], 'utf8'))].flat();
} catch (e) {
  console.error(`palette-check: ${e.message}`);
  process.exit(2);
}

let failed = 0;
for (const p of palettes) {
  let rows;
  try { rows = check(p); } catch (e) { console.error(`${p.name ?? 'palette'}: ${e.message}`); failed++; continue; }
  const fails = rows.filter((r) => r.level === 'FAIL').length;
  const warns = rows.filter((r) => r.level === 'warn').length;
  if (fails) failed++;
  console.log(`\n${p.name ?? 'palette'}  ${fails ? 'FAIL' : warns ? 'ok, with warnings' : 'ok'}`);
  for (const r of rows) console.log(`  ${r.level.padEnd(4)}  ${r.label.padEnd(40)} ${String(r.value).padEnd(9)} ${r.rule}`);
}
process.exit(failed ? 1 : 0);
