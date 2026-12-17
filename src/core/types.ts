import type { Rng } from './rng';
import type { EventBus, GameEvent } from './events';
import type { FxPort } from './ports';

// ---------------------------------------------------------------------------
// Content contracts.  A plant/zombie/level is plain data plus hooks; the
// simulation owns state and the renderer owns meshes.
// ---------------------------------------------------------------------------

export type PlantKind =
  | 'shoot' | 'sun' | 'wall' | 'mine' | 'freeze' | 'bomb' | 'chomp' | 'bonk'
  | 'lob' | 'fume' | 'scare' | 'lure' | 'icebomb' | 'hypno' | 'gravebuster' | 'lily'
  | 'squash' | 'custom';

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
  /** Square footprint of the crater in cells (odd, default 1). */
  craterSize?: number;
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
  lane?: 'water' | 'land';
  id: string;
  hp: number;
  spd: number;
  armor?: number;
  render: ZombieRenderDef;
  behavior?: ZombieBehavior;
}

/** Choreographed world-entry move: a pole leap or a wind-blown tumble. */
export interface ZombieEntry {
  kind: 'jump' | 'blow';
  t: number;
  dur: number;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  z1: number;
  arc: number;
  /** Accumulator for repeated entrance trail particles. */
  fxT?: number;
}

/** Bonus wave-8 event for a world and difficulty (hard / lunatic). */
export interface SpecialEventDef {
  id: string;
  level: number;
  wave: number;
  title: string;
  count(difficulty: GameState['difficulty']): number;
  trigger(ctx: SimContext, count: number): void;
}

export interface LevelDef {
  id: number;
  key: 'day' | 'night' | 'egypt' | 'pool' | 'harbor' | 'west' | 'poolnight' | 'roof' | 'music';
  name: string;
  title: string;
  win: string;
  rise: string;
  next: string;
  theme: 'day' | 'night' | 'egypt' | 'pool' | 'harbor' | 'west' | 'poolnight' | 'roof' | 'music';
  page: number;
  startSun: number;
  skyRange: [number, number];
  lamp: number;
  door: number;
  graves: boolean;
  /** Rows that are open water. Only lily pads may be planted there directly. */
  waterRows?: number[];
  /** Full-width home deck followed by boarding lanes over open sea. */
  boarding?: { homeCols: number; rows: number[] };
  intro(wave: number): string | null;
  roster(wave: number, rng: Rng): string;
}

// ---------------------------------------------------------------------------
// Simulation entities.  These never hold three.js objects.
// ---------------------------------------------------------------------------

export interface Plant {
  spinStart?: number;
  stacks?: number;
  crushed?: boolean;
  charges?: number;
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
  /** Plant time when an umbrella canopy last snapped open. */
  openAt?: number;
  /** Sniper pea: remaining aim telegraph time and its full duration. */
  aim?: number;
  aimDur?: number;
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
  squashOffset?: number;
  baseY: number;
  mouthX: number;
  mouthY: number;
  grave?: Grave | null;
  /** The lily pad this plant stands on, if any. */
  pad?: Plant | null;
  /** The plant standing on this lily pad, if any. */
  rider?: Plant | null;
  /** Remaining protection from a pumpkin shell planted over this plant. */
  shellHp?: number;
  shellMax?: number;
  /** Blover spin-up before it removes itself after releasing its gust. */
  bloverT?: number;
  /** Armor held by a magnet-shroom; renderer animates the flight and carry. */
  magnetHold?: { zombieType: string; fromX: number; fromY: number; fromZ: number; age: number; dur: number };
  /** A ladder zombie has propped a ladder on this plant, so walkers pass it. */
  ladder?: boolean;
}

export interface Basketball {
  id: number;
  row: number;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  t: number;
  dur: number;
  spin: number;
  dmg: number;
  targetId: number;
  deflected?: boolean;
}

export interface RollingBarrel {
  owner: Zombie;
  row: number;
  x: number;
  z: number;
  hp: number;
}

