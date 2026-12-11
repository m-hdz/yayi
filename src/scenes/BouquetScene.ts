import * as THREE from 'three';
import { createBouquet, type BouquetHandle } from '../models/bouquet';
import type { ArrangementId, BouquetConfig } from '../types';
import { disposeObject } from '../models/voxel';
import { createContactShadow, makeGlowTexture, makeWoodTexture } from '../models/props';
import { easeOutCubic, createMotes, createRenderer, disposeScene, resizeRenderer, IS_COARSE } from './shared';

export interface BouquetSceneOptions {
  onReady?: () => void;
}

interface SparkleBurst {
  points: THREE.Points;
  velocities: THREE.Vector3[];
  life: number;
}

export class BouquetScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private bouquet: BouquetHandle;
  private bouquetGroup = new THREE.Group();
  private clock = new THREE.Clock();
  private raf = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;
  private spin = -0.18;
  private spinVelocity = 0;
  private pitch = -0.04;
  private elapsed = 0;
  private dragging = false;
  private lastPointer = new THREE.Vector2();
  private pointerParallax = new THREE.Vector2();
  private motes: ReturnType<typeof createMotes>;
  private sparkles: SparkleBurst[] = [];
  private sparkleTexture: THREE.Texture;
  private glowPulse = 0;
  private onPointerDown: (event: PointerEvent) => void;
  private onPointerMove: (event: PointerEvent) => void;
  private onPointerUp: (event: PointerEvent) => void;
  private onWheel: (event: WheelEvent) => void;
  private options: BouquetSceneOptions;
  private config: BouquetConfig;
  private revealStart = 0;

  constructor(container: HTMLElement, config: BouquetConfig, options: BouquetSceneOptions = {}) {
    this.container = container;
    this.options = options;
    this.config = { ...config };
    this.scene.background = new THREE.Color('#07120e');
    this.scene.fog = new THREE.Fog('#07120e', 4.2, 9);
    this.renderer = createRenderer(container, { shadows: !IS_COARSE });
    this.renderer.toneMappingExposure = 1.0;
    this.camera = new THREE.PerspectiveCamera(37, 1, 0.05, 30);
    this.camera.position.set(0, 0.18, 3.0);
    this.sparkleTexture = makeGlowTexture();

    this.buildBackdrop();
    this.buildTable();
    this.buildLights();

    this.bouquet = createBouquet(config.flowers, config.wrap, config.ribbon, {
      voxelScale: 0.0175,
      animate: true,
      castShadow: !IS_COARSE,
      arrangement: config.arrangement,
    });
    this.bouquetGroup.add(this.bouquet.group);
    this.bouquetGroup.position.set(0, 0.06, 0);
    this.scene.add(this.bouquetGroup);
    for (const flower of this.bouquet.flowerGroups) flower.scale.setScalar(0.001);
    this.bouquet.wrapGroup.scale.setScalar(0.001);
    this.bouquet.ribbonGroup.scale.setScalar(0.001);

    this.motes = createMotes(26, 2.4, 1.4, 1.5, 'builder-motes');
    this.motes.object.position.set(0, 0.25, 0.6);
    this.scene.add(this.motes.object);

    this.onPointerDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      this.dragging = true;
      this.lastPointer.set(event.clientX, event.clientY);
      this.renderer.domElement.setPointerCapture(event.pointerId);
      this.renderer.domElement.style.cursor = 'grabbing';
    };
    this.onPointerMove = (event) => {
      const rect = this.container.getBoundingClientRect();
      this.pointerParallax.set(
        ((event.clientX - rect.left) / rect.width - 0.5) * 2,
        ((event.clientY - rect.top) / rect.height - 0.5) * 2,
      );
      if (!this.dragging) return;
      const dx = event.clientX - this.lastPointer.x;
      const dy = event.clientY - this.lastPointer.y;
      this.lastPointer.set(event.clientX, event.clientY);
      this.spin += dx * 0.008;
      this.spinVelocity = dx * 0.006;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0025, -0.24, 0.22);
    };
    this.onPointerUp = (event) => {
      this.dragging = false;
      this.renderer.domElement.style.cursor = 'grab';
      if (this.renderer.domElement.hasPointerCapture(event.pointerId)) {
        this.renderer.domElement.releasePointerCapture(event.pointerId);
      }
    };
    this.onWheel = (event) => {
      event.preventDefault();
      this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z + event.deltaY * 0.0014, 2.25, 4.3);
    };
    this.renderer.domElement.style.cursor = 'grab';
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointerleave', this.onPointerUp);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: false });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.options.onReady?.();
    this.animate();
  }

  private buildBackdrop(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(256, 270, 30, 256, 270, 360);
    grad.addColorStop(0, '#264d36');
    grad.addColorStop(0.42, '#143324');
    grad.addColorStop(0.8, '#081a12');
    grad.addColorStop(1, '#050f0a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    // little dither / foliage texture
    for (let i = 0; i < 700; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const d = Math.hypot(x - 256, y - 270) / 360;
      if (Math.random() < 0.35) {
        ctx.fillStyle = `rgba(143, 180, 132, ${0.035 + Math.random() * 0.04})`;
        ctx.fillRect(x, y, 2 + Math.random() * 3, 1 + Math.random() * 2);
      }
      if (d > 0.85 && Math.random() < 0.2) {
        ctx.fillStyle = 'rgba(0,0,0,0.09)';
        ctx.fillRect(x, y, 3, 2);
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 6),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    backdrop.position.set(0, 0.55, -3.2);
    this.scene.add(backdrop);

    // A faux light cone from above
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 3.4, 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#f6d09a',
        transparent: true,
        opacity: 0.035,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    cone.position.set(0, 1.4, 0);
    this.scene.add(cone);

    // Tiny suspended lights in the background
    const positions: number[] = [];
    const colors: number[] = [];
    const warm = [new THREE.Color('#ffe2a9'), new THREE.Color('#ffd19a'), new THREE.Color('#f2bdc9')];
    for (let i = 0; i < 26; i++) {
      const x = (Math.random() - 0.5) * 5;
      const y = 0.9 + Math.random() * 1.6;
      const z = -1.8 - Math.random() * 1.2;
      positions.push(x, y, z);
      const c = warm[i % warm.length];
      colors.push(c.r, c.g, c.b);
    }
    const lightGeo = new THREE.BufferGeometry();
    lightGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    lightGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const lightPoints = new THREE.Points(
      lightGeo,
      new THREE.PointsMaterial({
        size: 0.055,
        map: makeGlowTexture(),
        transparent: true,
        opacity: 0.8,
        vertexColors: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    this.scene.add(lightPoints);
  }

  private buildTable(): void {
    const woodTex = makeWoodTexture('#5b3d26', 41);
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.86 });
    const dark = new THREE.MeshStandardMaterial({ color: '#332114', roughness: 0.94 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.16, 2.3), woodMat);
    table.position.set(0, -0.62, 0.1);
    table.receiveShadow = true;
    this.scene.add(table);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.09, 0.12), dark);
    edge.position.set(0, -0.55, 1.23);
    this.scene.add(edge);
    const edgeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 2.3), dark);
    edgeLeft.position.set(-2.7, -0.55, 0.1);
    this.scene.add(edgeLeft);
    const edgeRight = edgeLeft.clone();
    edgeRight.position.x = 2.7;
    this.scene.add(edgeRight);

    const shadow = createContactShadow(1.25, 1.0);
    shadow.position.set(0, -0.535, 0.05);
    this.scene.add(shadow);

    // Scissors, a spool and loose petals dressing the table
    const metal = new THREE.MeshStandardMaterial({ color: '#b9b6a8', metalness: 0.55, roughness: 0.35 });
    for (const sign of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.035), metal);
      blade.position.set(-1.55 + sign * 0.09, -0.525, 0.3 + sign * 0.05);
      blade.rotation.y = sign * 0.15;
      this.scene.add(blade);
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.045, 0.012, 6, 10, Math.PI * 1.45),
        new THREE.MeshStandardMaterial({ color: '#d7a37c', roughness: 0.7 }),
      );
      handle.rotation.x = -Math.PI / 2;
      handle.rotation.z = sign * 0.2;
      handle.position.set(-1.55 + sign * 0.16, -0.515, 0.48 + sign * 0.03);
      this.scene.add(handle);
    }
    const spool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.09, 10),
      new THREE.MeshStandardMaterial({ color: '#d9b9bd', roughness: 0.85 }),
    );
    spool.position.set(1.55, -0.52, 0.32);
    this.scene.add(spool);
    const spoolCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.11, 8),
      new THREE.MeshStandardMaterial({ color: '#8e6f50', roughness: 0.9 }),
    );
    spoolCore.position.copy(spool.position);
    this.scene.add(spoolCore);

    const rand = (() => {
      let s = 7;
      return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    })();
    for (let i = 0; i < 14; i++) {
      const petal = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.006, 0.028),
        new THREE.MeshStandardMaterial({ color: ['#d98796', '#f1d5c2', '#c8a3d1'][i % 3], roughness: 0.95 }),
      );
      petal.position.set((rand() - 0.5) * 3.3, -0.528, 0.35 + rand() * 0.7);
      petal.rotation.y = rand() * Math.PI;
      this.scene.add(petal);
    }
  }

  private buildLights(): void {
    this.scene.add(new THREE.HemisphereLight('#e3d7c1', '#1a251b', 0.7));
    this.scene.add(new THREE.AmbientLight('#ffe3bf', 0.28));

    const key = new THREE.SpotLight('#ffe1b1', 24, 9, Math.PI / 5.5, 0.75, 1.5);
    key.position.set(1.7, 3.2, 2.4);
    key.target.position.set(0, -0.15, 0);
    key.castShadow = !IS_COARSE;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 8;
    key.shadow.bias = -0.0007;
    this.scene.add(key, key.target);

    const top = new THREE.SpotLight('#ffd69b', 19, 7, Math.PI / 7, 0.9, 1.6);
    top.position.set(-0.6, 2.8, 1.4);
    top.target.position.set(0, 0.1, 0);
    this.scene.add(top, top.target);

    const rim = new THREE.PointLight('#b08cda', 11, 5, 1.8);
    rim.position.set(-2.2, 0.7, -1.2);
    const fill = new THREE.PointLight('#93b4d4', 5.5, 5, 1.8);
    fill.position.set(2.2, 0.3, 1.2);
    this.scene.add(rim, fill);

    const warm = new THREE.PointLight('#ffc482', 4.6, 4, 1.8);
    warm.position.set(0, 0.2, 1.4);
    this.scene.add(warm);
  }

  setWrap(id: string): void {
    this.bouquet.setWrap(id);
    this.bouquet.wrapGroup.scale.setScalar(0.7);
    this.glowPulse = 1;
    this.sparkle();
  }

  setRibbon(id: string): void {
    this.bouquet.setRibbon(id);
    this.bouquet.ribbonGroup.scale.setScalar(0.7);
    this.glowPulse = 1;
    this.sparkle();
  }

  setArrangement(id: ArrangementId): void {
    if (id === this.config.arrangement) return;
    this.config = { ...this.config, arrangement: id };
    this.bouquetGroup.remove(this.bouquet.group);
    disposeObject(this.bouquet.group);
    this.bouquet = createBouquet(this.config.flowers, this.config.wrap, this.config.ribbon, {
      voxelScale: 0.0175,
      animate: true,
      castShadow: !IS_COARSE,
      arrangement: id,
    });
    this.bouquetGroup.add(this.bouquet.group);
    for (const flower of this.bouquet.flowerGroups) flower.scale.setScalar(0.001);
    this.bouquet.wrapGroup.scale.setScalar(0.001);
    this.bouquet.ribbonGroup.scale.setScalar(0.001);
    this.revealStart = this.elapsed;
    this.spin = -0.18;
    this.spinVelocity = 0;
    this.sparkle();
  }

  private sparkle(): void {
    const count = 22;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities: THREE.Vector3[] = [];
    const palette = [new THREE.Color('#f7dfa4'), new THREE.Color('#f4b8c9'), new THREE.Color('#fff4db')];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.15 + Math.random() * 0.25;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 0.1 + Math.random() * 0.25;
      positions[i * 3 + 2] = Math.sin(a) * r;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      velocities.push(new THREE.Vector3(Math.cos(a) * 0.15, 0.35 + Math.random() * 0.3, Math.sin(a) * 0.15));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.04,
      map: this.sparkleTexture,
      transparent: true,
      opacity: 1,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const points = new THREE.Points(geo, mat);
    points.position.copy(this.bouquetGroup.position);
    this.scene.add(points);
    this.sparkles.push({ points, velocities, life: 0 });
  }

  private resize(): void {
    resizeRenderer(this.renderer, this.camera, this.container);
    if (this.camera.aspect < 0.85) {
      this.camera.position.z = Math.max(this.camera.position.z, 3.25);
    }
    this.camera.lookAt(0, -0.01, 0);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;
    const elapsed = this.elapsed;

    this.spinVelocity *= Math.pow(0.02, dt);
    this.spin += this.spinVelocity * dt;
    // A slow sway instead of a full turntable: the bouquet keeps its front
    // readable while still feeling alive.
    const idleYaw = this.dragging ? 0 : Math.sin(elapsed * 0.24) * 0.14;
    this.bouquetGroup.rotation.y = this.spin + idleYaw;
    this.bouquetGroup.rotation.x = this.pitch + Math.sin(elapsed * 0.5) * 0.012;
    this.bouquetGroup.rotation.z = Math.sin(elapsed * 0.33) * 0.015;
    this.bouquetGroup.position.y = 0.06 + Math.sin(elapsed * 0.7) * 0.012;

    this.bouquet.update(elapsed);

    // unveil
    const reveal = elapsed - this.revealStart;
    this.bouquet.flowerGroups.forEach((flower, index) => {
      const p = easeOutCubic((reveal - 0.1 - index * 0.03) / 0.55);
      flower.scale.setScalar(Math.max(0.001, p));
    });
    const wrapTarget = commonScale(this.bouquet.wrapGroup.scale.x, 1, dt);
    this.bouquet.wrapGroup.scale.setScalar(wrapTarget);
    const ribbonTarget = commonScale(this.bouquet.ribbonGroup.scale.x, 1, dt);
    this.bouquet.ribbonGroup.scale.setScalar(ribbonTarget);

    // Draw sparkle pulses
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life += dt;
      const attr = s.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let p = 0; p < s.velocities.length; p++) {
        const v = s.velocities[p];
        v.y -= dt * 0.16;
        attr.setX(p, attr.getX(p) + v.x * dt);
        attr.setY(p, attr.getY(p) + v.y * dt);
        attr.setZ(p, attr.getZ(p) + v.z * dt);
      }
      attr.needsUpdate = true;
      (s.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - s.life / 1.1);
      if (s.life > 1.1) {
        this.scene.remove(s.points);
        s.points.geometry.dispose();
        (s.points.material as THREE.PointsMaterial).dispose();
        this.sparkles.splice(i, 1);
      }
    }

    this.motes.update(elapsed, dt);
    this.motes.object.position.x = this.pointerParallax.x * 0.06;
    this.motes.object.position.y = 0.25 - this.pointerParallax.y * 0.03;
    if (this.glowPulse > 0) this.glowPulse = Math.max(0, this.glowPulse - dt * 2.4);

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointerleave', this.onPointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    disposeScene(this.renderer, this.scene);
  }
}

function commonScale(current: number, target: number, dt: number): number {
  if (current >= target - 0.001) return target;
  return Math.min(target, current + (target - current) * Math.min(1, dt * 9) + dt * 0.4);
}
