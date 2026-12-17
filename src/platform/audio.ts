import { rr } from '../core/rng';
import { loadMuted, saveMuted } from '../core/storage';

interface AudioState {
  ctx: AudioContext | null;
  ready: boolean;
  muted: boolean;
  master: GainNode | null;
  noise: AudioBuffer | null;
  toggle: () => void;
}

export const AU: AudioState = {
  ctx: null,
  ready: false,
  muted: loadMuted(),
  master: null,
  noise: null,
  toggle() {
    AU.muted = !AU.muted;
    if (AU.master) AU.master.gain.value = AU.muted ? 0 : 0.55;
    saveMuted(AU.muted);
  },
};

export function audioInit() {
  if (AU.ready) {
    if (AU.ctx && AU.ctx.state === 'suspended') {
      try { AU.ctx.resume(); } catch { /* ignore */ }
    }
    return;
  }
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const c = (AU.ctx = new AC());
    const m = (AU.master = c.createGain());
    m.gain.value = AU.muted ? 0 : 0.55;
    m.connect(c.destination);
    const len = Math.floor(c.sampleRate * 0.5);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf;
    AU.ready = true;
  } catch {
    /* audio is optional */
  }
}

function tone(f0: number, f1: number | null, dur: number, type: OscillatorType = 'sine', vol = 0.04, delay = 0) {
  if (!AU.ready || !AU.ctx || !AU.master) return;
  const c = AU.ctx, t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(Math.max(20, f0), t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AU.master);
  o.start(t);
  o.stop(t + dur + 0.04);
}

function burst(dur: number, vol: number, f0: number, f1?: number, delay = 0, q = 0.8) {
  if (!AU.ready || !AU.ctx || !AU.master || !AU.noise) return;
  const c = AU.ctx, t = c.currentTime + delay;
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = AU.noise;
  f.type = 'lowpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(AU.master);
  src.start(t);
  src.stop(t + dur + 0.03);
}

