import { AU } from './audio';

let score: AudioBuffer | undefined;
let player: AudioBufferSourceNode | undefined;

// A slow, eerie music-box waltz: bright comb tines with a fast, glassy decay.
function arrange(ctx: AudioContext) {
  const rate = 24000;
  const bars = 8, barLen = 1.8;
  const buffer = ctx.createBuffer(1, Math.ceil(bars * barLen * rate), rate);
  const out = buffer.getChannelData(0);
  const melody = [
    [81, 0, 84, 0, 88, 0], [86, 0, 84, 0, 81, 0],
    [79, 0, 83, 0, 86, 0], [84, 0, 83, 0, 79, 0],
    [81, 0, 86, 0, 90, 0], [88, 0, 86, 0, 84, 0],
    [83, 0, 79, 0, 76, 0], [81, 0, 0, 0, 0, 0],
  ];
  const bass = [60, 57, 55, 52, 60, 57, 53, 48];
  function tine(time: number, pitch: number, gain: number) {
    const start = Math.round(time * rate), omega = 2 * Math.PI * 440 * 2 ** ((pitch - 69) / 12);
    const n = Math.min(out.length, Math.round(rate * 1.0));
    for (let i = 0; i < n; i++) {
      const t = i / rate, p = omega * t;
      const env = Math.min(1, t * 600) * Math.exp(-6.2 * t);
      const sound = Math.sin(p) + .42 * Math.sin(2.002 * p + .25) * Math.exp(-4 * t) + .2 * Math.sin(3.01 * p) * Math.exp(-9 * t);
      out[(start + i) % out.length] += gain * env * sound;
    }
  }
  melody.forEach((notes, bar) => {
    const t0 = bar * barLen;
    notes.forEach((n, i) => { if (n) tine(t0 + i * (barLen / 6), n, .062); });
    tine(t0, bass[bar], .04);
    for (const beat of [2, 4]) for (const d of [4, 7]) tine(t0 + beat * (barLen / 6), bass[bar] + 12 + d, .016);
  });
  return buffer;
}

export function musicBox(active: boolean) {
  if (!active) {
    player?.stop(); player?.disconnect(); player = undefined;
    return;
  }
  const { ctx, master } = AU;
  if (player || !ctx || !master) return;
  player = ctx.createBufferSource();
  player.buffer = score ??= arrange(ctx);
  player.loop = true;
  player.connect(master);
  player.start();
}
