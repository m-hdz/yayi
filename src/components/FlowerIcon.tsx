import { flowerIconDataUrl } from '../utils/flowerIcons';
import type { SpeciesId } from '../types';

interface FlowerIconProps {
  species: SpeciesId;
  color: string;
  size?: number;
  className?: string;
}

/** A crisp 16×16 pixel portrait, painted from the same palette as the 3D flower. */
export function FlowerIcon({ species, color, size = 30, className = '' }: FlowerIconProps) {
  return (
    <img
      className={`flower-icon ${className}`}
      src={flowerIconDataUrl(species, color)}
      width={size}
      height={size}
      alt=""
      draggable={false}
      aria-hidden="true"
    />
  );
}
