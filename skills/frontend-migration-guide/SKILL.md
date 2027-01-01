---
name: frontend-migration-guide
description: "Run a major frontend refactor or migration against a locked behavioural baseline. Before any change, capture every route and user flow once (accessibility tree, normalised DOM, URL, title, focus, tab order, network calls, console errors, storage, dialogs) into a hash-locked snapshot, then check the refactored app against it after every slice and triage each difference as regression, equivalent or approved change. Use when migrating a frontend framework, build tool, router, state library, styling system or component library (CRA to Vite, Vue 2 to 3, AngularJS to React, class to hooks, CSS-in-JS to Tailwind, pages to app router), rewriting a UI with an agent, or when asked to prove a refactor changed nothing users can see or do."
---

# Frontend migration guide

A big frontend refactor is safe when "nothing changed for the user" is a command that exits 0, not an opinion.
Capture what the app does **once, on the old code**, lock it, and make every later step answer to it.

```
inventory ─▶ make deterministic ─▶ LOCK (old code) ─▶ migrate one slice ─▶ check ─▶ triage ─┐
                                                          ▲                                   │
                                                          └───────────── until PASS ──────────┘
```

The tool is `scripts/uilock.mjs` (Node 18+, Playwright ≥ 1.49 installed in the project under test). It is the only
judge. Config fields: [references/config.md](references/config.md). Reading and triaging differences:
[references/triage.md](references/triage.md).

## What gets locked

Each route and each flow step is a **checkpoint**; each checkpoint has **facets**, compared separately:

| Facet | Holds | A difference usually means |
| --- | --- | --- |
| `aria` | accessibility tree of the page (roles, names, states, values, link targets) | content, labels or semantics changed |
| `dom` | DOM reduced to tags, semantic attributes, form state and text; `class`, `style`, `id`, `data-*` and bare `div`/`span` wrappers dropped | markup changed beneath the accessibility tree |
| `state` | URL, title, focused element | routing, redirect or focus management changed |
| `tabOrder` | the first N Tab stops (routes only) | keyboard order changed |
| `network` | fetch/XHR/form/WebSocket calls: method, path, body keys, status | the app talks to the backend differently |
| `console` | console errors and uncaught exceptions | new runtime errors |
| `storage` | localStorage, sessionStorage and cookie names | persistence changed |
| `events` | dialogs, popups, downloads | a side effect appeared or went missing |
| `error` | a flow step that could not run | a control is gone, renamed or unreachable |

Not covered: pixels. Styling is what most migrations change on purpose, so it is not gated here; add screenshot
tests (Playwright `toHaveScreenshot`) for the few screens where appearance must not move.

## Invariants

- **The lock is taken once, on pre-migration code, and committed before the first migration change.** Record the
  lock commit in the migration notes.
- **Never write to `.uilock/baseline/`, `.uilock/tape/` or `.uilock/lock.json`, and never run `lock --relock`, while
  migrating.** A failing check is fixed in the app. `check` exits 3 when the baseline or the config no longer
  matches the lock.
- **The capture config is part of the lock.** Routes, flows, masks and facets cannot change after locking (only
  `baseURL`, `webServer`, `channel` may). A missing route or a needed mask means: check out the lock commit in a
  worktree, fix the config there, relock there, with the user's agreement.
- **Only the user accepts a difference.** `accept` records an intended change with its reason; run it only after the
  user approved that exact group. Present the diff, propose a verdict, wait.
- **Flows find controls the way users do**: role + accessible name, label, text. Never CSS classes, generated ids or
  test ids that the migration may rename, or the flow breaks for reasons no user would notice.
- **Same conditions both sides**: same build mode (production build preferred), same seed data, same viewport list,
  same browser. Dev servers add HMR noise and dev-only double renders.

## 1. Inventory

List what a user can reach and do; this list is the scope of the guarantee, so show it to the user before locking.

- **Routes**: read the router config or pages directory, the sitemap and the navigation components. Include one URL per
  distinct template (one product page, not all), plus the states a URL can encode: empty, error, 404, signed out.
- **Flows**: one per interaction that changes what the user sees or what the app stores or sends: sign in, submit
  each form (valid and invalid), open and close each overlay (dialog, menu, drawer, tooltip, combobox), tabs and
  accordions, sort/filter/paginate, add/edit/delete, keyboard paths (`Escape` closes, `Enter` submits, arrow keys in
  menus), browser back after navigation, reload after a change (persistence).
- **Viewports**: one per layout breakpoint that changes which controls exist (burger menu vs nav bar).
- Explore the running old app with a browser tool to find flows the code does not make obvious. Anything left out is
  unguarded: write the exclusions down.

Write `uilock.config.json` at the project root:

```json
{
  "baseURL": "http://localhost:4173",
  "viewports": [{ "name": "desktop", "width": 1280, "height": 800 }, { "name": "mobile", "width": 390, "height": 844 }],
  "routes": ["/", "/pricing", { "name": "order", "path": "/orders/1001", "waitFor": { "role": "heading", "name": "Order 1001" } }],
  "flows": [
    { "name": "add-todo", "start": "/todos", "steps": [
      { "fill": { "label": "New todo" }, "value": "Walk dog" },
      { "click": { "role": "button", "name": "Add" }, "name": "add" },
      { "reload": true, "name": "persisted" }
    ] },
    { "name": "help-dialog", "start": "/todos", "steps": [
      { "click": { "role": "button", "name": "Help" }, "name": "open" },
      { "press": "Escape", "name": "close" }
    ] }
  ],
  "replay": "**/api/**",
  "reset": "npm run db:seed",
  "mask": ["[data-testid=build-info]"],
  "maskText": [{ "pattern": "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f-]{22}", "replace": "<uuid>" }]
}
```

