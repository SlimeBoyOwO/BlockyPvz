/**
 * Voxel-built title mark:
 * "PLANTS vs. ZOMBIES BLOCKY" — the PvZ2 logo layout redrawn as Minecraft-ish
 * extruded grass / stone / gold blocks, matching the in-game block models.
 * Pure string SVG so it stays crisp at any scale and needs no runtime assets.
 *
 * Two compositions share the same voxel glyphs:
 *  - stacked: compact 3-row sidebar emblem (PLANTS + VS. / ZOMBIES / BLOCKY)
 *  - wide:    horizontal banner for README/export (PLANTS vs. ZOMBIES / BLOCKY)
 */

const GLYPHS: Record<string, string[]> = {
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  '.': ['..', '..', '..', '..', '..', '##', '##'],
};

interface Cell { c: number; r: number }

interface Palette {
  top: string;      // front face, upper rows
  bottom: string;   // front face, lower rows
  topFace: string;  // extruded top face
  side: string;     // extruded right face
  outline: string;  // silhouette / dark border
}

const PLANT_PAL: Palette = {
  top: '#c9f76c', bottom: '#4fb52c', topFace: '#e9ffa8', side: '#2c7d1e', outline: '#0e280c',
};
const LEAF_PAL: Palette = {
  top: '#b4ef54', bottom: '#4aa826', topFace: '#dcff92', side: '#2b7a1d', outline: '#0c240b',
};
const STONE_PAL: Palette = {
  top: '#f1f4ee', bottom: '#98a39b', topFace: '#ffffff', side: '#5d6862', outline: '#171d1c',
};
const GOLD_PAL: Palette = {
  top: '#ffe066', bottom: '#f7841a', topFace: '#fff3ad', side: '#bd4d0c', outline: '#3a1405',
};
const VS_PAL: Palette = {
  top: '#5e3411', bottom: '#3d1f08', topFace: '#7d4a1c', side: '#2a1305', outline: '#2a1305',
};

const f = (n: number) => {
  const s = n.toFixed(2);
  return s.replace(/\.?0+$/, '') || '0';
};

