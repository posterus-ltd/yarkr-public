#!/usr/bin/env node
// Play a quest presentation from the first station to the ending, at desktop and phone size, and screenshot it.
// Then open the first station in every other locale; in the pseudo-locale "zz" (content.mjs --pseudo) every text
// that comes from the content is wrapped in ⟦ ⟧, so any text without them is hard-coded and is reported.
// Reports console errors, wrong station states, hard-coded text and fps.
// Usage: node playthrough.mjs <url | file.html> [outDir=shots] [--size 1920x1080]
// Needs: npm i -D playwright && npx playwright install chromium
// The page must expose window.quest and the data-quest-* markers as in references/world-contract.md.
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const STEP_TIMEOUT = 20000;
const PHONE = devices['iPhone 13'];
const PSEUDO_LOCALE = 'zz';

const args = process.argv.slice(2);
const sizeIndex = args.indexOf('--size');
const [width, height] = (sizeIndex >= 0 ? args[sizeIndex + 1] : '1920x1080').split('x').map(Number);
const positional = args.filter((arg, index) => !arg.startsWith('--') && (sizeIndex < 0 || index !== sizeIndex + 1));
const [target, outDir = 'shots'] = positional;
if (!target || !width || !height) {
  console.error('usage: node playthrough.mjs <url | file.html> [outDir] [--size WxH]');
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });

const baseUrl = new URL(/^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href);
baseUrl.searchParams.set('quick', '1');
const urlFor = (locale) => {
  const url = new URL(baseUrl);
  if (locale) url.searchParams.set('lang', locale);
  return url.href;
};

const problems = [];
const fail = (where, message) => {
  problems.push(`${where}: ${message}`);
  console.log(`    FAIL ${message}`);
};
const pad = (index) => String(index + 1).padStart(2, '0');

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** Opens the quest in a fresh context and waits until it says it is ready. */
const open = async (contextOptions, label, locale) => {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  page.setDefaultTimeout(STEP_TIMEOUT);
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') fail(label, `[${message.type()}] ${message.text()}`);
  });
  page.on('pageerror', (error) => fail(label, `[pageerror] ${error.message}`));
  await page.goto(urlFor(locale));
  await page.waitForFunction(() => window.quest && window.quest.ready);
  await page.evaluate(() => window.quest.ready);
  return page;
};

const call = (page, method, ...callArgs) => page.evaluate(([name, rest]) => window.quest[name](...rest), [method, callArgs]);
const settle = (page) => page.evaluate(() => window.quest.settled());
const stateOf = (page) => page.evaluate(() => window.quest.state());
const shoot = (page, name) => page.screenshot({ path: join(outDir, `${name}.png`) });

/** True when the element is on screen, has a size and sits inside the viewport. */
const isInView = (page, selector) =>
  page.evaluate((query) => {
    const element = document.querySelector(query);
    if (!element) return false;
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.left >= 0 && box.top >= 0 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1;
  }, selector);

const slideProblems = (page) =>
  page.evaluate(() => {
    const slide = document.querySelector('[data-quest-slide]');
    if (!slide) return 'no [data-quest-slide] element while a slide is open';
    if (slide.getBoundingClientRect().width === 0) return 'the slide has no size';
    if ((slide.innerText ?? '').trim().length === 0) return 'the slide shows no text';
    if (document.documentElement.scrollWidth > innerWidth + 1) return 'the page scrolls sideways with the slide open';
    return null;
  });

/** Visible text and labels that did not come through the content: they lack the pseudo-locale's brackets. */
const hardCodedText = (page) =>
  page.evaluate(() => {
    const hasLetters = (text) => /\p{L}/u.test(text);
    const isWrapped = (text) => text.trim().startsWith('⟦') && text.trim().endsWith('⟧');
    const isExempt = (element) => !element || element.closest('script, style, noscript, [data-no-i18n]') || element.checkVisibility?.() === false;
    const found = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent.trim();
      if (!hasLetters(text) || isExempt(node.parentElement)) continue;
      // A text split by markup (a bold word, a link) is fine when an element around it is wrapped as a whole.
      let isFromContent = false;
      for (let element = node.parentElement, depth = 0; element && depth < 4 && !isFromContent; element = element.parentElement, depth += 1) {
        isFromContent = isWrapped(element.textContent);
      }
      if (!isFromContent) found.add(text.slice(0, 60));
    }
    for (const element of document.body.querySelectorAll('[aria-label], [title], [placeholder], [alt]')) {
      if (isExempt(element)) continue;
      for (const name of ['aria-label', 'title', 'placeholder', 'alt']) {
        const text = element.getAttribute(name) ?? '';
        if (hasLetters(text) && !isWrapped(text)) found.add(`${name}="${text.slice(0, 50)}"`);
      }
    }
    return [...found];
  });

