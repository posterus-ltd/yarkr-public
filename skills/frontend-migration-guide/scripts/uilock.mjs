#!/usr/bin/env node
// uilock: lock a frontend's observable behaviour once, then check a refactor against it.
//   node uilock.mjs lock   [--config uilock.config.json] [--dir .uilock] [--base-url URL] [--relock]
//   node uilock.mjs check  [--only <substring>] [--base-url URL] [--workers N] [--no-retry]
//   node uilock.mjs accept <G1|facet-id>... --reason "why this change is intended"
// Exit: 0 clean · 1 differences (check) or unstable capture (lock) · 2 usage/config/capture error · 3 lock integrity
// Needs Playwright >= 1.49 installed in the project under test (resolved from the current directory).
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULTS = {
  baseURL: 'http://localhost:3000',
  browser: 'chromium',
  channel: undefined,
  viewports: [{ name: 'desktop', width: 1280, height: 800 }],
  routes: [],
  flows: [],
  mask: [],
  maskText: [],
  dom: 'semantic', // 'semantic' | 'strict' | false
  keepAttributes: [],
  dropAttributes: [],
  tabStops: 15,
  network: { ignore: [], bodies: 'keys' }, // or false
  console: { warnings: false }, // or false
  storage: true,
  replay: undefined, // glob (or list of globs) of URLs to record at lock time and replay on every later run, e.g. "**/api/**"
  reset: undefined, // shell command run before each unit that talks to the real backend (seed or reset its state)
  clock: '2025-01-15T12:00:00Z', // or false
  seedRandom: true,
  locale: 'en-US',
  timezone: 'UTC',
  colorScheme: 'light',
  storageState: undefined,
  contextOptions: {},
  actionTimeoutMs: 5000,
  settle: { networkIdleMs: 3000, timeoutMs: 5000, intervalMs: 200 },
  webServer: undefined, // { command, url, timeoutMs }
};
const NOT_HASHED = ['baseURL', 'webServer', 'channel']; // may differ between the old and the new app
const HMR_NOISE = ['**/@vite/**', '**/__vite_ping**', '**/__webpack_hmr**', '**/_next/webpack-hmr**', '**/sockjs-node/**', '**/*.hot-update.*'];
const KEEP_ATTRS = ['role', 'href', 'alt', 'title', 'name', 'type', 'placeholder', 'for', 'disabled', 'checked', 'selected', 'required',
  'readonly', 'hidden', 'tabindex', 'lang', 'target', 'rel', 'action', 'method', 'colspan', 'rowspan', 'scope', 'autocomplete',
  'inputmode', 'min', 'max', 'step', 'pattern', 'maxlength', 'minlength', 'multiple', 'open', 'contenteditable', 'download', 'list', 'form', 'headers'];
const NO_ANIM = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;' +
  'transition-delay:0s!important;scroll-behavior:auto!important;caret-color:transparent!important}';

const sha = (s) => createHash('sha256').update(s).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const die = (code, msg) => { console.error(`uilock: ${msg}`); process.exit(code); };
const slug = (s) => String(s).replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'home';
const globRe = (g) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\?]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*') + '$');
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const writeJson = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n'); };

// ---------- args + config ----------
function parseArgs(argv) {
  const a = { _: [], config: 'uilock.config.json', dir: '.uilock', workers: 1, retry: true };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--config') a.config = argv[++i];
    else if (k === '--dir') a.dir = argv[++i];
    else if (k === '--base-url') a.baseURL = argv[++i];
    else if (k === '--only') a.only = argv[++i];
    else if (k === '--reason') a.reason = argv[++i];
    else if (k === '--workers') a.workers = Math.max(1, Number(argv[++i]) || 1);
    else if (k === '--relock') a.relock = true;
    else if (k === '--no-retry') a.retry = false;
    else if (k.startsWith('--')) die(2, `unknown option ${k}`);
    else a._.push(k);
  }
  return a;
}

