import * as THREE from 'three';
import { FLOWERS, SHOP_DISPLAYS, colorName } from '../data/flowers';
import { buildVoxelMesh, VoxelSet } from '../models/voxel';
import { GranolaDog } from '../models/dog';
import { createFlowerGroup } from '../models/flowers';
import {
  createContactShadow,
  createSign,
  createTrugModel,
  makeBackdoorTexture,
  makeGlowTexture,
  makePetalTexture,
  makePottedPlant,
  makeRugTexture,
  makeWoodTexture,
} from '../models/props';
import type { SpeciesId } from '../types';
import { seedRandom } from '../utils/colors';
import {
  createGlowSprite,
  createRenderer,
  disposeScene,
  resizeRenderer,
  IS_COARSE,
} from './shared';

export interface ShopSceneCallbacks {
  onPickFlower: (species: SpeciesId, colorId: string) => boolean;
  onDogInteract: () => void;
  onNearDog: (near: boolean) => void;
  onReady?: () => void;
}

interface FlowerPickTarget {
  kind: 'flower';
  group: THREE.Group;
  species: SpeciesId;
  colorId: string;
  localHead: THREE.Vector3;
  baseY: number;
  baseRotZ: number;
}

interface DogPickTarget {
  kind: 'dog';
  localPoint: THREE.Vector3;
}

type PickTarget = FlowerPickTarget | DogPickTarget;

interface Pulse {
  target: FlowerPickTarget;
  time: number;
}

interface Burst {
  points: THREE.Points;
  velocities: THREE.Vector3[];
  life: number;
  maxLife: number;
}

const clamp = THREE.MathUtils.clamp;

export class ShopScene {
  private container: HTMLElement;
  private callbacks: ShopSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private raf = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;
  private tooltip: HTMLDivElement;

