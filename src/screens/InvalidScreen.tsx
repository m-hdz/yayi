import { Brand } from '../components/Brand';
import { bouquetMarkDataUrl } from '../utils/flowerIcons';

interface InvalidScreenProps {
  onStart: () => void;
}

export function InvalidScreen({ onStart }: InvalidScreenProps) {
  return (
    <div className="screen screen--invalid">
      <div className="invalid__sky" aria-hidden="true">
        <span className="dedication__star dedication__star--1" />
        <span className="dedication__star dedication__star--2" />
        <span className="dedication__star dedication__star--3" />
        <span className="dedication__star dedication__star--4" />
      </div>
      <header className="invalid__top">
        <Brand />
      </header>
      <main className="invalid__main">
        <div className="invalid__mark">
          <img src={bouquetMarkDataUrl()} alt="" width={120} height={120} />
          <span className="invalid__petal invalid__petal--1" aria-hidden="true" />
          <span className="invalid__petal invalid__petal--2" aria-hidden="true" />
          <span className="invalid__petal invalid__petal--3" aria-hidden="true" />
        </div>
        <p className="eyebrow">Este enlace no florece</p>
        <h1>Este ramo se ha deshojado.</h1>
        <p className="invalid__copy">
          El enlace está incompleto, ha cambiado de sitio o la tarjeta no llegó a guardarse.
          No pasa nada: las flores se pueden volver a elegir.
        </p>
        <button className="button button--primary button--hero" onClick={onStart}>
          Crear mi propio ramo
          <span className="button__arrow" aria-hidden="true">
            →
          </span>
        </button>
        <p className="invalid__note">Sin cuentas, sin caducidad y sin flores marchitas.</p>
      </main>
      <footer className="invalid__foot">Lienzo Botánico · un taller de píxeles y cariño</footer>
    </div>
  );
}
