# Lawnwatch

A tiny 3D isometric Plants vs. Zombies in a single HTML file. One house, one street, a 10×18 lawn that changes from a sunlit garden to a moonlit night lawn, an Ancient Egypt dig and a backyard pool; eleven zombie kinds (wrapped in linen for Egypt), gravestones and twenty-seven plants.

The source is now a **Vite + TypeScript + three.js** project with a **Vue 3 start menu**. The build still produces one self-contained `index.html` that runs from `file://` with no server, no network and no external assets.

## What is in it

- **A ten-lane, eighteen-column lawn** between a timber-framed house and a street. Every cell is a 2×2 grass square with the plant set in the middle.
- **A finite diorama tray:** the whole yard sits on a thick, layered slab of earth and rock with chamfered edges, surrounded by woods, meadow and a street.
- **Twenty-seven plants**, each with its own model and behaviour:
  - Day: peashooter (100), sunflower (50), wall-nut (50, 4000 HP), potato mine (25), iceberg lettuce (free), cherry bomb (150), repeater (200, two peas), snow pea (175), chomper (150, swallows a zombie whole).
  - Night: sun-shroom (25, grows into the big cap), puff-shroom (free), fume-shroom (75, sprays through screen doors), scaredy-shroom (25, ducks when a zombie is close), sweet potato (75, 4000 HP, pulls walkers into its lane), hypno-shroom (75, 60 HP, charms its eater), ice-shroom (75, freezes the lawn), doom-shroom (125, huge blast and crater), grave buster (25).
  - Egypt: Bonk Choy (150, punches either side within two cells), cabbage-pult (100), kernel-pult (100, butter stuns), melon-pult (300, splash), gatling pea (450, four peas one at a time).
  - Pool: lily pad (25, 300 HP, the only plant that can go on open water; other plants are planted on top of it), squash (50, leaps on a nearby zombie), three-peater (325, fires into three lanes) and tall-nut (125, 8000 HP). Zombies walking in the water lanes wear a swim ring.
- **Four seed pages:** `P1` day, `P2` mushrooms, `P3` Egypt, `P4` pool. All pages are always available; the level chooses which one opens, and `Tab` or the page chip cycles them.
- **Eleven zombies:** basic, conehead, buckethead, pole vaulter, torch, newspaper, screen-door, football, skeleton, dog-head (throws a bone that raises a grave) and necromancer (summons one to three undead from nearby graves).
- **Four lawns and a terrain break:** day → night → Egypt → pool. The whole diorama is torn into chunks, dropped into the dark and raised back with dust and shake. Egypt replaces grass with sand, woods with dunes, palms, cacti, pyramids, obelisks and braziers. The pool floods four lanes with tiled water, foam lane ropes and a stone coping.
- **A start menu:** Vue 3 overlay with the four lawns, best-wave records, a short briefing and a sound toggle. The game behind it stays paused until you enter.
- **Sun**, falling pickups and sunflower gifts. Click or tap a sun; an uncollected sun is picked up automatically after five seconds.
- **A free camera**, a shovel, a wave rail, best-wave tracking, synthesized audio and a miniature low-resolution dithered look.
- **A model studio:** `studio.html` reconstructs all 55 BDEngine item-display models from `pvzData.yml`.

## Architecture

The source is split by responsibility:

```
src/core/       math, RNG, config, palette, events, storage, shared types
src/sim/        state, targeting, combat, projectiles, spawn, systems/
src/content/    plants/<one file per plant>, zombies/<one file per zombie>, levels/
src/render/     three.js, procedural soup, world, models, views, icons, camera
src/ui/         canvas HUD, input highlight, Vue start menu
src/app/        boot, runtime, actions, game loop, menu state, test API
```

- **Simulation entities are plain data.** A `Plant` or `Zombie` never holds a three.js object. `src/sim` owns state and calls a small `FxPort`/audio port for effects.
- **Rendering is a view layer.** `render/views.ts` diffs the simulation arrays by id and creates/updates/disposes the meshes. Zombie attachments, shadows, plant head animation and HUD state all live on the view side.
- **Content is registered, not switched.** Each plant is one file exporting a `PlantDef` with numeric tuning plus a behaviour from `content/plants/behaviors.ts`. Each zombie is one file exporting a `ZombieDef` with health, speed, attachments and optional hooks. The core systems never mention a specific plant or zombie.
- **Dependencies point one way:** `core ← content/sim ← render/ui ← app`. `sim` never imports `render` or `ui`; `ui` talks to `sim` through `app/actions.ts`.
- **Tests use a stable surface:** `window.__pvz` exposes state, commands and a `view` accessor for mesh-level assertions.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the contracts and the “adding a plant/zombie” checklist.

## Run it

```bash
npm install
npm run build
# open index.html
```

Open `index.html` directly. Both `index.html` and `studio.html` work from `file://` with no server and no network.

For development:

```bash
npm run dev        # Vite dev server, opens game.html
npm run typecheck  # vue-tsc --noEmit
```

