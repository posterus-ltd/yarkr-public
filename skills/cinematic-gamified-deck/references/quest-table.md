# Quest table

Write this before any code and get the user's sign-off. Part 1 is filled once, part 2 has one row per slide. After
sign-off the table is not kept by hand: part 1 becomes `scenes/world.scene.js`, and each row of part 2 becomes one
file in `content/sections/` (id → `id`, Slide → `title` and `body`, Guard → `gate`, Loot → `loot`, Note → `note`). Eight to
fourteen stations suit a 20-minute talk; beyond that the road gets long and the walking shows.

## Part 1: the world

| Decision | Answer |
| --- | --- |
| Mode | presented / self-guided / both |
| World | |
| Road | |
| Hero | |
| Guardian (or other gate) | what it is, and what it stands for |
| Progress device | |
| Ending shot | |
| Languages | the source language, and any others the talk will be shown in |
| Signature moments | which of `signature-moments.md`, if any |

## Part 2: the stations

| # | id | Slide (one idea) | Guard | Loot (the one line to remember) | What the world gains | Note for the speaker |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | open | | | |

- **id**: a slug; it names deep links (`#id`) and screenshots.
- **Guard**: `open`, `beast`, `boss` (last station only), or `cache` for a hidden bonus station off the road.
- **Loot**: the takeaway in under ten words. The loot lines, in order, are the recap at the end; if a slide has no
  line worth keeping, question the slide.
- **What the world gains**: the progress device at this station. Usually the same for every row; note the exceptions
  (the midpoint, the boss).
- **Note**: what the speaker says while walking there or fighting, with source and date for every fact.

## Worked example

A 20-minute talk, "The state of agent skills": know-how exists in thousands of repos, but it is hoarded and hard to
find; a shared library fixes that.

| Decision | Answer |
| --- | --- |
| Mode | both |
| World | A dark world map made of small squares, one per degree of land: where know-how lives today, mostly unlit |
| Road | San Francisco to Sydney through New York, London, Berlin, Istanbul, Delhi, Shanghai: west to east, no sharp turns |
| Hero | A mage with a staff: the reader looking for know-how |
| Guardian | Dragons, because dragons hoard. Each one sits on an insight; the elder dragon, "The Hoarder", holds the last portal |
| Progress device | The field lights up in a growing circle around every portal walked, and the road's thread lights leg by leg |
| Ending shot | The whole map lit, seen from high above, north up: "the library is open" |
| Signature moments | boss entrance, loot recap card, attract mode |

| # | id | Slide | Guard | Loot | What the world gains | Note |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | cover | Title and byline | open | — | The first leg of the road lights | (Walk in at once; explain nothing about the game.) |
| 2 | who | The speakers | open | — | Lit circle | "Two minutes on why we counted." |
| 3 | kinds | Skills, agents and MCP are three shapes of one thing | open | "Know-how is a folder" | Lit circle | |
| 4 | count | Most skills have one user: their author | beast | "Written once, used once" | The drake bursts into mint squares that seed the circle | (Fight while saying the number. Source: registry snapshot, date.) |
| 5 | dupes | The same skill is rewritten hundreds of times | beast | "We keep rewriting the same page" | as 4 | |
| … | | | | | | |
| 12 | thanks | Thank you, QR code, call to action | boss | "The library is open" | Everything lights; camera rises | (Let the map sit for five seconds before speaking.) |
| + | sources | Methodology and sources | cache | — | A small lit patch off the road | (For Q&A: "It's on the island south of the road.") |

## Gate mechanics

The default is the fight. Pick another only when a fight would be wrong for the room or the subject, and never mix
two in one talk.

| Mechanic | The player does | Fits when | Watch out |
| --- | --- | --- | --- |
| **Guardian** (default) | Fires at a beast and dodges its strikes | The talk has an opponent: a myth, a bottleneck, a bad habit | Keep it to seconds; no blood, no death, the beast bursts or flies off |
| **Prediction** | Picks an answer before the slide reveals it | The key slides are surprising numbers | Wrong answers open the gate too; the point is the guess |
| **Key** | Carries something from an earlier station to a later one | The argument builds: B needs A | Don't make the player walk back |
| **Gather** | Collects three things scattered near the station | The slide is a list of three | Scatter within sight of the station |
| **None** | Just walks | A memorial, a sensitive subject, a very short slot | Then the progress device and the ending carry it all |

## Checks before sign-off

- The guardian, the progress device and the ending shot say the talk's thesis without the slides.
- Each slide's "one idea" fits in one sentence with no "and".
- Station 1 is `open`; at most a third are `beast`; only the last is `boss`.
- Every guarded slide is one the talk could not lose.
- The loot lines, read top to bottom, are a fair summary of the talk.
- Every factual note has a source and a date.
- Caches hold only what the talk works without (appendix, sources, a joke).
- The table ends with the ending shot and the credits card, unless the user asked to leave the card out.
