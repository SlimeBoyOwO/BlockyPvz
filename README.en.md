<div align="center">

<img src="docs/pics/logo.png" width="720" alt="Plants vs. Zombies Blocky" />

[![Vue 3](https://img.shields.io/badge/Vue-3-42b883?style=flat-square&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-r170-111111?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](https://github.com/SlimeBoyOwO/BlockyPvz/pulls)

**Plants vs. Zombies Blocky — a 3D tower defence garden built out of voxel blocks**

One house, one 10×18 lawn, and nine worlds rising one after another inside a single HTML file.

[🌱 About](#-about) · [✨ Features](#-features) · [📸 Screenshots](#-screenshots) · [🚀 Quick Start](#-quick-start) · [🌐 简体中文](README.md)

</div>

---

## 🌱 About

**Plants vs. Zombies Blocky** is a voxel-style 3D tower defence game made as a tribute to *Plants vs. Zombies*. The garden, plants, zombies and scenery are all modelled from blocks, presented as a miniature 3D diorama on a 10×18 lawn with a free camera.

The game is built with **Vite + TypeScript + three.js**, the main menu and almanac use **Vue 3**, and every sound is synthesised live with **Web Audio**. The build output is a self-contained `index.html`: double-click it and it runs from `file://`, with no server, no network and no external assets.

The current version ships **9 worlds, 51 plants and 43 zombie / summon types**, four difficulty levels, Chinese/English UI, a sandbox mode, an almanac and touch controls for mobile.

---

## ✨ Features

1. 🌱 **A voxel block garden**: a 10-row × 18-column lawn sits on a floating layered slab. Plants, zombies, the house, fences, trees and ponds are all built in blocky style, with separate models for zombie armour and accessories.
2. 🗺️ **Nine worlds**: Day, Night, Egypt, Pool, Harbor, West, Night Pool, Roof and Music City. Switching worlds tears the diorama apart, drops it into the dark and raises the next terrain with dust and shake.
3. 🌻 **51 plants across 8 seed pages**: peashooters, pults, mushrooms, chompers, spikes and torches, plus world-specific plants such as the West cart plants, Harbor coconut cannon, Night Pool plantern / blover / magnet-shroom, and Roof flower pot / umbrella leaf / garlic.
4. 🧟 **43 zombie and summon types**: coneheads, buckets, pole vaulters, newspaper and screen-door zombies, dancers, necromancers and pharaohs; pirates, gull riders, barrels, imp cannons and giants; pianists, miners, gunslingers and bulls; balloons, jesters, knights and jousters; ladders, bungee jumpers, basketball carts and umbrella gentlemen.
5. 🌊 **Every map adds a new rule**: pool lanes only accept lily pads or aquatic plants; Harbor has plantable decks and open sea you cannot plant on; West requires dragging minecarts along rails to change lanes; Roof plants must sit in flower pots and flat shots break on the slope; Music City is a neon dance floor at night.
6. 🎚️ **Four difficulties and budgeted waves**: Normal / Advanced / Hard / Lunatic use 1 / 1.5 / 2 / 2.5× budgets. Waves draw from each world's unlock table so new zombies appear on cue, and can trigger special formations (like cross-lane sandstone slab walls) and special events (zombie sports day, sandstorm, pool party, air raid and more).
7. 🧪 **Sandbox mode**: toggle it from the top-right of the main menu to unlock Next Wave, infinite sun, no cooldown and free seed-page switching inside a level. Normal play uses the world's default page.
8. 📖 **Almanac**: separate plant and zombie tabs with live 3D model previews, sun cost, cooldown, health, armour, threat budget and recommended counter plants.
9. 🌐 **Bilingual UI**: Chinese by default, with one-click switching in the menu and HUD that remembers your choice; `#lang=en` / `#lang=zh` override it temporarily.
10. 🎵 **Live synthesised audio**: planting, shots, explosions, bites and bells are all synthesised with Web Audio. Day levels have a progressive soundtrack, the West pianist plays a real saloon piano, and clowns carry their own music-box tune.
11. 🎥 **Free camera and mobile support**: zoom, pan, orbit (locked by default; press `O` or the Look button to unlock), fullscreen and reset. Touch screens get pinch zoom, drag pan and a landscape hint; you can still plant, dig and collect sun while paused.
12. 💾 **Single-file offline build**: `index.html` inlines all scripts, styles, textures and model data. Best waves, language and mute settings are stored in `localStorage`.

---

## 🗺️ Worlds

| World | Waves | Default page | Highlights |
| ----- | ----- | ------------ | ---------- |
| DAY | 10 | P1 Day | Sunlit lawn, basic / cone / bucket / pole / torch zombies |
| NIGHT | 10 | P2 Mushrooms | Gravestones and night lighting; newspaper, screen door, dancers, football |
| EGYPT | 10 | P3 Egypt | Sand, pyramids, jackals, necromancers, sun thieves, pharaohs and sandstone slabs |
| POOL | 15 | P4 Pool | Four water lanes; divers, dolphin riders, ice crawlers and giants |
| HARBOR | 15 | P5 Harbor | Two decks and six boarding lanes; pirates, gulls, rolling barrels, imp cannons and giants |
| WEST | 15 | P6 West | Railway carts switch plant lanes; chicken farmers, pianists, miners, gunslingers and bulls |
| NIGHT POOL | 15 | P7 Night Pool | Moonlit pool and fog; balloons, jesters, pogo riders, knights and jousters |
| ROOF | 20 | P8 Roof | Steep tiled roof and flower pots; ladders, bungee jumpers, basketball carts and umbrella gentlemen |
| MUSIC CITY | 15 | P1 Day | Neon dance floor at night; dancers and football players close the show |

---

## 📸 Screenshots

<table width="100%">
  <tr>
    <td align="center" width="50%">
      <img src="docs/pics/menu.png" width="100%" style="border-radius: 8px;" alt="Main menu" />
      <h4>🏠 Main menu: nine worlds, difficulty, sandbox and almanac</h4>
    </td>
    <td align="center" width="50%">
      <img src="docs/pics/gameplay.png" width="100%" style="border-radius: 8px;" alt="Day level" />
      <h4>🌻 Day lawn: plant, collect sun and hold the line</h4>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/pics/world-egypt.png" width="100%" style="border-radius: 8px;" alt="Egypt world" />
      <h4>🏜️ Egypt: sand, pyramids and mummies</h4>
    </td>
    <td align="center" width="50%">
      <img src="docs/pics/world-harbor.png" width="100%" style="border-radius: 8px;" alt="Harbor world" />
      <h4>🏴‍☠️ Harbor: two decks and boarding parties</h4>
    </td>
  </tr>
</table>

---

## 🚀 Quick Start

### 🎮 Play

- **Online demo**: [https://slimeboyowo.github.io/BlockyPvz/](https://slimeboyowo.github.io/BlockyPvz/) (deployed by GitHub Pages)
- **Offline**: download `index.html` from the repository root and open it in any modern browser.

### 🔧 Development

> [!NOTE]
> Requires **Node.js 18+** (20 or newer recommended) and npm. The project is fully front-end: no backend, no API keys.

```bash
git clone https://github.com/SlimeBoyOwO/BlockyPvz.git
cd BlockyPvz
npm install

npm run dev        # Vite dev server, open /game.html
npm run typecheck  # vue-tsc --noEmit
npm run build      # single-file build, copied to index.html
npm run preview    # preview dist at /game.html
```

`index.html` is generated by `npm run build`; do not edit it directly. `game.html` is the Vite entry template.

### 🧱 Models and Studio (optional)

Model data is pre-built and committed. You only need to regenerate it after editing `pvzData.yml` or model mappings such as `src/render/plant-models.ts`:

```bash
python -m pip install pillow pyyaml   # when dependencies are missing
python -I tools/mc_models.py          # rebuild model data and textures
npm run build                         # rebuild the game
python tools/build.py                 # rebuild studio.html only
```

`studio.html` reconstructs the BDEngine item-display models and works offline.

---

## ⌨️ Controls

| Input | Action |
| ----- | ------ |
| Click / tap a seed card, then a tile | Pick and plant |
| `1` `2` `3` `4`, `Q` `W` `E` `R`, `A` `S` `D` `F`, `Z` `X` `C` `V`, `G` | Select a plant in the deck in order |
| Click the shovel button or press `B`, then a plant | Dig it up (no sun refund) |
| Click / tap a sun | Collect it; uncollected sun is collected automatically after 5 seconds |
| Right-click | Cancel the selected seed or shovel |
| `Esc` or `P` | Pause / resume (planting, digging and sun collection stay available) |
| `Tab` or click the page chip | Switch seed pages in sandbox mode only |
| `M` | Mute / unmute (remembered) |
| `O` or the Look button | Toggle free camera (drag to orbit, wheel to zoom) |
| Drag / two-finger drag & pinch | Orbit when Look is on; pinch zoom; right-drag, middle-drag or `Shift`-drag to pan |
| `W` `A` `S` `D` or arrow keys | Pan the camera |
| `+` / `-`, `[` / `]`, `0` | Zoom, rotate, reset the view |
| Click the level chip | Play the terrain-break transition into the next world |
| `R` / `N` (result panel) | Restart the level / go to the next world |
| HUD toolbar | Pause, fullscreen, zoom, look, next wave, infinite sun, no cooldown, music, language |

### URL flags

Passed through the hash; join multiple flags with `&`, e.g. `index.html#harbor&sandbox&lang=en`:

| Flag | Effect |
| ---- | ------ |
| `#nomenu` | Skip the main menu (used by automated tests) |
| `#night` / `#egypt` / `#pool` / `#harbor` / `#west` / `#poolnight` / `#roof` / `#music` | Open directly in that world and skip the menu |
| `#sandbox` | Start with sandbox mode enabled |
| `#lang=en` / `#lang=zh` | Force English / Chinese for this session |
| `#ff=20` | Fast-forward 20 seconds before the first frame |
| `#classic` | Use the early procedural peashooter and sunflower models |

---

## 🧩 Adding Content

The project is split by responsibility; adding content is mostly “one file + register”:

- **New plant**: export a `PlantDef` from a new file in `src/content/plants/`, register it in `PLANT` and `PLANT_PAGES` in `src/content/plants/index.ts`, then map its model in `src/render/plant-models.ts`.
- **New zombie**: export a `ZombieDef` in `src/content/zombies/`, register it in `src/content/zombies/index.ts`, add its unlock wave in `src/content/zombies/roster.ts` and its cost in `src/sim/systems/waves.ts`.
- **New world**: define a `LevelDef` in `src/content/levels/`, register it in `levels/index.ts`, `core/config.ts`, `render/world.ts`, the menu cards and `core/hash.ts`.
- **New copy**: all UI strings live in `src/content/text.ts`; add both Chinese and English entries.

Example plant definition (`src/content/plants/pea.ts`):

```ts
import type { PlantDef } from '../../core/types';
import { shooter } from './behaviors';

const def: PlantDef = {
  id: 'pea',
  name: 'PEASHOOTER',
  cost: 100,
  cd: 5,        // seed cooldown in seconds
  hp: 300,
  page: 0,      // seed-page metadata
  model: 'pea',
  kind: 'shoot',
  rate: 1.45,   // attack interval in seconds
  dmg: 20,
  shots: 1,
  behavior: shooter(),
};

export default def;
```

See [ARCHITECTURE.md](ARCHITECTURE.md) and [CLAUDE.md](CLAUDE.md) for the full contracts, model pipeline and behaviour hooks.

---

## 🧪 Tests

Browser tests use Python Playwright against the built `index.html`, so run `npm run build` after changing source. Some asset tools also need Pillow and PyYAML:

```bash
python -m pip install playwright pillow pyyaml
python -m playwright install chromium

python tools/test_i18n.py          # language switching, persistence, almanac and HUD copy
python tools/test_sandbox.py       # sandbox mode, infinite sun, no cooldown, next wave, pages
python tools/test_wave_mix.py      # nine worlds, four difficulties, pools and wave budgets
python tools/test_west.py          # West entry, hotkeys, plants and special zombies
python tools/test_west_carts.py    # cart dragging, rails, lane moves, gunslinger volley
python tools/test_harbor_units.py  # pirates, barrels, giants, imp cannons and real clicks
python tools/test_pool_enemies.py  # pool enemies, ice trails, thrown imps and more
python tools/test_world_units.py   # day roster, dancers, sun thieves, pool plants and more
python tools/test_poolnight.py     # Night Pool 15 waves, seven new plants, five new zombies
python tools/test_roof.py          # Roof level, flower pots, umbrellas and basketball carts
```

Older suites (`test_interact.py`, `test_roster.py`, `test_night.py`, `test_more.py`, `test_egypt.py`, `test_pool.py`, `test_studio.py`, etc.) remain in the repository; some assertions may still assume older layouts or balance, so check whether the assertion matches current requirements before treating a failure as a regression.

---

## 📁 Project Structure

```
.
├─ index.html                 # Built single-file game (generated by npm run build)
├─ game.html                  # Vite entry template
├─ studio.html                # Model viewer (generated by tools/build.py)
├─ docs/pics/                 # README screenshots and logo
├─ src/
│  ├─ core/                   # Math, RNG, config, palette, events, storage, shared types
│  ├─ sim/                    # Shared state G, targeting, combat, projectiles, spawn, systems
│  ├─ content/                # Plant / zombie / level definitions, almanac copy, unlocks
│  ├─ render/                 # three.js scene, procedural models, entity views, icons, camera, FX
│  ├─ ui/                     # Canvas HUD, cell highlight, Vue main menu and almanac
│  ├─ app/                    # Boot, runtime wiring, actions, loop, menu state, test API
│  └─ platform/               # Web Audio SFX, day music, West piano and music box
├─ legacy/src/                # Archived early JavaScript (reference and studio build source)
├─ models/  &  pvzData.yml    # BDEngine / Minecraft item model sources
├─ tools/                     # Build scripts, model converters and Playwright tests
├─ vendor/                    # three.js license and standalone build
└─ LICENSE                    # MIT
```

Architecture rules: simulation entities are plain objects and never import rendering or UI; `render/views.ts` syncs meshes by entity ID; dependencies point `core ← content/sim ← render/ui ← app`; tests drive the game through `window.__pvz`.

---

## 🔗 Credits and Inspiration

- **Plants vs. Zombies**: the gameplay inspiration; this is a tribute re-imagined with blocks and Three.js.
- **[Three.js](https://threejs.org/)**, **[Vue 3](https://vuejs.org/)**, **[Vite](https://vite.dev/)**, **[TypeScript](https://www.typescriptlang.org/)**: 3D rendering, menu UI and single-file builds.
- **BDEngine / Minecraft model format**: the blocky characters are built from the item-display model and texture data in `pvzData.yml`.
- **[LingChat](https://github.com/SlimeBoyOwO/LingChat)**: design language reference for the menu and glass UI.
- **README layout inspired by**: [LingMusic](https://github.com/Stellar-Moon-Team/LingMusic).

---

## 📄 License

- **Code**: released under the [MIT License](LICENSE).
- **three.js**: three.js r170 is bundled, also MIT — see [`vendor/LICENSE-three.txt`](vendor/LICENSE-three.txt).
- **Models and textures**: sourced from `pvzData.yml`, `models/` and `src/render/mcdata.ts` in this repository; check their origin and usage terms yourself.

---

## ⚠️ Disclaimer

<details>
<summary><b>Click to expand</b></summary>

> - **Unofficial fan project:** this is a fan-made tribute, not affiliated with, endorsed by or licensed by Electronic Arts, PopCap Games or Mojang Studios.
> - **Names and lore:** plants, zombies and world elements reference the *Plants vs. Zombies* series; all related names and settings belong to their respective owners.
> - **Assets:** model and texture data in this repository is for learning and demonstration only; do not use it commercially.
> - **Liability:** this project is for study and technical demonstration only. You are responsible for how you use it.

</details>

---

## ⭐️ Like this project?

If this blocky garden was fun, consider leaving a Star — and Issues or PRs are welcome.

<a href="https://github.com/SlimeBoyOwO/BlockyPvz">
  <img src="https://img.shields.io/github/stars/SlimeBoyOwO/BlockyPvz?style=social" alt="GitHub stars" />
</a>

<a href="https://www.star-history.com/?repos=SlimeBoyOwO%2FBlockyPvz&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=SlimeBoyOwO/BlockyPvz&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=SlimeBoyOwO/BlockyPvz&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=SlimeBoyOwO/BlockyPvz&type=date&legend=top-left" />
 </picture>
</a>

_© BlockyPvz_
