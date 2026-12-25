# Context budget and model routing

## The 42% budget

An agent's judgement drops as its context window fills: early instructions fade, details blur, and it starts to
patch instead of think. The factory treats context as a scarce resource with a hard target. Every agent run stays
**strictly below 42%** of the window of the model doing the work. The share is the setting; the token ceiling is
computed per run.

For an effective capacity of `C` tokens and a target of `P` percent, the largest whole-token count that fits is

```
ceil(P × C / 100) − 1
```

| Window | Ceiling at 42% |
| --- | --- |
| 1,000,000 | 419,999 |
| 256,000 | 107,519 |
| 200,000 | 83,999 |
| 128,000 | 53,759 |

Use integer comparisons on the unrounded forecast. A model that degrades earlier than others carries its own lower
percentage in its profile.

The budget applies to **every agent in every loop**, including bootstrap, maintenance and production triage. Never
average across agents: a light parent does not compensate for a worker with an overloaded window.

### Measuring and forecasting

- Use the runtime's effective capacity and its currently occupied tokens. Count resident instructions,
  conversation, code, tool definitions and tool results once each. Cumulative API usage and cost are a different
  number; keep them apart.
- Forecast the peak: occupied tokens, plus expected new input, plus expected tool output, plus the allowance for
  the next response. Compare that with the ceiling before loading context, after tool results and before a handoff.
- Record whether usage was **measured, estimated or unknown**. Without runtime counters, estimate conservatively
  from known inputs. With unknown capacity or usage, work in small slices and report the uncertainty. Unknown is
  never marked compliant.
- Look up how the current agent runner reports usage; do not assume a field name.

### Shaping the code base so the budget is easy

Most of the budget is won by how the code base is shaped, and only a little by how agents behave.

- **Black boxes keep reads small.** To change a module an agent needs that module, the `contract.ts` of each
  module it depends on, the matching exemplar and the feature file. Contracts are the compact summary of
  everything else.
- **A program builds the context pack.** `factory context <module> <task>` prints exactly the files a station
  should load and an estimate of their tokens. Stations load the pack and nothing more, and look other things up
  with `factory where <term>`, which answers with paths and line ranges, never file dumps.
- **Discover before reading.** Find the owner by symbol search and the module graph. Read the contract, one
  exemplar and the failing test before opening internals.
- **A module must fit.** The context-fit gate fails when a module's pack exceeds half the ceiling of the
  smallest-window model allowed to work on it. The other half is for reasoning, edits and check output. A module
  that no longer fits is split along a boundary from the event storm.
- **Tools are quiet.** Failures only, capped, each as location, reason and fix. A tool that floods the window is a
  factory defect.
- **Raw evidence stays outside the prompt.** Full CI logs, monitoring exports and traces go to access-controlled
  artefacts. The agent gets a short redacted summary, the failed assertions, the relevant diff ranges and a
  reference it can fetch on purpose.
- **Every station starts fresh.** State lives in the repo, the labels and the pull request, never in a transcript.
  A retry receives the failure summary, not the previous run.
- **Work is cut to fit.** One `Example` per pull request, one module per change.
- **Instructions are short.** Station skills and always-loaded instruction files point at exemplars and commands.
  Whatever a type, generator or rule can carry is deleted from prose.
- **Noise stays out of reach.** Lockfiles, generated files, build output and fixtures are on an ignore list for
  agent reads and searches.

### Under pressure

When current or forecast usage reaches the ceiling, in order: **narrow** (stop optional reads, shrink the
operation), **hand off** (commit what passes and let a fresh run continue), **remeasure**. Compacting in place is a
fallback where the runtime supports it and a handoff is not possible; a written summary alone does not remove
earlier messages from the window.

A handoff is a structured artefact: the goal, the mandatory constraints, decisions made, changed paths and
revision, verification results, pointers to evidence, unresolved risks and the next check to run. If the target
cannot be reached, keep the critical evidence and the checks rather than the budget.

### Tracking

Each run records its peak context share. The flow report shows the median and 95th percentile per station, time
over target, unknown readings and handoffs. A station whose 95th percentile passes the budget is handled like a
bottleneck and goes to `evolve`, where the usual remedies are a module split, a tighter pack, a quieter tool or a
shorter skill. Quality gates are never the thing that gives.

Acceptance tests: on a 100,000-token window at 42%, a forecast of 41,999 fits and 42,000 does not. An agent
already over target reassesses before any further optional read. Unknown capacity yields unknown status. A fresh
agent can resume the same failing check from a handoff alone.

## Model routing

More than one model is available at any time, differing in window, speed, cost and rate limits. Running
everything on the strongest wastes money and hits rate limits early. Running everything on the cheapest fails the
hard stations. The factory scales by giving each task the smallest model that passes its gates.

### `factory.models.json`

Routing is data, versioned next to `factory.config.ts`. A profile is a named slot; a route is an ordered list of
profiles for one task. One entry pins the task to a single model.

