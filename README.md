# KEBUN SENJA — Twilight Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Wanxt27/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Wanxt27/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete original gardening game for the make.fun competition
**best-gardening-game-20261201-2200** ("Make the best gardening game",
$100 pot, top 50 share it). It runs in a desktop browser from static
files, with no network requests, no libraries and no build step.

## The game

Tend a small hillside garden at golden-hour dusk through four seasons —
**Semi, Panas, Gugur, Dingin** — each five in-game days. Plant seeds,
water the beds, harvest ripe crops, earn coins, buy more seeds, and finish
the last season with a Harvest Festival score.

- **12 soil beds** (4×3) with visible growth stages: seed mound → sprout →
  leafy → budding → mature (glowing, ready). Watered soil is dark and
  damp; a dry bed cracks and shows a thirsty mark.
- **4 original crops** — Wortel Senja (carrot, 2 days), Tomat Jingga
  (tomato, 3 days), Labu Raksasa (pumpkin, 4 days), Bunga Matahari
  (sunflower, 3 days) — each with distinct hand-drawn art at every stage.
  A rare golden crop (1 in 12) pays 5×.
- **Season calendar** on screen (top bar) with a day counter and sun dial;
  crops grow at different speeds per season — winter is slow.
- **Inventory in the HUD**: seed pouch with counts, harvest basket with
  counts, coins, and a seed shop (B) that sells seeds.
- **Feel**: planting puffs, watering droplets and sparkles, coin bursts
  and "+N" popups on harvest, a day-end summary (harvested, coins earned,
  beds grown, beds left thirsty), and a festival score screen.
- **Sound**: WebAudio synthesized only — plant thup, water trickle,
  harvest chime that rises with the combo, day-end jingle, season
  fanfare. No audio files.
- **Art**: everything drawn in code (canvas shapes and gradients) —
  warm dusk sky, fireflies, wooden fence, farmhouse silhouette.

## How to play

| Key / mouse | Action |
| --- | --- |
| WASD / arrow keys, or click a bed | Walk the gardener |
| 1–4, or click the seed pouch | Select a seed |
| Enter / P, or click empty ground | Plant the selected seed |
| Space, or click the bed you stand on | Water the bed |
| E, or click a mature bed | Harvest |
| B | Seed shop (1–4 or click to buy) |
| N | End the day (shows the summary) |
| M | Mute |
| R (on the festival screen) | Start a new garden |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Staged screenshots (real renders of the game code, fixed seed):

- `?shot=title` — title screen, empty beds, seed pouch, Semi Day 1
- `?shot=play` — mid-play, crops at several stages, watering in progress
- `?shot=harvest` — mature glowing crops, full basket, high coins
- `?shot=season` — season turning to Gugur, day summary panel

`?selftest=1` runs the built-in rule checks (plant / water / grow /
harvest / shop / calendar / golden chance) and reports pass/fail in the
page.

## Structure

- `game/index.html` — the page, loads `src/main.js` as an ES module
- `game/src/config.js` — crops, seasons, palette, bed layout
- `game/src/state.js` — game rules (pure logic: plant, water, harvest,
  day and season advance, particles)
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio effects
- `game/src/shots.js` — staged screenshot setups + self-test
- `game/src/main.js` — bootstrap and game loop
- `vendor/makefun-game.ts` — the kit's vendored library, unchanged
- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`
- `screenshots/` — 4 real renders of the game (first by name is the cover)

## License

MIT — see `LICENSE`.
