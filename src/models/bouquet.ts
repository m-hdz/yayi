import * as THREE from 'three';
import { DEFAULT_ARRANGEMENT } from '../data/arrangements';
import { getRibbon, getWrap, type RibbonOption, type WrapOption } from '../data/palettes';
import type { ArrangementId, FlowerItem } from '../types';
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

interface WrapForm {
  bottom: number;
  top: number;
  topRadius: number;
  flare: number;
  tissueLift: number;
  wobble: number;
  ribbonY: number;
  ribbonRadius: number;
  ribbonZ: number;
}

interface FoliageForm {
  count: number;
  reachMin: number;
  reachMax: number;
  yBase: number;
  ySpan: number;
  zBack: number;
}

function wrapForm(arrangement: ArrangementId): WrapForm {
  switch (arrangement) {
    case 'vertical':
      return {
        bottom: -24,
        top: 6,
        topRadius: 5.4,
        flare: 3.1,
        tissueLift: 4,
        wobble: 0.16,
        ribbonY: -1.6,
        ribbonRadius: 6.3,
        ribbonZ: 7.2,
      };
    case 'salvaje':
      return {
        bottom: -16,
        top: 3,
        topRadius: 6.3,
        flare: 4.8,
        tissueLift: 5,
        wobble: 0.6,
        ribbonY: -3.2,
        ribbonRadius: 9,
        ribbonZ: 9.9,
      };
    case 'jardin':
      return {
        bottom: -13,
        top: 1,
        topRadius: 8.4,
        flare: 5.8,
        tissueLift: 4,
        wobble: 0.28,
        ribbonY: -2.4,
        ribbonRadius: 10.3,
        ribbonZ: 11,
      };
    default:
      return {
        bottom: -17,
        top: 1,
        topRadius: 7,
        flare: 4.2,
        tissueLift: 5,
        wobble: 0.2,
        ribbonY: -4,
        ribbonRadius: 9.25,
        ribbonZ: 9.75,
      };
  }
}

function foliageForm(arrangement: ArrangementId): FoliageForm {
  switch (arrangement) {
    case 'vertical':
      return { count: 8, reachMin: 5.5, reachMax: 11, yBase: 22, ySpan: 16, zBack: 1.8 };
    case 'salvaje':
      return { count: 9, reachMin: 12, reachMax: 19, yBase: 14, ySpan: 22, zBack: 3.2 };
    case 'jardin':
      return { count: 8, reachMin: 9, reachMax: 15, yBase: 14, ySpan: 9, zBack: 2.6 };
    default:
      return { count: 7, reachMin: 9.5, reachMax: 14.1, yBase: 17, ySpan: 2.6, zBack: 2.6 };
  }
}

function computePlacements(flowers: FlowerItem[], arrangement: ArrangementId): Placement[] {
  const rand = seedRandom(`lienzo-composicion-${arrangement}-v6`);
  const ordered = [...flowers];
  // Shuffle deterministically: the arrangement should mix species instead of
  // stacking every big bloom on the same side.
  for (let i = ordered.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  }
  const n = ordered.length;
  if (!n) return [];

  return ordered.map((item, index) => {
    const isTall = item.species === 'lavanda';
    let x = 0;
    let y = 0;
    let z = 0.4;
    let normal: THREE.Vector3;
    let tiltX = (rand() - 0.5) * 0.02;
    let tiltZ = 0;

    if (arrangement === 'vertical') {
      // A tall, narrow column: flowers climb in a spiral instead of forming a dome.
      const t = n === 1 ? 0.5 : index / (n - 1);
      const angle = index * 2.399963 + 0.7;
      const radius = n === 1 ? 0 : (1.7 + (1 - t) * 3.1) * (0.78 + rand() * 0.22);
      x = Math.cos(angle) * radius;
      y = 17 + t * 22 + (isTall ? 2.4 : 0) + (item.species === 'girasol' ? 1.2 : 0) + (rand() - 0.5) * 1.6;
      z = 0.5 + Math.sin(angle) * radius * 0.55 + rand() * 0.9;
      normal = new THREE.Vector3(x * 0.03, 0.12 + t * 0.12, 1);
      tiltX = (rand() - 0.5) * 0.1;
      tiltZ = -x * 0.016;
    } else if (arrangement === 'salvaje') {
      // Asymmetric, generous, a little unruly: different heights and leanings.
      const angle = index * 2.399963 + 0.35;
      const radius = 3 + Math.sqrt(n) * 1.9 + rand() * 3.5;
      x = Math.cos(angle) * radius + (rand() - 0.5) * 4.5;
      y = 14 + rand() * 21 + Math.sin(index * 1.9) * 3.2 + (isTall ? 5 : 0);
      z = 0.4 + Math.sin(angle) * radius * 0.45 + rand() * 2.2;
      normal = new THREE.Vector3(x * 0.035, 0.2 + rand() * 0.1, 1);
      tiltX = (rand() - 0.5) * 0.22;
      tiltZ = -x * 0.028 + (rand() - 0.5) * 0.1;
    } else if (arrangement === 'jardin') {
      // A low, wide garden arrangement that spreads over the table.
      const t = (index + 0.5) / n;
      const angle = index * 2.399963 + 0.9;
      const radius = Math.sqrt(t) * (10.5 + rand() * 2.6);
      x = Math.cos(angle) * radius * 1.18;
      y = 19 + Math.sin(angle) * 2.2 + (rand() - 0.3) * 3 + (isTall ? 1.4 : 0);
      z = Math.sin(angle) * radius * 0.38 + 0.9 + rand() * 1.5;
      normal = new THREE.Vector3(x * 0.018, 0.34 + rand() * 0.06, 0.96);
      tiltX = -0.05 + (rand() - 0.5) * 0.06;
      tiltZ = -x * 0.01;
    } else {
      // Round hand-tied posy: bloom centres lie on the upper part of a dome and
      // each head looks outwards, keeping its volume.
      const t = n === 1 ? 0.5 : (index + 0.5) / n;
      const polar = n === 1 ? 0.52 : Math.acos(THREE.MathUtils.clamp(1 - 1.25 * t, -1, 1));
      const azimuth = index * 2.399963 + 0.55;
      const sin = Math.sin(polar);
      const cos = Math.cos(polar);
      const cone = THREE.MathUtils.clamp(7.4 + Math.sqrt(n) * 2.35, 9, 19);
      x = n === 1 ? 0 : sin * Math.cos(azimuth) * cone;
      y =
        22 + cos * cone * 0.82 + (isTall ? 4.4 : 0) + (item.species === 'girasol' ? 0.4 : 0) + (rand() - 0.5) * 1.5;
      z = n === 1 ? 0.4 : sin * Math.sin(azimuth) * cone * 0.7 + 0.9 + (rand() - 0.5) * 1.2;
      normal = new THREE.Vector3(sin * Math.cos(azimuth) * 0.42, cos * 0.45 + 0.08, sin * Math.sin(azimuth) * 0.42 + 1);
      tiltX = (rand() - 0.5) * 0.02;
      tiltZ = (x / Math.max(1, cone)) * 0.03;
    }

    const position = new THREE.Vector3(x, y, z);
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
      baseTiltX: tiltX,
      baseTiltZ: tiltZ,
    };
  });
}

