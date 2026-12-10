import * as THREE from 'three';
import { FLOWERS, bloomPalette, type BloomPalette } from '../data/flowers';
import type { SpeciesId } from '../types';
import { seedRandom, shade } from '../utils/colors';
import { VoxelSet, buildVoxelMesh, type Voxel } from './voxel';

const LEAF_GREENS = ['#5f8151', '#749663', '#4b6b43', '#86a56f'];
const STEM_GREENS = ['#58794a', '#688c56', '#4a693f'];

interface PetalOptions {
  angle: number;
  r0: number;
  r1: number;
  width: number;
  z: number;
  arch?: number;
  colors: [string, string, string];
  wobble?: number;
  flat?: boolean;
}

/** A rounded, slightly cupped petal built from one-voxel-thick cubes. */
function addPetal(v: VoxelSet, o: PetalOptions): void {
  const steps = Math.max(3, Math.ceil((o.r1 - o.r0) * 2.4));
  const cos = Math.cos(o.angle);
  const sin = Math.sin(o.angle);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = o.r0 + (o.r1 - o.r0) * t;
    const profile = Math.pow(Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.95)), 0.55);
    const half = Math.max(0.55, o.width * profile);
    const offsets = Math.max(1, Math.ceil(half * 2));
    for (let j = -offsets; j <= offsets; j++) {
      const off = (j / offsets) * half;
      const wob = Math.sin(t * 9 + o.angle * 4) * (o.wobble ?? 0.3) * half;
      const x = cos * r - sin * (off + wob);
      const y = sin * r + cos * (off + wob);
      const arch = (o.arch ?? 0) * Math.sin(Math.PI * t);
      const z = o.z + arch + (o.flat ? 0 : Math.round(Math.abs(off) * 0.12));
      const color = off < -half * 0.25 ? o.colors[2] : off > half * 0.35 ? o.colors[0] : o.colors[1];
      v.add(Math.round(x), Math.round(y), Math.round(z), color);
    }
  }
}

function addSepals(v: VoxelSet, radius: number, z: number, count = 6, color = '#4d6d41'): void {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    addPetal(v, {
      angle,
      r0: 1,
      r1: radius,
      width: 0.7,
      z,
      arch: -1,
      colors: [shade(color, -0.15), color, shade(color, 0.2)],
      flat: true,
    });
  }
}

function buildRose(pal: BloomPalette, seed: string): Voxel[] {
  const v = new VoxelSet();
  const rnd = seedRandom(`rose-${seed}`);
  addSepals(v, 6.6, -1.4, 5);
  // Outer velvet petals
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + 0.15;
    addPetal(v, {
      angle,
      r0: 2.3,
      r1: 6.3 + rnd() * 0.8,
      width: 2.15,
      z: -0.4 + Math.round(rnd() * 1.2),
      arch: 1.9,
      colors: [pal.dark, pal.base, pal.light],
      wobble: 0.42,
    });
  }
  // Cupped middle ring
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.65;
    addPetal(v, {
      angle,
      r0: 1.3,
      r1: 4.4,
      width: 1.9,
      z: 1.7 + Math.round(rnd() * 0.8),
      arch: 1.7,
      colors: [pal.deep, pal.dark, pal.base],
    });
  }
  // Tight inner spiral
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    addPetal(v, {
      angle,
      r0: 0.3,
      r1: 2.5,
      width: 1.5,
      z: 3.2 + Math.round(rnd() * 0.6),
      arch: 1.3,
      colors: [pal.dark, pal.base, pal.light],
    });
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.9;
    const r = 0.25 + i * 0.12;
    v.add(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), 5 + Math.round(i * 0.12), i % 2 ? pal.light : pal.base);
  }
  v.add(0, 0, 6, pal.light);
  v.add(1, 1, 5, pal.base);
  return v.voxels;
}

