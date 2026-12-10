import * as THREE from 'three';
import { VoxelSet, buildVoxelMesh } from './voxel';

/** Canvas helpers for the hand-made textures used across the experience. */

export function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')!];
}

export function canvasTexture(canvas: HTMLCanvasElement, repeat?: [number, number]): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

export function makeWoodTexture(base = '#6d4a30', seed = 3): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const shades = ['#54371f', '#735033', '#835e3d', '#99704b', '#5e4028'];
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 170; i++) {
    ctx.fillStyle = shades[Math.floor(rnd() * shades.length)];
    ctx.globalAlpha = 0.25 + rnd() * 0.35;
    const y = Math.floor(rnd() * 256);
    const x = Math.floor(rnd() * 256);
    const w = 15 + Math.floor(rnd() * 120);
    ctx.fillRect(x, y, w, 1 + Math.floor(rnd() * 2));
  }
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = '#3f2a19';
    ctx.fillRect(0, (i * 39 + 10) % 256, 256, 2);
  }
  ctx.globalAlpha = 1;
  // tiny pixel knots
  for (let i = 0; i < 8; i++) {
    const x = rnd() * 230;
    const y = rnd() * 230;
    ctx.fillStyle = '#4a2f1c';
    ctx.fillRect(x, y, 5, 3);
    ctx.fillStyle = '#8c6645';
    ctx.fillRect(x + 1, y + 1, 3, 1);
  }
  return canvasTexture(canvas, [1, 1]);
}

export function makePaperTexture(base = '#f4e8cf', seed = 5): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(rnd() * 256);
    const y = Math.floor(rnd() * 256);
    ctx.fillStyle = rnd() > 0.5 ? '#ffffff' : '#c7b38f';
    ctx.globalAlpha = 0.06 + rnd() * 0.08;
    ctx.fillRect(x, y, 1 + Math.floor(rnd() * 2), 1 + Math.floor(rnd() * 2));
  }
  ctx.globalAlpha = 0.07;
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = '#8b7350';
    ctx.fillRect(0, rnd() * 256, 256, 1);
  }
  ctx.globalAlpha = 1;
  return canvasTexture(canvas, [1, 1]);
}

export function makePlaqueTexture(text: string, accent = '#d96882'): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 176);
  ctx.clearRect(0, 0, 512, 176);
  // cream hand-torn paper
  ctx.save();
  ctx.translate(8, 8);
  ctx.rotate(-0.015);
  ctx.fillStyle = '#f4e8cf';
  ctx.beginPath();
  const pts: Array<[number, number]> = [
    [8, 14], [44, 8], [132, 12], [230, 6], [340, 12], [440, 7], [492, 15],
    [486, 46], [494, 80], [487, 112], [493, 146], [462, 158], [390, 154],
    [300, 160], [214, 154], [120, 160], [42, 153], [10, 142], [14, 102], [6, 68], [12, 34],
  ];
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(113, 82, 48, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Aged paper speckles
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#8f744d' : '#ffffff';
    ctx.fillRect(Math.random() * 480, Math.random() * 150, Math.random() * 3 + 1, 1);
  }
  ctx.globalAlpha = 1;
  // Floral doodle
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.85;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(46 + Math.cos(a) * 9, 135 + Math.sin(a) * 7, 5, 4, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e5bf66';
  ctx.beginPath();
  ctx.arc(46, 135, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Lettering
  ctx.fillStyle = '#3c3226';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = text.length > 12 ? 52 : 62;
  ctx.font = `600 ${fontSize}px Caveat, "Segoe Script", cursive`;
  ctx.fillText(text, 268, 88);
  ctx.restore();
  return canvasTexture(canvas);
}

export interface SignOptions {
  width?: number;
  height?: number;
  accent?: string;
  wood?: string;
}

/** A wooden sign with a hand-written cream plaque nailed to the front. */
export function createSign(text: string, options: SignOptions = {}): THREE.Group {
  const width = options.width ?? 1.05;
  const height = options.height ?? 0.36;
  const group = new THREE.Group();
  const woodTex = makeWoodTexture(options.wood ?? '#5d3f28', text.length + 3);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.075), woodMat);
  board.castShadow = true;
  board.receiveShadow = true;
  group.add(board);

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.98, height * 0.98),
    new THREE.MeshBasicMaterial({
      map: makePlaqueTexture(text, options.accent),
      transparent: true,
      toneMapped: false,
    }),
  );
  plaque.position.z = 0.041;
  group.add(plaque);

  // Nails
  for (const sign of [-1, 1]) {
    const nail = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.026, 0.018),
      new THREE.MeshStandardMaterial({ color: '#3d3128', metalness: 0.5, roughness: 0.5 }),
    );
    nail.position.set(sign * width * 0.4, height * 0.31, 0.048);
    group.add(nail);
  }

  // Little cord to hang it from
  const cordMat = new THREE.LineBasicMaterial({ color: '#9e8460', transparent: true, opacity: 0.8 });
  const cordGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-width * 0.34, height / 2, 0),
    new THREE.Vector3(-width * 0.18, height / 2 + 0.21, 0),
    new THREE.Vector3(width * 0.18, height / 2 + 0.21, 0),
    new THREE.Vector3(width * 0.34, height / 2, 0),
  ]);
  group.add(new THREE.Line(cordGeo, cordMat));
  return group;
}

