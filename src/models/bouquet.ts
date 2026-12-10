import * as THREE from 'three';
import { getRibbon, getWrap, type RibbonOption, type WrapOption } from '../data/palettes';
import type { FlowerItem } from '../types';
import { mix, seedRandom, shade } from '../utils/colors';
import { addLeafVoxels, createFlowerGroup } from './flowers';
import { VoxelSet, buildVoxelMesh, type Voxel } from './voxel';

/** Size of one voxel, in metres, for a finished bouquet. */
export const BOUQUET_VOXEL = 0.0165;

const LEAVES = ['#6b8a58', '#7e9a68', '#587548', '#8fa87a'];

interface Placement {
  item: FlowerItem;
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  phase: number;
  baseTiltX: number;
  baseTiltZ: number;
}

function computePlacements(flowers: FlowerItem[]): Placement[] {
  const rand = seedRandom('lienzo-composicion-v4');
  const ordered = [...flowers];
  // Shuffle deterministically: the arrangement should mix species instead of
  // stacking every big bloom on the same side.
  for (let i = ordered.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  }
  const n = ordered.length;
  if (!n) return [];
  // Round hand-tied posy: bloom centres lie on the upper part of a dome and
  // each head looks outwards, so the bunch keeps its volume while it turns.
  const cone = THREE.MathUtils.clamp(7.4 + Math.sqrt(n) * 2.35, 9, 19);
  return ordered.map((item, index) => {
    const t = n === 1 ? 0.5 : (index + 0.5) / n;
    const polar = n === 1 ? 0.52 : Math.acos(THREE.MathUtils.clamp(1 - 1.25 * t, -1, 1));
    const azimuth = index * 2.399963 + 0.55;
    const sin = Math.sin(polar);
    const sx = sin * Math.cos(azimuth);
    const sy = Math.cos(polar);
    const sz = sin * Math.sin(azimuth);
    const isTall = item.species === 'lavanda';
    const x = n === 1 ? 0 : sx * cone;
    const y =
      22 + sy * cone * 0.82 + (isTall ? 4.4 : 0) + (item.species === 'girasol' ? 0.4 : 0) + (rand() - 0.5) * 1.5;
    const z = n === 1 ? 0.4 : sz * cone * 0.7 + 0.9 + (rand() - 0.5) * 1.2;
    const position = new THREE.Vector3(x, y, z);
    // Positions describe a dome, but the faces still lean towards the viewer
    // so the bouquet reads as flowers rather than a ball of petals.
    const normal = new THREE.Vector3(sx * 0.42, sy * 0.45 + 0.08, sz * 0.42 + 1);
    if (n === 1) normal.set(0, 0.12, 1);
    normal.normalize();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    const roll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rand() * Math.PI * 2);
    quaternion.multiply(roll);
    return {
      item,
      position,
      quaternion,
      phase: rand() * Math.PI * 2,
      baseTiltX: (rand() - 0.5) * 0.02,
      baseTiltZ: (x / Math.max(1, cone)) * 0.03,
    };
  });
}