function buildPeony(pal: BloomPalette, seed: string): Voxel[] {
  const v = new VoxelSet();
  const rnd = seedRandom(`peony-${seed}`);
  addSepals(v, 7.4, -1.8, 5);
  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * Math.PI * 2 + 0.17;
    addPetal(v, {
      angle,
      r0: 2.4,
      r1: 7.4 + rnd(),
      width: 2.5,
      z: -0.5 + Math.round(rnd()),
      arch: 2.1,
      colors: [pal.dark, pal.base, pal.light],
      wobble: 0.5,
    });
  }
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + 0.6;
    addPetal(v, {
      angle,
      r0: 1.4,
      r1: 5.2,
      width: 2.2,
      z: 1.7 + Math.round(rnd()),
      arch: 1.8,
      colors: [pal.deep, pal.dark, pal.light],
      wobble: 0.45,
    });
  }
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + 0.1;
    addPetal(v, {
      angle,
      r0: 0.4,
      r1: 3.2,
      width: 1.7,
      z: 3.3 + Math.round(rnd() * 0.7),
      arch: 1.2,
      colors: [pal.base, pal.light, pal.light],
      wobble: 0.3,
    });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    v.add(Math.round(Math.cos(a) * 1.4), Math.round(Math.sin(a) * 1.4), 4.8 + (i % 2), i % 2 ? pal.light : pal.base);
  }
  v.add(0, 0, 5, pal.light);
  return v.voxels;
}

function buildGerbera(pal: BloomPalette, seed: string): Voxel[] {
  const v = new VoxelSet();
  const rnd = seedRandom(`gerbera-${seed}`);
  addSepals(v, 6.8, -1.2, 6);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + 0.2;
    addPetal(v, {
      angle,
      r0: 3,
      r1: 7.5,
      width: 1.0,
      z: -0.8,
      arch: 0.4,
      colors: [pal.deep, pal.dark, pal.base],
      flat: true,
    });
  }
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    addPetal(v, {
      angle,
      r0: 2.4,
      r1: 7.3 + rnd() * 0.6,
      width: 0.9,
      z: 0.2,
      arch: 0.8,
      colors: [pal.dark, pal.base, pal.light],
      wobble: 0.15,
      flat: true,
    });
  }
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + 0.35;
    addPetal(v, {
      angle,
      r0: 1.4,
      r1: 5.3,
      width: 0.95,
      z: 1.3,
      arch: 0.9,
      colors: [pal.deep, pal.dark, pal.base],
      flat: true,
    });
  }
  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * Math.PI * 2;
    addPetal(v, {
      angle,
      r0: 0.5,
      r1: 3.1,
      width: 0.9,
      z: 2.3,
      arch: 0.5,
      colors: [pal.dark, pal.base, pal.light],
      flat: true,
    });
  }
  // Textured central disc
  for (let x = -2; x <= 2; x++) {
    for (let y = -2; y <= 2; y++) {
      if (x * x + y * y > 5.2) continue;
      v.add(x, y, 3 + (x * x + y * y < 2 ? 1 : 0), (x + y) % 3 === 0 ? pal.centerDark : pal.center);
    }
  }
  v.add(0, 0, 4, pal.centerDark);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    v.add(Math.round(Math.cos(a) * 2.6), Math.round(Math.sin(a) * 2.6), 3, i % 3 ? pal.center : pal.centerDark);
  }
  return v.voxels;
}

function buildDaisy(pal: BloomPalette, seed: string): Voxel[] {
  const v = new VoxelSet();
  const rnd = seedRandom(`daisy-${seed}`);
  addSepals(v, 4.4, -1.2, 5);
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + 0.28;
    addPetal(v, {
      angle,
      r0: 2,
      r1: 5.4,
      width: 0.88,
      z: -0.6,
      arch: 0.2,
      colors: [pal.dark, pal.base, pal.light],
      flat: true,
    });
  }
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2 + (i % 2 ? 0.06 : 0);
    addPetal(v, {
      angle,
      r0: 2,
      r1: 6.8 + rnd() * 0.4,
      width: 0.8,
      z: 0.35 + (i % 2) * 0.25,
      arch: 0.6,
      colors: [pal.dark, pal.base, pal.light],
      wobble: 0.1,
      flat: true,
    });
  }
  for (let x = -2; x <= 2; x++) {
    for (let y = -2; y <= 2; y++) {
      if (x * x + y * y > 5.4) continue;
      v.add(x, y, 1 + Math.round((2 - Math.hypot(x, y)) * 0.5), (x - y) % 3 === 0 ? pal.centerDark : pal.center);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    v.add(Math.round(Math.cos(a) * 1.5), Math.round(Math.sin(a) * 1.5), 3, i % 2 ? pal.center : pal.centerDark);
  }
  return v.voxels;
}

