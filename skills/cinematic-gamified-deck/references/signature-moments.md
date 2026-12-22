# Signature moments

Optional additions that turn a working quest into the one people talk about. Build the core loop first (SKILL.md
steps 1 to 8); then offer these to the user, ranked as here by effect for effort. Pick two or three. Each must pass
the same test as everything else: it says what the talk says, and the presenter can ignore it on stage.

## 1. Boss entrance and the last hit

The last station is the talk's climax; direct it like one.

- On first coming into range of the boss: half a second of letterbox bars (two DOM strips), the camera leaves the
  hero and sweeps past the beast, a name card in the HUD ("The Hoarder"), then control returns. Under three seconds,
  skippable with any key, played once.
- On the last hit: time slows to a quarter for one second, the camera pushes in, the burst is three times the usual
  size, and the progress device starts spreading before normal speed returns.

Implementation: two step lists in the last station's scene file (`sealed` and `lastHit`; the example in
[scene-language.md](scene-language.md) is this moment), and the verbs they need: `camera.sweep` and `camera.push` (a
`cutscene` blend in the rig that overrides the follow pose), `time.scale` (a factor on `delta` in the frame loop),
`hud.letterbox` and `hud.card`. The boss's name is a key in `ui.json`. No special case in the engine.

## 2. Loot and the recap card

Every station drops its **loot line** (the quest table's one line to remember) when its slide is closed: a small
item flies to an inventory strip in the HUD. At the ending, after the map shot, the inventory unfolds into a recap
card: the talk's title, the loot lines in order, the link.

- The card is drawn to a 2D canvas (1200×630) in the brand's look, from the sections' `loot` texts in the current
  locale, so it can be saved as a PNG or shared with `navigator.share` where available. A visitor who finished posts the summary of the talk with the link on it.
- Presented live, it is the closing slide and it wrote itself.
- Progress is kept in `localStorage` per deck, so a visitor who comes back continues, and the card shows `12 / 12`.

## 3. Attract mode

With `?auto`, or after a minute without input on the intro card, the quest plays itself: the hero walks the road,
fights each beast (and wins on schedule), opens each slide for a hold time from the section's `data.holdSeconds`,
steps out, and at the end rises to the map and starts over.

- It is one more step list for the scene runner (walk, fight, enter, wait, leave, per station), plus a scripted
  input source for the walking and the fights, so it is cheap once the runner exists.
- Uses: a booth screen, a looping lobby display, the page's hero video, and a 30-second screen recording to announce
  the talk. Any key or tap hands control to the visitor at once.

## 4. Caches: the appendix as discovery

Backup slides, sources and methodology become **hidden stations off the road**: a faint glow on an island, a door
behind a hill. They don't count towards the ending and they are not on the station list until found; on the map view
they show as a `?` once the hero has been near.

- In Q&A the presenter says "that's on the island south of Istanbul" and flies there. Visitors who wander are
  rewarded. This is what makes it a discovery quest and not a corridor.
- Mark them in the section file (`"gate": "cache"`) and place them by hand in the world scene's `caches`.

## 5. Speaker notes and a presenter window

P opens a second window with the current station's note, the next station's title, a timer and the loot line.
Keep the two windows in step with a `BroadcastChannel`. N shows the note as an overlay for rehearsing on one screen.
Notes are each section's `note` in the current locale, with stage directions in (parentheses).

## 6. Sound without assets

A few WebAudio voices built in code: footsteps, a bolt, a hit, a burst, a low drone that rises a step with every
station done, a chord for the ending. Muted until the first gesture (browsers block it anyway), with a HUD toggle.
No audio files, so nothing to license or load.

## 7. The room plays the boss

For a live talk with a network: a QR code on the slide before the last station. Phones that scan it open a one-button
page; every tap is a bolt from the crowd, drawn as sparks raining in from the sky, and the boss's health is scaled to
the room. The presenter fights alongside. The count of people who joined goes on the recap card.

- Needs a realtime channel (any broadcast pub/sub: a WebSocket relay, Supabase Realtime, Ably). Taps are
  rate-limited per phone and aggregated per frame; the world only receives a number per tick.
- It must degrade to nothing: if the channel is down or nobody joins, the boss has its normal health and the fight is
  the ordinary one. Never let the talk depend on conference Wi-Fi.
- Ask before building this one: it adds a backend, and a QR code on stage is a promise.

## Not worth it

- Free-roaming open worlds, jumping puzzles, levels, scores, leaderboards: they make a game, and the talk gets lost.
- Voice-over and recorded narration: the presenter is the voice; self-guided visitors read.
- Realistic models and textures: load time and taste risk. Simple shapes in the brand's palette with good light and
  bloom look deliberate.