function loadConfig(args) {
  if (!fs.existsSync(args.config)) die(2, `config not found: ${args.config}`);
  const raw = readJson(args.config);
  const unknown = Object.keys(raw).filter((k) => !(k in DEFAULTS));
  if (unknown.length) die(2, `unknown config keys: ${unknown.join(', ')}`);
  const cfg = { ...DEFAULTS, ...raw };
  for (const k of ['network', 'console', 'settle']) if (raw[k] && typeof raw[k] === 'object') cfg[k] = { ...DEFAULTS[k], ...raw[k] };
  if (args.baseURL) cfg.baseURL = args.baseURL;
  cfg.baseURL = cfg.baseURL.replace(/\/+$/, '');
  cfg.routes = cfg.routes.map((r) => (typeof r === 'string' ? { path: r } : r)).map((r) => ({ ...r, name: r.name ?? slug(r.path) }));
  cfg.flows = cfg.flows.map((f) => ({ ...f, name: f.name ?? slug(f.start ?? '/'), start: f.start ?? '/', steps: f.steps ?? [] }));
  if (!cfg.routes.length && !cfg.flows.length) die(2, 'config has no routes and no flows');
  const names = [...cfg.routes.map((r) => `route:${r.name}`), ...cfg.flows.map((f) => `flow:${f.name}`)];
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) die(2, `duplicate unit name ${dup}`);
  for (const f of cfg.flows) for (const s of f.steps) if (!stepVerb(s)) die(2, `flow ${f.name}: step without a known verb: ${JSON.stringify(s)}`);
  cfg.replay = cfg.replay ? [].concat(cfg.replay) : null;
  cfg.maskRe = cfg.maskText.map((m) => [new RegExp(m.pattern, m.flags ?? 'g'), m.replace ?? '▒']);
  const hashed = Object.fromEntries(Object.entries({ ...DEFAULTS, ...raw }).filter(([k]) => !NOT_HASHED.includes(k)));
  cfg.hash = sha(JSON.stringify(hashed, Object.keys(flatKeys(hashed)).sort()));
  return cfg;
}
// collect every key at any depth so JSON.stringify's replacer array keeps them all, in sorted order
function flatKeys(v, out = {}) {
  if (Array.isArray(v)) v.forEach((x) => flatKeys(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out[k] = 1; flatKeys(x, out); }
  return out;
}

function units(cfg) {
  const out = [];
  for (const vp of cfg.viewports) {
    for (const r of cfg.routes) out.push({ id: `${vp.name}/route:${r.name}`, file: `${vp.name}/route.${r.name}`, vp, route: r });
    for (const f of cfg.flows) out.push({ id: `${vp.name}/flow:${f.name}`, file: `${vp.name}/flow.${f.name}`, vp, flow: f });
  }
  return out;
}

function loadPlaywright() {
  const req = createRequire(path.join(process.cwd(), 'noop.js'));
  for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
    try { return req(name); } catch { /* try next */ }
  }
  die(2, 'Playwright not found in this project. Run: npm i -D playwright && npx playwright install chromium');
}

// ---------- in-page functions (run in the browser) ----------
function pageMask(selectors) {
  const saved = [];
  for (const sel of selectors) {
    for (const el of document.querySelectorAll(sel)) {
      if (el.closest('[data-uilock-masked]')) continue;
      saved.push([el, [...el.childNodes]]);
      el.setAttribute('data-uilock-masked', '');
      el.replaceChildren('▒');
    }
  }
  window.__uilockSaved = saved;
}
function pageUnmask() {
  for (const [el, kids] of window.__uilockSaved ?? []) { el.replaceChildren(...kids); el.removeAttribute('data-uilock-masked'); }
  window.__uilockSaved = [];
}
function pageFocus() {
  let el = document.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
  if (!el || el === document.body || el === document.documentElement) return 'body';
  const role = el.getAttribute('role');
  const label = el.getAttribute('aria-label') || (el.labels && el.labels[0] && el.labels[0].innerText) || el.getAttribute('placeholder') ||
    el.getAttribute('alt') || el.getAttribute('title') || el.innerText || '';
  const type = el.localName === 'input' ? `[type=${el.type}]` : '';
  return `${el.localName}${role ? `[role=${role}]` : ''}${type} "${label.replace(/\s+/g, ' ').trim().slice(0, 60)}"`;
}
function pageStorage() {
  const keys = (s, p) => { try { return Object.keys(s).map((k) => `${p}:${k}`); } catch { return []; } };
  return [...keys(localStorage, 'local'), ...keys(sessionStorage, 'session')];
}
function pageDom({ mode, keep, drop }) {
  const KEEP = new Set(keep.filter((k) => !drop.includes(k)));
  const IDREF = new Set(['for', 'list', 'form', 'headers', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns',
    'aria-activedescendant', 'aria-details', 'aria-errormessage', 'aria-flowto']);
  const SKIP = new Set(['script', 'style', 'noscript', 'template', 'link', 'meta']);
  const lines = [];
  let lastText = null; // { depth, index, glue } when the previous emitted line is text
  const visible = (el) => {
    if (getComputedStyle(el).display === 'contents') return true;
    return el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : true;
  };
  const attrs = (el) => {
    const out = [];
    for (const a of [...el.attributes].sort((x, y) => (x.name < y.name ? -1 : 1))) {
      const n = a.name;
      if (n.startsWith('data-uilock')) continue;
      if (drop.includes(n) || !(KEEP.has(n) || n.startsWith('aria-'))) continue;
      out.push(IDREF.has(n) || a.value === '' ? n : `${n}="${a.value}"`);
    }
    const tag = el.localName;
    if (tag === 'input' && (el.type === 'checkbox' || el.type === 'radio')) { if (el.checked) out.push(':checked'); }
    else if (tag === 'input' && el.type !== 'password' && el.type !== 'file') { if (el.value) out.push(`:value="${el.value}"`); }
    else if (tag === 'textarea' || tag === 'select') { if (el.value) out.push(`:value="${el.value}"`); }
    return out;
  };
  const walk = (node, depth) => {
    for (const c of node.childNodes) {
      if (c.nodeType === 3) {
        const raw = c.nodeValue;
        const t = raw.replace(/\s+/g, ' ').trim();
        if (!t) { if (lastText) lastText.glue = ' '; continue; }
        if (lastText && lastText.depth === depth) {
          const sep = lastText.glue || /^\s/.test(raw) ? ' ' : '';
          lines[lastText.index] = lines[lastText.index].slice(0, -1) + sep + t + '"';
        } else {
          lines.push('  '.repeat(depth) + '"' + t + '"');
          lastText = { depth, index: lines.length - 1 };
        }
        lastText.glue = /\s$/.test(raw) ? ' ' : '';
      } else if (c.nodeType === 1) {
        const tag = c.localName;
        if (SKIP.has(tag)) continue;
        if (mode === 'semantic' && !visible(c)) continue;
        const at = attrs(c);
        const transparent = mode === 'semantic' && (tag === 'div' || tag === 'span') && at.length === 0;
        if (transparent) { if (c.shadowRoot) walk(c.shadowRoot, depth); walk(c, depth); continue; }
        lines.push('  '.repeat(depth) + '<' + tag + (at.length ? ' ' + at.join(' ') : '') + '>');
        lastText = null;
        if (tag !== 'svg') { if (c.shadowRoot) walk(c.shadowRoot, depth + 1); walk(c, depth + 1); }
        lastText = null;
      }
    }
  };
  walk(document.body, 0);
  return lines;
}

