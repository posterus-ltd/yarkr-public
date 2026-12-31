# The mechanics in detail

Figures are rules of thumb drawn from open-sourced rankers and observed breakouts. They show direction and rough
scale. Platforms differ and retune; the user's own analytics override anything here.

## Pipeline

1. **Candidate sourcing.** Roughly 1,500 posts are pulled per feed request, about half in-network (accounts
   followed) and half out-of-network (interest clusters).
2. **Heavy ranker.** A neural net predicts the probability of each action: save, reply, dwell, mute.
3. **Heuristics and filters.** Author diversity caps, removal of muted and blocked authors, safety.
4. **Cluster expansion.** Top posts jump from niche to adjacent to mass graphs.

A real-time loop re-scores the post every few minutes on live engagement.

## 01 First-hour gate

Every post enters a small test cohort, mostly followers. The ranker watches engagement velocity in the first 30 to
90 minutes under a steep time-decay curve. If early readers scroll past, the model predicts low engagement and
throttles the post before it leaves the follower graph. Clearing the gate (around the 1 to 2 hour mark) unlocks
secondary waves across adjacent clusters for 24 to 72 hours.

Lever: the sharpest tension or visual payoff goes in the first frame.

## 02 Signal hierarchy

The ranker predicts each action separately and multiplies by a learned weight. Relative order, strongest first:

| Action | Weight |
| --- | --- |
| Reply that the author answers (thread) | Very high |
| Bookmark / save | High |
| DM or off-platform share | High |
| Repost / quote | Medium-high |
| Dwell + media swipe | Medium |
| Passive like | Baseline |
| Mute / report / hide | Severe negative |

A post with 500 likes and 900 bookmarks routinely out-distributes one with 2,000 likes and 30 bookmarks. Likes
measure polite agreement; bookmarks and replies measure utility or tension. Author replies in the first hour turn a
broadcast into a conversation.

## 03 Negative-signal trap

| Signal | Model reads it as | Effect |
| --- | --- | --- |
| Bookmark | High future utility | Boost |
| Back-and-forth | Active pull | Boost |
| Fast scroll-past | Weak hook | Decay |
| Mute / hide | Feed damage | Throttle |
| App exit | Session killer | Throttle |

One mute or hide can erase the credit of dozens of likes. Rage-bait gets clicks in minute ten and dies by hour two.
Diagnostic: high replies but a stall under about 10K views suggests annoyance, not curiosity.

## 04 Interest-graph clustering

Platforms group users into overlapping interest clusters (X's SimClusters, vector embeddings) from follows and
saves. An account that posts unrelated topics produces a noisy embedding: the post is tested on the wrong audience,
engagement looks weak, distribution ends. A sharp lane puts each post in front of high-affinity readers first.

## 05 Bridge mechanism

A post trapped in one niche usually caps at 10K to 50K impressions. Going further needs readers who sit between
communities: when someone from an adjacent cluster saves or replies, the post is tested in their neighbourhood.

| Framing | Reachable clusters | Rough ceiling |
| --- | --- | --- |
| Hyper-internal jargon | 1 narrow sub-cluster | 5K to 20K |
| Clear craft breakdown | 2 to 3 adjacent clusters | 50K to 250K |
| Universal human or tech law | 5+ overlapping graphs | 500K to 5M+ |

## 06 Dwell time

Before any tap, the client measures seconds stopped, image expansion, carousel swipes and "Show more" clicks. A
one-line platitude takes about 1.2 seconds and yields almost no dwell. A dense visual or multi-page breakdown holds
20 to 90 seconds. High dwell paired with high save intent fires two strong positive terms on one impression.

Rule: first frame readable in two seconds, full asset worth two minutes.

## 07 Bookmark-to-like ratio

Healthy breakouts show a bookmark rate (bookmarks / impressions) above 1% and a bookmark-to-like ratio near or
above 1:1. People save what they fear losing: reference guides, frameworks, diagrams, mental models.

| | Low dwell / share | High dwell / share |
| --- | --- | --- |
| **High save intent** | Quiet archive: dry link dumps, saved, rarely shared | Outlier zone: reference monographs, original breakdowns, 1.5% to 3%+ bookmark rate |
| **Low save intent** | Feed noise: generic advice, scrolled past in under 1 s | Fast burn: memes, hot takes, high likes, low retention |

## 08 Quote ratio and debate loops

Each quote injects the post into a second author's follower graph with commentary attached.

| Debate type | Primary action | Outcome |
| --- | --- | --- |
| Specific stance | Thoughtful quotes and replies | Compounds |
| Bland consensus | Few likes, zero quotes | Flatlines |
| Personal attack | Mutes, blocks, reports | Penalised |

A clear stance on a shift that is already unfolding (pricing backlash, policy change, major launch) rides existing
attention without invented outrage.

## 09 Dark-social multiplier

Much reach happens off the public timeline: a link pasted into Slack, WhatsApp, iMessage or Discord with "read
this". Returning clicks and DM shares register as very high-conviction signals. Why people share privately,
strongest first:

1. Utility: "this explains something we just talked about"
2. Identity: "finally someone put my exact view into words"
3. Alpha: "you need to see this before everyone else does"
4. Self-promotion by the creator: almost never

Nobody DMs a sales pitch to friends.

## 10 Format fatigue

Formats move through origin, breakout, saturation and fatigue. Early on, readers have no banner blindness to the
structure. Within days or weeks copycats flood the timeline, stop rates fall and the format decays. The best window
is the breakout stage; catching a format in its first 48 hours is worth far more than copying it two weeks later.
Take the structural mechanic, change topic, angle and visual identity completely.

## Small-account advantage

Out-of-network ranking runs on engagement rate per impression, not follower totals. Large accounts often carry
dormant followers who drag down seed-cohort velocity.

| Account state | Seed-batch signal | Views as multiple of followers |
| --- | --- | --- |
| 4K, sharp niche | Dense active readers | 20x to 50x+ |
| 40K, focused | Fast replies and saves | 10x to 25x |
| 400K, diluted | Dormant graph drag | 0.3x to 2x |

When a famous account gets 500K views, the idea and the name are confounded. When a 4K account gets 200K, the
mechanic is proven. Build swipe files on outlier multiples.