function buildSunflower(pal: BloomPalette, seed: string): Voxel[] {
  const v = new VoxelSet();
  const rnd = seedRandom(`sunflower-${seed}`);
  addSepals(v, 7, -2.4, 7, '#48683e');
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + 0.1;
    addPetal(v, {
      angle,
      r0: 4,
      r1: 8.3,
      width: 1.75,
      z: -1.2,
      arch: 0.3,
      colors: [pal.deep, pal.dark, pal.base],
      wobble: 0.35,
    });
  }
  for (let i = 0; i < 21; i++) {
    const angle = (i / 21) * Math.PI * 2;
    addPetal(v, {
      angle,
      r0: 4.3,
      r1: 9.8 + rnd() * 0.7,
      width: 1.9,
      z: 0.2,
      arch: 1.2,
      colors: [pal.dark, pal.base, pal.light],
      wobble: 0.35,
    });
  }
  // Warm rim around the seed disc
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    v.add(Math.round(Math.cos(a) * 4.3), Math.round(Math.sin(a) * 4.3), 1, i % 3 === 0 ? pal.light : pal.dark);
  }
  // Domed seed head
  for (let x = -4; x <= 4; x++) {
    for (let y = -4; y <= 4; y++) {
      const d = Math.hypot(x, y);
      if (d > 4.4) continue;
      const dome = Math.round(2 * Math.sqrt(Math.max(0, 1 - (d / 4.4) ** 2)));
      for (let z = 0; z <= dome; z++) {
        v.add(x, y, z, z === dome && (x + y) % 2 === 0 ? pal.centerDark : pal.center);
      }
    }
  }
  // Seed spirals
  for (let ring = 1; ring <= 4; ring++) {
    const radius = ring * 0.95;
    const count = 6 + ring * 5;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.55;
      const x = Math.round(Math.cos(a) * radius);
      const y = Math.round(Math.sin(a) * radius);
      const dome = Math.round(2 * Math.sqrt(Math.max(0, 1 - (Math.hypot(x, y) / 4.4) ** 2)));
      if (x * x + y * y < 19) {
        v.add(x, y, dome + 1, i % 4 === 0 ? pal.centerDark : shade(pal.center, 0.25));
      }
    }
  }
  v.add(0, 0, 5, pal.centerDark);
  return v.voxels;
}

function buildChrysanthemum(pal: BloomPalette, seed: string): Voxel[] {
  const v = new VoxelSet();
  const rnd = seedRandom(`chrys-${seed}`);
  addSepals(v, 5.4, -1.8, 6);
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    addPetal(v, {
      angle,
      r0: 2.3,
      r1: 6.2,
      width: 0.6,
      z: -0.9,
      arch: -0.9,
      colors: [pal.deep, pal.dark, pal.base],
      flat: true,
    });
  }
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + 0.1;
    addPetal(v, {
      angle,
      r0: 1.7,
      r1: 6.1 + rnd() * 0.5,
      width: 0.62,
      z: 0.1,
      arch: -0.3,
      colors: [pal.dark, pal.base, pal.light],
      wobble: 0.12,
      flat: true,
    });
  }
  for (let i = 0; i < 19; i++) {
    const angle = (i / 19) * Math.PI * 2 + 0.45;
    addPetal(v, {
      angle,
      r0: 0.8,
      r1: 4.4,
      width: 0.66,
      z: 1.2,
      arch: 0.5,
      colors: [pal.deep, pal.dark, pal.base],
      flat: true,
    });
  }
  for (let i = 0; i < 13; i++) {
    const angle = (i / 13) * Math.PI * 2;
    addPetal(v, {
      angle,
      r0: 0.2,
      r1: 2.6,
      width: 0.75,
      z: 2.4,
      arch: 0.9,
      colors: [pal.dark, pal.base, pal.light],
      flat: true,
    });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    v.add(Math.round(Math.cos(a) * 0.9), Math.round(Math.sin(a) * 0.9), 3.4, i % 2 ? pal.center : pal.centerDark);
  }
  return v.voxels;
}

