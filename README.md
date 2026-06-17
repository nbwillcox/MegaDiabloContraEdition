# Mega Diablo: Contra Edition Max — Highlander Fields

A run-and-gun, top-down shooter that runs entirely in your browser. Fight a robot legion
across the Highlander Fields, raid five themed sub-dungeons, power up five weapons, and
take down a chain of mini-bosses on your way to Highlander Prime — with a hidden true-final
superboss for anyone who clears **100%**.

No installs, no accounts, no servers. It's a single HTML file and three scripts — open it
and play.

![gameplay](docs/screenshot.png)
<!-- Drop a screenshot at docs/screenshot.png (or update this path). Or record a short GIF. -->

## Play

**Online:** once GitHub Pages is enabled for this repo, play at
`https://<your-username>.github.io/<repo-name>/`

**Locally:** clone or download, then either
- open `index.html` directly in any modern browser, **or**
- serve the folder (avoids any browser file restrictions):
  ```bash
  python -m http.server 8377
  # then visit http://localhost:8377
  ```

## Controls

| Action | Keys |
|--------|------|
| Move | `W A S D` or arrow keys |
| Aim | Mouse |
| Fire | Left mouse (hold to autofire; hold on the M-Buster to charge a shot) |
| Dash | Right mouse or `Shift` |
| Switch weapon | `1`–`5`, or cycle with `Q` / `E` |
| Toggle map | `Tab` |
| Pause | `P` or `Esc` |
| Mute | `M` |

## Features

- **5 weapons** (M-Buster, Spread, Pulse Laser, Seeker Missiles, Wave Cannon), each with a
  permanent upgrade hidden in its matching dungeon.
- **5 themed sub-dungeons** behind black-hole portals, each with its own chiptune track.
- A gauntlet of set-pieces: foundries, power pylons, the Iron Gate, a moving convoy chase,
  an airstrike gunship, a siege crawler, and environmental hazards (minefields, laser fences,
  spreading grass fire, dynamic weather).
- A **branching path**, friendly survivor outposts, checkpoints, combo scoring, and three
  difficulty levels.
- A **secret 100%-completion true ending** vs. the World-Breaker, Omega Prime.
- Original 8-bit chiptune soundtrack and hand-built pixel art — **all generated in code**,
  no asset files.

## Tech

Plain HTML5 Canvas + JavaScript and the Web Audio API. **Zero dependencies, no build step,
fully offline** — nothing is fetched over the network at runtime. Sprites are drawn
procedurally (`sprites.js`) and all music/SFX are synthesized live (`audio.js`).

| File | Role |
|------|------|
| `index.html` | Page shell + canvas |
| `game.js` | Game loop, world, enemies, set-pieces, HUD |
| `sprites.js` | Procedural pixel-art sprites |
| `audio.js` | Chiptune sequencer + sound effects |

Progress is limited to a single local high-score / settings entry stored in your browser's
`localStorage` — no data ever leaves your machine.

## License

[MIT](LICENSE) © 2026 Nicholas Willcox — free to play, fork, and share.