// ---------- capture ----------
const VERBS = ['goto', 'click', 'dblclick', 'hover', 'focus', 'check', 'uncheck', 'fill', 'select', 'press', 'waitFor', 'waitForURL', 'wait', 'back', 'reload'];
const stepVerb = (s) => VERBS.find((v) => v in s);

function locate(page, t) {
  if (typeof t === 'string') return page.locator(t);
  const root = t.within ? locate(page, t.within) : page;
  const exact = t.exact ?? false;
  let l;
  if (t.role) l = root.getByRole(t.role, { name: t.name, exact, level: t.level });
  else if (t.label) l = root.getByLabel(t.label, { exact });
  else if (t.text) l = root.getByText(t.text, { exact });
  else if (t.placeholder) l = root.getByPlaceholder(t.placeholder, { exact });
  else if (t.altText) l = root.getByAltText(t.altText, { exact });
  else if (t.title) l = root.getByTitle(t.title, { exact });
  else if (t.testId) l = root.getByTestId(t.testId);
  else if (t.css) l = root.locator(t.css);
  else throw new Error(`bad target ${JSON.stringify(t)}`);
  return t.nth !== undefined ? l.nth(t.nth) : l;
}

async function runStep(page, s) {
  const v = stepVerb(s);
  const arg = s[v];
  switch (v) {
    case 'goto': return page.goto(arg, { waitUntil: 'load' });
    case 'click': return locate(page, arg).click();
    case 'dblclick': return locate(page, arg).dblclick();
    case 'hover': return locate(page, arg).hover();
    case 'focus': return locate(page, arg).focus();
    case 'check': return locate(page, arg).check();
    case 'uncheck': return locate(page, arg).uncheck();
    case 'fill': return locate(page, arg).fill(String(s.value ?? ''));
    case 'select': return locate(page, arg).selectOption(s.value);
    case 'press': return s.on ? locate(page, s.on).press(arg) : page.keyboard.press(arg);
    case 'waitFor': return locate(page, arg).first().waitFor({ state: s.state ?? 'visible' });
    case 'waitForURL': return page.waitForURL(arg);
    case 'wait': return sleep(Number(arg));
    case 'back': return page.goBack({ waitUntil: 'load' });
    case 'reload': return page.reload({ waitUntil: 'load' });
  }
}

