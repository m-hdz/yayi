import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ToastViewport, useToasts } from './components/Toasts';
import { BuilderScreen } from './screens/BuilderScreen';
import { DedicationScreen } from './screens/DedicationScreen';
import { DeliveryScreen } from './screens/DeliveryScreen';
import { IntroScreen } from './screens/IntroScreen';
import { InvalidScreen } from './screens/InvalidScreen';
import { ShopScreen } from './screens/ShopScreen';
import { bouquetReducer, initialBouquetState, nextFlowerUid } from './state/bouquet';
import { clearHash, decodeBouquet, encodeBouquet, readHashRoute, writeDeliveryHash } from './state/link';
import { MAX_FLOWERS, type BouquetConfig, type BouquetState, type ScreenId, type SpeciesId } from './types';

interface BootState {
  screen: ScreenId;
  bouquet: BouquetState;
  isShared: boolean;
}

function stateFromConfig(config: BouquetConfig): BouquetState {
  return {
    flowers: config.flowers,
    wrap: config.wrap,
    ribbon: config.ribbon,
    arrangement: config.arrangement,
    dedication: config.dedication,
    song: config.song ?? null,
  };
}

function bootstrap(): BootState {
  const route = readHashRoute();
  if (route.kind === 'shared') {
    const config = decodeBouquet(route.payload);
    if (config) {
      return { screen: 'delivery', bouquet: stateFromConfig(config), isShared: true };
    }
    return { screen: 'invalid', bouquet: initialBouquetState, isShared: false };
  }
  if (route.kind === 'invalid') {
    return { screen: 'invalid', bouquet: initialBouquetState, isShared: false };
  }
  return { screen: 'intro', bouquet: initialBouquetState, isShared: false };
}

export default function App() {
  const [boot] = useState<BootState>(bootstrap);
  const [screen, setScreen] = useState<ScreenId>(boot.screen);
  const [isShared, setIsShared] = useState(boot.isShared);
  const [bouquet, dispatch] = useReducer(bouquetReducer, boot.bouquet);
  const { toasts, notify } = useToasts();
  const countRef = useRef(boot.bouquet.flowers.length);

  useEffect(() => {
    countRef.current = bouquet.flowers.length;
  }, [bouquet.flowers.length]);

  useEffect(() => {
    document.title =
      screen === 'delivery'
        ? `Un ramo para ${bouquet.dedication.to || 'alguien especial'} · Lienzo Botánico`
        : 'Lienzo Botánico · una floristería de píxeles que no se marchita';
  }, [screen, bouquet.dedication.to]);

  // Keeps the address bar in sync: every finished bouquet has a shareable link.
  useEffect(() => {
    if (screen === 'delivery') {
      if (!isShared) writeDeliveryHash(bouquet);
      return;
    }
    if (screen !== 'invalid') clearHash();
  }, [screen, isShared, bouquet]);

  // Live hash changes (pasted links, back/forward) should update the view.
  useEffect(() => {
    const handleHashChange = () => {
      const route = readHashRoute();
      if (route.kind === 'shared') {
        const config = decodeBouquet(route.payload);
        if (!config) {
          setIsShared(false);
          setScreen('invalid');
          return;
        }
        if (screen === 'delivery' && !isShared && route.payload === encodeBouquet(bouquet)) return;
        dispatch({ type: 'load', config });
        setIsShared(true);
        setScreen('delivery');
        return;
      }
      if (route.kind === 'invalid') {
        setIsShared(false);
        setScreen('invalid');
        return;
      }
      if (route.kind === 'none' && isShared) {
        setIsShared(false);
        setScreen('intro');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [screen, isShared, bouquet]);

  const addFlower = useCallback((species: SpeciesId, color: string): boolean => {
    if (countRef.current >= MAX_FLOWERS) return false;
    countRef.current += 1;
    dispatch({ type: 'add', species, color, uid: nextFlowerUid() });
    return true;
  }, []);

  const removeFlower = useCallback((uid: string) => {
    countRef.current = Math.max(0, countRef.current - 1);
    dispatch({ type: 'remove', uid });
  }, []);

  const clearFlowers = useCallback(() => {
    countRef.current = 0;
    dispatch({ type: 'clear' });
  }, []);

  const goShop = useCallback(() => setScreen('shop'), []);
  const goIntro = useCallback(() => setScreen('intro'), []);
  const goBuilder = useCallback(() => setScreen('builder'), []);
  const goDedication = useCallback(() => setScreen('dedication'), []);
  const goDelivery = useCallback(() => {
    setIsShared(false);
    setScreen('delivery');
  }, []);

  const resetAll = useCallback(() => {
    countRef.current = 0;
    setIsShared(false);
    dispatch({ type: 'reset' });
    setScreen('intro');
    clearHash();
  }, []);

  return (
    <div className="app">
      {screen === 'intro' && <IntroScreen flowerCount={bouquet.flowers.length} onEnter={goShop} />}

      {screen === 'shop' && (
        <ShopScreen
          flowers={bouquet.flowers}
          onAddFlower={addFlower}
          onRemoveFlower={removeFlower}
          onClear={clearFlowers}
          onBuild={goBuilder}
          onHome={goIntro}
          notify={notify}
        />
      )}

      {screen === 'builder' && (
        <BuilderScreen
          flowers={bouquet.flowers}
          wrap={bouquet.wrap}
          ribbon={bouquet.ribbon}
          arrangement={bouquet.arrangement}
          onWrap={(id) => dispatch({ type: 'wrap', id })}
          onRibbon={(id) => dispatch({ type: 'ribbon', id })}
          onArrangement={(id) => dispatch({ type: 'arrangement', id })}
          onBack={goShop}
          onContinue={goDedication}
        />
      )}

      {screen === 'dedication' && (
        <DedicationScreen
          flowers={bouquet.flowers}
          wrap={bouquet.wrap}
          ribbon={bouquet.ribbon}
          arrangement={bouquet.arrangement}
          dedication={bouquet.dedication}
          song={bouquet.song ?? null}
          onChange={(patch) => dispatch({ type: 'dedication', patch })}
          onSong={(song) => dispatch({ type: 'song', song })}
          onBack={goBuilder}
          onContinue={goDelivery}
        />
      )}

      {screen === 'delivery' && (
        <DeliveryScreen
          bouquet={bouquet}
          isShared={isShared}
          onRestart={resetAll}
          onEdit={goDedication}
          notify={notify}
        />
      )}

      {screen === 'invalid' && <InvalidScreen onStart={resetAll} />}

      <ToastViewport toasts={toasts} />
    </div>
  );
}