function buildHydrangea(pal: BloomPalette, seed: string): Voxel[] {
  const v = new VoxelSet();
  const rnd = seedRandom(`hydrangea-${seed}`);
  addSepals(v, 6.4, -1.8, 6, '#4f7047');
  const count = 27;
  const maxR = 6.1;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996 + 0.4;
    const radius = maxR * Math.sqrt((i + 0.4) / count);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const z = 1.9 * Math.sqrt(Math.max(0, 1 - (radius / maxR) ** 2)) + rnd() * 0.8 - 0.4;
    const tone = i % 3;
    const petalColor = tone === 0 ? pal.light : tone === 1 ? pal.base : pal.dark;
    const rot = Math.floor(rnd() * 4);
    const cx = Math.round(x);
    const cy = Math.round(y);
    const cz = Math.round(z);
    // A four-petal floret, slightly rotated
    const offsets: Array<[number, number]> =
      rot === 0
        ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
        : rot === 1
          ? [[1, 1], [-1, 1], [1, -1], [-1, -1]]
          : rot === 2
            ? [[2, 0], [-2, 0], [0, 1], [0, -1]]
            : [[1, 0], [-1, 0], [0, 2], [0, -2]];
    for (const [ox, oy] of offsets) {
      v.add(cx + ox, cy + oy, cz + (Math.abs(ox) + Math.abs(oy) > 1 ? -1 : 0), petalColor);
    }
    v.add(cx, cy, cz + 1, i % 4 === 0 ? '#f6e8b8' : pal.center);
    v.add(cx + 1, cy + 1, cz, pal.deep);
  }
  // Small leaves peeking between the florets
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    v.add(Math.round(Math.cos(a) * 5.5), Math.round(Math.sin(a) * 5.5), -1, LEAF_GREENS[i % LEAF_GREENS.length]);
  }
  return v.voxels;
}

function buildLavender(pal: BloomPalette, seed: string): Voxel[] {
  const v = new VoxelSet();
  const rnd = seedRandom(`lavender-${seed}`);
  for (let level = -7; level <= 7; level++) {
    const t = (level + 7) / 14;
    const radius = (1.6 + 0.5 * Math.sin(t * Math.PI)) * (1 - Math.max(0, t - 0.8) * 2.4);
    const count = level % 2 === 0 ? 5 : 4;
    for (let j = 0; j < count; j++) {
      const angle = (j / count) * Math.PI * 2 + level * 0.55;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius * 0.7;
      const color = (j + level) % 3 === 0 ? pal.light : j % 2 ? pal.base : pal.dark;
      v.add(Math.round(x), level, Math.round(z), color);
      if (j % 2 === 0) v.add(Math.round(x * 0.5), level + 1, Math.round(z * 0.5), pal.light);
    }
    if (level % 3 === 0) {
      v.add(0, level, 0, rnd() > 0.5 ? pal.deep : pal.dark);
    }
  }
  v.add(0, 8, 0, pal.light);
  v.add(0, -8, 0, '#5b7c4b');
  v.add(1, -7, 0, '#6d8e58');
  return v.voxels;
}