async function captureUnit(browser, cfg, unit, tape) {
  const { vp } = unit;
  const origin = new URL(cfg.baseURL).origin;
  const ctxOpts = {
    viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, locale: cfg.locale, timezoneId: cfg.timezone,
    reducedMotion: 'reduce', colorScheme: cfg.colorScheme, serviceWorkers: 'block', baseURL: cfg.baseURL,
    ...(cfg.storageState ? { storageState: cfg.storageState } : {}), ...cfg.contextOptions,
  };
  const context = await browser.newContext(ctxOpts);
  context.setDefaultTimeout(cfg.actionTimeoutMs);
  context.setDefaultNavigationTimeout(Math.max(cfg.actionTimeoutMs, 15000));
  const mask = (s) => cfg.maskRe.reduce((acc, [re, rep]) => acc.replace(re, rep), s);
  const rel = (u) => {
    try {
      const x = new URL(u);
      x.searchParams.sort();
      return (x.origin === origin ? '' : x.origin) + x.pathname + x.search + x.hash;
    } catch { return u; }
  };
  // Sequence-aware record/replay: the nth identical request gets the nth recorded response (the last one once exhausted).
  const tapeData = tape?.mode === 'replay' ? readJson(tape.path) : {};
  const seen = {};
  if (tape) {
    const globs = cfg.replay.map(globRe);
    await context.route((u) => globs.some((re) => re.test(u.href)), async (route) => {
      const r = route.request();
      const key = `${r.method()} ${rel(r.url())} ${sha(r.postData() ?? '').slice(0, 12)}`;
      const n = (seen[key] = (seen[key] ?? 0) + 1);
      if (tape.mode === 'record') {
        try {
          const res = await route.fetch();
          const headers = Object.fromEntries(Object.entries(res.headers()).filter(([h]) => !/^(content-encoding|content-length|transfer-encoding|connection|date)$/.test(h)));
          (tapeData[key] ??= []).push({ status: res.status(), headers, body: (await res.body()).toString('base64') });
          await route.fulfill({ response: res });
        } catch { await route.abort().catch(() => {}); }
      } else {
        const hits = tapeData[key];
        if (!hits) return route.abort();
        const hit = hits[Math.min(n, hits.length) - 1];
        await route.fulfill({ status: hit.status, headers: hit.headers, body: Buffer.from(hit.body, 'base64') });
      }
    });
  }
  await context.addInitScript(({ css, seed }) => {
    const add = () => { const s = document.createElement('style'); s.setAttribute('data-uilock', ''); s.textContent = css; (document.head || document.documentElement).appendChild(s); };
    if (document.head) add(); else document.addEventListener('DOMContentLoaded', add);
    if (seed) { let x = 0x2f6e2b1; Math.random = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e9) / 1e9; }; }
  }, { css: NO_ANIM, seed: cfg.seedRandom });
  const page = await context.newPage();
  if (cfg.clock) await page.clock.setFixedTime(new Date(cfg.clock));

  const buf = { network: [], console: [], events: [] };
  const drain = (k) => { const out = [...new Set(buf[k].map(mask))].sort(); buf[k] = []; return out; };

  if (cfg.network) {
    const ignore = [...HMR_NOISE, ...cfg.network.ignore].map(globRe);
    const want = (r) => {
      const type = r.resourceType();
      if (!(type === 'fetch' || type === 'xhr' || type === 'eventsource' || (type === 'document' && r.method() !== 'GET'))) return false;
      return !ignore.some((re) => re.test(r.url()));
    };
    const body = (r) => {
      const d = r.postData();
      if (!d || cfg.network.bodies === 'none') return '';
      if (cfg.network.bodies === 'full') return ` body=${d}`;
      try { const j = JSON.parse(d); return ` body={${Object.keys(j).sort().join(',')}}`; } catch { /* not JSON */ }
      if ((r.headers()['content-type'] ?? '').includes('urlencoded')) return ` body={${[...new URLSearchParams(d).keys()].sort().join(',')}}`;
      return ' body=<raw>';
    };
    context.on('response', (res) => { const r = res.request(); if (want(r)) buf.network.push(`${r.method()} ${rel(r.url())}${body(r)} → ${res.status()}`); });
    context.on('requestfailed', (r) => { if (want(r)) buf.network.push(`${r.method()} ${rel(r.url())}${body(r)} → failed`); });
    page.on('websocket', (ws) => { if (!ignore.some((re) => re.test(ws.url()))) buf.network.push(`WS ${rel(ws.url())}`); });
  }
  if (cfg.console) {
    page.on('console', (m) => {
      if (m.type() === 'error' || (cfg.console.warnings && m.type() === 'warning')) buf.console.push(`${m.type()}: ${m.text().split('\n')[0]}`);
    });
    page.on('pageerror', (e) => buf.console.push(`pageerror: ${String(e.message).split('\n')[0]}`));
  }
  page.on('dialog', async (d) => { buf.events.push(`dialog:${d.type()} "${d.message()}"`); await d.accept().catch(() => {}); });
  page.on('download', (d) => buf.events.push(`download: ${d.suggestedFilename()}`));
  page.on('popup', async (p) => { await p.waitForLoadState('domcontentloaded').catch(() => {}); buf.events.push(`popup: ${rel(p.url())}`); });

  const aria = async () => {
    for (let i = 0; ; i++) {
      try {
        if (cfg.mask.length) await page.evaluate(pageMask, cfg.mask);
        const snap = await page.locator('body').ariaSnapshot();
        const dom = cfg.dom ? await page.evaluate(pageDom, { mode: cfg.dom, keep: [...KEEP_ATTRS, ...cfg.keepAttributes], drop: cfg.dropAttributes }) : null;
        return { aria: snap.split('\n').map(mask), dom: dom?.map(mask) };
      } catch (e) {
        if (i >= 3) throw e; // navigations destroy the execution context; retry
        await sleep(150);
      } finally {
        if (cfg.mask.length) await page.evaluate(pageUnmask).catch(() => {});
      }
    }
  };
  const settle = async () => {
    await page.waitForLoadState('load').catch(() => {});
    await page.waitForLoadState('networkidle', { timeout: cfg.settle.networkIdleMs }).catch(() => {});
    const deadline = Date.now() + cfg.settle.timeoutMs;
    let prev = null;
    for (;;) {
      const cur = await aria();
      const key = cur.aria.join('\n');
      if (key === prev || Date.now() > deadline) return cur;
      prev = key;
      await sleep(cfg.settle.intervalMs);
    }
  };
  const checkpoint = async (name) => {
    const snap = await settle();
    const facets = { aria: snap.aria };
    if (snap.dom) facets.dom = snap.dom;
    facets.state = [`url: ${rel(page.url())}`, `title: ${await page.title()}`, `focus: ${await page.evaluate(pageFocus)}`].map(mask);
    if (cfg.network) facets.network = drain('network');
    if (cfg.console) facets.console = drain('console');
    if (cfg.storage) {
      const cookies = (await context.cookies()).map((c) => `cookie:${c.name}`);
      facets.storage = [...(await page.evaluate(pageStorage)), ...cookies].map(mask).sort();
    }
    facets.events = drain('events');
    return { name, facets };
  };
  const failed = (name, e) => ({ name, facets: { error: [mask(`failed: ${String(e.message ?? e).split('\n')[0]}`)] } });

  const checkpoints = [];
  try {
    if (unit.route) {
      const r = unit.route;
      try {
        await page.goto(r.path, { waitUntil: 'load' });
        if (r.waitFor) await locate(page, r.waitFor).first().waitFor();
        const cp = await checkpoint('load');
        if (cfg.tabStops > 0) {
          const stops = [];
          for (let i = 0; i < cfg.tabStops; i++) { await page.keyboard.press('Tab'); stops.push(mask(await page.evaluate(pageFocus))); }
          cp.facets.tabOrder = stops;
        }
        checkpoints.push(cp);
      } catch (e) { checkpoints.push(failed('load', e)); }
    } else {
      const f = unit.flow;
      let broken = false;
      try { await page.goto(f.start, { waitUntil: 'load' }); checkpoints.push(await checkpoint('0:start')); }
      catch (e) { checkpoints.push(failed('0:start', e)); broken = true; }
      for (let i = 0; i < f.steps.length; i++) {
        const s = f.steps[i];
        const name = `${i + 1}:${s.name ?? stepVerb(s)}`;
        if (broken) { if (s.capture !== false) checkpoints.push({ name, facets: { error: ['skipped: an earlier step failed'] } }); continue; }
        try {
          await runStep(page, s);
          if (s.capture !== false) checkpoints.push(await checkpoint(name));
        } catch (e) { checkpoints.push(failed(name, e)); broken = true; }
      }
    }
  } finally {
    await context.close().catch(() => {});
  }
  if (tape?.mode === 'record') writeJson(tape.path, tapeData);
  return { id: unit.id, checkpoints };
}

