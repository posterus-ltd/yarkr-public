# Root cause or no merge

A failing check is information about a cause. A hack fix destroys the information and keeps the cause. Because
agents are rewarded by green builds, the factory must make the honest fix the only one that can go green.

## The repair procedure

Every repair, by an agent in the loop or by you working interactively, follows four steps and leaves evidence for
each.

1. **Reproduce.** Save the failing input, the expected outcome and the smallest repeatable check: a failing
   `Example` or unit test. For an intermittent fault, control the timing or replay the recorded event sequence. For
   a CVE, the affected version found in a dependency or artefact scan is the evidence.
2. **Trace.** Name the broken invariant and its owner. Explain how the failure happened and why the existing checks
   missed it. Look in the exemplar, the generator, the configuration and sibling modules for the same cause.
3. **Correct.** Fix the owner. Fix any faulty template, regenerate derived output and repair affected consumers.
   Keep unrelated refactoring out of the change.
4. **Verify.** Run the same check on the original revision and on the corrected one. Require the expected failure
   first, then a pass. Run the affected checks, confirm the original symptom is gone, and keep the regression check.
   If evidence is missing, the issue stays open.

`factory check --repair` validates that before-and-after evidence, including the original failing revision, and
rejects an absent, skipped or weakened check.

## What the factory refuses

- **A fix cannot touch its judge.** The fix-scope gate rejects a repair pull request that edits feature files,
  existing tests, rules, budgets or workflows. If the spec or the rule is what is wrong, that is a different loop
  with a different owner: return the work to the spec station or open a factory-improvement issue.
- **Nothing can be suppressed.** No skipped or pending tests, no lint or type opt-outs, no ignored advisories, no
  automatic reruns. A flaky test is a defect with a cause: quarantining it means deleting the false confidence,
  opening the cause as work, and blocking the module's releases until it is solved.
- **No masking.** Arbitrary sleeps, extra retries that hide a failure, swallowed exceptions, relaxed assertions
  and hand edits to generated output are all rejected.
- **No special-casing a caller to work around a callee.**

## Where to fix

Prefer the earliest point that makes the problem impossible: the type before the validation, the generator before
the generated file, the port before each adapter, storage before the screen.

Example. Two simultaneous submissions both read "no lead exists" before either write commits, and two leads
appear. Disabling the submit button in React leaves every other API caller exposed to the same race. The owner is
the Forms module: enforce atomic uniqueness on form id and submission id in storage, return the original receipt
for an identical payload, reject conflicting reuse. Then run concurrent requests against real storage and verify
one lead, one recorded `LeadCaptured` event, and one notification even when that event is delivered twice.

## Naming and counting causes

- **Every fix names its cause class**: spec, domain rule, adapter, kernel, generator or gate. A pull request
  template field carries it and a check requires it. Kernel, generator and gate causes route to `evolve`, because
  the root lies in the factory and will bite again elsewhere.
- **Recurrence is a factory defect.** When the same check fails in three pull requests, open one improvement issue.
  Three similar patches mean the paved road has a hole.
- **Fix the teacher.** If an exemplar spread the defect, correct the exemplar and everything copied from it in the
  same series.

## CVE remediation

1. **Trace exposure.** Follow the affected version through the lockfile to each importing package and each built
   artefact. Record the advisory, the affected range, the dependency paths, the deployment scope and whether the
   vulnerable code is reachable. Unknown exposure stays open for investigation; it is never assumed safe.
2. **Remove the cause.** Upgrade the dependency or its parent, remove it, or migrate to a maintained alternative.
   If no fixed version exists, isolate it behind a port or reduce exposure within existing authority.
3. **Verify twice.** Rebuild from the lockfile, rescan, test compatibility, then check the deployed artefact for
   the affected version. Track *fixed in source* separately from *verified in deployment*.

Dismissing an alert, hiding a finding or overriding a version without compatibility evidence cannot close the
issue. Accepting a risk is loosening a gate: it needs a named owner, an ADR and an expiry date after which the gate
fails again.

## Acceptance tests for the repair machinery

Keep these as replayable fixtures:

- A skipped regression test fails repair verification.
- A repair that edits the failing feature file fails the fix-scope gate.
- The same advisory replayed by webhook and by daily scan yields one remediation pull request.
- A deployed artefact that still holds the affected version keeps the issue open after the source is fixed.
- A weekly refactor run with no measured problem produces no pull request.