function buildTulip(pal: BloomPalette, seed: string): Voxel[] {
  const v = new VoxelSet();
  const rnd = seedRandom(`tulip-${seed}`);
  const petals = 3;
  for (let pIndex = 0; pIndex < petals; pIndex++) {
    const centerAngle = Math.PI / 2 + (pIndex / petals) * Math.PI * 2;
    const arc = Math.PI / petals - 0.05;
    const front = pIndex === 0;
    const colorDark = front ? pal.dark : pal.deep;
    const colorBase = front ? pal.base : pal.dark;
    const colorLight = front ? pal.light : pal.base;
    for (let y = -2; y <= 5; y++) {
      const t = (y + 2) / 7;
      const radius = 3.2 * (0.9 + 0.28 * Math.sin(t * Math.PI)) * (1 - t * 0.18);
      const steps = 18;
      for (let s = 0; s <= steps; s++) {
        const a = centerAngle - arc + (s / steps) * arc * 2;
        const x = Math.cos(a) * radius;
        const z = Math.sin(a) * radius * 0.85 + 0.5;
        const side = Math.sin((s / steps - 0.5) * Math.PI);
        const color = side > 0.55 ? colorLight : side < -0.55 ? colorDark : colorBase;
        if (y > 3 && Math.abs(s / steps - 0.5) > 0.28) continue;
        v.add(Math.round(x), y, Math.round(z), color);
        if (y > 2) v.add(Math.round(x * 0.96), y, Math.round(z * 0.96), color);
      }
    }
    // pointed petal tip
    const tipR = 1.1;
    for (let ty = 5; ty <= 6; ty++) {
      const shrink = 6 - ty;
      const steps = Math.max(1, shrink + 1);
      for (let s = -steps; s <= steps; s++) {
        const a = centerAngle + (s / Math.max(1, steps)) * 0.28;
        const x = Math.cos(a) * (tipR + shrink * 0.6);
        const z = Math.sin(a) * (tipR + shrink * 0.6) * 0.85 + 0.5;
        v.add(Math.round(x), ty, Math.round(z), s === 0 ? pal.light : colorBase);
      }
    }
  }
  // Inner petals
  for (let y = -1; y <= 3; y++) {
    const radius = 2 + (y + 1) * 0.12;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      if (i % 3 === 0) {
        v.add(Math.round(Math.cos(a) * radius), y, Math.round(Math.sin(a) * radius * 0.85) + 1, pal.light);
      }
    }
  }
  v.add(0, 2, 1, pal.deep);
  v.add(0, -2, 0, '#4e6e43');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    v.add(Math.round(Math.cos(a) * 2.6), -2, Math.round(Math.sin(a) * 2.2), rnd() > 0.5 ? '#587949' : '#4b693f');
  }
  return v.voxels;
}

export function buildFlowerHeadVoxels(species: SpeciesId, pal: BloomPalette, seed: string): Voxel[] {
  switch (species) {
    case 'rosa':
      return buildRose(pal, seed);
    case 'peonia':
      return buildPeony(pal, seed);
    case 'gerbera':
      return buildGerbera(pal, seed);
    case 'margarita':
      return buildDaisy(pal, seed);
    case 'girasol':
      return buildSunflower(pal, seed);
    case 'crisantemo':
      return buildChrysanthemum(pal, seed);
    case 'hortensia':
      return buildHydrangea(pal, seed);
    case 'lavanda':
      return buildLavender(pal, seed);
    case 'tulipan':
      return buildTulip(pal, seed);
  }
}

/** Flat, chunky leaf that fans out from a stem. */
export function addLeafVoxels(
  v: VoxelSet,
  origin: [number, number, number],
  angle: number,
  length: number,
  width: number,
  color: string,
  lift = 0.55,
): void {
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  const sideX = -dz;
  const sideZ = dx;
  for (let i = 0; i <= length; i += 0.55) {
    const t = i / length;
    const half = Math.max(0.45, width * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.04)), 0.7) * (1 - t * 0.25));
    const steps = Math.max(1, Math.ceil(half * 2));
    for (let s = -steps; s <= steps; s++) {
      const off = (s / steps) * half;
      const x = origin[0] + dx * i + sideX * off;
      const z = origin[2] + dz * i + sideZ * off;
      const y = origin[1] + lift * i * 0.34 + Math.abs(off) * 0.25 - t * t * i * 0.1;
      const shadeColor = s > steps * 0.3 ? shade(color, -0.18) : s < -steps * 0.3 ? shade(color, 0.16) : color;
      v.add(Math.round(x), Math.round(y), Math.round(z), shadeColor);
    }
  }
}

export interface CreateFlowerOptions {
  species: SpeciesId;
  colorId: string;
  headPosition: [number, number, number];
  headQuaternion?: THREE.Quaternion;
  stemFrom?: [number, number, number];
  voxelScale: number;
  seed: string;
  leafCount?: number;
  castShadow?: boolean;
  /** Scales only the flower head, letting dense bouquets breathe. */
  headScale?: number;
}

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();
const _s = new THREE.Vector3();

