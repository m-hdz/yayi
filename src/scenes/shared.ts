import * as THREE from 'three';
import { seedRandom } from '../utils/colors';
import { canvasTexture, createCanvas, makeGlowTexture, makePetalTexture, makeStarTexture } from '../models/props';

export const IS_COARSE = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
export const LOW_POWER = IS_COARSE;

export function createRenderer(
  container: HTMLElement,
  options: { alpha?: boolean; shadows?: boolean } = {},
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    alpha: options.alpha ?? false,
    antialias: !IS_COARSE,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_COARSE ? 1.4 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = options.shadows ?? false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (options.alpha) renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.setAttribute('aria-label', 'Escena tridimensional de Lienzo Botánico');
  container.appendChild(renderer.domElement);
  return renderer;
}

export function resizeRenderer(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  container: HTMLElement,
): void {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(1, height);
  camera.updateProjectionMatrix();
}

export interface AnimatedThing {
  object: THREE.Object3D;
  update: (elapsed: number, dt: number) => void;
}

/** A deep, layered pixel star field. */
export function createNightSky(count = 500): AnimatedThing {
  const group = new THREE.Group();
  const rand = seedRandom('night-sky');
  const starTex = makeStarTexture();

  const makeLayer = (n: number, size: number, opacity: number, radiusMin: number, radiusMax: number, colorBias: number) => {
    const positions = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const radius = radiusMin + rand() * (radiusMax - radiusMin);
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      positions[i * 3 + 1] = Math.cos(phi) * radius * 0.7 + 2;
      positions[i * 3 + 2] = -Math.abs(Math.sin(phi) * Math.sin(theta) * radius) - 4;
      const tint = rand();
      const c = new THREE.Color();
      if (tint < 0.1) c.set('#f4c4d4');
      else if (tint < 0.18) c.set('#b9c8ee');
      else if (tint < 0.4) c.set('#f4dfae');
      else c.set('#fff7e8');
      c.lerp(new THREE.Color('#ffffff'), colorBias * 0.3);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size,
      map: starTex,
      transparent: true,
      opacity,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      toneMapped: false,
    });
    const points = new THREE.Points(geometry, material);
    group.add(points);
    return { points, baseOpacity: opacity, phase: rand() * Math.PI * 2 };
  };

  const small = makeLayer(Math.floor(count * 0.68), 0.085, 0.8, 14, 38, 0);
  const medium = makeLayer(Math.floor(count * 0.27), 0.16, 0.95, 10, 30, 0.4);
  const big = makeLayer(Math.max(4, Math.floor(count * 0.05)), 0.32, 1, 8, 22, 1);

  return {
    object: group,
    update: (elapsed) => {
      for (const layer of [small, medium, big]) {
        (layer.points.material as THREE.PointsMaterial).opacity =
          layer.baseOpacity * (0.68 + 0.32 * Math.sin(elapsed * 0.8 + layer.phase));
      }
      small.points.rotation.z = elapsed * 0.002;
      medium.points.rotation.z = -elapsed * 0.0013;
    },
  };
}

/** Soft painted nebulas behind the bouquet. */
export function createNebula(): AnimatedThing {
  const group = new THREE.Group();
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);
  const blobs: Array<[number, number, number, string, number]> = [
    [180, 220, 210, 'rgba(101, 54, 123, 0.38)', 0.3],
    [340, 180, 170, 'rgba(35, 83, 107, 0.35)', 0.25],
    [270, 330, 240, 'rgba(120, 60, 84, 0.26)', 0.2],
    [390, 340, 140, 'rgba(48, 96, 90, 0.22)', 0.2],
    [120, 360, 160, 'rgba(63, 52, 120, 0.28)', 0.2],
  ];
  for (const [x, y, r, color, alpha] of blobs) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(0.6, color.replace(/[\d.]+\)$/, `${alpha * 0.4})`));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const texture = canvasTexture(canvas);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(58, 42), material);
  mesh.position.set(0, 4, -26);
  group.add(mesh);
  const mesh2 = mesh.clone();
  mesh2.scale.set(0.7, 0.7, 1);
  mesh2.rotation.z = Math.PI * 0.8;
  mesh2.position.set(-12, 7, -34);
  group.add(mesh2);

  return {
    object: group,
    update: (elapsed) => {
      material.opacity = 0.38 + Math.sin(elapsed * 0.15) * 0.05;
    },
  };
}