```json
{
  "version": 1,
  "models": {
    "coding":    { "modelId": "provider/code-model",   "windowTokens": 1000000, "targetExclusivePercent": 42, "maxParallel": 8 },
    "reasoning": { "modelId": "provider/reason-model", "windowTokens": 256000,  "targetExclusivePercent": 42, "maxParallel": 3 },
    "fast":      { "modelId": "provider/fast-model",   "windowTokens": 128000,  "targetExclusivePercent": 42, "maxParallel": 16 }
  },
  "routes": {
    "implement": ["coding", "reasoning"],
    "verify": ["fast", "coding"],
    "security": ["reasoning"]
  }
}
```

The full set of tasks, with a sensible starting route for each:

| Task | Work | Primary | Fallback |
| --- | --- | --- | --- |
| `implement` | Feature implementation | coding | reasoning |
| `architecture` | Architecture and domain modelling | reasoning | coding |
| `specify` | BDD examples and acceptance tests | coding | reasoning |
| `review` | Seed and exemplar review support | reasoning | coding |
| `verify` | Verification triage | fast | coding |
| `repair` | Root-cause repair | reasoning | coding |
| `security` | CVE assessment | reasoning | none |
| `dependencies` | Dependency migration | coding | reasoning |
| `fullSuite` | Regression analysis | coding | reasoning |
| `refactor` | Refactoring | coding | reasoning |
| `observe` | Production triage | fast | reasoning |
| `learn` | Feedback analysis | fast | coding |
| `improve` | Bottleneck analysis | reasoning | coding |

Fill model ids, windows and limits from the provider's current documentation or from what the runner reports.
Never write them from memory, and store no secrets in this file. Check the file with:

```bash
node scripts/models-check.mjs factory.models.json
node scripts/models-check.mjs factory.models.json --task implement --used 30000 --next 40000
node scripts/models-check.mjs factory.models.json --task implement --used 30000 --next 40000 --down coding
```

The first form validates and prints each profile's ceiling. The second previews which model the task would get
for a projected size. `--down` simulates an unavailable profile.

### Rules

- **Stations name a task, never a model.** Skills, loops and workflows refer to tasks and profiles. Only
  `factory.models.json` holds real ids, so adopting a new model touches one file.
- **No model for deterministic work.** Type checks, dependency resolution and test execution never call one.
- **Match the profile to the kind of thinking.** High-volume, well-bounded work goes to the fast profile. Work
  inside one module with an exemplar to follow goes to the coding profile. Work that sets direction goes to the
  reasoning profile: event storming, specs, seed exemplars, root-cause analysis, changes to the factory.
- **A task can be overridden once.** A loop declaration or an issue label may route one hard task upward. Lowering
  is always allowed; raising counts against the spend ceiling.
- **A stronger model before a human.** The last retry in the budget goes to the task's stronger fallback with the
  failure summary.
- **The gates judge every model alike.** Quality comes from the kernel, the exemplars and the gates. That is what
  makes re-routing safe, so the factory may change routing on its own: the bar does not move.
- **Qualify before routing.** `factory qualify <model> <task>` replays a fixed set of past tasks kept under
  `factory/fixtures` and reports first-pass rate, retries, peak context share, run time and cost against the
  current model. Real work goes to a model only after it qualifies.
- **Route by evidence.** The flow report breaks every station down by model. When a cheaper profile reaches the
  same first-pass rate, move the task down. When retries climb, move it up or, better, find what makes the task
  hard and fix that in the factory.
- **Spend has a ceiling.** Each loop has a daily ceiling in `factory.config.ts`. The factory may spend less on its
  own; raising a ceiling needs a person.

### Dispatch and fallback

1. **Discover.** Ask the configured provider adapters which models the current identity can reach, at startup and
   after any capacity or authorisation change. Intersect that with the task's route, required tools, data
   boundaries, cost limits and qualification. Where discovery is unsupported, use explicitly confirmed bindings.
   Never infer access from a model's name.
2. **Forecast.** For each candidate in route order, take the smaller of the configured window and the runner's
   effective capacity. Recount the handoff, tools and response for that candidate, check the planned response
   against its output limit, and apply its own percentage. Real limits override the offline file.
3. **Dispatch.** Reserve a slot atomically across all runners. Respect per-model `maxParallel` and shared provider
   request and token limits. Split independent modules into parallel jobs; serialise edits to shared artefacts.
   Expire abandoned leases and release the slot on every exit.
4. **Recover.** On throttling, saturation or an unavailable model, try the next qualified candidate and recompute
   its budget. Keep the task id and inspect prior writes before retrying, so a retry never writes twice. Queue with
   bounded backoff for temporary shortages. Narrow or split a job that fits no candidate. Surface unmet
   authorisation or capability needs. Never relax verification, and never send private context to an unapproved
   provider.
5. **Evaluate.** Record the routing decision, model revision, queue delay, token usage, accepted outcomes, defects
   and cost per accepted change.

`factory route <task> --dry-run` explains the chosen model, the forecast, the concurrency cap and every skipped
candidate, without sending the task or taking a slot. `factory models list` shows approved models with observed
limits and availability, unknowns included, and never prints credentials.

A weekly model check verifies that every configured id still exists and its window matches the file, and opens an
issue when a model is announced for retirement.

Replay tests: a saturated primary yields to an approved fallback. A 70,000-token handoff fits a 1M window at 42%
and exceeds a 128k one. A pinned task waits when its only model is busy. Unknown runtime limits stay unverified.
Concurrent reservations respect the shared cap. A retry produces no duplicate write.
