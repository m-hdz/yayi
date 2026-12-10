import { bloomPalette } from '../data/flowers';
import type { SpeciesId } from '../types';

const cache = new Map<string, string>();

type Grid = Array<string | null>;

function makeGrid(): Grid {
  return new Array(16 * 16).fill(null);
}

function set(grid: Grid, x: number, y: number, color: string | null): void {
  if (x < 0 || y < 0 || x > 15 || y > 15 || !color) return;
  grid[y * 16 + x] = color;
}

function fillCircle(grid: Grid, cx: number, cy: number, r: number, color: string): void {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(grid, x, y, color);
    }
  }
}

function ray(grid: Grid, cx: number, cy: number, angle: number, start: number, end: number, color: string, width = 1): void {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  for (let r = start; r <= end; r += 0.5) {
    const px = Math.round(cx + dx * r);
    const py = Math.round(cy + dy * r);
    set(grid, px, py, color);
    if (width > 1) {
      set(grid, px + 1, py, color);
      set(grid, px, py + 1, color);
    }
  }
}

function stemAndLeaves(grid: Grid, pal: { base: string; dark: string; light: string }, top = 10): void {
  for (let y = top; y <= 15; y++) set(grid, 8, y, '#587949');
  set(grid, 8, 12, '#6c8b56');
  for (let i = 0; i < 3; i++) {
    set(grid, 7 - i, 11 + Math.floor(i / 2), i === 2 ? '#4d6b42' : '#6c8b56');
    set(grid, 9 + i, 12 + Math.floor(i / 2), i === 2 ? '#4d6b42' : '#86a067');
  }
  // tiny crown of sepals
  set(grid, 6, top, '#4e6e43');
  set(grid, 10, top, '#4e6e43');
  set(grid, 8, top + 1, pal.dark);
}

function toDataUrl(grid: Grid): string {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const c = grid[y * 16 + x];
      if (c) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas.toDataURL();
}

function buildIcon(species: SpeciesId, colorId: string): string {
  const pal = bloomPalette(species, colorId);
  const g = makeGrid();

  switch (species) {
    case 'rosa': {
      stemAndLeaves(g, pal, 10);
      fillCircle(g, 8, 5.5, 4.2, pal.dark);
      fillCircle(g, 8, 5, 3.5, pal.base);
      fillCircle(g, 7.2, 4.6, 2.5, pal.light);
      fillCircle(g, 7.4, 4.6, 1.5, pal.base);
      set(g, 7, 4, pal.deep);
      set(g, 8, 4, pal.dark);
      set(g, 7, 5, pal.light);
      set(g, 8, 5, pal.base);
      set(g, 6, 6, pal.dark);
      set(g, 9, 6, pal.base);
      set(g, 6, 4, pal.dark);
      set(g, 10, 5, pal.dark);
      set(g, 9, 3, pal.base);
      set(g, 4, 6, pal.dark);
      set(g, 12, 7, pal.dark);
      break;
    }
    case 'peonia': {
      stemAndLeaves(g, pal, 10);
      fillCircle(g, 8, 5.2, 4.8, pal.dark);
      fillCircle(g, 8, 5, 3.8, pal.base);
      fillCircle(g, 7.2, 4.5, 2.8, pal.light);
      fillCircle(g, 7.5, 4.4, 1.7, pal.base);
      fillCircle(g, 7.5, 4.4, 0.8, pal.light);
      set(g, 4, 4, pal.base);
      set(g, 11, 3, pal.base);
      set(g, 3, 7, pal.dark);
      set(g, 12, 6, pal.light);
      set(g, 6, 1, pal.base);
      set(g, 9, 2, pal.dark);
      break;
    }
    case 'gerbera': {
      stemAndLeaves(g, pal, 10);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ray(g, 8, 5, a, 2.5, 4.6, i % 3 === 0 ? pal.light : pal.base, 1);
      }
      fillCircle(g, 8, 5, 2.1, pal.dark);
      fillCircle(g, 8, 5, 1.4, pal.center);
      set(g, 8, 5, pal.centerDark);
      set(g, 7, 4, pal.centerDark);
      break;
    }
    case 'margarita': {
      stemAndLeaves(g, pal, 10);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.2;
        ray(g, 8, 5, a, 2, 4.4, i % 4 === 0 ? pal.dark : pal.base, 1);
      }
      fillCircle(g, 8, 5, 1.7, pal.centerDark);
      fillCircle(g, 8, 5, 1.1, pal.center);
      set(g, 7, 4, pal.light);
      break;
    }
    case 'girasol': {
      stemAndLeaves(g, pal, 11);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ray(g, 8, 5, a, 2.5, 5.4, i % 3 === 0 ? pal.dark : pal.base, 2);
      }
      fillCircle(g, 8, 5, 2.7, pal.centerDark);
      fillCircle(g, 8, 5, 2.1, pal.center);
      set(g, 7, 4, pal.centerDark);
      set(g, 9, 6, pal.centerDark);
      set(g, 9, 4, pal.centerDark);
      set(g, 7, 6, '#8a5a2f');
      break;
    }
    case 'crisantemo': {
      stemAndLeaves(g, pal, 10);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        ray(g, 8, 5, a, 1.6, 4.7, i % 3 === 0 ? pal.light : i % 3 === 1 ? pal.base : pal.dark, 1);
      }
      fillCircle(g, 8, 5, 1.6, pal.dark);
      fillCircle(g, 8, 5, 0.9, pal.center);
      break;
    }
    case 'hortensia': {
      stemAndLeaves(g, pal, 11);
      const clusters: Array<[number, number]> = [
        [6, 4],
        [10, 4.5],
        [8, 7],
      ];
      clusters.forEach(([cx, cy], index) => {
        const color = index === 1 ? pal.light : index === 2 ? pal.dark : pal.base;
        set(g, cx, cy, color);
        set(g, cx - 1, cy, color);
        set(g, cx + 1, cy, color);
        set(g, cx, cy - 1, color);
        set(g, cx, cy + 1, color);
        set(g, cx - 1, cy - 1, pal.light);
        set(g, cx + 1, cy + 1, pal.deep);
        set(g, cx, cy, pal.center);
      });
      set(g, 5, 7, pal.base);
      set(g, 11, 7, pal.base);
      break;
    }
    case 'lavanda': {
      for (let y = 8; y <= 15; y++) set(g, 8, y, y > 12 ? '#6a8753' : '#587949');
      for (let i = 0; i < 7; i++) {
        const y = 8 - i;
        const x = 8 + (i % 2 === 0 ? -1 : 1);
        set(g, x, y, i % 3 === 0 ? pal.light : pal.base);
        set(g, x + (i % 2 === 0 ? 1 : -1), y, pal.dark);
        if (i < 5) set(g, 8, y - 1, i % 2 ? pal.base : pal.light);
      }
      set(g, 8, 1, pal.light);
      set(g, 7, 2, pal.base);
      set(g, 9, 3, pal.dark);
      set(g, 7, 13, '#6f8d58');
      set(g, 9, 14, '#587949');
      break;
    }
    case 'tulipan': {
      stemAndLeaves(g, pal, 10);
      const rows: Array<[number, number]> = [
        [2, 1],
        [3, 2],
        [4, 3],
        [5, 3],
        [6, 3],
        [7, 2],
        [8, 1],
      ];
      for (const [y, half] of rows) {
        for (let x = 8 - half; x <= 7 + half; x++) {
          let color = pal.base;
          if (x < 7) color = pal.light;
          else if (x > 8) color = pal.dark;
          if (x === 7 && y === 2) color = pal.deep;
          set(g, x, y, color);
        }
      }
      set(g, 6, 2, pal.base);
      set(g, 9, 2, pal.dark);
      set(g, 5, 3, pal.deep);
      set(g, 10, 4, pal.dark);
      set(g, 8, 2, pal.light);
      break;
    }
  }
  return toDataUrl(g);
}