export interface Zombie {
  bean?: { delay: number; damage: number; duration: number };
  sporeTime?: number;
  surfacedAt?: number;
  shotClock?: number;
  danceTime?: number;
  burrowing?: boolean;
  reverse?: boolean;
  released?: boolean;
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
  armLoss?: { time: number; x: number; y: number; z: number; impulse: number };
  deathImpulse?: number;
  scale: number;
  yaw: number;
  tint: [number, number, number];
  tint0: [number, number, number];
  freeze: number;
  stun: number;
  /** Remaining time with butter stuck on this zombie's head (visual for kernel-pult butter). */
  butterT?: number;
  slow: number;
  /** Slow effect applied when the current full freeze ends. */
  thawSlow?: number;
  misstep?: boolean;
  volley?: number[];
  slam?: { time: number; target: Plant };
  carryingImp?: boolean;
  throwTime?: number;
  flight?: { sea?: boolean; height?: number; x: number; from: number; z: number; elapsed: number; duration: number };
  submerged?: boolean;
  lastIceCol?: number;
  vaulted: boolean;
  vaultT: number;
  vaultFrom: number;
  vaultTo: number;
  /** Special-event entrance currently carrying this zombie onto the lawn. */
  entry?: ZombieEntry;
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
  formation?: { leader: Zombie; slot: number };
  stolenSun?: number;
  sumCd: number;
  sumCount: number;
  riseT: number;
  /** Jack-in-the-box fuse; explodes before it runs out. */
  boomT?: number;
  /** The pogo stick was pulled away by a magnet-shroom. */
  pogoLost?: boolean;
  /** In-place takeoff hops before a pogo zombie vaults over a plant. */
  pogoPrep?: number;
  pogoHop?: number;
  /** A plantern has exposed this zombie's hiding place. */
  revealed?: boolean;
  /** Ladder zombie: carried ladder still available, and basketball cart cooldown. */
  hasLadder?: boolean;
  bballCd?: number;
  /** Basketball cart: shots thrown so far, and whether it now drives on the lane. */
  bballShots?: number;
  bballDrive?: boolean;
  /** Gentleman umbrella zombie: remaining lobbed shots deflected. */
  umbrellaCharges?: number;
  /** Zombie time when the gentleman's umbrella last snapped open. */
  umbrellaOpenAt?: number;
  /** Bungee zombie: target, phase and phase timer. */
  bungee?: {
    target: Plant | null;
    phase: 'aim' | 'drop' | 'hang' | 'lift';
    t: number;
    /** Air-raid variant: dive onto a cell, drop a buckethead and leave. */
    airdrop?: boolean;
    /** True after it successfully carries a plant off (retreats silently). */
    stole?: boolean;
    /** Landing lane for the air-raid drop. */
    dropRow?: number;
  };
  /** Gunslinger zombie: marked plant ids, phase timer and next shot slot. */
  gunslinger?: {
    phase: 'aim' | 'fire';
    t: number;
    targets: number[];
    next: number;
    nextAt: number;
  };
}

export interface Pea {
  pierce?: { kind: 'boomerang' | 'sniper' | 'spike'; origin: number; hits: Set<number>; targets: Set<number>; spin: number };
  /** Free-flying starfruit bullet; moves in the ground plane along one star point. */
  star?: { vx: number; vz: number; spin: number };
  /** Fired from a sloped roof column: flat shots hit the next roof step. */
  roofBlocked?: boolean;
  reverse?: boolean;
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
  coconut?: boolean;
  splashDmg?: number;
  fire: boolean;
}

export interface Lob {
  frost?: boolean;
  id: number;
  row: number;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1?: number;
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
  pulledBy?: Zombie;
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
  ice?: boolean;
  id: number;
  row: number;
  col: number;
  /** Square footprint in cells; 1 (or omitted) is a single tile. */
  size?: number;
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
  formationSize?: number;
  at: number;
  row: number;
  type: string;
}

export interface GameState {
  difficulty: 'easy' | 'normal' | 'hard' | 'lunatic';
  waveBudget: number;
  t: number;
  state: 'play' | 'over' | 'won' | 'transition';
  paused: boolean;
  sun: number;
  savedSun?: number;
  wave: number;
  best: number;
  kills: number;
  plants: Plant[];
  cartRows: number[];
  barrels: RollingBarrel[];
  zombies: Zombie[];
  peas: Pea[];
  lobs: Lob[];
  balls: Basketball[];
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
  phase: 'play' | 'crumble' | 'rise' | 'ready';
  phaseT: number;
  toLevel: number;
  nextId: number;
  sandT: number;
  /** Seconds of remaining blover fog clear, and elapsed fog return timer. */
  fogClear: number;
  fogReturn: number;
  /** Sandbox mode unlocks next wave, infinite sun, no cooldown and free seed pages. */
  sandbox: boolean;
  /** Sandbox toggle: planting ignores card cooldowns. */
  noCool: boolean;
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

  firePea(p: Plant, back?: number, ice?: boolean, spore?: boolean, row?: number): Pea | null;
  fireStar(p: Plant, angle: number): Pea | null;
  fireLob(p: Plant, target: Zombie | Grave, butterOverride?: boolean): Lob | null;
  spawnSun(x: number, y: number, z: number, sky: boolean, val?: number): Sun;
  blastAt(x: number, z: number, radius: number, dmg: number, col: number[], hot?: number[]): void;
  freezeCell(x: number, row: number, dur: number): boolean;

  hitZombie(z: Zombie, dmg: number, pierce?: boolean, o?: { bypassDoor?: boolean; both?: boolean; impulse?: number }): void;
  hurtGrave(g: Grave, dmg: number): void;
  hurtPlant(p: Plant, dmg: number, by?: Zombie): void;
  killPlant(p: Plant): void;
  killGrave(g: Grave): void;
  charmZombie(z: Zombie, p: Plant): void;
  extinguishTorch(z: Zombie): void;
  startZombieDeath(z: Zombie): void;
  /** Remove a zombie silently, without death animation, particles or kill credit. */
  despawnZombie(z: Zombie): void;
  breakArmor(z: Zombie): void;

  spawnZombie(row: number, o?: { type?: string; x?: number; hpMul?: number; spdMul?: number }): Zombie | null;
  makeGrave(row: number, col: number, o?: { rise?: number; quiet?: boolean }): Grave | null;
  makeCrater(row: number, col: number, dur: number, size?: number): Crater;
  graveAt(row: number, col: number): Grave | null;
  craterAt(row: number, col: number): Crater | null;
  throwBone(z: Zombie, row?: number, col?: number): Bone | null;
  throwBasketball(z: Zombie, target: Plant): Basketball | null;

  emit(event: GameEvent): void;
}
