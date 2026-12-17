import { AU } from './audio';

// Grasswalk, transcribed from the supplied stereo mix. One cell per eighth,
// MIDI pitch, 0 = rest, -1 = tie. The reprise starts at bar 68.
const theme = [
  [69,0,63,64,69,-1,72,64], [69,0,63,64,67,66,65,64],
  [63,-1,60,67,65,62,67,64], [60,-1,-1,0,64,65,66,67],
  [69,64,63,64,69,-1,72,64], [69,0,63,64,67,66,65,64],
  [63,-1,60,69,65,67,-1,64], [60,-1,-1,0,67,0,0,0],
  [74,-1,-1,81,-1,-1,76,77], [76,-1,-1,71,76,-1,74,-1],
  [72,-1,67,-1,64,-1,66,-1], [69,-1,-1,-1,-1,0,74,72],
  [69,68,69,71,72,-1,67,0], [69,68,69,71,72,-1,74,-1],
  [71,-1,-1,-1,76,-1,74,71], [68,-1,0,0,71,0,76,0],
  [69,-1,76,71,72,71,79,78], [77,76,72,71,79,81,79,78],
  [69,-1,76,71,72,76,79,78], [69,-1,76,81,71,-1,-1,-1],
];
const opening = [...theme, ...theme.slice(16,19), [69,-1,76,81,74,-1,-1,-1]];
const bridge = [
  [57,64,60,0,64,0,60,0], [57,56,60,67,64,-1,60,0],
  [57,56,60,66,67,-1,60,64], [65,62,-1,67,64,66,64,0],
  [57,64,60,0,59,-1,62,0], [67,66,60,67,65,-1,62,0],
  [57,64,60,57,64,66,67,68], [57,64,60,0,64,62,60,59],
];
const upper = [
  [0,0,81,84,-1,84,0,0], [76,0,81,0,84,-1,0,0],
  [0,84,-1,84,81,84,0,84], [0,0,77,84,-1,83,80,83],
  [0,0,0,81,-1,0,83,79], [0,84,-1,84,-1,0,77,0],
  [89,-1,88,-1,-1,-1,-1,-1], [88,-1,0,0,0,0,0,0],
  [83,-1,81,91,88,-1,89,-1], [88,-1,-1,91,81,-1,-1,88],
  [93,92,88,-1,91,88,91,-1], [93,88,93,91,83,-1,-1,-1],
  [91,83,81,-1,86,-1,84,-1], [83,-1,81,-1,91,-1,93,-1],
  [88,-1,-1,-1,-1,-1,-1,-1],
];
const turn = [[69,-1,76,69,64,76,66,74], [69,0,60,0,0,0,72,0],
  [69,64,60,64,69,0,66,0], [69,0,60,0,67,0,0,0]];
const roots = [45,45,41,41,45,45,41,41,38,40,45,45,41,38,40,40,45,45,41,41,45,45,41,41];
const rate = 22050, step = 30 / 115.05;

