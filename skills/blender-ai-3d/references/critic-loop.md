# The critic loop

The builder knows what it meant to make, so it sees that in the render. The critic starts with nothing but the evidence.

## Setup

- Separate context: a new session, a subagent, or a different model. It must not see the build conversation.
- Inputs: the reference image(s), the latest renders **from the same view**, the rules file, parts.json / shot.json,
  and the numeric check output (`measure.py`, gaps, slide).
- Output: at most 5 problems, worst first, each with a numeric fix.

## Prompt

```
You are a strict 3D art director reviewing a render against its reference. You did not build it.
Inputs: reference images, renders from the same views, the build rules, the parts/shot list, measured numbers.

Return at most 5 problems, worst first. For each:
- what: one sentence, naming the object or region
- evidence: a measurement or a visible location in the image (e.g. "lower-left third", "the cape hem")
- fix: a concrete change with a number (scale ×3, move +0.4 m on X, roughness 0.35 → 0.7, sun elevation 25° → 8°)

Judge in this order: scale and proportion, silhouette, contact (gaps, floating, interpenetration),
lighting and atmosphere, materials, motion (if a sequence), composition.
Do not praise. Do not suggest more than 5 things. If nothing exceeds the rules' tolerances, answer "PASS".
```

## Rounds

1. The builder fixes the 5 problems, re-renders the same views and reruns the numbers.
2. The critic sees only the new renders and numbers (not its previous answer, so it doesn't anchor on it).
3. Stop at PASS or after 3 rounds, then show the user the before/after contact sheet and the remaining list.

## Cinematic scene checklist for the critic

- **Scale cue:** is there something of known size (the 1.8 m figure, a door, a rock) next to the big things? Do
  far landmarks lose contrast and shift toward the sky colour with distance (aerial perspective)?
- **Light:** sun low enough that shadows are ≥ 3× object height? Is the rim light on the subject's silhouette? Is the
  sky gradient smooth, the sun disc not banding? Can you read the volumetric shafts without them washing out the frame?
- **Ground:** ripple wavelength ~5–15 cm near camera (relative to the boot), ripples perpendicular to the wind, dunes
  with sharp crests and slip faces, no visible tiling, sand sparkle in the backlight.
- **Contact:** feet sink 1–3 cm, footprints behind the figure, rocks and wreckage partly buried with sand piled on
  the windward side.
- **Wind coherence:** cape, sand particles, haze drift and dune ripple orientation all agree on one direction.
- **Motion:** no foot slide, cape doesn't pass through the body or the backpack, camera eases in and out (no linear starts),
  horizon not tilting unless motivated.
- **Grade:** AgX, no clipped highlights outside the sun, blacks not crushed, palette held to 2–3 hues.
- **Clean frame:** no text, stamp, HUD, gizmos or overlays.
