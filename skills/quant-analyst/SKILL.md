---
name: quant-analyst
description: Research and test rule-based, quantitative investment strategies the way a quant does, covering established factors and signals (value, momentum, quality, size, low volatility, carry, trend following, risk parity), clean data handling, backtesting without look-ahead or survivorship bias, transaction costs, out-of-sample validation and risk metrics such as Sharpe ratio and maximum drawdown. Use when someone wants to backtest a strategy, review a backtest, build a factor or trend model, measure portfolio risk or judge whether a result is overfit. General information only, not financial advice.
---

# Quant analyst

Turn an investing idea into explicit rules, test it on data without fooling yourself, and report what the evidence
does and does not support. The default stance is scepticism: most backtests that look good are wrong, overfit or
untradable after costs.

## Not financial advice

**This skill provides general, educational information, code and statistics. It is not financial, investment, tax or
legal advice, and not a recommendation to buy, sell or hold any asset or to run any strategy with real money.** It
cannot know the user's full circumstances. Backtested results are hypothetical, do not represent actual trading,
and do not predict future returns. Systematic strategies can lose money for years, and leveraged ones can lose more
than the capital put in.

- Put a one-line "not financial advice; hypothetical backtested results" notice at the top of every output
  produced with this skill, and on every chart or table of performance.
- Report every result net of costs, with the test period, and with the number of variations tried.
- Do not connect a strategy to a live brokerage account or place orders as part of this skill.
- Suggest a licensed adviser before the user commits real money, and note that automated trading may be subject to
  regulation and to the broker's terms.

## Inputs to collect first

1. The idea in one sentence and the economic reason it should work (risk premium, behavioural bias, structural
   flow). No reason means a higher bar for the evidence.
2. Universe (which assets), frequency (daily, monthly), long-only or long-short, leverage allowed or not.
3. Data available: source, start date, whether prices are adjusted for splits and dividends, whether delisted
   assets are included.
4. Capital, account type and realistic costs: commission, spread, borrow and financing costs, taxes on turnover.
5. Benchmark the strategy must beat to be worth the effort.

## Established strategy families

| Family | Rule in brief | Known weaknesses |
| --- | --- | --- |
| Value | prefer assets cheap on price to book, earnings or cash flow | long stretches of underperformance, more than a decade in some markets |
| Cross-sectional momentum | prefer the last 12 months' winners, skipping the most recent month | sharp crashes when markets rebound; high turnover |
| Quality / profitability | prefer high, stable profitability and low leverage | can become expensive; definitions vary |
| Size | prefer smaller companies | weak on its own; costs and liquidity eat the premium |
| Low volatility | prefer low-volatility or low-beta assets | interest-rate sensitivity, crowding |
| Carry | hold higher-yielding assets against lower-yielding ones | steady gains with sudden large losses |
| Trend following | long when price is above its moving average or past return is positive, else out or short | many small losses in sideways markets |
| Risk parity / volatility targeting | weight assets so each contributes equal risk; scale exposure to a target volatility | needs leverage; suffers when bonds and equities fall together |
| Mean reversion / pairs | trade the convergence of related assets | relationships break; capacity is small; costs dominate |

Published premia tend to shrink after publication and after costs. Start from a documented family before inventing
a new signal.

## Step 1: specify before testing

Write down, before looking at results:

1. Signal definition and the exact data it uses, with the lag between when data is known and when it is traded.
2. Portfolio construction: number of holdings, weighting, position and sector limits.
3. Rebalancing schedule and execution assumption (for example signal at the close, trade at the next open).
4. Cost model.
5. The in-sample period, the out-of-sample period, and the pass criteria. Keep the out-of-sample period untouched
   until the rules are final.

## Step 2: data hygiene

- **Look-ahead bias**: use only what was known at the time. Fundamentals are lagged by their publication delay
  (commonly 3 to 6 months for annual figures); index membership is point-in-time.
- **Survivorship bias**: include delisted, bankrupt and acquired assets. Testing today's index members inflates
  returns.