// Render once into a mono Web Audio buffer. The audio clock handles the loop
// even if rendering the world stalls or the browser throttles timers.
function arrange(ctx: AudioContext) {
  // Two mono stems in one looping buffer share the same sample clock and seek position.
  const buffer = ctx.createBuffer(2, Math.round(95 * 8 * step * rate), rate);
  const melody = buffer.getChannelData(0);
  const rhythm = buffer.getChannelData(1);
  type Voice = 'pulse' | 'bass' | 'bell';
  function line(bar: number, notes: number[], voice: Voice, level: number, transpose = 0) {
    const out = voice === 'bass' ? rhythm : melody;
    notes.forEach((note, j) => {
      if (note <= 0) return;
      let cells = 1;
      while (notes[j + cells] === -1) cells++;
      const start = Math.round((bar * 8 + j) * step * rate);
      const size = Math.floor((cells - 0.09) * step * rate);
      const delta = 440 * 2 ** ((note + transpose - 69) / 12) / rate;
      for (let i = 0; i < size; i++) {
        const p = (i * delta) % 1, t = i / rate;
        const triangle = 1 - 4 * Math.abs(p - .5);
        const wave = voice === 'bass' ? triangle : voice === 'bell'
          ? Math.sin(6.283185 * p) + .23 * Math.sin(12.56637 * p)
          : .55 * triangle + (p < .375 ? .5 : -.3);
        const env = Math.min(1, i / 95, (size - i) / 390) * Math.exp(-t * (voice === 'bell' ? 6 : 1.55));
        out[start + i] += wave * env * level;
      }
    });
  }
  for (let bar = 0; bar < 95; bar++) {
    const b = bar >= 67 ? bar - 67 : bar;
    if (bar >= 93) {
      line(bar, bar === 93 ? [63,-1] : [72,-1,-1,-1,-1,-1], 'pulse', .085);
      line(bar, [41,-1,-1,-1,48,-1], 'bass', .08);
    } else if (b < 28) {
      const root = roots[b] ?? 45;
      const fifth = root + 7;
      line(bar, [root,-1,fifth,root,fifth,0,b % 4 === 3 ? 43 : fifth,0], 'bass', .105);
      line(bar, b < 24 ? opening[b] : turn[b-24], 'pulse', .115);
      if (b >= 16 && b < 24) {
        line(bar, [81,0,88,83,91,88,91,90], 'bell', .032);
      } else {
        line(bar, [root+12,0,0,fifth+12,root+12,0,fifth+12,0], 'bell', .046);
      }
    } else if (b < 51) {
      const k = (b - 28) % 8;
      const root = [45,45,45,38,45,48,40,45][k];
      line(bar, [root,-1,root,0,[40,40,48,47,43,41,47,40][k],-1,root,0], 'bass', .1);
      line(bar, bridge[k], b < 44 ? 'pulse' : 'bell', b < 44 ? .108 : .072);
      if (b >= 36) line(bar, upper[b-36], b < 44 ? 'bell' : 'pulse', b < 44 ? .058 : .106, -12);
    } else {
      const k = (b - 51) % 4, root = [45,47,48,50][k];
      const arp = k % 2 ? [89,86,81,77] : [88,84,81,76];
      line(bar, [...arp,...arp], 'bell', .092, -12);
      line(bar, [root,-1,root,0,root,-1,root,0], 'bass', .1);
      if (b >= 55) line(bar, [[64,69,-1,-1,-1,-1,-1,-1],[66,-1,-1,-1,-1,-1,-1,-1],
        [67,-1,-1,-1,-1,-1,-1,-1],[62,-1,-1,-1,-1,-1,-1,-1]][k], 'pulse', .084);
      if (b >= 59) line(bar, [[71,-1,-1,69,76,-1,-1,-1],[77,-1,76,-1,-1,-1,79,-1],
        [76,-1,-1,-1,-1,-1,-1,-1],[81,-1,-1,-1,-1,-1,-1,-1]][k], 'bell', .068);
    }
    // Short pitch-swept kick, snare and high-passed noise ticks.
    for (let j = 0; j < (bar >= 93 ? 1 : 8); j++) {
      const start = Math.round((bar * 8 + j) * step * rate);
      let prev = 0;
      for (let i = 0; i < rate * .17; i++) {
        const t = i / rate, noise = Math.random() * 2 - 1;
        rhythm[start+i] += j % 4 === 0 ? .105 * Math.sin(335*t + 13*(1-Math.exp(-38*t))) * Math.exp(-26*t)
          : j % 4 === 2 ? .044 * noise * Math.exp(-32*t) : .017 * (noise-prev) * Math.exp(-85*t);
        prev = noise;
      }
    }
  }
  return buffer;
}

let score: AudioBuffer | undefined;
let source: AudioBufferSourceNode | undefined;
let mix: { split: ChannelSplitterNode; rhythm: GainNode; active: boolean } | undefined;
let offset = 0, started = 0;
export function dayMusic(state: 'stop' | 'pause' | 'play', active = false) {
  const { ctx, master } = AU;
  if (!ctx || !master) return;
  if (state !== 'play') {
    if (source) {
      offset = (offset + ctx.currentTime - started) % source.buffer!.duration;
      source.stop();
      source.disconnect();
      source = undefined;
    }
    if (state === 'stop') offset = 0;
  } else if (!source) {
    score ??= arrange(ctx);
    source = ctx.createBufferSource();
    source.buffer = score;
    source.loop = true;
    if (!mix) {
      const split = ctx.createChannelSplitter(2), rhythm = ctx.createGain();
      split.connect(master, 0);
      split.connect(rhythm, 1);
      rhythm.connect(master);
      mix = { split, rhythm, active };
    }
    source.connect(mix.split);
    started = ctx.currentTime;
    mix.active = active;
    mix.rhythm.gain.cancelScheduledValues(started);
    mix.rhythm.gain.setValueAtTime(active ? 1 : 0, started);
    source.start(started, offset);
  } else if (mix && mix.active !== active) {
    mix.active = active;
    const now = ctx.currentTime, gain = mix.rhythm.gain;
    gain.cancelAndHoldAtTime(now);
    gain.linearRampToValueAtTime(active ? 1 : 0, now + (active ? .18 : .08));
  }
}
