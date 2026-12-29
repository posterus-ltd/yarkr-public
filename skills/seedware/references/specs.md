# Specs: event storm, feature files, arc42 and ADRs

## Event storming

Run it with the user before any module exists. Module boundaries drawn from guesses are expensive to move. Ask
for, in this order:

1. Domain events, in past tense.
2. Their order in time.
3. The command and the actor behind each.
4. The aggregate that decides, and the rules that must hold together.
5. Policies of the form *whenever X then Y*.
6. External systems.
7. Open questions.

Draw a context boundary where the same word starts to mean something different. Rules that must hold together
live in one module.

Save the result as data so generators and checks can read it:

```ts
export const sales = defineContext({
  name: 'sales',
  events: ['OrderPlaced', 'OrderCancelled'],
  commands: {
    PlaceOrder: { actor: 'Customer', aggregate: 'Order', emits: ['OrderPlaced'] },
  },
  policies: [{ when: 'OrderPlaced', then: 'ReserveStock' }],
  hotspots: [],
});
```

A non-empty `hotspots` list blocks generation for the commands it touches. An unanswered business question is the
one thing an agent must not resolve by guessing.

### A pilot worth starting with

A good first capability has a real invariant, a retry and a second module that reacts. For example:

| Decision | Pilot |
| --- | --- |
| Actor and command | A visitor sends `SubmitForm` with a stable submission id |
| Owner and event | Forms owns the lead and the receipt. The first accepted submission emits `LeadCaptured` |
| Invariant | A retry with the same form, id and payload returns the original receipt. A changed payload under that id is rejected |
| Second module | Notifications consumes `LeadCaptured` through the public contract and deduplicates deliveries by event id |

## Feature files

Use the modern Gherkin shape: one `Feature` per file, business rules as `Rule`, concrete cases as `Example`.

```gherkin
Feature: Form submission

  Rule: Retries must preserve the original receipt

    Example: A visitor retries after a timeout
      Given the form accepted submission "A"
      When the visitor resends the same submission "A"
      Then the visitor gets the original receipt
      And the team sees one lead
```

Conventions the Gherkin gate enforces:

- Every `Example` sits under a `Rule`. Use `Example`, not its synonym, so files read alike.
- Three to five steps, exactly one `When`.
- Declarative language from the glossary. No clicks, buttons, selectors, URLs or table names: those belong in step
  bindings.
- Steps bind to the module contract by default. Only examples tagged `@ui` drive a browser.
- `Scenario Outline` only when the rows are a real decision table for one rule.

Write the example before the rule exists and check that it fails **because the behaviour is missing**. An undefined
step, a syntax error or a broken fixture proves nothing. Then cover the unhappy paths with the same care: for the
pilot, concurrent retries, a changed payload under the same id, and a distinct id.

## The source is the specification

The complete rule lives in named domain functions and types. Feature files are executable examples of it. Never
restate business logic in prose: a document that repeats the code will disagree with it within a month.

## arc42 and ADRs

Keep the twelve arc42 sections under `docs/arc42`. Generate what the code already knows and write by hand only
what it cannot know:

- Section 5, building blocks: generated from module declarations.
- Section 6, runtime: generated from the storm's command, event and policy chains, linking to feature files.
- Section 9, decisions: an index of `docs/adr`.
- Section 12, glossary: generated from `glossary.ts`.
- Sections 1 to 4, 7, 8, 10 and 11: written by hand, short, changed only through a pull request with an ADR.

An ADR records context, decision and consequences in under a page. It is the only place where a reason may be
written down, which is what makes the comment ban workable. Typical first ADRs: the factory's invariants, and the
pilot's consequential trade-off (for the form pilot, atomic uniqueness in storage for concurrent submissions).
