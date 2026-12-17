import { AU } from './audio';

let score: AudioBuffer | undefined;
let player: AudioBufferSourceNode | undefined;

// Eight bars of swung eighths with an alternating bass and offbeat chords.
function arrange(ctx: AudioContext) {
  const rate = 24000;
  const buffer = ctx.createBuffer(1, 16 * rate, rate);
  const out = buffer.getChannelData(0);
  const melody = [
    [76,79,81,79,72,0,76,75], [74,72,69,0,67,69,72,74],
    [77,81,84,81,77,76,75,74], [72,0,69,72,76,0,79,0],
    [76,79,84,83,81,79,76,72], [74,78,81,84,83,81,78,74],
    [71,74,77,79,81,79,77,74], [76,75,74,72,67,0,72,0],
  ];
  function key(time: number, pitch: number, gain: number) {
    const start = Math.round(time * rate), omega = 2 * Math.PI * 440 * 2 ** ((pitch - 69) / 12);
    for (let i = 0; i < rate * .75; i++) {
      const t = i / rate, p = omega * t;
      const sound = Math.sin(p) + .4 * Math.sin(p * 1.003) + Math.exp(-8*t) * (.55 * Math.sin(2.002*p) + .22 * Math.sin(3.01*p));
      out[(start+i) % out.length] += gain * Math.min(1, t*420) * Math.exp(-8*t) * sound;
    }
  }
  melody.forEach((notes, bar) => {
    const root = [48,48,53,48,48,50,55,48][bar];
    notes.forEach((n, i) => {
      const at = bar * 2 + Math.floor(i/2)*.5;
      if (n) key(at + (i%2 ? .302 : 0), n, .086);
      if (i%4 === 0) key(at, root - (i ? 5 : 12), .085);
      if (i%4 === 2) for (const d of [4,7,12]) key(at, root+d, .034);
    });
  });
  return buffer;
}

export function saloonPiano(active: boolean) {
  if (!active) {
    player?.stop(); player?.disconnect(); player = undefined;
    return;
  }
  const {ctx, master} = AU;
  if (player || !ctx || !master) return;
  player = ctx.createBufferSource();
  player.buffer = score ??= arrange(ctx);
  player.loop = true;
  player.connect(master);
  player.start();
}
