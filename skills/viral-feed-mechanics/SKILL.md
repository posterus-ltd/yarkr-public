---
name: viral-feed-mechanics
description: Plan, draft and audit social posts against how recommendation feeds (X, TikTok, Reels, YouTube Shorts, LinkedIn) actually rank content - the first-hour velocity gate, the signal hierarchy where saves, replies and DM shares outweigh likes, negative-signal penalties, interest-cluster clarity and cross-cluster bridging, dwell time, bookmark rate, quote and debate loops, dark-social sharing and format fatigue. Use when someone asks why a post stalled or flopped, how to make a post go viral or reach beyond their followers, to audit or score a draft before publishing, to pick a format (multi-page field guide, live-debate stance, first-hand receipt), to plan a weekly content mix, to diagnose a post from its metrics, or to build a swipe file of breakout posts.
---

# Viral feed mechanics

Followers give a post a seed sample. Strangers decide its reach. Every breakout post passes a sequence of expanding
tests, and each test measures something specific. This skill turns those measurements into decisions about one
post: what to lead with, which format to use, what to cut, and how to read the numbers afterwards.

Detail on each mechanic, with the tables and thresholds, is in [references/mechanics.md](references/mechanics.md).
Read it when diagnosing a post or when a step below needs the numbers.

## How to treat the numbers

