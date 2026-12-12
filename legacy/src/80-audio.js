
const AU = { ctx: null, ready: false, muted: false, master: null, noise: null };
function audioInit() {
  if (AU.ready) { if (AU.ctx.state === 'suspended') { try { AU.ctx.resume(); } catch (e) {} } return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = AU.ctx = new AC();
    const m = AU.master = c.createGain(); m.gain.value = AU.muted ? 0 : .55; m.connect(c.destination);
    const len = Math.floor(c.sampleRate * .5), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf; AU.ready = true;
  } catch (e) {}
}
function tone(f0, f1, dur, type, vol, delay = 0) {
  if (!AU.ready) return;
  const c = AU.ctx, t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(Math.max(20, f0), t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(AU.master); o.start(t); o.stop(t + dur + .04);
}
function burst(dur, vol, f0, f1, delay = 0, q = .8) {
  if (!AU.ready) return;
  const c = AU.ctx, t = c.currentTime + delay;
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = AU.noise; f.type = 'lowpass'; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f).connect(g).connect(AU.master); src.start(t); src.stop(t + dur + .03);
}
function sfx(name) {
  if (!AU.ready || AU.muted) return;
  switch (name) {
    case 'plant': tone(180, 120, .13, 'triangle', .055); burst(.13, .045, 900, 220); break;
    case 'shoot': tone(540, 300, .07, 'triangle', .04); break;
    case 'hit': burst(.045, .04, 1900, 600, 0, .5); break;
    case 'sun': tone(880, 880, .1, 'sine', .05); tone(1320, 1320, .17, 'sine', .045, .085); break;
    case 'bloom': tone(500, 680, .14, 'sine', .022); break;
    case 'chomp': burst(.09, .07, 800, 120, 0, 2); break;
    case 'groan': tone(rr(86, 102), rr(62, 74), .65, 'sawtooth', .028); break;
    case 'die': tone(160, 52, .38, 'square', .038); burst(.22, .045, 700, 130); break;
    case 'plantDie': burst(.25, .06, 700, 140, 0, 1.5); tone(150, 70, .25, 'triangle', .04); break;
    case 'horn': tone(196, 147, .55, 'sawtooth', .04); tone(98, 73, .75, 'triangle', .05); break;
    case 'over': tone(220, 48, 1.1, 'sawtooth', .055); burst(.9, .045, 500, 55, .05); break;
    case 'win':
      tone(523, 523, .16, 'triangle', .05); tone(659, 659, .16, 'triangle', .045, .14);
      tone(784, 784, .22, 'triangle', .045, .28); tone(1046, 1046, .5, 'triangle', .05, .46);
      tone(392, 392, .3, 'sine', .035, .42); break;
    case 'ui': tone(700, 840, .06, 'sine', .028); break;
    case 'select': tone(420, 620, .09, 'sine', .04); break;
    case 'deny': tone(155, 110, .14, 'square', .035); break;
    case 'boom': burst(.55, .1, 320, 55, 0, 1.2); tone(92, 36, .55, 'sawtooth', .07); tone(160, 60, .3, 'square', .03, .02); break;
    case 'freeze': tone(1200, 1850, .16, 'sine', .03); tone(760, 1350, .26, 'triangle', .022, .04); burst(.22, .03, 3600, 1800, 0, 2); break;
    case 'chill': tone(1500, 1050, .1, 'sine', .022); break;
    case 'clank': tone(940, 620, .12, 'square', .03); burst(.1, .03, 3200, 1200, 0, 1.4); break;
    case 'arm': tone(300, 520, .1, 'square', .026); tone(620, 900, .08, 'triangle', .02, .06); break;
    case 'vault': burst(.16, .04, 900, 320, 0, 1); tone(380, 760, .16, 'triangle', .03); break;
    case 'dig': burst(.2, .06, 520, 120, 0, 1.1); tone(220, 130, .16, 'triangle', .035); break;
    case 'burn': burst(.4, .07, 1500, 260, 0, 1.4); tone(300, 130, .22, 'sawtooth', .03); break;
    case 'chompBig': tone(96, 46, .26, 'square', .06); burst(.24, .09, 620, 90, 0, 2); break;
    case 'psst': burst(.32, .04, 2800, 240, 0, 1.7); break;
    case 'crumble': burst(1.15, .12, 460, 45, 0, 1.25); tone(72, 28, 1.1, 'sawtooth', .06); break;
    case 'rise': burst(.5, .05, 160, 900, .02, 1.1); tone(58, 170, .55, 'triangle', .045); tone(120, 240, .32, 'triangle', .03, .28); break;
    case 'hammer': burst(.13, .05, 950, 260, 0, 1.2); tone(180, 120, .11, 'square', .025); break;
    case 'grow': tone(420, 680, .2, 'sine', .03); tone(680, 920, .18, 'triangle', .022, .12); break;
    case 'spore': burst(.06, .03, 1600, 950, 0, .7); tone(330, 190, .07, 'triangle', .02); break;
    case 'fume': burst(.4, .055, 620, 210, 0, 1.15); break;
    case 'shy': tone(760, 1120, .08, 'sine', .018); break;
    case 'rage': tone(118, 86, .42, 'sawtooth', .05); burst(.26, .05, 720, 150, 0, 1.2); break;
    case 'charm':
      tone(520, 780, .18, 'sine', .03); tone(780, 1040, .22, 'triangle', .026, .1);
      tone(1040, 780, .3, 'sine', .02, .2); break;
    case 'icebomb':
      tone(210, 55, .7, 'triangle', .06); burst(.7, .07, 2400, 160, 0, 1.8);
      tone(1400, 2200, .3, 'sine', .025, .05); break;
    case 'bone':
      tone(760, 520, .07, 'square', .022); burst(.06, .03, 2600, 1500, 0, .7); break;
    case 'summon':
      tone(88, 156, .55, 'triangle', .045); tone(174, 234, .42, 'sine', .024, .08);
      burst(.48, .04, 280, 900, .02, 1.3); break;
    case 'punch':
      burst(.08, .07, 620, 130, 0, 1.6); tone(150, 88, .1, 'square', .035); break;
    case 'lob':
      burst(.14, .028, 900, 340, 0, .9); tone(260, 430, .12, 'sine', .016); break;
    case 'splat':
      burst(.12, .06, 1000, 180, 0, 1.8); tone(190, 110, .12, 'triangle', .03); break;
    case 'butter':
      tone(340, 210, .14, 'sine', .035); burst(.1, .04, 700, 260, 0, 1.2); break;
  }
}
AU.toggle = () => {
  AU.muted = !AU.muted;
  if (AU.master) AU.master.gain.value = AU.muted ? 0 : .55;
  try { localStorage.setItem('lawnwatch.muted', AU.muted ? '1' : '0'); } catch (e) {}
};
