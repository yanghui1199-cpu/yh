# 8-Bit Snake

A crisp, zero-dependency retro 8-bit Snake arcade game built with plain HTML5 Canvas, CSS, and the Web Audio API. Works completely offline with no build step or external assets.

## How to Run

### Option 1: Open directly in your browser
Double-click `index.html` (or open it via `file://` in any modern browser).

### Option 2: Run a local HTTP server
From inside the `snake-8bit/` directory:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in your browser.

## Controls

| Action | Keyboard | On-Screen |
| --- | --- | --- |
| Move Up / Down / Left / Right | Arrow keys or `W` `A` `S` `D` | 8-Bit D-Pad |
| Start / Restart Game | `Space` or `Enter` | `START GAME` button |
| Pause / Resume | `P` | `PAUSE` button |
| Mute / Unmute Chiptune SFX | `M` | `SFX: ON` button |

## Features

- **Authentic 8-Bit CRT Cabinet UI**: Dark arcade bezel, stepped pixel borders, subtle non-blocking CRT scanlines, and pixelated `400x400` canvas rendering (`20x20` grid).
- **Responsive Arcade Gameplay**: 2-step directional input buffer prevents accidental 180-degree self-collisions on rapid key presses.
- **Scoring & Progression**:
  - `+10` points per apple.
  - Timed golden bonus berries worth `+30` points.
  - Speed increases every 5 apples across 9 levels (`LV 01`–`LV 09`).
  - High score saved automatically in `localStorage`.
- **Web Audio Chiptune Synthesizer**: Pure synthesized 8-bit sound effects for start, eating apples, bonus chimes, level-up fanfares, and game over — with instant mute toggle.

## Project Files

- `index.html` — Arcade cabinet layout, HUD, CRT canvas frame, overlay, and controls.
- `style.css` — Retro 8-bit pixel styling, CRT scanline overlay, and responsive layout.
- `audio.js` — Web Audio API chiptune synthesizer (`window.SnakeAudio`).
- `game.js` — Core Snake game loop, collision logic, canvas renderer, and input handling (`window.SnakeGame`).
