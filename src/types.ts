export type SpeciesId =
  | 'rosa'
  | 'hortensia'
  | 'gerbera'
  | 'peonia'
  | 'lavanda'
  | 'girasol'
  | 'crisantemo'
  | 'margarita'
  | 'tulipan';

export type ArrangementId = 'clasico' | 'vertical' | 'salvaje' | 'jardin';

export interface BouquetSong {
  id: string;
  title: string;
  artist: string;
  preview: string;
  artwork: string;
  provider?: 'neptune' | 'itunes';
  streamId?: string;
}

export interface Dedication {
  to: string;
  message: string;
  from: string;
}

export interface FlowerItem {
  uid: string;
  species: SpeciesId;
  color: string;
}

export interface BouquetConfig {
  flowers: FlowerItem[];
  wrap: string;
  ribbon: string;
  arrangement: ArrangementId;
  dedication: Dedication;
  song?: BouquetSong | null;
}

export interface BouquetState extends BouquetConfig {}

export type ScreenId = 'intro' | 'shop' | 'builder' | 'dedication' | 'delivery' | 'invalid';

export const MAX_FLOWERS = 27;

export const EMPTY_DEDICATION: Dedication = { to: '', message: '', from: '' };

export const DEDICATION_LIMITS = {
  to: 34,
  message: 220,
  from: 34,
} as const;
