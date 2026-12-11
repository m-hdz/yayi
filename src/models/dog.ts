import * as THREE from 'three';
import { VoxelSet, buildVoxelMesh } from './voxel';

// Granola: a caramel chihuahua with oversized ears, white chest, white paws and
// very serious dark eyes. Every voxel is generated in code.

const TAN = '#c98a4b';
const TAN_LIGHT = '#e0a866';
const TAN_DARK = '#9c6432';
const CREAM = '#f8f0e2';
const CREAM_SHADE = '#e5d5bd';
const PINK = '#e7a8a0';
const NOSE = '#3b2a22';
const EYE = '#241713';
const EYE_WARM = '#6b4a37';
const COLLAR = '#6d3f33';
const COLLAR_LIGHT = '#a3634a';
const TAG = '#e8c477';
const BISCUIT = '#d9a25a';
const BISCUIT_LIGHT = '#f0c584';
const BISCUIT_DARK = '#b47837';

function pixelHeartTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 16, 16);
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

export class GranolaDog {
  readonly group = new THREE.Group();
  readonly rig = new THREE.Group();
  readonly body: THREE.Group;
  readonly head: THREE.Group;
  readonly tail: THREE.Group;
  private ears: THREE.Group[] = [];
  private eyelids: THREE.Group[] = [];
  private heartGroup = new THREE.Group();
  private treat: THREE.Group;
  private hearts: HeartSprite[] = [];
  private heartTexture: THREE.Texture;
  private blinkIn = 2.2 + Math.random() * 2.4;
  private blinkT = 0;
  private happyT = 0;
  private treatT = 0;
  private hopT = 0;
  private lookYaw = 0;
  private lookPitch = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private earTwitch = 0;
  private nextEar = 3.4;

  constructor() {
    this.group.name = 'Granola';
    this.group.scale.setScalar(0.032);
    this.group.add(this.rig);

    // ----- Body -----
    this.body = new THREE.Group();
    const bodySet = new VoxelSet();
    bodySet.ellipsoid(0, 6.4, 0, 5.3, 5.7, 4.2, (x, y, z) => {
      if (z > 1.7 && Math.abs(x) < 3.3 && y < 10.2) return CREAM;
      if (z > 2.7 && y > 7.4 && y < 10.6) return CREAM_SHADE;
      if (Math.abs(x) > 4.1 && y > 4) return TAN_DARK;
      return TAN;
    });
    // Chest fluff: a soft white bib.
    for (let i = 0; i < 12; i++) {
      const x = (i % 4) - 1.5;
      const y = 5.6 + Math.floor(i / 4) * 1.5;
      bodySet.add(x * 1.35, y, 4.35 - Math.abs(x) * 0.25, i % 5 === 0 ? CREAM_SHADE : CREAM);
    }
    // Front legs and white paws
    for (const side of [-1, 1]) {
      bodySet.ellipsoid(side * 3.1, 2.4, 3.4, 1.6, 2.6, 1.6, (_x, y) => (y < 2 ? CREAM : TAN));
      bodySet.add(side * 3.1, 0.8, 5.1, CREAM);
      bodySet.add(side * 2.4, 0.55, 5.2, CREAM_SHADE);
      bodySet.add(side * 3.8, 0.55, 5.2, CREAM_SHADE);
      bodySet.add(side * 2.7, 1.3, 5.3, '#b99a78');
      bodySet.add(side * 3.7, 1.3, 5.3, '#b99a78');
      // Back haunches
      bodySet.ellipsoid(side * 4.4, 3.8, -1.2, 2.3, 3.4, 3.0, TAN);
      bodySet.ellipsoid(side * 4.7, 3.9, -0.4, 1.5, 2.6, 2.3, TAN_DARK);
      bodySet.ellipsoid(side * 4.5, 1.6, 1.2, 1.5, 1.5, 1.4, CREAM);
    }
    // A few caramel freckles on the back
    for (let i = 0; i < 7; i++) {
      bodySet.add((i % 3) - 1, 8.2 + (i % 2), -3.8, i % 2 ? TAN_DARK : TAN_LIGHT);
    }
    const bodyMesh = buildVoxelMesh(bodySet.voxels, { castShadow: true, roughness: 0.94 });
    this.body.add(bodyMesh);

    // Collar with a little brass tag
    const collarSet = new VoxelSet();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const x = Math.cos(a) * 3.9;
      const z = Math.sin(a) * 3.3 + 0.4;
      collarSet.add(x, 10.9 + Math.sin(a * 2) * 0.18, z, i % 3 === 0 ? COLLAR_LIGHT : COLLAR, {
        sx: 1.1,
        sy: 0.9,
        sz: 1.1,
      });
    }
    collarSet.add(0, 9.9, 4.4, TAG, { sx: 1.3, sy: 1.3, sz: 0.5 });
    collarSet.add(0, 9.5, 4.5, '#b98f4a', { sx: 0.6, sy: 0.6, sz: 0.4 });
    const collarMesh = buildVoxelMesh(collarSet.voxels, { roughness: 0.72, metalness: 0.08 });
    this.body.add(collarMesh);
    this.rig.add(this.body);

