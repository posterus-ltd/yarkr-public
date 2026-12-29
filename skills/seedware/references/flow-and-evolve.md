# Flow, the bottleneck and evolving the factory

## The flow report

`factory flow` reads label and workflow timestamps and reports, per loop and station:

- queue time, run time, first-pass rate, retries, rework and human interventions;
- peak context share, broken down by model, with cost;
- lead time from `factory:ready` to merge, as median and 95th percentile;
- accepted business outcomes per week, each counted once;
- escalations per merged change, advisory age by severity, dependency lag, Actions minutes;
- from production: escaped defects per release, change failure rate, time to detect, time to restore.

Make no performance claim until real runs have set a baseline.

## The five focusing steps

1. **Identify** the station with the longest queue, ranking recurring delays by total time lost on the critical
   path.
2. **Exploit** it: remove waste there first, such as flaky checks, cold caches or oversized changes.
3. **Subordinate** everything else: limit work entering the bottleneck so its queue does not grow, and parallelise
   independent work elsewhere.
4. **Elevate** it: add parallelism, or a better generator, rule or skill.
5. **Measure again.** The constraint has moved; start over.

Throughput habits the factory enforces where it can: one `Example` per pull request, affected-only checks, remote
cache, trunk-based flow with no long-lived branches, auto-merge on green.

## Trialling an improvement

One change at a time, reversible, with evidence on both sides.

1. State the delay, its baseline and the criteria for keeping or reverting the change before making it.
2. Replay the same changes against the old and the new version. Passing work and deliberately failing fixtures
   must produce identical outcomes.
3. Trial on comparable work. Keep the change only if throughput or lead time improves **without** a higher defect
   or rollback rate. Otherwise revert.

Example: browser setup dominates the gates station. Build the app once and reuse it across isolated test workers,
replay last week's changes against both setups, and keep it only if every fixture still fails for its expected
reason.

Acceptance rules and permissions are outside the optimiser's authority. An improvement that needs a looser gate
is not an improvement the factory can make alone.

## Evolving the factory

Run this for every escalation, every escaped defect, every recurring failure and every bottleneck report.

1. **Classify the cause.**
   - Bad output passed the gates.
   - An agent hand-rolled something.
   - A station lacked knowledge.
   - The spec was ambiguous.
   - An exemplar taught the wrong thing.
   - A gate was flaky or slow.
   - Production showed something no spec covered.
   - A station ran over its context budget.
2. **Choose the strongest remedy that fits**, in this order:
   1. a kernel type that makes the mistake unrepresentable;
   2. a generator that produces the right thing;
   3. a lint or structure rule;
   4. a corrected exemplar;
   5. a line in a station skill;
   6. a document.

   Prose is the weakest remedy because nothing enforces it. When you settle for a weaker one, say why the stronger
   ones did not fit.
3. **Prove it.** Add a fixture under `factory/fixtures` that fails without the change and passes with it. Fixtures
   are the factory's own regression suite: they show that old rules still catch old mistakes.
4. **Repair what the hole let through.** Find existing code with the same fault and fix it in the same series, so
   the code base never teaches the old way.
5. **Record it** in an ADR that links the escalation.
6. **Ship it through the line** like any other change.

If the remedy would loosen or remove a gate, stop and ask the owner of `factory/`, giving the evidence and the
alternatives.

## First release test for a new factory

From a clean checkout, in one sitting:

- [ ] The reference behaviour is proven in React and through the API.
- [ ] A fresh agent implements the second module and passes its acceptance suite without editing the first
      module's internals.
- [ ] Regeneration produces an empty diff.
- [ ] Each fixture produces its expected CI failure.
- [ ] The maintenance and production replay checks pass.
- [ ] A timing report exists and names a bottleneck.