async function captureAll(pw, cfg, list, { tapeMode, tapeDir, workers }) {
  const browser = await pw[cfg.browser].launch(cfg.channel ? { channel: cfg.channel } : {});
  const out = new Map();
  const queue = [...list];
  try {
    await Promise.all(Array.from({ length: Math.min(workers, queue.length) }, async () => {
      for (let u; (u = queue.shift());) {
        const tape = cfg.replay ? { mode: tapeMode, path: path.join(tapeDir, `${u.file}.json`) } : null;
        if (cfg.reset && tape?.mode !== 'replay') execSync(cfg.reset, { stdio: ['ignore', 'ignore', 'inherit'] });
        out.set(u.id, await captureUnit(browser, cfg, u, tape));
        process.stderr.write('.');
      }
    }));
  } finally {
    process.stderr.write('\n');
    await browser.close();
  }
  return out;
}

async function withServer(cfg, fn) {
  if (!cfg.webServer) return fn();
  const { command, url = cfg.baseURL, timeoutMs = 120000 } = cfg.webServer;
  const child = spawn(command, { shell: true, stdio: ['ignore', 'ignore', 'inherit'], detached: true });
  const stop = () => { try { process.kill(-child.pid); } catch { /* already gone */ } };
  process.on('exit', stop);
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try { await fetch(url); break; } catch { /* not up yet */ }
    if (child.exitCode !== null) die(2, `webServer exited with code ${child.exitCode}`);
    if (Date.now() > deadline) { stop(); die(2, `webServer did not answer at ${url} within ${timeoutMs} ms`); }
    await sleep(300);
  }
  try { return await fn(); } finally { stop(); }
}

