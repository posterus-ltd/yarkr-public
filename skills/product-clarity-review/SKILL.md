---
name: product-clarity-review
description: Review or shape a product screen, flow, feature or PRD so a first-time, non-technical user gets it without training - a cold read of what the screen alone says, an editor-in-chief pass that removes, refines and re-reviews, clarity over bare minimalism, staged empty states, smart defaults, onboarding by doing instead of tooltip tours, physical-feeling feedback and undo, and a small surface area. Based on Jason Fried's (37signals) product principles. Use when someone asks whether a UI is clear, simple or obvious enough, says a product feels cluttered, complicated or "enterprise", wants a pre-launch design or product review, is designing a first-run experience, blank slate or settings page, is deciding whether to add a feature or option because a competitor has it, or wants to simplify a product that has grown layers over the years.
---

# Product clarity review

The bar is "toy simple": put the product in front of a normal person and they see what it is and how to use it,
the way a child understands a well-made toy. Business software should not feel like a flight control system that
needs training. The goal is **obvious**, which is not the same as **minimal**.

The principles come from Jason Fried's talks and writing on building products people love. The reasoning behind
each one, with the questions to ask, is in [references/principles.md](references/principles.md). Read it when a
finding needs justifying or when the user pushes back on a cut.

## What this review does and does not judge

- It judges whether a stranger understands the screen, and whether each element earns its place.
- It does not judge visual polish, brand, accessibility compliance or conversion. Say so if the user expects those.
- "Normal person" means the least technical real user of this product, not an engineer or an industry insider.
  Ask who that is if it is not stated. Do not assume.

## Workflow

### 1. Fix the scope and the person

Get three things before looking at anything:

- The one screen, flow or feature under review. Review one flow at a time; a whole-app review produces mush.
- The least experienced real user, in one sentence ("an office manager who uses email and spreadsheets").
- The job they came to do on this screen, in their words, not the product's feature name.

### 2. Cold read

You have already read the code, the PRD or the conversation, so you are not a beginner. Recover a beginner's
view on purpose:

1. Look at the rendered screen only: a screenshot, the running app or the prototype. If only code exists, list
   the visible text and controls in order and work from that list. Do not use variable names, comments or docs.
2. Write down, from the screen alone: what is this, what can I do here, what should I do first, what happens if
   I press the main button.
3. Mark every place you had to use outside knowledge to answer. Each mark is a finding.
4. List every word a normal person would not use: internal names, abbreviations, feature brand names, jargon.

If the four answers are not available within about five seconds of looking, the screen fails the cold read,
whatever else is good about it.

### 3. Editor-in-chief pass

Go through every element on the screen (section, control, label, option, setting, message) and give each one
verdict:

| Verdict | When | Action |
| --- | --- | --- |
| **Keep** | Serves the job from step 1 and is understood on the cold read | Leave it |
| **Clarify** | Serves the job but was misread or needed outside knowledge | Rename, reword, regroup or show an example |
| **Demote** | Serves a rare job | Move behind one clear step, off the main path |
| **Default** | Is a choice most people answer the same way | Pick it for them; drop or hide the control |
| **Cut** | Serves no job anyone can name, or exists "because we always had it" | Remove |

Then compare with the original idea: describe in two sentences what the first sketch of this feature was for.
Anything on the screen that the two sentences do not explain is a layer added later. Each layer needs its own
reason to stay.

Repeat the cold read on the edited version. Editing is a loop: remove, refine, review.

### 4. Check that clarity did not become austerity

After cutting, look for over-correction:

- Icon-only controls, unlabelled buttons, grey-on-grey text, hidden gestures: minimal, and not obvious. Add the
  label back.
- A screen with no personality, warmth or point of view. Clear products can have colour, illustration and a
  voice. Keep what helps someone feel oriented and welcome.
- Rule: when "cleaner" and "more obvious" disagree, choose more obvious.

### 5. Stage the empty room

A new account is an empty house: people cannot picture the furniture. For every screen that starts empty:

- Show what will live here: a rough sketch, sample rows or a dimmed example of the populated state, clearly
  marked as an example.
- Say in one line what this place is for, and give one primary action that creates the first real item.
- Never ship a blank table with column headers and "No items".

### 6. First run: defaults and doing

- **Works out of the box.** List every setting and required choice before first value. For each, pick the
  default most people want and move the choice after the first success. Count the steps to the first useful
  result and remove any that are not the task itself.
- **One action per step.** Each screen in a first-run flow asks for one thing.
- **Teach by doing.** Replace pop-up arrows, coach marks and feature tours with the real task done once, on
  real or sample data. If explanation is needed, prefer a short walkthrough by a real person doing an actual
  task over overlays that point at buttons.
- If a screen needs a tooltip tour to be understood, treat that as a step 2 failure and fix the screen.

### 7. Feel

Look outside software for the standard: a drawer that closes softly, a handle that fits the hand. Check:

- Every action gives immediate, visible feedback where the person is looking.
- Destructive or large actions can be undone. Prefer undo over "Are you sure?" dialogs.
- Motion explains where something went. Remove motion that only decorates or delays.
- Palette and structure have a source beyond "what other apps in the category look like". Nature, architecture
  and furniture are better references than competitor screenshots.

### 8. Surface area

For any proposed addition (feature, option, setting, integration, page):

- Name the job and the person. "A competitor has it" and "someone might want it" are not jobs.
- Ask what the product would lose if this were never built. If the answer is "nothing a customer would notice",
  do not build it.
- Count what it adds permanently: screens, settings, states, docs, support questions, code paths. Small surface
  means fewer dark corners nobody looks after.
- Prefer improving a basic thing people use daily over adding a new thing few will use.
- Test with: would we be proud to show this, and would we build it if we had nothing to lose? Fear of losing
  existing customers is a common source of clutter.

## Rules for the recommendations

- Every finding cites the element and the evidence from the cold read. No "consider simplifying the UI".
- Give the replacement, not the complaint: the new label, the default value, the example content, the cut.
- Rank by how badly the finding blocks the first-time user, not by how easy the fix is.
- Cap the report at the changes that matter. Ten sharp findings beat forty.
- If the screen is already clear, say so and stop. Do not invent findings.
- Do not recommend a pattern because it is popular in the category. Recommend it only if it passed the checks.

## Output shape

1. **Who and what**: the user, the job, the screen reviewed (one line each).
2. **Cold read**: the four answers as a stranger would give them, and where they break.
3. **Edit table**: element · verdict (keep, clarify, demote, default, cut) · the specific change.
4. **Empty state and first run**: what to show, defaults to set, steps removed.
5. **Top three changes**, in order, each in one sentence.
6. **What to leave alone**: the parts that already work, so they survive the edit.

For a go or no-go on a new feature, return instead: the job and person · what it adds to the surface · what is
lost by not building it · recommendation.

## Boundaries

- The cold read is one reviewer's simulation of a beginner. It finds problems; it does not prove their absence.
  Recommend watching two or three real first-time users when the stakes are high, and say the review is not a
  substitute.
- Do not cut something that exists for legal, safety, accessibility or data-loss reasons on clarity grounds.
  Clarify or demote it, and flag it.
- Ignoring competitors is a rule about what to build, not about facts. Still check claims about pricing, law or
  interoperability that the product depends on.
- Example content in empty states must be visibly an example and must never be saved as the user's data.