/** Wicker basket model used in the shop, in voxel units. */
export function createBasketModel(): THREE.Group {
  const group = new THREE.Group();
  const v = new VoxelSet();
  const rows = 9;
  const cols = 30;
  const lighter = '#c19a64';
  const mid = '#a97d4c';
  const dark = '#805a35';
  const inside = '#3d2b1d';
  for (let row = 0; row < rows; row++) {
    const y = row;
    const t = row / (rows - 1);
    const radius = 3.6 + t * 1.7 + Math.sin(t * Math.PI) * 0.3;
    for (let col = 0; col < cols; col++) {
      const a = (col / cols) * Math.PI * 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius * 0.85;
      const weave = (row + Math.floor(col / 2)) % 4;
      const c = weave === 0 ? dark : weave === 1 ? lighter : weave === 2 ? mid : '#b58c57';
      if (col % 2 === 0) {
        v.add(x, y, z, c, { sx: 1.15, sy: 0.9, sz: 1.1 });
      } else {
        v.add(x, y + 0.45, z, c, { sx: 0.85, sy: 0.55, sz: 0.8 });
      }
    }
  }
  // Rim
  for (let col = 0; col < cols; col++) {
    const a = (col / cols) * Math.PI * 2;
    const radius = 5.4;
    v.add(Math.cos(a) * radius, rows + 0.2, Math.sin(a) * radius * 0.85, col % 3 === 0 ? dark : lighter, {
      sx: 1.3,
      sy: 1,
      sz: 1.3,
    });
  }
  // Dark inside disc
  for (let x = -4; x <= 4; x++) {
    for (let z = -3; z <= 3; z++) {
      if (Math.hypot(x, z * 1.2) < 4.6) v.add(x, rows - 0.6, z, inside, { sx: 1, sy: 0.4, sz: 1 });
    }
  }
  // Handle arch (behind the flowers)
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * (i / 20);
    const x = Math.cos(a) * 5.2;
    const y = rows + Math.sin(a) * 8;
    const z = -0.7;
    v.add(x, y, z, i % 3 === 0 ? dark : mid, { sx: 0.8, sy: 0.8, sz: 0.8 });
  }
  const mesh = buildVoxelMesh(v.voxels, { castShadow: true, receiveShadow: true, roughness: 0.95 });
  group.add(mesh);
  return group;
}

/** Low, wide wicker display basket used under the shop bouquets. */
export function createTrugModel(): THREE.Group {
  const v = new VoxelSet();
  const cols = 34;
  const rows = 6;
  for (let row = 0; row < rows; row++) {
    const radius = 3.4 + (row / rows) * 2.9;
    for (let col = 0; col < cols; col++) {
      const a = (col / cols) * Math.PI * 2;
      const c = (row + Math.floor(col / 3)) % 3 === 0 ? '#805a35' : (col + row) % 4 === 0 ? '#c19a64' : '#a97d4c';
      v.add(Math.cos(a) * radius, row, Math.sin(a) * radius * 0.78, c, { sx: 1.1, sy: 0.9, sz: 1.1 });
    }
  }
  for (let col = 0; col < cols; col++) {
    const a = (col / cols) * Math.PI * 2;
    const radius = 6.35;
    v.add(Math.cos(a) * radius, rows, Math.sin(a) * radius * 0.78, col % 4 === 0 ? '#6f4c2d' : '#c9a36c', {
      sx: 1.4,
      sy: 1.1,
      sz: 1.4,
    });
  }
  const group = new THREE.Group();
  group.add(buildVoxelMesh(v.voxels, { castShadow: true, receiveShadow: true, roughness: 0.95 }));
  return group;
}

