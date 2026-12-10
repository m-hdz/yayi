import type { FlowerItem } from '../types';
import { EMPTY_DEDICATION } from '../types';

export const DEMO_FLOWERS: FlowerItem[] = [
  { uid: 'demo-01', species: 'girasol', color: 'clasico' },
  { uid: 'demo-02', species: 'rosa', color: 'roja' },
  { uid: 'demo-03', species: 'peonia', color: 'rosa' },
  { uid: 'demo-04', species: 'hortensia', color: 'azul' },
  { uid: 'demo-05', species: 'gerbera', color: 'coral' },
  { uid: 'demo-06', species: 'lavanda', color: 'lavanda' },
  { uid: 'demo-07', species: 'crisantemo', color: 'rojo' },
  { uid: 'demo-08', species: 'margarita', color: 'blanca' },
  { uid: 'demo-09', species: 'rosa', color: 'roja' },
  { uid: 'demo-10', species: 'peonia', color: 'coral' },
  { uid: 'demo-11', species: 'hortensia', color: 'violeta' },
  { uid: 'demo-12', species: 'gerbera', color: 'amarilla' },
  { uid: 'demo-13', species: 'lavanda', color: 'violeta' },
  { uid: 'demo-14', species: 'girasol', color: 'clasico' },
  { uid: 'demo-15', species: 'rosa', color: 'blanca' },
];

export const DEMO_WRAP = 'noche';
export const DEMO_RIBBON = 'dorada';

export const DEMO_DEDICATION = {
  ...EMPTY_DEDICATION,
  to: 'Mami',
  message: 'Para ti, que te mereces todos los formatos de flores en el mundo.',
  from: 'Con todo mi cariño',
};