// ---------- diff ----------
// Line diff (LCS). loose = compare ignoring indentation, so a wrapper added around a subtree shows as one added line
// instead of the whole subtree; a change that is only re-nesting falls back to the exact diff.
function diffLines(a, b, { loose = false, ctx = 2 } = {}) {
  const A = loose ? a.map((l) => l.trim()) : a, B = loose ? b.map((l) => l.trim()) : b;
  let s = 0;
  while (s < A.length && s < B.length && A[s] === B[s]) s++;
  let ea = A.length, eb = B.length;
  while (ea > s && eb > s && A[ea - 1] === B[eb - 1]) { ea--; eb--; }
  const ops = []; // [op, line]
  for (let k = 0; k < s; k++) ops.push([' ', b[k]]);
  const n = ea - s, m = eb - s;
  if (n * m > 16e6) { for (let i = s; i < ea; i++) ops.push(['-', a[i]]); for (let j = s; j < eb; j++) ops.push(['+', b[j]]); }
  else {
    const w = m + 1;
    const dp = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i * w + j] = A[s + i] === B[s + j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[s + i] === B[s + j]) { ops.push([' ', b[s + j]]); i++; j++; }
      else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) ops.push(['-', a[s + i++]]);
      else ops.push(['+', b[s + j++]]);
    }
    while (i < n) ops.push(['-', a[s + i++]]);
    while (j < m) ops.push(['+', b[s + j++]]);
  }
  for (let k = eb; k < b.length; k++) ops.push([' ', b[k]]);
  const changed = ops.filter(([o]) => o !== ' ');
  if (!changed.length) return loose && a.join('\n') !== b.join('\n') ? diffLines(a, b, { ctx }) : null;
  const show = new Uint8Array(ops.length);
  ops.forEach(([o], k) => { if (o !== ' ') for (let d = -ctx; d <= ctx; d++) if (k + d >= 0 && k + d < ops.length) show[k + d] = 1; });
  const text = [];
  ops.forEach(([o, l], k) => { if (show[k]) text.push(o + l); else if (k === 0 || show[k - 1]) text.push('@@'); });
  return { text: text.join('\n'), key: changed.map(([o, l]) => o + l.trim()).join('\n') };
}

const facetsOf = (unit) => {
  const m = new Map();
  for (const cp of unit?.checkpoints ?? []) for (const [f, lines] of Object.entries(cp.facets)) m.set(`${unit.id}#${cp.name}/${f}`, lines);
  return m;
};
function compare(base, cur) {
  const b = facetsOf(base), c = facetsOf(cur);
  const diffs = [];
  for (const id of new Set([...b.keys(), ...c.keys()])) {
    const facet = id.slice(id.lastIndexOf('/') + 1);
    const d = diffLines(b.get(id) ?? [], c.get(id) ?? [], { loose: facet === 'aria' || facet === 'dom' });
    if (d) diffs.push({ id, facet, sha: sha((c.get(id) ?? []).join('\n')).slice(0, 16), ...d });
  }
  return diffs;
}

// ---------- commands ----------
const P = (dir) => ({
  lock: path.join(dir, 'lock.json'), baseline: path.join(dir, 'baseline'), tape: path.join(dir, 'tape'),
  current: path.join(dir, 'current'), accepted: path.join(dir, 'accepted.json'), report: path.join(dir, 'report.md'),
  groups: path.join(dir, 'current', 'groups.json'),
});
const listFiles = (root, sub = '') => (fs.existsSync(path.join(root, sub)) ? fs.readdirSync(path.join(root, sub), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? listFiles(root, path.join(sub, e.name)) : [path.join(sub, e.name)])) : []);
const gitHead = () => { try { return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return null; } };

