import type { ArrangementId } from '../types';

export interface ArrangementOption {
  id: ArrangementId;
  name: string;
  short: string;
  note: string;
}

export const ARRANGEMENTS: ArrangementOption[] = [
  { id: 'clasico', name: 'Posy clásico', short: 'Clásico', note: 'Redondo y tupido' },
  { id: 'vertical', name: 'Ramo vertical', short: 'Vertical', note: 'Alto y elegante' },
  { id: 'salvaje', name: 'Ramo salvaje', short: 'Salvaje', note: 'Suelto y asimétrico' },
  { id: 'jardin', name: 'Jardinera', short: 'Jardín', note: 'Bajo y generoso' },
];

export const DEFAULT_ARRANGEMENT: ArrangementId = 'clasico';

export function getArrangement(id: string | undefined | null): ArrangementOption {
  return ARRANGEMENTS.find((option) => option.id === id) ?? ARRANGEMENTS[0];
}
