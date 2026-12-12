import * as THREE from 'three';
import { G } from '../sim/state';
import { R } from '../render/state';
import { LAWN, cellCol, cellRow, cellX, cellZ } from '../core/config';
import { HPI } from '../core/math';
import { graveAt, craterAt } from '../sim/targeting';
import { isWaterRow } from '../content/levels';

const _rayO = new THREE.Vector3(), _rayD = new THREE.Vector3();
let HIGHLIGHT: THREE.Mesh | null = null;

export function initHighlight() {
  const hm = new THREE.MeshBasicMaterial({
    color: 0xffcf6a, transparent: true, opacity: 0.22, depthWrite: false,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
  });
  const cs = LAWN.cell - 0.06;
  HIGHLIGHT = new THREE.Mesh(new THREE.PlaneGeometry(cs, cs), hm);
  HIGHLIGHT.rotation.x = -HPI;
  HIGHLIGHT.position.y = 0.032;
  HIGHLIGHT.visible = false;
  HIGHLIGHT.renderOrder = 3;
  R.scene!.add(HIGHLIGHT);
}

export interface Cell {
  row: number;
  col: number;
  x: number;
  z: number;
}

export function pickCell(mx: number, my: number): Cell | null {
  if (!R.cam) return null;
  _rayO.set((mx / R.dw) * 2 - 1, 1 - (my / R.dh) * 2, -1).unproject(R.cam);
  R.cam.getWorldDirection(_rayD);
  if (Math.abs(_rayD.y) < 1e-5) return null;
  const t = -_rayO.y / _rayD.y;
  if (t < 0) return null;
  const x = _rayO.x + _rayD.x * t, z = _rayO.z + _rayD.z * t;
  const col = cellCol(x), row = cellRow(z);
  if (col < 0 || col >= LAWN.cols || row < 0 || row >= LAWN.rows) return null;
  const cx = cellX(col), cz = cellZ(row);
  if (Math.abs(x - cx) > LAWN.cell / 2 - 0.02 || Math.abs(z - cz) > LAWN.cell / 2 - 0.02) return null;
  return { row, col, x: cx, z: cz };
}

export function setHoverCell(cell: Cell | null) {
  if (!HIGHLIGHT) return;
  const dig = cell && G.shovel && G.state === 'play' && G.grid[cell.row][cell.col];
  let plant = false;
  if (cell && G.state === 'play' && G.selected) {
    const kind = G.selected;
    const cur = G.grid[cell.row][cell.col];
    const pad = cur && cur.kind === 'lily' ? cur : null;
    const free = !cur || (pad && !pad.rider && kind !== 'lily');
    const waterOk = isWaterRow(G.level, cell.row) ? (kind === 'lily' ? !cur : !!pad) : kind !== 'lily';
    const clear = kind === 'gravebuster'
      ? !!graveAt(G, cell.row, cell.col)
      : (!graveAt(G, cell.row, cell.col) && !craterAt(G, cell.row, cell.col));
    plant = !!free && waterOk && clear;
  }
  const p = dig ? cell : plant ? cell : null;
  HIGHLIGHT.visible = !!p;
  if (p) {
    HIGHLIGHT.position.set(p.x, 0.032, p.z);
    (HIGHLIGHT.material as THREE.MeshBasicMaterial).color.setHex(dig ? 0xff7a4a : 0xffcf6a);
  }
}

export function clearHover() {
  setHoverCell(null);
}
