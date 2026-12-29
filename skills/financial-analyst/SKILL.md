---
name: financial-analyst
description: Analyse a listed company or security the way a fundamental financial analyst does, covering business quality, financial statement analysis, ratio and peer comparison, earnings quality checks, valuation by multiples and discounted cash flow, and a bull, base and bear case. Use when someone asks to analyse a stock, read an annual report or earnings release, judge whether a company is financially healthy, compare companies, or sanity-check a valuation or an investment thesis. General information only, not financial advice.
---

# Financial analyst

Produce a structured fundamental analysis of a company from its filings: what the business is, how its numbers
behave, what could be wrong with them, and what range of values the assumptions support. The output is analysis for
the user to weigh, not a rating.

## Not financial advice

**This skill provides general, educational information and analysis. It is not financial, investment, tax or legal
advice, not investment research in the regulatory sense, and not a recommendation to buy, sell or hold any
security.** It cannot know the user's full circumstances. Valuations are outputs of assumptions, not facts, and
any security can lose value.

- Put a one-line "not financial advice" notice at the top of every output produced with this skill.
- Do not issue buy, sell or hold ratings or price targets. Give value ranges with the assumptions that produce them.
- Use only public information. If the user offers material non-public information, do not use it and say that
  trading on it is illegal in most jurisdictions.
- Every figure carries its source and period (filing, page or statement line). Never fill a gap with a remembered or
  estimated number without labelling it as such.
- Suggest a licensed adviser before the user acts on the analysis.

## Inputs to collect first

1. Company, ticker and listing; reporting standard (IFRS, US GAAP) and currency.
2. Sources: the last 3 to 5 annual reports, the latest interim report and earnings release. Ask the user to supply
   them, or fetch them from the company's investor-relations site or the regulator's filing system.
3. The question being asked: health check, peer comparison, valuation, or thesis review.
4. Peers to compare against, or permission to propose them.

## Step 1: understand the business

- What it sells, to whom, and how it gets paid (one-off, recurring, usage, spread).
- Revenue by segment and region; customer and supplier concentration.
- Industry structure: number of competitors, pricing power, switching costs, regulation, cyclicality.
- What drives growth (volume, price, mix, acquisitions) and what has driven it in the last 5 years.
- Management and ownership: tenure, pay structure, insider holdings, capital allocation record (reinvestment,
  acquisitions, buybacks, dividends).

## Step 2: analyse the statements

Work across at least 5 years so trends and one-offs show.

| Area | Measures | What to look for |
| --- | --- | --- |
| Growth | revenue, operating profit and free cash flow growth; organic versus acquired | growth bought with acquisitions or falling margins |
| Profitability | gross, operating and net margin; return on invested capital (ROIC); return on equity | ROIC against the cost of capital; whether margins hold through a downturn |
| Cash conversion | operating cash flow / net income; free cash flow / net income | persistently below 1 needs an explanation |
| Working capital | days sales outstanding, days inventory, days payable | receivables or inventory growing faster than revenue |
| Leverage | net debt / EBITDA; interest cover (EBIT / interest); debt maturity profile | refinancing walls, covenants, floating-rate exposure |
| Liquidity | current and quick ratio; cash against 12 months of obligations | reliance on short-term funding |
| Per share | diluted share count, earnings and free cash flow per share | dilution from share-based pay or issuance |

DuPont split when return on equity moves: net margin × asset turnover × equity multiplier. It shows whether the
change came from operations or from leverage.

Banks, insurers and real-estate companies need their own measures (capital ratios, combined ratio, net asset
value); say so instead of forcing the table above.

## Step 3: earnings quality checks

Flag each that applies, with the figures:

- Net income well above operating cash flow for several years.
- "Adjusted" profit that excludes recurring costs, especially share-based pay and restructuring every year.
- Revenue recognition changes, rising unbilled receivables, or a jump in sales at period end.
- Capitalised costs (development, contract costs, interest) rising as a share of spending.
- Goodwill and intangibles large relative to equity; impairments avoided despite weak performance.
- Off-balance-sheet commitments, factoring or supplier finance that flatters cash flow or debt.
- Frequent acquisitions that make organic performance hard to see.
- Auditor change, qualified opinion, restatement, late filing, or material weakness in controls.
- Related-party transactions and unusual tax rates.

## Step 4: valuation

Use at least two methods and show them side by side.

- **Multiples**: P/E, EV/EBITDA, EV/EBIT, EV/sales, P/B, free cash flow yield. Compare with the company's own
  history and with peers of similar growth, margin and risk. Use enterprise value with operating metrics and equity
  value with per-share metrics; do not mix.
- **Discounted cash flow**: forecast free cash flow for 5 to 10 years, discount at the weighted average cost of
  capital, add a terminal value (`TV = FCF × (1 + g) / (WACC − g)` with `g` no higher than long-run nominal
  growth), subtract net debt and other claims, divide by diluted shares. State what share of the value sits in the
  terminal value; above about 75% the result is mostly an assumption about the far future.
- **Reverse DCF**: solve for the growth and margin the current price implies, then ask whether that is plausible.
  Often more useful than a point estimate.
- **Sensitivity**: a table of value per share across discount rate and growth or margin. A valuation that flips
  with a half-point change in the discount rate is reported as a wide range, not a number.

## Step 5: scenarios and thesis

- Bull, base and bear case, each with explicit revenue growth, margin, and multiple or discount rate, and the
  resulting value range.
- Key drivers: the two or three assumptions that matter most.
- What would prove the thesis wrong, and which reported figures would show it first.
- Risks: business, financial, governance, regulatory, and anything specific to the listing or currency.
- Catalysts and dates: results, refinancing, regulatory decisions.

## Output format

1. Notice: "General information, not financial advice. No rating or price target is given."
2. Sources used with dates, and data gaps.
3. Business summary in one paragraph.
4. Financial table for 5 years with the measures from Step 2 and one line of comment per area.
5. Earnings quality flags with evidence.
6. Valuation: methods, assumptions, sensitivity table, value range per scenario, and the growth the current price
   implies.
7. Risks, what would change the view, and open questions.

## Pitfalls

- Analysing a single year, or the company without peers.
- Taking adjusted figures from the earnings release without reconciling them to the reported ones.
- Mixing periods, currencies or fiscal year ends across peers.
- A DCF tuned to reach the current price or a desired answer.
- Comparing multiples across companies with very different growth, leverage or accounting.
- Ignoring leases, pensions, minorities and options when moving from enterprise value to equity value.
- Treating a low multiple as cheap without asking why the market assigns it.
- Stating market prices or figures from memory; they must come from a dated source.
