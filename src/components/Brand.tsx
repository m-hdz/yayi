import { bouquetMarkDataUrl } from '../utils/flowerIcons';

interface BrandProps {
  compact?: boolean;
  className?: string;
}

export function Brand({ compact = false, className = '' }: BrandProps) {
  return (
    <span className={`brand ${compact ? 'brand--compact' : ''} ${className}`}>
      <span className="brand__mark" aria-hidden="true">
        <img src={bouquetMarkDataUrl()} alt="" width={compact ? 26 : 34} height={compact ? 26 : 34} />
      </span>
      <span className="brand__text">
        <span className="brand__name">Lienzo Botánico</span>
        {!compact && <span className="brand__tag">flores que no se marchitan</span>}
      </span>
    </span>
  );
}

export function StepRail({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    { number: 1, label: 'Tienda' },
    { number: 2, label: 'Ramo' },
    { number: 3, label: 'Tarjeta' },
  ];
  return (
    <ol className="step-rail" aria-label={`Paso ${current} de 3`}>
      {steps.map((step) => (
        <li
          key={step.number}
          className={`step-rail__item ${step.number === current ? 'is-active' : ''} ${
            step.number < current ? 'is-done' : ''
          }`}
          aria-current={step.number === current ? 'step' : undefined}
        >
          <span className="step-rail__number">{step.number < current ? '·' : `0${step.number}`}</span>
          <span className="step-rail__label">{step.label}</span>
        </li>
      ))}
    </ol>
  );
}
