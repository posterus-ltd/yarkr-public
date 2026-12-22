#!/usr/bin/env node
// Validate a deck's content folder and compile it into one bundle with every locale resolved.
// Usage: node content.mjs <contentDir> <out.json> [--scenes <dir>] [--pseudo] [--strict]
//   --scenes  also check the scene files: plain data only, known stations, known text keys
//   --pseudo  add the locale "zz" with every text wrapped in ⟦ ⟧, to find text that is hard-coded
//   --strict  an untranslated text is an error instead of a warning
// The layout of the folder and of the bundle is in references/content-model.md.
// Also usable from a dev server: import { compileContent } from './content.mjs'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const BUNDLE_SCHEMA = 1;
export const PSEUDO_LOCALE = 'zz';
const GATES = ['open', 'beast', 'boss', 'cache'];
const GUARDED = ['beast', 'boss'];
const MAX_GUARDED_SHARE = 1 / 3;
/** Keys that hold structure, not words. A translation never touches them. */
const STRUCTURAL_KEYS = new Set(['id', 'type', 'gate', 'data']);
const SCENE_FILE = /\.scene\.(js|mjs|json)$/;
const PLACEHOLDER = /\{[a-zA-Z][\w.]*\}/g;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const placeholdersOf = (text) => [...new Set(text.match(PLACEHOLDER) ?? [])].sort().join(' ');
const at = (path) => path.join('.') || '(root)';

/** Every translatable string in a value, as [path, text]. */
function* textLeaves(value, path = []) {
  if (typeof value === 'string') yield [path, value];
  else if (Array.isArray(value)) for (const [index, item] of value.entries()) yield* textLeaves(item, [...path, index]);
  else if (isObject(value)) {
    for (const [key, item] of Object.entries(value)) if (!STRUCTURAL_KEYS.has(key)) yield* textLeaves(item, [...path, key]);
  }
}

const valueAt = (value, path) => path.reduce((node, key) => (node == null ? undefined : node[key]), value);

/** A translation may only restate texts that exist in the source, with the same placeholders. */
function checkOverlay(source, overlay, file, report, path = []) {
  if (overlay === null || overlay === undefined) return;
  if (typeof overlay === 'string') {
    if (typeof source !== 'string') report.error(`${file}: ${at(path)} is not a text in the source`);
    else if (placeholdersOf(source) !== placeholdersOf(overlay)) {
      report.error(`${file}: ${at(path)} must keep the placeholders ${placeholdersOf(source) || '(none)'}`);
    }
    return;
  }
  if (Array.isArray(overlay) !== Array.isArray(source) || isObject(overlay) !== isObject(source)) {
    report.error(`${file}: ${at(path)} has another shape than the source`);
    return;
  }
  if (!Array.isArray(overlay) && !isObject(overlay)) {
    report.error(`${file}: ${at(path)} is not text; numbers and flags belong to the source only`);
    return;
  }
  for (const [key, item] of Array.isArray(overlay) ? overlay.entries() : Object.entries(overlay)) {
    if (STRUCTURAL_KEYS.has(key)) report.error(`${file}: ${at([...path, key])} is structure and cannot be translated`);
    else if (source[key] === undefined) report.error(`${file}: ${at([...path, key])} does not exist in the source`);
    else checkOverlay(source[key], item, file, report, [...path, key]);
  }
}

/** The source with every text the overlay restates replaced; everything else falls back to the source. */
function translate(source, overlay) {
  if (overlay === null || overlay === undefined) return source;
  if (typeof source === 'string') return typeof overlay === 'string' ? overlay : source;
  if (Array.isArray(source)) return source.map((item, index) => translate(item, overlay[index]));
  if (isObject(source)) {
    return Object.fromEntries(Object.entries(source).map(([key, item]) => [key, STRUCTURAL_KEYS.has(key) ? item : translate(item, overlay[key])]));
  }
  return source;
}

const pseudoText = (text) => `⟦${text}⟧`;
const pseudoTranslate = (source) => {
  if (typeof source === 'string') return pseudoText(source);
  if (Array.isArray(source)) return source.map(pseudoTranslate);
  if (isObject(source)) {
    return Object.fromEntries(Object.entries(source).map(([key, item]) => [key, STRUCTURAL_KEYS.has(key) ? item : pseudoTranslate(item)]));
  }
  return source;
};

