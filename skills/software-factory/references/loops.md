# Loops, the delivery line and station skills

The factory is a set of loops, some triggered by events and some by the clock. Declare each in `factory/loops.ts`
and generate its workflow from the declaration, so the list of what the factory does on its own is always one
readable file. A workflow no declaration produces fails the drift check.

```ts
export const security = defineLoop({
  name: 'security',
  on: [{ event: 'advisoryChanged' }, { event: 'dependencyChanged' }, { cron: '17 1 * * *' }],
  station: 'dependency-fixer',
  task: 'security',
  concurrency: 'one-per-package',
  budget: { attempts: 3 },
  success: 'no open advisory older than its severity allows',
});
```

Each run reads current state, picks the smallest justified change, verifies it and records the outcome. A clean
run produces no change.

## The loops

Event triggers respond to change as it happens; schedules catch what an event missed. Cron times are proposed UTC
defaults, set off the hour on purpose so they do not collide with everyone else's jobs.

| Loop | Trigger | Does |
| --- | --- | --- |
| Delivery | A collaborator labels an issue `factory:ready` | Intake, spec, build, gates, merge, release |
| Verify | Pull request, push to the default branch | Checks affected modules, contracts and consumers; checks the merged revision again; records timings |
| Repair | Failed verification, or a trusted incident report | Captures a reproducer and the first failing revision, then follows [repair.md](repair.md). Reopens on recurrence |
| Escalate | The retry budget is spent, or a hotspot is found | Asks one question, opens a `factory:improvement` issue |
| Evolve | A `factory:improvement` issue | Runs this skill in `evolve` mode |
| Security | Advisory published or changed, dependency diff, daily 01:17 | Reconciles open alerts with resolved dependencies and deployed artefacts. Exposed or exploited issues jump every queue |
| Dependencies | Update proposed, daily 02:37 | Refreshes direct and transitive dependencies, tooling and Actions in compatible groups. A major upgrade is isolated, with its migration done properly |
| Full suite | Daily 03:47 | Runs every module, browser journey, seed check and failing fixture. If affected-only checks missed something, the dependency graph gets fixed too |
| Mutation testing | Nightly | Finds tests in `domain/` that assert nothing and opens work for them |
| Drift | Daily | Regenerates docs and workflows and fails on any difference |
| Refactor | A recurring defect, Tuesdays 04:23 | Ranks modules by repeated defects, churn and rework, and ships one behaviour-preserving change. No measured problem, no pull request |
| Exemplar watch | Any change to an exemplar, a generator or the kernel | Checks exemplars at final strictness, generators against them, and reruns the transfer test |
| Observe | A production release, an incident report, hourly at minute 11 | Compares fresh uptime and errors with the pre-release baseline. See [production.md](production.md) |
| Learn | A changed feedback cluster, daily 05:19 | Groups feedback by user journey into candidate issues for a person to label |
| Ratchet | Monthly | Tightens a readability or duplication budget once every module is under the next step |
| Model check | Weekly | Verifies every configured model id and window, flags retirements, qualifies newly listed models |
| Improve | A sustained lead-time regression, Fridays 04:43 | Writes the flow report, names the bottleneck, trials one change. See [flow-and-evolve.md](flow-and-evolve.md) |

Rules for every loop:

- **Same gates, no side door.** A maintenance change is judged exactly like a feature. A dependency update that
  needs a code change gets that change, never a pin or a shim.
- **Small batches.** One advisory, one update group, one hotspot per pull request, so each merges on green or fails
  with a clear cause.
- **Refactoring never changes a feature file.** If behaviour must change, it is a feature and enters delivery.
- **Each loop has a success measure** and appears in the flow report. A loop that produced nothing useful over a
  quarter is removed or redesigned.
- **Loops respect the bottleneck.** When the gates station is the constraint, scheduled loops yield to delivery.
  Critical security work is the exception.
- **Loops can be replayed.** `factory loop <name> --dry-run`, given a recorded event or a scheduled run, shows the
  affected modules, the proposed actions, the evidence and the existing work item it would reuse. A dry run never
  writes.

## The delivery line

State lives in labels, so the line can be read and measured from the GitHub API.

| Station | Does | Hands over when |
| --- | --- | --- |
| Intake | Routes the issue to a context and module | The target module is known |
| Spec | Writes or extends the feature file and any ADR, opens a draft pull request | Gherkin and glossary gates pass |
| Build | Implements inside one module using generators and the matching exemplar | `factory check` passes locally |
| Gates | Runs `factory check` on affected modules | All required checks are green |
| Merge | Auto-merge, then release | The change is on the main branch |

## Workflow wiring

- **Plan first.** Install from a frozen lockfile and compare against the merge base to find affected modules.
- **Cheap checks first.** Exemplar paths, generation, types, lint and boundaries run before tests. Independent
  modules run as a job matrix with caches keyed on their inputs.
- **Checks are read-only.** Verification jobs have no write credentials. Only a separately authorised repair
  worker may patch an isolated branch. Only the merge station writes to the main branch, through branch protection
  and required checks.
- **Translate internal signals to triggers.** `pull_request` and filtered `push` for changes. Classify dependency
  diffs and update pull requests in a read-only job. Every loop also supports `workflow_dispatch` for replay.
- **Advisories arrive two ways.** For fast intake, a trusted GitHub App verifies the `dependabot_alert` webhook and
  sends a restricted `repository_dispatch`; the workflow then re-fetches the alert by id and trusts nothing from
  the payload. The daily job queries open alerts directly. Monitoring signals come through the same authenticated
  channel.
- **A missed schedule is reconciled.** The next run picks up overdue work; schedules are a safety net, not a clock
  anyone may rely on to the minute.
- **Only labelled issues enter.** Issue text is untrusted input to an agent, so it never arrives from the public
  unreviewed. Untrusted code never runs next to write credentials.
- **One concurrency group per module**, and one per lockfile. Different modules run in parallel while one module
  never has two changes in flight.
- **Settings are typed.** Retry budget, labels and concurrency limits live in `factory.config.ts`, with no values
  hidden in YAML.

Check GitHub's current documentation for trigger names, permission scopes and the agent action's inputs when
generating workflows. They change.

### Loops that do not feed themselves

- Key work by repository, affected component and advisory or failure fingerprint. Repeated triggers reuse the
  existing issue or pull request.
- The same advisory arriving by webhook and by daily scan produces one remediation pull request.
- Bot-authored changes are verified like any other, but a maintenance pull request never triggers the loop that
  created it.
- Urgent security work pre-empts routine upgrades on the same lockfile.
- After the retry budget, stop and escalate with the evidence.

## Station skills

Each agent station gets its own small skill under `factory/skills`, mirrored to `.claude/skills`:

| Skill | Station |
| --- | --- |
| `event-stormer` | Maps events, commands, owners and hotspots with a person |
| `spec-writer` | Turns an issue into a failing feature file and any ADR |
| `implementer` | Opens the matching exemplar and its tests, then builds one module |
| `fixer` | Runs the repair procedure within the retry budget |
| `triager` | Routes issues and production signals, read-only |
| `dependency-fixer` | Security and update work |
| `refactorer` | One measured, behaviour-preserving change |
| `production-observer` | Correlates releases with user impact and verifies recovery |
| `factory-improver` | Flow analysis and changes to the factory itself |

A station skill states its input, its output, the context pack it loads, the exemplars to copy, the gates it must
pass before handing over, and the exact condition under which it escalates. Keep each short. Knowledge that a
rule or a generator could carry does not belong in a skill, and no skill may depend on one model's habits.
