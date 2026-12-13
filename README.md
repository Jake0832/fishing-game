# The Gilded Creel — One Day of Fishing

[![competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Jake0832/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Jake0832/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Bounty: https://make.fun/bounty/best-fishing-game-20261213-1200

One lake, one day. From dawn (06:00) to dusk (18:00) you fish three spots —
Reed Shallows, Pine Dock and the Lantern Deep — while the sky, weather and
feeding hours change around you. Fourteen species live in the lake, from
Silver Minnows to the legendary Moonfish and Grandfather Levi, and each one
has a home depth, a favourite spot, hours it feeds and weather it loves.

## How to play

- **Hold SPACE** to charge a cast, **release** in the gold band to land the
  bobber in the spot's sweet water (short casts fish shallow, long casts deep).
- Watch the bobber: nibbles tease first, then it plunges with a **!** —
  **tap SPACE** in the window to hook (dead-on timing is a PERFECT HOOK).
- The reel duel: **hold** to wind the fish in, **release** when it flashes
  and surges. Tension in the red snaps the line; a slack line shakes the
  hook free. Reading the fish beats mashing.
- **1 / 2 / 3** change fishing spot, **Q** swaps bait (Worm / Spinner /
  Glow Jig), **S** opens the tackle shop to upgrade rod, line and lure
  with the coins your catch earns.
- A daily quest, a fish dex, combos and a dusk weigh-in rank (D to S)
  round out the day. Mouse works too: press, hold and release.

Everything is hand-drawn on one canvas — no libraries, no network, no assets.
Append `?seed=42` to replay the same day.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/*.js` split by job:
  fish data, cast, reel duel, lake, state, render, hud)
- `screenshots/` — four real renders, cover first
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to the
  output and writes `dossier.json` with the vendored make.fun library

MIT licensed.
