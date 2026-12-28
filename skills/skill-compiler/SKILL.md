---
name: skill-compiler
description: Compile any knowledge source (docs, runbooks, an existing skill, transcripts, code, a brain dump) into the smallest skill that makes a model act as if it knew all of it. Known concepts become pointers (name, abbreviation or label) that activate what the model already knows, anything a program can do becomes a script or tool call, and only the remaining delta is written as prose. Probes a fresh model to prove which knowledge is already present. Use when writing or shrinking a SKILL.md, agent prompt, CLAUDE.md or system prompt, when a skill is long, generic or restates textbook material, when distilling a document or expert into a skill, or when asked to compress, optimise or "compile" a prompt or skill.
---

# Skill compiler

Source knowledge → minimal skill. Target machine: a frontier LLM that already holds most of humanity's written
knowledge. A skill is a **primer** (pointers that activate that knowledge) plus **programs** (what must be exact)
plus the **delta** (what the model lacks or gets wrong). Nothing else ships.

```
source ─▶ 1 parse ─▶ 2 classify K/D/Δ ─▶ 3 probe K ─▶ 4 optimise ─▶ 5 emit ─▶ 6 verify (lint + A/B)
```

## Tiers

Every knowledge unit gets exactly one tier. Rules and examples: [references/tiers.md](references/tiers.md).

| Tier | Is | Emit as |
| --- | --- | --- |
| **K** known | the model recovers it from a pointer alone (step 3 proves it) | pointer: `TDD`, `Evans DDD`, `RFC 9457`, `OWASP ASVS L2 V3` |
| **D** deterministic | a program decides it exactly: format, validate, compute, look up, scaffold, diff | existing tool (`ruff`, `jq`, `ajv`, `tsc`) > script in `scripts/` > table in `references/` |
| **Δ** delta | absent or wrong in the model: local facts, post-cutoff facts, decisions, thresholds, order, counter-defaults | terse imperative prose in the body |

Invariants:
- **Pointer + patch.** A concept the model knows but the source modifies is `pointer, except <diff>` — never a re-explanation. `Conventional Commits, except scope is required and is the package name.`
- **Probe beats intuition.** A unit is K only if a fresh model, given just the pointer, recovers it. Unrecovered → Δ.
- **If a program can fail it, a program checks it.** Prose never carries a rule a script could enforce; the body says when to run the script and how to read its result.
- **Counter-defaults are the most valuable Δ.** Where the model's default behaviour is wrong for this context, say so explicitly and first.
- Default behaviour is dead code: delete anything the model already does unprompted.

## 1. Parse

Split the source into atomic units: one claim, rule, step, fact or decision each. Write the intermediate representation (IR) as a table in the
scratchpad (not shipped):

```text
id | unit (one line) | tier | pointer / tool / Δ text | evidence
```

Ask the user only for what the source cannot answer: the skill's trigger situations, its audience model, and which
local facts are authoritative.

## 2. Classify

Walk units in order, first match wins:
1. Model already does it by default with no prompt → **drop**.
2. A program can decide it exactly → **D**. Prefer a well-known tool (a tool name is a pointer too); write a script only when none fits. Pin versions.
3. It is a well-known concept, method, standard, algorithm, law or work → **K candidate**.
4. Everything else → **Δ**: names, paths, IDs, numbers, org conventions, preferences, trade-off decisions, ordering, facts after the model's cutoff, and anything where common practice differs from this context.

## 3. Probe K candidates

Run a fresh subagent with no access to the source or skill, one batch of pointers per call:

```text
For each term, state in ≤3 bullets what it prescribes, as precisely as you can. Say "unsure" rather than guess.
1. <pointer>  2. <pointer> ...
```

Compare each answer against the source unit. Exact match → K. Partial → K pointer + Δ patch for the missing part.
Wrong or "unsure" → Δ, or a more precise pointer (author, edition, version, section) and probe again. Details:
[references/probe.md](references/probe.md).

## 4. Optimise

Passes, in order:
- **Dead-code elimination**: drop defaults, motivation the model does not need to act, hedges, restated headings.
- **Pointer substitution**: replace each K explanation with its pointer. Pointer precision, weakest to strongest: label < name < abbreviation in domain < name + canonical source (`Nygard ADR`, `ISO 8601`, `RFC 9110 §15.5`). Use the shortest form that probes clean.
- **Disambiguation**: an abbreviation with another common sense (`ADR`, `DPO`, `CV`, `PR`, `LTV`) is expanded once on first use or replaced by the name. `scripts/skc.mjs` flags them from [references/collisions.json](references/collisions.json).
- **Labels**: a local concept used 3+ times gets a short label defined once (`**the separation rule**: …`), then the label only.
- **Folding**: merge Δ units that share a subject into one rule; lists over paragraphs; tables for enumerations.
- **Lowering to D**: any remaining Δ rule that is mechanically checkable becomes a script or a check in an existing tool.
- **Layout**: body = primer line, invariants, ordered steps, counter-defaults. Long tables, examples and rarely needed branches go to `references/` and load on demand.

## 5. Emit

Skill layout, matching the host's conventions (frontmatter `name`, `description`; `references/`, `scripts/`):

```markdown
---
name: <slug>
description: <what it does>. Use when <trigger situations, user phrasings, file types>.
---
# <Title>
<one-line purpose>. Builds on: <pointer> · <pointer> · <pointer>.

## Invariants        ← counter-defaults and hard rules (Δ)
## Steps             ← ordered Δ, each step naming its D (`run X; non-zero ⇒ …`)
## Pitfalls          ← observed failures (Δ)
```

`description` is the only part always in context: it carries the trigger situations, not the method.

## 6. Verify

1. `node scripts/skc.mjs <skill-dir> [--source <file>...]`. Fix every `error`; resolve or justify each `warn`. It reports
   token cost, compression ratio, dangling and orphaned files, unexpanded ambiguous abbreviations, filler phrases and
   frontmatter problems. Exit 0 clean, 1 usage, 2 errors.
2. A/B: run 3–5 representative tasks with the source as context and with the compiled skill, fresh subagents each.
   The compiled skill must match on every Δ unit and every D call. A miss means a unit was misclassified: move it up
   a tier (K → Δ, or pointer → more precise pointer) and recompile. Never pad to fix a miss.
3. Report: source tokens → skill tokens, units per tier, probe failures, A/B misses fixed.

## Pitfalls

- Treating "famous" as "known": niche standards, recent versions and vendor specifics often probe wrong. Probe them.
- Pointer to a family when one member is meant: `OAuth` vs `OAuth 2.1 auth code + PKCE`.
- Writing a script for what `jq`, a JSON Schema or a linter rule already does.
- Compressing Δ into abbreviations of your own: a private abbreviation is a label and needs a definition.
- Deleting the *why* of a counter-default: one clause of reason stops the model reverting to its default.
