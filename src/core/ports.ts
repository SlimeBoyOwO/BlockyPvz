export interface FxPort {
  part(
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    r: number, g: number, b: number,
    size: number, life: number,
    opts?: { grav?: number; drag?: number; glow?: boolean },
  ): void;
  burst(
    x: number, y: number, z: number, n: number, col: number[],
    speed: number, size: number, life: number,
    opts?: { grav?: number; drag?: number; glow?: boolean },
  ): void;
  shake(amount: number): void;
}

export interface AudioPort {
  sfx(name: string): void;
}
