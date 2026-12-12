export type Rng = (() => number) & {
  range(a: number, b: number): number;
  int(a: number, b: number): number;
  pick<T>(arr: T[]): T;
  chance(p: number): boolean;
};

export function makeRng(seed: number): Rng {
  let s = (seed >>> 0) || 1;
  const f = (() => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rng;
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}

// Simulation randomness is separate from cosmetic randomness so effects never
// change wave composition, skeleton summons, bones or pult butter.
export const simRng = makeRng(0x1a2b3c);
export const fxRng = makeRng(0x51f15e);
export const rnd = () => simRng();
export const rr = (a: number, b: number) => a + (b - a) * simRng();
export const frnd = () => fxRng();
export const frr = (a: number, b: number) => a + (b - a) * fxRng();
