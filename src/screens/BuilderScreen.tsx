import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Brand, StepRail } from '../components/Brand';
import { SceneError, StageLoader } from '../components/SceneStage';
import { ARRANGEMENTS, getArrangement } from '../data/arrangements';
import {
  ALL_RIBBONS,
  ALL_WRAPS,
  RIBBONS,
  WRAPS,
  getRibbon,
  getWrap,
  type RibbonOption,
  type WrapOption,
} from '../data/palettes';
import { useDelayedReady } from '../hooks/useDelayedReady';
import { BouquetScene } from '../scenes/BouquetScene';
import type { ArrangementId, FlowerItem } from '../types';
import { EMPTY_DEDICATION } from '../types';

interface BuilderScreenProps {
  flowers: FlowerItem[];
  wrap: string;
  ribbon: string;
  arrangement: ArrangementId;
  onWrap: (id: string) => void;
  onRibbon: (id: string) => void;
  onArrangement: (id: ArrangementId) => void;
  onBack: () => void;
  onContinue: () => void;
}

function ArrangementGlyph({ id }: { id: ArrangementId }) {
  const blooms: Record<ArrangementId, Array<[number, number, number]>> = {
    clasico: [[12, 6, 3], [8, 10, 3.2], [16, 10, 3.2], [10, 14, 2.6], [14, 14, 2.6]],
    vertical: [[12, 4, 2.6], [9, 9, 2.8], [15, 11, 2.4], [10, 15, 2.8], [13, 17, 2.2]],
    salvaje: [[7, 6, 2.6], [15, 5, 2.4], [10, 11, 3], [18, 12, 2.2], [6, 15, 2.4], [14, 16, 2.8]],
    jardin: [[5, 12, 2.4], [9, 8, 2.6], [13, 9, 3], [18, 12, 2.4], [15, 15, 2.2], [8, 15, 2.8]],
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {blooms[id].map(([cx, cy, r], index) => (
        <circle key={index} cx={cx} cy={cy} r={r} fill="currentColor" opacity={0.92} />
      ))}
      <path d="M12 16v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export function BuilderScreen({
  flowers,
  wrap,
  ribbon,
  arrangement,
  onWrap,
  onRibbon,
  onArrangement,
  onBack,
  onContinue,
}: BuilderScreenProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<BouquetScene | null>(null);
  const initialWrap = useRef(wrap);
  const initialRibbon = useRef(ribbon);
  const initialArrangement = useRef(arrangement);
  const [ready, markReady] = useDelayedReady(360);
  const [error, setError] = useState<string | null>(null);
  const [moreColors, setMoreColors] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let scene: BouquetScene | null = null;
    try {
      scene = new BouquetScene(
        host,
        { flowers, wrap, ribbon, arrangement, dedication: { ...EMPTY_DEDICATION } },
        { onReady: markReady },
      );
      sceneRef.current = scene;
    } catch (cause) {
      console.error(cause);
      setError(
        'No hemos podido montar la mesa de trabajo en 3D. Comprueba que WebGL está activo y vuelve a intentarlo.',
      );
      markReady();
    }
    return () => {
      scene?.dispose();
      sceneRef.current = null;
    };
    // The scene is mounted once; choices are applied through setWrap/setRibbon.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (wrap === initialWrap.current) return;
    initialWrap.current = wrap;
    sceneRef.current?.setWrap(wrap);
  }, [wrap]);

  useEffect(() => {
    if (ribbon === initialRibbon.current) return;
    initialRibbon.current = ribbon;
    sceneRef.current?.setRibbon(ribbon);
  }, [ribbon]);

  useEffect(() => {
    if (arrangement === initialArrangement.current) return;
    initialArrangement.current = arrangement;
    sceneRef.current?.setArrangement(arrangement);
  }, [arrangement]);

  const wrapOptions: WrapOption[] = moreColors ? ALL_WRAPS : WRAPS;
  const ribbonOptions: RibbonOption[] = moreColors ? ALL_RIBBONS : RIBBONS;
  const visibleWraps = wrapOptions.some((option) => option.id === wrap)
    ? wrapOptions
    : [...wrapOptions, getWrap(wrap)];
  const visibleRibbons = ribbonOptions.some((option) => option.id === ribbon)
    ? ribbonOptions
    : [...ribbonOptions, getRibbon(ribbon)];
  const varieties = new Set(flowers.map((flower) => flower.species)).size;
  const selectedWrap = getWrap(wrap);
  const selectedRibbon = getRibbon(ribbon);
  const selectedArrangement = getArrangement(arrangement);

  return (
    <div className="screen screen--builder">
      <div ref={hostRef} className="builder__scene" />
      <div className="builder__vignette" aria-hidden="true" />
      <div className="builder__grain" aria-hidden="true" />

      <div className="shape-picker" aria-label="Elegir la forma del ramo">
        <span className="shape-picker__label">La forma</span>
        {ARRANGEMENTS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`shape-option ${option.id === arrangement ? 'is-selected' : ''}`}
            onClick={() => onArrangement(option.id)}
            aria-pressed={option.id === arrangement}
            title={`${option.name}: ${option.note}`}
          >
            <ArrangementGlyph id={option.id} />
            <span>{option.short}</span>
          </button>
        ))}
      </div>

      <header className="builder__top">
        <Brand compact />
        <StepRail current={2} />
        <div className="builder__top-meta">
          <span className="builder__count">{flowers.length} tallos</span>
          <span className="builder__varieties">{varieties} variedades</span>
        </div>
      </header>

      <aside className="designer-panel designer-panel--wrap" aria-label="Elegir el papel del ramo">
        <header className="designer-panel__head">
          <span className="eyebrow">El papel</span>
          <strong>{selectedWrap.name}</strong>
        </header>
        <div className="swatch-scroll">
          {visibleWraps.map((option) => (
            <button
              key={option.id}
              className={`swatch swatch--wrap ${option.id === wrap ? 'is-selected' : ''}`}
              onClick={() => onWrap(option.id)}
              aria-pressed={option.id === wrap}
              title={`Papel ${option.name}`}
            >
              <span
                className="swatch__chip swatch__chip--wrap"
                style={
                  {
                    '--paper-base': option.base,
                    '--paper-light': option.light,
                    '--paper-shade': option.shade,
                    '--paper-tissue': option.tissue,
                  } as CSSProperties
                }
              >
                <span className="wrap-fold" aria-hidden="true" />
              </span>
              <span className="swatch__name">{option.name}</span>
            </button>
          ))}
        </div>
        <p className="designer-panel__foot">Papel de seda, doblado a mano.</p>
      </aside>

      <aside className="designer-panel designer-panel--ribbon" aria-label="Elegir el lazo del ramo">
        <header className="designer-panel__head">
          <span className="eyebrow">El lazo</span>
          <strong>{selectedRibbon.name}</strong>
        </header>
        <div className="swatch-scroll">
          {visibleRibbons.map((option) => (
            <button
              key={option.id}
              className={`swatch swatch--ribbon ${option.id === ribbon ? 'is-selected' : ''}`}
              onClick={() => onRibbon(option.id)}
              aria-pressed={option.id === ribbon}
              title={`Lazo ${option.name}`}
            >
              <span
                className="swatch__chip swatch__chip--ribbon"
                style={
                  {
                    '--ribbon-base': option.base,
                    '--ribbon-light': option.light,
                    '--ribbon-shade': option.shade,
                  } as CSSProperties
                }
              >
                <span className="ribbon-mini__loop" aria-hidden="true" />
                <span className="ribbon-mini__loop ribbon-mini__loop--right" aria-hidden="true" />
                <span className="ribbon-mini__knot" aria-hidden="true" />
              </span>
              <span className="swatch__name">{option.name}</span>
            </button>
          ))}
        </div>
        <p className="designer-panel__foot">Lazos de raso y algún brillo.</p>
      </aside>

      <p className="builder__caption">
        <span className="builder__caption-line" aria-hidden="true" />
        Arrastra para girar el ramo · rueda para acercar
        <span className="builder__caption-line" aria-hidden="true" />
      </p>

      <footer className="builder__foot">
        <button className="button button--ghost builder__back" onClick={onBack}>
          <span aria-hidden="true">←</span>
          Volver a la tienda
        </button>

        <div className="builder__composition">
          <span>
            {flowers.length === 0
              ? 'Tu ramo espera flores'
              : `${flowers.length} tallos, ${varieties} ${varieties === 1 ? 'variedad' : 'variedades'}`}
          </span>
          <small>{selectedArrangement.name} · la composición sigue tus flores</small>
        </div>

        <button
          className="button button--ghost builder__more"
          onClick={() => setMoreColors((value) => !value)}
          aria-pressed={moreColors}
        >
          {moreColors ? 'Menos colores' : 'Más colores'}
        </button>

        <button
          className="button button--primary builder__cta"
          onClick={onContinue}
          disabled={flowers.length === 0}
          title={flowers.length === 0 ? 'Elige flores en la tienda' : 'Escribir la dedicatoria'}
        >
          Armar ramo
          <span className="button__arrow" aria-hidden="true">
            →
          </span>
        </button>
      </footer>

      {error && <SceneError message={error} />}
      <StageLoader ready={ready} label="Preparando papel y lazo" />
    </div>
  );
}