function createReport(isStrict) {
  const errors = [];
  const warnings = [];
  return {
    errors,
    warnings,
    error: (message) => errors.push(message),
    warn: (message) => warnings.push(message),
    untranslated: (message) => (isStrict ? errors : warnings).push(message),
  };
}

function readJson(file, report, { isOptional = false } = {}) {
  if (!existsSync(file)) {
    if (!isOptional) report.error(`${file}: missing`);
    return undefined;
  }
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (cause) {
    report.error(`${file}: not valid JSON (${cause.message})`);
    return undefined;
  }
}

function checkManifest(deck, file, report) {
  if (!isObject(deck)) return false;
  const { sourceLocale, locales, sections } = deck;
  if (typeof deck.id !== 'string') report.error(`${file}: "id" is missing`);
  if (!Array.isArray(locales) || locales.length === 0) report.error(`${file}: "locales" must list at least the source locale`);
  else if (!locales.includes(sourceLocale)) report.error(`${file}: "sourceLocale" must be one of "locales"`);
  if (locales?.includes(PSEUDO_LOCALE)) report.error(`${file}: the locale "${PSEUDO_LOCALE}" is reserved for --pseudo`);
  if (!Array.isArray(sections) || sections.length === 0) report.error(`${file}: "sections" must list the section ids in talk order`);
  else if (new Set(sections).size !== sections.length) report.error(`${file}: "sections" lists an id twice`);
  return report.errors.length === 0;
}

function checkSection(section, id, file, report) {
  if (!isObject(section)) return;
  if (section.id !== id) report.error(`${file}: "id" must be "${id}", the file's name`);
  if (typeof section.type !== 'string') report.error(`${file}: "type" is missing; it picks the slide component`);
  if (typeof section.title !== 'string' || section.title.trim() === '') report.error(`${file}: "title" is missing`);
  if (section.gate !== undefined && !GATES.includes(section.gate)) report.error(`${file}: "gate" must be one of ${GATES.join(', ')}`);
}

/** The rules from the quest table that can be read off the data. */
function checkGates(sections, report) {
  const road = sections.filter((section) => section.gate !== 'cache');
  if (road.length === 0) return report.error('every section is a cache: the road has no station');
  if (GUARDED.includes(road[0].gate)) report.error(`"${road[0].id}" is the first station and must be open`);
  for (const section of road.slice(0, -1)) {
    if (section.gate === 'boss') report.error(`"${section.id}" is a boss, but only the last station on the road may be one`);
  }
  const guarded = road.filter((section) => GUARDED.includes(section.gate)).length;
  if (guarded > Math.ceil(road.length * MAX_GUARDED_SHARE)) {
    report.warn(`${guarded} of ${road.length} stations are guarded; a third at most keeps it a talk`);
  }
}

function resolveLocale({ locale, contentDir, source, report }) {
  const folder = join(contentDir, 'i18n', locale);
  const resolveOne = (sourceValue, relativeFile) => {
    const file = join(folder, relativeFile);
    const overlay = readJson(file, report, { isOptional: true });
    if (overlay === undefined) {
      report.untranslated(`${file}: missing, "${locale}" falls back to the source`);
      return sourceValue;
    }
    checkOverlay(sourceValue, overlay, file, report);
    for (const [path] of textLeaves(sourceValue)) {
      if (typeof valueAt(overlay, path) !== 'string') report.untranslated(`${file}: ${at(path)} is not translated`);
    }
    return translate(sourceValue, overlay);
  };
  return {
    ui: resolveOne(source.ui, 'ui.json'),
    sections: Object.fromEntries(Object.entries(source.sections).map(([id, section]) => [id, resolveOne(section, join('sections', `${id}.json`))])),
  };
}

function* everyValue(value, path = []) {
  yield [path, value];
  if (Array.isArray(value) || isObject(value)) {
    for (const [key, item] of Array.isArray(value) ? value.entries() : Object.entries(value)) yield* everyValue(item, [...path, key]);
  }
}

