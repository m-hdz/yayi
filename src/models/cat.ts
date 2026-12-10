import * as THREE from 'three';
import { VoxelSet, buildVoxelMesh } from './voxel';

const ORANGE = '#e18b3f';
const ORANGE_LIGHT = '#f2aa61';
const ORANGE_DARK = '#b96b2f';
const CREAM = '#f8ecd9';
const CREAM_SHADE = '#e4d4bd';
const PINK = '#e79a9d';
const GREEN_EYE = '#86b94f';
const EYE_DARK = '#2f3d22';

function pixelHeartTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = '#ff9fba';
  const rows = [
    '0110011001100000',
    '1111111111110000',
    '1111111111110000',
    '1111111111110000',
    '0111111111100000',
    '0011111111000000',
    '0001111110000000',
    '0000111100000000',
    '0000011000000000',
  ];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '1') {
        ctx.fillStyle = y < 2 ? '#ffd3df' : y > 5 ? '#eb7693' : '#ff9fba';
        ctx.fillRect(x + 4, y + 4, 1, 1);
      }
    }
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface HeartSprite {
  sprite: THREE.Sprite;
  vy: number;
  vx: number;
  life: number;
}

export class PistachoCat {
  readonly group = new THREE.Group();
  readonly body: THREE.Group;
  readonly head: THREE.Group;
  readonly tail: THREE.Group;
  private eyelids: THREE.Group[] = [];
  private heartGroup = new THREE.Group();
  private churu: THREE.Group;
  private hearts: HeartSprite[] = [];
  private heartTexture: THREE.Texture;
  private blinkIn = 2.4 + Math.random() * 2.5;
  private blinkT = 0;
  private purrT = 0;
  private churuT = 0;
  private lookYaw = 0;
  private lookPitch = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private happyT = 0;
  private earTwitch = 0;
  private nextEar = 4;

