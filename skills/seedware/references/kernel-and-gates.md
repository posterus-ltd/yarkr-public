# Kernel, generators and gates

## The kernel

The kernel is a small meta-framework. Its job is to make good outcomes the path of least effort and bad ones
impossible to express. Design it so that types reject mistakes before lint has to.

```ts
export const ordering = defineModule({
  name: 'ordering',
  context: 'sales',
  contract: {
    commands: { placeOrder },
    queries: { orderById },
    events: { orderPlaced },
  },
  needs: { clock: clockPort, orders: orderRepositoryPort },
});
```

Rules for the kernel API:

- A command cannot be defined without an input schema, a declared list of events it may emit and a `Result` return
  type. Throwing for business outcomes then has nowhere to go.
- A module receives its dependencies only through `needs`, and `needs` accepts only port types. Importing an adapter
  into a use case does not type-check.
- The composition root in `apps/` is the one place where adapters meet ports.
- Every kernel function returns plain data the factory can read. Generated docs, the structure check and the
  spec-coverage check read module declarations and never parse source text.
- The kernel instruments every command, query and event itself: one structured record with module, operation,
  outcome and a trace id, plus a generated health endpoint per app. Hand-written logging is then unnecessary and
  lint forbids it, so a production error always names the module and operation it came from.
- Contract schemas mark sensitive fields and the kernel redacts them from telemetry.
- Keep the kernel small. Each addition must remove a class of mistake or a repeated chunk of code, and gets an ADR.

Derive, do not repeat. Use TypeScript's type machinery to get request types, validators, clients and registration
from the public schemas. Business decisions stay handwritten and visible; only plumbing is derived.

## Generators

`factory new module|use-case|event|screen` reads `domain/storm` and writes files that pass every gate untouched.

- It derives the full path of every file from the storm entry and `factory/paths.ts`. No agent picks a file name
  or a location by hand.
- If generated output needs hand edits to pass, the generator is broken: fix the generator.
- A generator writes only files it owns and fails on an unexpected conflict. It never overwrites hand-written code.
- It rejects a module that depends on something its storm entry does not declare.
- `factory generate --check` regenerates in isolation and fails on a missing, changed or unexpected generated file.
- Generated files are excluded from gates by path, never by a header comment.

### The role vocabulary

Generators and the Structure gate read one list. A role exists once a kernel concept or a generator produces it.

```ts
export const paths = definePaths({
  roles: {
    aggregate: 'domain',
    value: 'domain',
    policy: 'domain',
    event: 'domain',
    'use-case': 'application',
    query: 'application',
    process: 'application',
    'read-model': 'application',
    port: 'application',
    adapter: 'adapters',
    screen: 'ui',
    component: 'ui',
    steps: 'features',
  },
  adapterQualifiers: ['in-memory', 'postgres', 'http'],
  banned: ['utils', 'helpers', 'common', 'shared', 'misc', 'lib'],
});
```

An adapter is named after its port, prefixed by one qualifier: `postgres-orders.adapter.ts`. A test sits beside its
subject as `<intent>.<role>.test.ts`. A feature file is `<intent>.feature`.

## The gates

One command, `factory check`, runs every gate locally and in CI. Agents and the pipeline must agree on what green
means, so there is never a CI-only check. `factory check --affected` resolves the change plus its transitive
consumers; a change to shared config, a generator, a workflow or the lockfile, or any uncertainty about impact,
runs everything.

| Gate | Fails when |
| --- | --- |
| Types | `tsc` strict reports anything; `any`, a non-null assertion or a cast outside a schema parse appears |
| Comments | Any comment exists in hand-written source |
| Suppressions | Any inline lint or type opt-out, skipped or pending test, ignored advisory or automatic test rerun exists |
| Readability | A function is too long, too nested, too complex or takes too many parameters; a name breaks the naming scheme |
| Boundaries | Domain imports outward, anything imports past a `contract.ts`, a cycle exists, an app reaches into a module |
| Structure | A module misses `module.ts`, `contract.ts` or a feature file; a file sits outside the layout; a file name is not `<intent>.<role>`; the role is not in `factory/paths.ts` or belongs to another layer; the intent uses a term `glossary.ts` lacks or differs from the command, query or event the file defines; a catch-all name appears (`utils`, `helpers`, `common`, `shared`, `misc`, `lib`) |
| Spec coverage | A command or query has no `Example`; a step has no binding |
| Gherkin | A feature file breaks the conventions in [specs.md](specs.md) |
| Glossary | A contract name or feature file uses a domain term `glossary.ts` does not hold |
| Tests | A unit, contract or acceptance test fails |
| Contracts | An adapter fails the contract tests its port defines; in-memory and persistent adapters run the same suite |
| Fix scope | A repair pull request edits feature files, existing tests, rules, budgets or workflows |
| Dependencies | A dependency is outside the allowlist, or a change adds one with a known advisory |
| Docs | A change to a contract, a rule or the kernel has no ADR; generated arc42 sections are out of date |
| Generation | `factory generate --check` reports a difference |
| Hygiene | Unused files, exports or dependencies exist; duplication passes its budget |
| Context fit | A module's context pack exceeds half the context budget, or a hand-written file passes its size budget |

Every rule message has three parts, because its reader is usually an agent that will act on it: **what is wrong,
why the factory forbids it, and the exact fix**, preferably a generator command. Diagnostics are structured: rule,
path, reason, fix.

`factory check` is quiet. It prints failures only, at most twenty, each on a few lines. Passing checks print one
summary line. Full logs go to files an agent opens only on purpose.

### Proving enforcement

A gate nobody has seen fail is a hope. For every gate, keep a tiny fixture under `factory/fixtures` that breaks
exactly that rule, and assert the expected diagnostic. Minimum set: a private import, a domain file importing
React, a comment, stale generated code, an example with no binding, a skipped test, and one per path rule: a name
with no role, an unknown role, a role in the wrong layer, an intent outside the glossary, a `utils.ts`. The
fixtures run in the full suite; a fixture that stops failing is itself a failure.

### The comment rule

Core ESLint rules only cover special cases, so the factory owns the rule. It uses the parser's comment list, so a
`//` inside a URL string is never a false positive.

```ts
export const noComments = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      found: 'Comments are forbidden. Rename, extract a function, or record the reason in docs/adr.',
    },
  },
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        if (comment.type === 'Shebang') continue;
        context.report({ loc: comment.loc, messageId: 'found' });
      }
    },
  }),
};
```

Pair it with `linterOptions.noInlineConfig` so suppressions cannot be written at all. A licence belongs in a
LICENSE file. Apply the same ban to `#` lines in feature files and workflow YAML.

Removing comments without the readability gate produces code that is merely silent. The two gates ship together
or not at all. Readability has a second, softer measure that never blocks a merge: a station asked to locate and
explain a rule from the source alone. When it cannot, the names are wrong, and that goes to `evolve`.

Paths have the same soft measure, run by `factory doctor` and `audit` only: the path-only test. A station sees one
path and says what the file holds. A wrong guess means rename or move. It is a judgement, so it never gates.
