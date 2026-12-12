# E2E4

> See the sound, hear the design.

A Figma plugin where music shapes color. Type a chord progression (or roll the dice),
play it, shape the tone, and export the colors you like to the canvas as swatches.

- Pronunciation: "e-two e-four"
- Status: v1.0

## How it works

- **Root → hue.** Roots sit on the circle of fifths, 30° apart, so related keys get
  neighbouring colors.
- **Chord family → saturation and lightness.** Major, minor, sevenths, diminished and
  so on each have their own tone.
- **CUT / RES → the whole palette.** Cutoff sets brightness, resonance sets vividness.
  The hue never moves; 50/50 leaves the palette untouched.
- **Sound only:** the voice (Soft / Pad / Bell), SPACE (reverb + a tempo-synced echo)
  and the tempo change what you hear, never the colors.
- **Create swatches** writes one rounded rectangle per chord into a frame on the
  canvas. Each swatch keeps its chord as plugin data.

The plugin makes no network requests (`networkAccess: none`) and stores only the
interface language on your device.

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
  code.ts          # sandbox: creates the swatch frame on the canvas
  shared/          # pure logic, unit-tested (no Figma, no DOM)
    parse.ts       #   "Am7" -> { root: 9, quality: 'm7' }
    color.ts       #   circle of fifths -> hue, chord family -> tone
    tone.ts        #   CUT / RES -> filter values and the palette bend
    space.ts       #   SPACE -> reverb / echo mix
    tempo.ts       #   BPM -> step length
    i18n.ts        #   English / Japanese text
  ui/              # panel: input, knobs, monitor, pads, guide, Web Audio synth
    audio.ts       #   filter -> dry / reverb / echo -> limiter
    voices.ts      #   the three voices
```

## Name

`E2E4` is the opening move in chess, the open-string range of a guitar (E2–E4),
and, with a `#`, a valid CSS color (`#E2E4`).

## License

MIT