async function checkScenes(scenesDir, source, report) {
  if (!existsSync(scenesDir)) return report.error(`${scenesDir}: missing`);
  for (const name of readdirSync(scenesDir).filter((entry) => SCENE_FILE.test(entry)).sort()) {
    const file = join(scenesDir, name);
    let scene;
    try {
      scene = name.endsWith('.json') ? JSON.parse(readFileSync(file, 'utf8')) : (await import(pathToFileURL(resolve(file)).href)).default;
    } catch (cause) {
      report.error(`${file}: cannot be loaded on its own (${cause.message}); a scene file imports nothing but other scene data`);
      continue;
    }
    if (!isObject(scene)) {
      report.error(`${file}: the default export must be one plain object`);
      continue;
    }
    if (typeof scene.station === 'string' && !source.sections[scene.station]) {
      report.error(`${file}: station "${scene.station}" is not a section of the deck`);
    }
    for (const [path, value] of everyValue(scene)) {
      if (typeof value === 'function') report.error(`${file}: ${at(path)} is a function; scenes are plain data, behaviour lives in verbs`);
      const isTextKey = path.at(-1) === 'text' && typeof value === 'string';
      if (isTextKey && valueAt(source.ui, value.split('.')) === undefined) report.error(`${file}: ${at(path)} names "${value}", which is not in ui.json`);
    }
  }
}

/**
 * Reads, checks and resolves a content folder.
 * @returns {Promise<{ bundle: object | null, errors: string[], warnings: string[] }>}
 */
export async function compileContent({ contentDir, scenesDir, withPseudo = false, isStrict = false }) {
  const report = createReport(isStrict);
  const done = (bundle) => ({ bundle: report.errors.length ? null : bundle, errors: report.errors, warnings: report.warnings });

  const manifestFile = join(contentDir, 'deck.json');
  const deck = readJson(manifestFile, report);
  if (!checkManifest(deck, manifestFile, report)) return done(null);

  const sectionsDir = join(contentDir, 'sections');
  const source = { ui: readJson(join(contentDir, 'ui.json'), report) ?? {}, sections: {} };
  for (const id of deck.sections) {
    const file = join(sectionsDir, `${id}.json`);
    const section = readJson(file, report);
    checkSection(section, id, file, report);
    if (isObject(section)) source.sections[id] = { gate: 'open', ...section };
  }
  if (existsSync(sectionsDir)) {
    for (const name of readdirSync(sectionsDir).filter((entry) => entry.endsWith('.json'))) {
      if (!deck.sections.includes(basename(name, '.json'))) report.warn(`${join(sectionsDir, name)}: not listed in deck.json, so it is not in the talk`);
    }
  }
  if (report.errors.length) return done(null);
  checkGates(deck.sections.map((id) => source.sections[id]), report);

  const locales = { [deck.sourceLocale]: source };
  for (const locale of deck.locales.filter((code) => code !== deck.sourceLocale)) {
    locales[locale] = resolveLocale({ locale, contentDir, source, report });
  }
  if (withPseudo) locales[PSEUDO_LOCALE] = pseudoTranslate(source);
  if (scenesDir) await checkScenes(scenesDir, source, report);

  const listed = withPseudo ? [...deck.locales, PSEUDO_LOCALE] : deck.locales;
  return done({ schema: BUNDLE_SCHEMA, deck: { ...deck, locales: listed }, locales });
}

async function main() {
  const args = process.argv.slice(2);
  const scenesIndex = args.indexOf('--scenes');
  const scenesDir = scenesIndex >= 0 ? args[scenesIndex + 1] : undefined;
  const [contentDir, out] = args.filter((arg, index) => !arg.startsWith('--') && (scenesIndex < 0 || index !== scenesIndex + 1));
  if (!contentDir || !out || (scenesIndex >= 0 && !scenesDir)) {
    console.error('usage: node content.mjs <contentDir> <out.json> [--scenes <dir>] [--pseudo] [--strict]');
    process.exit(2);
  }
  const { bundle, errors, warnings } = await compileContent({
    contentDir,
    scenesDir,
    withPseudo: args.includes('--pseudo'),
    isStrict: args.includes('--strict'),
  });
  for (const warning of warnings) console.warn(`warning  ${warning}`);
  for (const error of errors) console.error(`error    ${error}`);
  if (!bundle) {
    console.error(`\nFAIL: ${errors.length} error(s). Nothing written.`);
    process.exit(1);
  }
  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(out, JSON.stringify(bundle));
  const texts = [...textLeaves(bundle.locales[bundle.deck.sourceLocale])].length;
  console.log(`${out}: ${bundle.deck.sections.length} sections, ${texts} texts, locales ${bundle.deck.locales.join(' ')}, ${warnings.length} warning(s)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