    // ----- Head -----
    this.head = new THREE.Group();
    this.head.position.set(0, 15.0, 1.0);
    const headSet = new VoxelSet();
    // Apple-shaped chihuahua head, a little wider at the top.
    headSet.ellipsoid(0, 1.4, 0, 6.0, 5.2, 5.0, (x, y, z) => {
      if (z > 2.8 && Math.abs(x) < 3.2 && y < 0.6) return CREAM;
      if (Math.abs(x) > 4.6 && y > 2.2) return TAN_LIGHT;
      if (z > 3.6 && y > 2.8) return TAN_LIGHT;
      if (y > 4.2 && z < 1.4) return TAN_DARK;
      return TAN;
    });
    // Cream blaze up the forehead
    for (let i = 0; i < 5; i++) {
      headSet.add((i % 2) - 0.5, 3.6 + Math.floor(i / 2) * 0.7, 4.7 - i * 0.2, CREAM, {
        sx: 0.85,
        sy: 0.75,
        sz: 0.6,
      });
    }
    // Cheeks
    for (const side of [-1, 1]) {
      headSet.ellipsoid(side * 4.3, -0.4, 2.6, 2.0, 2.1, 2.0, TAN_LIGHT);
      headSet.add(side * 5.2, -0.2, 3.2, TAN);
    }
    // Muzzle: tan top, white chin
    headSet.ellipsoid(0, -1.5, 4.1, 2.9, 1.8, 1.5, CREAM);
    headSet.ellipsoid(0, -0.5, 4.3, 2.4, 1.0, 1.0, TAN_LIGHT);
    headSet.add(0, -0.7, 6.05, NOSE, { sx: 1.5, sy: 0.95, sz: 0.75 });
    headSet.add(-0.55, -0.85, 6.15, '#7a5040', { sx: 0.5, sy: 0.4, sz: 0.3 });
    headSet.add(0.55, -0.85, 6.15, '#7a5040', { sx: 0.5, sy: 0.4, sz: 0.3 });
    headSet.add(0, -1.8, 5.9, '#6f4a3c');
    headSet.add(-1.1, -2.2, 5.75, '#6f4a3c');
    headSet.add(1.1, -2.2, 5.75, '#6f4a3c');
    headSet.add(0, -2.7, 5.5, PINK, { sx: 1.1, sy: 0.9, sz: 0.4 });

    // Big, dark, glossy eyes
    for (const side of [-1, 1]) {
      const ex = side * 2.7;
      headSet.add(ex, 1.5, 4.85, EYE, { sx: 2.5, sy: 2.7, sz: 1.0 });
      headSet.add(ex + side * 0.35, 1.2, 5.3, EYE_WARM, { sx: 1.2, sy: 1.3, sz: 0.35 });
      headSet.add(ex + side * 0.55, 2.15, 5.45, '#fff8e8', { sx: 0.7, sy: 0.7, sz: 0.28 });
      headSet.add(ex - side * 0.4, 0.6, 5.45, '#fff8e8', { sx: 0.4, sy: 0.4, sz: 0.2 });
      // Brow ridge
      headSet.add(ex, 3.25, 4.7, TAN_DARK, { sx: 3.0, sy: 0.55, sz: 0.7 });
    }
    const headMesh = buildVoxelMesh(headSet.voxels, { castShadow: true, roughness: 0.92 });
    this.head.add(headMesh);

    // Separate eyelids so Granola can blink and squint with joy.
    for (const side of [-1, 1]) {
      const lidGroup = new THREE.Group();
      lidGroup.position.set(side * 2.7, 2.7, 5.35);
      const lidSet = new VoxelSet();
      for (let x = -1; x <= 1; x++) {
        lidSet.add(x * 0.95, 0, 0, TAN, { sx: 1.15, sy: 1, sz: 0.6 });
        lidSet.add(x * 0.95, -0.85, 0, x === 0 ? TAN_LIGHT : TAN_DARK, { sx: 1.0, sy: 0.35, sz: 0.55 });
      }
      const lidMesh = buildVoxelMesh(lidSet.voxels, { roughness: 0.9 });
      lidGroup.add(lidMesh);
      lidGroup.scale.y = 0.03;
      this.head.add(lidGroup);
      this.eyelids.push(lidGroup);
    }