The model is built from open-sourced rankers (X's heavy ranker, short-form video systems) and observed breakouts.
The direction of each effect is well supported. The specific figures (windows, rates, ceilings, multiples) are
**rules of thumb, not platform constants**: platforms retune weights without notice and differ from each other.

- Present figures as heuristics. Never promise a view count or a "guaranteed" outcome.
- When the user has their own analytics, their numbers beat every figure here.
- Do not claim to know a platform's current weights. Say "ranked above likes", not "worth 30 likes".

## The model in one screen

```
Score = w1·P(dwell) + w2·P(save) + w3·P(reply) + w4·P(share) − w5·P(mute/hide)

candidates (in-network + out-of-network) ─▶ ranker predicts each action ─▶ filters ─▶ cluster expansion
                                                 ▲                                    niche → adjacent → mass
                                                 └──── re-scored every few minutes on live engagement ────┘
```

| # | Mechanic | What the feed measures | Lever |
| --- | --- | --- | --- |
| 01 | First-hour gate | Early velocity before time decay | Front-load clarity in frame 1 |
| 02 | Signal hierarchy | Saves, replies, shares over likes | Build for utility or real debate |
| 03 | Negative penalty | Mutes, hides, fast app exits | Skip cheap bait and click-lies |
| 04 | Cluster clarity | Topic consistency of the account's graph | Stay sharp in 1 to 2 core lanes |
| 05 | Cross-cluster bridge | Engagement from adjacent graphs | Frame the niche truth universally |
| 06 | Dwell time | Seconds stopped, media swipes | Reward pausing with real depth |
| 07 | Bookmark ratio | Saves per impression | Deliver reference-grade density |
| 08 | Quote-post loop | Secondary distribution via quotes | Take clear stances on live shifts |
| 09 | Dark-social shares | DM forwards, copied links | Give readers social currency |
| 10 | Format half-life | Novelty before banner blindness | Adapt mechanics early, never clone |

Three laws compress the table:

1. **Earn the stop.** If frame one does not arrest a stranger's thumb in under two seconds, the rest is never read.
2. **Earn the save.** Likes are applause. Bookmarks, replies and DMs are what move a post out of network.
3. **Respect decay.** Every format has a shelf life. Keep the psychology, keep reinventing the surface.

## Workflow

### 1. Collect the inputs

- Platform, and the account's 1 to 2 topical lanes. If the account posts on unrelated topics daily, say so first:
  the feed will test even a good post on the wrong audience (mechanic 04).
- The idea, the raw material behind it (data, screenshots, experience), and whether a live event is in play.
- Follower count and typical views, if known, to judge results as a multiple and not a raw total.

### 2. Pick the archetype

Choose one. Do not blend them in a single post.

| Archetype | Use when | Shape | Signals it fires | Shelf life |
| --- | --- | --- | --- | --- |
| **A. Reference monograph** | The user has a framework, process or mental model worth keeping | 5 to 7 word title caption + 6 to 8 dense portrait pages | Bookmark intent, dwell | 48 to 72 h |
| **B. Live debate stance** | An industry controversy, pricing shift or launch is unfolding now | One clear, specific stance posted within hours | Reply and quote depth, early velocity | 6 to 18 h |
| **C. Insider receipt** | The user holds first-hand data nobody else could fabricate | Real screenshot, benchmark, experiment or observation | Dark-social shares, trust, follows | 24 to 48 h |

If the material fits none of them (generic tips, recycled quotes, polite summaries), say that it fires no strong
signal and help find the receipt, stance or framework underneath before drafting anything.

### 3. Draft

- **Frame one** carries the sharpest tension or the visual payoff. Readable in two seconds. No warm-up, no
  "a thread on…".
- **The body** is worth two minutes: density, a diagram or table, steps someone would return to.
- **Bridge framing**: write from niche expertise, phrase the lesson so an outsider grasps it in one glance.
  Jargon caps the post at one sub-cluster.
- **Tension**: attack a broken assumption or an industry consensus, never a person. Ideas invite quotes, insults
  invite mutes.
- **Multi-image posts**: portrait pages, one idea per page; each swipe is a fresh interaction in the same feed slot.
- For archetype B, name the live event and the stance in the first line. Do not manufacture a controversy.

### 4. Run the pre-publish audit

Score the draft. Report each line as pass, weak or fail with one sentence of evidence from the draft, then the
single change that would help most.

| Check | Question | Fails when |
| --- | --- | --- |
| Stop | Is frame one clear in 2 seconds to a stranger? | Context needed, slow opener, generic hook |
| Regret | Would a stranger regret losing this in their timeline? | Nothing to return to |
| Group chat | What two-word caption would a smart friend put above the link in a 5-person chat? | No honest answer, or the answer is "look, an ad" |
| Stance | Is there a specific claim someone informed could disagree with? | Bland consensus |
| Bait | Any click-lie, rage-bait, personal attack or engagement-begging? | Any present: rewrite, do not soften |
| Bubble | Readable outside the niche? | Unexplained jargon, insider references |
| Lane | Does it sit in the account's core lanes? | Off-topic for the audience the graph knows |
| Freshness | Is the format in its origin or breakout stage? | Timeline already full of the same layout |

The 60-second version: clear in 2 seconds, worth saving or quoting, zero cheap bait, readable outside the bubble.

### 5. Plan the first hour

- Post when the author can stay for 30 to 90 minutes.
- Reply to thoughtful comments inside that window; a back-and-forth with the author is the strongest positive
  signal.
- Do not ask for likes or run engagement pods. Do not delete and repost a slow starter on the same day.

### 6. Diagnose afterwards

Ask for impressions, likes, bookmarks, replies, quotes, shares and follower count. Then read the pattern:

| Pattern | Likely cause | Next move |
| --- | --- | --- |
| Stalled inside the follower graph | Failed the stop: weak frame one | Rewrite the opener, keep the body |
| High likes, few saves or replies | Applause without utility (fast burn) | Add reference density or a stance |
| High replies, stalls under ~10K views | Tone provoked annoyance, mutes offset replies | Aim tension at the idea, not people |
| Saved but rarely shared | Dry link dump: useful, no social currency | Add the mental model or the takeaway |
| Strong in niche, no jump | No bridge to adjacent clusters | Reframe the lesson universally |
| Format that used to work now flat | Saturation or fatigue | Keep the mechanic, change topic, angle and look |

Judge reach as views divided by followers. A small account at 20x or more has proven the mechanic; a large
account's raw total proves little.

### 7. Plan the mix

- Weekly: 1 reference monograph, 2 to 3 live debate stances, 1 first-hand receipt. Each feeds the others.
- Swipe file: collect small accounts with outlier multiples, not celebrity totals. For each entry record the
  structural mechanic (why it stopped the scroll), not the surface. Reuse the mechanic on an original subject,
  ideally within 48 hours of a format breaking out.
- Cut on sight: generic tips, recycled quotes, polite summaries.

## Boundaries

- No fabricated receipts, fake screenshots, invented data or staged outrage. Archetype C only works, and is only
  honest, with real primary proof.
- No clone of another creator's post. Borrow the mechanic, not the words, layout or identity.
- No advice to evade platform rules, automate engagement or buy it.
- If the honest audit says the idea is weak, say so before polishing the wording.

## Output shape

For a draft or audit, return in this order: archetype and why · the post (or the rewritten frame one) · audit table
· the one highest-value change · first-hour plan. For a diagnosis: the pattern matched, the evidence in their
numbers, the next post to try.
