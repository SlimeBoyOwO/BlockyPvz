import { MC_DATA } from '../render/mcdata';
import { MC_ASSET } from '../render/mcbuild';
import * as THREE from 'three';
import { menuState } from '../app/menu-state';
import { PI, TAU, clamp, lerp, easeInOut, swapRemove } from '../core/math';
import { tracks, moveCart } from '../sim/carts';
import { cellX, cellZ, LAWN, maxWaveFor } from '../core/config';
import { nextLevel } from '../content/levels';
import { t, tf, plantName, levelNameText, levelWin, pageLabel, difficultyText, waveText } from '../content/text';
import { isZh, toggleLang } from '../core/i18n';
import { fireCoconut } from '../content/plants/harbor';
import { startWave } from '../sim/systems/waves';
import { SIM } from '../app/runtime';
import { PLANT, CARD_PAGES } from '../content/plants';
import { G } from '../sim/state';
import { R } from '../render/state';
import { CAM, camPan, camZoomAt, camZoomBy, camOrbit, camReset } from '../render/camera';
import { PLANT_ICON } from '../render/icons';
import { AU, audioInit, sfx } from '../platform/audio';
import { isFullscreen, fullscreenSupported, toggleFullscreen, cancelAutoFullscreen } from '../platform/fullscreen';
import { selectSeed, toggleShovel, newGame, startLevelTransition, tryPlant, shovelAt, collectSunAt } from '../app/actions';
import { pickCell, setHoverCell } from './highlight';
import { HOOKS } from '../app/hooks';


const PX = (() => {
  const LINE = 9, CAP = 7, GAP = 1;
  const SRC = {
    '0': '.###./#...#/#..##/#.#.#/##..#/#...#/.###.',
    '1': '..#../.##../..#../..#../..#../..#../.###.',
    '2': '.###./#...#/....#/...#./..#../.#.../#####',
    '3': '.###./#...#/....#/..##./....#/#...#/.###.',
    '4': '...#./..##./.#.#./#..#./#####/...#./...#.',
    '5': '#####/#..../####./....#/....#/#...#/.###.',
    '6': '..##./.#.../#..../####./#...#/#...#/.###.',
    '7': '#####/....#/...#./..#../..#../..#../..#..',
    '8': '.###./#...#/#...#/.###./#...#/#...#/.###.',
    '9': '.###./#...#/#...#/.####/....#/...#./.##..',
    'A': '.###./#...#/#...#/#####/#...#/#...#/#...#',
    'B': '####./#...#/#...#/####./#...#/#...#/####.',
    'C': '.###./#...#/#..../#..../#..../#...#/.###.',
    'D': '####./#...#/#...#/#...#/#...#/#...#/####.',
    'E': '#####/#..../#..../####./#..../#..../#####',
    'F': '#####/#..../#..../####./#..../#..../#....',
    'G': '.###./#...#/#..../#.###/#...#/#...#/.###.',
    'H': '#...#/#...#/#...#/#####/#...#/#...#/#...#',
    'I': '###/.#./.#./.#./.#./.#./###',
    'J': '...#/...#/...#/...#/...#/#..#/.##.',
    'K': '#...#/#..#./#.#../##.../#.#../#..#./#...#',
    'L': '#.../#.../#.../#.../#.../#.../####',
    'M': '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
    'N': '#...#/#...#/##..#/#.#.#/#..##/#...#/#...#',
    'O': '.###./#...#/#...#/#...#/#...#/#...#/.###.',
    'P': '####./#...#/#...#/####./#..../#..../#....',
    'Q': '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
    'R': '####./#...#/#...#/####./#.#../#..#./#...#',
    'S': '.###./#...#/#..../.###./....#/#...#/.###.',
    'T': '#####/..#../..#../..#../..#../..#../..#..',
    'U': '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
    'V': '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
    'W': '#...#/#...#/#...#/#.#.#/#.#.#/#.#.#/.#.#.',
    'X': '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
    'Y': '#...#/#...#/.#.#./..#../..#../..#../..#..',
    'Z': '#####/....#/...#./..#../.#.../#..../#####',
    ':': '2:#/././#', '.': '6:#', ',': '5:.#/.#/#.', '-': '3:###', '/': '..#/..#/.#./.#./.#./#../#..',
    '!': '#/#/#/#/#/./#', '?': '.###./#...#/....#/...#./..#../...../..#..',
    '·': '3:#', '×': '3:#.#/.#./#.#', '+': '2:.#./###/.#.', '=': '2:###/.../###',
  };
  const glyphs = {};
  function parse(def) {
    let off = 0, s = def;
    if (s.length > 1 && s[1] === ':' && s[0] >= '0' && s[0] <= '9') { off = +s[0]; s = s.slice(2); }
    const rows = s.split('/'); let w = 0;
    for (const r of rows) if (r.length > w) w = r.length;
    const bits = new Uint8Array(LINE);
    for (let i = 0; i < rows.length && off + i < LINE; i++) {
      const r = rows[i]; let b = 0;
      for (let x = 0; x < r.length; x++) if (r[x] === '#') b |= 1 << x;
      bits[off + i] = b;
    }
    return { w, bits };
  }
  function glyph(ch) {
    if (ch === ' ') return { w: 3, bits: new Uint8Array(LINE) };
    let g = glyphs[ch];
    if (!g) g = glyphs[ch] = parse(SRC[ch] || '1:####/#..#/#..#/#..#/#..#/####');
    return g;
  }
  // Chinese (and other non-Latin) text is drawn with a system font in the same
  // 7-unit cap space as the bitmap glyphs; Latin text keeps the pixel font.
  const CJK_EM = 7.8, CJK_BASE = 6.85;
  const CJK_FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Heiti SC", "SimHei", Arial, sans-serif';
  const CJK_RE = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/;
  let mctx: CanvasRenderingContext2D | null = null;
  const advCache: Record<string, number> = {};
  function cjkAdvance(ch: string): number {
    let a = advCache[ch];
    if (a === undefined) {
      if (!mctx) mctx = document.createElement('canvas').getContext('2d');
      if (mctx) { mctx.font = '800 100px ' + CJK_FONT; a = mctx.measureText(ch).width / 100 * CJK_EM; }
      else a = CJK_EM;
      advCache[ch] = a;
    }
    return a;
  }
  function hasCJK(str: string) {
    for (const ch of str) if (CJK_RE.test(ch)) return true;
    return false;
  }
  function measure(str: any) {
    let w = 0;
    for (const ch of String(str).toUpperCase()) w += CJK_RE.test(ch) ? cjkAdvance(ch) + GAP : glyph(ch).w + GAP;
    return Math.max(0, w - GAP);
  }
  const cache = new Map();
  function latinCanvas(str: string, s: number, color: any, shadow: any) {
    const key = str + '|' + color + '|' + s + '|' + (shadow || '');
    let cv = cache.get(key);
    if (!cv) {
      const w = measure(str), h = CAP, pad = shadow ? 1 : 0;
      cv = document.createElement('canvas'); cv.width = Math.max(1, (w + pad) * s); cv.height = Math.max(1, (h + pad) * s);
      const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      const paint = (col, ox, oy) => {
        let cx = 0; c.fillStyle = col;
        for (const ch of str) {
          const g = glyph(ch);
          for (let row = 0; row < h; row++) {
            const bits = g.bits[row]; if (!bits) continue;
            for (let col = 0; col < g.w; col++) if (bits & (1 << col)) c.fillRect((cx + col + ox) * s, (row + oy) * s, s, s);
          }
          cx += g.w + GAP;
        }
      };
      if (shadow) paint(shadow, 1, 1);
      paint(color, 0, 0);
      cv._w = w * s; cv._h = h * s;
      if (cache.size > 220) cache.clear();
      cache.set(key, cv);
    }
    return cv;
  }
  function draw(ctx: any, str: any, x: number, y: number, s: number, color: any, o: any = {}) {
    str = String(str).toUpperCase(); color = color || '#f2ead6';
    const shadow = o.shadow || null;
    const w = measure(str) * s;
    let dx = x; if (o.align === 'center') dx = x - w / 2; else if (o.align === 'right') dx = x - w;
    const a = o.alpha === undefined ? 1 : o.alpha;
    if (a !== 1) ctx.globalAlpha = a;
    if (!hasCJK(str)) {
      const cv = latinCanvas(str, s, color, shadow);
      ctx.drawImage(cv, Math.round(dx), Math.round(y));
    } else {
      let cx = dx, i = 0;
      while (i < str.length) {
        let j = i;
        const cjk = CJK_RE.test(str[i]);
        while (j < str.length && CJK_RE.test(str[j]) === cjk) j++;
        const run = str.slice(i, j);
        if (cjk) {
          const fs = CJK_EM * s, base = y + CJK_BASE * s;
          ctx.save();
          ctx.font = '800 ' + fs + 'px ' + CJK_FONT;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
          if (shadow) { ctx.fillStyle = shadow; ctx.fillText(run, cx + s, base + s); }
          ctx.fillStyle = color;
          ctx.fillText(run, cx, base);
          ctx.restore();
        } else {
          const cv = latinCanvas(run, s, color, shadow);
          ctx.drawImage(cv, Math.round(cx), Math.round(y));
        }
        cx += measure(run) * s + GAP * s;
        i = j;
      }
    }
    if (a !== 1) ctx.globalAlpha = 1;
  }
  return { draw, width: measure };
})();

// Approximate width of a string in Latin-character units, so the large
// system-font banners scale Chinese text to the same on-screen width.
function visualLen(str: string) {
  let n = 0;
  for (const ch of str) n += /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/.test(ch) ? 1.65 : 1;
  return Math.max(1, n);
}

const TITLE_FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Heiti SC", "SimHei", Arial, sans-serif';

const seedKeys = '1234qwerasdfzxcv' + 'g';
function deck() { return CARD_PAGES[G.cardPage || 0].kinds; }
function pageName() { return pageLabel(G.cardPage || 0); }

