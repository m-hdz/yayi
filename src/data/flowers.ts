import type { SpeciesId } from '../types';

export interface BloomPalette {
  /** Main petal colour. */
  base: string;
  /** Deep folds. */
  dark: string;
  /** Lit petal edges. */
  light: string;
  /** Deepest centre / shadows. */
  deep: string;
  /** Flower centre. */
  center: string;
  centerDark: string;
}

export interface FlowerColor {
  id: string;
  name: string;
  palette: BloomPalette;
}

export interface FlowerDef {
  id: SpeciesId;
  name: string;
  plural: string;
  sign: string;
  blurb: string;
  accent: string;
  /** Approximate head radius in voxels — used by the bouquet composition. */
  radius: number;
  /** Height of the head above the tie in voxels. */
  stem: number;
  colors: FlowerColor[];
}

const p = (
  base: string,
  dark: string,
  light: string,
  deep: string,
  center: string,
  centerDark: string,
): BloomPalette => ({ base, dark, light, deep, center, centerDark });

export const FLOWERS: Record<SpeciesId, FlowerDef> = {
  rosa: {
    id: 'rosa',
    name: 'Rosa',
    plural: 'Rosas',
    sign: 'Rosas',
    blurb: 'Terciopelo clásico, con espinas y todo.',
    accent: '#e07489',
    radius: 5.6,
    stem: 15,
    colors: [
      { id: 'roja', name: 'Roja', palette: p('#d64f63', '#a62b45', '#f28b9a', '#7e1f37', '#f2c879', '#c29345') },
      { id: 'rosa', name: 'Rosa', palette: p('#f0a8ba', '#d1788f', '#ffd6df', '#a95a71', '#f5d590', '#cda95f') },
      { id: 'blanca', name: 'Blanca', palette: p('#f4ebda', '#d7c8ac', '#fffaf0', '#b7a584', '#e9ce91', '#bca263') },
      { id: 'amarilla', name: 'Amarilla', palette: p('#f6cd66', '#d8a43c', '#ffe8a1', '#a87a2b', '#d9a53b', '#a27425') },
      { id: 'lila', name: 'Lila', palette: p('#c5a7db', '#9675b2', '#e8d6f3', '#755492', '#f0dca0', '#c0a96e') },
    ],
  },
  hortensia: {
    id: 'hortensia',
    name: 'Hortensia',
    plural: 'Hortensias',
    sign: 'Hortensias',
    blurb: 'Nubes de flores diminutas que cambian de humor.',
    accent: '#8ea7e4',
    radius: 6.4,
    stem: 15,
    colors: [
      { id: 'azul', name: 'Azul', palette: p('#8da7e5', '#627dc0', '#c3d3f9', '#4a619f', '#f2e5b8', '#c6b078') },
      { id: 'lila', name: 'Lila', palette: p('#b49bd8', '#8b73b0', '#dfd0f1', '#6d548f', '#f0dfb0', '#c0a978') },
      { id: 'rosa', name: 'Rosa', palette: p('#ecaec7', '#c987a2', '#ffdbe6', '#a3657d', '#f6e1b5', '#c9ab7b') },
      { id: 'blanca', name: 'Blanca', palette: p('#f2e9d9', '#d2c5ac', '#fffaf0', '#b0a184', '#f0d98e', '#c4a75c') },
      { id: 'violeta', name: 'Violeta', palette: p('#9b8ad0', '#7464a6', '#c8bceb', '#584b82', '#f4dfa2', '#c8ab68') },
    ],
  },
  gerbera: {
    id: 'gerbera',
    name: 'Gerbera',
    plural: 'Gerberas',
    sign: 'Gerberas',
    blurb: 'Alegres, imposibles de ignorar.',
    accent: '#ff8b70',
    radius: 6.4,
    stem: 16,
    colors: [
      { id: 'coral', name: 'Coral', palette: p('#ff8a6f', '#dd5a4d', '#ffc1a8', '#b53f40', '#f4c74f', '#b8892c') },
      { id: 'rosa', name: 'Rosa', palette: p('#f78ebc', '#d16190', '#ffc6dc', '#a6426e', '#f3cf62', '#bd9936') },
      { id: 'amarilla', name: 'Amarilla', palette: p('#f9cd58', '#d8a332', '#ffe58e', '#ab7922', '#b3712f', '#7e4c1d') },
      { id: 'roja', name: 'Roja', palette: p('#df4b5c', '#b42c3f', '#f58b91', '#861f32', '#f1c44f', '#b78a2b') },
      { id: 'lila', name: 'Lila', palette: p('#c1a0df', '#9473b5', '#e7d4f7', '#73558e', '#f4d680', '#c3a44f') },
    ],
  },
  peonia: {
    id: 'peonia',
    name: 'Peonía',
    plural: 'Peonías',
    sign: 'Peonías',
    blurb: 'Exageradas, románticas y un poquito dramáticas.',
    accent: '#f1a7bd',
    radius: 7,
    stem: 14,
    colors: [
      { id: 'rosa', name: 'Rosa', palette: p('#f4aec3', '#d584a0', '#ffe0e8', '#b86480', '#f5d591', '#c6a35c') },
      { id: 'blanca', name: 'Blanca', palette: p('#f6ecdb', '#d8c9ad', '#fffaf1', '#b8a786', '#ebcf90', '#bda05e') },
      { id: 'coral', name: 'Coral', palette: p('#f69d8a', '#d37768', '#ffcabb', '#aa5952', '#f4d48f', '#c5a35f') },
      { id: 'lila', name: 'Lila', palette: p('#ceb0e2', '#a383bb', '#eddff7', '#806191', '#f0dca1', '#c1aa6e') },
      { id: 'fucsia', name: 'Fucsia', palette: p('#e681ad', '#bd5c88', '#ffb7d3', '#91416a', '#f5d381', '#c5a452') },
    ],
  },
  lavanda: {
    id: 'lavanda',
    name: 'Lavanda',
    plural: 'Lavanda',
    sign: 'Lavanda',
    blurb: 'Huele a verano y a sábanas recién tendidas.',
    accent: '#a58bd7',
    radius: 3.2,
    stem: 20,
    colors: [
      { id: 'lavanda', name: 'Lavanda', palette: p('#a68cd7', '#7b62ae', '#cfbdf0', '#5f4a8a', '#e9d7a5', '#bdaa76') },
      { id: 'violeta', name: 'Violeta', palette: p('#846cc0', '#604a97', '#b2a0e0', '#493676', '#e5d29e', '#b6a16a') },
      { id: 'blanca', name: 'Blanca', palette: p('#e9dfcd', '#c8bba3', '#fff8e9', '#a99b80', '#d9c895', '#aa985f') },
    ],
  },
  girasol: {
    id: 'girasol',
    name: 'Girasol',
    plural: 'Girasoles',
    sign: 'Girasoles',
    blurb: 'Pequeños soles con tallo, para días grises.',
    accent: '#f4c447',
    radius: 7.9,
    stem: 19,
    colors: [
      { id: 'clasico', name: 'Clásico', palette: p('#f7c847', '#d99c1e', '#ffe28b', '#b07a12', '#5c3823', '#382114') },
      { id: 'miel', name: 'Miel', palette: p('#eea83e', '#c27c22', '#ffc972', '#98601a', '#4d2c1b', '#2f1a10') },
      { id: 'otono', name: 'Otoño', palette: p('#dd8a3d', '#b4642b', '#f6b56f', '#8a4b22', '#4a2b1a', '#2c190e') },
    ],
  },
  crisantemo: {
    id: 'crisantemo',
    name: 'Crisantemo',
    plural: 'Crisantemos',
    sign: 'Crisantemos',
    blurb: 'Mil pétalos que parecen una pequeña explosión.',
    accent: '#d34f5c',
    radius: 5.7,
    stem: 16,
    colors: [
      { id: 'rojo', name: 'Rojo', palette: p('#cc4755', '#9c2b3c', '#f08990', '#74202f', '#efc14c', '#b98a25') },
      { id: 'dorado', name: 'Dorado', palette: p('#eeb543', '#c28d26', '#ffd77a', '#96671a', '#7a4b24', '#4f2d15') },
      { id: 'blanco', name: 'Blanco', palette: p('#f3ead7', '#d2c5ab', '#fffaef', '#b2a488', '#e9c663', '#b6973a') },
      { id: 'rosa', name: 'Rosa', palette: p('#eaa4ba', '#c77c95', '#ffd5e0', '#a25873', '#eec64f', '#b7912c') },
      { id: 'lila', name: 'Lila', palette: p('#b79bd8', '#8b70ae', '#dfcef3', '#6c518e', '#efce62', '#bd9a32') },
    ],
  },
  margarita: {
    id: 'margarita',
    name: 'Margarita',
    plural: 'Margaritas',
    sign: 'Margaritas',
    blurb: 'La flor que siempre dice que sí.',
    accent: '#f3eee2',
    radius: 4.9,
    stem: 17,
    colors: [
      { id: 'blanca', name: 'Blanca', palette: p('#f6f0e2', '#d6cab6', '#fffdf7', '#b8ab95', '#f2c64d', '#c69a2d') },
      { id: 'rosa', name: 'Rosa', palette: p('#f4c0cf', '#d594a9', '#ffe9f0', '#b3758c', '#f2c64d', '#c69a2d') },
      { id: 'amarilla', name: 'Amarilla', palette: p('#f6d878', '#d8b24b', '#fff0b6', '#b9902f', '#e3a43a', '#b0781f') },
    ],
  },
  tulipan: {
    id: 'tulipan',
    name: 'Tulipán',
    plural: 'Tulipanes',
    sign: 'Tulipanes',
    blurb: 'Elegancia sencilla, sin pedir perdón.',
    accent: '#d64a54',
    radius: 3.6,
    stem: 18,
    colors: [
      { id: 'rojo', name: 'Rojo', palette: p('#d64a54', '#a83041', '#f28387', '#7d2233', '#5c1f2b', '#3f121b') },
      { id: 'amarillo', name: 'Amarillo', palette: p('#f3c64e', '#d3a32e', '#ffe38c', '#aa7b1e', '#b37f2b', '#7d551a') },
      { id: 'rosa', name: 'Rosa', palette: p('#efa8c0', '#d17e9c', '#ffd9e5', '#a95e7d', '#d4a73d', '#a87f28') },
      { id: 'blanco', name: 'Blanco', palette: p('#f6eddd', '#d7cab2', '#fffbf2', '#b6a889', '#e9cf8b', '#bda25b') },
      { id: 'morado', name: 'Morado', palette: p('#987bc3', '#7259a0', '#c6b0e2', '#553f7b', '#d9b45b', '#a88534') },
    ],
  },
};

