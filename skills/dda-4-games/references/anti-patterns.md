# Anti-patterns and how to find them

Use this when reviewing a game, an SDK integration or a design doc. Each row is something to remove, not to build.

## The patterns

| Pattern | What it does | Why it is out |
| --- | --- | --- |
| Boost-then-kill / "death algorithm" | Helps the player toward a high score, then deals an unwinnable state when a high-value rewarded ad is loaded, and offers "watch an ad to continue" | A loss manufactured to sell an ad view, presented as a fair loss. Misleading to players; consumer-protection exposure (e.g. EU Unfair Commercial Practices Directive) and app-store rules on deceptive behaviour |
| Pay-at-frustration offers | A struggle or churn score triggers a paid continue, booster discount or IAP popup | Targets the player when they are least able to judge the purchase. Regulators have named exploiting frustration and pressure as aggressive design (FTC v. Epic, 2022; EU CPC network principles on in-game currencies, 2025) |
| Value-based difficulty | Difficulty or drop rates depend on predicted LTV, eCPM, spend or device price | Two players at the same skill get different games depending on how much money they're expected to make the game |
| Engagement-optimized matchmaking without disclosure | Pairs players to maximize retention or purchases, not fairness | Published (EOMM, 2017) and patented (Activision, 2017) ideas, but hidden in ranked play it corrupts the competition players think they are in |
| Rigged paid odds | DDA adjusts the odds of loot boxes or gacha items | Disclosed odds must be the real odds (Apple App Store guideline 3.1.1, Google Play policy) |
| Near-miss manufacturing | Shows a fake "so close!" outcome to encourage another paid try | A slot-machine technique; misleading about the result |
| Engagement levers on minors | Churn models drive streak pressure or rescue offers in kids' games | Children get the strictest treatment under most regimes (COPPA, UK Age Appropriate Design Code, EU DSA minors' protections) |

This is not legal advice. Have counsel review monetization for each region shipped.

## Finding it in code

Search the DDA, level generation and spawn code for reads of monetization state:

```bash
rg -n -i 'ecpm|ltv|ad(_|)value|isready|isloaded|rewarded|interstitial|revenue|purchase|iap|spend|whale|payer' \
   src/ --glob '!**/ads/**' --glob '!**/store/**'
```

Then check each hit:

- Does any difficulty, spawn, piece, odds or AI function take an ad, IAP or value object as a parameter, or read it
  from a global or remote config key?
- Does a remote-config flag change generation when combined with a monetization segment?
- Is the "continue" offer shown more often after losses that the generator made more likely?
- Do two test accounts at identical skill, one flagged as a payer or high-eCPM, see different piece distributions?
  Run the same seed through both and diff the output.

Also read third-party SDK configs: some mediation and "smart difficulty" SDKs expose a segment or value signal to the
game. It is the game's code that decides whether difficulty reads it.

## The safe shape

```
play signals ──▶ DDA (rules / model) ──▶ lever inside authored band ──▶ next attempt
                                       ╳ no edge from ads, IAP, LTV, eCPM
ads / IAP ──▶ only ever player-initiated buttons that exist regardless of DDA state
```

If a stakeholder asks for one of the patterns above, say what it is, offer the closest legitimate version (free rescue,
visible assist mode, always-available rewarded-ad button), and don't implement the original.