/**
 * Creates one complete flower (head + curved stem + leaves) anchored at `stemFrom`.
 * The mesh is a single draw call; caller only needs to scale the group and place it.
 */
export function createFlowerGroup(options: CreateFlowerOptions): THREE.Group {
  const { species, colorId, headPosition, voxelScale, seed } = options;
  const pal = bloomPalette(species, colorId);
  const rnd = seedRandom(`flower-${species}-${colorId}-${seed}`);
  const [hx, hy, hz] = headPosition;
  const quat = options.headQuaternion ?? new THREE.Quaternion();
  const from = options.stemFrom ?? [0, 0, 0];
  const v = new VoxelSet();

  // Stem with a gentle bow, so bouquets don't look like wire.
  const stemColor = (t: number) => STEM_GREENS[Math.round(t * 10) % STEM_GREENS.length];
  const dirX = hx - from[0];
  const dirY = hy - from[1];
  const dirZ = hz - from[2];
  const length = Math.hypot(dirX, dirY, dirZ);
  const bow = Math.min(3.5, length * 0.09);
  const perp = new THREE.Vector3(-dirZ, 0, dirX).normalize();
  const points: Array<[number, number, number]> = [];
  const segments = 4;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const arc = Math.sin(Math.PI * t) * bow;
    points.push([
      from[0] + dirX * t + perp.x * arc,
      from[1] + dirY * t,
      from[2] + dirZ * t + perp.z * arc,
    ]);
  }
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const steps = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      v.add(x, y, z, stemColor((i + t) / segments), {
        sx: species === 'girasol' ? 1.35 : 1.1,
        sy: 1.1,
        sz: species === 'girasol' ? 1.35 : 1.1,
      });
      if (species === 'rosa' && Math.round(y) % 7 === 0) {
        v.add(x + 1, y, z, '#7d5a46', { sx: 0.7, sy: 0.7, sz: 0.7 });
      }
    }
  }

  // Leaves
  const leafCount = options.leafCount ?? (species === 'lavanda' ? 2 : species === 'tulipan' ? 2 : 3);
  const leafBase = species === 'girasol' || species === 'tulipan' ? 2.1 : 1.25;
  for (let i = 0; i < leafCount; i++) {
    const t = 0.28 + (i / Math.max(1, leafCount)) * 0.5;
    const idx = Math.min(points.length - 2, Math.floor(t * (points.length - 1)));
    const lt = t * (points.length - 1) - idx;
    const a = points[idx];
    const b = points[idx + 1];
    const origin: [number, number, number] = [
      a[0] + (b[0] - a[0]) * lt,
      a[1] + (b[1] - a[1]) * lt,
      a[2] + (b[2] - a[2]) * lt,
    ];
    const angle = rnd() * Math.PI * 2;
    const color = LEAF_GREENS[Math.floor(rnd() * LEAF_GREENS.length)];
    const len = leafBase + rnd() * 1.4;
    addLeafVoxels(v, origin, angle, len, species === 'lavanda' ? 0.35 : 0.8, color, 0.45 + rnd() * 0.4);
    if (species === 'girasol' || species === 'tulipan' || species === 'rosa') {
      addLeafVoxels(v, origin, angle + Math.PI, len * 0.8, 0.7, shade(color, -0.1), 0.35);
    }
  }

  // Head, rotated into place
  const head = buildFlowerHeadVoxels(species, pal, seed);
  _q.copy(quat);
  _m.compose(_v.set(hx, hy, hz), _q, _s.setScalar(options.headScale ?? 1));
  v.append(head, _m);

  const mesh = buildVoxelMesh(v.voxels, {
    castShadow: options.castShadow ?? true,
    roughness: species === 'rosa' || species === 'peonia' ? 0.9 : 0.75,
  });
  mesh.scale.setScalar(voxelScale);
  const group = new THREE.Group();
  group.add(mesh);
  group.userData.species = species;
  group.userData.colorId = colorId;
  group.userData.headPosition = new THREE.Vector3(hx, hy, hz).multiplyScalar(voxelScale);
  return group;
}

export { FLOWERS };