  constructor() {
    this.group.name = 'Pistacho';
    this.group.scale.setScalar(0.034);

    // ----- Body -----
    this.body = new THREE.Group();
    const bodySet = new VoxelSet();
    bodySet.ellipsoid(0, 6.4, 0, 6.2, 7.2, 4.9, (x, y, z) => {
      if (z > 2.2 && Math.abs(x) < 3.5 && y < 10.5 && y > 0.5) return CREAM;
      if (Math.abs(y - 10.4) < 1.1 && z < 1.5 && Math.abs(x) > 2) return ORANGE_DARK;
      if (Math.abs(y - 5.5) < 0.9 && z < 1 && Math.abs(x) > 3.4) return ORANGE_DARK;
      if (z > 2.8 && y > 10) return ORANGE_LIGHT;
      return ORANGE;
    });
    // Front paws
    for (const side of [-1, 1]) {
      bodySet.ellipsoid(side * 3.5, 2.4, 4.2, 1.9, 2.8, 1.8, (_x, y) => (y < 3 ? CREAM : ORANGE));
      bodySet.add(side * 4.2, 1.4, 5.8, CREAM_SHADE);
      bodySet.add(side * 3.3, 1.2, 5.9, '#cdbca3');
      bodySet.add(side * 4.7, 1.2, 5.9, '#cdbca3');
    }
    // Back haunches
    for (const side of [-1, 1]) {
      bodySet.ellipsoid(side * 5.1, 4.0, -1.4, 2.4, 3.6, 3.2, ORANGE);
      bodySet.ellipsoid(side * 5.4, 4.1, -0.6, 1.6, 2.8, 2.6, ORANGE_DARK);
    }
    // Chest fluff
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) - 1;
      const y = 9 + Math.floor(i / 3);
      bodySet.add(x * 1.8, y, 4.6 - Math.abs(x), i === 4 ? CREAM_SHADE : CREAM);
    }
    const bodyMesh = buildVoxelMesh(bodySet.voxels, { castShadow: true, roughness: 0.92 });
    this.body.add(bodyMesh);
    this.group.add(this.body);

    // ----- Head -----
    this.head = new THREE.Group();
    this.head.position.set(0, 16.2, 1.1);
    const headSet = new VoxelSet();
    headSet.ellipsoid(0, 1.2, 0, 6.5, 5.4, 5.3, (x, y, z) => {
      if (z > 3.1 && Math.abs(x) < 3.6 && y < 1.4) return CREAM;
      if (Math.abs(y - 5.2) < 0.9 && z < 1.5 && Math.abs(x) < 2.8 && x % 2 === 0) return ORANGE_DARK;
      if (Math.abs(x) > 5.2 && y > 2.3) return ORANGE_LIGHT;
      if (z > 3.5 && y > 2.5) return ORANGE_LIGHT;
      return ORANGE;
    });
    // Cheek floof
    for (const side of [-1, 1]) {
      headSet.ellipsoid(side * 4.8, 0.2, 2.8, 2.4, 2.4, 2.2, ORANGE_LIGHT);
      headSet.add(side * 7.2, 0.2, 2.2, ORANGE);
      headSet.add(side * 7.2, -0.7, 2.0, ORANGE_DARK);
    }
    // Muzzle
    headSet.ellipsoid(0, -1.2, 4.2, 2.6, 1.8, 1.2, CREAM);
    headSet.add(0, -0.8, 5.9, PINK);
    headSet.add(0, -1.8, 5.9, '#b86e70');
    headSet.add(-0.8, -2.2, 5.7, CREAM_SHADE);
    headSet.add(0.8, -2.2, 5.7, CREAM_SHADE);
    headSet.add(-1.4, -2.8, 5.3, '#8d6c58');
    headSet.add(1.4, -2.8, 5.3, '#8d6c58');
    // Grumpy mouth
    headSet.add(0, -2.8, 5.8, '#8d6c58');
    headSet.add(-0.8, -3.3, 5.6, '#8d6c58');
    headSet.add(0.8, -3.3, 5.6, '#8d6c58');

    // Eyes: bright green with a vertical slit, tilted into a grumpy stare
    for (const side of [-1, 1]) {
      const ex = side * 2.7;
      headSet.add(ex, 1.2, 5.1, GREEN_EYE, { sx: 2.7, sy: 1.6, sz: 1 });
      headSet.add(ex - side * 0.2, 1.2, 5.5, EYE_DARK, { sx: 0.9, sy: 1.5, sz: 0.4 });
      headSet.add(ex + side * 0.8, 1.7, 5.45, '#e7f5cb', { sx: 0.5, sy: 0.5, sz: 0.3 });
      // eyelid / brow ledge
      headSet.add(ex, 2.6, 5.2, ORANGE_DARK, { sx: 3.2, sy: 0.6, sz: 0.8 });
      headSet.add(ex + side * 1.2, 3.1, 5.1, ORANGE_DARK, { sx: 1.2, sy: 0.5, sz: 0.7 });
    }

    // Ears
    for (const side of [-1, 1]) {
      for (let row = 0; row < 4; row++) {
        const width = 3.3 - row * 0.7;
        for (let i = -Math.ceil(width / 2); i <= Math.ceil(width / 2); i++) {
          headSet.add(side * (3.2 + i * 0.8), 5.2 + row, -0.4 + row * 0.15, row === 3 ? ORANGE_DARK : ORANGE);
        }
      }
      headSet.add(side * 4.5, 6.2, 0.9, PINK, { sx: 1.4, sy: 1.6, sz: 0.5 });
      headSet.add(side * 4.3, 6.8, 0.9, PINK, { sx: 0.8, sy: 0.8, sz: 0.5 });
    }

    // Whiskers
    for (const side of [-1, 1]) {
      headSet.add(side * 5.4, -1.1, 5.5, '#fff8e9', { sx: 3.8, sy: 0.22, sz: 0.22 });
      headSet.add(side * 5.4, -2.0, 5.4, '#fff8e9', { sx: 3.3, sy: 0.2, sz: 0.2 });
      headSet.add(side * 5.6, -0.2, 5.2, '#fff8e9', { sx: 2.8, sy: 0.2, sz: 0.2 });
    }
    // Forehead stripes
    headSet.add(0, 4.6, 3.3, ORANGE_DARK, { sx: 1.1, sy: 0.7, sz: 1.2 });
    headSet.add(-1.8, 4.1, 3.4, ORANGE_DARK, { sx: 0.9, sy: 0.6, sz: 1.1 });
    headSet.add(1.8, 4.1, 3.4, ORANGE_DARK, { sx: 0.9, sy: 0.6, sz: 1.1 });
    const headMesh = buildVoxelMesh(headSet.voxels, { castShadow: true, roughness: 0.92 });
    this.head.add(headMesh);

    // Separate eyelids so they can blink
    for (const side of [-1, 1]) {
      const lidGroup = new THREE.Group();
      lidGroup.position.set(side * 2.7, 2.1, 5.4);
      const lidSet = new VoxelSet();
      for (let x = -1; x <= 1; x++) {
        lidSet.add(x * 0.9, 0, 0, ORANGE, { sx: 1.1, sy: 1, sz: 0.6 });
        lidSet.add(x * 0.9, -0.8, 0, x === 0 ? '#a96536' : ORANGE_DARK, { sx: 1, sy: 0.35, sz: 0.55 });
      }
      const lidMesh = buildVoxelMesh(lidSet.voxels, { roughness: 0.9 });
      lidGroup.add(lidMesh);
      lidGroup.scale.y = 0.03;
      this.head.add(lidGroup);
      this.eyelids.push(lidGroup);
    }
    this.group.add(this.head);

    // ----- Tail -----
    this.tail = new THREE.Group();
    this.tail.position.set(4.2, 3.4, -3.6);
    const tailSet = new VoxelSet();
    const tailPoints: Array<[number, number, number]> = [
      [0, 0, 0],
      [2.4, 1.2, -1],
      [4.6, 3.2, -1.4],
      [5.8, 6.2, -0.8],
      [5.2, 9.2, 0.4],
      [3.6, 11.4, 1.6],
      [1.6, 12.4, 2.4],
    ];
    for (let i = 0; i < tailPoints.length - 1; i++) {
      const a = tailPoints[i];
      const b = tailPoints[i + 1];
      const steps = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 2));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = a[0] + (b[0] - a[0]) * t;
        const y = a[1] + (b[1] - a[1]) * t;
        const z = a[2] + (b[2] - a[2]) * t;
        const thick = i > tailPoints.length - 4 ? 0.9 : 1.2;
        const color = y > 10 ? ORANGE_DARK : i % 2 && t < 0.6 ? ORANGE_LIGHT : ORANGE;
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            if (dx * dx + dz * dz > 1) continue;
            tailSet.add(x + dx * thick, y + (dz === 0 ? 0.5 : 0), z + dz * thick, color, {
              sx: thick,
              sy: thick * 1.3,
              sz: thick,
            });
          }
        }
      }
    }
    const tailMesh = buildVoxelMesh(tailSet.voxels, { castShadow: true, roughness: 0.95 });
    this.tail.add(tailMesh);
    this.group.add(this.tail);

    // ----- Churu reward treat -----
    this.churu = new THREE.Group();
    const churuSet = new VoxelSet();
    for (let y = 0; y < 12; y++) {
      const color = y % 4 === 0 ? '#e9b477' : y % 2 === 0 ? '#f4d3a2' : '#f8e6c8';
      churuSet.add(0, y, 0, color, { sx: 1.25, sy: 1.05, sz: 1.25 });
      churuSet.add(0, y + 0.5, 1, y % 4 === 1 ? '#db9f63' : '#f7dfbc', { sx: 0.7, sy: 0.8, sz: 0.35 });
    }
    churuSet.add(0, -1, 0, '#f8e6c8', { sx: 1.4, sy: 0.8, sz: 1.4 });
    const churuMesh = buildVoxelMesh(churuSet.voxels, { roughness: 0.7 });
    this.churu.add(churuMesh);
    this.churu.position.set(0, 10, 7);
    this.churu.rotation.set(-1.1, 0, 0.4);
    this.churu.scale.setScalar(0.001);
    this.group.add(this.churu);

    // ----- Hearts -----
    this.heartTexture = pixelHeartTexture();
    this.heartGroup.position.set(0, 17, 5);
    this.group.add(this.heartGroup);
  }

  pet(): void {
    this.purrT = 2.8;
    this.happyT = 3;
    this.spawnHearts(6);
    this.blinkIn = Math.min(this.blinkIn, 0.4);
  }

  rewardChuru(): void {
    this.churuT = 4.2;
    this.purrT = 5;
    this.happyT = 5;
    this.spawnHearts(11);
    this.blinkIn = 0.25;
  }

  private spawnHearts(count: number): void {
    if (this.hearts.length > 20) return;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.heartTexture,
        transparent: true,
        depthWrite: false,
        opacity: 1,
      });
      const sprite = new THREE.Sprite(mat);
      const scale = 2.5 + Math.random() * 2;
      sprite.scale.set(scale, scale, 1);
      sprite.position.set((Math.random() - 0.5) * 8, 3 + Math.random() * 5, (Math.random() - 0.5) * 4);
      this.heartGroup.add(sprite);
      this.hearts.push({
        sprite,
        vy: 3.4 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 2,
        life: 1.5 + Math.random() * 0.9,
      });
    }
  }

  setLookTarget(worldPosition: THREE.Vector3): void {
    const local = this.group.worldToLocal(worldPosition.clone());
    const dx = local.x;
    const dz = local.z - 1.1;
    this.targetYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.55, 0.55);
    this.targetPitch = THREE.MathUtils.clamp(-Math.atan2(local.y - 15, Math.hypot(dx, dz) + 0.01), -0.18, 0.14);
  }

  update(dt: number, elapsed: number): void {
    const d = Math.min(dt, 0.05);
    const purring = this.purrT > 0;
    if (this.purrT > 0) this.purrT -= d;
    if (this.churuT > 0) this.churuT -= d;
    if (this.happyT > 0) this.happyT -= d;

    // Breathing / purring
    const breath = Math.sin(elapsed * (purring ? 7 : 2.1)) * (purring ? 0.012 : 0.018);
    this.body.scale.set(1 + breath, 1 + breath * 0.6, 1 + breath);
    this.body.rotation.z = Math.sin(elapsed * 0.7) * 0.008 + (purring ? Math.sin(elapsed * 30) * 0.002 : 0);

    // Head follows the visitor, with a curious idle sway
    this.lookYaw += (this.targetYaw - this.lookYaw) * Math.min(1, d * 5);
    this.lookPitch += (this.targetPitch - this.lookPitch) * Math.min(1, d * 5);
    const churuLift = this.churuT > 0 ? -0.1 : 0;
    this.head.rotation.y = this.lookYaw + Math.sin(elapsed * 0.6) * 0.035;
    this.head.rotation.x = -this.lookPitch + churuLift + Math.sin(elapsed * 0.45 + 1) * 0.025;
    this.head.rotation.z = Math.sin(elapsed * 0.5) * 0.022 + this.earTwitch * 0.05 * Math.sin(elapsed * 40);

    // Ears flick
    this.nextEar -= d;
    if (this.nextEar <= 0) {
      this.nextEar = 4 + Math.random() * 6;
      this.earTwitch = 0.35;
    }
    if (this.earTwitch > 0) this.earTwitch -= d;

    // Tail sway
    const tailSpeed = purring ? 5 : 1.2;
    this.tail.rotation.z = Math.sin(elapsed * tailSpeed * 0.6) * (purring ? 0.1 : 0.055);
    this.tail.rotation.x = Math.sin(elapsed * 0.7 + 0.5) * 0.035;

    // Blinking
    this.blinkIn -= d;
    if (this.blinkIn <= 0) {
      this.blinkT = 0.16;
      this.blinkIn = 3.2 + Math.random() * 3.6;
    }
    let lid = 0.03;
    if (this.blinkT > 0) {
      this.blinkT -= d;
      const p = 1 - Math.abs(this.blinkT / 0.16 - 0.5) * 2;
      lid = Math.max(0.03, p);
    }
    if (this.happyT > 0) lid = Math.max(lid, 0.62);
    for (const eye of this.eyelids) eye.scale.y = lid;

    // Churu treat animation
    if (this.churuT > 0) {
      const p = Math.min(1, (4.2 - this.churuT) / 0.5);
      const s = Math.sin(Math.min(1, (4.2 - this.churuT) / 4.2) * Math.PI);
      this.churu.scale.setScalar(Math.max(0.001, (p * 0.6 + s * 0.4)));
      this.churu.position.y = 12 + Math.sin(elapsed * 2.4) * 0.5;
      this.churu.rotation.z = 0.25 + Math.sin(elapsed * 1.5) * 0.08;
    } else {
      this.churu.scale.setScalar(0.001);
    }

    // Hearts float up and fade
    const heartAlpha = 1 - Math.min(1, this.hearts.length / 18);
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.life -= d;
      h.sprite.position.y += h.vy * d;
      h.sprite.position.x += h.vx * d;
      const mat = h.sprite.material as THREE.SpriteMaterial;
      mat.opacity = Math.min(1, h.life * 1.2) * Math.max(0.4, 1 - heartAlpha * 0.4);
      if (h.life <= 0) {
        this.heartGroup.remove(h.sprite);
        mat.dispose();
        this.hearts.splice(i, 1);
      }
    }
  }

  /** Higher-contrast blink for the grumpy "talk" pose. */
  grumble(): void {
    this.blinkT = 0.12;
    this.blinkIn = 2.2;
    this.head.rotation.z += 0.015;
  }
}