async function cmdLock(args) {
  const cfg = loadConfig(args), p = P(args.dir);
  if (fs.existsSync(p.lock) && !args.relock) die(3, `${p.lock} exists. The lock is taken once, on the pre-migration code. Use --relock only on that code and only when the user asked for it.`);
  const pw = loadPlaywright();
  const list = units(cfg);
  for (const d of [p.baseline, p.tape, p.current]) fs.rmSync(d, { recursive: true, force: true });
  fs.rmSync(p.accepted, { force: true });
  await withServer(cfg, async () => {
    console.error(`uilock: capturing ${list.length} units (pass 1 of 2)`);
    const one = await captureAll(pw, cfg, list, { tapeMode: 'record', tapeDir: p.tape, workers: args.workers });
    console.error('uilock: pass 2 of 2 (stability)');
    const two = await captureAll(pw, cfg, list, { tapeMode: 'replay', tapeDir: p.tape, workers: args.workers });
    const errors = [], unstable = [];
    for (const u of list) {
      for (const cp of one.get(u.id).checkpoints) if (cp.facets.error) errors.push(`${u.id}#${cp.name}: ${cp.facets.error[0]}`);
      unstable.push(...compare(one.get(u.id), two.get(u.id)));
    }
    if (errors.length) { fs.rmSync(p.tape, { recursive: true, force: true }); die(2, `capture failed, nothing locked:\n  ${errors.join('\n  ')}`); }
    if (unstable.length) {
      fs.rmSync(p.tape, { recursive: true, force: true });
      const groups = group(unstable);
      console.error(`uilock: ${unstable.length} facets differ between two captures of the same code (${groups.length} distinct causes). Nothing locked.\n` +
        'Make them deterministic (mask, maskText, replay, reset) and lock again.\n');
      for (const g of groups) console.error(`--- ${g.facet} · ${g.members.length}× · ${g.members[0].id}\n${clip(g.text, 30)}\n`);
      process.exit(1);
    }
    for (const u of list) writeJson(path.join(p.baseline, `${u.file}.json`), one.get(u.id));
  });
  const files = {};
  for (const [root, name] of [[p.baseline, 'baseline'], [p.tape, 'tape']]) for (const f of listFiles(root).sort()) files[`${name}/${f}`] = sha(fs.readFileSync(path.join(root, f)));
  const facetCount = list.reduce((n, u) => n + facetsOf(readJson(path.join(p.baseline, `${u.file}.json`))).size, 0);
  writeJson(p.lock, { version: 1, lockedAt: new Date().toISOString(), commit: gitHead(), playwright: pwVersion(), browser: cfg.browser, configHash: cfg.hash, units: list.length, facets: facetCount, files });
  fs.writeFileSync(path.join(args.dir, '.gitignore'), 'current/\nreport.md\n');
  console.log(`uilock: locked ${list.length} units, ${facetCount} facets → ${p.lock}\nCommit ${args.dir}/ and ${args.config} now, before any migration change.`);
}
function pwVersion() {
  try { return createRequire(path.join(process.cwd(), 'noop.js'))('playwright-core/package.json').version; } catch { return null; }
}

function verifyLock(cfg, p) {
  if (!fs.existsSync(p.lock)) die(3, `no lock at ${p.lock}. Run "lock" on the pre-migration code first.`);
  const lock = readJson(p.lock);
  const bad = Object.entries(lock.files).filter(([f, h]) => !fs.existsSync(path.join(path.dirname(p.lock), f)) || sha(fs.readFileSync(path.join(path.dirname(p.lock), f))) !== h).map(([f]) => f);
  const extra = listFiles(p.baseline).map((f) => `baseline/${f}`).filter((f) => !(f in lock.files));
  if (bad.length || extra.length) die(3, `baseline does not match lock.json (modified or missing: ${[...bad, ...extra].join(', ')}). Restore it from the lock commit${lock.commit ? ` ${lock.commit.slice(0, 10)}` : ''}; never edit the baseline.`);
  if (lock.configHash !== cfg.hash) die(3, 'config changed since the lock was taken (anything except baseURL, webServer, channel). Restore the config, or relock on the pre-migration code.');
  return lock;
}