Every step yields a checkpoint after the page settles; the state after each step is what gets compared, so name the
steps that matter and split long journeys into several flows (a broken step skips the rest of its flow).

## 2. Make it deterministic

`lock` captures everything twice and refuses to lock if the two captures differ, printing each unstable facet. Remove
the cause, in this order of preference:

1. **Backend**: set `replay` to the API glob. Responses are recorded during the lock and replayed, in sequence, on
   every later run, so the check judges the frontend alone and a call the old app never made fails loudly. Set
   `reset` to a command that restores seed data, so each recorded unit starts from the same state.
2. **Time and randomness** are already fixed (`clock`, seeded `Math.random`, animations off, UTC, `en-US`).
3. **Volatile text**: `maskText` regex for ids, hashes, versions; `mask` selector for a whole volatile region.
   Mask the smallest thing that moves. A masked region is unguarded.
4. **Third parties** (analytics, chat widgets, ads): `network.ignore` globs, or block them in the app's test config.

If a facet cannot be made stable, turn that facet off for the run rather than locking noise.

## 3. Lock

On the pre-migration commit, with the old app built and served:

```bash
npm i -D playwright && npx playwright install chromium      # once
node <skill-dir>/scripts/uilock.mjs lock
git add uilock.config.json .uilock && git commit -m "test: lock UI baseline before migration"
```

Then prove the lock can fail: break one thing by hand (rename a button label), run `check`, confirm exit 1 names it,
revert. A lock that has never failed has not been tested.

Optional hard stop for agents, in `.claude/settings.json`:
`"permissions": { "deny": ["Edit(.uilock/baseline/**)", "Edit(.uilock/tape/**)", "Edit(.uilock/lock.json)"] }`.

## 4. Migrate in slices, check after each

Order the migration so the app runs after every slice (build tool first, then shared primitives, then route by
route). After each slice:

```bash
node <skill-dir>/scripts/uilock.mjs check                    # everything
node <skill-dir>/scripts/uilock.mjs check --only route:pricing   # while iterating on one unit
node <skill-dir>/scripts/uilock.mjs check --base-url http://localhost:5174   # new app on another port
```

Exit 0 = matches the lock (or only accepted changes). Exit 1 = differences, grouped as `G1…Gn` by identical diff and
ranked `error → console → network → state → events → storage → aria → tabOrder → dom`; the full list is in
`.uilock/report.md`. Exit 3 = the lock was tampered with or the config drifted: restore, do not work around.

Commit a slice only at exit 0. Do not start the next slice on a red check: differences stack and stop being
attributable.

## 5. Triage every group

Work top-down; an upstream facet often explains the ones below it (a failed request explains the empty list).
Verdicts, detail in [references/triage.md](references/triage.md):

| Verdict | Test | Action |
| --- | --- | --- |
| **Regression** | a user, a screen reader, the backend or a later session can tell the difference, and nobody asked for it | fix the app, re-check |
| **Equivalent** | only the `dom` facet moved; `aria`, `state`, `network` are identical at that checkpoint | show the user the group; accept on approval |
| **Intended** | the migration brief asks for this change | show the user the group; accept on approval, with the reason |

```bash
node <skill-dir>/scripts/uilock.mjs accept G3 --reason "h2 → h1 on About, agreed in migration brief"
```

An acceptance pins the new state of those facets by hash: any further change to them fails again. `accepted.json` is
the reviewable list of everything the migration changed on purpose; commit it with the slice.

## 6. Finish

Done means: full `check` (no `--only`) exits 0 on a production build; every entry in `accepted.json` has a reason the
user gave or approved; no stale accepted entries are reported; the inventory's exclusions are listed in the summary.
Report: units and facets locked, groups fixed, groups accepted (with reasons), what was never covered.

Keep `uilock.config.json` and run `lock --relock` on the migrated code only when the user wants the new state as the
next baseline.

## Pitfalls

- Locking after "a few harmless preparatory changes". The baseline then certifies them unseen.
- Accepting a large `aria` group as "just restructuring". Landmarks, heading levels and accessible names are
  behaviour for assistive technology; only `dom`-only groups qualify as equivalent.
- Fixing a red flow by editing the flow. If the old selector no longer finds the control, the accessible name or
  role changed: that is the finding.
- Comparing a dev server against a production build, or different seed data: every diff is then noise.
- Flows that depend on what an earlier flow left in the backend. Each unit starts in a fresh browser context; give it
  fresh data too (`reset`), or lock order becomes part of the baseline.
- Masking until it passes. Each mask is a hole; list them in the final report.
- One viewport. Responsive navigation is where migrated components most often lose controls.
- Treating exit 0 as proof of visual parity. It proves structure, behaviour and effects, not appearance.
