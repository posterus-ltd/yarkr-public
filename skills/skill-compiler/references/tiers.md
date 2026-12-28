# Tier rules and examples

## K: known → pointer

A pointer names a concept precisely enough that the model retrieves the right body of knowledge.

| Source says (verbose) | Compiled |
| --- | --- |
| Write a failing test first, make it pass with the simplest code, then clean up. | `TDD (red-green-refactor)` |
| Problem details JSON with type, title, status, detail, instance fields. | `RFC 9457 problem details` |
| Each module owns its model and talks to others through translated interfaces. | `DDD bounded contexts + ACL (anti-corruption layer)` |
| Record context, decision, consequences for each architecture choice. | `Nygard ADR` |
| Use exponential backoff with random jitter on retries. | `exponential backoff + full jitter` |
| Dates like 2026-12-28T08:00:00Z. | `ISO 8601 UTC` |
| Keep each function doing one thing; depend on abstractions. | drop: model default for any code task |

Forms, by when to use:
- **Abbreviation**: unambiguous inside the skill's domain (`TDD`, `RAG`, `CSP` in a web-security skill).
- **Name**: abbreviation collides or is uncommon (`content security policy` in a generic skill).
- **Name + canonical source**: several variants exist (`Fowler, Refactoring 2e: Extract Function`; `OWASP ASVS 4.0.3 V2.1`).
- **Label**: no canonical name; define once in the body, then reuse.

Pointer + patch, when the source deviates from the standard:
- `SemVer, except 0.x minors may break and are announced in CHANGELOG`
- `Keep a Changelog, without the Unreleased section`
- `Google Python style, line length 120`

## D: deterministic → tool or script

Deterministic means a program decides it with no judgement: given the same input, one right output.

| Unit | Emit |
| --- | --- |
| Formatting, import order, naming patterns | formatter / linter config (`prettier`, `ruff`, `eslint` rule) |
| Shape of a file or payload | JSON Schema + `ajv` / `check-jsonschema`; `tsc --noEmit` for types |
| Arithmetic, dates, units, money, tax, amortisation | script with tests; never ask the model to compute |
| Lookups (codes, mappings, price lists) | data file in `references/` + script or `jq` query |
| Scaffolding a module, file set or boilerplate | generator script / template |
| "X must never appear" | grep or lint rule in the pipeline |
| Ordering of checklist steps that gate each other | script that runs them and stops on first failure |

The body then says: when to run it, its arguments, and what each exit code or output means for the next action.
Judgement around the result (which finding to fix first, how to explain it) stays Δ.

## Δ: delta → prose

Write as imperative, one rule per line, with a clause of reason only where the model would otherwise revert.

Always Δ:
- Local facts: names, paths, endpoints, team owners, IDs, environment quirks.
- Decisions and thresholds: "ship at 95% pass rate", "never more than 3 retries", "Postgres, not Mongo".
- Ordering that is not obvious from the domain.
- Facts newer than the model's training cutoff, and version-specific APIs. Pin the version.
- Counter-defaults: where the model's usual output is wrong here. State the default, the replacement and why.
  `Do not add try/except around handlers — errors must reach the middleware that maps them to RFC 9457.`
- Observed failure modes from real runs (pitfalls).

Never Δ:
- Definitions of K concepts.
- Motivation for well-known practices.
- Anything a D tool enforces.