export let UI_READY = false;
export const UI = (() => {
  const U = {
    musicOn: false,
    ctx: null, s: 3, sunRect: null, cards: [], waveRect: null, restartRect: null, nextRect: null, levelRect: null, pageRect: null, sunTarget: { x: 0, y: 0 },
    msg: null, coins: [], bump: 0, deny: 0, hintT: 15, hoverCard: -1, hoverSun: null, hoverCell: null, hoverShovel: false,
    hoverNext: false, hoverLevel: false, hoverPage: false,
    pageMenu: false, pageItems: null, hoverPageItem: -1,
    mx: -1, my: -1, inside: false, touch: false, press: null, overT: 0, cursor: '',
    ptrs: new Map(), pinch: null, keys: new Set(), viewBtns: null, hoverView: -1,
    flash: {}, wasCool: {}, bankRect: null, shovelRect: null, progRect: null, hintBaseY: 0, hoverRestart: false,
  };
  const COLR = { bd: '#695a3b', bdHi: '#e8b04a', bg: 'rgba(8,14,11,.9)', bg2: 'rgba(22,31,24,.94)', tx: '#f2ead6', dim: '#a9ac91', amber: '#e8b04a', green: '#9fd08a', red: '#e0644c', dark: '#08100c', sun: '#ffcf4a' };
  // Seed packets are little paper envelopes: cream stock, brass corners, a
  // recessed window for the plant and a dark green strip for the sun cost.
  const PKT = {
    paper: '#e9dcb8', paperHi: '#f8efd4', well: '#dfd0a8', wellShade: 'rgba(92,72,42,.30)', wellLight: '#f7eed1',
    frame: '#4a3720', frameHi: '#8a6d3c', frameLo: '#221a0d',
    band: '#2b4327', bandLo: '#182617', gold: '#e8b04a', goldHi: '#ffd97a',
  };
  const _pj = new THREE.Vector3();

  function proj(x, y, z) {
    _pj.set(x, y, z).project(R.cam);
    return { x: (_pj.x * .5 + .5) * R.dw, y: (1 - (_pj.y * .5 + .5)) * R.dh };
  }
  function cartAt(x, y) {
    if (G.level !== 5 || G.paused || G.state !== 'play') return -1;
    const cell = pickCell(x, y);
    return G.cartRows.findIndex((row,i) => {
      const col = tracks[i].col;
      if (cell?.row === row && cell.col === col) return true;
      const a = proj(cellX(col), .36, cellZ(row));
      const b = proj(cellX(col)+.72, .36, cellZ(row));
      return Math.hypot(x-a.x, y-a.y) < Math.hypot(b.x-a.x,b.y-a.y);
    });
  }
  function layout() {
    const cssMin = Math.min(R.dw, R.dh) / R.dpr;
    let s = clamp(Math.round(3 * R.dpr * clamp(cssMin / 820, .82, 1.14)), 2, 5);
    // Leave the top planting lane clear as the camera moves in.
    if (R.dw >= R.dh * 1.35) s = Math.min(s, Math.max(2, Math.floor(R.dh / 345)));
    const n = deck().length + 1; // reserve the last slot for the shovel
    const waveStr = waveText(G.level, G.wave);
    // Seed cards always stay on a single row; shrink the HUD until they fit.
    while (s > 1) {
      const cw = 26 * s, cg = 4 * s, sx = 44 * s;
      if (sx + n * cw + (n - 1) * cg <= R.dw - 8 * s) break;
      s--;
    }
    U.s = s;
    U.sunRect = { x: 6 * s, y: 8 * s, w: 34 * s, h: 36 * s };
    U.levelRect = { x: 6 * s, y: U.sunRect.y + U.sunRect.h + 4 * s, w: 34 * s, h: 16 * s };
    // The seed page tab sits below it: day, night and Egypt.
    U.pageRect = { x: 6 * s, y: U.levelRect.y + U.levelRect.h + 4 * s, w: 34 * s, h: 16 * s };
    const badge = (PX.width(difficultyText(G.difficulty)) + 6) * Math.max(1, s - 1);
    const sandboxBadge = G.sandbox ? (PX.width(t('sandboxShort')) + 6) * Math.max(1, s - 1) : 0;
    const ww = PX.width(waveStr) * s + 17 * s + badge + sandboxBadge;
    U.sunTarget = { x: U.sunRect.x + U.sunRect.w / 2, y: U.sunRect.y + 11 * s };
    U.hintBaseY = R.dh - 28 * s;
    const cw = 26 * s, ch = 36 * s, cg = 4 * s;
    const startX = U.sunRect.x + U.sunRect.w + 4 * s;
    U.cards = deck().map((kind, i) => ({
      kind,
      x: startX + i * (cw + cg),
      y: 8 * s,
      w: cw, h: ch,
    }));
    U.shovelRect = { x: startX + (n - 1) * (cw + cg), y: 8 * s, w: cw, h: ch };
    // A dark seed-bank strip behind the packets ties the row together.
    U.bankRect = {
      x: startX - 3 * s, y: 4 * s,
      w: n * cw + (n - 1) * cg + 6 * s,
      h: ch + 12 * s,
    };
    const ids = ['pause', 'full', 'in', 'out', 'reset', 'orbit', 'wave', 'sun', 'cd', 'music', 'lang'];
    const bw = 13 * s, bh = 13 * s, gap = 3 * s;
    const btnsW = ids.length * bw + (ids.length - 1) * gap;
    const waveX = R.dw - 8 * s - ww;
    const btnLeft = R.dw - 6 * s - btnsW;
    const rowRight = startX + n * cw + (n - 1) * cg;
    // When the full seed row reaches the top-right controls, move that whole
    // cluster (wave plate + view buttons) down into the bottom-left corner.
    if (rowRight > Math.min(waveX, btnLeft) - 4 * s) {
      const clusterH = 14 * s + 4 * s + bh;
      const waveY = R.dh - 8 * s - clusterH;
      U.waveRect = { x: 8 * s, y: waveY, w: ww, h: 14 * s };
      const by = waveY + 14 * s + 4 * s;
      U.viewBtns = ids.map((id, i) => ({
        id, x: 8 * s + (ids.length - 1 - i) * (bw + gap), y: by, w: bw, h: bh,
      }));
    } else {
      U.waveRect = { x: waveX, y: 8 * s, w: ww, h: 14 * s };
      const by = U.waveRect.y + U.waveRect.h + 4 * s;
      U.viewBtns = ids.map((id, i) => ({
        id, x: R.dw - 6 * s - bw - i * (bw + gap), y: by, w: bw, h: bh,
      }));
    }
    // Level progress, bottom-right: a rail with a zombie head, flags at the
    // halfway and final waves, and the wave count underneath.
    U.progRect = { x: R.dw - 8 * s - 80 * s, y: R.dh - 6 * s - 26 * s, w: 80 * s, h: 26 * s };
    // Sandbox seed-page picker: a column of page buttons under the page chip.
    U.pageItems = null;
    if (U.pageMenu && U.pageRect) {
      const labels: string[] = CARD_PAGES.map((_, i) => tf('pageChip', { n: i + 1, name: pageLabel(i) }));
      let lw = 0;
      for (const l of labels) lw = Math.max(lw, PX.width(l));
      const ph = 12 * s, pw = lw * s + 14 * s, py = U.pageRect.y + U.pageRect.h + 3 * s;
      U.pageItems = labels.map((label, i) => ({ label, page: i, x: U.pageRect.x, y: py + i * 13 * s, w: pw, h: ph }));
    }
  }
  function inRect(r, x, y) { return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  // Generous hit radius so moving suns, including ones being pulled by Ra,
  // stay easy to click on mouse and touch.
  function sunHitRadius() { return Math.max(18 * U.s, 22 * R.dpr); }
  function plate(x, y, w, h, o: any = {}) {
    const c = U.ctx, s = U.s;
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const a = o.alpha === undefined ? 1 : o.alpha;
    if (a !== 1) c.globalAlpha = a;
    c.fillStyle = o.bd || COLR.bd;
    c.fillRect(x + s, y, w - 2 * s, h); c.fillRect(x, y + s, w, h - 2 * s);
    c.fillStyle = o.bg || COLR.bg;
    c.fillRect(x + 2 * s, y + s, w - 4 * s, h - 2 * s); c.fillRect(x + s, y + 2 * s, w - 2 * s, h - 4 * s);
    if (o.hi) { c.fillStyle = o.hi; c.fillRect(x + 2 * s, y + s, w - 4 * s, s); }
    if (a !== 1) c.globalAlpha = 1;
  }
  function text(str, x, y, col, o: any = {}) { PX.draw(U.ctx, str, x, y, U.s, col || COLR.tx, o); }
  // Largest integer pixel-font scale (up to base) that keeps str inside maxW.
  function fitScale(str, base, maxW) {
    const w = PX.width(str);
    let k = base;
    while (k > 1 && w * k > maxW) k--;
    return k;
  }
  function sunIcon(cx, cy, r) {
    const img = PLANT_ICON.cvs.sunlight;
    if (!img) return;
    const half = Math.round(1.85 * r);
    U.ctx.drawImage(img, Math.round(cx) - half, Math.round(cy) - half, half * 2, half * 2);
  }
  function peaIcon(x, y) {
    const c = U.ctx, s = U.s;
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s)); };
    P(10, 14, 2.2, 9, '#4a7a2c'); P(5, 17, 6, 2, '#5f9134'); P(12, 19.5, 7, 2, '#6fa43c'); P(6, 15.5, 4, 2, '#74a544');
    P(11, 8, 9, 8, '#86c84a'); P(12, 6.6, 7, 2, '#86c84a'); P(12, 15, 7, 2, '#86c84a'); P(19, 9.5, 4.5, 4.5, '#86c84a'); P(22.6, 9.8, 2, 4, '#558d2c'); P(23.6, 11, 1, 1.6, '#243f18');
    P(15.6, 8.6, 2.2, 2.4, '#f2ead6'); P(16.2, 8.8, 1.1, 2, '#15130f'); P(12.4, 7.2, 2.2, 1.1, '#a8dc66');
  }
  function sunflowerIcon(x, y) {
    const c = U.ctx, s = U.s;
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s)); };
    P(12, 15, 2.2, 8, '#4a7a2c'); P(7, 18, 6, 2, '#5f9134'); P(13, 20, 6, 2, '#6fa43c');
    const cx = 13, cy = 10;
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; P(cx + Math.cos(a) * 7.1 - 1.5, cy + Math.sin(a) * 7.1 - 1.5, 3, 3, i % 2 ? '#e9b43c' : '#f4ce60'); }
    P(9, 6, 8, 8, '#7b4f28'); P(10, 7, 6, 6, '#94653a');
    P(11, 9, 1.4, 2, '#15130f'); P(14, 9, 1.4, 2, '#15130f'); P(11.4, 12, 3.6, 1, '#15130f');
  }
  function wallIcon(x, y) {
    const c = U.ctx, s = U.s;
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s)); };
    P(8, 7, 11, 18, '#d9a854'); P(7, 10, 13, 12, '#d9a854'); P(9, 6, 9, 20, '#d9a854');
    P(9, 7, 9, 1.6, '#eac47c'); P(7, 11, 1.4, 8, '#eac47c');
    P(10, 13, 2, 4, '#f2ead6'); P(16, 13, 2, 4, '#f2ead6');
    P(10.6, 14, 1.2, 2.6, '#15130f'); P(16.6, 14, 1.2, 2.6, '#15130f');
    P(12, 20, 3, .9, '#8a6230'); P(12, 22, 3, .9, '#8a6230');
  }
  function potatoIcon(x, y) {
    const c = U.ctx, s = U.s;
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s)); };
    P(12, 7, 1.6, 5, '#5f9134'); P(11.4, 5, 2.8, 2.4, '#d8323a'); P(12.1, 5.3, 1.4, 1.2, '#ffd97a');
    P(7, 17, 13, 7, '#b07c42'); P(8, 13, 11, 7, '#c08c52'); P(9, 11, 9, 4, '#c99a5f');
    P(11, 17, 1.4, 1.4, '#8a5f33'); P(16, 15, 1.4, 1.4, '#8a5f33'); P(9, 19, 1.2, 1.2, '#8a5f33');
    P(10.5, 17, 1.8, 3, '#f2ead6'); P(15, 17, 1.8, 3, '#f2ead6');
    P(11, 18, 1, 1.6, '#15130f'); P(15.5, 18, 1, 1.6, '#15130f');
    P(12.5, 21, 2, .8, '#5a3a1c');
  }
  function iceIcon(x, y) {
    const c = U.ctx, s = U.s;
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s)); };
    P(8, 18, 11, 6, '#5fb8e8'); P(7, 13, 12, 7, '#8fd8e8'); P(9, 10, 9, 9, '#b8ecf4'); P(10, 8, 7, 4, '#d8f8ff');
    P(7, 12, 2, 2, '#d8f8ff'); P(17, 12, 2, 2, '#d8f8ff'); P(11, 6.5, 2, 2, '#d8f8ff'); P(14, 6.5, 2, 2, '#d8f8ff');
    P(10, 15, 2, 3.4, '#f2ead6'); P(14.5, 15, 2, 3.4, '#f2ead6');
    P(10.5, 16, 1.2, 2.2, '#15130f'); P(15, 16, 1.2, 2.2, '#15130f');
    P(12, 19.5, 2.6, .8, '#2a6a7a');
  }
  function cherryIcon(x, y) {
    const c = U.ctx, s = U.s;
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s)); };
    P(12, 6, 1.4, 7, '#4a7a2c'); P(15.5, 5, 1.4, 8, '#4a7a2c'); P(12.4, 5, 4, 1.4, '#6fa43c');
    P(6.5, 13, 7, 7, '#a8262a'); P(7.5, 14, 5, 5, '#d8323a'); P(8, 14.4, 2, 1.4, '#f06860');
    P(14, 15, 7, 7, '#a8262a'); P(15, 16, 5, 5, '#c42c30'); P(15.5, 16.4, 2, 1.4, '#e85a50');
    P(8.8, 15.2, 1.6, 2.6, '#f2ead6'); P(11, 15.2, 1.6, 2.6, '#f2ead6');
    P(9.2, 15.8, .8, 1.6, '#15130f'); P(11.4, 15.8, .8, 1.6, '#15130f');
    P(16.2, 17.2, 1.6, 2.6, '#f2ead6'); P(18.4, 17.2, 1.6, 2.6, '#f2ead6');
    P(16.6, 17.8, .8, 1.6, '#15130f'); P(18.8, 17.8, .8, 1.6, '#15130f');
  }
  function repeaterIcon(x, y) {
    const c = U.ctx, s = U.s;
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s)); };
    P(10, 15, 2.2, 9, '#4a7a2c'); P(5, 18, 6, 2, '#5f9134'); P(13, 20.5, 6, 2, '#6fa43c'); P(6, 16.5, 4, 2, '#74a544');
    P(9, 7, 10, 9, '#86c84a'); P(10, 6, 8, 1.6, '#86c84a'); P(10, 16, 8, 1.6, '#86c84a');
    P(18, 8, 5, 3.4, '#86c84a'); P(22.4, 8.6, 1.8, 2.2, '#558d2c');
    P(18, 12.6, 5, 3.4, '#86c84a'); P(22.4, 13.2, 1.8, 2.2, '#558d2c');
    P(14, 9, 2.2, 2.4, '#f2ead6'); P(14.6, 9.2, 1.1, 2, '#15130f');
    P(10.2, 7.8, 2.2, 1.1, '#a8dc66');
  }
  function snowIcon(x, y) {
    const c = U.ctx, s = U.s;
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s)); };
    P(10, 15, 2.2, 9, '#4a7a2c'); P(5, 18, 6, 2, '#5f9134'); P(12, 19.5, 7, 2, '#6fa43c'); P(6, 15.5, 4, 2, '#74a544');
    P(10, 7, 10, 9, '#7fd8e8'); P(11, 5.6, 8, 2, '#7fd8e8'); P(11, 16, 8, 2, '#7fd8e8');
    P(19, 9, 5, 5, '#7fd8e8'); P(22.6, 9.3, 2, 4, '#3f9fc0'); P(23.6, 10.5, 1, 1.6, '#173a4a');
    P(14.4, 8.4, 2.2, 2.4, '#f2ead6'); P(15, 8.6, 1.1, 2, '#15130f');
    P(11.2, 6.8, 2.2, 1.1, '#c8f4ff');
    P(8.6, 5.4, 1.6, 1.6, '#e8fcff'); P(20, 6.4, 1.4, 1.4, '#e8fcff');
  }
  function chompIcon(x, y) {
    const c = U.ctx, s = U.s;
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s)); };
    P(9, 24, 4, 7, '#4a7a2c'); P(4, 27, 6, 2, '#5f9134'); P(15, 28, 7, 2, '#6fa43c'); P(5, 25, 4, 2, '#74a544'); P(17, 24, 5, 2, '#5f9134');
    P(11, 21, 2.4, 6, '#7a3f8f');
    P(8, 9, 12, 7, '#6fae3c'); P(18, 11, 5, 4, '#6fae3c');
    P(8, 17, 12, 5, '#5f9a32'); P(18, 16, 5, 4, '#5f9a32');
    P(12, 13, 9, 4, '#4a1420'); P(19, 13, 2, 4, '#2a0a12');
    P(13, 13, 1.4, 1.6, '#f2ead6'); P(16, 13.4, 1.4, 1.6, '#f2ead6');
    P(13.4, 15.4, 1.4, 1.6, '#f2ead6'); P(16.4, 15.4, 1.4, 1.6, '#f2ead6');
    P(11, 9.6, 2, 2.4, '#f2ead6'); P(11.6, 10, 1.1, 1.8, '#15130f');
    P(9, 10, 2.2, 1.2, '#8fd45a');
  }
  function drawCardIcon(kind, x, y) {
    if (kind === 'pea') peaIcon(x, y);
    else if (kind === 'sun') sunflowerIcon(x, y);
    else if (kind === 'wall') wallIcon(x, y);
    else if (kind === 'potato') potatoIcon(x, y);
    else if (kind === 'ice') iceIcon(x, y);
    else if (kind === 'cherry') cherryIcon(x, y);
    else if (kind === 'repeater') repeaterIcon(x, y);
    else if (kind === 'snowpea') snowIcon(x, y);
    else if (kind === 'chomp') chompIcon(x, y);
  }
  function shovelIcon(cx, cy, s) {
    const c = U.ctx, u = Math.max(1, Math.round(s * .9));
    const P = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(a * u), Math.round(b * u), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(h * u))); };
    c.save();
    c.translate(Math.round(cx), Math.round(cy));
    c.rotate(-.55);
    P(-1.7, -8.6, 3.4, 2.2, '#8a5a2c');
    P(-.8, -8.6, 1.6, 9.6, '#a06a34');
    P(-1.5, -8, 1, 8.4, '#c08a4a');
    P(-3.2, 1, 6.4, 5.2, '#55635f');
    P(-2.6, 1.4, 5.2, 3.6, '#b6c2be');
    P(-2.6, 4, 5.2, 1.3, '#8d9894');
    c.restore();
  }
  function orbitIcon(cx, cy, s, on) {
    const c = U.ctx, r = 4.1 * s;
    const col = on ? COLR.amber : COLR.dim;
    c.save();
    c.translate(Math.round(cx), Math.round(cy));
    c.strokeStyle = col; c.lineWidth = Math.max(1, Math.round(.72 * s));
    c.beginPath(); c.arc(0, 0, r, -.55 * PI, .95 * PI); c.stroke();
    const a = .95 * PI, ax = Math.cos(a) * r, ay = Math.sin(a) * r;
    const tx = -Math.sin(a), ty = Math.cos(a), nx = Math.cos(a), ny = Math.sin(a);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(ax + tx * 2.3 * s, ay + ty * 2.3 * s);
    c.lineTo(ax + nx * 1.5 * s - tx * .5 * s, ay + ny * 1.5 * s - ty * .5 * s);
    c.lineTo(ax - nx * 1.5 * s - tx * .5 * s, ay - ny * 1.5 * s - ty * .5 * s);
    c.closePath(); c.fill();
    c.restore();
  }
  function zombieIcon(x, y) {
    const img = MC_ASSET?.atlas.image;
    if (!img?.width) return;
    const [u, v] = MC_DATA.cells[MC_DATA.zombieHead];
    const c = U.ctx, s = U.s;
    c.save();
    c.imageSmoothingEnabled = false;
    for (const layer of [8, 40])
      c.drawImage(img, u + layer, v + 8, 8, 8, Math.round(x), Math.round(y), 8 * s, 8 * s);
    c.restore();
  }

  const DOT_CACHE = {};
  function paperDots(kind) {
    let h = 2166136261;
    for (let i = 0; i < kind.length; i++) h = Math.imul(h ^ kind.charCodeAt(i), 16777619) >>> 0;
    const out = [];
    for (let i = 0; i < 10; i++) {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      const a = (h >>> 8) % 997 / 997;
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      const b = (h >>> 8) % 997 / 997;
      out.push([a, b]);
    }
    return out;
  }

  // One seed packet.  The 3D icon sits in a recessed cream window, over a
  // contact shadow, with the sun cost on a green strip below.
  function seedPacket(card, y, st) {
    const c = U.ctx, s = U.s, x = card.x, w = card.w, h = card.h, def = PLANT[card.kind];
    const P = (a, b, ww, hh, col) => {
      c.fillStyle = col;
      c.fillRect(Math.round(a), Math.round(b), Math.max(1, Math.round(ww)), Math.max(1, Math.round(hh)));
    };
    const px = x + 2 * s, py = y + 2 * s, pw = w - 4 * s, ph = h - 4 * s;

    P(x + 2 * s, y + 3 * s, w, h, 'rgba(2,5,3,.4)');
    P(x, y, w, h, st.sel ? '#e0a63e' : (st.hov ? '#c99a45' : PKT.frame));
    P(x, y, w, s, st.sel ? PKT.goldHi : PKT.frameHi);
    P(x, y + h - s, w, s, PKT.frameLo);
    P(x + w - s, y, s, h, PKT.frameLo);
    const stud = st.sel ? PKT.goldHi : PKT.gold;
    P(x + s, y + s, s, s, stud); P(x + w - 2 * s, y + s, s, s, stud);
    P(x + s, y + h - 2 * s, s, s, stud); P(x + w - 2 * s, y + h - 2 * s, s, s, stud);

    P(px, py, pw, ph, PKT.paper);
    P(px + s, py + s, pw - 2 * s, s, 'rgba(255,252,238,.5)');
    const dots = DOT_CACHE[card.kind] || (DOT_CACHE[card.kind] = paperDots(card.kind));
    for (const dd of dots) P(px + s + dd[0] * (pw - 2 * s), py + s + dd[1] * (ph - 3 * s), s, s, 'rgba(120,96,56,.13)');

    // recessed picture window
    const wx = x + 3 * s, wy = y + 3 * s, ww = w - 6 * s, wh = 21 * s;
    P(wx, wy, ww, wh, PKT.well);
    P(wx, wy, ww, s, PKT.wellShade);
    P(wx, wy, s, wh, 'rgba(92,72,42,.16)');
    P(wx, wy + wh - s, ww, s, PKT.wellLight);
    P(wx + ww - s, wy, s, wh, PKT.wellLight);
    const img = PLANT_ICON.cvs[card.kind];
    if (img) {
      const isz = Math.round(19 * s);
      const ix = Math.round(wx + (ww - isz) / 2), iy = Math.round(wy + wh - isz - .8 * s);
      P(wx + ww * .27, wy + wh - 3.2 * s, ww * .46, 1.4 * s, 'rgba(60,44,20,.2)');
      if (!st.ready) c.globalAlpha = .45;
      c.drawImage(PLANT_ICON.shadow[card.kind], ix + Math.round(1.1 * s), iy + Math.round(1.3 * s), isz, isz);
      c.drawImage(img, ix, iy, isz, isz);
      c.globalAlpha = 1;
    } else drawCardIcon(card.kind, x, y);

    // cost strip
    const by = y + 26 * s, bh = h - 28 * s;
    P(px, by, pw, bh, PKT.band);
    P(px, by, pw, s, st.sel ? PKT.goldHi : PKT.gold);
    P(px, by + bh - s, pw, s, PKT.bandLo);
    if (!st.ok) P(px, py, pw, ph, 'rgba(28,40,48,.34)');
    const txt = '' + def.cost, cs = Math.max(1, s - 1);
    const tw = PX.width(txt) * cs, sunW = 4.4 * s, gap = .9 * s;
    const bx = x + (w - (sunW + gap + tw)) / 2;
    sunIcon(bx + sunW / 2, by + bh / 2, 2.0 * s);
    PX.draw(c, txt, bx + sunW + gap, by + (bh - 7 * cs) / 2, cs, st.ok ? '#f8efd6' : '#d59276', { shadow: '#12100a' });

    if (st.sel) P(px, py + ph - s, pw, s, 'rgba(199,140,44,.9)');

    if (!st.ready) {
      const frac = clamp(G.cool[card.kind] / def.cd, 0, 1);
      P(px, py, pw, ph * frac, 'rgba(5,9,6,.82)');
      text('' + Math.ceil(G.cool[card.kind]), x + w / 2, y + 14 * s, '#e9dec2', { align: 'center', shadow: '#140f08' });
    }
    if (st.flash > 0) {
      c.globalAlpha = st.flash * .8;
      P(x, y, w, s, PKT.goldHi); P(x, y + h - s, w, s, PKT.goldHi);
      P(x, y, s, h, PKT.goldHi); P(x + w - s, y, s, h, PKT.goldHi);
      c.globalAlpha = 1;
    }
  }

  function waveProgress() {
    if (G.state === 'won') return 1;
    if (!G.wave) return 0;
    const inWave = G.waveTotal ? clamp(G.waveKilled / G.waveTotal, 0, 1) : 0;
    return clamp((G.wave - 1 + inWave) / maxWaveFor(G.level), 0, 1);
  }

  // The bottom-right wave rail: flags mark the huge waves and the finale,
  // and a zombie head walks along it as the level is cleared.
  function progressBar() {
    const c = U.ctx, s = U.s, pr = U.progRect; if (!pr) return;
    const x = Math.round(pr.x), y = Math.round(pr.y), w = pr.w, h = pr.h;
    const P = (a, b, ww, hh, col) => { c.fillStyle = col; c.fillRect(Math.round(a), Math.round(b), Math.max(1, Math.round(ww)), Math.max(1, Math.round(hh))); };
    plate(x, y, w, h, { bg: COLR.bg, bd: COLR.bd, hi: 'rgba(232,176,74,.26)' });
    const rx = x + 5 * s, rw = w - 10 * s, ry = y + 13 * s, rh = 4 * s;
    P(rx - s, ry - s, rw + 2 * s, rh + 2 * s, '#241a10');
    P(rx, ry, rw, rh, '#191309');
    const f = waveProgress();
    const fw = Math.round(rw * f);
    if (fw > 0) {
      P(rx, ry, fw, rh, '#b8462f');
      P(rx, ry, fw, s, '#d8654a');
      P(rx, ry + rh - Math.max(1, Math.round(s * .5)), fw, Math.max(1, Math.round(s * .5)), '#8f3122');
    }
    for (let i = 1; i < maxWaveFor(G.level); i++) P(rx + Math.round(rw * i / maxWaveFor(G.level)), ry, 1, rh, 'rgba(10,8,5,.45)');
    const flag = (fx, big) => {
      const ph = (big ? 11 : 8) * s, px = Math.round(fx - Math.round(s * .5));
      P(px, ry - ph, s, ph, big ? '#7a5a2c' : '#6b4a2a');
      P(px - Math.round(s * .3), ry - ph - s, Math.max(1, Math.round(s * 1.6)), s, big ? PKT.goldHi : '#c9b98e');
      const fw2 = (big ? 5.2 : 3.8) * s, fh2 = (big ? 4 : 3) * s, notch = fw2 * .36;
      const fx2 = fx + s * .5, fy2 = ry - ph + s;
      c.fillStyle = big ? PKT.gold : '#e2d6b4';
      c.beginPath();
      c.moveTo(fx2, fy2);
      c.lineTo(fx2 + fw2, fy2);
      c.lineTo(fx2 + fw2 - notch, fy2 + fh2 * .5);
      c.lineTo(fx2 + fw2, fy2 + fh2);
      c.lineTo(fx2, fy2 + fh2);
      c.closePath(); c.fill();
      P(fx2 + Math.round(fw2 * .18), fy2 + Math.round(fh2 * .42), Math.max(1, Math.round(fw2 * .5)), Math.max(1, Math.round(fh2 * .2)), big ? '#a87a22' : '#b3a681');
    };
    flag(rx + rw * .5, false);
    flag(rx + rw - 7 * s, true);
    // the head walks the rail
    const mx = Math.round(rx + rw * f), my = Math.round(ry + rh / 2);
    zombieIcon(mx - 4 * s, my - 4 * s);
    const pv = G.state === 'won' ? t('clear') : (G.wave ? waveText(G.level, Math.min(G.wave, maxWaveFor(G.level))) + '/' + maxWaveFor(G.level) : t('ready'));
    const cs = Math.max(1, s - 2);
    PX.draw(c, pv, x + 5 * s, y + h - 3 * s - 7 * cs, cs, G.state === 'won' ? PKT.goldHi : COLR.dim, { shadow: '#100e08' });
    if (G.best > 0) PX.draw(c, tf('bestPlain', { n: G.best }), x + w - 5 * s, y + h - 3 * s - 7 * cs, cs, COLR.dim, { align: 'right', alpha: .75 });
  }

  function init() {
    const cv = document.getElementById('hud') as HTMLCanvasElement;
    U.ctx = cv.getContext('2d'); U.ctx.imageSmoothingEnabled = false;
    U.touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    const pos = e => [e.clientX * R.dpr, e.clientY * R.dpr];
    const onHud = (x, y) => U.cards.some(c => inRect(c, x, y)) || inRect(U.sunRect, x, y) || inRect(U.shovelRect, x, y) || inRect(U.levelRect, x, y) || inRect(U.pageRect, x, y) || inRect(U.waveRect, x, y) || inRect(U.restartRect, x, y) || inRect(U.nextRect, x, y) || (U.viewBtns && U.viewBtns.some(b => inRect(b, x, y))) || (U.pageItems && U.pageItems.some(it => inRect(it, x, y)));

    window.addEventListener('pointerdown', e => {
      if (menuState.open) return;
      audioInit();
      const [x, y] = pos(e);
      U.touch = e.pointerType !== 'mouse'; U.mx = x; U.my = y; U.inside = true;
      U.ptrs.set(e.pointerId, { x, y, x0: x, y0: y });
      if (U.ptrs.size === 1) {
        const pan = e.button === 1 || e.button === 2 || e.shiftKey;
        U.press = { id: e.pointerId, button: e.button, x: x, y: y, x0: x, y0: y, moved: 0, hud: onHud(x, y), mode: pan ? 'pan' : (CAM.orbitOn ? 'orbit' : 'none') };
        if (!pan && e.button === 0 && !U.press.hud) {
          const i = cartAt(x,y);
          if (i >= 0) Object.assign(U.press, { mode: 'cart', cart: i, startRow: G.cartRows[i] });
        }
        U.pinch = null;
      } else if (U.ptrs.size === 2) {
        U.press = null;
        const [a, b] = [...U.ptrs.values()];
        U.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      }
      e.preventDefault();
    }, { passive: false });

    window.addEventListener('pointermove', e => {
      if (menuState.open) return;
      const [x, y] = pos(e); U.mx = x; U.my = y; U.inside = true;
      if (e.pointerType !== 'mouse') U.touch = true;
      const p = U.ptrs.get(e.pointerId);
      if (!p) return;
      if (U.ptrs.size >= 2) {
        p.x = x; p.y = y;
        const [a, b] = [...U.ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        if (U.pinch) { camPan(cx - U.pinch.cx, cy - U.pinch.cy); camZoomAt(d / U.pinch.d, cx, cy); }
        U.pinch = { d, cx, cy };
        return;
      }
      const pr = U.press; if (!pr || pr.id !== e.pointerId) { p.x = x; p.y = y; return; }
      const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y;
      pr.moved = Math.max(pr.moved, Math.hypot(x - pr.x0, y - pr.y0));
      if (pr.hud) return;
      if (pr.mode === 'cart' && pr.moved >= 10 * R.dpr) {
        const cx = cellX(tracks[pr.cart].col);
        const a = proj(cx,0,0), b = proj(cx,0,LAWN.cell);
        const vx = b.x-a.x, vy = b.y-a.y;
        const offset = ((x-pr.x0)*vx + (y-pr.y0)*vy) / (vx*vx+vy*vy);
        if (Number.isFinite(offset)) moveCart(G, pr.cart, pr.startRow + Math.round(offset));
      } else if (pr.mode === 'orbit') { if (CAM.orbitOn && pr.moved > 10 * R.dpr) camOrbit(dx, dy); }
      else if (pr.mode === 'pan') { if (pr.moved > 4 * R.dpr) camPan(dx, dy); }
    });

    const up = e => {
      const p = U.ptrs.get(e.pointerId); if (!p) return;
      U.ptrs.delete(e.pointerId);
      const pr = U.press;
      if (pr && pr.id === e.pointerId) {
        U.press = null;
        if (e.type === 'pointerup' && pr.button === 0 && pr.moved < 10 * R.dpr) tap(p.x, p.y);
        if (e.type === 'pointerup' && pr.button === 2 && pr.moved <= 4 * R.dpr && G.selected && G.state === 'play') {
          G.selected = null;
          clearHover();
        }
      }
      if (U.ptrs.size < 2) U.pinch = null;
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('pointerleave', () => { if (!U.ptrs.size) U.inside = false; });
    window.addEventListener('contextmenu', e => e.preventDefault());

    window.addEventListener('wheel', e => {
      if (menuState.open) return;
      const [x, y] = pos(e), d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      camZoomAt(Math.exp(-clamp(d, -180, 180) * (e.ctrlKey ? .012 : .0022)), x, y);
      e.preventDefault();
    }, { passive: false });

    window.addEventListener('keydown', e => {
      audioInit();
      const k = e.key, kk = k.toLowerCase();
      if (menuState.open || e.ctrlKey || e.metaKey || e.altKey) return;
      U.keys.add(kk);
      const slot = seedKeys.indexOf(kk);
      if (slot >= 0 && G.state === 'play') {
        if (!e.repeat && deck()[slot]) selectSeed(deck()[slot]);
        e.preventDefault();
      }
      else if (k === 'Tab') {
        if (G.sandbox) { U.pageMenu = false; setPage((G.cardPage || 0) + 1); }
        e.preventDefault();
      }
      else if (k === 'Escape' || kk === 'p') {
        if (menuState.open || G.state !== 'play' || e.repeat) return;
        G.paused = !G.paused;
        U.pageMenu = false;
        clearHover();
        e.preventDefault();
      }
      else if (kk === 'b') { toggleShovel(); e.preventDefault(); }
      else if (kk === 'o') { CAM.orbitOn = !CAM.orbitOn; sfx('ui'); e.preventDefault(); }
      else if (kk === 'm') { AU.toggle(); }
      else if (k === '0') { camReset(); e.preventDefault(); }
      else if (k === '+' || k === '=') { camZoomBy(1.18); e.preventDefault(); }
      else if (k === '-' || k === '_') { camZoomBy(1 / 1.18); e.preventDefault(); }
      else if (k === '[') { camOrbit(-60, 0); e.preventDefault(); }
      else if (k === ']') { camOrbit(60, 0); e.preventDefault(); }
      else if (kk === 'r' && (G.state === 'over' || G.state === 'won')) { newGame(); }
      else if (kk === 'n' && (G.state === 'won' || G.state === 'over')) { startLevelTransition(nextLevel(G.level)); }
      else if (kk.startsWith('arrow') || 'wasd'.includes(kk)) e.preventDefault();
    });
    window.addEventListener('keyup', e => U.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => U.keys.clear());

    Object.assign(HOOKS, {
      banner, clearBanner, deny, sunFly, clearHover,
      resetUI: reset,
      bannerForWave(level, wave) {
        const final = wave === maxWaveFor(level);
        if (final || wave % 5 === 0) {
          HOOKS.bannerWarning(final ? t('finalWave') : t('hugeWave'), 2.35);
        } else banner(waveText(level, wave), 2.1, 0);
      },
      bannerWarning(txt, dur = 2.35) {
        U.msg = { text: txt, t: 0, dur, big: true, warning: true };
      },
    });
    layout(); UI_READY = true;
  }

  function camKeys(dt) {
    if (!U.keys.size) return;
    let kx = 0, ky = 0;
    if (U.keys.has('arrowleft')) kx += 1;
    if (U.keys.has('arrowright')) kx -= 1;
    if (U.keys.has('arrowup')) ky += 1;
    if (U.keys.has('arrowdown')) ky -= 1;
    if (kx || ky) camPan(kx * R.dh * .9 * dt, ky * R.dh * .9 * dt);
  }

  function reset() {
    U.msg = null; U.coins.length = 0; U.bump = 0; U.deny = 0; U.hintT = 15; U.overT = 0;
    U.flash = {}; U.wasCool = {};
    U.hoverCard = -1; U.hoverSun = null; U.hoverCell = null; U.hoverShovel = false; U.restartRect = null; U.nextRect = null;
    U.hoverNext = false; U.hoverLevel = false; U.hoverPage = false; U.cursor = '';
    U.pageMenu = false; U.pageItems = null; U.hoverPageItem = -1;
    if (U.ctx) U.ctx.clearRect(0, 0, R.dw, R.dh);
  }
  // Seed pages are locked in normal play and free to pick in sandbox mode.
  function setPage(p) {
    if (!G.sandbox) return;
    const n = CARD_PAGES.length;
    p = ((p | 0) % n + n) % n;
    if (p === (G.cardPage || 0)) return;
    G.cardPage = p;
    G.selected = null;
    clearHover();
    layout();
    sfx('ui');
  }
  function tapPage() {
    if (!G.sandbox) { deny(); return; }
    U.pageMenu = !U.pageMenu;
    layout();
    sfx('ui');
  }
  function banner(txt, dur, big) { U.msg = { text: txt, t: 0, dur, big: !!big }; }
  function clearBanner() { U.msg = null; }
  function deny() { U.deny = .45; sfx('deny'); }
  function clearHover() { U.hoverCell = null; setHoverCell(null); }
  function sunFly(x, y, z, val) {
    layout(); const p = proj(x, y, z);
    U.coins.push({ x: p.x, y: p.y, t: 0, dur: .52, val });
  }
  function tap(x, y) {
    if (U.pageMenu) {
      let hit = null;
      if (U.pageItems) for (const it of U.pageItems) if (inRect(it, x, y)) { hit = it; break; }
      U.pageMenu = false;
      if (hit) { setPage(hit.page); sfx('ui'); }
      layout();
      return;
    }
    if (U.viewBtns) for (const b of U.viewBtns) if (inRect(b, x, y)) {
      const sandboxOnly = b.id === 'wave' || b.id === 'sun' || b.id === 'cd';
      if (sandboxOnly && !G.sandbox) { deny(); return; }
      if ((b.id === 'in' || b.id === 'out') && !CAM.orbitOn) { deny(); return; }
      if (b.id === 'pause') {
        if (G.state !== 'play') return;
        G.paused = !G.paused;
        U.pageMenu = false;
        clearHover();
        sfx('ui'); return;
      }
      if (b.id === 'full') {
        if (!fullscreenSupported()) { deny(); return; }
        if (isFullscreen()) cancelAutoFullscreen();
        toggleFullscreen();
        sfx('ui'); return;
      }
      if (b.id === 'in') camZoomBy(1.24);
      else if (b.id === 'out') camZoomBy(1 / 1.24);
      else if (b.id === 'lang') { toggleLang(); layout(); }
      else if (b.id === 'orbit') { CAM.orbitOn = !CAM.orbitOn; U.press = null; }
      else if (b.id === 'reset') camReset();
      else if (b.id === 'music') U.musicOn = !U.musicOn;
      else if (G.paused || G.state !== 'play') return;
      else if (b.id === 'cd') {
        G.noCool = !G.noCool;
        if (G.noCool) for (const k in G.cool) G.cool[k] = 0;
        U.bump = 1;
      } else if (b.id === 'wave') {
        if (G.wave >= maxWaveFor(G.level)) return;
        startWave(SIM);
      } else if (b.id === 'sun') {
        if (G.savedSun === undefined) {
          G.savedSun = G.sun;
          G.sun = 99999;
        } else {
          G.sun = G.savedSun;
          G.savedSun = undefined;
        }
        U.bump = 1;
      }
      sfx('ui'); return;
    }
    if (G.paused) {
      // Planting, digging and sun collection stay available while paused.
      if (inRect(U.pageRect, x, y)) { tapPage(); return; }
      if (inRect(U.shovelRect, x, y)) { toggleShovel(); return; }
      for (const card of U.cards) if (inRect(card, x, y)) { selectSeed(card.kind); return; }
      let bestSun = null, sunD = 1e9;
      for (const s of G.suns) {
        const p = proj(s.x, s.y, s.z), d = Math.hypot(p.x - x, p.y - y);
        if (d < sunD && d < sunHitRadius()) { sunD = d; bestSun = s; }
      }
      if (bestSun) { collectSunAt(bestSun); return; }
      const cell = pickCell(x, y);
      if (cell && G.shovel) shovelAt(cell.row, cell.col);
      else if (cell && G.selected) tryPlant(cell.row, cell.col);
      return;
    }
    // The level chip takes the full terrain-break transition as well.
    if (inRect(U.levelRect, x, y) && G.state !== 'transition') { startLevelTransition(nextLevel(G.level)); return; }
    if (inRect(U.pageRect, x, y)) { tapPage(); return; }
    if (G.state === 'over' || G.state === 'won') {
      if (inRect(U.nextRect, x, y)) startLevelTransition(nextLevel(G.level));
      else if (inRect(U.restartRect, x, y)) newGame();
      return;
    }
    if (inRect(U.shovelRect, x, y)) { toggleShovel(); return; }
    for (const card of U.cards) if (inRect(card, x, y)) { selectSeed(card.kind); return; }
    let best = null, bd = 1e9;
    for (const s of G.suns) {
      const p = proj(s.x, s.y, s.z), d = Math.hypot(p.x - x, p.y - y);
      if (d < bd && d < sunHitRadius()) { bd = d; best = s; }
    }
    if (best) { collectSunAt(best); return; }
    const cell = pickCell(x, y);
    if (cell && G.shovel) shovelAt(cell.row, cell.col);
    else if (cell && G.selected) tryPlant(cell.row, cell.col);
    else if (cell) {
      const base = G.grid[cell.row][cell.col];
      const plant = base?.rider || base;
      if (plant) fireCoconut(SIM, plant);
    }
  }

  function update(dt) {
    layout();
    // A packet flashes its brass frame the moment it comes off cooldown.
    for (const kind of deck()) {
      const cool = G.noCool ? 0 : (G.cool[kind] || 0);
      if (cool <= 0 && (U.wasCool[kind] || 0) > 0) U.flash[kind] = 1;
      U.wasCool[kind] = cool;
      if (U.flash[kind]) U.flash[kind] = Math.max(0, U.flash[kind] - dt * 2.2);
    }
    if (G.state === 'play' && !G.paused) U.hintT = Math.max(0, U.hintT - dt);
    if (G.state === 'over' || G.state === 'won') U.overT += dt; else U.overT = 0;
    U.bump = Math.max(0, U.bump - dt * 3.5);
    U.deny = Math.max(0, U.deny - dt * 2.2);
    if (U.msg) { U.msg.t += dt; if (U.msg.t > U.msg.dur + .4) U.msg = null; }
    for (let i = U.coins.length - 1; i >= 0; i--) {
      const c = U.coins[i]; c.t += dt;
      if (c.t >= c.dur) { U.bump = 1; swapRemove(U.coins, i); }
    }
    U.hoverCard = -1;
    for (let i = 0; i < U.cards.length; i++) if (inRect(U.cards[i], U.mx, U.my)) U.hoverCard = i;
    U.hoverRestart = (G.state === 'over' || G.state === 'won') && inRect(U.restartRect, U.mx, U.my);
    U.hoverNext = G.state === 'won' && inRect(U.nextRect, U.mx, U.my);
    U.hoverLevel = G.state !== 'transition' && inRect(U.levelRect, U.mx, U.my);
    U.hoverPage = inRect(U.pageRect, U.mx, U.my);
    U.hoverShovel = inRect(U.shovelRect, U.mx, U.my);
    U.hoverSun = null;
    if (U.inside && G.state === 'play') {
      let bd = 1e9;
      for (const s of G.suns) { const p = proj(s.x, s.y, s.z), d = Math.hypot(p.x - U.mx, p.y - U.my); if (d < bd && d < sunHitRadius()) { bd = d; U.hoverSun = s; } }
    }
    U.hoverCell = null;
    if (U.inside && (G.selected || G.shovel) && G.state === 'play') U.hoverCell = pickCell(U.mx, U.my);
    setHoverCell(U.hoverCell);
    U.hoverView = -1;
    if (U.viewBtns) for (let i = 0; i < U.viewBtns.length; i++) if (inRect(U.viewBtns[i], U.mx, U.my)) U.hoverView = i;
    if (G.state !== 'play') U.pageMenu = false;
    U.hoverPageItem = -1;
    if (U.pageMenu && U.pageItems) for (let i = 0; i < U.pageItems.length; i++) if (inRect(U.pageItems[i], U.mx, U.my)) U.hoverPageItem = i;
    if (U.pageMenu) { U.hoverCard = -1; U.hoverShovel = false; U.hoverLevel = false; U.hoverView = -1; U.hoverPage = false; }
    const cur = U.press?.mode === 'cart' ? 'grabbing' : U.hoverCard >= 0 || U.hoverSun || U.hoverShovel || U.hoverLevel || U.hoverPage || U.hoverNext || U.hoverView >= 0 || U.hoverPageItem >= 0 ? 'pointer' : (U.hoverCell && (G.selected || G.shovel) ? 'crosshair' : cartAt(U.mx,U.my) >= 0 ? 'grab' : 'default');
    if (cur !== U.cursor) { U.cursor = cur; const gl = document.getElementById('gl'); if (gl) gl.style.cursor = cur; }
  }

  function draw(dt) {
    update(dt);
    const c = U.ctx, s = U.s, W = R.dw, H = R.dh;
    c.clearRect(0, 0, W, H);
    const sh = U.deny > 0 ? Math.sin((.45 - U.deny) * 70) * 3 * s * (U.deny / .45) : 0;

    // sun bank
    const sr = U.sunRect;
    plate(sr.x, sr.y, sr.w, sr.h, { bd: U.bump > .1 ? COLR.bdHi : COLR.bd, bg: COLR.bg2, hi: U.bump > .1 ? COLR.amber : null });
    sunIcon(sr.x + sf(sr.w * .5), sr.y + sf(11 * s), 6 * s);
    text('' + G.sun, sr.x + sf(sr.w * .5), sr.y + 22 * s, U.bump > .1 ? '#fff0aa' : COLR.tx, { align: 'center', shadow: '#100e08' });



    // day / night / Egypt level chip
    const lv = U.levelRect;
    if (lv) {
      plate(lv.x, lv.y, lv.w, lv.h, { bd: U.hoverLevel ? COLR.amber : COLR.bd, bg: COLR.bg2, hi: U.hoverLevel ? 'rgba(232,176,74,.3)' : null });
      const ix = lv.x + 7 * s, iy = lv.y + lv.h / 2, nl = nextLevel(G.level);
      // The chip shows the next world.
      if (nl === 0) {
        sunIcon(ix, iy, 2.6 * s);
      } else if (nl === 1) {
        c.fillStyle = '#cdd9ff'; c.beginPath(); c.arc(ix, iy, 3.1 * s, 0, TAU); c.fill();
        c.fillStyle = COLR.bg2; c.beginPath(); c.arc(ix + 1.5 * s, iy - 1.1 * s, 2.5 * s, 0, TAU); c.fill();
      } else if (nl === 6) {
        c.fillStyle = '#cdd9ff'; c.beginPath(); c.arc(ix, iy - 1 * s, 2.8 * s, 0, TAU); c.fill();
        c.fillStyle = COLR.bg2; c.beginPath(); c.arc(ix + 1.4 * s, iy - 1.8 * s, 2.2 * s, 0, TAU); c.fill();
        c.fillStyle = '#54dfda'; c.fillRect(ix - 3.4 * s, iy + 2 * s, 6.8 * s, 1.4 * s);
      } else if (nl === 4) {
        c.fillStyle = '#ffe4a9';
        c.beginPath(); c.moveTo(ix, iy - 4*s); c.lineTo(ix, iy); c.lineTo(ix - 3*s, iy); c.fill();
        c.fillRect(ix + s, iy - 2*s, s, 2*s);
        c.fillStyle = '#54dfda'; c.fillRect(ix - 3*s, iy + s, 6*s, 1.5*s);
      } else if (nl === 7) {
        c.fillStyle = '#d07054';
        c.beginPath(); c.moveTo(ix, iy - 4 * s); c.lineTo(ix + 4.4 * s, iy + 0.2 * s); c.lineTo(ix - 4.4 * s, iy + 0.2 * s); c.closePath(); c.fill();
        c.fillStyle = '#f0e2c4'; c.fillRect(ix - 3 * s, iy + 0.4 * s, 6 * s, 3 * s);
        c.fillStyle = '#6f8da4'; c.fillRect(ix - 0.7 * s, iy + 1.3 * s, 1.4 * s, 2.1 * s);
      } else {
        c.fillStyle = '#e8b04a';
        c.beginPath(); c.moveTo(ix, iy - 3.2 * s); c.lineTo(ix + 3.4 * s, iy + 2.4 * s); c.lineTo(ix - 3.4 * s, iy + 2.4 * s); c.closePath(); c.fill();
        c.fillStyle = '#8a5a24'; c.fillRect(Math.round(ix + .2 * s), Math.round(iy + .2 * s), Math.round(1.2 * s), Math.round(1.8 * s));
      }
      const nextName = levelNameText(nl);
      const ls = Math.max(1, Math.min(s - 1, Math.floor((lv.w - 14*s) / PX.width(nextName))));
      PX.draw(c, nextName, lv.x + 12 * s, lv.y + Math.round((lv.h - 7 * ls) / 2), ls,
        U.hoverLevel ? COLR.amber : COLR.dim, { shadow: '#100e08' });
    }

    // seed page tab: P1 is the day garden, P2 the mushroom patch
    const pg = U.pageRect;
    if (pg) {
      const locked = !G.sandbox;
      const hi = !locked && (U.hoverPage || U.pageMenu);
      plate(pg.x, pg.y, pg.w, pg.h, { bd: hi ? COLR.amber : COLR.bd, bg: COLR.bg2, hi: hi ? 'rgba(232,176,74,.3)' : null, alpha: locked ? .55 : 1 });
      const ps = Math.max(1, s - 1);
      PX.draw(c, tf('pageChip', { n: (G.cardPage || 0) + 1, name: pageName() }), pg.x + 3 * s, pg.y + Math.round((pg.h - 7 * ps) / 2), ps,
        hi ? COLR.amber : COLR.dim, { shadow: '#100e08', alpha: locked ? .5 : 1 });
    }

    // seed bank
    const bk = U.bankRect;
    if (bk) plate(bk.x, bk.y, bk.w, bk.h, { bd: 'rgba(58,47,27,.95)', bg: 'rgba(13,19,14,.78)', hi: 'rgba(232,176,74,.32)' });

    // shovel slot
    const sv = U.shovelRect;
    plate(sv.x, sv.y, sv.w, sv.h, { bd: G.shovel ? COLR.bdHi : (U.hoverShovel ? COLR.amber : COLR.bd), bg: COLR.bg2, hi: G.shovel ? COLR.amber : null });
    shovelIcon(sv.x + sf(sv.w * .5), sv.y + 15 * s, s);
    text(t('dig'), sv.x + sf(sv.w * .5), sv.y + 24 * s, G.shovel ? COLR.amber : COLR.dim, { align: 'center', shadow: '#100e08' });

    // seed packets: the chosen one is drawn last so its lift and glow stay on top
    const keyLabel = (r, key, active) => {
      PX.draw(c, key.toUpperCase(), r.x + r.w / 2, r.y + r.h + s, Math.max(1, s - 1),
        active ? COLR.amber : '#f6ead1', { align: 'center', shadow: '#100e08' });
    };
    keyLabel(sv, 'B', G.shovel);
    const drawCardAt = i => {
      const card = U.cards[i], def = PLANT[card.kind];
      const sel = G.selected === card.kind, hov = U.hoverCard === i && !sel;
      const ok = G.sun >= def.cost, ready = G.noCool || G.cool[card.kind] <= 0;
      const y = card.y - (sel ? 2 * s : (hov ? s : 0)) + sh;
      seedPacket(card, y, { sel, hov, ok, ready, flash: U.flash[card.kind] || 0 });
      if (seedKeys[i]) keyLabel(card, seedKeys[i], sel);
    };
    for (let i = 0; i < U.cards.length; i++) if (G.selected !== U.cards[i].kind) drawCardAt(i);
    for (let i = 0; i < U.cards.length; i++) if (G.selected === U.cards[i].kind) drawCardAt(i);

    // wave plate
    const wr = U.waveRect;
    plate(wr.x, wr.y, wr.w, wr.h, { bg: COLR.bg, bd: COLR.bd });
    zombieIcon(wr.x + 4 * s, wr.y + 2 * s);
    text(G.state === 'won' ? t('won') : waveText(G.level, G.wave), wr.x + 13 * s, wr.y + 3.5 * s, COLR.amber, { shadow: '#100e08' });

    const label = difficultyText(G.difficulty), ds = Math.max(1, s - 1);
    const color = {easy:'#98e58c',normal:'#8edcff',hard:'#ff9c67',lunatic:'#e4adff'}[G.difficulty];
    const dx = wr.x + wr.w - (PX.width(label) + 5) * ds;
    c.fillStyle = color + '26';
    c.fillRect(dx - ds, wr.y + 2*s, (PX.width(label)+4)*ds, 10*s);
    PX.draw(c,label,dx+ds,Math.round(wr.y+7*s-3.5*ds),ds,color,{shadow:'#100e08'});
    if (G.sandbox) {
      const sb = t('sandboxShort'), sw = (PX.width(sb) + 4) * ds, sx = dx - sw - ds;
      c.fillStyle = 'rgba(232,176,74,.18)';
      c.fillRect(sx, wr.y + 2 * s, sw, 10 * s);
      PX.draw(c, sb, sx + 2 * ds, Math.round(wr.y + 7 * s - 3.5 * ds), ds, COLR.amber, { shadow: '#100e08' });
    }

    // level progress, bottom-right
    progressBar();

    // The bitmap font contains Latin glyphs only. Use the system CJK font for warnings.
    if (G.phase === 'ready') {
      const stage = Math.min(2, Math.floor(G.phaseT / .62));
      const k = G.phaseT / .62 - stage;
      const size = Math.min(H * .14, W * .16);
      c.save();
      c.translate(W / 2, H / 2);
      const zoom = 1 + .25 * Math.max(0, 1 - k * 3) ** 2;
      c.scale(zoom, zoom);
      c.globalAlpha = clamp((1 - k) * 6, 0, 1);
      c.font = `900 ${size}px ${TITLE_FONT}`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const label = [t('stage1'), t('stage2'), t('stage3')][stage];
      c.lineWidth = .12 * size; c.strokeStyle = '#25180c'; c.strokeText(label, 0, 0);
      c.fillStyle = ['#ff9067', '#ffde73', '#b5f86e'][stage]; c.fillText(label, 0, 0);
      c.restore();
    } else if (U.msg?.warning) {
      const m = U.msg, k = m.t;
      const size = Math.min(H * .074, W * 1.24 / visualLen(m.text));
      c.save();
      c.translate(W / 2, H / 2);
      const zoom = 1 + .14 * Math.max(0, 1 - k / .23) ** 2;
      c.scale(zoom, zoom);
      c.globalAlpha = clamp(Math.min(k / .12, (m.dur - k) / .45), 0, 1);
      c.font = `900 ${size}px ${TITLE_FONT}`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = size * .15;
      c.strokeStyle = '#220908'; c.strokeText(m.text, 0, size * .055, W * .84);
      c.lineWidth = size * .075; c.strokeStyle = '#480909'; c.strokeText(m.text, 0, 0, W * .84);
      c.fillStyle = '#ff3830'; c.fillText(m.text, 0, 0, W * .84);
      c.restore();
    } else if (U.msg) {
      const m = U.msg, a = Math.min(1, m.t / .22, Math.max(0, (m.dur - m.t) / .55));
      let ts = m.big ? Math.min(2 * s, Math.round(s * 1.5)) : s;
      while (ts > 1 && PX.width(m.text) * ts > W * .82) ts--;
      const tw = PX.width(m.text) * ts, bw = tw + 12 * s, bh = ts * 7 + 10 * s;
      const bx = (W - bw) / 2, by = H * .19;
      plate(bx, by, bw, bh, { bd: COLR.bdHi, bg: 'rgba(8,12,9,.9)', alpha: a * .95 });
      PX.draw(c, m.text, W / 2, by + 5 * s, ts, m.big ? '#ffd97a' : COLR.tx, { align: 'center', shadow: '#100e08', alpha: a });
    }

    // hint / tooltip
    if (G.state === 'play' && !G.paused) {
      if (U.hoverCard >= 0) {
        const kind = U.cards[U.hoverCard].kind, def = PLANT[kind];
        const label = tf('tipCard', { name: plantName(kind), cost: def.cost });
        const bw = PX.width(label) * s + 10 * s, bx = (W - bw) / 2, by = H - 17 * s;
        plate(bx, by, bw, 12 * s, { bg: 'rgba(8,12,9,.88)', bd: COLR.bd });
        text(label, W / 2, by + 3 * s, COLR.tx, { align: 'center' });
      } else if (U.hoverShovel) {
        const label = t('digTip');
        const bw = PX.width(label) * s + 10 * s, bx = (W - bw) / 2, by = H - 17 * s;
        plate(bx, by, bw, 12 * s, { bg: 'rgba(8,12,9,.88)', bd: COLR.bd });
        text(label, W / 2, by + 3 * s, COLR.tx, { align: 'center' });
      } else if (U.hoverLevel) {
        const label = tf('goNextLevel', { name: levelNameText(nextLevel(G.level)) });
        const bw = PX.width(label) * s + 10 * s, bx = (W - bw) / 2, by = H - 17 * s;
        plate(bx, by, bw, 12 * s, { bg: 'rgba(8,12,9,.88)', bd: COLR.bd });
        text(label, W / 2, by + 3 * s, COLR.tx, { align: 'center' });
      } else if (U.hoverPage) {
        const label = G.sandbox ? t('pagePick') : t('sandboxOnly');
        const bw = PX.width(label) * s + 10 * s, bx = (W - bw) / 2, by = H - 17 * s;
        plate(bx, by, bw, 12 * s, { bg: 'rgba(8,12,9,.88)', bd: COLR.bd });
        text(label, W / 2, by + 3 * s, COLR.tx, { align: 'center' });
      } else if (U.hoverView >= 0) {
        const id = U.viewBtns[U.hoverView].id;
        const sandboxLocked = (id === 'wave' || id === 'sun' || id === 'cd') && !G.sandbox;
        const zoomLocked = (id === 'in' || id === 'out') && !CAM.orbitOn;
        const label = sandboxLocked ? t('sandboxOnly')
          : zoomLocked ? t('zoomLocked')
          : id === 'pause' ? (G.paused ? t('resumeTip') : t('pauseTip'))
          : id === 'full' ? (fullscreenSupported() ? (isFullscreen() ? t('exitFullscreen') : t('fullscreen')) : t('fullscreenUnavail'))
          : id === 'music' ? (U.musicOn ? t('musicOn') : t('musicOff'))
          : id === 'sun' ? (G.savedSun === undefined ? t('sunOff') : t('sunOn'))
          : id === 'cd' ? (G.noCool ? t('cdOn') : t('cdOff'))
          : id === 'wave' ? t('nextWave')
          : id === 'orbit'
          ? (CAM.orbitOn ? t('lookOn') : t('lookOff'))
          : id === 'lang' ? t('langTip')
          : (id === 'reset' ? t('resetView') : (id === 'in' ? t('zoomIn') : t('zoomOut')));
        const bw = PX.width(label) * s + 10 * s, bx = (W - bw) / 2, by = H - 17 * s;
        plate(bx, by, bw, 12 * s, { bg: 'rgba(8,12,9,.88)', bd: COLR.bd });
        text(label, W / 2, by + 3 * s, COLR.tx, { align: 'center' });
      } else if (U.hintT > 0) {
        const a = Math.min(1, U.hintT / 2.5);
        const one = G.level === 5 ? t('hintWest') : G.level === 4 ? t('hintHarbor') : G.level === 7 ? t('hintRoof') : U.touch ? t('hintTilesTouch') : t('hintTiles');
        const two = G.level === 4 ? t('hintHarbor2') : U.touch ? t('hintTouch2') : t('hintMouse2');
        const three = U.touch ? t('hintTouch3') : t('hintMouse3');
        let hs = s;
        while (hs > 1 && Math.max(PX.width(one), PX.width(two), PX.width(three)) * hs + 10 * s > W * .96) hs--;
        const bw = Math.max(PX.width(one), PX.width(two), PX.width(three)) * hs + 10 * s, bx = (W - bw) / 2;
        const bh = 30 * hs + 4 * s;
        let by = H - 30 * hs - 8 * s;
        // Keep the toast clear of the wave rail in the corner.
        if (U.progRect && bx + bw > U.progRect.x - 4 * s && by + bh > U.progRect.y - 3 * s)
          by = U.progRect.y - bh - 3 * s;
        plate(bx, by, bw, bh, { bg: 'rgba(8,12,9,.82)', bd: COLR.bd, alpha: a });
        PX.draw(c, one, W / 2, by + 2 * s, hs, COLR.tx, { align: 'center', alpha: a });
        PX.draw(c, two, W / 2, by + 10 * hs + 2 * s, hs, COLR.dim, { align: 'center', alpha: a * .9 });
        PX.draw(c, three, W / 2, by + 20 * hs + 2 * s, hs, COLR.dim, { align: 'center', alpha: a * .9 });
      }
    }

    // flying suns
    for (const coin of U.coins) {
      const u = easeInOut(coin.t / coin.dur);
      const x = lerp(coin.x, U.sunTarget.x, u), y = lerp(coin.y, U.sunTarget.y, u) - Math.sin(u * PI) * 40 * s;
      sunIcon(x, y, 4 * s);
    }

    if (G.state === 'play') for (const z of G.zombies) {
      if (z.dead || z.dying || (z.hp >= z.maxHp && z.armor >= z.armorMax)) continue;
      const height = z.type === 'gull' ? 2.75 : z.armor > 0 ? 2.42 : 2.15;
      const p = proj(z.x, z.y + height * z.scale, z.z);
      const w = Math.round(18 * s), h = Math.max(2, Math.round(2 * s));
      const x = Math.round(p.x - w / 2), y = Math.round(p.y);
      c.fillStyle = 'rgba(8,12,9,.72)';
      c.fillRect(x, y, w, h);
      c.fillStyle = '#ed4646';
      c.fillRect(x, y, Math.round(w * clamp(z.hp / z.maxHp, 0, 1)), h);
      if (z.armor > 0) {
        const ay = y + h + Math.max(1, Math.round(s * .5));
        c.fillStyle = 'rgba(8,12,9,.72)';
        c.fillRect(x, ay, w, h);
        c.fillStyle = '#ff982e';
        c.fillRect(x, ay, Math.round(w * clamp(z.armor / z.armorMax, 0, 1)), h);
      }
    }

    // Gravestone health, shown once a stone has been chipped.
    if (G.state === 'play') for (const gv of G.graves) {
      if (gv.hp >= gv.maxHp) continue;
      const p = proj(gv.x, gv.barY || 1.95, gv.z);
      const w = 18 * s, h = Math.max(2, 2 * s), x = p.x - w / 2, y = p.y;
      c.fillStyle = 'rgba(8,12,9,.72)'; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      c.fillStyle = '#9fd08a'; c.fillRect(Math.round(x), Math.round(y), Math.round(w * clamp(gv.hp / gv.maxHp, 0, 1)), Math.round(h));
    }

    if (G.paused && G.state === 'play') {
      c.fillStyle = 'rgba(4,8,6,.34)'; c.fillRect(0, 0, W, H);
      const title = t('paused'), hint = t('pauseHint');
      const maxW = Math.max(40 * s, W - 14 * s);
      const hintK = fitScale(hint, s, maxW - 12 * s);
      const bw = Math.min(maxW, Math.max(94 * s, Math.max(PX.width(title) * s, PX.width(hint) * hintK) + 12 * s));
      const bh = 32 * s, bx = (W - bw) / 2, by = H * .4;
      plate(bx, by, bw, bh, { bd: COLR.bdHi, bg: 'rgba(8,12,9,.95)' });
      PX.draw(c, title, W / 2, by + 7 * s, s, '#ffd97a', { align: 'center', shadow: '#100e08' });
      PX.draw(c, hint, W / 2, by + 19 * s, hintK, COLR.dim, { align: 'center' });
    }

    if (G.state === 'over' || G.state === 'won') {
      const won = G.state === 'won', lv = G.level | 0, nl = nextLevel(lv);
      const a = Math.min(.6, U.overT * .9);
      c.fillStyle = 'rgba(4,7,5,' + a + ')'; c.fillRect(0, 0, W, H);
      const title = won ? levelWin(lv) : lv === 4 ? t('overShip') : lv === 7 ? t('overRoof') : t('overHouse');
      const sub = won
        ? tf('winSub', { n: maxWaveFor(G.level), name: levelNameText(lv) })
        : tf('waveBest', { w: G.wave, b: G.best });
      const foot = won ? tf('bestPlain', { n: G.best }) : lv === 4 ? t('lostShip') : t('lostLawn');
      const caption = won ? t('capNext') : t('capRestart');
      const nlName = won ? levelNameText(nl) : '';
      const restartLabel = t('restart');
      const maxW = Math.max(40 * s, W - 14 * s), gap = 8 * s;
      const wantBw = won ? Math.max(66 * s, Math.max(PX.width(nlName), PX.width(restartLabel)) * s + 12 * s) : 88 * s;
      const wantBtn = won ? wantBw * 2 + gap : wantBw;
      let pw = Math.max(150 * s, PX.width(sub) * s + 16 * s, PX.width(foot) * s + 16 * s, wantBtn + 16 * s);
      let subK = s, footK = s, nextK = s, restartK = s, bwNext = wantBw, bwRestart = wantBw, bwOne = wantBw;
      if (pw > maxW) {
        pw = maxW;
        const inner = Math.max(20, pw - 16 * s);
        subK = fitScale(sub, s, inner);
        footK = fitScale(foot, s, inner);
        if (won) {
          const half = Math.max(20, Math.floor((inner - gap) / 2));
          bwNext = half; bwRestart = inner - gap - half;
          nextK = fitScale(nlName, s, Math.max(1, bwNext - 12 * s));
          restartK = fitScale(restartLabel, s, Math.max(1, bwRestart - 12 * s));
        } else {
          bwOne = Math.min(wantBw, inner);
        }
      }
      const ph = 76 * s, px = (W - pw) / 2, py = H * .32;
      plate(px, py, pw, ph, { bd: COLR.bdHi, bg: 'rgba(8,12,9,.96)' });
      let ts = 2 * s; while (ts > 1 && PX.width(title) * ts > pw - 16 * s) ts--;
      PX.draw(c, title, W / 2, py + 9 * s, ts, '#ffd97a', { align: 'center', shadow: '#100e08' });
      PX.draw(c, sub, W / 2, py + 27 * s, subK, COLR.tx, { align: 'center' });
      PX.draw(c, foot, W / 2, py + 38 * s, footK, COLR.dim, { align: 'center' });
      const bh = 15 * s, by = py + 48 * s;
      if (won) {
        const bx = (W - (bwNext + gap + bwRestart)) / 2;
        U.nextRect = { x: bx, y: by, w: bwNext, h: bh };
        U.restartRect = { x: bx + bwNext + gap, y: by, w: bwRestart, h: bh };
        plate(bx, by, bwNext, bh, { bd: U.hoverNext ? COLR.bdHi : COLR.bd, bg: COLR.bg2, hi: U.hoverNext ? PKT.goldHi : '#8b6f35' });
        PX.draw(c, nlName, bx + bwNext / 2, by + (bh - 7 * nextK) / 2, nextK, U.hoverNext ? '#ffd97a' : COLR.amber, { align: 'center', shadow: '#100e08' });
        plate(bx + bwNext + gap, by, bwRestart, bh, { bd: U.hoverRestart ? COLR.bdHi : COLR.bd, bg: COLR.bg2, hi: U.hoverRestart ? 'rgba(232,176,74,.3)' : null });
        PX.draw(c, restartLabel, bx + bwNext + gap + bwRestart / 2, by + (bh - 7 * restartK) / 2, restartK, COLR.amber, { align: 'center', shadow: '#100e08' });
        PX.draw(c, caption, W / 2, py + 66 * s, s, COLR.dim, { align: 'center', alpha: .75 });
      } else {
        U.nextRect = null;
        const bx = (W - bwOne) / 2;
        U.restartRect = { x: bx, y: by, w: bwOne, h: bh };
        plate(bx, by, bwOne, bh, { bd: U.hoverRestart ? COLR.bdHi : COLR.bd, bg: COLR.bg2, hi: '#8b6f35' });
        PX.draw(c, restartLabel, W / 2, by + (bh - 7 * restartK) / 2, restartK, COLR.amber, { align: 'center', shadow: '#100e08' });
        PX.draw(c, caption, W / 2, py + 66 * s, s, COLR.dim, { align: 'center', alpha: .75 });
      }
    } else { U.nextRect = null; }

    if (AU.muted) text(t('soundOffHud'), 6 * s, H - 10 * s, COLR.dim, { alpha: .7 });

    if (U.viewBtns) for (let i = 0; i < U.viewBtns.length; i++) {
      const b = U.viewBtns[i], hov = U.hoverView === i;
      const locked = ((b.id === 'wave' || b.id === 'sun' || b.id === 'cd') && !G.sandbox) || ((b.id === 'in' || b.id === 'out') && !CAM.orbitOn) || (b.id === 'full' && !fullscreenSupported());
      const hovOn = hov && !locked;
      const on = b.id === 'music' ? U.musicOn
        : b.id === 'sun' ? G.savedSun !== undefined
        : b.id === 'cd' ? !!G.noCool
        : b.id === 'orbit' ? CAM.orbitOn
        : b.id === 'full' ? isFullscreen()
        : b.id === 'pause' && G.paused;
      plate(b.x, b.y, b.w, b.h, { bg: COLR.bg, bd: on ? COLR.bdHi : (hovOn ? COLR.bdHi : COLR.bd), hi: on ? COLR.amber : null, alpha: locked ? .38 : 1 });
      c.save();
      if (locked) c.globalAlpha = .38;
      if (['music', 'sun', 'wave'].includes(b.id)) {
        c.save();
        c.translate(b.x, b.y);
        c.scale(s, s);
        if (b.id === 'sun') sunIcon(6.5, 6.5, 3.7);
        else {
          c.fillStyle = on || hovOn ? '#ffd97a' : COLR.dim;
          if (b.id === 'music') {
            c.fillRect(4, 3, 6, 2);
            for (const x of [4, 9]) {
              c.fillRect(x, 4, 1, 6);
              c.fillRect(x - 2, 8, 3, 2);
            }
          } else {
            if (G.wave >= maxWaveFor(G.level)) c.globalAlpha = .35;
            for (const x of [3, 7]) for (let j = -3; j <= 3; j++) c.fillRect(x + 3 - Math.abs(j), 6 + j, 2, 1);
          }
        }
        c.restore();
      } else if (b.id === 'orbit') orbitIcon(b.x + b.w / 2, b.y + b.h / 2, s, CAM.orbitOn);
      else if (b.id === 'pause') {
        c.save();
        c.translate(b.x, b.y);
        c.scale(s, s);
        c.fillStyle = on || hovOn ? '#ffd97a' : COLR.dim;
        if (G.paused) {
          c.beginPath(); c.moveTo(4.4, 3.2); c.lineTo(10.4, 6.5); c.lineTo(4.4, 9.8); c.closePath(); c.fill();
        } else {
          c.fillRect(4, 3, 2.6, 7);
          c.fillRect(7.6, 3, 2.6, 7);
        }
        c.restore();
      } else if (b.id === 'full') {
        c.save();
        c.translate(b.x, b.y);
        c.scale(s, s);
        c.fillStyle = on ? '#ffd97a' : (hovOn ? '#ffd97a' : COLR.dim);
        const m = on ? 3.2 : 2.1, arm = 3.6, th = 1.5, far = 13 - m;
        // Four corner brackets; inset slightly while the screen is fullscreen.
        c.fillRect(m, m, arm, th); c.fillRect(m, m, th, arm);
        c.fillRect(far - arm, m, arm, th); c.fillRect(far - th, m, th, arm);
        c.fillRect(m, far - th, arm, th); c.fillRect(m, far - arm, th, arm);
        c.fillRect(far - arm, far - th, arm, th); c.fillRect(far - th, far - arm, th, arm);
        c.restore();
      } else if (b.id === 'reset') {
        c.save();
        c.translate(b.x, b.y);
        c.scale(s, s);
        c.strokeStyle = c.fillStyle = hovOn ? '#ffd97a' : COLR.dim;
        c.lineWidth = 1.7;
        c.beginPath();
        c.arc(6.5, 6.8, 3.5, -Math.PI * 0.65, Math.PI * 1.05);
        c.stroke();
        c.beginPath();
        c.moveTo(2.5, 4.3); c.lineTo(5.3, 2.2); c.lineTo(5.5, 5.5); c.closePath(); c.fill();
        c.restore();
      }
      else if (b.id === 'lang') {
        text(isZh() ? '中' : 'EN', b.x + Math.round(b.w / 2), b.y + Math.round(b.h / 2 - 3.5 * s), hovOn ? '#ffd97a' : COLR.dim, { align: 'center', shadow: '#100e08' });
      } else {
        const label = b.id === 'in' ? '+' : (b.id === 'out' ? '-' : (b.id === 'cd' ? 'CD' : '0'));
        PX.draw(c, label, b.x + Math.round(b.w / 2), b.y + Math.round(b.h / 2 - 3.5 * s), s, hovOn ? '#ffd97a' : (on ? COLR.amber : COLR.dim), { align: 'center' });
      }
      c.restore();
    }

    // Sandbox seed-page picker, drawn last so it sits above the seed bank.
    if (U.pageMenu && U.pageItems) for (let i = 0; i < U.pageItems.length; i++) {
      const it = U.pageItems[i];
      const cur = i === (G.cardPage || 0), hov = U.hoverPageItem === i;
      plate(it.x, it.y, it.w, it.h, { bd: cur ? COLR.bdHi : (hov ? COLR.amber : COLR.bd), bg: 'rgba(8,12,9,.95)', hi: cur ? 'rgba(232,176,74,.28)' : (hov ? 'rgba(232,176,74,.16)' : null) });
      PX.draw(c, it.label, it.x + 6 * s, it.y + Math.round((it.h - 7 * s) / 2), s, cur || hov ? COLR.amber : COLR.tx, { shadow: '#100e08' });
    }
  }
  function sf(x) { return Math.round(x); }

  return {
    init, update, draw, camKeys, reset, setPage, banner, clearBanner, deny, clearHover, sunFly, proj, U, layout,
    get ready() { return UI_READY; },
  };
})();