`index.html` is generated by `npm run build`; `game.html` is the Vite entry template. `python tools/build.py` now rebuilds only `studio.html` from the archived JavaScript sources in `legacy/src`.

## Controls

| Input | Action |
| --- | --- |
| Click or tap a seed card | Pick a plant |
| Click or tap a lawn tile | Plant it |
| Click or tap the shovel, then a plant | Dig the plant up (no refund) |
| `X` | Pick up / put down the shovel |
| Click or tap a sun | Collect it |
| `1` … `9` | Pick a seed card |
| Click the level chip | Break up the lawn and rebuild the next level |
| Click the page chip, or `Tab` | Cycle the seed pages |
| `Esc` | Drop the selected seed or shovel |
| Drag | Orbit the view (only while the look button is on) |
| `O` | Turn left-drag orbit on or off |
| Right-drag, middle-drag or `Shift`-drag | Pan the view |
| Wheel, trackpad pinch, or `+` `-` | Zoom toward the pointer |
| Pinch or two-finger drag | Zoom and pan on a touch screen |
| `W` `A` `S` `D` or the arrow keys | Pan the view |
| `Q`, `E` | Rotate the view |
| `F`, `0`, or the `F` button | Reset the view |
| `P` | Pause |
| `M` | Mute (remembered) |
| `R` | Restart the current level from a result panel |
| `N` | Move to the next level from a result panel |

## Adding content

A plant is one file:

```ts
// src/content/plants/bonk.ts
import type { PlantDef } from '../../core/types';
import { bonk } from './behaviors';

const def: PlantDef = {
  id: 'bonk', name: 'BONK CHOY', cost: 150, cd: 5, hp: 300,
  page: 2, model: 'bonk', kind: 'bonk',
  rate: .6, dmg: 30, reach: 4,
  behavior: bonk(),
};
export default def;
```

Then add it to `src/content/plants/index.ts` and to a page in `PLANT_PAGES`. The renderer finds its model through `model` (the BDEngine name map lives in `render/plant-models.ts`).

A zombie is one file exporting a `ZombieDef`; register it in `src/content/zombies/index.ts` and use it from a level `roster()`. Behaviours can implement `updateBefore`, `onBite`, `onArmorBreak` or `onDeath`; the shared walking, eating, freezing and death animation stay in `sim/systems/zombies.ts`.

## Tests

The Playwright suites drive the built `index.html`:

| Suite | Covers |
| --- | --- |
| `tools/test_interact.py` | Clicking seeds/tiles, suns, orbit, zoom, reset |
| `tools/test_roster.py` | Every plant and zombie, combat, waves, shovel, mobile layout |
| `tools/test_night.py` | Night lawn, mushrooms, graves, screen doors, terrain swap |
| `tools/test_more.py` | Graves, football, hypno, doom, ice, summons, mobile pages |
| `tools/test_egypt.py` | Egypt lawn, mummy skins, pults, butter, melon, gatling burst |
| `tools/test_pool.py` | Pool world, water planting, lily pads and riders, swim rings, squash/three-peater/tall-nut, roster |
| `tools/test_studio.py` | Studio model archive |

Bare URLs open the game with the start menu; tests use `#nomenu` (or `#night` / `#egypt` / `#pool`, which already skip it) so the HUD is immediately interactive.

```bash
python tools/test_egypt.py
```

## Layout

| Path | Contents |
| --- | --- |
| `index.html` | The built single-file game (generated) |
| `game.html` | Vite entry template |
| `studio.html` | The built model archive / viewer |
| `src/core/` | Math, RNG, config, palette, events, storage, shared types |
| `src/sim/` | State, targeting, combat, projectiles, spawn, systems |
| `src/content/plants/` | One file per plant, behaviours, registry |
| `src/content/zombies/` | One file per zombie, roster and registry |
| `src/content/levels/` | Day, night, Egypt and pool definitions |
| `src/render/` | Renderer/post, procedural geometry, world, models, views, icons |
| `src/ui/` | Canvas HUD, input highlight, Vue start menu |
| `src/app/` | Boot, runtime wiring, actions, game loop, test API |
| `legacy/src/` | Archived pre-TypeScript JavaScript (reference + studio build) |
| `pvzData.yml` | Bukkit / BDEngine item-display export |
| `tools/build.py` | Builds `studio.html` only |
| `tools/publish.mjs` | Copies the Vite build to `index.html` |
| `tools/mc_models.py` | YAML → model data / atlas converter (network once) |

## URL flags

- `index.html#night` — open directly on the night lawn
- `index.html#egypt` — open directly on the desert lawn
- `index.html#pool` — open directly on the backyard pool
- `index.html#ff=20` — fast-forward twenty seconds before the first frame
- `index.html#classic` — keep the older procedural peashooter and sunflower
- `index.html#nomenu` — skip the start menu (used by automated tests)

## License

[MIT](LICENSE). The build includes [three.js](https://threejs.org) r170, also MIT ([notice](vendor/LICENSE-three.txt)).