  private yaw = 0;
  private pitch = -0.04;
  private baseHeight = 1.56;
  private walkPhase = 0;
  private keys = new Set<string>();
  private joystick = new THREE.Vector2();
  private velocity = new THREE.Vector2();
  private wheelImpulse = 0;
  private paused = false;
  private dragging = false;
  private dragStart = new THREE.Vector2();
  private dragLast = new THREE.Vector2();
  private dragDistance = 0;
  private pointer = new THREE.Vector2();
  private pointerInside = false;
  private hoverKey = '';
  private nearDog = false;
  private dog!: GranolaDog;
  private pickTargets: PickTarget[] = [];
  private pulses: Pulse[] = [];
  private bursts: Burst[] = [];
  private petalTexture: THREE.Texture;
  private lights: Array<{ light: THREE.PointLight; base: number; phase: number }> = [];
  private lanterns: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];
  private dogCircle = { x: 0.55, z: 2.9, r: 0.62 };

  private onKeyDown: (event: KeyboardEvent) => void;
  private onKeyUp: (event: KeyboardEvent) => void;
  private onPointerDown: (event: PointerEvent) => void;
  private onPointerMove: (event: PointerEvent) => void;
  private onPointerUp: (event: PointerEvent) => void;
  private onWheel: (event: WheelEvent) => void;
  private onPointerLeave: () => void;

  constructor(container: HTMLElement, callbacks: ShopSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.scene.background = new THREE.Color('#07120e');
    this.scene.fog = new THREE.Fog('#07120e', 8.5, 23);
    this.renderer = createRenderer(container, { shadows: false });
    this.renderer.toneMappingExposure = 1.0;
    this.camera = new THREE.PerspectiveCamera(64, 1, 0.05, 60);
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(0, this.baseHeight, 8.45);
    this.petalTexture = makePetalTexture();

    this.buildRoom();
    this.buildLights();
    this.buildDisplays();
    this.buildDog();
    this.buildHangingGarden();
    this.buildCounter();
    this.buildFairyLights();
    this.buildScatteredPetals();

    this.tooltip = document.createElement('div');
    this.tooltip.className = 'scene-hover';
    this.tooltip.innerHTML = '<span class="scene-hover__title"></span><span class="scene-hover__sub"></span>';
    container.appendChild(this.tooltip);

    this.onKeyDown = (event) => {
      if (this.paused) return;
      const code = event.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
      this.keys.add(code);
      if (code === 'KeyE' && this.nearDog) this.callbacks.onDogInteract();
    };
    this.onKeyUp = (event) => this.keys.delete(event.code);
    this.onWheel = (event) => {
      if (this.paused) return;
      event.preventDefault();
      this.wheelImpulse = clamp(this.wheelImpulse - event.deltaY * 0.0018, -1.1, 1.1);
    };
    this.onPointerDown = (event) => {
      if (this.paused) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      this.dragging = true;
      this.dragStart.set(event.clientX, event.clientY);
      this.dragLast.copy(this.dragStart);
      this.dragDistance = 0;
      this.renderer.domElement.setPointerCapture(event.pointerId);
      this.renderer.domElement.style.cursor = 'grabbing';
    };
    this.onPointerMove = (event) => {
      const rect = this.container.getBoundingClientRect();
      this.pointer.set(event.clientX - rect.left, event.clientY - rect.top);
      this.pointerInside = true;
      if (!this.dragging) {
        this.updateHover();
        return;
      }
      const dx = event.clientX - this.dragLast.x;
      const dy = event.clientY - this.dragLast.y;
      this.dragLast.set(event.clientX, event.clientY);
      this.dragDistance += Math.abs(dx) + Math.abs(dy);
      if (this.dragDistance > 4) {
        const sensitivity = event.pointerType === 'touch' ? 0.0052 : 0.0034;
        this.yaw -= dx * sensitivity;
        this.pitch = clamp(this.pitch - dy * sensitivity, -0.58, 0.58);
        this.hideTooltip();
      }
    };
    this.onPointerUp = (event) => {
      if (!this.dragging) return;
      this.dragging = false;
      this.renderer.domElement.style.cursor = 'grab';
      if (this.renderer.domElement.hasPointerCapture(event.pointerId)) {
        this.renderer.domElement.releasePointerCapture(event.pointerId);
      }
      if (this.dragDistance < 9 && !this.paused) {
        const rect = this.container.getBoundingClientRect();
        this.pointer.set(event.clientX - rect.left, event.clientY - rect.top);
        this.pickAtPointer();
      }
    };
    this.onPointerLeave = () => {
      this.pointerInside = false;
      this.hideTooltip();
    };

    this.renderer.domElement.style.cursor = 'grab';
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointerleave', this.onPointerLeave);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.callbacks.onReady?.();
    this.animate();
  }

  // ------------------------------------------------------------------ BUILD

  private buildRoom(): void {
    const woodTex = makeWoodTexture('#6b4a2e', 11);
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9 });
    const darkWood = new THREE.MeshStandardMaterial({ color: '#3b2819', roughness: 0.94 });
    const floorTex = makeWoodTexture('#745238', 21);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(2, 8);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 22.4),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.86, color: '#c0a07d' }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -0.6);
    this.scene.add(floor);

    // Long pixel plank seams
    for (let i = -2; i <= 2; i++) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.006, 22.3), darkWood);
      seam.position.set(i * 1.24, 0.004, -0.6);
      this.scene.add(seam);
    }
    for (let z = -10.5; z < 10.5; z += 2.4) {
      for (let i = 0; i < 5; i++) {
        const seam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.005, 0.012), darkWood);
        seam.position.set(-2.5 + i * 1.25, 0.005, z + (i % 2) * 0.5);
        this.scene.add(seam);
      }
    }

    // Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: '#12382a', roughness: 0.96 });
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 22.5), wallMat);
    leftWall.position.set(-3.25, 1.7, -0.6);
    const rightWall = leftWall.clone();
    rightWall.position.x = 3.25;
    this.scene.add(leftWall, rightWall);

    // Back and front walls
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.4, 0.24), wallMat);
    backWall.position.set(0, 1.7, -11.5);
    const frontWall = backWall.clone();
    frontWall.position.z = 10.3;
    this.scene.add(backWall, frontWall);

    // Wainscoting
    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.04, 22.2), woodMat);
      panel.position.set(side * 3.11, 0.55, -0.6);
      this.scene.add(panel);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 22.3), darkWood);
      rail.position.set(side * 3.08, 1.09, -0.6);
      this.scene.add(rail);
      const baseboard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 22.3), darkWood);
      baseboard.position.set(side * 3.07, 0.09, -0.6);
      this.scene.add(baseboard);

      // Vertical timber posts
      for (let z = -10; z <= 10; z += 4) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 0.18), darkWood);
        post.position.set(side * 3.1, 1.65, z);
        this.scene.add(post);
      }

      // Upper shelf with little plants and jars
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 20), woodMat);
      shelf.position.set(side * 2.98, 2.72, -0.6);
      shelf.receiveShadow = true;
      this.scene.add(shelf);
      const rand = seedRandom(`shelf-${side}`);
      for (let i = 0; i < 9; i++) {
        const z = -9.5 + i * 2.25 + rand() * 0.5;
        if (rand() > 0.55) {
          const plant = makePottedPlant(0.9 + rand() * 0.5, `shelf-${side}-${i}`);
          plant.position.set(side * 2.95, 2.77, z);
          this.scene.add(plant);
        } else {
          const jar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.07, 0.08, 0.19, 7),
            new THREE.MeshStandardMaterial({ color: rand() > 0.5 ? '#b7c6a5' : '#d7b88f', roughness: 0.6 }),
          );
          jar.position.set(side * 2.95, 2.86, z);
          this.scene.add(jar);
        }
      }
    }

    // Ceiling
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 22.4),
      new THREE.MeshStandardMaterial({ color: '#0a1120', roughness: 1 }),
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 3.3, -0.6);
    this.scene.add(ceiling);

    for (let z = -10; z <= 9; z += 2.5) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.16, 0.2), darkWood);
      beam.position.set(0, 3.18, z);
      this.scene.add(beam);
    }
    const centreBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 21.5), woodMat);
    centreBeam.position.set(0, 3.12, -0.6);
    this.scene.add(centreBeam);

    // Hanging paper lanterns
    const lanternColors = ['#ffd9a0', '#f2b8c4', '#ffe6bd', '#d9b7d3'];
    const rand = seedRandom('lanterns');
    for (let i = 0; i < 6; i++) {
      const z = 7.6 - i * 3.25;
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (1.3 + rand() * 0.35);
      const y = 2.55 + rand() * 0.25;
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3.3 - y, 4), darkWood);
      cord.position.set(x, (3.3 + y) / 2, z);
      this.scene.add(cord);
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.15 + rand() * 0.04, 8, 6),
        new THREE.MeshBasicMaterial({ color: lanternColors[i % lanternColors.length] }),
      );
      lantern.position.set(x, y, z);
      this.scene.add(lantern);
      const glow = createGlowSprite(lanternColors[i % lanternColors.length], 0.9, 0.4);
      glow.position.copy(lantern.position);
      this.scene.add(glow);
      this.lanterns.push({ mesh: lantern, baseY: y, phase: rand() * 6 });
    }

    // Front door behind the visitor
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.35, 0.1), darkWood);
    door.position.set(0, 1.18, 10.16);
    this.scene.add(door);
    const windowMat = new THREE.MeshBasicMaterial({ color: '#e7c992' });
    const window = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.9), windowMat);
    window.position.set(0, 1.65, 10.1);
    window.rotation.y = Math.PI;
    this.scene.add(window);
    const exitSign = createSign('Salida', { width: 0.56, height: 0.24 });
    exitSign.position.set(0, 2.45, 10.06);
    exitSign.rotation.y = Math.PI;
    this.scene.add(exitSign);
  }

  private buildLights(): void {
    this.scene.add(new THREE.HemisphereLight('#cad9cf', '#26180f', 1.05));
    this.scene.add(new THREE.AmbientLight('#ffe8c4', 0.38));

    const dir = new THREE.DirectionalLight('#ffe7c4', 1.2);
    dir.position.set(-3, 5, 6);
    this.scene.add(dir);

    const lightDefs: Array<[number, number, number, string, number]> = [
      [0, 2.6, 7.2, '#ffc37c', 22],
      [-1.3, 2.4, 2.8, '#ffcf96', 18],
      [1.3, 2.4, -1.6, '#ffbd7e', 18],
      [-0.9, 2.5, -6.4, '#ffc987', 16],
      [0, 2.2, -9.6, '#ffcf8f', 22],
    ];
    for (const [x, y, z, color, intensity] of lightDefs) {
      const light = new THREE.PointLight(color, intensity, 10, 1.9);
      light.position.set(x, y, z);
      this.scene.add(light);
      this.lights.push({ light, base: intensity, phase: Math.random() * 10 });
    }

    // Soft pink accent from the flower side
    const accent = new THREE.PointLight('#e69bb4', 8, 6, 2);
    accent.position.set(2.1, 1.7, 4.8);
    this.scene.add(accent);
  }

  private buildDisplays(): void {
    const woodTex = makeWoodTexture('#755233', 13);
    const tableMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#4a3020', roughness: 0.95 });
    const candleMat = new THREE.MeshStandardMaterial({ color: '#f1ddb5', roughness: 0.8 });
    const flameMat = new THREE.MeshBasicMaterial({ color: '#ffd386' });

    for (const display of SHOP_DISPLAYS) {
      const side = display.side === 'left' ? -1 : 1;
      const x = side * 2.48;
      const z = display.z;
      const rand = seedRandom(`display-${display.species}`);
      const group = new THREE.Group();

      // Console table
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.09, 1.62), tableMat);
      top.position.set(0, 0.76, 0);
      group.add(top);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 1.55), tableMat);
      skirt.position.set(-side * 0.59, 0.42, 0);
      group.add(skirt);
      for (const zz of [-0.68, 0.68]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.1), trimMat);
        leg.position.set(side * 0.48, 0.36, zz);
        group.add(leg);
        const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.1), trimMat);
        leg2.position.set(-side * 0.48, 0.36, zz);
        group.add(leg2);
      }
      const underShelf = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.07, 1.35), tableMat);
      underShelf.position.set(0, 0.22, 0);
      group.add(underShelf);
      // A little crate under the table
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.6), trimMat);
      crate.position.set(0.12, 0.32, -0.18);
      crate.rotation.y = 0.2;
      group.add(crate);

      // Wicker trug with flowers
      const trug = createTrugModel();
      trug.scale.setScalar(0.029);
      trug.position.set(0, 0.8, 0.03);
      group.add(trug);

      group.position.set(x, 0, z);
      this.scene.add(group);

      // Contact shadow under the table
      const shadow = createContactShadow(1.9, 2.0);
      shadow.position.set(x, 0.012, z);
      this.scene.add(shadow);

      const def = FLOWERS[display.species];
      const count = display.paletteIds.length;
      const flowerBase = new THREE.Vector3(x, 0.9, z + 0.03);
      display.paletteIds.forEach((colorId, index) => {
        const angle = (index / count) * Math.PI * 2 + 0.5;
        const localX = Math.cos(angle) * 0.12 + (rand() - 0.5) * 0.05;
        const localZ = Math.sin(angle) * 0.13 + (rand() - 0.5) * 0.05;
        const stemHeight = def.stem * (0.88 + rand() * 0.22);
        const headTilt = new THREE.Euler((rand() - 0.5) * 0.22, (rand() - 0.5) * 0.14, (rand() - 0.5) * 0.22);
        const headQuat = new THREE.Quaternion().setFromEuler(headTilt);
        const flower = new THREE.Group();
        const flowerMesh = createDisplayFlower(display.species, colorId, localX, localZ, stemHeight, headQuat, index);
        flower.add(flowerMesh);
        flower.position.set(flowerBase.x + localX * 0.25, flowerBase.y, flowerBase.z + localZ * 0.25);
        flower.rotation.y = -side * (Math.PI / 2) + (rand() - 0.5) * 0.35;
        this.scene.add(flower);
        const target: FlowerPickTarget = {
          kind: 'flower',
          group: flower,
          species: display.species,
          colorId,
          localHead: (flower.children[0].userData.headPosition as THREE.Vector3).clone(),
          baseY: flower.position.y,
          baseRotZ: flower.rotation.z,
        };
        this.pickTargets.push(target);
      });

      // Hand-written sign against the wall
      const sign = createSign(def.sign, { width: 1.02, height: 0.34, accent: def.accent });
      sign.position.set(side * 3.07, 2.03, z);
      sign.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      sign.rotation.z = (rand() - 0.5) * 0.035;
      this.scene.add(sign);

      // A little candle and vase on the table ends
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.14, 6), candleMat);
      candle.position.set(x + side * -0.45, 0.9, z - 0.62);
      this.scene.add(candle);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.025, 5, 4), flameMat);
      flame.position.set(candle.position.x, 1.0, candle.position.z);
      this.scene.add(flame);
      const glow = createGlowSprite('#ffcf83', 0.55, 0.45);
      glow.position.copy(flame.position);
      this.scene.add(glow);

      // Small potted plant on the other table corner
      const plant = makePottedPlant(0.75 + rand() * 0.2, `table-${display.species}`);
      plant.position.set(x + side * -0.42, 0.81, z + 0.6);
      this.scene.add(plant);

      // Soft warm wall wash behind the display
      const wash = createGlowSprite('#ffc27a', 1.4, 0.2);
      wash.position.set(side * 2.95, 1.85, z);
      this.scene.add(wash);
    }
  }

  private buildDog(): void {
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 1.7),
      new THREE.MeshStandardMaterial({ map: makeRugTexture(), roughness: 0.98 }),
    );
    rug.rotation.x = -Math.PI / 2;
    rug.rotation.z = 0.08;
    rug.position.set(0.5, 0.013, 2.9);
    this.scene.add(rug);

    this.dog = new GranolaDog();
    this.dog.group.position.set(this.dogCircle.x, 0.015, this.dogCircle.z);
    this.dog.group.rotation.y = 0.1;
    this.scene.add(this.dog.group);

    const shadow = createContactShadow(1.0, 0.9);
    shadow.position.set(this.dogCircle.x, 0.018, this.dogCircle.z);
    this.scene.add(shadow);

    this.pickTargets.push({ kind: 'dog', localPoint: new THREE.Vector3(0, 17, 2) });

    const sign = createSign('Granola', { width: 0.72, height: 0.28, accent: '#c98a4b' });
    sign.position.set(1.65, 1.85, 3.45);
    sign.rotation.y = -0.28;
    sign.rotation.z = -0.05;
    this.scene.add(sign);
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 1.1, 4),
      new THREE.MeshStandardMaterial({ color: '#8c7350' }),
    );
    cord.position.set(1.65, 2.6, 3.45);
    this.scene.add(cord);

    // Tiny bowl of water and a biscuit beside the rug
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.09, 0.07, 8),
      new THREE.MeshStandardMaterial({ color: '#d4c7ae', roughness: 0.8 }),
    );
    bowl.position.set(1.42, 0.04, 2.25);
    this.scene.add(bowl);
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.1, 12),
      new THREE.MeshStandardMaterial({ color: '#8fb7bf', roughness: 0.2, metalness: 0.2 }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(1.42, 0.08, 2.25);
    this.scene.add(water);

    const biscuit = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.02, 0.06),
      new THREE.MeshStandardMaterial({ color: '#d9a25a', roughness: 0.85 }),
    );
    biscuit.position.set(1.16, 0.03, 2.38);
    biscuit.rotation.y = 0.4;
    this.scene.add(biscuit);
  }

  private buildHangingGarden(): void {
    const scale = 0.03;
    const v = new VoxelSet();
    const rand = seedRandom('hanging-garden');
    const palettes = [
      ['#e7a3c2', '#f6cede', '#c97d9f'],
      ['#b79bd8', '#ddcbf0', '#8e76b4'],
      ['#f0c264', '#ffe29b', '#c89b3e'],
      ['#f1e6d2', '#fff8e8', '#d3c2a5'],
      ['#d79a8a', '#f4c7b7', '#b4766f'],
    ];
    for (let zWorld = 8.6; zWorld > -9.6; zWorld -= 1.35) {
      for (const side of [-1, 1]) {
        const xWorld = side * (1.55 + rand() * 0.92) + (rand() - 0.5) * 0.2;
        const strandTop = 3.16 / scale;
        const len = (0.5 + rand() * 1.1) / scale;
        const zUnits = zWorld / scale;
        const xUnits = xWorld / scale;
        const palette = palettes[Math.floor(rand() * palettes.length)];
        for (let yUnit = strandTop; yUnit > strandTop - len; yUnit -= 1.2) {
          const wobble = Math.sin((strandTop - yUnit) * 0.14 + zWorld) * 0.9;
          v.add(xUnits + wobble, yUnit, zUnits, rand() > 0.8 ? '#4f6d4a' : '#5f7d53', { sx: 0.9, sy: 0.9, sz: 0.9 });
          if (rand() > 0.55) {
            v.add(xUnits + wobble + 1, yUnit, zUnits + 0.5, '#6d8a5b', { sx: 0.7, sy: 0.7, sz: 0.7 });
          }
          if (rand() > 0.72) {
            v.add(xUnits + wobble - 1, yUnit, zUnits - 0.5, palette[0], { sx: 1.3, sy: 1.3, sz: 1.3 });
            v.add(xUnits + wobble - 2, yUnit + 0.5, zUnits - 0.5, palette[1], { sx: 1, sy: 1, sz: 1 });
            v.add(xUnits + wobble, yUnit - 1, zUnits - 0.5, palette[2], { sx: 1, sy: 1, sz: 1 });
          }
        }
        // Cluster of tiny bells at the tip
        const tipY = strandTop - len;
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          v.add(
            xUnits + Math.cos(a) * 1.5,
            tipY - 1.5 + Math.sin(a) * 0.7,
            zUnits + Math.sin(a) * 1.2,
            k % 2 ? palette[0] : palette[1],
            { sx: 1.3, sy: 1.3, sz: 1.3 },
          );
          v.add(
            xUnits + Math.cos(a) * 1.8,
            tipY - 2.5,
            zUnits + Math.sin(a) * 1.5,
            palette[2],
            { sx: 1, sy: 1, sz: 1 },
          );
        }
      }
    }
    // Vines climbing down the back wall
    for (let i = 0; i < 16; i++) {
      const xWorld = -2.8 + (i / 16) * 5.6;
      const startY = 3.25 / scale;
      const length = (1 + rand() * 1.8) / scale;
      const xx = xWorld / scale;
      const zz = -11.25 / scale;
      for (let y = startY; y > startY - length; y -= 2.5) {
        v.add(xx + Math.sin(y * 0.08) * 1.5, y, zz, rand() > 0.5 ? '#405f44' : '#56734d', { sx: 1.2, sy: 1.2, sz: 0.8 });
        if (rand() > 0.6) v.add(xx + 2, y, zz + 1, '#6e8b5d', { sx: 1, sy: 0.6, sz: 1 });
      }
    }
    const mesh = buildVoxelMesh(v.voxels, { castShadow: false, roughness: 0.92 });
    mesh.scale.setScalar(scale);
    this.scene.add(mesh);
  }

  private buildCounter(): void {
    const woodMat = new THREE.MeshStandardMaterial({ map: makeWoodTexture('#6a452b', 27), roughness: 0.9 });
    const dark = new THREE.MeshStandardMaterial({ color: '#3f2a1b', roughness: 0.95 });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 0.75), woodMat);
    counter.position.set(0, 0.48, -9.85);
    this.scene.add(counter);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 0.9), dark);
    lip.position.set(0, 0.99, -9.85);
    this.scene.add(lip);

    const backdoor = makeBackdoorTexture();
    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 2.5),
      new THREE.MeshBasicMaterial({ map: backdoor, transparent: true, toneMapped: false }),
    );
    door.position.set(0, 1.4, -11.36);
    this.scene.add(door);

    const bigSign = createSign('Lienzo Botánico', { width: 2.6, height: 0.66, accent: '#d98ca0' });
    bigSign.position.set(0, 2.55, -11.3);
    this.scene.add(bigSign);

    // Large display bouquet on the counter
    const vase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.17, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: '#d9c6a4', roughness: 0.75 }),
    );
    vase.position.set(-1.25, 1.2, -9.8);
    this.scene.add(vase);
    const vaseFlowers = new VoxelSet();
    const flowerPalettes = ['#f1c247', '#e9b1c7', '#ae93d2', '#f6eee1'];
    const rand = seedRandom('back-bouquet');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const px = Math.cos(a) * 4 + rand() * 2;
      const pz = Math.sin(a) * 4;
      for (let y = 0; y < 18 + Math.floor(rand() * 5); y++) {
        vaseFlowers.add(px * 0.25, y * 0.5 + 30, pz * 0.25, '#526f43', { sx: 0.35, sy: 0.8, sz: 0.35 });
      }
      const color = flowerPalettes[i % flowerPalettes.length];
      for (let k = 0; k < 7; k++) {
        const aa = (k / 7) * Math.PI * 2;
        vaseFlowers.add(px * 0.5 + Math.cos(aa) * 2, 39 + Math.sin(aa) * 1.5, pz * 0.5 + Math.sin(aa) * 1.5, color, {
          sx: 1.4,
          sy: 1.1,
          sz: 1.4,
        });
      }
    }
    const vaseMesh = buildVoxelMesh(vaseFlowers.voxels, { roughness: 0.8 });
    vaseMesh.scale.setScalar(0.028);
    vaseMesh.position.set(-1.25, 1.4, -9.8);
    this.scene.add(vaseMesh);

    // Candles and books on the counter
    for (let i = 0; i < 3; i++) {
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.12 + i * 0.05, 6), new THREE.MeshStandardMaterial({ color: '#f0ddb7' }));
      candle.position.set(0.85 + i * 0.18, 1.1 + (0.12 + i * 0.05) / 2, -9.95);
      this.scene.add(candle);
      const flame = createGlowSprite('#ffca7a', 0.38, 0.7);
      flame.position.set(candle.position.x, candle.position.y + 0.1, candle.position.z);
      this.scene.add(flame);
    }
    const plant = makePottedPlant(1.5, 'counter-plant');
    plant.position.set(1.7, 1.02, -9.8);
    this.scene.add(plant);

    // Soft light through the back door
    const halo = createGlowSprite('#ffbf7b', 3.4, 0.52);
    halo.position.set(0, 1.4, -11.1);
    this.scene.add(halo);
    const backLight = new THREE.PointLight('#ffc17a', 26, 8, 1.6);
    backLight.position.set(0, 1.7, -10.2);
    this.scene.add(backLight);
    this.lights.push({ light: backLight, base: 26, phase: 2.4 });
  }

  private buildFairyLights(): void {
    const positions: number[] = [];
    const colors: number[] = [];
    const warm = [new THREE.Color('#ffd18d'), new THREE.Color('#ffe5b5'), new THREE.Color('#ffb9a0')];
    for (const side of [-1, 1]) {
      const linePoints: THREE.Vector3[] = [];
      for (let z = -9.5; z <= 9.5; z += 0.55) {
        const y = 2.36 + Math.sin(z * 0.7) * 0.09;
        const x = side * 3.02;
        positions.push(x, y, z);
        const c = warm[Math.round((z + 10) * 0.3 + (side > 0 ? 1 : 0)) % warm.length];
        colors.push(c.r, c.g, c.b);
        linePoints.push(new THREE.Vector3(x, y, z));
      }
      const wire = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(linePoints),
        new THREE.LineBasicMaterial({ color: '#463624', transparent: true, opacity: 0.55 }),
      );
      this.scene.add(wire);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size: 0.1,
      map: makeGlowTexture(),
      transparent: true,
      opacity: 0.9,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      toneMapped: false,
    });
    const points = new THREE.Points(geometry, material);
    this.scene.add(points);
  }

  private buildScatteredPetals(): void {
    const rand = seedRandom('floor-petals');
    const count = 52;
    const geometry = new THREE.BoxGeometry(1, 0.08, 1);
    const material = new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: false });
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    const palette = ['#d98a9c', '#f0c9c2', '#e8b6ce', '#c5a4cd', '#f2dfb4'];
    for (let i = 0; i < count; i++) {
      const x = (rand() - 0.5) * 5.4;
      const z = (rand() - 0.5) * 19;
      matrix.compose(
        new THREE.Vector3(x, 0.01, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand() * Math.PI, 0)),
        new THREE.Vector3(0.035 + rand() * 0.035, 1, 0.018 + rand() * 0.02),
      );
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color.set(palette[Math.floor(rand() * palette.length)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.scene.add(mesh);
  }

  // --------------------------------------------------------------- INTERACTION

  private findTarget(pointer: THREE.Vector2): { target: PickTarget; screen: THREE.Vector2 } | null {
    let best: { target: PickTarget; screen: THREE.Vector2; score: number } | null = null;
    const minPixels = IS_COARSE ? 34 : 26;
    for (const target of this.pickTargets) {
      let world: THREE.Vector3;
      if (target.kind === 'flower') {
        world = target.group.localToWorld(target.localHead.clone());
      } else {
        world = this.dog.group.localToWorld(target.localPoint.clone());
      }
      const view = world.clone().project(this.camera);
      if (view.z > 1) continue;
      const screen = new THREE.Vector2(
        (view.x * 0.5 + 0.5) * this.container.clientWidth,
        (-view.y * 0.5 + 0.5) * this.container.clientHeight,
      );
      const distance = screen.distanceTo(pointer);
      const radius = target.kind === 'dog' ? minPixels + 26 : minPixels + 8;
      if (distance < radius) {
        const score = distance / radius;
        if (!best || score < best.score) best = { target, screen, score };
      }
    }
    return best ? { target: best.target, screen: best.screen } : null;
  }

  private updateHover(): void {
    if (!this.pointerInside || this.paused || this.dragging) {
      this.hideTooltip();
      return;
    }
    const found = this.findTarget(this.pointer);
    if (!found) {
      this.hideTooltip();
      this.renderer.domElement.style.cursor = 'grab';
      return;
    }
    const rect = this.container.getBoundingClientRect();
    const title = this.tooltip.querySelector('.scene-hover__title') as HTMLElement;
    const sub = this.tooltip.querySelector('.scene-hover__sub') as HTMLElement;
    let key: string;
    if (found.target.kind === 'dog') {
      key = 'dog';
      title.textContent = 'Granola';
      sub.textContent = 'Hablar · acariciar';
    } else {
      key = `${found.target.species}-${found.target.colorId}`;
      title.textContent = `${FLOWERS[found.target.species].name} ${colorName(found.target.species, found.target.colorId).toLowerCase()}`;
      sub.textContent = 'Añadir a la canasta';
    }
    this.hoverKey = key;
    this.tooltip.classList.add('is-visible');
    const x = clamp(this.pointer.x + 18, 12, rect.width - 190);
    const y = clamp(this.pointer.y + 18, 12, rect.height - 70);
    this.tooltip.style.transform = `translate(${x}px, ${y}px)`;
    this.renderer.domElement.style.cursor = 'pointer';
  }

  private hideTooltip(): void {
    this.hoverKey = '';
    this.tooltip.classList.remove('is-visible');
  }

  private pickAtPointer(): void {
    const found = this.findTarget(this.pointer);
    if (!found) return;
    if (found.target.kind === 'dog') {
      this.callbacks.onDogInteract();
      return;
    }
    const target = found.target;
    const ok = this.callbacks.onPickFlower(target.species, target.colorId);
    if (!ok) return;
    const headWorld = target.group.localToWorld(target.localHead.clone());
    this.spawnBurst(headWorld, target.species);
    this.pulses.push({ target, time: 0 });
  }

  private spawnBurst(world: THREE.Vector3, species: SpeciesId): void {
    const palette = FLOWERS[species].colors[0].palette;
    const count = 18;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities: THREE.Vector3[] = [];
    const color = new THREE.Color();
    const choices = [palette.base, palette.light, palette.dark, '#f7e6b8'];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
      const colorHex = choices[i % choices.length];
      color.set(colorHex);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.35 + Math.random() * 0.9;
      velocities.push(new THREE.Vector3(Math.cos(angle) * speed, 0.5 + Math.random() * 1.1, Math.sin(angle) * speed));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size: 0.055,
      map: this.petalTexture,
      transparent: true,
      opacity: 1,
      alphaTest: 0.05,
      vertexColors: true,
      depthWrite: false,
      toneMapped: false,
    });
    const points = new THREE.Points(geometry, material);
    points.position.copy(world);
    this.scene.add(points);
    this.bursts.push({ points, velocities, life: 0, maxLife: 1.3 });
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.joystick.set(0, 0);
      this.hideTooltip();
      this.dragging = false;
    }
    this.renderer.domElement.style.cursor = paused ? 'default' : 'grab';
  }

  setJoystick(x: number, y: number): void {
    this.joystick.set(clamp(x, -1, 1), clamp(y, -1, 1));
  }

  petDog(): void {
    this.dog.pet();
  }

  rewardDog(): void {
    this.dog.rewardTreat();
  }

  grumbleDog(): void {
    this.dog.grumble();
  }

  // ------------------------------------------------------------------- LOOP

  private resize(): void {
    resizeRenderer(this.renderer, this.camera, this.container);
    this.updateHover();
  }

  private updateMovement(dt: number): void {
    if (this.paused) {
      this.velocity.set(0, 0);
      return;
    }
    let forward = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    forward += -this.joystick.y;
    strafe += this.joystick.x;
    const input = new THREE.Vector2(strafe, forward);
    if (input.lengthSq() > 1) input.normalize();
    const speed = IS_COARSE ? 2.35 : 2.55;
    const target = input.clone().multiplyScalar(speed);
    this.velocity.lerp(target, Math.min(1, dt * 9));

    const forwardVec = new THREE.Vector2(-Math.sin(this.yaw), -Math.cos(this.yaw));
    const rightVec = new THREE.Vector2(Math.cos(this.yaw), -Math.sin(this.yaw));
    let dx = (forwardVec.x * this.velocity.y + rightVec.x * this.velocity.x) * dt;
    let dz = (forwardVec.y * this.velocity.y + rightVec.y * this.velocity.x) * dt;

    // Wheel gives a satisfying little glide forward/back.
    if (Math.abs(this.wheelImpulse) > 0.001) {
      dx += forwardVec.x * this.wheelImpulse * dt;
      dz += forwardVec.y * this.wheelImpulse * dt;
      this.wheelImpulse *= Math.pow(0.0008, dt);
    }

    const nextX = clamp(this.camera.position.x + dx, -1.35, 1.35);
    if (!this.collidesWithDog(nextX, this.camera.position.z)) this.camera.position.x = nextX;
    const nextZ = clamp(this.camera.position.z + dz, -9.1, 9.55);
    if (!this.collidesWithDog(this.camera.position.x, nextZ)) this.camera.position.z = nextZ;

    const moving = this.velocity.length() > 0.08;
    if (moving) this.walkPhase += dt * (5.2 + this.velocity.length() * 1.2);
    const bob = moving ? Math.sin(this.walkPhase) * 0.017 : Math.sin(this.clock.elapsedTime * 1.4) * 0.006;
    this.camera.position.y = this.baseHeight + bob;

    const distanceToDog = Math.hypot(this.camera.position.x - this.dogCircle.x, this.camera.position.z - this.dogCircle.z);
    const near = distanceToDog < 3.2;
    if (near !== this.nearDog) {
      this.nearDog = near;
      this.callbacks.onNearDog(near);
    }
  }

  private collidesWithDog(x: number, z: number): boolean {
    return Math.hypot(x - this.dogCircle.x, z - this.dogCircle.z) < this.dogCircle.r;
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.updateMovement(dt);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    this.dog.setLookTarget(this.camera.position);
    this.dog.update(dt, elapsed);

    for (const entry of this.lights) {
      entry.light.intensity = entry.base * (0.94 + Math.sin(elapsed * 1.1 + entry.phase) * 0.04 + Math.sin(elapsed * 3.7 + entry.phase * 2) * 0.015);
    }
    for (const lantern of this.lanterns) {
      lantern.mesh.position.y = lantern.baseY + Math.sin(elapsed * 0.7 + lantern.phase) * 0.012;
    }

    // Flower selection pulses
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const pulse = this.pulses[i];
      pulse.time += dt;
      const t = pulse.time / 0.7;
      if (t >= 1) {
        pulse.target.group.scale.setScalar(1);
        pulse.target.group.position.y = pulse.target.baseY;
        pulse.target.group.rotation.z = pulse.target.baseRotZ;
        this.pulses.splice(i, 1);
        continue;
      }
      const wave = Math.sin(t * Math.PI);
      pulse.target.group.scale.setScalar(1 + wave * 0.17);
      pulse.target.group.position.y = pulse.target.baseY + wave * 0.07;
      pulse.target.group.rotation.z = pulse.target.baseRotZ + Math.sin(t * Math.PI * 3) * 0.06;
    }

    // Petal bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const burst = this.bursts[i];
      burst.life += dt;
      const attr = burst.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let p = 0; p < burst.velocities.length; p++) {
        const v = burst.velocities[p];
        v.y -= dt * 2.6;
        attr.setX(p, attr.getX(p) + v.x * dt);
        attr.setY(p, attr.getY(p) + v.y * dt);
        attr.setZ(p, attr.getZ(p) + v.z * dt);
      }
      attr.needsUpdate = true;
      (burst.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - burst.life / burst.maxLife);
      if (burst.life >= burst.maxLife) {
        this.scene.remove(burst.points);
        burst.points.geometry.dispose();
        (burst.points.material as THREE.PointsMaterial).dispose();
        this.bursts.splice(i, 1);
      }
    }

    if (this.pointerInside && !this.dragging && !this.paused) {
      // Keep the hover card glued to the pointer while the camera moves.
      if (this.hoverKey) this.updateHover();
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointerleave', this.onPointerLeave);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.tooltip.remove();
    disposeScene(this.renderer, this.scene);
  }
}

/** A single loose flower displayed in the shop. */
function createDisplayFlower(
  species: SpeciesId,
  colorId: string,
  localX: number,
  localZ: number,
  stemHeight: number,
  headQuat: THREE.Quaternion,
  seed: number,
): THREE.Object3D {
  return createFlowerGroup({
    species,
    colorId,
    headPosition: [localX * 9, stemHeight, localZ * 9],
    headQuaternion: headQuat,
    stemFrom: [0, 0, 0],
    voxelScale: 0.024,
    seed: `shop-${species}-${seed}-${colorId}`,
    castShadow: false,
  });
}
