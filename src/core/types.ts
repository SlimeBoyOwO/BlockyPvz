import type { Rng } from './rng';
import type { EventBus, GameEvent } from './events';
import type { FxPort } from './ports';

// ---------------------------------------------------------------------------
// Content contracts.  A plant/zombie/level is plain data plus hooks; the
// simulation owns state and the renderer owns meshes.
// ---------------------------------------------------------------------------

export type PlantKind =
  | 'shoot' | 'sun' | 'wall' | 'mine' | 'freeze' | 'bomb' | 'chomp' | 'bonk'
  | 'lob' | 'fume' | 'scare' | 'lure' | 'icebomb' | 'hypno' | 'gravebuster' | 'lily' | 'custom';

export interface PlantDef {
  id: string;
  name: string;
  cost: number;
  cd: number;
  hp: number;
  page: number;
  model: string;
  kind: PlantKind;
  rate?: number;
  dmg?: number;
  shots?: number;
  burstGap?: number;
  range?: number;
  first?: number;
  val?: number;
  val2?: number;
  grow?: number;
  ice?: boolean;
  spore?: boolean;
  proj?: string;
  butter?: number;
  butterDmg?: number;
  stun?: number;
  splash?: number;
  splashDmg?: number;
  arm?: number;
  radius?: number;
  fuse?: number;
  freeze?: number;
  chew?: number;
  reach?: number;
  lure?: number;
  shy?: number;
  time?: number;
  crater?: number;
  baseY?: number;
  mouthX?: number;
  mouthY?: number;
  behavior: PlantBehavior;
}

export interface PlantBehavior {
  init?(ctx: SimContext, p: Plant): void;
  update?(ctx: SimContext, p: Plant, dt: number): void;
  onDeath?(ctx: SimContext, p: Plant): void;
}

export interface ZombieRenderDef {
  body: 'walker' | 'skeleton' | 'mummy';
  attachments?: { key: string; slot?: string; visible?: boolean }[];
  shadowScale?: number;
  headless?: boolean;
}

export interface ZombieBehavior {
  init?(ctx: SimContext, z: Zombie): void;
  /** Return true when the hook took over this frame's movement. */
  updateBefore?(ctx: SimContext, z: Zombie, dt: number): boolean | void;
  onBite?(ctx: SimContext, z: Zombie, target: Plant): void;
  onArmorBreak?(ctx: SimContext, z: Zombie): void;
  onDeath?(ctx: SimContext, z: Zombie): void;
}

export interface ZombieDef {
  id: string;
  hp: number;
  spd: number;
  armor?: number;
  render: ZombieRenderDef;
  behavior?: ZombieBehavior;
}

export interface LevelDef {
  id: number;
  key: 'day' | 'night' | 'egypt' | 'pool';
  name: string;
  title: string;
  win: string;
  rise: string;
  next: string;
  theme: 'day' | 'night' | 'egypt' | 'pool';
  page: number;
  startSun: number;
  skyRange: [number, number];
  lamp: number;
  door: number;
  graves: boolean;
  /** Rows that are open water. Only lily pads may be planted there directly. */
  waterRows?: number[];
  intro(wave: number): string | null;
  roster(wave: number, rng: Rng): string;
}

// ---------------------------------------------------------------------------
// Simulation entities.  These never hold three.js objects.
// ---------------------------------------------------------------------------

export interface Plant {
  id: number;
  kind: string;
  def: PlantDef;
  row: number;
  col: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  t: number;
  phase: number;
  fire: number;
  prod: number;
  recoil: number;
  pulse: number;
  wobble: number;
  dead: boolean;
  arm: number;
  armed: boolean;
  fuse: number;
  rise: number;
  burst: number;
  burstT: number;
  burstIce: boolean;
  burstSpore: boolean;
  chew: number;
  biteT: number;
  prey: Zombie | null;
  growT: number;
  grown: boolean;
  hidden: boolean;
  punchDir: number;
  baseY: number;
  mouthX: number;
  mouthY: number;
  grave?: Grave | null;
  /** The lily pad this plant stands on, if any. */
  pad?: Plant | null;
  /** The plant standing on this lily pad, if any. */
  rider?: Plant | null;
}

