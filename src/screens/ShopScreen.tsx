import { useEffect, useRef, useState } from 'react';
import { BasketDrawer } from '../components/BasketDrawer';
import { Brand } from '../components/Brand';
import { GranolaDialogue } from '../components/GranolaDialogue';
import { Joystick } from '../components/Joystick';
import { SceneError, StageLoader } from '../components/SceneStage';
import { FlowerIcon } from '../components/FlowerIcon';
import type { ToastTone } from '../components/Toasts';
import { FLOWERS, colorName } from '../data/flowers';
import { useDelayedReady } from '../hooks/useDelayedReady';
import { ShopScene } from '../scenes/ShopScene';
import type { FlowerItem, SpeciesId } from '../types';
import { granolaIconDataUrl } from '../utils/flowerIcons';

interface ShopScreenProps {
  flowers: FlowerItem[];
  onAddFlower: (species: SpeciesId, color: string) => boolean;
  onRemoveFlower: (uid: string) => void;
  onClear: () => void;
  onBuild: () => void;
  onHome: () => void;
  notify: (message: string, tone?: ToastTone) => void;
}

export function ShopScreen({
  flowers,
  onAddFlower,
  onRemoveFlower,
  onClear,
  onBuild,
  onHome,
  notify,
}: ShopScreenProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ShopScene | null>(null);
  const live = useRef({ onAddFlower, notify });
  const [ready, markReady] = useDelayedReady(380);
  const [error, setError] = useState<string | null>(null);
  const [basketOpen, setBasketOpen] = useState(false);
  const [dogOpen, setDogOpen] = useState(false);
  const [nearDog, setNearDog] = useState(false);
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    live.current = { onAddFlower, notify };
  }, [onAddFlower, notify]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let scene: ShopScene | null = null;
    try {
      scene = new ShopScene(host, {
        onPickFlower: (species, color) => {
          const added = live.current.onAddFlower(species, color);
          if (added) {
            live.current.notify(
              `${FLOWERS[species].name} ${colorName(species, color).toLowerCase()} en la canasta`,
              'success',
            );
          } else {
            live.current.notify(
              'La canasta ya tiene 27 tallos. Arma tu ramo o quita alguna flor para seguir.',
              'error',
            );
          }
          return added;
        },
        onDogInteract: () => setDogOpen(true),
        onNearDog: setNearDog,
        onReady: markReady,
      });
      sceneRef.current = scene;
    } catch (cause) {
      console.error(cause);
      setError(
        'El taller necesita WebGL. Prueba a activar la aceleración por hardware o a abrir la página en otro navegador.',
      );
      markReady();
    }
    return () => {
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [markReady]);

  useEffect(() => {
    sceneRef.current?.setPaused(basketOpen || dogOpen);
  }, [basketOpen, dogOpen]);

  useEffect(() => {
    const query = window.matchMedia('(pointer: coarse)');
    const update = () => setIsTouch(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  const count = flowers.length;
  const recent = flowers.slice(-5);

  const handleBuild = () => {
    if (count === 0) {
      notify('Elige al menos una flor antes de armar el ramo.', 'error');
      return;
    }
    setBasketOpen(false);
    onBuild();
  };

  const pet = () => {
    sceneRef.current?.petDog();
    notify('Granola mueve la cola sin parar. Mucho.', 'success');
  };

  const treat = () => {
    sceneRef.current?.rewardDog();
    notify('Galleta entregada. Granola da un saltito de felicidad.', 'success');
  };

  return (
    <div className="screen screen--shop">
      <div ref={hostRef} className="shop__scene" />
      <div className="shop__shade" aria-hidden="true" />
      <div className="shop__grain" aria-hidden="true" />

      <header className="shop__top">
        <Brand compact />
        <div className="shop__tools">
          <span className="shop__edition">Floristería · noche abierta</span>
          <button
            className="button button--basket"
            onClick={() => setBasketOpen(true)}
            aria-label={`Abrir la canasta, ${count} tallos`}
          >
            <span className="basket-glyph" aria-hidden="true">
              <span />
            </span>
            <span className="button--basket__label">Mi canasta</span>
            <span className="basket-badge">{count}</span>
          </button>
          <button className="icon-button shop__home" onClick={onHome} aria-label="Volver al inicio">
            <span aria-hidden="true">←</span>
          </button>
        </div>
      </header>

      <div className="shop__objective">
        <p className="eyebrow">Tu ramo de esta noche</p>
        <div className="shop__objective-row">
          <strong>{count === 0 ? 'Elige tu primera flor' : `${count} de 27 tallos`}</strong>
          <span>{count === 0 ? 'La canasta está vacía' : 'Sigue explorando'}</span>
        </div>
        <div className="shop__progress" aria-hidden="true">
          <span style={{ width: `${Math.min(100, (count / 27) * 100)}%` }} />
        </div>
      </div>

      {nearDog ? (
        <button className="shop__cat-hint" onClick={() => setDogOpen(true)}>
          <img src={granolaIconDataUrl()} alt="" width={30} height={30} />
          <span>
            <strong>Granola</strong> quiere hablar contigo
          </span>
          <span className="shop__key">E</span>
        </button>
      ) : (
        <p className="shop__hint">Toca una flor para añadirla · arrastra para mirar</p>
      )}

      <div className="shop__movement">
        {isTouch ? (
          <Joystick
            onChange={(x, y) => {
              sceneRef.current?.setJoystick(x * 1.2, y * 1.2);
            }}
          />
        ) : (
          <div className="shop__keys" aria-hidden="true">
            <span className="key">W</span>
            <span className="key">A</span>
            <span className="key">S</span>
            <span className="key">D</span>
            <span className="shop__keys-label">para caminar</span>
          </div>
        )}
      </div>

      <div className="shop__bottom">
        <button className="shop__mini-basket" onClick={() => setBasketOpen(true)}>
          <span className="shop__mini-stack" aria-hidden="true">
            {recent.length === 0 ? (
              <span className="shop__mini-empty" />
            ) : (
              recent.map((flower) => (
                <FlowerIcon key={flower.uid} species={flower.species} color={flower.color} size={24} />
              ))
            )}
          </span>
          <span className="shop__mini-copy">
            <strong>{count === 0 ? 'Canasta vacía' : `${count} tallos`}</strong>
            <small>{count === 0 ? 'toca las flores' : 'ver mi canasta'}</small>
          </span>
        </button>

        <div className="shop__touch-hint">
          <span>Joystick para moverte</span>
          <span>·</span>
          <span>arrastra para mirar</span>
        </div>

        <button
          className="button button--primary shop__build"
          onClick={handleBuild}
          disabled={count === 0}
          title={count === 0 ? 'Elige al menos una flor' : 'Ir al taller de ramos'}
        >
          Armar ramo
          <span className="button__badge">{count}</span>
        </button>
      </div>

      <BasketDrawer
        open={basketOpen}
        flowers={flowers}
        onClose={() => setBasketOpen(false)}
        onRemove={onRemoveFlower}
        onClear={onClear}
        onBuild={handleBuild}
      />

      <GranolaDialogue
        open={dogOpen}
        flowerCount={count}
        onClose={() => setDogOpen(false)}
        onPet={pet}
        onTreat={treat}
        onGrumble={() => sceneRef.current?.grumbleDog()}
      />

      {error && <SceneError message={error} />}
      <StageLoader ready={ready} label="Abriendo la floristería" />
    </div>
  );
}
