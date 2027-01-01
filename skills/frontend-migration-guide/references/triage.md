# Triage: reading a failed check

`check` groups facets that changed in the same way (`G1…Gn`) and prints each distinct diff hunk once. `-` lines are
the lock, `+` lines the current app. In `aria` and `dom`, lines are matched ignoring indentation, so a new wrapper
shows as one added line and its unchanged children as context.

## Order

1. `error`: a flow could not run. Everything after it in that flow is skipped, so fix these first.
2. `console`, `network`: runtime failures and backend contract. They usually explain `aria` and `dom` groups below.
3. `state`, `events`, `storage`: routing, focus and side effects.
4. `aria`, `tabOrder`: what assistive technology and keyboard users get.
5. `dom`: what is left once the above are clean.

Re-run `check` after each fix: one cause often clears several groups.

## Signatures

| Diff | Likely cause | Verdict |
| --- | --- | --- |
| `+failed: locator.click: Timeout` in `error` | control missing, renamed, disabled, covered by an overlay, or rendered later than the settle window | regression until shown otherwise |
| `+pageerror: …` / `+error: …` | exception in migrated code; hydration mismatch; missing provider or env var | regression |
| `-POST /api/x body={title} → 201` `+POST /api/x body={name} → failed` | payload shape changed; `failed` means the request was not on the tape | regression |
| a `GET` gone or new at a checkpoint | data loading moved (earlier, later, deduplicated, duplicated). New caching or prefetching is often fine, a lost request is not | ask |
| `-GET /api/x?page=2` `+GET /api/x?page=1` | state not wired to the query | regression |
| `url:` differs | redirect, trailing slash, hash vs history routing, lost query param | regression unless the brief changes URLs |
| `title:` differs | head management not migrated | regression |
| `-focus: button "Close"` `+focus: body` | focus not moved into an overlay, or not restored to the trigger on close | regression (WCAG 2.4.3) |
| `tabOrder` reordered or shorter | DOM order changed, `tabindex` lost, a control became a `div` | regression |
| `-local:cart` in `storage` | persistence key renamed or dropped: returning users lose state | regression unless a data migration exists |
| `- button "Save"` `+ button` (no name) | icon button lost its label | regression |
| `- heading "X" [level=2]` `+ heading "X" [level=3]` | heading outline changed | intended only if the brief says so |
| `+ banner:` / `+ main:` / `+ navigation:` wrapping existing nodes | landmarks added by semantic elements | usually an improvement: intended, user approves |
| `- dialog "Help":` subtree gone after "open" | overlay not rendered, or rendered without its role | regression |
| `- listitem: …` rows gone | data did not load: look at `network` and `console` at the same checkpoint | regression |
| `- textbox "Email"` `+ textbox "Email": a@b.c` after submit | form no longer resets, or submit failed | regression |
| `[expanded]`, `[checked]`, `[selected]`, `[disabled]` flipped | state attribute not wired in the new component | regression |
| `+<section>`, `+<form>`, `+<header>` in `dom` with `aria` unchanged | wrapper elements changed | equivalent |
| `+<button type="button">` | explicit type added | equivalent (and safer inside forms) |
| `<a href="/x">` → `<a href="/x/">` | router link normalisation | check the route resolves; then intended |
| text joined or split (`"Total: 5"` vs `"Total:"` `"5"`) | inline element added or removed around text | equivalent if `aria` is unchanged |

## Is a `dom`-only group really equivalent?

Yes only if, at the same checkpoint: `aria`, `state`, `tabOrder`, `network`, `console`, `storage` and `events` have
no open difference, and the added or removed elements carry no kept attribute other than `type` or `role` values the
element has implicitly. Still check by hand what the lock cannot see:

- a wrapper that became a `<form>` now submits on Enter;
- a `<label>` wrapping a control changes the click target;
- a `<button>` inside a `<form>` without `type` now submits;
- removed elements that CSS selectors or third-party scripts (analytics, consent, A/B tools) hook into.

## Presenting a group to the user

One block per group, nothing accepted before they answer:

```
G4 · aria · 12 facets (every route, both viewports)
  + banner:            ← header is now a <header> landmark
  - text: ▒  + time: ▒ ← clock wrapped in <time>
Proposed verdict: intended (semantic HTML, accessibility improvement). Accept?
```

On approval: `uilock.mjs accept G4 --reason "<their words or the brief's>"`. Group numbers are valid until the next
`check`; accept right after showing them.

## When the check looks wrong

- **Flaky** (listed after a retry matched): the settle window is too short for that screen or something volatile is
  unmasked. It was stable at lock time, so the new code made it slower or non-deterministic: find out which.
- **Everything differs**: wrong `--base-url`, wrong build mode, app not running, or auth state expired
  (`storageState`). Check the first `state` and `console` group before reading anything else.
- **Exit 3**: baseline or config differs from the lock. `git checkout <lock-commit> -- .uilock/baseline .uilock/tape
  .uilock/lock.json uilock.config.json`, then re-run. If the config has to change, that is a relock on the lock
  commit, and the user's decision.
- **A real gap in the inventory** found mid-migration: add the route or flow in a worktree at the lock commit,
  relock there, bring `.uilock/` and the config over. Never lock the half-migrated app.
