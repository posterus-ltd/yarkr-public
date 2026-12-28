---
name: dda-4-games
description: Design, build and audit dynamic difficulty adjustment (DDA) for games - telemetry, struggle and churn signals, a rules baseline, small on-device models (gradient-boosted trees exported to ONNX, Core ML, TFLite or generated code), bounded difficulty levers per genre, free rescue interventions, A/B tests with holdouts, and the separation rule that keeps difficulty independent of ads and purchases. Use when a game is too hard or too easy for part of its players, players quit after a fail streak, someone asks for adaptive difficulty, rubber-banding, a pity timer, churn prediction or "keep players from dropping off", or when reviewing a game for rigged losses, ad-timed deaths or pay-at-frustration offers.
---

# Dynamic difficulty adjustment

DDA keeps each player near the edge of their skill: hard enough to matter, never hopeless. It has two halves:
**detect** a player who is struggling, bored or about to quit, and **adapt** a bounded lever so the next few minutes
feel fair. Everything else here is about doing those two things measurably and honestly.

```
1 brief ─▶ 2 instrument ─▶ 3 rules baseline ─▶ 4 A/B ─▶ 5 model (only if rules plateau) ─▶ 6 A/B again ─▶ 7 audit
```

## The separation rule

**Difficulty may depend on how the player is playing. It must never depend on what the player is worth.**

Inputs a DDA decision may read: fail streak, near misses, time on level, input hesitation, session length, recent
quits, skill estimate, accessibility settings.

Inputs it must never read: ad readiness or eCPM, predicted LTV or ad value, spend history, IAP offer state, whether a
"continue" can be sold, device price tier as a proxy for wealth.

A widely shared teardown of casual block puzzle games describes the opposite: boost the player toward their high score,
then, when a high-value rewarded ad is loaded, deal unplaceable pieces and offer "watch an ad to continue". Its claims
are unverified, but the pattern is real enough to name. It is a rigged loss sold as a fair one: deceptive to players,
exposed under consumer-protection law, and against app-store rules on misleading behaviour. This skill never implements
it. See [references/anti-patterns.md](references/anti-patterns.md) for that pattern, its relatives and how to find them
in code.

## 1. Write the brief

Keep it in the project (for example `DDA_BRIEF.md`). Fill in what the code and conversation answer; ask only for the rest.

```text
Game and mode — [genre, single-player or PvP, session length, platform]
Target experience — [e.g. first-try win rate 40–60% on levels 1–30; no more than 3 fails in a row before help]
Struggle signals available — [events already logged, or "none yet"]
Levers — [what can change: spawn rates, piece weights, enemy accuracy, timers, hints, checkpoints]
Hard limits — [what DDA must never touch: ranked matches, leaderboards, paid item odds, story-critical fights]
Audience — [age rating, minors likely?, regions shipped]
Disclosure — [does the game say it adapts? where? is there an opt-out or fixed-difficulty mode?]
Success metric — [e.g. fail-to-quit rate on levels 10–20, D1/D7 retention, levels completed per session]
```

PvP and anything on a leaderboard get **no hidden DDA**. Use matchmaking and visible handicaps instead.

## 2. Instrument

Log events, not conclusions. The minimum per attempt: `attempt_start`, `attempt_end` (result, score, duration,
moves/inputs, how close to winning), `session_start`, `session_end` (and whether it ended right after a fail),
`assist_applied` (which lever, how much, why). Every event carries player id, level id, build, and the DDA arm.

Logging `assist_applied` is not optional: without it you cannot tell whether players improved or the game got easier,
and you cannot audit what the system did. Field list and churn labels are in
[references/signals-and-models.md](references/signals-and-models.md).

## 3. Rules baseline first

Most shipped DDA is a few rules. Start there; it is debuggable and often enough.

- **Fail-streak assist:** after N consecutive fails on the same level, raise one lever one step. Reset on win.
- **Near-miss credit:** a fail that was within X% of winning counts double toward the streak.
- **Boredom brake:** M fast wins in a row lowers assist one step (never below the authored baseline).
- **Cool-down:** at most one step change per attempt; decay assist back toward baseline over the next wins.

Keep every lever inside an authored band (`min ≤ value ≤ max`). DDA nudges inside the design; it does not replace it.
Per-genre levers and bands are in [references/levers.md](references/levers.md).

## 4. Measure it

Ship behind a flag with a randomized **holdout** (5–10% of new players get the authored baseline, no DDA).

| Primary | Guardrail (must not get worse) |
| --- | --- |
| Fail-to-quit rate on the hard levels | Win rate on levels nobody struggled on (DDA should not trivialize them) |
| D1 / D7 retention | Session length outliers (marathon sessions in minors) |
| Levels completed per active day | Store reviews and support tickets mentioning "rigged", "unfair", "cheating" |

Revenue is not a success metric for DDA. If you report it, report it as a guardrail. A DDA arm that "wins" on revenue
but not on fail-to-quit is a sign the separation rule is broken somewhere.

## 5. Add a model only when rules plateau

A model earns its place when the rules can't tell apart players who will push through from players who will quit.

- **Model type:** a gradient-boosted tree (XGBoost, LightGBM) or logistic regression on tabular features. You do not
  need a language model, and "on-device SLM" is the wrong tool: the inputs are numbers, not text.
- **Label:** "quits within the session after this attempt" for in-session rescue; "no session in the next 72 h" for
  churn. Pick one per model.
- **Train server-side, infer on device.** Small trees (≤ 100 trees, depth ≤ 4) cost microseconds. Export to ONNX,
  Core ML or TFLite, or generate plain code (m2cgen, treelite). Ship the model as a versioned, remotely updatable asset.
- **Calibrate** the probability and pick the threshold on held-out data. Log the score with every `assist_applied`.

The model decides *whether* to help. The lever bands from step 3 still decide *how much*. A correct tree evaluator and
the export options are in [references/signals-and-models.md](references/signals-and-models.md).

## 6. Rescue interventions

When the detector fires, help the player with something free and in the game:

- A softer next attempt (one step on a lever), a hint, a checkpoint, an extra move, a better piece in the tray.
- A short tip about the mechanic they keep failing on.
- A visible "Need a hand?" choice with an assist mode, which is the most honest option of all.

Never: a paid continue, a time-limited discount or an ad prompt triggered by the struggle signal. A player-initiated
"watch an ad for an extra life" button that is always present and not tied to a rigged state is a monetization design
question, not DDA; keep it out of this system's code path.

## 7. Audit before shipping

- [ ] No DDA code path reads ad, IAP, spend, LTV or eCPM state (grep for it, see the anti-patterns reference)
- [ ] Every lever is clamped to an authored band; the band never allows an impossible state
- [ ] Assist only ever makes the next attempt *easier or equal*, except for the gradual decay back to baseline
- [ ] PvP, ranked modes, leaderboards and paid randomized items are excluded
- [ ] `assist_applied` events are logged and the holdout arm is running
- [ ] Adaptive difficulty is disclosed (settings, help or store description), with a fixed-difficulty option where feasible
- [ ] For games likely played by minors, no engagement-maximizing levers beyond fairness; legal has reviewed regions shipped
- [ ] What was not measured is written down as untested

Report changed files, which levers and thresholds were set, the experiment design, and **what remains untested**.
Feel still needs a person playing: name the levels and moments the user should try with DDA on and off.