export function makeGlowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,244,210,1)');
  grad.addColorStop(0.18, 'rgba(255,220,160,0.85)');
  grad.addColorStop(0.5, 'rgba(255,182,100,0.25)');
  grad.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return canvasTexture(canvas);
}

export function makeStarTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(32, 32);
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.8)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(15, 4, 2, 24);
  ctx.fillRect(4, 15, 24, 2);
  return canvasTexture(canvas);
}

export function makePetalTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(16, 16);
  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(8, 8, 3.2, 6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.ellipse(7, 7, 1.2, 3, 0.5, 0, Math.PI * 2);
  ctx.fill();
  return canvasTexture(canvas);
}

export function makeShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return canvasTexture(canvas);
}

/** Soft fake shadow to ground an object without paying for a real shadow map. */
export function createContactShadow(width = 1, depth = 1): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      map: makeShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
      toneMapped: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.012;
  return mesh;
}

export function makeRugTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#223a32';
  ctx.fillRect(0, 0, 256, 256);
  // Pixel oval rug
  const colors = ['#3e5b48', '#5a745a', '#b77a7d', '#e5cba6', '#2b463e'];
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const dx = (x - 128) / 118;
      const dy = (y - 128) / 118;
      if (dx * dx + dy * dy > 1) continue;
      const band = Math.floor((Math.hypot(dx, dy) * 5 + Math.sin(Math.atan2(dy, dx) * 8) * 0.25) % 5);
      ctx.fillStyle = colors[Math.abs(band)];
      ctx.fillRect(x, y, 8, 8);
      if ((x / 8 + y / 8) % 7 === 0) {
        ctx.fillStyle = '#d8b78e';
        ctx.fillRect(x + 2, y + 2, 4, 4);
      }
    }
  }
  return canvasTexture(canvas);
}

