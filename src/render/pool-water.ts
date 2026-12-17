import * as THREE from 'three';
import { LAWN, cellZ } from '../core/config';
import { POOL_WATER_ROWS as rows } from '../content/levels/pool';
import type { GameState } from '../core/types';
import { SH } from './state';

export const pool = {
  x: LAWN.halfW, z0: cellZ(rows[0]) - LAWN.cell / 2,
  z1: cellZ(rows[rows.length - 1]) + LAWN.cell / 2, floor: -1.22, level: .078,
};
const width = 2 * pool.x, depth = pool.z1 - pool.z0, center = (pool.z0 + pool.z1) / 2;
const resolution = 8, nx = width * resolution, nz = depth * resolution, stride = nx + 1;
const dt = 1 / 60;

// One height field drives the mesh, its normals and the floating models. Reflected
// boundary samples keep a disturbance inside the coping rather than wrapping it.
class Waves {
  private height = new Float32Array(stride * (nz + 1));
  private prev = new Float32Array(this.height.length);
  private contacts = new Map<object, number>();
  private elapsed = 0;
  private time = 0;
  readonly geometry = new THREE.PlaneGeometry(width, depth, nx, nz).rotateX(-Math.PI / 2);

  private readonly ripple = new THREE.BufferAttribute(new Float32Array(this.height.length), 1);

  constructor() {
    this.geometry.setAttribute('ripple', this.ripple);
    for (const key of ['position', 'normal', 'ripple']) {
      const attr = this.geometry.getAttribute(key);
      if (attr instanceof THREE.BufferAttribute) attr.setUsage(THREE.DynamicDrawUsage);
    }
  }

  private disturb(x: number, z: number, force: number) {
    const u = (x + pool.x) * resolution, v = (z - pool.z0) * resolution;
    for (let j = Math.max(0, Math.ceil(v - 5)); j <= Math.min(nz, v + 5); j++) {
      for (let i = Math.max(0, Math.ceil(u - 5)); i <= Math.min(nx, u + 5); i++) {
        const r = ((i - u) ** 2 + (j - v) ** 2) / 5;
        // A depression surrounded by a raised rim displaces almost no net volume.
        const dh = force * (r - 1) * Math.exp(-r);
        this.height[j * stride + i] += dh;
        this.prev[j * stride + i] += dh;
      }
    }
  }

  private step() {
    const h = this.height, next = this.prev;
    for (let j = 0; j <= nz; j++) {
      const up = j ? -stride : 0, down = j < nz ? stride : 0;
      for (let i = 0, k = j * stride; i <= nx; i++, k++) {
        const lap = h[k + up] + h[k + down] + h[i ? k - 1 : k] + h[i < nx ? k + 1 : k] - 4 * h[k];
        next[k] = (h[k] + .975 * (h[k] - next[k]) + .22 * lap) * .9995;
      }
    }
    this.prev = h;
    this.height = next;
  }

  private upload(t: number) {
    const { position, normal } = this.geometry.attributes;
    for (let j = 0; j <= nz; j++) {
      const z = j / resolution + pool.z0;
      for (let i = 0, k = j * stride; i <= nx; i++, k++) {
        const x = i / resolution - pool.x;
        const wind = .012 * Math.sin(2.4*x + 1.8*z - t*2.1) + .009 * Math.sin(3.1*z - 1.6*x + t*2.7)
          + .005 * Math.sin(5.7*x + 4.5*z + t*3.4);
        position.setY(k, wind + Math.max(-.05, Math.min(.06, this.height[k])));
      }
    }
    for (let j = 0; j <= nz; j++) {
      for (let i = 0, k = j * stride; i <= nx; i++, k++) {
        const dx = position.getY(i ? k - 1 : k) - position.getY(i < nx ? k + 1 : k);
        const dz = position.getY(j ? k - stride : k) - position.getY(j < nz ? k + stride : k);
        normal.setXYZ(k, dx * resolution / 2, 1, dz * resolution / 2);
      }
    }
    this.ripple.array.set(this.height);
    this.ripple.needsUpdate = normal.needsUpdate = position.needsUpdate = true;
  }

  sample(x: number, z: number) {
    const u = Math.max(0, Math.min(nx, Math.round((x + pool.x) * resolution)));
    const v = Math.max(0, Math.min(nz, Math.round((z - pool.z0) * resolution)));
    return this.geometry.attributes.position.getY(v * stride + u);
  }

  reset() {
    this.height.fill(0); this.prev.fill(0); this.contacts.clear();
    this.elapsed = this.time = 0;
  }

  update(state: GameState, delta: number) {
    if (state.t < this.time) this.reset();
    this.time = state.t;
    const live = new Set<object>();
    const touch = (entity: { x: number; z: number }, swim: boolean) => {
      const {x, z} = entity;
      if (Math.abs(x) > pool.x || z <= pool.z0 || z >= pool.z1) return;
      live.add(entity);
      const last = this.contacts.get(entity);
      if (last === undefined || (swim && Math.abs(last - x) > .22)) {
        this.disturb(x, z, last === undefined ? .13 : .048);
        this.contacts.set(entity, x);
      }
    };
    for (const p of state.plants) if (!p.dead && (p.kind === 'lily' || p.kind === 'seashroom')) touch(p, false);
    for (const z of state.zombies) if (!z.dead && !z.dying && z.y < .18) touch(z, true);
    for (const e of this.contacts.keys()) if (!live.has(e)) this.contacts.delete(e);
    this.elapsed += Math.min(delta, .1);
    while (this.elapsed >= dt) { this.step(); this.elapsed -= dt; }
    this.upload(state.t);
  }
}

export const waves = new Waves();

