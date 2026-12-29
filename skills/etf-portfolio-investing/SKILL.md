---
name: etf-portfolio-investing
description: Build and maintain a passive ETF portfolio with established models such as a one-fund global portfolio, two- and three-fund portfolios and core-satellite, and compare ETFs on index, cost, tracking difference, replication, domicile, distribution policy and size. Use when someone asks which kind of ETF to pick, how to compare two ETFs, how to split money across ETFs, whether their ETFs overlap, how to set up a savings plan or when to rebalance. General information only, not financial advice.
---

# ETF portfolio investing

A passive ETF portfolio follows a few documented ideas: own the whole market cheaply, choose the split between
shares and safer assets on purpose, add money regularly, rebalance by rule, and leave it alone.

## Not financial advice

**This skill provides general, educational information and arithmetic. It is not financial, investment, tax or legal
advice, and not a recommendation to buy, sell or hold any fund.** It cannot know the user's full circumstances. ETFs
can lose value, past performance does not predict future returns, and diversification reduces risk without
removing it.

- Put a one-line "not financial advice" notice at the top of every output produced with this skill.
- Compare funds on stated criteria and describe model portfolios; do not tell the user which fund to buy. When
  fund names or tickers appear, they are the user's candidates or examples of an index, not picks.
- Fund facts (cost, size, tracking difference, holdings) change. Take them from the issuer's factsheet and key
  information document, dated, never from memory.
- Tax on funds differs sharply by country and by fund domicile. Flag it for a tax professional instead of computing
  it.

## Inputs to collect first

1. Country of tax residence and citizenship (decides which funds can be bought and how they are taxed).
2. Time horizon and what the money is for.
3. How large a fall the user could sit through without selling, and whether income is secure.
4. Lump sum, regular contributions, or both. Broker or platform and its fees.
5. Existing holdings, including pensions and employer shares.

## Step 1: choose the split first

The share of equities against bonds and cash drives most of the risk; fund choice is secondary.

- Money needed within about 3 to 5 years does not belong in equities.
- A global equity portfolio has fallen by around half in the worst historical episodes and taken years to recover.
  Ask whether the user would hold through that in currency terms, not percent.
- Common starting points: 80 to 100% equities for horizons over 15 years, 50 to 70% for 7 to 15 years, less below
  that. These are conventions, not prescriptions.

## Step 2: pick a model portfolio

| Model | Holdings | Suits |
| --- | --- | --- |
| One fund | one global all-cap or all-world equity ETF; or one multi-asset ETF with a fixed equity share | least effort, no rebalancing between equity funds |
| Two funds | global equity ETF + high-quality bond ETF (or cash) | setting risk with one dial |
| Three funds | home-market equities + international equities + bonds | the classic US "three-fund portfolio" |
| Developed + emerging | developed-world ETF + emerging-markets ETF, often near market weight (roughly 90/10) or a fixed 70/30 | choosing the emerging share deliberately |
| Core-satellite | one of the above as 80 to 95% core, small satellites for factor or regional tilts | keeping tilts contained |

Fewer funds is usually better. Each added fund should bring exposure the portfolio lacks, not repeat what it has.

## Step 3: compare ETFs

Shortlist funds on the same index or the same exposure, then compare:

1. **Index**: what it covers and what it leaves out. A developed-world index holds no emerging markets and usually
   no small caps; an "all-world" index adds emerging markets; "all-cap" or "IMI" adds small caps.
2. **Total cost**: ongoing charge (TER) plus the broker's trading and savings-plan fees.
3. **Tracking difference**: fund return minus index return over 3 to 5 years. It shows the real cost after fees,
   taxes inside the fund and securities-lending income, and is more telling than the TER.
4. **Fund size and age**: larger and older funds are less likely to be closed or merged. A common screen is above
   about 100 million in assets and more than one year old; prefer well above that for a core holding.
5. **Replication**: physical (full or sampled) holds the shares; synthetic uses a swap and adds counterparty
   risk, which regulation limits. Sampling is normal for very broad indices.
6. **Distribution policy**: accumulating funds reinvest dividends, distributing funds pay them out. Which is
   better depends on local tax and on whether income is wanted.
7. **Domicile and regulation**: investors in the EU and UK generally buy UCITS funds, commonly domiciled in
   Ireland or Luxembourg; US-domiciled ETFs are mostly unavailable to EU retail investors. US taxpayers generally
   avoid non-US funds because of PFIC tax rules. Domicile also affects withholding tax on dividends inside the fund.
8. **Currency**: the fund's trading or base currency does not change the currency risk of the assets it holds.
   Hedged share classes cost extra; hedging is common for bonds and uncommon for long-term equity holdings.
9. **Trading**: bid-ask spread and exchange. Avoid trading near the open and close and when the underlying
   markets are shut.
10. **Securities lending and index method**: check the lending policy and, for ESG or factor funds, how far the
   rules move the fund from the broad market.

For bond ETFs also check credit quality, duration (a 1 percentage-point rise in yields lowers the price by
roughly the duration in percent) and currency hedging.

## Step 4: check overlap and concentration

- Look through to regions, sectors and top holdings across all funds. A developed-world ETF is already around
  60 to 70% US shares, so adding a US large-cap ETF mostly repeats it; technology and thematic ETFs repeat its
  largest holdings.
- Indices from different providers classify some countries differently. Mixing providers across developed and
  emerging funds can double up or leave out a market; staying with one provider avoids it.
- Count employer shares and home-country funds when judging home bias.

## Step 5: invest and maintain

- **Lump sum or phased**: investing at once has done better about two times in three historically, because markets
  rise more often than they fall. Phasing in over 6 to 12 months lowers the chance of regret after an early fall.
  Either is defensible; holding cash while waiting for a dip is not a rule-based plan.
- **Regular contributions**: automate on a fixed date. Check savings-plan fees against the amount.
- **Rebalancing**: once a year, or when a holding drifts 5 percentage points (or a quarter of its target weight)
  from target. Direct new contributions to the underweight fund first; selling may trigger tax.
- **Review** once a year: cost and tracking difference against peers, fund size, any index change. Switching funds
  for a few hundredths of a percent rarely pays once tax and spreads are counted.

## Output format

1. Notice: "General information, not financial advice."
2. Open questions and assumptions.
3. Equity/bond split discussed, with the historical worst-case fall in currency for the user's amount.
4. Model portfolio options with target weights and what each requires of the user.
5. ETF comparison table for the user's candidates: index, TER, tracking difference, size, age, replication,
   distribution, domicile, with the factsheet date. Mark any field not verified from a current source.
6. Overlap findings, contribution plan and rebalancing rule.
7. Items for a tax professional or licensed adviser.

## Pitfalls

- Choosing by last year's performance or by the lowest TER alone.
- Collecting many ETFs that hold the same large companies.
- Thematic, sector and single-country ETFs as core holdings; they are concentrated bets and tend to launch after
  the theme has already run.
- Leveraged and inverse ETFs held long term; their daily reset makes multi-year results unpredictable.
- Treating a currency-hedged or distributing share class as safer.
- Selling in a downturn, or pausing the savings plan when prices are low.
- Quoting fund data from memory instead of the current factsheet.
