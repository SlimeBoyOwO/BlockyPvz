# Architecture

Lawnwatch is a small game, but the source is organised as if it will grow: **simulation and rendering are separate**, **content is registered rather than switched**, and **each plant and zombie lives in its own file**. The release target is still one self-contained HTML file.

## Dependency direction

```
core  ←  sim  ←  content behaviours
  ↑       ↑
render ───┘   (reads simulation, owns every three.js object)
  ↑
  ui  ←  app  (boot, commands, loop, test API)
```

Rules:

- `sim/` must not import `render/` or `ui/`.
- Simulation entities (`Plant`, `Zombie`, `Pea`, `Lob`, `Sun`, `Grave`, …) are plain objects. They never store `THREE.Mesh`, materials or DOM nodes.
- `render/` may read simulation state and keeps its own `Map<entityId, view>`.
- `ui/` calls commands in `app/actions.ts`; it does not mutate combat state directly.
- `content/plants` and `content/zombies` depend on core types and the `SimContext` contract. They do not import the renderer.
- Effects and audio go through ports (`FxPort`, `sfx`) supplied by the app.

## Core state

`src/sim/state.ts` owns the single `GameState` instance, exported as `G`:

```ts
interface GameState {
  t, state, paused, sun, wave, best, kills,
  plants: Plant[], zombies: Zombie[], peas: Pea[], lobs: Lob[], suns: Sun[],
  queue: QueueItem[], grid: (Plant | null)[][],
  graves: Grave[], craters: Crater[], bones: Bone[],
  cool, selected, shovel, waveNext, skyNext, shake,
  level, phase, phaseT, toLevel, nextId,
}
```

`G` is intentionally a single readable object: the game is a small simulation, and one state root makes reset, save and tests straightforward. The important split is not “many stores”, it is **simulation data vs. view objects**.

## The simulation context

Content behaviour never reaches into systems directly. It receives a `SimContext`:

```ts
interface SimContext {
  state: GameState;
  rng: Rng;
  events: EventBus;
  fx: FxPort;
  sfx(name: string): void;

  anyZombieAhead(row, x, range?);
  firstTargetAhead(row, x, lim?);
  bonkTarget(plant, reach);
  zombieInRowNear(plant, rad);

  firePea(plant, back?, ice?, spore?);
  fireLob(plant, target, butter?);
  spawnSun(x, y, z, sky, val?);
  blastAt(x, z, radius, dmg, col, hot?);
  freezeCell(x, row, dur);

  hitZombie(zombie, dmg, pierce?, opts?);
  hurtGrave(grave, dmg);
  hurtPlant(plant, dmg, by?);
  killPlant(plant);
  killGrave(grave);
  charmZombie(zombie, plant);
  extinguishTorch(zombie);
  startZombieDeath(zombie);
  breakArmor(zombie);

  spawnZombie(row, opts?);
  makeGrave(row, col, opts?);
  makeCrater(row, col, dur);
  graveAt(row, col);
  craterAt(row, col);
  throwBone(zombie, row?, col?);
  emit(event);
}
```

`src/sim/context.ts` wires those methods to `sim/combat.ts`, `sim/spawn.ts`, `sim/projectiles.ts` and `sim/targeting.ts`.

## Content registry

- `content/plants/index.ts` exports `PLANT` (id → definition) and `PLANT_PAGES` (the four seed pages).
- `content/zombies/index.ts` exports `ZOMBIE_TYPES` (id → definition).
- `content/levels/index.ts` exports `LEVELS` (day, night, Egypt, pool), each with a roster function and wave intro.

A level may mark lanes as open water (`waterRows`). Only a lily pad can be planted directly on those rows. `Plant.pad` and `Plant.rider` link a plant to the pad beneath it; `grid` keeps the pad as the cell's base, so digging up the rider leaves the pad behind and zombies skip a pad while something is planted on it. The view gives any zombie standing in a water row a swim ring; this is purely visual and does not change movement.

A `PlantDef` carries both tuning and a behaviour:

```ts
interface PlantDef {
  id; name; cost; cd; hp; page; model; kind;
  rate?; dmg?; shots?; burstGap?; range?; …
  behavior: PlantBehavior;
}
```

Shared behaviour factories live in `content/plants/behaviors.ts`:

| Factory | Used by |
| --- | --- |
| `shooter()` | peashooter, repeater, snow pea, gatling, puff, scaredy |
| `threepeater()` | three-peater (one pea per lane) |
| `squash()` | squash (leap and flatten) |
| `producer()` | sunflower, sun-shroom |
| `lobber()` | cabbage, kernel, melon |
| `bonk()` | Bonk Choy |
| `fume()` | fume-shroom |
| `mine()`, `bomb()`, `freeze()`, `icebomb()` | one-use plants |
| `chomp()`, `hypno()`, `lure()`, `gravebuster()`, `wall()` | the rest |

A `ZombieDef` carries health, speed, model attachments and optional hooks:

