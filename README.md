# e2e4

> **e2e4** — see the sound, hear the design.

A Figma plugin where music shapes your design: chords become colors, tempo becomes motion.

- Pronunciation: "e-two e-four"
- Status: v0.1 (chord progression → swatches, audible on selection)

## Concept

One **Song** (key / chord progression / BPM) is the single source of truth:

```
Song
 ├─ Color  : chords → color scales
 ├─ Motion : tempo  → duration / easing tokens
 ├─ Sound  : select a swatch on canvas, hear its chord
 └─ (later) Sequencer : play frames on the beat
```

## Develop

```bash
npm install
npm run build      # or: npm run dev (watch)
npm test           # unit tests for the pure music/color logic
npm run typecheck
```

Then in Figma desktop: **Plugins → Development → Import plugin from manifest…** and pick `manifest.json`.

```
src/
  code.ts          # sandbox: creates swatches, turns selection into "play" messages
  shared/          # pure logic, unit-tested (no Figma, no DOM)
    parse.ts       #   "Am7" -> { root: 9, quality: 'm7' }
    color.ts       #   circle of fifths -> hue, chord family -> tone
    notes.ts       #   chord -> MIDI notes (bass in the E2 octave)
    messages.ts    #   UI <-> sandbox message types
  ui/              # panel: progression input, color preview, Web Audio synth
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
