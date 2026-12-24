# Emberfall Vale — Lantern Courier

![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/saya62543-pixel/open-world-01/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/saya62543-pixel/open-world-01/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A complete, original open-world game for the [make.fun bounty "Make the best open world game"](https://make.fun/bounty/best-open-world-game-20261224-0000). It runs offline in a desktop browser from static files — no network requests, no build step, no libraries: all art is drawn in code on a canvas and all music and sound are synthesized with WebAudio.

## The game

You are the **Lantern Courier** of Emberfall Vale, a 3400×2500 open world you can cross however you like: on foot, by horse cart, by brass bicycle, or by sailboat down the winding river. Eight named landmarks — Emberfall Village, the Old Windmill, Pinewood Camp, Riverbend Dock, the Mist Lake Shrine, Coral Beach, the Stone Arch and snowy Sunspire Peak — are joined by dirt roads across meadows, pine forest, crop fields, hills, a river with a plank bridge, a misty lake and a palm beach.

- **A six-quest lantern chain.** Carry ember, pine-resin, river, moon, summit and dawn lanterns from landmark to landmark. The quest panel names the task and giver, a dashed route is drawn both in the world and on the big minimap, and a pulsing marker and distance readout point the way.
- **Vehicles that change how you travel.** Press **E** beside the horse cart, bicycle or sailboat to ride; **E** again to step off (ashore, for the boat). The boat crosses river and lake, wheels stay on land, and swimming is slow and cold.
- **People and hazards.** Six named vale folk hold conversations (**E** to talk). Bee swarms chase and sting, sprinting drains stamina, apples heal (**Q** to eat), coins glint along the old roads, and lit landmark lanterns restore health.
- **A living vale.** A four-minute day/night cycle with dawn and dusk light, passing rain, chimney smoke, a turning windmill, campfire and beacon glow, procedurally generated trees, flowers and fields — plus a compass, clock, health/stamina/inventory HUD, title, pause, win and game-over screens, restart, and progress saved in `localStorage`.

**Controls:** WASD / arrow keys / click-to-move to explore, Shift to sprint, E to talk, ride and deliver, Q to eat an apple, P/Esc to pause, M for music, R to restart after an ending.

## Run it

Serve `game/` with any static server and open `index.html`, or from the repo root:

```
node serve.ts   # http://localhost:8080
```

Hand-in (writes `dossier.json` beside copies of `game/` and `screenshots/`):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/src/` — `config.js` (landmarks, quests, roads, people), `world.js` (deterministic geography, biomes, routes), `render.js` (terrain, landmarks, characters, vehicles, HUD, minimap, screens), `main.js` (state, input, quest and vehicle logic), `audio.js` (procedural music and effects), `shots.js` (deterministic screenshot poses)
- `main.ts` — hands the game in; `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game: the village road and cart, a village conversation, sailing the river, the lit Sunspire summit
