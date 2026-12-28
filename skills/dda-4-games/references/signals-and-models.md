# Signals, labels and on-device models

## Event schema

Every event: `player_id` (pseudonymous), `ts`, `build`, `level_id`, `dda_arm` (`holdout` | `rules` | `model:<version>`).

| Event | Fields |
| --- | --- |
| `attempt_start` | `attempt_index_on_level`, `assist_level` |
| `attempt_end` | `result` (`win` / `fail` / `abandon`), `score`, `target_score`, `duration_ms`, `inputs`, `progress_ratio` (0–1, how close to winning) |
| `session_start` | `days_since_install`, `days_since_last_session` |
| `session_end` | `duration_ms`, `ended_after` (`win` / `fail` / `menu` / `background`) |
| `assist_applied` | `lever`, `from`, `to`, `reason` (`fail_streak` / `near_miss` / `model`), `model_score`, `threshold` |

Do not log device price tier, ad state or purchase state into the DDA stream. Keeping them out of the data keeps them out
of the model.

## Features (computed on device, from the last few minutes)

- `fails_in_a_row_this_level`, `attempts_this_level`, `wins_last_10`
- `mean_progress_ratio_last_3` (near misses push this up)
- `seconds_since_last_win`, `session_minutes`
- `input_hesitation` (median gap between inputs vs. the player's own median)
- `quit_after_fail_rate` (player's historic share of sessions ending right after a fail)
- `level_difficulty_prior` (global first-try win rate of this level)

## Labels

| Use | Label | Window |
| --- | --- | --- |
| In-session rescue | session ends within 60 s after this `attempt_end` with `result = fail` | per attempt |
| Churn | no `session_start` within 72 h | per session |

Train one model per label. Split by player and by time (train on older weeks, test on the newest), never randomly
by row: random splits leak the same player into both sets and overstate accuracy.

## Rules baseline (TypeScript)

```ts
type Band = { min: number; max: number; step: number };

export function nextAssist(
  current: number,
  band: Band,
  s: { failsInARow: number; lastProgress: number; winsInARow: number },
): { value: number; reason?: string } {
  const effectiveFails = s.failsInARow + (s.lastProgress >= 0.9 ? 1 : 0); // near miss counts double
  let value = current;
  let reason: string | undefined;
  if (effectiveFails >= 3) { value = current + band.step; reason = "fail_streak"; }
  else if (s.winsInARow >= 3) { value = current - band.step; reason = "boredom_brake"; }
  return { value: Math.min(band.max, Math.max(band.min, value)), reason };
}
```

`band.min` is the authored difficulty, not something easier than design intended to be "harder". The function only
reads play signals.

## Evaluating a tree ensemble correctly (Kotlin)

Summing all leaf weights, as some write-ups show, is not a tree model. Each tree routes the features to one leaf; the
prediction is the base score plus one leaf per tree, then the link function.

```kotlin
// One node of a binary tree exported from XGBoost/LightGBM (feature index < 0 marks a leaf).
data class Node(val feature: Int, val threshold: Float, val left: Int, val right: Int, val missingLeft: Boolean, val leaf: Float)

class TreeEnsemble(private val trees: List<Array<Node>>, private val baseMargin: Float) {
    fun margin(x: FloatArray): Float {
        var sum = baseMargin
        for (tree in trees) {
            var i = 0
            while (tree[i].feature >= 0) {
                val n = tree[i]
                val v = x[n.feature]
                i = when {
                    v.isNaN() -> if (n.missingLeft) n.left else n.right
                    v < n.threshold -> n.left
                    else -> n.right
                }
            }
            sum += tree[i].leaf
        }
        return sum
    }

    /** Probability of the label (binary:logistic objective). */
    fun predict(x: FloatArray): Float = 1f / (1f + kotlin.math.exp(-margin(x)))
}
```

Check the exporter's conventions before trusting this: XGBoost's `base_score` is a probability for `binary:logistic`
and must be converted to a margin (`ln(p / (1 - p))`) in recent versions; LightGBM puts its init score into the first
tree. Validate by comparing on-device output with the Python model on 1,000 logged rows; they should match to ~1e-5.

## Export options

| Target | Route |
| --- | --- |
| Any engine, no runtime | Generate code: `m2cgen` (Python → C#, Java, Kotlin-compatible Java, C, JS), or dump JSON and use an evaluator like above |
| Android / iOS native | ONNX Runtime Mobile (`onnxmltools` / `hummingbird` to convert); Core ML via `coremltools` for iOS |
| Unity | ONNX through Unity Sentis, or generated C# |
| Godot / web | Generated code or JSON + evaluator |

Ship the model as a versioned asset with its feature list and threshold. Log the version in `dda_arm`. Keep a kill
switch that falls back to the rules baseline.

## Threshold choice

Pick the threshold from the cost of each mistake: a false positive gives an unneeded assist (the game gets a bit
easier), a false negative misses a player who quits. Plot fail-to-quit rate against assist rate on held-out data and
choose the point the designer accepts. Recalibrate after every content update that changes level difficulty.