/** Rounded eucalyptus + long leaves that give the bouquet volume. */
function buildFoliage(flowers: FlowerItem[]): Voxel[] {
  const v = new VoxelSet();
  const rand = seedRandom(`foliage-${flowers.length}-${flowers.map((f) => f.species).join('')}`);
  const count = 7;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rand() * 0.4;
    const reach = 9.5 + rand() * 4.6;
    const end: [number, number, number] = [
      Math.cos(angle) * reach,
      17 + Math.sin(angle) * reach * 0.5 + rand() * 2.6,
      -2.6 - rand() * 2.8,
    ];
    const mid: [number, number, number] = [end[0] * 0.32, 8.5 + rand() * 3.5, end[2] * 0.3];
    const color = LEAVES[Math.floor(rand() * LEAVES.length)];
    const points: Array<[number, number, number]> = [[0, 0, 0], mid, end];
    v.curvedLine(points, (t) => (t > 0.9 ? shade(color, -0.12) : color), 1);
    for (let l = 0; l < 3; l++) {
      const t = 0.48 + l * 0.18;
      const px = end[0] * t + (rand() - 0.5) * 1.6;
      const py = 9 + (end[1] - 9) * t;
      const pz = end[2] * t;
      addLeafVoxels(v, [px, py, pz], angle + (l % 2 ? 1.1 : -1.1), 2 + rand() * 0.9, 0.8, shade(color, l * 0.06), 0.35);
      if (l === 2) {
        // little round eucalyptus cluster near the tip
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          v.add(
            Math.round(end[0] + Math.cos(a) * 1.1),
            Math.round(end[1] - Math.abs(Math.sin(a)) * 0.9),
            Math.round(end[2] + Math.sin(a) * 0.7),
            k % 2 ? shade(color, 0.15) : shade(color, -0.08),
          );
        }
      }
    }
    v.add(Math.round(end[0]), Math.round(end[1] + 1), Math.round(end[2]), color);
  }

  // Stems visible below the paper wrapping
  for (let i = 0; i < 9; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * 3;
    const sx = Math.cos(a) * r;
    const sz = Math.sin(a) * r;
    v.line(sx, -12, sz, sx + (rand() - 0.5) * 3, -27, sz + (rand() - 0.5) * 2, i % 2 ? '#547645' : '#658852', {
      width: 1,
      depth: 1,
    });
  }
  return v.voxels;
}

function buildWrapVoxels(wrap: WrapOption): Voxel[] {
  const v = new VoxelSet();
  const rand = seedRandom(`wrap-${wrap.id}`);
  const columns = 48;

  // Inner tissue paper, visible above the outer sheet
  for (let j = 0; j < 38; j++) {
    const angle = (j / 38) * Math.PI * 2;
    const top = 4 + Math.floor(rand() * 4);
    for (let y = -17; y <= top; y++) {
      const t = (y + 17) / (top + 17);
      const radius = 6.5 + t * 1.5 + Math.sin(angle * 5 + t * 2) * 0.35;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const c = t > 0.82 ? wrap.tissue : j % 3 === 0 ? shade(wrap.tissue, -0.09) : wrap.tissue;
      v.add(Math.round(x * 2) / 2, y, Math.round(z * 2) / 2, c);
      if (y > 0) v.add(Math.round(x * 1.85) / 2, y, Math.round(z * 1.85) / 2, shade(wrap.tissue, -0.05));
    }
  }

  // Outer cone with folded panels and an irregular, handmade edge
  for (let j = 0; j < columns; j++) {
    const angle = (j / columns) * Math.PI * 2;
    const top = -1 + Math.floor(rand() * 3.8);
    const bottom = -17;
    const lit = Math.cos(angle - 0.9) > 0.3;
    for (let y = bottom; y <= top; y++) {
      const t = (y - bottom) / (top - bottom);
      const flare = Math.pow(1 - t, 0.85);
      const radius =
        7 + flare * 4.2 + Math.sin(angle * 4 + t * 2.4) * 0.55 + Math.sin(angle * 9 + 1.2) * 0.18;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      let c = wrap.base;
      if (j % 8 === 0) c = mix(c, wrap.shade, 0.42);
      else if (j % 5 === 0) c = mix(wrap.base, wrap.light, 0.22);
      if (lit) c = mix(c, wrap.light, 0.36);
      else if (Math.cos(angle - 0.9) < -0.55) c = shade(c, -0.08);
      if (y === top) c = mix(c, wrap.light, 0.35);
      if (y < bottom + 3) c = shade(c, -0.1);
      const px = Math.round(x * 2) / 2;
      const pz = Math.round(z * 2) / 2;
      v.add(px, y, pz, c);
      // second layer inwards, so the paper has thickness
      v.add(Math.round(x * 1.82) / 2, y, Math.round(z * 1.82) / 2, shade(c, -0.07));
    }
    // peeled corner at the top edge
    if (j % 9 === 0) {
      const radius = 7 + 0.9;
      v.add(Math.cos(angle) * radius * 1.12, top + 1, Math.sin(angle) * radius * 1.12, wrap.light);
      v.add(Math.cos(angle) * radius * 1.2, top + 2, Math.sin(angle) * radius * 1.2, wrap.light);
    }
  }
  return v.voxels;
}