/** A little potted plant made of voxels. Units are scaled by the caller. */
export function makePottedPlant(scale = 1, seed = 'plant'): THREE.Group {
  let s = 0;
  for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
  const rand = () => {
    s = (s * 16807 + 11) % 2147483647;
    return s / 2147483647;
  };
  const v = new VoxelSet();
  const potBase = '#a86443';
  const potDark = '#82492f';
  const potLight = '#c9845d';
  for (let y = 0; y <= 4; y++) {
    const radius = 2.4 + y * 0.14;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      v.add(Math.cos(a) * radius, y, Math.sin(a) * radius, i % 3 === 0 ? potDark : i % 2 === 0 ? potLight : potBase, {
        sx: 1.2,
        sy: 1,
        sz: 1.2,
      });
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    v.add(Math.cos(a) * 3.0, 5, Math.sin(a) * 3.0, i % 2 ? potLight : potBase, { sx: 1.2, sy: 1, sz: 1.2 });
  }
  for (let x = -2; x <= 2; x++) {
    for (let z = -2; z <= 2; z++) {
      if (x * x + z * z <= 4.5) v.add(x, 4.6, z, '#3f3020');
    }
  }
  const stems = 4 + Math.floor(rand() * 4);
  const greens = ['#5c7d4c', '#76955c', '#476a3f', '#88a06a'];
  for (let i = 0; i < stems; i++) {
    const a = (i / stems) * Math.PI * 2 + rand() * 0.5;
    const endX = Math.cos(a) * (1.5 + rand() * 2.5);
    const endZ = Math.sin(a) * (1.5 + rand() * 2.5);
    const height = 7 + rand() * 7;
    for (let y = 5; y <= height; y++) {
      const t = (y - 5) / Math.max(1, height - 5);
      v.add(endX * t, y, endZ * t, '#62814f', { sx: 0.65, sy: 0.9, sz: 0.65 });
      if (y % 2 === 0) {
        const side = y % 4 === 0 ? 1 : -1;
        const leafColor = greens[Math.floor(rand() * greens.length)];
        v.add(endX * t + side, y, endZ * t + rand() - 0.5, leafColor, {
          sx: 1.6,
          sy: 0.6,
          sz: 1,
        });
      }
    }
    const flowerColor = rand() > 0.55 ? ['#e7a9bd', '#f6d3dd'] : ['#f0d07d', '#f8e8b2'];
    if (rand() > 0.4) {
      for (let k = 0; k < 5; k++) {
        const aa = (k / 5) * Math.PI * 2;
        v.add(
          endX + Math.cos(aa) * 1.1,
          height + 0.5 + Math.sin(aa) * 0.8,
          endZ + Math.sin(aa) * 1.1,
          k % 2 ? flowerColor[0] : flowerColor[1],
          { sx: 1.1, sy: 0.9, sz: 1.1 },
        );
      }
    }
  }
  const mesh = buildVoxelMesh(v.voxels, { castShadow: true, roughness: 0.92 });
  mesh.scale.setScalar(0.028 * scale);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

/** Glowing arched garden door at the back of the shop. */
export function makeBackdoorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 640);
  ctx.clearRect(0, 0, 512, 640);
  const drawArch = () => {
    ctx.beginPath();
    ctx.moveTo(66, 590);
    ctx.lineTo(66, 250);
    ctx.quadraticCurveTo(66, 70, 256, 70);
    ctx.quadraticCurveTo(446, 70, 446, 250);
    ctx.lineTo(446, 590);
    ctx.closePath();
  };
  ctx.save();
  drawArch();
  ctx.clip();
  const gradient = ctx.createLinearGradient(0, 80, 0, 620);
  gradient.addColorStop(0, '#081426');
  gradient.addColorStop(0.42, '#0d2630');
  gradient.addColorStop(0.72, '#344737');
  gradient.addColorStop(1, '#8a6d43');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 640);
  // Night sparkle
  for (let i = 0; i < 60; i++) {
    const x = 90 + ((i * 73) % 340);
    const y = 100 + ((i * 47) % 200);
    ctx.fillStyle = i % 7 === 0 ? '#f3d6b0' : '#dce8e3';
    ctx.globalAlpha = 0.35 + (i % 5) * 0.1;
    ctx.fillRect(x, y, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
  }
  ctx.globalAlpha = 1;
  // Moon
  ctx.fillStyle = '#f6e6bc';
  ctx.beginPath();
  ctx.arc(345, 152, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f2130';
  ctx.beginPath();
  ctx.arc(357, 144, 24, 0, Math.PI * 2);
  ctx.fill();
  // Distant garden silhouettes
  ctx.fillStyle = '#243b2f';
  for (let i = 0; i < 15; i++) {
    const x = 70 + i * 26;
    const h = 90 + ((i * 37) % 100);
    ctx.fillRect(x, 600 - h, 10, h);
    ctx.beginPath();
    ctx.ellipse(x + 5, 600 - h, 18 + (i % 3) * 8, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1b2d26';
  ctx.fillRect(0, 585, 512, 40);
  // Warm light pooling at the bottom
  const glow = ctx.createRadialGradient(256, 560, 10, 256, 560, 220);
  glow.addColorStop(0, 'rgba(255, 210, 140, 0.55)');
  glow.addColorStop(1, 'rgba(255, 180, 100, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 300, 512, 340);
  // Glass muntins
  ctx.fillStyle = '#4a3222';
  ctx.fillRect(252, 70, 8, 530);
  ctx.fillRect(66, 270, 380, 8);
  ctx.fillRect(66, 430, 380, 8);
  ctx.restore();
  // Wooden arch frame
  drawArch();
  ctx.strokeStyle = '#573a25';
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.strokeStyle = '#8b6542';
  ctx.lineWidth = 6;
  ctx.stroke();
  // Door handle
  ctx.fillStyle = '#d9b376';
  ctx.fillRect(398, 405, 10, 22);
  return canvasTexture(canvas);
}
