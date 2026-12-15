# Twin Lanterns — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/kai0x3/spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/kai0x3/spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

An entry for the make.fun bounty [Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400).

Four hand-painted scenes — a lantern workshop, a night market lane, an
observatory garden, and a harbour at dawn — each shown twice, side by side.
The twin quietly changed a handful of details: a lantern gone dark, a cat of
another colour, a missing steam curl, a gull looking the other way. Click
every place where the two pictures differ. Golden rings mark what you found
on both pictures, and the big counter in the middle always tells you how
many differences are still hiding.

## How to play

- **Mouse / touch:** click either picture where it differs from its twin.
- **Keyboard:** arrows or WASD steer the lantern reticle, **Tab** swaps
  picture, **Enter** marks a guess, **H** spends a hint, **R** restarts the
  scene, **1–4** jumps between scenes, **M** mutes.
- Three glowing hints per scene, streak bonuses for quick finds, and wrong
  clicks spill five seconds of lantern oil onto your clock.
- Finish a scene for up to three stars; clear all four for the campaign
  summary. Best with sound on — every find chimes a little higher.

## Run it

The game is plain static files with no build step and no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static file server and open `game/index.html` in
desktop Chrome. `main.ts` is the hand-in program: it copies `game/` and
`screenshots/` to the output directory and writes the judge's `dossier.json`
with the vendored make.fun library.

## Layout

- `game/index.html` — the page; `game/src/main.js` — engine, HUD, input
- `game/src/art.js` — the four scenes, each painted twice from one code path
  (original + twin) with its answer key of difference spots
- `game/src/audio.js` — synthesized WebAudio chimes, no audio files
- `screenshots/` — real mid-game renders of the game's own code
- `vendor/makefun-game.ts` — the kit library, copied unchanged

MIT licensed; see `LICENSE`.