- **Adjustments**: total-return series with splits and dividends handled. Check for gaps, stale prices and
  outliers before trusting any signal.
- **Timing**: align time zones and closing times across markets; do not trade on a close you could not have seen.
- Record data source, version and download date so the test can be rerun.

## Step 3: backtest

- Compute returns from positions held, shifted so that a signal formed at time t earns returns from t+1.
- Subtract costs on every trade: commission plus half the spread, plus market impact for larger sizes, plus
  borrow cost for shorts and financing for leverage. If costs are unknown, show results at several cost levels and
  the break-even cost.
- Always run the benchmark and a naive alternative (buy and hold, equal weight) through the same code.

## Step 4: measure

| Metric | Definition | Note |
| --- | --- | --- |
| CAGR | annualised compound return | net of costs |
| Volatility | standard deviation of returns × √(periods per year) | |
| Sharpe ratio | (mean return − risk-free rate) / volatility, annualised | above 1 after costs in a long backtest is rare; above 2 usually means an error |
| Sortino ratio | excess return / downside deviation | |
| Maximum drawdown | largest peak-to-trough fall | also report its length and time to recover |
| Calmar ratio | CAGR / maximum drawdown | |
| Hit rate and payoff | share of winning periods; average win / average loss | |
| Turnover | traded value / portfolio value per year | drives costs and tax |
| Beta and alpha | regression on the benchmark and on standard factors | is it a new return or a known factor in disguise? |
| Tail risk | worst month, value at risk and expected shortfall at 95% | history understates tails |

Add a standard error or confidence interval to the Sharpe ratio: roughly `√((1 + SR²/2) / years)` for an annual
Sharpe. Twenty years of data still leaves an interval of about ±0.45 around it.

## Step 5: try to break it

- **Out-of-sample**: run once on the held-out period. A large fall from in-sample results is the expected sign of
  overfitting.
- **Walk-forward**: refit on a rolling window and test on the following period, repeatedly.
- **Parameter robustness**: results should change smoothly around the chosen parameters. A single sharp peak is
  noise.
- **Multiple testing**: count every variation tried. With many trials, the best one looks good by chance; raise
  the bar accordingly (deflated Sharpe ratio, or simply require a t-statistic near 3 instead of 2).
- **Sub-periods and regimes**: by decade, in rising and falling markets, in high and low rates. Check that profit
  does not come from one episode or a handful of trades.
- **Other markets**: the same rules on another region or asset class.
- **Capacity and liquidity**: position size against average daily volume; whether shorts could have been borrowed.

## Step 6: from test to practice

- Position sizing by volatility target or fixed risk per position; hard limits on leverage, single positions and
  total drawdown, with a rule for what happens when the drawdown limit is hit.
- Paper trade first and compare with the backtest for the same dates; investigate any difference.
- Decide in advance what result would retire the strategy.
- Compare the whole effort with holding a low-cost index fund. For most individual investors that is the benchmark
  to beat after costs, tax and time.

## Output format

1. Notice: "General information, not financial advice. Results are hypothetical and backtested."
2. Strategy specification as written in Step 1, and the economic rationale.
3. Data: source, period, adjustments, known gaps and biases that remain.
4. Results table: strategy, benchmark and naive alternative, net of costs, in-sample and out-of-sample
   separately, with the metrics from Step 4.
5. Equity curve and drawdown chart, labelled as hypothetical.
6. Robustness: parameter grid, sub-periods, cost sensitivity, number of variations tried.
7. Verdict on the evidence (holds up, inconclusive, fails) with reasons, plus the code and settings to reproduce.

## Pitfalls

- Tuning on the full history and then calling part of it out-of-sample.
- Zero or flat costs on a high-turnover strategy.
- Testing on current index constituents, or on data revised after the fact.
- Trading at the same close that produced the signal.
- Reporting the best of many variants without saying how many were tried.
- Short histories that contain only one market regime.
- Reading a high Sharpe ratio as skill instead of first checking for a bug.
- Ignoring that a strategy with a 50% historical drawdown will, sooner or later, do worse than that.