    // Oversized upright ears, each on a pivot so they can perk and flop.
    for (const side of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(side * 4.0, 3.0, -0.4);
      const earSet = new VoxelSet();
      for (let row = 0; row < 9; row++) {
        const width = 2.5 - row * 0.2;
        const cx = side * (0.15 + row * 0.28);
        const yy = row * 1.05;
        for (let ix = -Math.ceil(width / 2); ix <= Math.ceil(width / 2); ix++) {
          const edge = Math.abs(ix) >= width / 2 - 0.6;
          earSet.add(cx + ix, yy, 0, row > 7 ? TAN_DARK : edge ? TAN_DARK : TAN, {
            sx: 1.05,
            sy: 1.05,
            sz: 1.0,
          });
          if (row > 0 && row < 7 && Math.abs(ix) < width / 2 - 0.8) {
            earSet.add(cx + ix, yy, 0.85, row < 2 ? PINK : '#eab7af', { sx: 0.85, sy: 0.85, sz: 0.4 });
          }
        }
      }
      // Tuft at the tip
      earSet.add(side * 3.4, 9.7, 0, TAN_LIGHT, { sx: 0.8, sy: 1.3, sz: 0.8 });
      earSet.add(side * 3.9, 10.3, 0, TAN_DARK, { sx: 0.6, sy: 0.7, sz: 0.6 });
      const earMesh = buildVoxelMesh(earSet.voxels, { castShadow: true, roughness: 0.94 });
      ear.add(earMesh);
      this.head.add(ear);
      this.ears.push(ear);
    }

    this.rig.add(this.head);

    // ----- Tail -----
    this.tail = new THREE.Group();
    this.tail.position.set(0, 6.0, -3.7);
    const tailSet = new VoxelSet();
    const tailPoints: Array<[number, number, number]> = [
      [0, 0, 0],
      [0.8, 1.5, -0.6],
      [2.2, 3.2, -0.5],
      [3.4, 5.3, 0.2],
      [3.5, 7.0, 1.1],
      [2.8, 8.0, 1.9],
    ];
    for (let i = 0; i < tailPoints.length - 1; i++) {
      const a = tailPoints[i];
      const b = tailPoints[i + 1];
      tailSet.line(a[0], a[1], a[2], b[0], b[1], b[2], i > 3 ? TAN_LIGHT : TAN, {
        width: i > 3 ? 1.6 : 2,
        height: i > 3 ? 1.6 : 2,
        depth: i > 3 ? 1.6 : 2,
      });
    }
    tailSet.add(2.4, 8.4, 2.2, TAN_DARK, { sx: 1.3, sy: 1.4, sz: 1.3 });
    const tailMesh = buildVoxelMesh(tailSet.voxels, { castShadow: true, roughness: 0.95 });
    this.tail.add(tailMesh);
    this.rig.add(this.tail);

    // ----- Bone-shaped biscuit reward -----
    this.treat = new THREE.Group();
    const treatSet = new VoxelSet();
    for (let x = -2; x <= 2; x++) {
      treatSet.add(x, 0, 0, x % 2 ? BISCUIT_LIGHT : BISCUIT, { sx: 1.2, sy: 1.1, sz: 0.9 });
    }
    for (const sign of [-1, 1]) {
      for (const dy of [-1, 1]) {
        treatSet.add(sign * 3.2, dy * 0.9, 0, BISCUIT_LIGHT, { sx: 1.4, sy: 1.3, sz: 1.0 });
        treatSet.add(sign * 2.3, dy * 0.55, 0, BISCUIT, { sx: 1.1, sy: 1.0, sz: 0.9 });
      }
    }
    for (let i = 0; i < 5; i++) {
      treatSet.add(-2 + i, 0.5, 0.6, i % 2 ? BISCUIT_DARK : '#c98d47', { sx: 0.5, sy: 0.4, sz: 0.2 });
    }
    const treatMesh = buildVoxelMesh(treatSet.voxels, { roughness: 0.82 });
    this.treat.add(treatMesh);
    this.treat.position.set(0, 13, 7);
    this.treat.rotation.set(-0.9, 0, 0.35);
    this.treat.scale.setScalar(0.001);
    this.rig.add(this.treat);