function buildRibbonVoxels(ribbon: RibbonOption): Voxel[] {
  const v = new VoxelSet();
  // The paper cone narrows towards the top; the ribbon is tied around the
  // upper third of it, where the sheet is still wide enough to hold the bow.
  const bandY = -4;
  const bandRadius = 9.25;
  for (let row = 0; row < 3; row++) {
    const y = bandY - 1 + row;
    for (let j = 0; j < 52; j++) {
      const angle = (j / 52) * Math.PI * 2;
      const rr = bandRadius + row * 0.12;
      const x = Math.cos(angle) * rr;
      const z = Math.sin(angle) * rr;
      const lit = Math.cos(angle - 0.9) > 0.42;
      const c = row === 1 ? (lit ? ribbon.light : ribbon.base) : lit ? ribbon.base : ribbon.shade;
      v.add(Math.round(x * 2) / 2, y, Math.round(z * 2) / 2, c, { sx: 1.25, sy: 1.1, sz: 1.25 });
    }
  }

  // Bow loops, built as chunky ellipse outlines in the XY plane
  for (let sign = -1; sign <= 1; sign += 2) {
    const cx = sign * 3.4;
    const cy = bandY + 1.2;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const x = cx + Math.cos(a) * 3.1;
      const y = cy + Math.sin(a) * 2.2;
      const z = 9.75 + Math.abs(Math.cos(a)) * 0.25;
      const c = Math.sin(a) > 0.55 ? ribbon.light : Math.sin(a) > -0.25 ? ribbon.base : ribbon.shade;
      v.add(x, y, z, c, { sx: 1.15, sy: 1.15, sz: 1 });
      if (i % 2 === 0) v.add(x, y, z + 1, shade(c, -0.04), { sx: 1.05, sy: 1.05, sz: 1 });
    }
  }
  // Knot
  for (let x = -2; x <= 2; x++) {
    for (let y = -1; y <= 2; y++) {
      for (let z = 9.6; z <= 10.6; z++) {
        v.add(x, y + bandY + 1.2, z, x < 0 ? ribbon.light : ribbon.base);
      }
    }
  }

  // Two wavy tails draped over the flare of the paper cone.
  for (let tail = 0; tail < 2; tail++) {
    const sign = tail === 0 ? -1 : 1;
    for (let y = -5; y >= -13; y--) {
      const t = (-5 - y) / 8;
      const x = sign * (1.8 + t * 2.2) + Math.sin(t * 7) * 0.45;
      // Follow the cone silhouette so the ribbon lies over the paper.
      const z = 9.5 + t * 1.15;
      v.add(x, y, z, Math.sin(t * 8 + tail) > 0 ? ribbon.base : ribbon.light, { sx: 1.5, sy: 1, sz: 0.9 });
      v.add(x + sign * 0.95, y, z, ribbon.shade, { sx: 0.65, sy: 1, sz: 0.8 });
    }
    v.add(sign * 4.6, -14, 11.2, ribbon.light, { sx: 1.6, sy: 1, sz: 1 });
  }

  // Little hand-written paper tag
  v.line(4.1, bandY + 1, 9.4, 5.2, -8.5, 10.4, '#d9c9aa', { width: 0.6, depth: 0.6 });
  for (let x = 5; x <= 8; x++) {
    for (let y = -12; y <= -8; y++) {
      v.add(x, y + 0.5, 10.5, x === 8 || y === -12 ? '#d6c4a5' : '#f6ecd8', { sx: 1.2, sy: 1.05, sz: 0.5 });
    }
  }
  v.add(6.5, -10, 10.9, '#d98aa2', { sx: 1.2, sy: 1.2, sz: 0.4 });
  v.add(6.5, -10.9, 10.9, '#8a9d74', { sx: 0.8, sy: 0.8, sz: 0.4 });
  return v.voxels;
}

