#!/usr/bin/env node
// skc: deterministic checks for a compiled skill. No dependencies.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const USAGE = `Usage: skc.mjs <skill-dir> [--source <file>]... [--json]

Checks a skill directory (SKILL.md plus references/ and scripts/) and reports token cost,
compression ratio against the source(s), dangling and orphaned files, unexpanded ambiguous
abbreviations, filler phrases and frontmatter problems.

Exit codes: 0 no errors, 1 usage or unreadable input, 2 errors found.`;

const HERE = dirname(fileURLToPath(import.meta.url));
const COLLISIONS = JSON.parse(readFileSync(join(HERE, '..', 'references', 'collisions.json'), 'utf8'));
delete COLLISIONS._comment;

// Phrases that almost always carry no information for a frontier model.
const FILLER = [
  'it is important to', "it's important to", 'make sure to', 'be sure to', 'always remember',
  'best practices', 'best practice is', 'in order to', 'keep in mind', 'it is recommended',
  'as needed', 'where appropriate', 'when appropriate', 'if necessary', 'robust', 'seamless',
  'leverage', 'utilize', 'comprehensive', 'high-quality', 'clean code', 'carefully',
  'note that', 'please', 'basically', 'simply',
];
// Package metadata read by hosts, not by the model.
const METADATA = new Set(['yarkr.yaml', 'LICENSE', 'LICENSE.md', 'NOTICE', 'README.md', '.DS_Store']);

const tokens = (text) => Math.ceil(text.length / 4); // ~4 chars per token; stable across runs.

function parseArgs(argv) {
  const out = { dir: null, sources: [], json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--source') { if (!argv[i + 1]) return null; out.sources.push(argv[++i]); }
    else if (a.startsWith('--')) return null;
    else if (!out.dir) out.dir = a;
    else return null;
  }
  return out.dir ? out : null;
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { fields: null, body: text, offset: 0 };
  const fields = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-zA-Z_-]+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].replace(/^["']|["']$/g, '');
  }
  return { fields, body: text.slice(m[0].length), offset: m[0].split('\n').length - 1 };
}

// Strip fenced code and inline code: identifiers there are not prose.
const proseOnly = (text) => text.replace(/```[\s\S]*?```/g, (b) => b.replace(/[^\n]/g, ' ')).replace(/`[^`\n]*`/g, (s) => ' '.repeat(s.length));

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args) { console.error(USAGE); process.exit(1); }
  const dir = resolve(args.dir);
  const skillPath = join(dir, 'SKILL.md');
  if (!existsSync(skillPath)) { console.error(`No SKILL.md in ${dir}`); process.exit(1); }

  const findings = [];
  const add = (severity, file, line, message) => findings.push({ severity, file, line, message });
  const skill = readFileSync(skillPath, 'utf8');
  const { fields, body, offset } = frontmatter(skill);

  // Frontmatter
  if (!fields) add('error', 'SKILL.md', 1, 'missing YAML frontmatter');
  else {
    if (!fields.name) add('error', 'SKILL.md', 1, 'frontmatter has no name');
    else if (fields.name !== basename(dir)) add('error', 'SKILL.md', 1, `name "${fields.name}" does not match directory "${basename(dir)}"`);
    else if (!/^[a-z0-9][a-z0-9-]*$/.test(fields.name)) add('error', 'SKILL.md', 1, 'name is not kebab-case');
    if (!fields.description) add('error', 'SKILL.md', 1, 'frontmatter has no description');
    else {
      if (fields.description.length > 1024) add('error', 'SKILL.md', 1, `description is ${fields.description.length} chars (max 1024)`);
      if (!/\buse (it )?when\b/i.test(fields.description)) add('warn', 'SKILL.md', 1, 'description names no trigger situations ("Use when …")');
    }
  }

  // Files: dangling links and orphans
  const files = walk(dir).filter((p) => p !== skillPath && !METADATA.has(relative(dir, p)));
  const textFiles = [skillPath, ...files.filter((p) => /\.(md|txt|json|ya?ml)$/.test(p))];
  const allText = textFiles.map((p) => readFileSync(p, 'utf8')).join('\n');
  const linkRe = /(?:\]\(|`|\s)((?:references|scripts|assets)\/[\w./-]+)/g;
  for (const p of textFiles) {
    const text = readFileSync(p, 'utf8');
    for (const m of text.matchAll(linkRe)) {
      const target = m[1].replace(/[).,:;]+$/, '');
      if (!existsSync(join(dir, target))) {
        const line = text.slice(0, m.index).split('\n').length;
        add('error', relative(dir, p), line, `links to missing file ${target}`);
      }
    }
  }
  for (const p of files) {
    const rel = relative(dir, p);
    if (!allText.includes(rel) && !allText.includes(basename(p))) add('warn', rel, 0, 'not referenced from SKILL.md or any reference (orphan)');
  }

  // Prose checks on markdown files
  const acronymCounts = {};
  // SKILL.md is always loaded before a reference, so an expansion there covers the whole skill.
  const skillLower = skill.toLowerCase();
  const isExpanded = (acr, senses, raw) => [raw, skill].some((t) => new RegExp(`\\b${acr}\\s*\\(|\\(${acr}\\)`).test(t))
    || senses.some((s) => raw.toLowerCase().includes(s) || skillLower.includes(s));
  for (const p of textFiles.filter((f) => f.endsWith('.md'))) {
    const rel = relative(dir, p);
    const raw = p === skillPath ? body : readFileSync(p, 'utf8');
    const base = p === skillPath ? offset : 0;
    const prose = proseOnly(raw);
    prose.split('\n').forEach((line, i) => {
      const l = line.toLowerCase();
      for (const f of FILLER) if (l.includes(f)) add('warn', rel, base + i + 1, `filler "${f.trim()}"`);
      for (const m of line.matchAll(/\b[A-Z][A-Z0-9]{1,5}s?\b/g)) {
        const acr = m[0].replace(/s$/, '');
        acronymCounts[acr] = (acronymCounts[acr] || 0) + 1;
      }
    });
    for (const [acr, senses] of Object.entries(COLLISIONS)) {
      const re = new RegExp(`\\b${acr}s?\\b`);
      const idx = prose.search(re);
      if (idx < 0) continue;
      if (!isExpanded(acr, senses, raw)) {
        add('warn', rel, base + prose.slice(0, idx).split('\n').length, `ambiguous "${acr}" (${senses.join(' | ')}): expand once or use the name`);
      }
    }
  }

  // Cost
  const bodyTokens = tokens(body);
  const descTokens = fields?.description ? tokens(fields.description) : 0;
  const refTokens = files.filter((p) => /\.(md|txt|json|ya?ml)$/.test(p)).reduce((n, p) => n + tokens(readFileSync(p, 'utf8')), 0);
  if (bodyTokens > 5000) add('warn', 'SKILL.md', 0, `body is ~${bodyTokens} tokens; move branches and tables to references/`);
  let sourceTokens = null;
  for (const s of args.sources) {
    if (!existsSync(s)) { console.error(`Source not found: ${s}`); process.exit(1); }
    sourceTokens = (sourceTokens || 0) + tokens(readFileSync(s, 'utf8'));
  }

  const report = {
    skill: basename(dir),
    tokens: { description: descTokens, body: bodyTokens, references: refTokens, alwaysLoaded: descTokens, onTrigger: bodyTokens },
    source: sourceTokens === null ? null : { tokens: sourceTokens, ratio: +(sourceTokens / Math.max(bodyTokens, 1)).toFixed(2) },
    abbreviations: Object.fromEntries(Object.entries(acronymCounts).sort((a, b) => b[1] - a[1])),
    findings,
  };

  if (args.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`skill ${report.skill}`);
    console.log(`tokens  description ~${descTokens} (always loaded) · body ~${bodyTokens} (on trigger) · references ~${refTokens} (on demand)`);
    if (report.source) console.log(`source  ~${report.source.tokens} tokens → body ratio ${report.source.ratio}×`);
    const abbr = Object.entries(report.abbreviations).slice(0, 25).map(([k, v]) => `${k}×${v}`).join(' ');
    if (abbr) console.log(`abbrev  ${abbr}`);
    for (const f of findings) console.log(`${f.severity.padEnd(5)} ${f.file}${f.line ? `:${f.line}` : ''}  ${f.message}`);
    const e = findings.filter((f) => f.severity === 'error').length;
    const w = findings.length - e;
    console.log(`${e} error(s), ${w} warning(s)`);
  }
  process.exit(findings.some((f) => f.severity === 'error') ? 2 : 0);
}

main();
