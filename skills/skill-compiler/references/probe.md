# Probing what the model already knows

The probe is the test that turns "probably known" into K or Δ. Run it with the model that will execute the skill
(or the weakest model it might run on); knowledge varies by model and size.

## Setup

- Fresh subagent, no tools, no access to the source, the IR or the skill draft.
- Batches of 10–20 pointers; unrelated batches in parallel.
- Ask for prescriptions, not definitions: what to *do*, with numbers where the concept has numbers.

```text
You are checking your own knowledge. For each numbered term, give at most 3 bullets on what it
prescribes in practice, with concrete values where they exist. If you are not confident, write
"unsure" for that term. Do not look anything up.

1. RFC 9457 problem details
2. Nygard ADR
3. OWASP ASVS 4.0.3 V2.1 password length
...
```

## Scoring

Compare each answer with the source unit it stands for.

| Result | Action |
| --- | --- |
| Matches every point the skill relies on | K: emit the pointer |
| Right concept, a point missing or different | K pointer + Δ patch for that point |
| Wrong concept (abbreviation resolved to another sense) | expand to the name, or add domain words; probe again |
| Vague, generic or "unsure" | more precise pointer (author, edition, version, section); probe again; still failing → Δ |
| Confidently wrong numbers | Δ with the correct value; add to pitfalls if the error is likely to recur |

Probe only what the skill relies on. A pointer whose detailed recall is irrelevant to the task (just the gist matters)
passes on gist.

## Repeatability

Run each failing or borderline item twice. One pass in two is a fail. Record the probe result in the IR `evidence`
column so a later recompile on a new model knows what to re-probe.
