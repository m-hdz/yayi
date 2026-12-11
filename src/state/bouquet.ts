import { DEFAULT_ARRANGEMENT } from '../data/arrangements';
import { DEFAULT_RIBBON, DEFAULT_WRAP } from '../data/palettes';
import { EMPTY_DEDICATION, MAX_FLOWERS, type BouquetConfig, type BouquetSong, type BouquetState, type Dedication, type FlowerItem, type SpeciesId } from '../types';

let uidCounter = 0;

export function nextFlowerUid(): string {
  uidCounter += 1;
  return `fl-${Date.now().toString(36)}-${uidCounter.toString(36)}`;
}

export const initialBouquetState: BouquetState = {
  flowers: [],
  wrap: DEFAULT_WRAP,
  ribbon: DEFAULT_RIBBON,
  arrangement: DEFAULT_ARRANGEMENT,
  dedication: { ...EMPTY_DEDICATION },
  song: null,
};

export type BouquetAction =
  | { type: 'add'; species: SpeciesId; color: string; uid: string }
  | { type: 'remove'; uid: string }
  | { type: 'clear' }
  | { type: 'wrap'; id: string }
  | { type: 'ribbon'; id: string }
  | { type: 'arrangement'; id: BouquetState['arrangement'] }
  | { type: 'dedication'; patch: Partial<Dedication> }
  | { type: 'song'; song: BouquetSong | null }
  | { type: 'load'; config: BouquetConfig }
  | { type: 'reset' };

export function bouquetReducer(state: BouquetState, action: BouquetAction): BouquetState {
  switch (action.type) {
    case 'add': {
      if (state.flowers.length >= MAX_FLOWERS) return state;
      const item: FlowerItem = { uid: action.uid, species: action.species, color: action.color };
      return { ...state, flowers: [...state.flowers, item] };
    }
    case 'remove':
      return { ...state, flowers: state.flowers.filter((flower) => flower.uid !== action.uid) };
    case 'clear':
      return { ...state, flowers: [] };
    case 'wrap':
      return { ...state, wrap: action.id };
    case 'ribbon':
      return { ...state, ribbon: action.id };
    case 'arrangement':
      return { ...state, arrangement: action.id };
    case 'dedication':
      return { ...state, dedication: { ...state.dedication, ...action.patch } };
    case 'song':
      return { ...state, song: action.song };
    case 'load':
      return {
        flowers: action.config.flowers.slice(0, MAX_FLOWERS),
        wrap: action.config.wrap,
        ribbon: action.config.ribbon,
        arrangement: action.config.arrangement,
        dedication: { ...EMPTY_DEDICATION, ...action.config.dedication },
        song: action.config.song ?? null,
      };
    case 'reset':
      return { ...initialBouquetState, dedication: { ...EMPTY_DEDICATION }, song: null };
    default:
      return state;
  }
}