const vertexShader = `
  attribute float ripple;
  varying float vRipple;
  varying vec3 vPoint, vNormalW;
  void main() {
    vPoint = (modelMatrix * vec4(position, 1.)).xyz;
    vNormalW = normal;
    vRipple = ripple;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPoint, 1.);
  }`;
const fragmentShader = `
  varying float vRipple;
  varying vec3 vPoint, vNormalW;
  uniform mat4 projectionMatrix;
  uniform sampler2D submerged, mirror;
  uniform vec2 size, extent;
  uniform float time, midZ, spacing;

  // Sweeping, interlocking bands of focused light on the submerged tiles.
  float caustics(vec2 p) {
    p += .37 * sin(p.yx * 2.13 + time * .64) + .15 * cos(p * 3.6 - time * .83);
    float d = sin(4.2*p.x + time*.71) + sin(4.9*p.y - time*.57) + sin(3.7*(p.x+p.y) + time*.46);
    return 1. - smoothstep(.02, .25 + fwidth(d)*.5, abs(d));
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / size;
    vec2 p = vPoint.xz;
    vec2 bank = extent - abs(p - vec2(0., midZ));
    float edge = min(bank.x, bank.y);
    vec3 n = vNormalW;
    n.xz += .021 * sin(p.yx * 13. + p * 4. + time*2.) + .013 * cos(p * 22. - time*3.);
    n = normalize(n);
    // All rays of the orthographic camera have the same direction.
    vec3 view = vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z);
    vec2 bend = (viewMatrix * vec4(n.x, 0., n.z, 0.)).xy;
    bend *= vec2(projectionMatrix[0].x, projectionMatrix[1].y) * .5 * smoothstep(.0, .32, edge);
    vec2 offset = clamp(bend * 1.35, vec2(-.027), vec2(.027));
    vec3 tile = texture2D(submerged, uv - offset).rgb;
    vec3 reflection = texture2D(mirror, vec2(uv.x, 1.-uv.y) + offset * vec2(1.7,-1.7)).rgb;
    float facing = clamp(dot(n,view), .0, 1.);
    float fresnel = .105 + .65 * pow(1.-facing, 3.);
    vec2 floorPoint = p - view.xz * min(2.4, 1.26 / max(.28,view.y));
    vec3 water = tile * vec3(.21,.60,.90) + vec3(.002,.043,.094);
    water += vec3(.046,.29,.34) * caustics(floorPoint) * (.24 + .64*tile.g);
    water = mix(water, reflection, fresnel);
    // Faint glints at the lane boundaries stay aligned with the picking plane.
    vec2 cell = abs(fract((p - vec2(0.,midZ) + extent) / spacing + .5) - .5) * spacing;
    float mark = (1.-smoothstep(.01,.068,cell.y)) * smoothstep(.54,.76,cell.x);
    water += vec3(.09,.21,.22) * mark;
    // Catch light on outgoing wave crests without brightening the background wind.
    water += vec3(.27,.46,.48) * smoothstep(.0015,.009,vRipple);
    vec3 sun = normalize(vec3(-.36,1.,-.72));
    float spec = max(0., dot(n,normalize(sun+view)));
    water += vec3(1.,.95,.78) * (.024 * pow(spec, 150.) + .76 * pow(spec, 2400.));
    float crest = .032 + .017*sin(6.*(p.x+p.y) + time*2.);
    water += vec3(.24,.49,.52) * (1.-smoothstep(crest,crest+.055,edge));
    gl_FragColor = vec4(water,1.);
  }`;

export function makeWater() {
  const mirror = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const camera = new THREE.OrthographicCamera();
  const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -pool.level)];
  const sky = new THREE.Color(0x98d9f4), clear = new THREE.Color();
  const look = new THREE.Vector3();
  const uniforms = {
    submerged: { value: new THREE.FramebufferTexture(1, 1) }, mirror: { value: mirror.texture },
    size: { value: new THREE.Vector2() }, extent: { value: new THREE.Vector2(pool.x, depth / 2) },
    time: SH.uTime, midZ: { value: center }, spacing: { value: LAWN.cell },
  };
  const mesh = new THREE.Mesh(waves.geometry, new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false,
  }));
  mesh.name = 'Pool surface';
  mesh.userData.noSplit = true;
  mesh.position.set(0, pool.level, center);
  mesh.renderOrder = -1; // after opaque objects, before selection and other transparent overlays
  mesh.onBeforeRender = (renderer, scene, view) => {
    const target = renderer.getRenderTarget();
    if (!target || !(view instanceof THREE.OrthographicCamera)) return;
    const { width, height } = target;
    if (uniforms.size.value.x !== width || uniforms.size.value.y !== height) {
      uniforms.submerged.value.dispose();
      const tex = new THREE.FramebufferTexture(width, height);
      tex.type = target.texture.type;
      tex.minFilter = tex.magFilter = THREE.LinearFilter;
      uniforms.submerged.value = tex;
      uniforms.size.value.set(width, height);
      mirror.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
    }
    // Snapshot opaque geometry once. Never sample a texture attached to the active framebuffer.
    renderer.copyFramebufferToTexture(uniforms.submerged.value);
    camera.copy(view, false);
    camera.position.y = 2 * pool.level - view.position.y;
    view.getWorldDirection(look);
    look.y *= -1;
    camera.lookAt(look.add(camera.position));
    const planes = renderer.clippingPlanes, shadows = renderer.shadowMap.autoUpdate;
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    mesh.visible = false;
    try {
      renderer.shadowMap.autoUpdate = false;
      renderer.clippingPlanes = clip;
      renderer.setRenderTarget(mirror);
      renderer.setClearColor(sky);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(target);
      renderer.setClearColor(clear, alpha);
      renderer.clippingPlanes = planes;
      renderer.shadowMap.autoUpdate = shadows;
      mesh.visible = true;
    }
  };
  return mesh;
}