export function flowerIconDataUrl(species: SpeciesId, colorId: string): string {
  const key = `${species}-${colorId}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const data = buildIcon(species, colorId);
  cache.set(key, data);
  return data;
}

let catIconCache: string | null = null;

/** A grumpy little Pistacho portrait for dialogue windows. */
export function catIconDataUrl(): string {
  if (catIconCache) return catIconCache;
  const g = makeGrid();
  const orange = '#e08a3f';
  const dark = '#b96b2f';
  const cream = '#f6ead6';
  // Head silhouette
  fillCircle(g, 8, 8.5, 5.6, orange);
  fillCircle(g, 8, 8.8, 4.6, orange);
  // Ears
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      for (let i = -row; i <= row; i++) {
        set(g, 8 + side * (4 + i * 0.4), 3 - row + Math.abs(i) * 0.2, orange);
      }
    }
    set(g, 8 + side * 4, 4, orange);
    set(g, 8 + side * 5, 3, dark);
    set(g, 8 + side * 4, 5, '#e7a192');
  }
  // White muzzle
  fillCircle(g, 8, 11.2, 2.6, cream);
  set(g, 8, 10, '#d68e92');
  set(g, 8, 11, dark);
  set(g, 7, 12, dark);
  set(g, 9, 12, dark);
  // Eyes
  set(g, 5, 8, '#86b94f');
  set(g, 6, 8, '#86b94f');
  set(g, 5, 9, '#2f3d22');
  set(g, 10, 8, '#86b94f');
  set(g, 11, 8, '#86b94f');
  set(g, 11, 9, '#2f3d22');
  set(g, 4, 7, dark);
  set(g, 5, 7, dark);
  set(g, 7, 6, dark);
  set(g, 10, 8, '#c6e29c');
  // Grumpy brows
  set(g, 4, 6, dark);
  set(g, 5, 6, dark);
  set(g, 6, 7, dark);
  set(g, 11, 6, dark);
  set(g, 10, 6, dark);
  set(g, 12, 7, dark);
  // Cheeks
  set(g, 4, 11, '#f0b9aa');
  set(g, 12, 11, '#f0b9aa');
  // Whiskers
  set(g, 2, 11, cream);
  set(g, 3, 11, cream);
  set(g, 13, 11, cream);
  set(g, 14, 11, cream);
  catIconCache = toDataUrl(g);
  return catIconCache;
}

/** Tiny pixel bouquet used as the favicon / loading mark. */
export function bouquetMarkDataUrl(): string {
  const [canvas] = (() => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    return [c];
  })();
  const ctx = canvas.getContext('2d')!;
  const g = makeGrid();
  const dots: Array<[number, number, string]> = [
    [5, 5, '#e9b1c7'], [6, 4, '#f6d4df'], [4, 6, '#c98cab'],
    [8, 3, '#f1c247'], [9, 4, '#f6d67c'], [8, 5, '#b98a2c'],
    [11, 6, '#ae93d2'], [10, 7, '#d4c2ea'], [6, 7, '#f3ecdf'],
    [5, 9, '#6f8b58'], [7, 10, '#587949'], [9, 10, '#6f8b58'],
    [10, 11, '#587949'], [8, 8, '#d98ba2'], [7, 6, '#e8aabe'],
  ];
  for (const [x, y, c] of dots) set(g, x, y, c);
  for (let y = 11; y < 16; y++) {
    set(g, 8 - (y > 13 ? 1 : 0), y, '#d9c7a4');
    set(g, 9, y, '#cdb892');
  }
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const c = g[y * 16 + x];
      if (c) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas.toDataURL();
}