async function cmdCheck(args) {
  const cfg = loadConfig(args), p = P(args.dir);
  const lock = verifyLock(cfg, p);
  const pw = loadPlaywright();
  const list = units(cfg).filter((u) => !args.only || u.id.includes(args.only));
  if (!list.length) die(2, `--only ${args.only} matches no unit`);
  const accepted = fs.existsSync(p.accepted) ? readJson(p.accepted) : [];
  const base = new Map(list.map((u) => [u.id, readJson(path.join(p.baseline, `${u.file}.json`))]));
  let diffs = [], flaky = [];
  await withServer(cfg, async () => {
    const opts = { tapeMode: 'replay', tapeDir: p.tape, workers: args.workers };
    const cur = await captureAll(pw, cfg, list, opts);
    const dirty = list.filter((u) => compare(base.get(u.id), cur.get(u.id)).length);
    if (dirty.length && args.retry) {
      console.error(`uilock: ${dirty.length} units differ, capturing them again`);
      const again = await captureAll(pw, cfg, dirty, opts);
      for (const u of dirty) {
        if (!compare(base.get(u.id), again.get(u.id)).length) { flaky.push(u.id); cur.set(u.id, again.get(u.id)); }
      }
    }
    fs.rmSync(p.current, { recursive: true, force: true });
    for (const u of list) { writeJson(path.join(p.current, `${u.file}.json`), cur.get(u.id)); diffs.push(...compare(base.get(u.id), cur.get(u.id))); }
  });
  const isAccepted = (d) => accepted.some((a) => a.id === d.id && a.sha === d.sha);
  const open = diffs.filter((d) => !isAccepted(d));
  const stale = accepted.filter((a) => list.some((u) => a.id.startsWith(u.id + '#')) && !diffs.some((d) => d.id === a.id && d.sha === a.sha));
  const ranked = dedupeHunks(group(open));
  writeJson(p.groups, ranked.map(({ group, members }) => ({ group, members })));

  const total = list.reduce((n, u) => n + facetsOf(base.get(u.id)).size, 0);
  const head = `${open.length ? 'FAIL' : 'PASS'}: ${total - diffs.length}/${total} facets match the lock` +
    `${diffs.length - open.length ? `, ${diffs.length - open.length} accepted` : ''}${open.length ? `, ${open.length} differ in ${ranked.length} distinct change${ranked.length > 1 ? "s" : ""}` : ''}` +
    `${args.only ? ` (partial: --only ${args.only})` : ''}`;
  const md = [`# uilock check`, '', head, '', `Lock: ${lock.lockedAt}${lock.commit ? ` at ${lock.commit.slice(0, 10)}` : ''} · checked against ${cfg.baseURL}`, ''];
  if (flaky.length) md.push(`Flaky (differed once, matched on retry): ${flaky.join(', ')}`, '');
  if (stale.length) md.push(`Stale accepted entries (no longer match the current state, remove or re-approve): ${stale.map((a) => a.id).join(', ')}`, '');
  for (const g of ranked) {
    md.push(`## ${g.group} · ${g.facet} · ${g.members.length} facet${g.members.length > 1 ? 's' : ''}`, '', ...g.members.map((m) => `- \`${m.id}\``), '', '```diff', g.shown, '```', '');
  }
  fs.writeFileSync(p.report, md.join('\n'));
  console.log(head);
  for (const g of ranked) console.log(`\n${g.group} · ${g.facet} · ${g.members.length}× · ${g.members[0].id}${g.members.length > 1 ? ` (+${g.members.length - 1})` : ''}\n${clip(g.shown, 40)}`);
  if (flaky.length) console.log(`\nflaky: ${flaky.join(', ')}`);
  if (stale.length) console.log(`\nstale accepted entries: ${stale.map((a) => a.id).join(', ')}`);
  console.log(`\nreport: ${p.report}`);
  process.exit(open.length ? 1 : 0);
}
function group(diffs) {
  const groups = new Map();
  for (const d of diffs) { const k = sha(d.facet + '\n' + d.key); if (!groups.has(k)) groups.set(k, { facet: d.facet, text: d.text, members: [] }); groups.get(k).members.push({ id: d.id, sha: d.sha }); }
  return [...groups.values()].sort((x, y) => rank(x.facet) - rank(y.facet) || y.members.length - x.members.length).map((g, i) => ({ group: `G${i + 1}`, ...g }));
}
// Print each distinct hunk once: later groups that contain it point back to the group that showed it first.
function dedupeHunks(groups) {
  const first = new Map();
  return groups.map((g) => {
    const hunks = g.text.split('\n@@\n').map((h) => h.replace(/^@@\n|\n@@$/g, ''));
    const out = hunks.map((h) => {
      const key = g.facet + '\n' + h.split('\n').filter((l) => l[0] === '+' || l[0] === '-').join('\n');
      if (first.has(key)) return ` (hunk already shown in ${first.get(key)})`;
      first.set(key, g.group);
      return h;
    });
    return { ...g, shown: out.join('\n@@\n') };
  });
}
const rank = (f) => ['error', 'console', 'network', 'state', 'events', 'storage', 'aria', 'tabOrder', 'dom'].indexOf(f);
const clip = (t, n) => { const l = t.split('\n'); return l.length > n ? [...l.slice(0, n), `… ${l.length - n} more lines in the report`].join('\n') : t; };

function cmdAccept(args) {
  const p = P(args.dir);
  const ids = args._.slice(1);
  if (!ids.length || !args.reason) die(2, 'usage: accept <G1|facet-id>... --reason "why this change is intended"');
  if (!fs.existsSync(p.groups)) die(2, 'run "check" first');
  const groups = readJson(p.groups);
  const accepted = fs.existsSync(p.accepted) ? readJson(p.accepted) : [];
  const add = [];
  for (const id of ids) {
    const g = groups.find((x) => x.group === id);
    const m = g ? g.members : groups.flatMap((x) => x.members).filter((x) => x.id === id);
    if (!m.length) die(2, `${id} is not a group or facet id from the last check`);
    add.push(...m);
  }
  const at = new Date().toISOString();
  for (const m of add) {
    const rest = accepted.filter((a) => a.id !== m.id);
    accepted.length = 0;
    accepted.push(...rest, { id: m.id, sha: m.sha, reason: args.reason, at });
  }
  writeJson(p.accepted, accepted.sort((x, y) => (x.id < y.id ? -1 : 1)));
  console.log(`uilock: accepted ${add.length} facet${add.length > 1 ? 's' : ''} at their current state. Any further change to them fails again.`);
}

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];
if (cmd === 'lock') await cmdLock(args);
else if (cmd === 'check') await cmdCheck(args);
else if (cmd === 'accept') cmdAccept(args);
else die(2, 'usage: uilock.mjs <lock|check|accept> [options]   (see the header of this file)');