function hex(h: string): [number, number, number] {
  const v = parseInt(h.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function mix(a: string, b: string, t: number): [number, number, number] {
  const A = hex(a), B = hex(b);
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
}
function mul(c: [number, number, number], k: number): string {
  const q = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${q(c[0])},${q(c[1])},${q(c[2])})`;
}
function noise(c: number, r: number, salt: number): number {
  const v = Math.sin(c * 12.9898 + r * 78.233 + salt * 37.719) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1; // -1..1
}

function layout(text: string, gap = 1): { cells: Cell[]; width: number } {
  const cells: Cell[] = [];
  let col = 0;
  for (const ch of text) {
    const g = GLYPHS[ch];
    const w = g[0].length;
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < w; c++) if (g[r][c] === '#') cells.push({ c: col + c, r });
    }
    col += w + gap;
  }
  return { cells, width: col - gap };
}

interface CubeOpts {
  u: number;
  ox: number;
  oy: number;
  depth?: number;       // extrusion as a fraction of u (diagonal up-right)
  outline?: number;     // outline thickness in u
  flat?: boolean;       // skip extrusion
}

function renderCubes(cells: Cell[], pal: Palette, o: CubeOpts, salt = 0): string {
  const { u, ox, oy } = o;
  const ex = (o.depth ?? 0.5) * u;
  const ey = (o.depth ?? 0.5) * u * 0.82;
  const ow = (o.outline ?? 0.28) * u;
  const bounds = cells.reduce(
    (b, p) => ({
      rMin: Math.min(b.rMin, p.r), rMax: Math.max(b.rMax, p.r),
    }),
    { rMin: Infinity, rMax: -Infinity },
  );
  const span = Math.max(1, bounds.rMax - bounds.rMin);
  let outline = '', sides = '', fronts = '';
  for (const { c, r } of cells) {
    const x = ox + c * u, y = oy + r * u;
    if (!o.flat) {
      const d = `M${f(x)} ${f(y)}L${f(x + ex)} ${f(y - ey)}L${f(x + u + ex)} ${f(y - ey)}`
        + `L${f(x + u + ex)} ${f(y + u - ey)}L${f(x + u)} ${f(y + u)}L${f(x)} ${f(y + u)}Z`;
      outline += `<path d="${d}" fill="${pal.outline}" stroke="${pal.outline}" stroke-width="${f(ow * 2)}" stroke-linejoin="round"/>`;
      const tcol = mul(hex(pal.topFace), 1 + noise(c, r, salt) * 0.06);
      const scol = mul(hex(pal.side), 1 + noise(c, r, salt + 3) * 0.08);
      sides += `<path d="M${f(x)} ${f(y)}L${f(x + ex)} ${f(y - ey)}L${f(x + u + ex)} ${f(y - ey)}L${f(x + u)} ${f(y)}Z" fill="${tcol}"/>`;
      sides += `<path d="M${f(x + u)} ${f(y)}L${f(x + u + ex)} ${f(y - ey)}L${f(x + u + ex)} ${f(y + u - ey)}L${f(x + u)} ${f(y + u)}Z" fill="${scol}"/>`;
    }
    const t = (r - bounds.rMin + 0.5) / (span + 1);
    const base = mix(pal.top, pal.bottom, Math.max(0, Math.min(1, t)));
    const col = mul(base, 1 + noise(c, r, salt + 7) * 0.07);
    fronts += `<rect x="${f(x)}" y="${f(y)}" width="${f(u + 0.02)}" height="${f(u + 0.02)}" fill="${col}"/>`;
  }
  return outline + sides + fronts;
}

function vsTag(bx: number, by: number, badgeW: number, bh: number, salt: number): string {
  const vs = layout('VS.');
  const vu = 2.1;
  const vsOx = bx + (badgeW - vs.width * vu) / 2;
  const vsOy = by + (bh - 7 * vu) / 2 - 0.3;
  const cx = bx + badgeW / 2, cy = by + bh / 2;
  return [
    `<g transform="rotate(-7 ${f(cx)} ${f(cy)})">`,
    `<rect x="${f(bx)}" y="${f(by + 1.6)}" width="${f(badgeW)}" height="${f(bh)}" rx="4" fill="#160d04" opacity="0.45"/>`,
    `<rect x="${f(bx)}" y="${f(by)}" width="${f(badgeW)}" height="${f(bh)}" rx="4" fill="url(#lw-logo-vs)" stroke="#6b3a0e" stroke-width="1.4"/>`,
    `<rect x="${f(bx + 2)}" y="${f(by + 2)}" width="${f(badgeW - 4)}" height="3.2" rx="1.6" fill="#fff2b0" opacity="0.55"/>`,
    `<circle cx="${f(bx + 4)}" cy="${f(by + bh - 4)}" r="1.15" fill="#c17a16"/>`,
    `<circle cx="${f(bx + badgeW - 4)}" cy="${f(by + bh - 4)}" r="1.15" fill="#c17a16"/>`,
    renderCubes(vs.cells, VS_PAL, { u: vu, ox: vsOx, oy: vsOy, depth: 0.3, outline: 0.16 }, salt),
    '</g>',
  ].join('');
}

function wrapSvg(W: number, H: number, body: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Plants vs. Zombies Blocky">`,
    '<defs>',
    '<linearGradient id="lw-logo-vs" x1="0" y1="0" x2="0" y2="1">',
    '<stop offset="0" stop-color="#ffe98a"/><stop offset="0.55" stop-color="#f7b32a"/><stop offset="1" stop-color="#e78c12"/>',
    '</linearGradient>',
    '</defs>',
    body,
    '</svg>',
  ].join('');
}

