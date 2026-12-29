---
name: high-risk-high-return-investing
description: Structure speculative, high-risk high-return investing with established risk frameworks, including core-satellite and barbell allocation, a fixed loss budget, position sizing by maximum loss and fractional Kelly, and written entry and exit rules. Covers concentrated stocks, small caps, emerging markets, leveraged products, options, crypto and early-stage company stakes. Use when someone wants aggressive growth, asks how much to put into a risky bet, or wants a speculative idea stress-tested. General information only, not financial advice.
---

# High-risk, high-return investing

High expected return comes with a high chance of large, sometimes total, loss. The established answer is not to
find safer risky bets but to limit how much is exposed, size each position so that being wrong is survivable, and
write the rules down before the money goes in.

## Not financial advice

**This skill provides general, educational information and arithmetic. It is not financial, investment, tax or legal
advice, and not a recommendation to buy, sell or hold any asset.** It cannot know the user's full circumstances.
Everything in this skill can lose all the money put into it, and leveraged or short positions can lose more than
that. High risk does not guarantee high return.

- Put a one-line "not financial advice" notice at the top of every output produced with this skill, and state
  the realistic worst case for each position in plain numbers.
- Never predict prices, name an asset to buy, or describe an outcome as likely without evidence.
- Do not help size a position funded by borrowing, by the emergency fund, or by money needed within 5 years.
  Say why and stop there.
- Point the user to a licensed adviser before large or leveraged positions, and to a tax professional for options,
  crypto and private-company stakes, where tax treatment varies a lot by country.

## Gate: check before any sizing

All of these should be true. If one is not, report it first.

1. Emergency fund of 3 to 6 months of essential spending exists.
2. No debt above roughly 7 to 8% interest.
3. Retirement and other core saving is running and will not be reduced to fund this.
4. The money is not needed for at least 5 to 10 years.
5. The user can state the amount they are prepared to lose completely, and losing it would not change their life.
6. The user can explain how the instrument works, including how it loses money.

## Step 1: set the loss budget

- **Core-satellite**: the core (commonly 80 to 95% of investable assets) stays in a diversified low-cost portfolio.
  The satellite, commonly 5 to 10% and rarely above 20%, holds the speculative positions.
- **Barbell**: a large very safe part and a small very risky part, nothing in between. The safe part caps the
  total loss at the size of the risky part.
- Fix the satellite as a currency amount as well as a percentage. Refill it only from new savings on a schedule,
  never by selling the core after a loss.

## Step 2: size each position

- **By maximum loss**: position size = risk per position / loss per unit if the exit is hit. A common convention is
  to risk 0.5 to 2% of the total portfolio per position.
  Example: portfolio 100,000, risk 1% = 1,000, planned exit 25% below entry → position 4,000.
- **Assume 100% loss** where exits cannot be relied on: single small companies, crypto tokens, long options, private
  stakes. Then position size equals the amount at risk.
- **Kelly fraction**: `f* = (b × p − q) / b`, where `p` is the probability of winning, `q = 1 − p`, and `b` the
  ratio of gain to loss. Full Kelly assumes the inputs are known, and they are not. Use a half or quarter of it at
  most, and treat a negative or near-zero result as "no position".
- **Correlation**: five positions in the same theme are one position. Cap each theme, not just each holding.
- **Loss asymmetry**: a loss of 20% needs +25% to recover, 50% needs +100%, 80% needs +400%, 90% needs +900%.

## Step 3: know the instrument

| Type | Where the return comes from | How it goes wrong |
| --- | --- | --- |
| Concentrated single stocks | company-specific growth | most individual stocks underperform the index over time; a few winners drive the market's return |
| Small-cap, value, emerging markets | historical risk premia | long stretches, sometimes over a decade, of lagging the broad market; deeper drawdowns |
| Leveraged and inverse ETFs | a multiple of the daily index move | daily reset causes volatility decay; over months the result can differ sharply from the multiple, and can approach zero |
| Margin and other borrowing | amplified exposure | margin calls force selling at the low; losses can exceed the deposit |
| Buying options | leverage with loss limited to the premium | most long options expire worthless; time decay works against the holder |
| Selling options uncovered | premium income | small steady gains and rare very large losses; loss can be unlimited |
| Crypto assets | adoption and speculation | drawdowns of 70 to 90% have occurred repeatedly; exchange failure, lost keys, fraud |
| Early-stage company stakes | a few outliers return many times the stake | most fail or return little; illiquid for 7 to 10 years; dilution |

For outlier-driven assets (venture, micro caps, tokens), the established approach is many small stakes rather
than a few large ones, because the winner cannot be picked in advance.

## Step 4: write the plan before entry

For each position record:

1. Thesis in two sentences and what evidence would prove it wrong.
2. Entry size, and whether it is built in stages.
3. Exit on loss: price level, thesis broken, or time limit. A stop order may fill far below its level in a gap.
4. Exit on gain: trim back to the target weight when the position exceeds a set share of the portfolio.
5. Pre-mortem: assume it lost 100% and list the three most plausible reasons.
6. Review date. No averaging down unless the plan written at entry allowed it.

## Scam and hype checks

Stop and say so plainly when any of these appear: guaranteed or "risk-free" high returns; pressure to act today;
returns paid from recruiting others; an unregistered seller or platform (check the national regulator's register
and warning list); withdrawals blocked or requiring a further payment; a tip from a stranger, group chat or
influencer who may hold the asset; no explanation of where the return comes from.

## Output format

1. Notice: "General information, not financial advice. These positions can lose their entire value."
2. Gate result: which preconditions pass, which fail.
3. Loss budget: satellite size as a percentage and an amount.
4. Sizing table per position: amount, maximum loss in currency and as a share of the portfolio, theme, exit rule.
5. Scenario table: loss of 50% and 100% of the satellite and what the total portfolio looks like afterwards.
6. Open risks: correlation, liquidity, leverage, tax, counterparty. Items for a licensed adviser.

## Pitfalls

- Sizing by conviction or by hoped-for gain instead of by loss.
- Calling a position diversified because it holds several names from one theme.
- Holding leveraged ETFs for years and expecting the stated multiple.
- Moving the exit level down once it is reached.
- Raising risk to win back a loss.
- Counting unrealised gains as budget for more risk.
- Ignoring costs: spreads, financing, option premiums and taxes on frequent trading eat a large share of gross
  return.
