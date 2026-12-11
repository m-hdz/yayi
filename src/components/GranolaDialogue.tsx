import { useEffect, useState } from 'react';
import { granolaIconDataUrl } from '../utils/flowerIcons';
import { Modal } from './Modal';

interface GranolaDialogueProps {
  open: boolean;
  flowerCount: number;
  onClose: () => void;
  onPet: () => void;
  onTreat: () => void;
  onGrumble: () => void;
}

type GranolaStage = 'ask' | 'accepted' | 'treat' | 'declined';

export function GranolaDialogue({
  open,
  flowerCount,
  onClose,
  onPet,
  onTreat,
  onGrumble,
}: GranolaDialogueProps) {
  const [stage, setStage] = useState<GranolaStage>('ask');

  useEffect(() => {
    if (open) setStage('ask');
  }, [open]);

  const accept = () => setStage('accepted');
  const decline = () => {
    onGrumble();
    setStage('declined');
  };

  return (
    <Modal open={open} onClose={onClose} className="cat-modal" label="Conversación con Granola">
      <div className="cat-modal__portrait">
        <img src={granolaIconDataUrl()} alt="Retrato pixelado de Granola, la perrita caramel de la tienda" />
        <span className="cat-modal__status">
          <span className="cat-modal__status-dot" aria-hidden="true" />
          Granola
        </span>
      </div>

      <div className="cat-modal__body">
        <button className="icon-button cat-modal__close" onClick={onClose} aria-label="Terminar la conversación">
          <span aria-hidden="true">×</span>
        </button>
        <p className="eyebrow">Perrita guardiana de las flores</p>

        {stage === 'ask' && (
          <>
            <h2 className="cat-modal__quote">
              «Si no me das una galleta, me siento encima de las peonías. ¿Trato?»
            </h2>
            <p className="cat-modal__note">
              Granola lleva toda la tarde vigilando los crisantemos con las orejas muy atentas.
              {flowerCount > 0
                ? ` Y tiene ${flowerCount} tallos a la vista.`
                : ' Todavía no le has dado motivos para moverse.'}
            </p>
            <div className="cat-modal__actions">
              <button className="button button--primary" onClick={accept}>
                Acepto
              </button>
              <button className="button button--ghost" onClick={decline}>
                Lo pienso
              </button>
            </div>
          </>
        )}

        {stage === 'accepted' && (
          <>
            <h2 className="cat-modal__quote">«Trato hecho. La galleta, por favor.»</h2>
            <p className="cat-modal__note">
              Granola se sienta con una elegancia sospechosa. Sus ojos oscuros no se apartan de ti
              y la cola ya empieza a moverse.
            </p>
            <div className="cat-modal__actions">
              <button
                className="button button--primary"
                onClick={() => {
                  onTreat();
                  setStage('treat');
                }}
              >
                Darle una galleta
              </button>
              <button className="button button--ghost" onClick={onPet}>
                Acariciarla
              </button>
            </div>
          </>
        )}

        {stage === 'treat' && (
          <>
            <h2 className="cat-modal__quote">«Crac, crac. Aceptable. Puedes seguir con tus flores.»</h2>
            <p className="cat-modal__note">
              La cola de Granola va tan rápido que casi despega. Las flores están a salvo, por ahora.
              Puedes acariciarla siempre que quieras.
            </p>
            <div className="cat-modal__actions">
              <button className="button button--primary" onClick={onPet}>
                Acariciarla
              </button>
              <button className="button button--ghost" onClick={onClose}>
                Seguir con las flores
              </button>
            </div>
          </>
        )}

        {stage === 'declined' && (
          <>
            <h2 className="cat-modal__quote">«Como quieras. Pero que conste que las margaritas huelen a galleta.»</h2>
            <p className="cat-modal__note">
              Granola resopla, inclina la cabeza y deja una pata sobre una peonía. No parece una
              amenaza vacía.
            </p>
            <div className="cat-modal__actions">
              <button className="button button--primary" onClick={accept}>
                Mejor acepto
              </button>
              <button className="button button--ghost" onClick={onClose}>
                Seguir con las flores
              </button>
            </div>
          </>
        )}

        <p className="cat-modal__footer">
          Granola come galletas virtuales. Ninguna flor fue aplastada en este trato.
        </p>
      </div>
    </Modal>
  );
}