```ts
interface ZombieBehavior {
  init?(ctx, z): void;
  updateBefore?(ctx, z, dt): boolean | void; // true = took over movement
  onBite?(ctx, z, plant): void;
  onArmorBreak?(ctx, z): void;
  onDeath?(ctx, z): void;
}
```

`sim/systems/zombies.ts` owns the common state machine: rise, lure, charm, freeze/stun/slow, eating, walking, death fall and removal. Only the special parts are hooks: pole vault, bone throw, summon, torch burn, newspaper rage.

## Rendering and view sync

`render/views.ts` (`GameView`) is the bridge:

- `plants: Map<id, PlantView>` — model group, head pivot, chew/grow/fear variants, mound.
- `zombies: Map<id, ZombieView>` — shadow, attachments, torch groups, pole.
- `lobs`, `suns`, `graves`, `craters`, `bones` — one mesh per entity.
- Peas are drawn from `G.peas` into three `InstancedMesh` batches (normal/ice/spore).

Every simulation step is followed by `view.sync(G, dt)`:

1. Diff arrays by id; create missing views, dispose removed ones.
2. Animate plants from simulation fields (`t`, `phase`, `recoil`, `pulse`, `wobble`, `hidden`, `grown`, `chew`, `biteT`, `armed`, `rise`).
3. Rig zombies from simulation fields (`t`, `ph`, `eat`, `fall`, `flash`, `tint`, `yaw`, `vanish`), update shadows and attachments.
4. Position peas/lobs/suns/graves/craters/bones.
5. `beginParts()` / `endParts()` flush the instanced zombie batches.

This keeps the simulation runnable without WebGL (for tests, balance checks or a future headless mode).

## App layer and loop

- `app/boot.ts` creates the renderer, materials, model templates, world, views, HUD, simulation context and test API.
- `app/actions.ts` contains commands: `newGame`, `resetRun`, `startLevelTransition`, `selectSeed`, `tryPlant`, `shovelAt`, `collectSunAt`.
- `app/game.ts` is the loop body:
  1. Advance level transition if `phase` is `crumble`/`rise`.
  2. Otherwise run `sim/systems/update.ts`: cooldowns, sky sun, waves, plants, zombies, projectiles, suns, graves, craters, bones, win/loss.
  3. Update world lights, night glows and Egypt dust.
  4. `view.sync` in `gameStep`.
- `main.ts` boots the game and mounts the Vue menu into `#menu-root`.

The menu only controls the shell: level choice, best wave, mute and start. It never enters the 60 fps loop; game state stays outside Vue reactivity.

## Build pipeline

- `game.html` is the Vite entry.
- `vite.config.ts` uses `@vitejs/plugin-vue` and `vite-plugin-singlefile`, with all assets inlined.
- `npm run build` → `dist/game.html`; `tools/publish.mjs` copies it to `index.html`.
- `tools/build.py` only builds `studio.html` from `legacy/src/35-mcdata.js` and `legacy/src/38-mcbuild.js`.

The output has no dynamic imports, no external fonts and no network requests, so it runs from `file://`.

## Adding a plant

1. Create `src/content/plants/<id>.ts` exporting a `PlantDef`.
2. Import it in `src/content/plants/index.ts` and add it to `PLANT`.
3. Add the id to a page in `PLANT_PAGES` (page 3 is the pool page).
4. Add its model mapping to `MC_PLANT` in `src/render/plant-models.ts` (BDEngine name, scale, head parts, pivot).
5. Add an icon yaw in `src/render/icons.ts` if the default angle is wrong.
6. If it needs a new mechanic, add a behaviour factory in `behaviors.ts` using only `SimContext`.

## Adding a zombie

1. Create `src/content/zombies/<id>.ts` exporting a `ZombieDef` (hp, speed, armor, render attachments, optional behaviour hooks).
2. Import it in `src/content/zombies/index.ts`.
3. Add it to one or more level rosters (`content/levels/*.ts` or `content/zombies/roster.ts`).
4. If it uses a new attachment, add it to `ARMOR_DEF` in `src/render/zombie-view.ts`.

## Tests

The Playwright suites live in `tools/` and assert both simulation state and view records through `window.__pvz`:

```js
__pvz.G.plants[0].hp
__pvz.view.plant(__pvz.G.plants[0]).mound.visible
__pvz.view.zombie(__z).attachments
```

Useful API: `__pvz.step`, `tick`, `plantAt`, `spawnZombie`, `spawnSun`, `hitZombie`, `fireLob`, `startNight`, `startDay`, `startEgypt`, `menu.hide`, `menu.show`, `menu.start`.

## Why not ECS / Bevy yet

The simulation is small enough that one `GameState` and explicit systems are faster to read and debug than an ECS. The structure deliberately leaves the door open: entities are plain data, views are keyed by id, and content is registered. If entity counts, behaviours or multiplayer grow enough, the systems can move to an ECS without changing the content files’ `SimContext` contract or the renderer’s view map.

The archived `legacy/src` is the pre-TypeScript implementation, kept as a reference and for the studio build.
