import { useEffect, useRef, useState } from 'react';
import { Brand } from '../components/Brand';
import { SceneError, StageLoader } from '../components/SceneStage';
import { useDelayedReady } from '../hooks/useDelayedReady';
import { IntroScene } from '../scenes/IntroScene';

interface IntroScreenProps {
  flowerCount: number;
  onEnter: () => void;
}

export function IntroScreen({ flowerCount, onEnter }: IntroScreenProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, markReady] = useDelayedReady(420);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let scene: IntroScene | null = null;
    try {
      scene = new IntroScene(host, {
        onBouquetClick: onEnter,
        onReady: markReady,
      });
    } catch (cause) {
      console.error(cause);
      setError('Tu navegador o tarjeta gráfica no han podido abrir el invernadero 3D. Prueba con otro navegador o activa la aceleración por hardware.');
      markReady();
    }
    return () => {
      scene?.dispose();
    };
  }, [onEnter, markReady]);

  return (
    <div className="screen screen--intro">
      <div ref={hostRef} className="intro__scene" />
      <div className="intro__glow" aria-hidden="true" />
      <div className="intro__vignette" aria-hidden="true" />
      <div className="intro__grain" aria-hidden="true" />

      <div className="intro__ui">
        <header className="intro__top">
          <Brand />
          <p className="intro__edition">
            <span>Edición nocturna</span>
            <span className="intro__edition-dot" aria-hidden="true" />
            <span>Hecho de píxeles</span>
          </p>
        </header>

        <div className="intro__hero">
          <p className="eyebrow eyebrow--warm">Una floristería que solo abre de noche</p>
          <h1 className="intro__title">
            <span>Lienzo</span>
            <span className="intro__title-accent">Botánico</span>
          </h1>
          <p className="intro__lede">
            Elige tus flores, envuelve un ramo y escríbele algo a quien quieras.
            <span> Aquí nada se marchita.</span>
          </p>
        </div>

        <div className="intro__bottom">
          <div className="intro__actions">
            <button className="button button--primary button--hero" onClick={onEnter}>
              {flowerCount > 0 ? 'Continuar con mi ramo' : 'Entrar a la tienda'}
              <span className="button__arrow" aria-hidden="true">
                →
              </span>
            </button>
            <p className="intro__micro">
              <span className="intro__hand" aria-hidden="true">
                ↑
              </span>
              Toca el ramo o entra a explorar
            </p>
          </div>

          <ol className="intro__steps" aria-label="Cómo funciona">
            <li>
              <span className="intro__step-number">01</span>
              <span>
                <strong>Elige</strong>
                <small>9 variedades de flores</small>
              </span>
            </li>
            <li>
              <span className="intro__step-number">02</span>
              <span>
                <strong>Compón</strong>
                <small>papel, lazo y 27 tallos</small>
              </span>
            </li>
            <li>
              <span className="intro__step-number">03</span>
              <span>
                <strong>Dedica</strong>
                <small>un enlace con tu tarjeta</small>
              </span>
            </li>
          </ol>
        </div>
      </div>

      {error && <SceneError message={error} />}
      <StageLoader ready={ready} label="Atando el primer ramo" />
    </div>
  );
}