export function sfx(name: string) {
  if (!AU.ready || AU.muted) return;
  switch (name) {
    case 'plant': tone(180, 120, 0.13, 'triangle', 0.055); burst(0.13, 0.045, 900, 220); break;
    case 'shoot': tone(540, 300, 0.07, 'triangle', 0.04); break;
    case 'hit': burst(0.045, 0.04, 1900, 600, 0, 0.5); break;
    case 'sun': tone(880, 880, 0.1, 'sine', 0.05); tone(1320, 1320, 0.17, 'sine', 0.045, 0.085); break;
    case 'bloom': tone(500, 680, 0.14, 'sine', 0.022); break;
    case 'chomp': burst(0.09, 0.07, 800, 120, 0, 2); break;
    case 'groan': tone(rr(86, 102), rr(62, 74), 0.65, 'sawtooth', 0.028); break;
    case 'die': tone(160, 52, 0.38, 'square', 0.038); burst(0.22, 0.045, 700, 130); break;
    case 'plantDie': burst(0.25, 0.06, 700, 140, 0, 1.5); tone(150, 70, 0.25, 'triangle', 0.04); break;
    case 'ready': tone(190, 245, .29, 'triangle', .16); tone(380, 490, .2, 'square', .026); break;
    case 'set': tone(250, 330, .29, 'triangle', .16); tone(500, 660, .2, 'square', .026); break;
    case 'plantGo': [392, 494, 587, 784].forEach((f, i) => tone(f, f, .34, 'triangle', .13, i * .052)); break;
    case 'puff': tone(165, 40, .38, 'sawtooth', .07); tone(90, 45, .17, 'square', .04, .16); break;
    case 'flock': for (let i = 0; i < 3; i++) tone(980, 1590, .08, 'sine', .04, .095 * i); break;
    case 'revolver': burst(.13, .21, 3600, 180, 0, 1.4); tone(220, 46, .17, 'triangle', .17); break;
    case 'sniper': burst(.11, .3, 4800, 130, 0, 1.9); tone(300, 40, .16, 'sawtooth', .16); tone(120, 45, .22, 'triangle', .12); break;
    case 'piano': for (const f of [196, 247, 294]) tone(f, f * .995, .3, 'triangle', .06); break;
    case 'alarm':
      for (const t of [0, .59, 1.18]) {
        tone(330, 695, .34, 'sawtooth', .045, t);
        tone(695, 330, .25, 'triangle', .075, t + .32);
        tone(165, 348, .49, 'triangle', .055, t);
      }
      break;
    case 'horn': tone(196, 147, 0.55, 'sawtooth', 0.04); tone(98, 73, 0.75, 'triangle', 0.05); break;
    case 'over': tone(220, 48, 1.1, 'sawtooth', 0.055); burst(0.9, 0.045, 500, 55, 0.05); break;
    case 'win':
      tone(523, 523, 0.16, 'triangle', 0.05); tone(659, 659, 0.16, 'triangle', 0.045, 0.14);
      tone(784, 784, 0.22, 'triangle', 0.045, 0.28); tone(1046, 1046, 0.5, 'triangle', 0.05, 0.46);
      tone(392, 392, 0.3, 'sine', 0.035, 0.42); break;
    case 'ui': tone(700, 840, 0.06, 'sine', 0.028); break;
    case 'select': tone(420, 620, 0.09, 'sine', 0.04); break;
    case 'deny': tone(155, 110, 0.14, 'square', 0.035); break;
    case 'boom': burst(0.55, 0.1, 320, 55, 0, 1.2); tone(92, 36, 0.55, 'sawtooth', 0.07); tone(160, 60, 0.3, 'square', 0.03, 0.02); break;
    case 'freeze': tone(1200, 1850, 0.16, 'sine', 0.03); tone(760, 1350, 0.26, 'triangle', 0.022, 0.04); burst(0.22, 0.03, 3600, 1800, 0, 2); break;
    case 'chill': tone(1500, 1050, 0.1, 'sine', 0.022); break;
    case 'clank': tone(940, 620, 0.12, 'square', 0.03); burst(0.1, 0.03, 3200, 1200, 0, 1.4); break;
    case 'arm': tone(300, 520, 0.1, 'square', 0.026); tone(620, 900, 0.08, 'triangle', 0.02, 0.06); break;
    case 'vault': burst(0.16, 0.04, 900, 320, 0, 1); tone(380, 760, 0.16, 'triangle', 0.03); break;
    case 'dig': burst(0.2, 0.06, 520, 120, 0, 1.1); tone(220, 130, 0.16, 'triangle', 0.035); break;
    case 'burn': burst(0.4, 0.07, 1500, 260, 0, 1.4); tone(300, 130, 0.22, 'sawtooth', 0.03); break;
    case 'chompBig': tone(96, 46, 0.26, 'square', 0.06); burst(0.24, 0.09, 620, 90, 0, 2); break;
    case 'psst': burst(0.32, 0.04, 2800, 240, 0, 1.7); break;
    case 'crumble': burst(1.15, 0.12, 460, 45, 0, 1.25); tone(72, 28, 1.1, 'sawtooth', 0.06); break;
    case 'rise': burst(0.5, 0.05, 160, 900, 0.02, 1.1); tone(58, 170, 0.55, 'triangle', 0.045); tone(120, 240, 0.32, 'triangle', 0.03, 0.28); break;
    case 'hammer': burst(0.13, 0.05, 950, 260, 0, 1.2); tone(180, 120, 0.11, 'square', 0.025); break;
    case 'grow': tone(420, 680, 0.2, 'sine', 0.03); tone(680, 920, 0.18, 'triangle', 0.022, 0.12); break;
    case 'spore': burst(0.06, 0.03, 1600, 950, 0, 0.7); tone(330, 190, 0.07, 'triangle', 0.02); break;
    case 'fume': burst(0.4, 0.055, 620, 210, 0, 1.15); break;
    case 'shy': tone(760, 1120, 0.08, 'sine', 0.018); break;
    case 'rage': tone(118, 86, 0.42, 'sawtooth', 0.05); burst(0.26, 0.05, 720, 150, 0, 1.2); break;
    case 'charm':
      tone(520, 780, 0.18, 'sine', 0.03); tone(780, 1040, 0.22, 'triangle', 0.026, 0.1);
      tone(1040, 780, 0.3, 'sine', 0.02, 0.2); break;
    case 'icebomb':
      tone(210, 55, 0.7, 'triangle', 0.06); burst(0.7, 0.07, 2400, 160, 0, 1.8);
      tone(1400, 2200, 0.3, 'sine', 0.025, 0.05); break;
    case 'bone':
      tone(760, 520, 0.07, 'square', 0.022); burst(0.06, 0.03, 2600, 1500, 0, 0.7); break;
    case 'summon':
      tone(88, 156, 0.55, 'triangle', 0.045); tone(174, 234, 0.42, 'sine', 0.024, 0.08);
      burst(0.48, 0.04, 280, 900, 0.02, 1.3); break;
    case 'punch':
      burst(0.08, 0.07, 620, 130, 0, 1.6); tone(150, 88, 0.1, 'square', 0.035); break;
    case 'lob':
      burst(0.14, 0.028, 900, 340, 0, 0.9); tone(260, 430, 0.12, 'sine', 0.016); break;
    case 'splat':
      burst(0.12, 0.06, 1000, 180, 0, 1.8); tone(190, 110, 0.12, 'triangle', 0.03); break;
    case 'butter':
      tone(340, 210, 0.14, 'sine', 0.035); burst(0.1, 0.04, 700, 260, 0, 1.2); break;
    default:
      break;
  }
}
