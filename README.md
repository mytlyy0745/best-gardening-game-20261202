# best-gardening-game-20261202

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/mytlyy0745/best-gardening-game-20261202/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/mytlyy0745/best-gardening-game-20261202/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Verdant Vale — a tiny gardening game for make.fun's **best-gardening-game-20261201-2200**
("Make the best gardening game"). Restore Grandma Rose's overgrown garden in
28 days — till, plant, water and harvest through spring, summer, autumn and
winter — and earn **2200 coins by the Harvest Festival on Day 28** to win the
Golden Trowel.

## Run it

Serve the game locally and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` from any static HTTP server. No build step, no
network requests, no external assets: all art is drawn in code with canvas
primitives and all sound is synthesised with WebAudio.

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

## How to play

## Controls

| Input | Action |
|---|---|
| Click a bed | Use the selected tool on that bed |
| Hover a bed | Tooltip: crop, stage, days left, water status |
| Keys **1–4** / click the belt | Hoe / watering can / seed packet / harvest basket |
| **R** or click the pond | Refill the watering can (free, instant) |
| **Space / Enter** or End Day button | End the day — crops grow overnight |
| **B** or Shop button | Open / close the seed shop |
| **Esc** | Close any open panel |
| **M** | Mute / unmute |
| **P** | Pause |
| **H** | Help card |
| Arrow keys + **Enter** | Move the bed cursor, use the tool (keyboard-only play) |
| **Tab** | Cycle tools |

## The game

- **24 beds (4×6).** Hoe to till, plant a seed, water it, harvest when ripe
  (gold ring). Watered soil stays wet into the next morning; rain waters
  everything for free. Cloudy days are gentle — a dry bed's dry-day counter
  does not advance.
- **12 crops, 3 per season.** Crops planted in their own season grow at
  normal speed and earn a season bonus when harvested in-season; planted
  out of season they take +2 days and earn no bonus. Lettuce is fast cash;
  the Golden Turnip is slow and rich. Strawberry regrows once.
- **Economy.** Harvested crops sell automatically at the market overnight.
  Three daily orders pay ~1.5× — fill them from your harvest inventory.
  The watering can holds 8 beds per fill; refill at the pond.
- **Weather.** Sunny, cloudy or rainy, rolled each night. Rain is always
  good news.
- **Critters.** Bees, butterflies, and Miso the cat asleep on the fence
  (click her).

## Screenshots

The four staged screenshots in `screenshots/` are real renders of the game,
staged by `game/src/shots.js` (`?shot=cover|summer|harvest|festival&seed=1`):

1. `1-cover.jpg` — Spring Day 2: growing lettuce, sprouts and seed mounds
   across all 24 beds, gardener mid-pour.
2. `2-summer.jpg` — Summer Day 11: mature tomatoes, growing corn and
   sunflowers, one withered bed, can at 5/8.
3. `3-harvest.jpg` — Autumn Day 21: mature pumpkins, apples and potatoes
   (all planted on calendar-honest days), gardener with the harvest basket,
   orders to fill.
4. `4-festival.jpg` — Day 28 Harvest Festival results: 2461 / 2200 coins,
   Golden Trowel awarded. The ledger is from a real full-game autopilot run
   under the game's own rules — nothing staged.

## Source layout

```
game/
  index.html        — canvas 1280×720, script tag, title
  src/
    config.js       — all numbers: crop table, seasons, prices, layout
    random.js       — seeded RNG (mulberry32) for deterministic shots
    world.js        — game state + rules (beds, growth, economy, days)
    sprites.js      — canvas drawing: 12 crops × 4 stages, gardener, cat
    render.js       — full frame: garden, HUD, calendar, panels, screens
    input.js        — mouse + keyboard
    shots.js        — the 4 staged screenshot scenes
    audio.js        — pure-WebAudio music + SFX (no audio files)
    main.js         — boot, game loop, screens, ?shot= & ?seed=
main.ts             — entrypoint: copies game/ + screenshots/ to /output,
                      writes dossier.json via vendor/makefun-game.ts
serve.ts            — tiny static server for local play-testing
shots.json          — the 4 shots with their ?shot= & seed queries
```

## Credits

Made by Li (@mytlyy0745) with Muse. Original art, music and names — no
assets copied from anywhere. MIT licensed (see LICENSE).
