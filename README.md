# e2e4

> **e2e4** — see the sound, hear the design.

A Figma plugin where music shapes your design: chords become colors, tempo becomes motion.

- Pronunciation: "e-two e-four"
- Status: early exploration (v0.0)

## Concept

One **Song** (key / chord progression / BPM) is the single source of truth:

```
Song
 ├─ Color  : chords → color scales
 ├─ Motion : tempo  → duration / easing tokens
 ├─ Sound  : select a swatch on canvas, hear its chord
 └─ (later) Sequencer : play frames on the beat
```

## Roadmap

| Version | Scope |
|---|---|
| v0.0 | Spike: play a chord from the plugin UI, and on canvas selection change |
| v0.1 | Chord progression → swatches, audible on selection |
| v0.2 | BPM → motion tokens as Figma Variables |
| v0.3 | Sequencer |

## Name

`e2e4` is the opening move in chess, the open-string range of a guitar (E2–E4),
and a valid CSS color (`#e2e4`).