/** Compact 3-row emblem for the sidebar of the main menu. */
export function buildBlockyLogoSvg(): string {
  const W = 208, H = 116;
  const u1 = 3.8;   // PLANTS / ZOMBIES
  const u3 = 5.1;   // BLOCKY
  const plants = layout('PLANTS');
  const zombies = layout('ZOMBIES');
  const blocky = layout('BLOCKY');

  const plantW = plants.width * u1;
  const badgeW = 42;
  const badgeGap = 6;
  const row1W = plantW + badgeGap + badgeW;
  const plantOx = (W - row1W) / 2;
  const oy1 = 8.5;
  const oy2 = 41;
  const oy3 = 75.5;
  const zombieOx = (W - zombies.width * u1) / 2;
  const blockyOx = (W - blocky.width * u3) / 2;

  // Sprouting voxel leaves on the outer letters of PLANTS.
  const leafCells: Cell[] = [
    { c: -1, r: 0 }, { c: -1, r: -1 }, { c: -2, r: -1 },
    { c: 35, r: 0 }, { c: 35, r: -1 },
  ];

  const bx = plantOx + plantW + badgeGap;
  const by = oy1 - 0.5;
  const bh = 25.5;

  return wrapSvg(W, H, [
    renderCubes(leafCells, LEAF_PAL, { u: u1, ox: plantOx, oy: oy1, depth: 0.5, outline: 0.26 }, 3),
    renderCubes(plants.cells, PLANT_PAL, { u: u1, ox: plantOx, oy: oy1, depth: 0.5, outline: 0.28 }, 1),
    vsTag(bx, by, badgeW, bh, 11),
    renderCubes(zombies.cells, STONE_PAL, { u: u1, ox: zombieOx, oy: oy2, depth: 0.5, outline: 0.28 }, 5),
    renderCubes(blocky.cells, GOLD_PAL, { u: u3, ox: blockyOx, oy: oy3, depth: 0.52, outline: 0.27 }, 9),
  ].join(''));
}

/** Wide banner: "PLANTS vs. ZOMBIES" on row one, "BLOCKY" beneath. */
export function buildBlockyLogoWideSvg(): string {
  const W = 392, H = 100;
  const u1 = 4.0;   // PLANTS / ZOMBIES
  const u3 = 6.4;   // BLOCKY
  const plants = layout('PLANTS');
  const zombies = layout('ZOMBIES');
  const blocky = layout('BLOCKY');

  const plantW = plants.width * u1;      // 140
  const zombieW = zombies.width * u1;    // 164
  const badgeW = 42;
  const gapA = 10;                       // PLANTS → VS.
  const gapB = 8;                        // VS. → ZOMBIES
  const row1W = plantW + gapA + badgeW + gapB + zombieW;
  const plantOx = (W - row1W) / 2;
  const zombieOx = plantOx + plantW + gapA + badgeW + gapB;
  const oy1 = 11;
  const oy2 = 47;
  const blockyOx = (W - blocky.width * u3) / 2;

  const leafCells: Cell[] = [
    { c: -1, r: 0 }, { c: -1, r: -1 }, { c: -2, r: -1 },
    { c: 35, r: 0 }, { c: 35, r: -1 },
  ];

  const bx = plantOx + plantW + gapA;
  const by = oy1 - 0.5;
  const bh = 25.5;

  return wrapSvg(W, H, [
    renderCubes(leafCells, LEAF_PAL, { u: u1, ox: plantOx, oy: oy1, depth: 0.5, outline: 0.26 }, 3),
    renderCubes(plants.cells, PLANT_PAL, { u: u1, ox: plantOx, oy: oy1, depth: 0.5, outline: 0.28 }, 1),
    vsTag(bx, by, badgeW, bh, 11),
    renderCubes(zombies.cells, STONE_PAL, { u: u1, ox: zombieOx, oy: oy1, depth: 0.5, outline: 0.28 }, 5),
    renderCubes(blocky.cells, GOLD_PAL, { u: u3, ox: blockyOx, oy: oy2, depth: 0.52, outline: 0.27 }, 9),
  ].join(''));
}
