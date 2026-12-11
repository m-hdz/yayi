import { useRef, useState, type FormEvent } from 'react';
import { Brand, StepRail } from '../components/Brand';
import { FlowerIcon } from '../components/FlowerIcon';
import { SongPicker } from '../components/SongPicker';
import { getArrangement } from '../data/arrangements';
import { getRibbon, getWrap } from '../data/palettes';
import type { ArrangementId, BouquetSong, Dedication, FlowerItem } from '../types';
import { DEDICATION_LIMITS, EMPTY_DEDICATION } from '../types';

interface DedicationScreenProps {
  flowers: FlowerItem[];
  wrap: string;
  ribbon: string;
  arrangement: ArrangementId;
  dedication: Dedication;
  song: BouquetSong | null;
  onChange: (patch: Partial<Dedication>) => void;
  onSong: (song: BouquetSong | null) => void;
  onBack: () => void;
  onContinue: () => void;
}

const SUGGESTIONS = [
  { label: 'Un te quiero con tallos', text: 'Un ramo para recordarte lo mucho que te quiero.' },
  { label: 'Para días grises', text: 'Para los días grises: aquí tienes un poco de color.' },
  { label: 'Porque sí', text: 'Porque contigo hasta un martes cualquiera florece.' },
];

export function DedicationScreen({
  flowers,
  wrap,
  ribbon,
  arrangement,
  dedication,
  song,
  onChange,
  onSong,
  onBack,
  onContinue,
}: DedicationScreenProps) {
  const [error, setError] = useState('');
  const toRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const selectedWrap = getWrap(wrap);
  const selectedRibbon = getRibbon(ribbon);
  const selectedArrangement = getArrangement(arrangement);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const to = dedication.to.trim();
    const message = dedication.message.trim();
    if (!to) {
      setError('Ponle un nombre a quien va dirigido el ramo.');
      toRef.current?.focus();
      return;
    }
    if (!message) {
      setError('Escribe unas palabras. Es la parte que se queda para siempre.');
      messageRef.current?.focus();
      return;
    }
    setError('');
    onChange({ to, message, from: dedication.from.trim() });
    onContinue();
  };

  const previewFlowers = flowers.slice(0, 19);

  return (
    <div className="screen screen--dedication">
      <div className="dedication__sky" aria-hidden="true">
        <span className="dedication__star dedication__star--1" />
        <span className="dedication__star dedication__star--2" />
        <span className="dedication__star dedication__star--3" />
        <span className="dedication__star dedication__star--4" />
        <span className="dedication__star dedication__star--5" />
        <span className="dedication__moon" />
      </div>

      <form className="dedication" onSubmit={submit} noValidate>
        <header className="dedication__top">
          <Brand compact />
          <StepRail current={3} />
          <span className="dedication__top-meta">
            {flowers.length} tallos · {selectedArrangement.short}
          </span>
        </header>

        <main className="dedication__main">
          <section className="dedication__aside">
            <p className="eyebrow eyebrow--warm">Paso final · la tarjeta</p>
            <h1 className="dedication__title">
              Ponle palabras
              <span>al ramo.</span>
            </h1>
            <p className="dedication__intro">
              Una tarjeta de papel crema, escrita a mano. Viajará con tu ramo en un enlace
              que no se marchita.
            </p>

            <div className="mini-bouquet" aria-hidden="true">
              <div className="mini-bouquet__halo" />
              <div
                className="mini-bouquet__wrap"
                style={{ backgroundColor: selectedWrap.base, borderColor: selectedWrap.shade }}
              >
                <span className="mini-bouquet__tissue" style={{ backgroundColor: selectedWrap.tissue }} />
              </div>
              <div className="mini-bouquet__heads">
                {previewFlowers.map((flower, index) => {
                  const total = previewFlowers.length;
                  const spread = total === 1 ? 0 : -70 + (index / (total - 1)) * 140;
                  const angle = (spread * Math.PI) / 180;
                  const radius = 92 + (index % 3) * 9;
                  const x = Math.sin(angle) * radius;
                  const y = -Math.cos(angle) * radius * 0.78;
                  return (
                    <span
                      key={flower.uid}
                      className="mini-bouquet__head"
                      style={{
                        left: `calc(50% + ${x}px)`,
                        top: `calc(57% + ${y}px)`,
                        transform: `translate(-50%, -50%) rotate(${spread * 0.22}deg)`,
                        zIndex: index + 1,
                      }}
                    >
                      <FlowerIcon species={flower.species} color={flower.color} size={38} />
                    </span>
                  );
                })}
              </div>
              <span
                className="mini-bouquet__ribbon"
                style={{ backgroundColor: selectedRibbon.base, borderColor: selectedRibbon.shade }}
              />
              <span className="mini-bouquet__caption">
                {selectedArrangement.short} · {selectedWrap.name} · {selectedRibbon.name}
              </span>
            </div>

            <div className="dedication__preview">
              <span className="dedication__preview-label">Así empieza tu tarjeta</span>
              <p className="dedication__preview-to">Para {dedication.to.trim() || 'alguien especial'}</p>
              <p className="dedication__preview-message">
                {dedication.message.trim() || 'Tus palabras aparecerán aquí, escritas a mano.'}
              </p>
              {dedication.from.trim() && (
                <p className="dedication__preview-from">— {dedication.from.trim()}</p>
              )}
            </div>
          </section>

          <section className="dedication__card-wrap">
            <span className="washi washi--left" aria-hidden="true" />
            <span className="washi washi--right" aria-hidden="true" />
            <div className="paper-card">
              <header className="paper-card__head">
                <div>
                  <p className="paper-card__kicker">Dedicatoria</p>
                  <h2>Con cariño</h2>
                </div>
                <span className="paper-card__stamp" aria-hidden="true">
                  <span className="paper-card__stamp-flower">
                    {flowers[0] ? (
                      <FlowerIcon species={flowers[0].species} color={flowers[0].color} size={40} />
                    ) : null}
                  </span>
                  <small>lienzo botánico</small>
                </span>
              </header>

              <label className="paper-field">
                <span className="paper-field__label">
                  Para <em>obligatorio</em>
                </span>
                <input
                  ref={toRef}
                  value={dedication.to}
                  onChange={(event) => {
                    setError('');
                    onChange({ to: event.target.value.slice(0, DEDICATION_LIMITS.to) });
                  }}
                  maxLength={DEDICATION_LIMITS.to}
                  placeholder="Mami, Lau, toda la familia…"
                  autoComplete="off"
                  className="paper-field__input paper-field__input--to"
                />
                <span className="paper-field__count">
                  {dedication.to.length}/{DEDICATION_LIMITS.to}
                </span>
              </label>

              <label className="paper-field">
                <span className="paper-field__label">
                  Tu mensaje <em>obligatorio</em>
                </span>
                <textarea
                  ref={messageRef}
                  value={dedication.message}
                  onChange={(event) => {
                    setError('');
                    onChange({ message: event.target.value.slice(0, DEDICATION_LIMITS.message) });
                  }}
                  maxLength={DEDICATION_LIMITS.message}
                  rows={5}
                  placeholder="Escribe eso que llevas tiempo queriendo decir…"
                  className="paper-field__input paper-field__input--message"
                />
                <span className="paper-field__count">
                  {dedication.message.length}/{DEDICATION_LIMITS.message}
                </span>
              </label>

              <label className="paper-field paper-field--from">
                <span className="paper-field__label">
                  De <em>opcional</em>
                </span>
                <input
                  value={dedication.from}
                  onChange={(event) => onChange({ from: event.target.value.slice(0, DEDICATION_LIMITS.from) })}
                  maxLength={DEDICATION_LIMITS.from}
                  placeholder="Con todo mi cariño, tu nombre…"
                  autoComplete="off"
                  className="paper-field__input paper-field__input--from"
                />
              </label>

              <div className="paper-suggestions">
                <span>¿Sin ideas?</span>
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion.label}
                    type="button"
                    onClick={() => {
                      setError('');
                      onChange({ message: suggestion.text });
                    }}
                    className="paper-suggestion"
                  >
                    {suggestion.label}
                  </button>
                ))}
              </div>

              <SongPicker song={song} onChange={onSong} />

              <button
                type="button"
                className="paper-clear"
                onClick={() =>
                  onChange({ ...EMPTY_DEDICATION, to: dedication.to, from: dedication.from })
                }
              >
                Borrar mensaje
              </button>

              <footer className="paper-card__foot">
                <span>{flowers.length} tallos</span>
                <span>{selectedArrangement.short.toLowerCase()}</span>
                <span>{selectedWrap.name.toLowerCase()}</span>
                <span>{selectedRibbon.name.toLowerCase()}</span>
              </footer>
            </div>
          </section>
        </main>

        <footer className="dedication__foot">
          <button type="button" className="button button--ghost" onClick={onBack}>
            <span aria-hidden="true">←</span>
            Volver al ramo
          </button>

          <div className={`dedication__error ${error ? 'is-visible' : ''}`} role="alert" aria-live="polite">
            {error || 'Tu tarjeta se guardará junto al ramo.'}
          </div>

          <button type="submit" className="button button--primary dedication__cta">
            Ver mi regalo
            <span className="button__arrow" aria-hidden="true">
              →
            </span>
          </button>
        </footer>
      </form>
    </div>
  );
}
