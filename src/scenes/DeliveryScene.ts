import * as THREE from 'three';
import { createBouquet, type BouquetHandle } from '../models/bouquet';
import type { BouquetConfig, Dedication } from '../types';
import { FLOWERS } from '../data/flowers';
import { createMotes, createNebula, createNightSky, createPetalRain, createRenderer, disposeScene, easeOutCubic, resizeRenderer, IS_COARSE, type AnimatedThing } from './shared';

interface SparkleBurst {
  points: THREE.Points;
  velocities: THREE.Vector3[];
  life: number;
}

export interface DeliverySceneOptions {
  onReady?: () => void;
  onBouquetTap?: () => void;
}

export class DeliveryScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private bouquet: BouquetHandle;
  private bouquetGroup = new THREE.Group();
  private animated: AnimatedThing[] = [];
  private clock = new THREE.Clock();
  private raf = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;
  private rotation = -0.22;
  private rotationVelocity = 0;
  private pitch = 0;
  private dragging = false;
  private dragDistance = 0;
  private lastPointer = new THREE.Vector2();
  private pointerParallax = new THREE.Vector2();
  private sparkles: SparkleBurst[] = [];
  private sparkleTexture: THREE.Texture;
  private config: BouquetConfig;
  private options: DeliverySceneOptions;
  private startElapsed = 0;
  private frameShiftX = 0;
  private halo: THREE.Sprite;
  private onPointerDown: (event: PointerEvent) => void;
  private onPointerMove: (event: PointerEvent) => void;
  private onPointerUp: (event: PointerEvent) => void;
  private onWheel: (event: WheelEvent) => void;

  constructor(container: HTMLElement, config: BouquetConfig, options: DeliverySceneOptions = {}) {
    this.container = container;
    this.config = config;
    this.options = options;
    this.renderer = createRenderer(container, { alpha: true });
    this.renderer.toneMappingExposure = 1.05;
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100);
    this.camera.position.set(0, 0.3, 4.2);
    this.camera.lookAt(0, 0.3, 0);
    this.sparkleTexture = makeSparkleTexture();

    const sky = createNightSky(IS_COARSE ? 380 : 760);
    const nebula = createNebula();
    const motes = createMotes(IS_COARSE ? 18 : 38, 4.2, 3.4, 3.2, 'delivery-motes');
    motes.object.position.set(0, 0.25, 1.2);
    const petals = createPetalRain(IS_COARSE ? 26 : 46, 5.4, 5, 'delivery-petals');
    petals.object.position.set(0, 0.8, 1.4);
    this.scene.add(sky.object, nebula.object, motes.object, petals.object);
    this.animated.push(sky, nebula, motes, petals);

    this.bouquet = createBouquet(config.flowers, config.wrap, config.ribbon, {
      voxelScale: 0.0178,
      animate: true,
      castShadow: false,
      arrangement: config.arrangement,
    });
    this.bouquetGroup.add(this.bouquet.group);
    this.bouquetGroup.position.set(0, -0.22, 0);
    this.bouquetGroup.rotation.set(0.02, this.rotation, -0.018);
    this.scene.add(this.bouquetGroup);
    for (const flower of this.bouquet.flowerGroups) flower.scale.setScalar(0.001);
    this.bouquet.wrapGroup.scale.setScalar(0.001);
    this.bouquet.ribbonGroup.scale.setScalar(0.001);

    // Lights for the nocturnal flower reveal
    this.scene.add(new THREE.HemisphereLight('#d5d0ff', '#1a1414', 0.95));
    this.scene.add(new THREE.AmbientLight('#ffeccf', 0.3));
    const key = new THREE.PointLight('#ffcf95', 22, 7, 1.7);
    key.position.set(1.5, 1.8, 2.2);
    const rim = new THREE.PointLight('#ae8ae2', 16, 6, 1.7);
    rim.position.set(-2.1, 1.3, -1.2);
    const fill = new THREE.PointLight('#8fb5d8', 8, 6, 1.7);
    fill.position.set(0.2, -1.2, 1.8);
    this.scene.add(key, rim, fill);
    const top = new THREE.SpotLight('#ffe2b0', 30, 8, Math.PI / 5, 0.9, 1.6);
    top.position.set(0.2, 3, 2.4);
    top.target.position.set(0, 0.1, 0);
    this.scene.add(top, top.target);

    const halo = createHalo();
    halo.position.set(0, -0.15, -1.0);
    this.scene.add(halo);
    this.halo = halo;

    this.onPointerDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      this.dragging = true;
      this.dragDistance = 0;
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
      this.dragDistance += Math.abs(dx) + Math.abs(dy);
      this.rotation += dx * 0.007;
      this.rotationVelocity = dx * 0.004;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.002, -0.2, 0.2);
    };
    this.onPointerUp = (event) => {
      if (!this.dragging) return;
      this.dragging = false;
      this.renderer.domElement.style.cursor = 'grab';
      if (this.renderer.domElement.hasPointerCapture(event.pointerId)) {
        this.renderer.domElement.releasePointerCapture(event.pointerId);
      }
      if (this.dragDistance < 10) {
        this.spawnPetals();
        this.options.onBouquetTap?.();
      }
    };
    this.onWheel = (event) => {
      event.preventDefault();
      this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z + event.deltaY * 0.0015, 2.9, 6.2);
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

  private resize(): void {
    resizeRenderer(this.renderer, this.camera, this.container);
    const wide = this.container.clientWidth >= 961 && this.camera.aspect > 1.05;
    const portrait = this.camera.aspect < 0.85;
    const z = wide ? 3.9 : portrait ? 4.3 : 4.05;
    this.frameShiftX = wide ? -0.85 : 0;
    this.camera.position.set(0, 0.34, z);
    this.camera.lookAt(0, 0.31, 0);
    this.halo.position.x = this.frameShiftX;
  }

  private spawnPetals(): void {
    const count = 26;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities: THREE.Vector3[] = [];
    const palette = [new THREE.Color('#f6b9cd'), new THREE.Color('#ffdce6'), new THREE.Color('#d3bde9'), new THREE.Color('#ffe4ae')];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.05 + Math.random() * 0.3;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = -0.1 + Math.random() * 0.7;
      positions[i * 3 + 2] = Math.sin(a) * r;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      velocities.push(new THREE.Vector3(Math.cos(a) * 0.28, 0.3 + Math.random() * 0.5, Math.sin(a) * 0.28));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.05,
      map: this.sparkleTexture,
      transparent: true,
      opacity: 1,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.sparkles.push({ points, velocities, life: 0 });
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.startElapsed += dt;
    const elapsed = this.startElapsed;

    this.rotationVelocity *= Math.pow(0.02, dt);
    const idleRotation = this.dragging ? 0 : Math.sin(elapsed * 0.16) * 0.008;
    this.rotation += this.rotationVelocity * dt + idleRotation * dt;
    this.bouquetGroup.rotation.y = this.rotation;
    this.bouquetGroup.rotation.x = 0.02 + this.pitch + Math.sin(elapsed * 0.4) * 0.012 - this.pointerParallax.y * 0.02;
    this.bouquetGroup.rotation.z = -0.018 + Math.sin(elapsed * 0.3) * 0.012;
    this.bouquetGroup.position.y = -0.22 + Math.sin(elapsed * 0.55) * 0.015;
    this.bouquetGroup.position.x = this.frameShiftX + this.pointerParallax.x * 0.018;

    this.bouquet.update(elapsed);

    // Slow, staggered bloom reveal
    this.bouquet.flowerGroups.forEach((flower, index) => {
      const p = easeOutCubic((elapsed - 0.7 - index * 0.055) / 0.75);
      const overshoot = p >= 1 ? 1 : p * (1 + Math.sin(p * Math.PI) * 0.08);
      flower.scale.setScalar(Math.max(0.001, overshoot));
    });
    const wrapP = easeOutCubic((elapsed - 0.4) / 0.8);
    this.bouquet.wrapGroup.scale.setScalar(Math.max(0.001, wrapP));
    const ribbonP = easeOutCubic((elapsed - 1.5) / 0.7);
    this.bouquet.ribbonGroup.scale.setScalar(Math.max(0.001, ribbonP));

    for (const thing of this.animated) thing.update(elapsed, dt);

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life += dt;
      const attr = s.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let p = 0; p < s.velocities.length; p++) {
        const v = s.velocities[p];
        v.y -= dt * 0.55;
        attr.setX(p, attr.getX(p) + v.x * dt);
        attr.setY(p, attr.getY(p) + v.y * dt);
        attr.setZ(p, attr.getZ(p) + v.z * dt);
      }
      attr.needsUpdate = true;
      (s.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - s.life / 1.8);
      if (s.life > 1.8) {
        this.scene.remove(s.points);
        s.points.geometry.dispose();
        (s.points.material as THREE.PointsMaterial).dispose();
        this.sparkles.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  /**
   * Renders a 1080×1350 keepsake PNG: starry background, the exact bouquet and
   * a hand-drawn dedication card. Used by the pink "Descargar" button.
   */
  capture(dedication: Dedication): string {
    const width = 1080;
    const height = 1350;
    const oldAspect = this.camera.aspect;
    const oldCameraPosition = this.camera.position.clone();
    const oldCameraQuaternion = this.camera.quaternion.clone();
    const oldRot = this.bouquetGroup.rotation.clone();
    const oldPos = this.bouquetGroup.position.clone();
    const oldPixelRatio = this.renderer.getPixelRatio();

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.position.set(0, 0.22, 3.5);
    this.camera.lookAt(0, 0.16, 0);
    this.camera.updateProjectionMatrix();
    this.bouquetGroup.rotation.set(0.02, 0.03, -0.015);
    this.bouquetGroup.position.set(0, -0.04, 0);

    this.renderer.render(this.scene, this.camera);

    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#070a17');
    grad.addColorStop(0.45, '#0b1021');
    grad.addColorStop(0.8, '#13111b');
    grad.addColorStop(1, '#221620');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Painted nebulas
    const nebulaColors = [
      [170, 260, 340, 'rgba(105, 60, 130, 0.3)'],
      [880, 300, 300, 'rgba(38, 83, 104, 0.28)'],
      [540, 1000, 420, 'rgba(122, 57, 83, 0.2)'],
    ] as const;
    for (const [x, y, r, color] of nebulaColors) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }
    // Extra stars for the keepsake
    let seed = 19;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 230; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const size = rand() > 0.9 ? 3 : rand() > 0.6 ? 2 : 1;
      ctx.globalAlpha = 0.35 + rand() * 0.6;
      ctx.fillStyle = i % 11 === 0 ? '#ffd9b5' : i % 17 === 0 ? '#cfd9ff' : '#fdf5e6';
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;

    // WebGL bouquet (transparent background)
    ctx.drawImage(this.renderer.domElement, 0, 0, width, height);

    // Brand line
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(247, 236, 216, 0.88)';
    ctx.font = '600 26px "Pixelify Sans", "Courier New", monospace';
    ctx.fillText('LIENZO BOTÁNICO', width / 2, 56);

    // Dedication card
    const cardX = 92;
    const cardY = 100;
    const cardW = width - 184;
    const cardH = 330;
    ctx.save();
    ctx.translate(width / 2, cardY + cardH / 2);
    ctx.rotate(-0.012);
    ctx.translate(-width / 2, -(cardY + cardH / 2));
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#f4e9d4';
    tornRect(ctx, cardX, cardY, cardW, cardH, 243, 11);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    // paper texture speckles
    for (let i = 0; i < 380; i++) {
      ctx.globalAlpha = 0.05 + rand() * 0.07;
      ctx.fillStyle = i % 3 === 0 ? '#7e643e' : '#ffffff';
      ctx.fillRect(cardX + rand() * cardW, cardY + rand() * cardH, 1 + rand() * 3, 1);
    }
    ctx.globalAlpha = 1;
    // small floral doodle
    ctx.save();
    ctx.translate(cardX + 66, cardY + cardH - 58);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? '#d9899c' : '#e3a8b6';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 10, Math.sin(a) * 9, 6, 4.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e3bd69';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7c6048';
    ctx.font = '600 24px "Pixelify Sans", "Courier New", monospace';
    ctx.fillText('PARA', cardX + 124, cardY + 66);
    ctx.fillStyle = '#453a2c';
    ctx.font = '700 58px Caveat, "Segoe Script", cursive';
    ctx.fillText(fitText(ctx, dedication.to || 'Alguien especial', cardW - 250), cardX + 124, cardY + 124);

    ctx.fillStyle = '#584d3d';
    ctx.font = '500 39px Caveat, "Segoe Script", cursive';
    const message = dedication.message || 'Un ramo hecho de píxeles, cariño y cosas bonitas.';
    const lines = wrapCanvasText(ctx, message, cardW - 240, 3);
    lines.forEach((line, index) => {
      ctx.fillText(line, cardX + 124, cardY + 184 + index * 45);
    });
    if (dedication.from) {
      ctx.fillStyle = '#8a7058';
      ctx.font = '600 30px Caveat, "Segoe Script", cursive';
      ctx.textAlign = 'right';
      ctx.fillText(`— ${dedication.from}`, cardX + cardW - 70, cardY + cardH - 58);
    }
    ctx.restore();

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(246, 233, 211, 0.65)';
    ctx.font = '500 25px Nunito, sans-serif';
    ctx.fillText('flores que no se marchitan', width / 2, height - 44);
    ctx.fillStyle = '#f2a9bc';
    ctx.fillRect(width / 2 - 28, height - 36, 56, 2);

    // Gentle vignette
    const vignette = ctx.createRadialGradient(width / 2, height / 2, 300, width / 2, height / 2, 760);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    const data = out.toDataURL('image/png');

    // Restore the live view
    this.bouquetGroup.rotation.copy(oldRot);
    this.bouquetGroup.position.copy(oldPos);
    this.camera.aspect = oldAspect;
    this.camera.position.copy(oldCameraPosition);
    this.camera.quaternion.copy(oldCameraQuaternion);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(oldPixelRatio);
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight,
      false,
    );
    return data;
  }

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

  /** Kept for future use by the UI: species names present in this bouquet. */
  get speciesSummary(): string {
    return this.config.flowers.map((f) => FLOWERS[f.species].name).join(', ');
  }
}

function makeSparkleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.3, 'rgba(255,240,210,0.8)');
  grad.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHalo(): THREE.Sprite {
  const material = new THREE.SpriteMaterial({
    map: makeSparkleTexture(),
    color: '#ffd6a3',
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(4.2, 4.2, 1);
  return sprite;
}

function tornRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  step: number,
): void {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 4);
  for (let px = x; px < x + w; px += step * 2) {
    ctx.lineTo(px + step, y + rand() * 9 - 4);
  }
  for (let py = y; py < y + h; py += step * 2) {
    ctx.lineTo(x + w + rand() * 9 - 4, py + step);
  }
  for (let px = x + w; px > x; px -= step * 2) {
    ctx.lineTo(px - step, y + h + rand() * 9 - 4);
  }
  for (let py = y + h; py > y; py -= step * 2) {
    ctx.lineTo(x + rand() * 9 - 4, py - step);
  }
  ctx.closePath();
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    let last = trimmed[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 8) last = last.slice(0, -1);
    trimmed[maxLines - 1] = `${last}…`;
    return trimmed;
  }
  return lines;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 4 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}
