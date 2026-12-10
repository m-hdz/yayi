export interface WrapOption {
  id: string;
  name: string;
  /** Main paper colour. */
  base: string;
  /** Fold / shadow colour. */
  shade: string;
  /** Lit paper colour. */
  light: string;
  /** Inner tissue peeking over the edge. */
  tissue: string;
}

export interface RibbonOption {
  id: string;
  name: string;
  base: string;
  shade: string;
  light: string;
  metallic?: boolean;
}

export const WRAPS: WrapOption[] = [
  { id: 'beige', name: 'Beige', base: '#e7d5b4', shade: '#c4ad88', light: '#f6e8cd', tissue: '#f4ecdd' },
  { id: 'rosa', name: 'Rosa pastel', base: '#efb8c8', shade: '#cf90a5', light: '#ffdee7', tissue: '#fff1f4' },
  { id: 'blanco', name: 'Blanco', base: '#f5efe2', shade: '#d5cbb8', light: '#fffaef', tissue: '#fffdf7' },
  { id: 'lavanda', name: 'Lavanda', base: '#c2aedf', shade: '#9e87c2', light: '#e4d8f6', tissue: '#f6f0ff' },
  { id: 'salvia', name: 'Verde salvia', base: '#a8b89b', shade: '#849577', light: '#d0ddc2', tissue: '#eef3e5' },
  { id: 'kraft', name: 'Marrón kraft', base: '#b48b61', shade: '#8f6943', light: '#d7b187', tissue: '#e6d6bd' },
  { id: 'lila', name: 'Lila', base: '#d8bfe8', shade: '#b296c5', light: '#f0e3fa', tissue: '#fbf5ff' },
  { id: 'rosa-fuerte', name: 'Rosa intenso', base: '#e78daa', shade: '#bf617f', light: '#ffc2d4', tissue: '#ffe8ef' },
  { id: 'azul', name: 'Azul niebla', base: '#a8bcd8', shade: '#8099b8', light: '#d6e2f1', tissue: '#f0f6ff' },
  { id: 'oro', name: 'Papel dorado', base: '#dcbc7c', shade: '#b18e51', light: '#f6dfa8', tissue: '#fff4d9' },
];

export const MORE_WRAPS: WrapOption[] = [
  { id: 'marfil', name: 'Marfil', base: '#f0e4cc', shade: '#cdbd9e', light: '#fff8e7', tissue: '#fffdf5' },
  { id: 'cereza', name: 'Cereza', base: '#c96576', shade: '#a64b5f', light: '#eba0ab', tissue: '#fbe3e6' },
  { id: 'menta', name: 'Menta', base: '#b5d3c1', shade: '#8cb09c', light: '#dff0e4', tissue: '#f1fbf4' },
  { id: 'terracota', name: 'Terracota', base: '#c5825e', shade: '#9f6245', light: '#e8ad8e', tissue: '#f7e4d8' },
  { id: 'noche', name: 'Azul noche', base: '#5a6f96', shade: '#3f5172', light: '#8ea3c6', tissue: '#dde6f4' },
  { id: 'durazno', name: 'Durazno', base: '#f4bfa0', shade: '#d19a7c', light: '#ffdfca', tissue: '#fff2e8' },
];

export const RIBBONS: RibbonOption[] = [
  { id: 'beige', name: 'Beige', base: '#e4d2b7', shade: '#bda786', light: '#f8ecd8' },
  { id: 'dorada', name: 'Dorada', base: '#e2bd70', shade: '#b8924b', light: '#f8e2a8', metallic: true },
  { id: 'rosa', name: 'Rosa', base: '#f08daa', shade: '#cf6685', light: '#ffc3d4' },
  { id: 'blanca', name: 'Blanca', base: '#f6efe2', shade: '#d2c7b3', light: '#fffbf3' },
  { id: 'lila', name: 'Lila', base: '#b39ad2', shade: '#8e74ae', light: '#ddcbf0' },
  { id: 'salvia', name: 'Salvia', base: '#9fb493', shade: '#7a906e', light: '#cdddbf' },
];

export const MORE_RIBBONS: RibbonOption[] = [
  { id: 'roja', name: 'Roja', base: '#d15864', shade: '#a83a49', light: '#f28b93' },
  { id: 'vino', name: 'Vino', base: '#8a4150', shade: '#682b39', light: '#b2707c' },
  { id: 'azul', name: 'Azul', base: '#7d98c2', shade: '#5b779e', light: '#b3c7e4' },
  { id: 'menta', name: 'Menta', base: '#a5cfb8', shade: '#7fab94', light: '#d6ecdd' },
  { id: 'chocolate', name: 'Chocolate', base: '#946a52', shade: '#704c39', light: '#bf947c' },
  { id: 'plata', name: 'Plata', base: '#cfd3d6', shade: '#a4aaae', light: '#eff2f4', metallic: true },
];

export const ALL_WRAPS = [...WRAPS, ...MORE_WRAPS];
export const ALL_RIBBONS = [...RIBBONS, ...MORE_RIBBONS];

export const DEFAULT_WRAP = 'beige';
export const DEFAULT_RIBBON = 'dorada';

export function getWrap(id: string): WrapOption {
  return ALL_WRAPS.find((w) => w.id === id) ?? WRAPS[0];
}

export function getRibbon(id: string): RibbonOption {
  return ALL_RIBBONS.find((r) => r.id === id) ?? RIBBONS[0];
}
