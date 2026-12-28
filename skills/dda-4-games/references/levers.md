# Difficulty levers by genre

Each lever has an authored band. DDA moves inside it, one step per attempt, and decays back toward the authored value
on wins. "Never" is the line that turns help into rigging.

| Genre | Lever | Assist direction | Never |
| --- | --- | --- | --- |
| Block puzzle (tray of pieces) | Piece weights by placeability on the current board | Raise the chance that at least one tray piece fits; favour pieces that clear a line | Deal a tray where no piece fits on purpose, or bias against fits near the player's high score |
| Match-3 | Refill colour bias, move count, spawn of specials | Bias refills toward available matches; +1–3 moves after repeated near misses | Reduce matches after a near miss to sell boosters |
| Platformer | Checkpoint density, coyote time, hazard timing | Add a checkpoint before the failing section; widen coyote time a few frames | Move hazards in ways the player can see and learn as "the level" |
| Shooter (PvE) | Enemy accuracy, reaction delay, aggression, ammo/health drops | Lower accuracy, add drops after deaths | Touch anything in PvP or ranked |
| Racing | AI pace (rubber-banding), traction assist | Slow leading AI slightly when the player trails | Hidden rubber-banding in online races |
| Roguelike | Shop rolls, early-floor enemy mix, healing drops | Slightly more healing after early deaths | Change odds of paid or purchasable items |
| Card / deckbuilder | Opening-hand quality (mulligan smoothing), AI opponent skill | Smooth draws against brutal openings vs. AI | Shuffle manipulation in PvP |
| Puzzle / logic | Hint timing, hint depth | Offer a hint after N minutes stuck; reveal one step, not the answer | Lock hints behind ads when the player is stuck |

## Example: placeability-weighted tray (block puzzle)

```ts
// assist in [0, 1]; 0 = authored random distribution.
function drawTray(board: Board, pool: Piece[], assist: number, rng: () => number): Piece[] {
  const weights = pool.map(p => {
    const base = p.authoredWeight;
    const fits = countPlacements(board, p) > 0 ? 1 : 0;
    return base * (1 + assist * fits);        // only ever boosts pieces that fit
  });
  const tray = [0, 1, 2].map(() => weightedPick(pool, weights, rng));
  return tray;
}
```

At `assist = 0` this is the authored generator. Assist only increases the weight of placeable pieces; it never lowers
it. Whatever the board looks like, the generator is the same function of board and assist, with no input about ads or
scores to beat.

## Bands and steps

- Start with 3–5 steps per lever. More steps make the changes invisible but harder to test.
- Change one lever at a time per attempt. Two levers moving at once can't be attributed in analysis.
- Decay: after each win, move one step back toward the authored value.
- Write the bands into the level data so designers own them, not the model.