/** Warm floating fireflies. */
export function createMotes(count = 26, width = 8, height = 4, depth = 7, seed = 'motes'): AnimatedThing {
  const rand = seedRandom(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const bases: Array<{ x: number; y: number; z: number; speed: number; phase: number }> = [];
  const palette = [new THREE.Color('#ffd894'), new THREE.Color('#ffb8c8'), new THREE.Color('#fff3c8')];
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * width;
    const y = (rand() - 0.5) * height;
    const z = (rand() - 0.5) * depth;
    bases.push({ x, y, z, speed: 0.25 + rand() * 0.6, phase: rand() * Math.PI * 2 });
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const texture = makeGlowTexture();
  const material = new THREE.PointsMaterial({
    size: 0.085,
    map: texture,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const points = new THREE.Points(geometry, material);

  return {
    object: points,
    update: (elapsed) => {
      const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        const b = bases[i];
        pos.setX(i, b.x + Math.sin(elapsed * b.speed + b.phase) * 0.45);
        pos.setY(i, b.y + Math.sin(elapsed * b.speed * 0.8 + b.phase * 1.7) * 0.3);
        pos.setZ(i, b.z + Math.cos(elapsed * b.speed * 0.65 + b.phase) * 0.35);
      }
      pos.needsUpdate = true;
      material.opacity = 0.55 + Math.sin(elapsed * 1.3) * 0.2;
    },
  };
}

/** Gentle pixel petals drifting down the night. */
export function createPetalRain(count = 45, width = 10, height = 10, seed = 'petals'): AnimatedThing {
  const rand = seedRandom(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const speeds: number[] = [];
  const palette = [new THREE.Color('#f3aac2'), new THREE.Color('#ffd7e2'), new THREE.Color('#cbb4e2'), new THREE.Color('#f4dfa8')];
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * width;
    positions[i * 3 + 1] = rand() * height - 2;
    positions[i * 3 + 2] = (rand() - 0.5) * 5 + 2;
    speeds.push(0.16 + rand() * 0.36);
    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 0.12,
    map: makePetalTexture(),
    transparent: true,
    opacity: 0.85,
    alphaTest: 0.12,
    depthWrite: false,
    vertexColors: true,
    toneMapped: false,
  });
  const points = new THREE.Points(geometry, material);
  return {
    object: points,
    update: (elapsed, dt) => {
      const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        let y = pos.getY(i) - speeds[i] * dt;
        let x = pos.getX(i) + Math.sin(elapsed * 0.7 + i) * dt * 0.22;
        if (y < -4) {
          y = height / 2;
          x = (rand() - 0.5) * width;
        }
        pos.setX(i, x);
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    },
  };
}

export function addWarmLights(scene: THREE.Scene, spheres: Array<{ pos: [number, number, number]; color?: string; intensity?: number; distance?: number }>): THREE.PointLight[] {
  return spheres.map(({ pos, color = '#ffb56c', intensity = 10, distance = 6 }) => {
    const light = new THREE.PointLight(color, intensity, distance, 1.7);
    light.position.set(...pos);
    scene.add(light);
    return light;
  });
}

export function createGlowSprite(color = '#ffcf88', size = 1.4, opacity = 0.55): THREE.Sprite {
  const material = new THREE.SpriteMaterial({
    map: makeGlowTexture(),
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(size, size, 1);
  return sprite;
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

export function disposeScene(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
  scene.traverse((object) => {
    const anyObject = object as THREE.Mesh;
    if (anyObject.geometry && !anyObject.geometry.userData?.shared) {
      anyObject.geometry.dispose();
    }
    const materials = Array.isArray(anyObject.material)
      ? anyObject.material
      : anyObject.material
        ? [anyObject.material]
        : [];
    for (const material of materials) {
      const m = material as THREE.MeshStandardMaterial;
      if (m.map && !m.map.userData?.shared) m.map.dispose();
      if (m.userData?.shared) continue;
      // Voxel materials are shared app-wide and must survive screen changes.
      if (!m.map && m.type === 'MeshStandardMaterial') continue;
      m.dispose();
    }
  });
  renderer.dispose();
  renderer.domElement.remove();
}
