import * as THREE from 'three';
import { createBouquet } from '../models/bouquet';
import { DEMO_FLOWERS, DEMO_RIBBON, DEMO_WRAP } from '../data/demo';
import { easeOutCubic, createMotes, createNebula, createPetalRain, createRenderer, createNightSky, disposeScene, resizeRenderer, type AnimatedThing } from './shared';

export interface IntroSceneOptions {
  onBouquetClick: () => void;
  onReady?: () => void;
}

export class IntroScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private bouquet: ReturnType<typeof createBouquet>;
  private bouquetGroup = new THREE.Group();
  private animated: AnimatedThing[] = [];
  private raf = 0;
  private clock = new THREE.Clock();
  private container: HTMLElement;
  private options: IntroSceneOptions;
  private resizeObserver: ResizeObserver;
  private pointer = new THREE.Vector2();
  private bouquetScreen = new THREE.Vector2();
  private glow!: THREE.Sprite;
  private baseX = 0;
  private baseY = -0.24;
  private disposed = false;
  private startTime = 0;
  private revealDone = false;
  private onPointerMove: (event: PointerEvent) => void;
  private onPointerDown: (event: PointerEvent) => void;

  constructor(container: HTMLElement, options: IntroSceneOptions) {
    this.container = container;
    this.options = options;
    this.renderer = createRenderer(container, { alpha: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMappingExposure = 1.16;
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    this.camera.position.set(0, 0.08, 2.8);

    const sky = createNightSky(520);
    const nebula = createNebula();
    this.scene.add(sky.object, nebula.object);
    this.animated.push(sky, nebula);

    // Bouquet
    this.bouquet = createBouquet(DEMO_FLOWERS, DEMO_WRAP, DEMO_RIBBON, {
      voxelScale: 0.0205,
      animate: true,
      castShadow: false,
    });
    this.bouquetGroup.add(this.bouquet.group);
    this.bouquetGroup.position.set(0, -0.24, 0);
    this.bouquetGroup.rotation.set(0.06, -0.14, -0.035);
    this.scene.add(this.bouquetGroup);

    // Warm halo behind and a little magical pool under the stems
    const halo = new THREE.PointLight('#ffc885', 5.5, 6, 1.8);
    halo.position.set(1.2, 1.1, 1.8);
    const rim = new THREE.PointLight('#b083e0', 3.5, 5, 1.8);
    rim.position.set(-2, 1.2, -1.4);
    const fill = new THREE.PointLight('#7aa0c8', 1.8, 6, 1.8);
    fill.position.set(0.5, -1.2, 1.6);
    this.scene.add(new THREE.HemisphereLight('#d9d2ff', '#131a1f', 0.6));
    this.scene.add(new THREE.AmbientLight('#fff1d6', 0.24), halo, rim, fill);

    const key = new THREE.SpotLight('#ffe3b3', 11, 7, Math.PI / 4.5, 0.9, 1.5);
    key.position.set(0.4, 2.5, 2.4);
    key.target.position.set(0, -0.1, 0);
    this.scene.add(key, key.target);

    const motes = createMotes(34, 2.8, 2.4, 3, 'intro-motes');
    motes.object.position.set(0, 0, 0.6);
    const petals = createPetalRain(28, 4.2, 4.5, 'intro-petals');
    petals.object.position.set(0, 0.4, 1.2);
    this.scene.add(motes.object, petals.object);
    this.animated.push(motes, petals);

    // Soft bloom-like sprites (cheap, mobile friendly)
    const glowTextureCanvas = document.createElement('canvas');
    glowTextureCanvas.width = 128;
    glowTextureCanvas.height = 128;
    const ctx = glowTextureCanvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255, 225, 176, 0.26)');
    gradient.addColorStop(0.55, 'rgba(255, 188, 136, 0.06)');
    gradient.addColorStop(1, 'rgba(255, 170, 120, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const glowTexture = new THREE.CanvasTexture(glowTextureCanvas);
    const glowMat = new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.glow = new THREE.Sprite(glowMat);
    this.glow.scale.set(2.4, 2.4, 1);
    this.glow.position.set(0, -0.12, -0.7);
    this.scene.add(this.glow);

    // Hidden reveal state
    for (const flower of this.bouquet.flowerGroups) flower.scale.setScalar(0.001);
    this.bouquet.wrapGroup.scale.setScalar(0.001);
    this.bouquet.ribbonGroup.scale.setScalar(0.001);

    this.onPointerMove = (event: PointerEvent) => {
      const rect = this.container.getBoundingClientRect();
      this.pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
    };
    this.onPointerDown = (event: PointerEvent) => {
      const rect = this.container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const cx = (this.bouquetScreen.x * 0.5 + 0.5) * rect.width;
      const cy = (-this.bouquetScreen.y * 0.5 + 0.5) * rect.height;
      const radius = Math.min(rect.width, rect.height) * 0.3;
      if (Math.hypot(x - cx, y - cy) < radius) this.options.onBouquetClick();
    };
    this.container.addEventListener('pointermove', this.onPointerMove);
    this.container.addEventListener('pointerdown', this.onPointerDown);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.startTime = 0;
    this.clock.start();
    this.options.onReady?.();
    this.animate();
  }

  private resize(): void {
    resizeRenderer(this.renderer, this.camera, this.container);
    const aspect = this.camera.aspect;
    const desktop = window.innerWidth >= 1000;
    const short = !desktop && window.innerHeight < 780;
    const scale = desktop ? 0.95 : short ? 0.66 : 0.76;
    const bouquetHeight = 1.4 * scale;
    const bouquetWidth = 0.82 * scale;
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const tan = Math.tan(fov / 2);
    // Fit the bouquet: never taller than ~72% of the viewport and never wider
    // than ~68%, leaving room for the copy on the left (desktop) or above.
    const distH = bouquetHeight / 0.72 / 2 / tan;
    const distW = bouquetWidth / 0.68 / 2 / (tan * aspect);
    this.camera.position.z = Math.max(2.55, distH, distW);
    this.camera.position.x = 0;
    this.camera.lookAt(0, -0.03, 0);

    this.bouquetGroup.scale.setScalar(scale);
    if (desktop) {
      this.baseX = 0.72;
      this.baseY = -0.03;
      this.glow.scale.set(2.5, 2.5, 1);
    } else {
      this.baseX = 0;
      this.baseY = short ? -0.34 : -0.25;
      this.glow.scale.set(2, 2, 1);
    }
    this.bouquetGroup.position.set(this.baseX, this.baseY, 0);
    this.glow.position.set(this.baseX, this.baseY + 0.08, -0.7);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = (this.startTime += dt);

    this.bouquet.update(elapsed);
    this.bouquetGroup.position.x = this.baseX + this.pointer.x * 0.014;
    this.bouquetGroup.position.y = this.baseY + Math.sin(elapsed * 0.6) * 0.012;
    this.bouquetGroup.rotation.y = -0.14 + Math.sin(elapsed * 0.22) * 0.12 + this.pointer.x * 0.06;
    this.bouquetGroup.rotation.x = 0.06 + Math.sin(elapsed * 0.3) * 0.018 - this.pointer.y * 0.02;

    // Staggered reveal of every stem, then paper and ribbon
    const flowers = this.bouquet.flowerGroups;
    flowers.forEach((flower, index) => {
      const delay = 0.35 + index * 0.075;
      const p = easeOutCubic((elapsed - delay) / 0.65);
      const overshoot = p >= 1 ? 1 : p * (1 + 0.16 * Math.sin(p * Math.PI));
      flower.scale.setScalar(Math.max(0.001, overshoot));
    });
    const wrapP = easeOutCubic((elapsed - 0.15) / 0.9);
    this.bouquet.wrapGroup.scale.setScalar(Math.max(0.001, wrapP));
    const ribbonP = easeOutCubic((elapsed - 1.0) / 0.7);
    this.bouquet.ribbonGroup.scale.setScalar(Math.max(0.001, ribbonP));
    if (!this.revealDone && ribbonP > 0.99) this.revealDone = true;

    this.bouquet.group.updateMatrixWorld();
    const center = new THREE.Vector3(this.baseX, this.baseY + 0.05, 0).project(this.camera);
    this.bouquetScreen.set(center.x, center.y);

    this.animated.forEach((thing) => thing.update(elapsed, dt));
    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    this.container.removeEventListener('pointermove', this.onPointerMove);
    this.container.removeEventListener('pointerdown', this.onPointerDown);
    disposeScene(this.renderer, this.scene);
  }
}