export const FLOWER_ORDER: SpeciesId[] = [
  'rosa',
  'hortensia',
  'gerbera',
  'peonia',
  'lavanda',
  'girasol',
  'crisantemo',
  'margarita',
  'tulipan',
];

function pickColor(species: SpeciesId, id: string): FlowerColor {
  const def = FLOWERS[species];
  return def.colors.find((c) => c.id === id) ?? def.colors[0];
}

export function bloomPalette(species: SpeciesId, colorId: string): BloomPalette {
  return pickColor(species, colorId).palette;
}

export function colorName(species: SpeciesId, colorId: string): string {
  return pickColor(species, colorId).name;
}

/** Positions of the nine interactive displays inside the shop. */
export interface ShopDisplayDef {
  species: SpeciesId;
  side: 'left' | 'right';
  z: number;
  paletteIds: string[];
}

export const SHOP_DISPLAYS: ShopDisplayDef[] = [
  { species: 'rosa', side: 'left', z: 6.3, paletteIds: ['roja', 'rosa', 'blanca', 'amarilla', 'roja'] },
  { species: 'peonia', side: 'left', z: 2.9, paletteIds: ['rosa', 'blanca', 'coral', 'lila'] },
  { species: 'lavanda', side: 'left', z: -0.5, paletteIds: ['lavanda', 'violeta', 'blanca', 'lavanda', 'violeta'] },
  { species: 'girasol', side: 'left', z: -3.9, paletteIds: ['clasico', 'miel', 'clasico'] },
  { species: 'margarita', side: 'left', z: -7.3, paletteIds: ['blanca', 'rosa', 'blanca', 'amarilla', 'blanca'] },
  { species: 'hortensia', side: 'right', z: 6.3, paletteIds: ['azul', 'lila', 'rosa', 'azul', 'blanca'] },
  { species: 'gerbera', side: 'right', z: 2.9, paletteIds: ['coral', 'rosa', 'amarilla', 'roja'] },
  { species: 'tulipan', side: 'right', z: -0.5, paletteIds: ['rojo', 'amarillo', 'rosa', 'blanco', 'morado'] },
  { species: 'crisantemo', side: 'right', z: -3.9, paletteIds: ['rojo', 'dorado', 'blanco', 'rosa'] },
];
