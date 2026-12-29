---
name: retirement-fund-investing
description: Plan long-term retirement investing with established approaches, including contribution targets, age-based glide paths and target-date funds, low-cost diversified index funds, rebalancing, and withdrawal rules such as the 4% rule, guardrails and buckets. Use when someone asks how much to save for retirement, how to allocate a pension or retirement account, whether they are on track, how to de-risk near retirement or how much they can withdraw. General information only, not financial advice.
---

# Retirement fund investing

Build a retirement plan from well-documented conventions: a savings target, an asset allocation that gets more
cautious with age, cheap diversified funds, and a withdrawal rule. Show the arithmetic and the range of outcomes,
not a single promised number.

## Not financial advice

**This skill provides general, educational information and arithmetic. It is not financial, investment, tax,
pension or legal advice, and not a recommendation to buy, sell or hold any product.** It cannot know the user's full
circumstances. Past returns do not predict future returns, projections are illustrations, and investing can lose
money.

- Put a one-line "not financial advice" notice at the top of every output produced with this skill.
- Describe strategies and trade-offs; do not tell the user to buy a named fund or move a pension.
- Pension transfers, annuity purchases, early withdrawals and anything tax-driven are often irreversible. Refer
  them to a licensed adviser or tax professional in the user's country.
- Contribution limits, tax relief and pension ages change yearly and differ by country. Look up the current figures
  from the official source; never quote them from memory.

## Inputs to collect first

1. Country, age, planned retirement age, and whether a partner's finances are included.
2. Current retirement savings by account type, and current monthly contributions including any employer match.
3. Expected state or defined-benefit pension, in today's money, with the source of the estimate.
4. Target retirement spending in today's money (or current spending as a starting point).
5. Other assets and debts that will exist at retirement (home, mortgage end date).
6. Reaction to past market falls, and how secure the income is. These set risk tolerance and risk capacity.

If the user has high-interest debt or no emergency fund, say that those usually come first (but not before taking
a full employer match), then continue.

## Step 1: the target

- Gap = target yearly spending − guaranteed income (state pension, defined-benefit pension, annuities).
- Target pot ≈ gap × 25 at a 4% initial withdrawal rate, or gap × 30 at about 3.3% for a longer or more cautious
  retirement.
- Rules of thumb to sanity-check: saving about 15% of gross income across a career including the employer's part;
  roughly 1× salary saved by 30, 3× by 40, 6× by 50, 8× by 60, 10× by 67. These are conventions from provider
  research on typical careers, not requirements.

## Step 2: project in real terms

Use inflation-adjusted returns so every figure is in today's money:

`FV = PV × (1 + r)^n + PMT × ((1 + r)^n − 1) / r`

with `r` the real return per period, `n` the number of periods, `PMT` the contribution per period.

- Show at least three scenarios, for example 2%, 4% and 6% real a year for an equity-heavy portfolio before
  fees, and subtract ongoing fees from each.
- State that the path will not be smooth and that the low scenario is not a floor.
- If the middle scenario misses the target, show the levers in order of reliability: contribute more, work longer,
  spend less in retirement. Taking more risk is the least reliable lever.

## Step 3: asset allocation over the life cycle

Established approaches, from simplest to most involved:

- **Target-date (life-cycle) fund**: one fund that follows a glide path to a chosen retirement year. Check its
  equity share at retirement, whether it glides "to" or "through" retirement, and its fee.
- **Age-based rule**: equity share ≈ 110 or 120 minus age, the rest in high-quality bonds and cash. Crude, but
  transparent.
- **Fixed mix with a manual glide path**: for example 80 to 100% equities with decades to go, stepping down
  from about 10 to 15 years before retirement to somewhere between 40 and 60% at retirement.
- **Liability matching**: spending for the next several years in cash and short bonds, the rest in growth assets.

Whichever is used:

- Equities: globally diversified, market-cap weighted, low cost. A single country or sector is a bet, not a
  retirement plan.
- Bonds: high-quality government or investment-grade, in or hedged to the currency the user will spend in, with
  duration not far above the time until the money is needed.
- Guaranteed income counts as the safe part. Someone with a large defined-benefit pension can hold more equities
  than the rule suggests; someone with none may want less.
- Employer shares held in a retirement account add job risk to investment risk. Flag anything above about 10%.

## Step 4: accounts and costs

- Usual order: employer match first, then the most tax-advantaged account available, then taxable accounts.
- Name the wrappers for the user's country and what differs between them (tax on the way in or on the way out,
  access age, employer contributions). Examples: US 401(k), traditional and Roth IRA; UK workplace pension, SIPP,
  ISA; Germany betriebliche Altersvorsorge, Basisrente, and taxable fund savings plans. Check current rules before
  describing them.
- Fees compound against the saver. Compare the total ongoing cost (fund charge + platform + advice). A
  1 percentage-point difference over 30 years of regular contributions typically reduces the final pot by around
  15 to 20%; on a lump sum held for the full 30 years it is closer to 25%.

## Step 5: maintain

- Rebalance once a year or when an asset class drifts more than 5 percentage points from target. Use new
  contributions first to avoid selling.
- Raise contributions with every pay rise.
- Do not change the plan because of market news. Change it when circumstances change: job, family, health,
  retirement date.

## Step 6: withdrawing

- **4% rule**: withdraw 4% of the pot in year one, then raise the amount with inflation. It comes from US
  historical data for 30-year retirements with 50 to 75% in equities. For longer retirements, higher fees or other
  markets, 3 to 3.5% is the more common starting point.
- **Guardrails** (Guyton-Klinger style): start from an initial rate, skip the inflation rise after a down year,
  and cut or raise spending by 10% when the current withdrawal rate drifts more than 20% above or below the initial
  rate. Allows a higher start in exchange for variable income.
- **Bucket strategy**: 1 to 3 years of spending in cash, the next several years in bonds, the rest in equities;
  refill the cash bucket in good years.
- **Annuity or pension income floor**: cover essential spending with guaranteed income and invest the rest.
- Sequence-of-returns risk: losses in the 5 to 10 years around retirement matter most. That is the reason for the
  glide path and the cash bucket.

## Output format

1. Notice: "General information, not financial advice."
2. Open questions and assumptions (return scenarios, inflation, fees, retirement age).
3. Target: spending, guaranteed income, gap, target pot.
4. Projection table for each scenario, in today's money, with the shortfall or surplus.
5. Allocation options with the equity share now and at retirement, and what each asks of the user.
6. Levers ranked by effect, and items to take to a licensed adviser or tax professional.

## Pitfalls

- Projecting with nominal returns and comparing against today's spending.
- A single return assumption, or one above long-run history, presented as the expected outcome.
- Ignoring fees, or the employer match.
- Counting the home as retirement capital without a plan to release it.
- De-risking entirely at retirement. A 30-year retirement still needs growth assets to keep up with inflation.
- Quoting contribution limits or tax rules from memory.
- Treating the 4% rule as a guarantee, or applying it to a 40- to 50-year retirement unchanged.
