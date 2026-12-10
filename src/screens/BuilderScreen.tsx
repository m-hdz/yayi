import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Brand, StepRail } from '../components/Brand';
import { SceneError, StageLoader } from '../components/SceneStage';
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
import type { FlowerItem } from '../types';
import { EMPTY_DEDICATION } from '../types';

interface BuilderScreenProps {
  flowers: FlowerItem[];
  wrap: string;
  ribbon: string;
  onWrap: (id: string) => void;
  onRibbon: (id: string) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function BuilderScreen({
  flowers,
  wrap,
  ribbon,
  onWrap,
  onRibbon,
  onBack,
  onContinue,
}: BuilderScreenProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<BouquetScene | null>(null);
  const initialWrap = useRef(wrap);
  const initialRibbon = useRef(ribbon);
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
        { flowers, wrap, ribbon, dedication: { ...EMPTY_DEDICATION } },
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

  return (
    <div className="screen screen--builder">
      <div ref={hostRef} className="builder__scene" />
      <div className="builder__vignette" aria-hidden="true" />
      <div className="builder__grain" aria-hidden="true" />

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
          <small>La composición sigue tus flores</small>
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