/** Arrive, check the guard, open the slide, step back out. */
const visit = async (page, station, index, prefix) => {
  const where = `${prefix}${pad(index)}-${station.id}`;
  await call(page, 'travelTo', index);
  await settle(page);
  await shoot(page, `${where}-world`);
  const isSealed = (await stateOf(page)).sealed.includes(index);
  if (station.guarded && !isSealed) fail(where, 'guarded, but not sealed on arrival');
  if (!station.guarded && isSealed) fail(where, 'not guarded, but sealed');
  if (station.guarded) {
    await call(page, 'clearGuardian', index);
    await settle(page);
    if ((await stateOf(page)).sealed.includes(index)) fail(where, 'still sealed after its guardian was cleared');
  }
  await call(page, 'enter', index);
  await settle(page);
  if ((await stateOf(page)).open !== index) fail(where, 'the slide did not open');
  const slideProblem = await slideProblems(page);
  if (slideProblem) fail(where, slideProblem);
  await shoot(page, `${where}-slide`);
  await call(page, 'leave');
  await settle(page);
  const after = await stateOf(page);
  if (after.open !== null) fail(where, 'the slide did not close');
  if (!after.done.includes(index)) fail(where, 'not marked done after leaving');
  const fps = await page.evaluate(() => window.quest.stats?.fps);
  console.log(`${where}\t${station.guarded ? 'guarded' : 'open'}\tfps ${fps?.toFixed?.(1) ?? '?'}`);
};

const checkMap = async (page, where, name) => {
  await call(page, 'showMap', true);
  await settle(page);
  if (!(await stateOf(page)).map) fail(where, 'the map view did not open');
  await shoot(page, name);
  await call(page, 'showMap', false);
  await settle(page);
  if ((await stateOf(page)).map) fail(where, 'the map view did not close');
};

// Desktop: the whole talk, in order.
const desktop = await open({ viewport: { width, height } }, 'desktop');
const locales = await desktop.evaluate(() => ({ all: window.quest.locales ?? [], current: window.quest.locale?.() ?? null }));
const stations = await desktop.evaluate(() => window.quest.stations.map(({ id, title, guarded, hidden }) => ({ id, title, guarded: !!guarded, hidden: !!hidden })));
const indexed = stations.map((station, index) => ({ station, index }));
const road = indexed.filter(({ station }) => !station.hidden);
const caches = indexed.filter(({ station }) => station.hidden);
if (road.length === 0) fail('desktop', 'window.quest.stations is empty');
if (road[0]?.station.guarded) fail('desktop', 'the first station is guarded: the talk should start without a fight');

await checkMap(desktop, 'desktop', 'map');
for (const { station, index } of road) await visit(desktop, station, index, '');
await settle(desktop);
const ending = await stateOf(desktop);
if (!ending.complete) fail('desktop', 'every station on the road is done, but state().complete is false');
await shoot(desktop, 'end');
for (const { station, index } of caches) await visit(desktop, station, index, 'cache-');
await desktop.context().close();

// Phone: upright, touch. The first station, the action bar and the map.
if (road.length > 0) {
  const phone = await open({ ...PHONE }, 'phone');
  if (!(await isInView(phone, '[data-quest-actions]'))) fail('phone', 'the action bar ([data-quest-actions]) is missing or off screen');
  await checkMap(phone, 'phone', 'phone-map');
  await visit(phone, road[0].station, road[0].index, 'phone-');
  await phone.context().close();
}

// Every other locale: the first station and its slide. The pseudo-locale also hunts for hard-coded text.
for (const locale of road.length > 0 ? locales.all.filter((code) => code !== locales.current) : []) {
  const where = `locale-${locale}`;
  const page = await open({ viewport: { width, height } }, where, locale);
  const shown = await page.evaluate(() => ({ locale: window.quest.locale?.(), lang: document.documentElement.lang }));
  if (shown.locale !== locale) fail(where, `?lang=${locale} was ignored: the quest runs in "${shown.locale}"`);
  if (shown.lang !== locale) fail(where, `<html lang> is "${shown.lang}", not "${locale}"`);
  const { station, index } = road[0];
  await call(page, 'travelTo', index);
  await settle(page);
  const inWorld = locale === PSEUDO_LOCALE ? await hardCodedText(page) : [];
  await shoot(page, `${where}-world`);
  await call(page, 'enter', index);
  await settle(page);
  const inSlide = locale === PSEUDO_LOCALE ? await hardCodedText(page) : [];
  await shoot(page, `${where}-slide`);
  for (const text of new Set([...inWorld, ...inSlide])) fail(where, `hard-coded text, move it to the content: "${text}"`);
  console.log(`${where}\t${station.id}\t${locale === PSEUDO_LOCALE ? `${new Set([...inWorld, ...inSlide]).size} hard-coded text(s)` : 'ok'}`);
  await page.context().close();
}
if (!locales.all.includes(PSEUDO_LOCALE)) console.log(`(no "${PSEUDO_LOCALE}" locale in the bundle: build the content with --pseudo to check for hard-coded text)`);

await browser.close();
if (problems.length) {
  console.log(`\nFAIL: ${problems.length} problem(s).`);
  for (const problem of problems) console.log(`    ${problem}`);
} else {
  console.log('\nOK: now look at every screenshot.');
}
process.exit(problems.length ? 1 : 0);
