// Fullscreen helpers plus phone detection shared by the HUD, the landscape
// prompt and the automatic mobile fullscreen on entering the battlefield.

const PHONE_UA = /Android|iPhone|iPad|iPod|Mobile/i;

export function isMobileDevice(): boolean {
  const coarse = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches;
  return coarse || ((navigator.maxTouchPoints || 0) > 0 && PHONE_UA.test(navigator.userAgent));
}

type FsDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FsEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function isFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const d = document as FsDoc;
  return !!(d.fullscreenElement || d.webkitFullscreenElement);
}

export function fullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const d = document as FsDoc;
  const el = document.documentElement as FsEl;
  const enabled = d.fullscreenEnabled ?? d.webkitFullscreenEnabled;
  return enabled !== false && !!(el.requestFullscreen || el.webkitRequestFullscreen);
}

export async function enterFullscreen(): Promise<boolean> {
  if (isFullscreen()) return true;
  const el = document.documentElement as FsEl;
  const fn = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!fn) return false;
  try {
    await fn.call(el);
    return isFullscreen();
  } catch {
    return false;
  }
}

export async function exitFullscreen(): Promise<void> {
  if (!isFullscreen()) return;
  const d = document as FsDoc;
  const fn = d.exitFullscreen || d.webkitExitFullscreen;
  if (!fn) return;
  try {
    await fn.call(d);
  } catch {
    /* ignore */
  }
}

export async function toggleFullscreen(): Promise<void> {
  if (isFullscreen()) await exitFullscreen();
  else await enterFullscreen();
}

// Phones land in landscape fullscreen by default. Browsers only grant
// fullscreen from a user gesture, so if the direct entry (#nomenu) is refused
// we retry on the first tap in the battlefield.
let wantFullscreen = false;

function tryAutoFullscreen(): void {
  if (!wantFullscreen || !isMobileDevice() || isFullscreen() || !fullscreenSupported()) return;
  enterFullscreen().then(ok => {
    if (ok) wantFullscreen = false;
  });
}

export function autoFullscreenForMobile(): void {
  if (!isMobileDevice() || isFullscreen() || !fullscreenSupported()) return;
  wantFullscreen = true;
  tryAutoFullscreen();
}

export function cancelAutoFullscreen(): void {
  wantFullscreen = false;
}

if (typeof window !== 'undefined') {
  const onGesture = () => {
    if (!wantFullscreen) return;
    if (!isFullscreen() && isMobileDevice()) tryAutoFullscreen();
  };
  window.addEventListener('pointerdown', onGesture, true);
  window.addEventListener('keydown', onGesture, true);
  document.addEventListener('fullscreenchange', () => {
    if (isFullscreen()) wantFullscreen = false;
  });
}