export interface Zombie {
  id: number;
  type: string;
  def: ZombieDef;
  row: number;
  mummy: boolean;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  armor: number;
  armorMax: number;
  spd: number;
  ph: number;
  t: number;
  flash: number;
  eat: number;
  fall: number;
  dying: boolean;
  dead: boolean;
  dieT: number;
  scale: number;
  yaw: number;
  tint: [number, number, number];
  tint0: [number, number, number];
  freeze: number;
  stun: number;
  slow: number;
  vaulted: boolean;
  vaultT: number;
  vaultFrom: number;
  vaultTo: number;
  groan: number;
  bite: number;
  emberT: number;
  torchOut: boolean;
  raged: boolean;
  charmed: boolean;
  charmT: number;
  lure: Plant | null;
  boneCd: number;
  throwT: number;
  sumCd: number;
  sumCount: number;
  riseT: number;
}

export interface Pea {
  id: number;
  x: number;
  y: number;
  z: number;
  row: number;
  trail: number;
  spd: number;
  dmg: number;
  ice: boolean;
  spore: boolean;
}

export interface Lob {
  id: number;
  row: number;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  z1: number;
  t: number;
  dur: number;
  spin: number;
  dmg: number;
  proj: string;
  butter: boolean;
  splash: number;
  splashDmg: number;
  stun: number;
}

export interface Sun {
  id: number;
  x: number;
  y: number;
  z: number;
  vy: number;
  vx: number;
  vz: number;
  landed: boolean;
  sky: boolean;
  t: number;
  life: number;
  val: number;
  auto: number;
}

export interface Grave {
  id: number;
  row: number;
  col: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  flash: number;
  t: number;
  rise: number;
  dead: boolean;
  barY: number;
}

export interface Crater {
  id: number;
  row: number;
  col: number;
  x: number;
  z: number;
  until: number;
}

export interface Bone {
  id: number;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  z1: number;
  row: number;
  col: number;
  t: number;
  dur: number;
  spin: number;
}

export interface QueueItem {
  at: number;
  row: number;
  type: string;
  hpMul: number;
  spdMul: number;
}

export interface GameState {
  t: number;
  state: 'play' | 'over' | 'won' | 'transition';
  paused: boolean;
  sun: number;
  wave: number;
  best: number;
  kills: number;
  plants: Plant[];
  zombies: Zombie[];
  peas: Pea[];
  lobs: Lob[];
  suns: Sun[];
  queue: QueueItem[];
  grid: (Plant | null)[][];
  graves: Grave[];
  craters: Crater[];
  bones: Bone[];
  cardPage: number;
  cool: Record<string, number>;
  selected: string | null;
  shovel: boolean;
  waveNext: number;
  skyNext: number;
  shake: number;
  waveTotal: number;
  waveKilled: number;
  level: number;
  phase: 'play' | 'crumble' | 'rise';
  phaseT: number;
  toLevel: number;
  nextId: number;
  sandT: number;
}

// ---------------------------------------------------------------------------
// The simulation context: content hooks call these, never the renderer.
// ---------------------------------------------------------------------------

export interface SimContext {
  state: GameState;
  rng: Rng;
  events: EventBus;
  fx: FxPort;
  sfx(name: string): void;

  anyZombieAhead(row: number, x: number, range?: number): boolean;
  firstTargetAhead(row: number, x: number, lim?: number): Zombie | Grave | null;
  bonkTarget(p: Plant, reach: number): Zombie | Grave | null;
  zombieInRowNear(p: Plant, rad: number): boolean;

  firePea(p: Plant, back?: number, ice?: boolean, spore?: boolean): Pea | null;
  fireLob(p: Plant, target: Zombie | Grave, butterOverride?: boolean): Lob | null;
  spawnSun(x: number, y: number, z: number, sky: boolean, val?: number): Sun;
  blastAt(x: number, z: number, radius: number, dmg: number, col: number[], hot?: number[]): void;
  freezeCell(x: number, row: number, dur: number): boolean;

  hitZombie(z: Zombie, dmg: number, pierce?: boolean, o?: { bypassDoor?: boolean }): void;
  hurtGrave(g: Grave, dmg: number): void;
  hurtPlant(p: Plant, dmg: number, by?: Zombie): void;
  killPlant(p: Plant): void;
  killGrave(g: Grave): void;
  charmZombie(z: Zombie, p: Plant): void;
  extinguishTorch(z: Zombie): void;
  startZombieDeath(z: Zombie): void;
  breakArmor(z: Zombie): void;

  spawnZombie(row: number, o?: { type?: string; x?: number; hpMul?: number; spdMul?: number }): Zombie | null;
  makeGrave(row: number, col: number, o?: { rise?: number; quiet?: boolean }): Grave | null;
  makeCrater(row: number, col: number, dur: number): Crater;
  graveAt(row: number, col: number): Grave | null;
  craterAt(row: number, col: number): Crater | null;
  throwBone(z: Zombie, row?: number, col?: number): Bone | null;

  emit(event: GameEvent): void;
}
