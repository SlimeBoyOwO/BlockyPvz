// HUD callbacks set once at boot.  The simulation and actions call through
// these instead of importing the HUD, which keeps the dependency direction
// one-way (UI -> actions, never actions -> UI).
export interface HudHooks {
  banner(text: string, dur: number, big?: boolean): void;
  clearBanner(): void;
  deny(): void;
  sunFly(x: number, y: number, z: number, val: number): void;
  clearHover(): void;
  resetUI(): void;
  bannerForWave(level: number, wave: number): void;
  bannerWarning(text: string, dur?: number): void;
}

export const HOOKS: HudHooks = {
  banner() {},
  clearBanner() {},
  deny() {},
  sunFly() {},
  clearHover() {},
  resetUI() {},
  bannerForWave() {},
  bannerWarning() {},
};
