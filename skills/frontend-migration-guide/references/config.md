# `uilock.config.json` reference

JSON, at the project root (or `--config <file>`). Unknown keys are rejected. Everything except `baseURL`,
`webServer` and `channel` is hashed into the lock: changing it afterwards makes `check` exit 3.

## What to capture

| Key | Default | Meaning |
| --- | --- | --- |
| `baseURL` | `http://localhost:3000` | where the app is served; override per run with `--base-url` |
| `viewports` | `[{ "name": "desktop", "width": 1280, "height": 800 }]` | every route and flow runs once per viewport |
| `routes` | `[]` | `"/path"` or `{ "name", "path", "waitFor": <target> }`; name defaults to the slugged path (`/` → `home`) |
| `flows` | `[]` | `{ "name", "start": "/path", "steps": [<step>…] }` |
| `dom` | `"semantic"` | `"semantic"`: visible elements only, bare `div`/`span` unwrapped. `"strict"`: every element. `false`: off |
| `keepAttributes` | `[]` | extra attributes to keep in `dom`, e.g. `["data-testid", "id", "src"]` |
| `dropAttributes` | `[]` | attributes to drop from `dom`, e.g. `["title"]` |
| `tabStops` | `15` | Tab presses recorded per route; `0` turns `tabOrder` off |
| `network` | `{ "ignore": [], "bodies": "keys" }` | `ignore`: URL globs. `bodies`: `"keys"` (sorted top-level keys), `"full"`, `"none"`. `false`: off |
| `console` | `{ "warnings": false }` | errors and uncaught exceptions, first line each; `false`: off |
| `storage` | `true` | names of localStorage and sessionStorage keys and cookies |

Kept in `dom` by default: `role`, every `aria-*`, `href`, `alt`, `title`, `name`, `type`, `placeholder`, `for`,
`disabled`, `checked`, `selected`, `required`, `readonly`, `hidden`, `tabindex`, `lang`, `target`, `rel`, `action`,
`method`, `colspan`, `rowspan`, `scope`, `autocomplete`, `inputmode`, `min`, `max`, `step`, `pattern`, `maxlength`,
`minlength`, `multiple`, `open`, `contenteditable`, `download`, `list`, `form`, `headers`. Attributes that point at
ids (`for`, `aria-labelledby`, `aria-controls`, …) keep their presence but not their value. Live form state is
added as `:value="…"` and `:checked`. `svg` is kept as a leaf.

## Targets

A target says which element a step acts on. Use the first form that works, top to bottom:

```json
{ "role": "button", "name": "Save" }          // + "exact": true, "level": 2 (headings)
{ "label": "Email" }
{ "text": "Forgot password?" }
{ "placeholder": "Search" }   { "altText": "Logo" }   { "title": "Close" }
{ "testId": "row-3" }                         // only if the migration keeps test ids
{ "css": ".legacy-only" }                     // last resort: breaks when markup changes
"role=button[name=\"Save\"]"                  // any Playwright selector string
```

Modifiers on any object target: `"within": <target>` scopes the search, `"nth": 0` picks one of several matches.

## Steps

One verb per step. Each step waits for the page to settle and then records a checkpoint named `<n>:<name or verb>`.

| Step | Does |
| --- | --- |
| `{ "click": T }` `{ "dblclick": T }` `{ "hover": T }` `{ "focus": T }` | pointer and focus |
| `{ "fill": T, "value": "…" }` | replace a field's value |
| `{ "select": T, "value": "…" }` | choose an option in a `<select>` |
| `{ "check": T }` `{ "uncheck": T }` | checkbox, radio, switch |
| `{ "press": "Escape" }` | key on the focused element; add `"on": T` to target one. Keys: Playwright names (`Enter`, `ArrowDown`, `Shift+Tab`) |
| `{ "goto": "/path" }` `{ "back": true }` `{ "reload": true }` | navigation |
| `{ "waitFor": T }` | wait until visible; `"state": "hidden"` waits for it to go away |
| `{ "waitForURL": "**/done" }` `{ "wait": 300 }` | wait for a URL glob, or a fixed delay (avoid) |

Step options: `"name": "…"` labels the checkpoint; `"capture": false` runs the step without recording one.

A step that fails records an `error` facet and the rest of the flow is recorded as skipped. During `lock` any failed
step aborts the lock.

## Determinism

| Key | Default | Meaning |
| --- | --- | --- |
| `replay` | none | URL glob or list of globs. Recorded during `lock` into `.uilock/tape/`, replayed on every later capture. The nth identical request (method, path, query, body) gets the nth recorded response; an unrecorded request is aborted and shows up in `network` and `console` |
| `reset` | none | shell command run before each unit whenever the real backend is used (the recording pass, or every run without `replay`) |
| `mask` | `[]` | CSS selectors whose content is replaced by `▒` in `aria` and `dom` |
| `maskText` | `[]` | `{ "pattern", "flags": "g", "replace": "▒" }` regex replacements applied to every captured line |
| `clock` | `"2025-01-15T12:00:00Z"` | fixed `Date.now()`; timers still run. `false`: real time |
| `seedRandom` | `true` | deterministic `Math.random` |
| `locale` / `timezone` / `colorScheme` | `en-US` / `UTC` / `light` | browser context settings |
| `settle` | `{ "networkIdleMs": 3000, "timeoutMs": 5000, "intervalMs": 200 }` | a checkpoint is taken when the network is idle and two accessibility snapshots in a row are equal |
| `actionTimeoutMs` | `5000` | per action and per wait |

Animations and transitions are always disabled, reduced motion is requested and service workers are blocked.

## Environment

| Key | Default | Meaning |
| --- | --- | --- |
| `browser` / `channel` | `chromium` / none | `chromium`, `firefox`, `webkit`; `channel: "chrome"` uses the installed Chrome |
| `storageState` | none | Playwright storage state file for signed-in runs (create it once, keep it out of git if it holds real tokens) |
| `contextOptions` | `{}` | merged into `browser.newContext()`: `extraHTTPHeaders`, `httpCredentials`, `geolocation`, … |
| `webServer` | none | `{ "command": "npm run preview", "url", "timeoutMs" }`: started before and stopped after the run |

## CLI

```
uilock.mjs lock   [--config f] [--dir .uilock] [--base-url URL] [--workers N] [--relock]
uilock.mjs check  [--only <substring of unit id>] [--base-url URL] [--workers N] [--no-retry]
uilock.mjs accept <G1|facet-id>... --reason "…"
```

- `--workers N` runs units in parallel. Use it only with `replay`, or when units cannot disturb each other's data.
- `check` captures a differing unit a second time; if that matches it is reported as flaky, not failed.
- Ids: unit `desktop/flow:add-todo`, facet `desktop/flow:add-todo#2:add/network`.

## Files

```
.uilock/lock.json        hashes of baseline + tape, config hash, lock commit      commit
.uilock/baseline/        one JSON per unit and viewport, facets as line arrays    commit, never edit
.uilock/tape/            recorded backend responses (check for secrets first)     commit, never edit
.uilock/accepted.json    approved differences: facet id, state hash, reason       commit
.uilock/current/         last capture and its groups                              ignored
.uilock/report.md        last check, all groups with diffs                        ignored
```

Continuous integration: run `check` with `webServer` set, and fail the job if `git diff --quiet <lock-commit> -- .uilock/baseline
.uilock/tape .uilock/lock.json uilock.config.json` reports a change.
