# The seed

A good code base inside a factory produces good code, and a mediocre one produces mediocre code at the same speed.
An agent asked to add a use case reads the neighbours and writes one more like them. Whatever the first 30,000
lines or so contain, including every shortcut, becomes the house style. Treat the seed as the most valuable
artefact the factory will ever hold, and as the one place where human attention is spent up front on purpose.

## Rules

- **One exemplar per pattern.** Build one of each before building two of any: an aggregate with real business
  rules, a policy that reacts to an event, a process spanning several steps, a read model, an adapter to an outside
  system, and for the UI a list screen, a form and a detail screen. Add patterns the domain needs; do not invent
  ones it does not.
- **Complete, not happy-path.** An exemplar shows the whole route from React to durable storage, including
  validation, retries, concurrent requests and failures.
- **Register each exemplar** in `factory/exemplars.ts` with its contract, its implementation and its feature file.
  Station skills and generators point at exemplars by path, so agents copy the best code and never merely the
  nearest. Paths point at live files, and a stale path fails the check.

  ```ts
  export const exemplars = defineExemplars({
    submitCommand: {
      contract: 'modules/leads/forms/contract.ts',
      implementation: 'modules/leads/forms/application/submit-form.use-case.ts',
      behaviour: 'modules/leads/forms/features/form-submission.feature',
    },
  });
  ```

- **One way to do each thing.** One state approach, one data-fetching approach, one error style, one test shape. A
  second way needs an ADR and then replaces the first everywhere, in the same change series. Enforce it with a
  dependency allowlist: one library per concern.
- **Zero exemptions.** No baseline file, no legacy folder, no rule switched off for now, no budget set loose to be
  tightened later. Gates run at final strictness from the first commit. An exemption in the seed is copied a
  thousand times. Deliberately bad examples live only in `factory/fixtures`, out of agents' reach.
- **A person reviews every exemplar.** Present each with the pattern it sets, the alternatives rejected and what
  agents will copy from it. The reviewer checks the path as well as the code: exemplar paths are the naming
  standard every later file copies. After the seed, routine review stops.
- **Write slowly.** One exemplar per pull request. If an exemplar feels awkward to write, the kernel or a generator
  is wrong: fix that first, then rewrite the exemplar.
- **Refactor the seed before growing it.** When a later exemplar reveals a better shape, bring the earlier ones up
  to it at once. Inconsistent exemplars teach agents that inconsistency is acceptable.
- **Count honestly.** Count authored application, framework and test code. Leave out generated files, dependencies
  and build output. Never add code to reach a number.

In an existing repository, audit candidate examples before promoting any of them, and remove the competing
shortcuts in the same series.

## The transfer test

The seed is good when a stranger can extend it correctly without help. Prove that before scaling.

1. Start a fresh agent from a clean checkout, with the repository and one new business outcome. Give no
   implementation hints. For the form pilot: *deliver one notification when the same event arrives twice.*
2. Judge the result with a fixed acceptance suite, never by impression:
   - the observable outcome is right, including a second, distinct event still being delivered;
   - the new module depends on others only through public contracts;
   - no file inside an existing module's internals changed;
   - the boundary pattern was reused, and no business logic was copied from the exemplar.
3. If the agent bypassed a contract, read another module's tables or duplicated a workaround, find what led it
   there. Simplify the exemplar, or encode the constraint in the kernel or a gate, repair every affected consumer,
   and repeat from a clean checkout.

Rerun the transfer test whenever an exemplar or a generator changes. Keep the agent's assessment separate from the
deterministic checks: the acceptance suite decides.

## Completion check

The seed is complete, and the unattended loops may be switched on, when all of these hold:

- [ ] The catalogue covers every pattern the event storm needs, and every path resolves.
- [ ] Every exemplar has been reviewed by a person.
- [ ] Every gate is at final strictness with no exemption anywhere.
- [ ] Each generator reproduces its exemplar's structure, and `factory generate --check` is clean.
- [ ] Every fixture still fails for its expected reason.
- [ ] A fresh agent passed the transfer test without coaching.

Reaching 30,000 lines grants nothing on its own. After the seed, keep tracking first-pass acceptance, rework and
human interventions per change: they show whether the seed still helps.