/** Rounded eucalyptus + long leaves that give the bouquet volume. */
function buildFoliage(flowers: FlowerItem[], arrangement: ArrangementId): Voxel[] {
  const v = new VoxelSet();
  const rand = seedRandom(`foliage-${arrangement}-${flowers.length}-${flowers.map((f) => f.species).join('')}`);
  const form = foliageForm(arrangement);
  const wrap = wrapForm(arrangement);
  const count = form.count;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rand() * 0.4;
    const reach = form.reachMin + rand() * (form.reachMax - form.reachMin);
    const end: [number, number, number] = [
      Math.cos(angle) * reach,
      form.yBase + rand() * form.ySpan + Math.sin(angle) * reach * 0.28,
      -form.zBack - rand() * 1.8,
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
  const stemTop = Math.max(-12, wrap.bottom + 4);
  const stemBottom = wrap.bottom - 7 - rand() * 6;
  for (let i = 0; i < 9; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * 3;
    const sx = Math.cos(a) * r;
    const sz = Math.sin(a) * r;
    v.line(sx, stemTop, sz, sx + (rand() - 0.5) * 3, stemBottom, sz + (rand() - 0.5) * 2, i % 2 ? '#547645' : '#658852', {
      width: 1,
      depth: 1,
    });
  }
  return v.voxels;
}

function buildWrapVoxels(wrap: WrapOption, form: WrapForm): Voxel[] {
  const v = new VoxelSet();
  const rand = seedRandom(`wrap-${wrap.id}-${form.top}-${form.bottom}`);
  const columns = 48;
  const tissueTop = form.top + form.tissueLift + Math.floor(rand() * 3) - 1;

  // Inner tissue paper, visible above the outer sheet
  for (let j = 0; j < 38; j++) {
    const angle = (j / 38) * Math.PI * 2;
    const top = tissueTop + Math.floor(rand() * 3);
    for (let y = form.bottom; y <= top; y++) {
      const t = (y - form.bottom) / (top - form.bottom);
      const radius =
        form.topRadius * 0.92 + t * 1.6 + Math.sin(angle * 5 + t * 2) * (0.25 + form.wobble * 0.3);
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
    const top = form.top - 1 + Math.floor(rand() * 3.8);
    const bottom = form.bottom;
    const lit = Math.cos(angle - 0.9) > 0.3;
    for (let y = bottom; y <= top; y++) {
      const t = (y - bottom) / (top - bottom);
      const flare = Math.pow(1 - t, 0.85);
      const radius =
        form.topRadius +
        flare * form.flare +
        Math.sin(angle * 4 + t * 2.4) * form.wobble +
        Math.sin(angle * 9 + 1.2) * form.wobble * 0.35;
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
      const radius = form.topRadius + 0.9;
      v.add(Math.cos(angle) * radius * 1.12, top + 1, Math.sin(angle) * radius * 1.12, wrap.light);
      v.add(Math.cos(angle) * radius * 1.2, top + 2, Math.sin(angle) * radius * 1.2, wrap.light);
    }
  }
  return v.voxels;
}

function buildRibbonVoxels(ribbon: RibbonOption, form: WrapForm): Voxel[] {
  const v = new VoxelSet();
  const bandY = form.ribbonY;
  const bandRadius = form.ribbonRadius;
  const scale = THREE.MathUtils.clamp(bandRadius / 9.25, 0.66, 1.12);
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
    const cx = sign * 3.4 * scale;
    const cy = bandY + 1.2;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const x = cx + Math.cos(a) * 3.1 * scale;
      const y = cy + Math.sin(a) * 2.2 * scale;
      const z = form.ribbonZ + Math.abs(Math.cos(a)) * 0.25;
      const c = Math.sin(a) > 0.55 ? ribbon.light : Math.sin(a) > -0.25 ? ribbon.base : ribbon.shade;
      v.add(x, y, z, c, { sx: 1.15, sy: 1.15, sz: 1 });
      if (i % 2 === 0) v.add(x, y, z + 1, shade(c, -0.04), { sx: 1.05, sy: 1.05, sz: 1 });
    }
  }
  // Knot
  for (let x = -2; x <= 2; x++) {
    for (let y = -1; y <= 2; y++) {
      for (let z = Math.round(form.ribbonZ) - 1; z <= Math.round(form.ribbonZ); z++) {
        v.add(x * scale, y + bandY + 1.2, z, x < 0 ? ribbon.light : ribbon.base);
      }
    }
  }

  // Two wavy tails draped over the flare of the paper cone.
  for (let tail = 0; tail < 2; tail++) {
    const sign = tail === 0 ? -1 : 1;
    const tailBottom = bandY - 8;
    for (let y = bandY - 1; y >= tailBottom; y--) {
      const t = (bandY - 1 - y) / 8;
      const x = sign * (1.8 + t * 2.2) * scale + Math.sin(t * 7) * 0.45;
      // Follow the cone silhouette so the ribbon lies over the paper.
      const z = form.ribbonZ - 0.25 + t * 1.15;
      v.add(x, y, z, Math.sin(t * 8 + tail) > 0 ? ribbon.base : ribbon.light, { sx: 1.5 * scale, sy: 1, sz: 0.9 });
      v.add(x + sign * 0.95 * scale, y, z, ribbon.shade, { sx: 0.65 * scale, sy: 1, sz: 0.8 });
    }
    v.add(sign * 4.6 * scale, tailBottom - 1, form.ribbonZ + 1.45, ribbon.light, {
      sx: 1.6 * scale,
      sy: 1,
      sz: 1,
    });
  }

  // Little hand-written paper tag
  const tagTop = bandY - 4;
  v.line(
    4.1 * scale,
    bandY + 1,
    form.ribbonZ - 0.35,
    5.2 * scale,
    tagTop - 0.5,
    form.ribbonZ + 0.65,
    '#d9c9aa',
    { width: 0.6, depth: 0.6 },
  );
  for (let x = Math.round(5 * scale); x <= Math.round(8 * scale); x++) {
    for (let y = tagTop - 4; y <= tagTop; y++) {
      v.add(
        x,
        y + 0.5,
        form.ribbonZ + 0.75,
        x === Math.round(8 * scale) || y === tagTop - 4 ? '#d6c4a5' : '#f6ecd8',
        { sx: 1.2 * scale, sy: 1.05, sz: 0.5 },
      );
    }
  }
  v.add(6.5 * scale, tagTop - 2, form.ribbonZ + 1.15, '#d98aa2', { sx: 1.2 * scale, sy: 1.2, sz: 0.4 });
  v.add(6.5 * scale, tagTop - 2.9, form.ribbonZ + 1.15, '#8a9d74', { sx: 0.8 * scale, sy: 0.8, sz: 0.4 });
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
  arrangement?: ArrangementId;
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
  const arrangement = options.arrangement ?? DEFAULT_ARRANGEMENT;
  const form = wrapForm(arrangement);
  const group = new THREE.Group();
  const flowerGroups: THREE.Group[] = [];
  const placements = computePlacements(flowers, arrangement);
  const baseHead = arrangement === 'jardin' ? 0.84 : arrangement === 'vertical' ? 0.9 : arrangement === 'salvaje' ? 0.86 : 0.92;
  const headScale = THREE.MathUtils.clamp(baseHead - placements.length * 0.007, 0.64, 0.92);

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
  const foliageVoxels = buildFoliage(flowers, arrangement);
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
    const mesh = buildVoxelMesh(buildWrapVoxels(wrap, form), { castShadow: options.castShadow ?? false, roughness: 0.95 });
    mesh.scale.setScalar(voxelScale);
    wrapGroup.add(mesh);
  };
  setWrap(wrapId);
  group.add(wrapGroup);

  const ribbonGroup = new THREE.Group();
  const setRibbon = (id: string) => {
    ribbonGroup.clear();
    const ribbon = getRibbon(id);
    const mesh = buildVoxelMesh(buildRibbonVoxels(ribbon, form), {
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