export interface BouquetHandle {
  group: THREE.Group;
  flowerGroups: THREE.Group[];
  foliage: THREE.Group;
  wrapGroup: THREE.Group;
  ribbonGroup: THREE.Group;
  setWrap: (id: string) => void;
  setRibbon: (id: string) => void;
  update: (elapsed: number) => void;
}

export interface BouquetBuildOptions {
  voxelScale?: number;
  castShadow?: boolean;
  animate?: boolean;
}

/**
 * Builds the actual bouquet from the user's flower list. Every bloom keeps its
 * species, palette and unique little procedural details.
 */
export function createBouquet(
  flowers: FlowerItem[],
  wrapId: string,
  ribbonId: string,
  options: BouquetBuildOptions = {},
): BouquetHandle {
  const voxelScale = options.voxelScale ?? BOUQUET_VOXEL;
  const group = new THREE.Group();
  const flowerGroups: THREE.Group[] = [];
  const placements = computePlacements(flowers);
  const headScale = THREE.MathUtils.clamp(0.92 - placements.length * 0.008, 0.68, 0.9);

  for (const placement of placements) {
    const { item } = placement;
    const flowerGroup = createFlowerGroup({
      species: item.species,
      colorId: item.color,
      headPosition: [placement.position.x, placement.position.y, placement.position.z],
      headQuaternion: placement.quaternion,
      stemFrom: [0, 0, 0],
      voxelScale,
      seed: `${item.uid}`,
      castShadow: options.castShadow ?? false,
      headScale,
    });
    flowerGroup.userData.phase = placement.phase;
    flowerGroup.userData.baseTiltX = placement.baseTiltX;
    flowerGroup.userData.baseTiltZ = placement.baseTiltZ;
    group.add(flowerGroup);
    flowerGroups.push(flowerGroup);
  }

  const foliage = new THREE.Group();
  const foliageVoxels = buildFoliage(flowers);
  if (foliageVoxels.length) {
    const foliageMesh = buildVoxelMesh(foliageVoxels, { castShadow: false, roughness: 0.9 });
    foliageMesh.scale.setScalar(voxelScale);
    foliage.add(foliageMesh);
  }
  group.add(foliage);

  const wrapGroup = new THREE.Group();
  const setWrap = (id: string) => {
    wrapGroup.clear();
    const wrap = getWrap(id);
    const mesh = buildVoxelMesh(buildWrapVoxels(wrap), { castShadow: options.castShadow ?? false, roughness: 0.95 });
    mesh.scale.setScalar(voxelScale);
    wrapGroup.add(mesh);
  };
  setWrap(wrapId);
  group.add(wrapGroup);

  const ribbonGroup = new THREE.Group();
  const setRibbon = (id: string) => {
    ribbonGroup.clear();
    const ribbon = getRibbon(id);
    const mesh = buildVoxelMesh(buildRibbonVoxels(ribbon), {
      castShadow: options.castShadow ?? false,
      metalness: ribbon.metallic ? 0.5 : 0.08,
      roughness: ribbon.metallic ? 0.32 : 0.62,
    });
    mesh.scale.setScalar(voxelScale);
    ribbonGroup.add(mesh);
  };
  setRibbon(ribbonId);
  group.add(ribbonGroup);

  const update = (elapsed: number) => {
    if (options.animate === false) return;
    for (let i = 0; i < flowerGroups.length; i++) {
      const f = flowerGroups[i];
      const phase = (f.userData.phase as number) ?? i;
      const baseX = (f.userData.baseTiltX as number) ?? 0;
      const baseZ = (f.userData.baseTiltZ as number) ?? 0;
      f.rotation.z = baseZ + Math.sin(elapsed * 0.6 + phase) * 0.007;
      f.rotation.x = baseX + Math.cos(elapsed * 0.45 + phase * 1.3) * 0.005;
    }
    foliage.rotation.z = Math.sin(elapsed * 0.32) * 0.005;
    wrapGroup.rotation.z = Math.sin(elapsed * 0.27) * 0.004;
    ribbonGroup.rotation.z = wrapGroup.rotation.z;
  };

  return { group, flowerGroups, foliage, wrapGroup, ribbonGroup, setWrap, setRibbon, update };
}