    // ----- Hearts -----
    this.heartTexture = pixelHeartTexture();
    this.heartGroup.position.set(0, 19, 5);
    this.rig.add(this.heartGroup);
  }

  pet(): void {
    this.happyT = 3;
    this.hopT = Math.max(this.hopT, 0.5);
    this.spawnHearts(6);
    this.blinkIn = Math.min(this.blinkIn, 0.4);
  }

  rewardTreat(): void {
    this.treatT = 4.4;
    this.happyT = 5;
    this.hopT = 1.1;
    this.spawnHearts(12);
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
      const scale = 2.4 + Math.random() * 2;
      sprite.scale.set(scale, scale, 1);
      sprite.position.set((Math.random() - 0.5) * 9, 3 + Math.random() * 5, (Math.random() - 0.5) * 4);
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
    this.targetYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.6, 0.6);
    this.targetPitch = THREE.MathUtils.clamp(-Math.atan2(local.y - 15, Math.hypot(dx, dz) + 0.01), -0.2, 0.15);
  }

  update(dt: number, elapsed: number): void {
    const d = Math.min(dt, 0.05);
    const happy = this.happyT > 0;
    if (this.happyT > 0) this.happyT -= d;
    if (this.treatT > 0) this.treatT -= d;
    if (this.hopT > 0) this.hopT -= d;

    // Breathing
    const breath = Math.sin(elapsed * (happy ? 7.2 : 2.4)) * (happy ? 0.014 : 0.02);
    this.body.scale.set(1 + breath, 1 + breath * 0.6, 1 + breath);
    this.body.rotation.z = Math.sin(elapsed * 0.75) * 0.007 + (happy ? Math.sin(elapsed * 32) * 0.002 : 0);

    // Happy little hops
    if (this.hopT > 0) {
      const p = 1 - this.hopT / 1.1;
      this.rig.position.y = Math.abs(Math.sin(p * Math.PI * 2.2)) * Math.max(0.3, this.hopT) * 0.9;
    } else {
      this.rig.position.y += (0 - this.rig.position.y) * Math.min(1, d * 12);
    }

    // Head follows the visitor, with a curious tilt.
    this.lookYaw += (this.targetYaw - this.lookYaw) * Math.min(1, d * 5);
    this.lookPitch += (this.targetPitch - this.lookPitch) * Math.min(1, d * 5);
    const treatLift = this.treatT > 0 ? -0.12 : 0;
    this.head.rotation.y = this.lookYaw + Math.sin(elapsed * 0.7) * 0.04;
    this.head.rotation.x = -this.lookPitch + treatLift + Math.sin(elapsed * 0.5 + 1) * 0.03;
    this.head.rotation.z = Math.sin(elapsed * 0.45) * 0.045 + (happy ? Math.sin(elapsed * 2.8) * 0.09 : 0);

    // Ears: idle twitch, perked when excited, and one sleepy flop.
    this.nextEar -= d;
    if (this.nextEar <= 0) {
      this.nextEar = 3.2 + Math.random() * 5;
      this.earTwitch = 0.35;
    }
    if (this.earTwitch > 0) this.earTwitch -= d;
    const perk = happy ? 0.18 : 0;
    const wiggle = this.earTwitch > 0 ? Math.sin(elapsed * 44) * 0.08 * this.earTwitch : 0;
    this.ears.forEach((ear, index) => {
      const side = index === 0 ? -1 : 1;
      const flop = side === 1 ? 0.11 : -0.05;
      ear.rotation.z = side * (flop - perk) + wiggle + Math.sin(elapsed * 0.9 + index * 2) * 0.02;
      ear.rotation.x = Math.sin(elapsed * 1.1 + index) * 0.025;
    });

    // Tail: enthusiastic wag when happy, gentle sway at rest.
    const wagSpeed = happy ? 15 : 2.2;
    this.tail.rotation.y = Math.sin(elapsed * wagSpeed) * (happy ? 0.55 : 0.18);
    this.tail.rotation.x = Math.sin(elapsed * 0.8 + 0.5) * 0.05;

    // Blinking
    this.blinkIn -= d;
    if (this.blinkIn <= 0) {
      this.blinkT = 0.16;
      this.blinkIn = 3 + Math.random() * 3.4;
    }
    let lid = 0.03;
    if (this.blinkT > 0) {
      this.blinkT -= d;
      const p = 1 - Math.abs(this.blinkT / 0.16 - 0.5) * 2;
      lid = Math.max(0.03, p);
    }
    if (happy) lid = Math.max(lid, 0.66);
    for (const eye of this.eyelids) eye.scale.y = lid;

    // Biscuit reveal
    if (this.treatT > 0) {
      const p = Math.min(1, (4.4 - this.treatT) / 0.45);
      const s = Math.sin(Math.min(1, (4.4 - this.treatT) / 4.4) * Math.PI);
      this.treat.scale.setScalar(Math.max(0.001, p * 0.62 + s * 0.38));
      this.treat.position.y = 14 + Math.sin(elapsed * 2.6) * 0.6;
      this.treat.rotation.z = 0.35 + Math.sin(elapsed * 1.7) * 0.15;
      this.treat.rotation.y = Math.sin(elapsed * 1.3) * 0.3;
    } else {
      this.treat.scale.setScalar(0.001);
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

  /** Ears back and a little head shake for the "I'm not convinced" pose. */
  grumble(): void {
    this.blinkT = 0.12;
    this.blinkIn = 2.2;
    this.head.rotation.z += 0.02;
    for (const ear of this.ears) ear.rotation.x += 0.12;
  }
}
