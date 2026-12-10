import * as THREE from 'three';

/** A single hand-placed cube inside a voxel model. */
export interface Voxel {
  x: number;
  y: number;
  z: number;
  color: string;
  /** Per-axis size in voxel units (1 = one cube). */
  sx: number;
  sy: number;
  sz: number;
  /** Local rotation, used when flower heads are tilted inside a bouquet. */
  quat: THREE.Quaternion | null;
}

const SHARED_GEOMETRY = new THREE.BoxGeometry(1, 1, 1);
SHARED_GEOMETRY.userData.shared = true;
const materialCache = new Map<string, THREE.MeshStandardMaterial>();

function voxelMaterial(metalness: number, roughness: number, emissive = false): THREE.MeshStandardMaterial {
  const key = `${metalness}-${roughness}-${emissive}`;
  let mat = materialCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      roughness,
      metalness,
      emissive: emissive ? 0xffffff : 0x000000,
      emissiveIntensity: emissive ? 0.05 : 0,
    });
    mat.userData.shared = true;
    materialCache.set(key, mat);
  }
  return mat;
}

/** Collector for procedural voxel art. Every appended cube keeps its own colour. */
export class VoxelSet {
  readonly voxels: Voxel[] = [];
  private index = new Map<string, number>();

  add(
    x: number,
    y: number,
    z: number,
    color: string,
    opts: { sx?: number; sy?: number; sz?: number; quat?: THREE.Quaternion } = {},
  ): void {
    const key = `${Math.round(x * 10)},${Math.round(y * 10)},${Math.round(z * 10)}`;
    const existing = this.index.get(key);
    if (existing !== undefined) {
      const v = this.voxels[existing];
      v.color = color;
      if (opts.sx) v.sx = opts.sx;
      if (opts.sy) v.sy = opts.sy;
      if (opts.sz) v.sz = opts.sz;
      return;
    }
    this.index.set(key, this.voxels.length);
    this.voxels.push({
      x,
      y,
      z,
      color,
      sx: opts.sx ?? 1,
      sy: opts.sy ?? 1,
      sz: opts.sz ?? 1,
      quat: opts.quat ?? null,
    });
  }

  /** Merge another voxel model with a full 3D transform. */
  append(values: Voxel[], matrix: THREE.Matrix4): void {
    const pos = new THREE.Vector3();
    const mQuat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    matrix.decompose(pos, mQuat, scale);
    const scaleFactor = (scale.x + scale.y + scale.z) / 3;
    for (const v of values) {
      const p = new THREE.Vector3(v.x, v.y, v.z).applyMatrix4(matrix);
      const q = mQuat.clone();
      if (v.quat) q.multiply(v.quat);
      this.add(p.x, p.y, p.z, v.color, {
        sx: v.sx * scaleFactor,
        sy: v.sy * scaleFactor,
        sz: v.sz * scaleFactor,
        quat: q,
      });
    }
  }

  /** Ellipsoid made of unit cubes. */
  ellipsoid(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    color: string | ((x: number, y: number, z: number) => string),
    opts: { shell?: boolean; cutoff?: number } = {},
  ): void {
    const cutoff = opts.cutoff ?? 1;
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
          const dx = (x - cx) / rx;
          const dy = (y - cy) / ry;
          const dz = (z - cz) / rz;
          const d = dx * dx + dy * dy + dz * dz;
          if (d > cutoff) continue;
          if (opts.shell && d < 0.38) continue;
          const c = typeof color === 'function' ? color(x, y, z) : color;
          this.add(x, y, z, c);
        }
      }
    }
  }

  /** Straight voxel line, useful for stems and ribbons. */
  line(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    color: string | ((t: number) => string),
    opts: { width?: number; height?: number; depth?: number } = {},
  ): void {
    const dist = Math.hypot(bx - ax, by - ay, bz - az);
    const steps = Math.max(1, Math.ceil(dist));
    const w = opts.width ?? 1;
    const h = opts.height ?? 1;
    const d = opts.depth ?? 1;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      const z = az + (bz - az) * t;
      const c = typeof color === 'function' ? color(t) : color;
      const spanX = Math.max(0, Math.ceil(w) - 1);
      const spanY = Math.max(0, Math.ceil(h) - 1);
      const spanZ = Math.max(0, Math.ceil(d) - 1);
      for (let ix = -Math.floor(spanX / 2); ix <= Math.ceil(spanX / 2); ix++) {
        for (let iy = -Math.floor(spanY / 2); iy <= Math.ceil(spanY / 2); iy++) {
          for (let iz = -Math.floor(spanZ / 2); iz <= Math.ceil(spanZ / 2); iz++) {
            this.add(x + ix, y + iy, z + iz, c);
          }
        }
      }
    }
  }

  /** Curved, leafy stem. */
  curvedLine(
    points: Array<[number, number, number]>,
    color: string | ((t: number) => string),
    width = 1,
  ): void {
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 2));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const globalT = (i + t) / (points.length - 1);
        const c = typeof color === 'function' ? color(globalT) : color;
        this.add(
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * t,
          c,
          { sx: width, sz: width },
        );
      }
    }
  }
}

export interface VoxelMeshOptions {
  metalness?: number;
  roughness?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  emissive?: boolean;
}

/** Builds a single-draw-call InstancedMesh from a voxel set. Units stay in voxel space. */
export function buildVoxelMesh(voxels: Voxel[], options: VoxelMeshOptions = {}): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(
    SHARED_GEOMETRY,
    voxelMaterial(options.metalness ?? 0.02, options.roughness ?? 0.8, options.emissive),
    Math.max(1, voxels.length),
  );
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();

  voxels.forEach((v, index) => {
    position.set(v.x, v.y, v.z);
    quaternion.copy(v.quat ?? new THREE.Quaternion());
    scale.set(v.sx, v.sy, v.sz);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, color.set(v.color));
  });
  mesh.count = voxels.length || 1;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = options.castShadow ?? false;
  mesh.receiveShadow = options.receiveShadow ?? false;
  mesh.frustumCulled = false;
  // Picking is done with cheap screen-space hit targets.
  mesh.raycast = () => undefined;
  return mesh;
}

export function disposeObject(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      // Shared voxel geometry and materials are kept for the lifetime of the app.
      if (child.geometry !== SHARED_GEOMETRY) child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        if (!materialCache.has(`${mat.metalness}-${mat.roughness}-${mat.emissiveIntensity > 0 ? true : false}`)) {
          mat.dispose();
        }
      }
    }
  });
}

/** Shared material for glowing bits such as lantern cubes. */
export function glowingMaterial(color: string): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color });
}
