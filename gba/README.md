# Picross GBA

Native Game Boy Advance port of Kurogrid / Picross.

## Build

Install devkitPro and its Game Boy Advance development package (`gba-dev`), then run:

```sh
cd gba
make
```

The build produces `gba/picross-gba.gba`, ready for a GBA emulator or flash cartridge.

## Controls

| Input | Action |
| --- | --- |
| D-pad | Move the cursor |
| A | Fill the selected cell |
| B | Mark the selected cell as empty |
| Start | Pause / resume |
| Select | Restart the current board |

## Current port status

- Native 240 × 160 GBA display (Mode 3).
- Button-controlled 10 × 10 Picross board and row/column clues.
- Forged-stone and bronze visual palette.
- SRAM-backed board state and progress counter.
- Title, pause and victory screens.

The GBA port is separate from the TypeScript/PWA application. The browser game remains unchanged.
