import { useEffect, useState } from 'react';
import { catIconDataUrl } from '../utils/flowerIcons';
import { Modal } from './Modal';

interface CatDialogueProps {
  open: boolean;
  flowerCount: number;
  onClose: () => void;
  onPet: () => void;
  onChuru: () => void;
  onGrumble: () => void;
}

type CatStage = 'ask' | 'accepted' | 'churu' | 'declined';

export function CatDialogue({ open, flowerCount, onClose, onPet, onChuru, onGrumble }: CatDialogueProps) {
  const [stage, setStage] = useState<CatStage>('ask');

  useEffect(() => {
    if (open) setStage('ask');
  }, [open]);

  const accept = () => setStage('accepted');
  const decline = () => {
    onGrumble();
    setStage('declined');
  };

  return (
    <Modal open={open} onClose={onClose} className="cat-modal" label="Conversación con Pistacho">
      <div className="cat-modal__portrait">
        <img src={catIconDataUrl()} alt="Retrato pixelado de Pistacho, el gato naranja de la tienda" />
        <span className="cat-modal__status">
          <span className="cat-modal__status-dot" aria-hidden="true" />
          Pistacho
        </span>
      </div>

      <div className="cat-modal__body">
        <button className="icon-button cat-modal__close" onClick={onClose} aria-label="Terminar la conversación">
          <span aria-hidden="true">×</span>
        </button>
        <p className="eyebrow">Gato guardián de las flores</p>

        {stage === 'ask' && (
          <>
            <h2 className="cat-modal__quote">
              «Si no me das churus, me como todas las flores. ¿Trato?»
            </h2>
            <p className="cat-modal__note">
              Pistacho lleva toda la mañana vigilando los crisantemos.
              {flowerCount > 0
                ? ` Y tiene ${flowerCount} tallos muy a la vista.`
                : ' Todavía no le has dado motivos.'}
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
            <h2 className="cat-modal__quote">«Trato hecho. El churu, por favor.»</h2>
            <p className="cat-modal__note">
              Pistacho se sienta con una elegancia sospechosa. Sus ojos verdes no se apartan de ti.
            </p>
            <div className="cat-modal__actions">
              <button
                className="button button--primary"
                onClick={() => {
                  onChuru();
                  setStage('churu');
                }}
              >
                Darle un churu
              </button>
              <button className="button button--ghost" onClick={onPet}>
                Acariciarlo
              </button>
            </div>
          </>
        )}

        {stage === 'churu' && (
          <>
            <h2 className="cat-modal__quote">«Mmm. Aceptable. Puedes seguir con tus flores.»</h2>
            <p className="cat-modal__note">
              Ronroneo nivel máximo. Las flores están a salvo, por ahora. Puedes acariciarlo siempre que quieras.
            </p>
            <div className="cat-modal__actions">
              <button className="button button--primary" onClick={onPet}>
                Acariciarlo
              </button>
              <button className="button button--ghost" onClick={onClose}>
                Seguir con las flores
              </button>
            </div>
          </>
        )}

        {stage === 'declined' && (
          <>
            <h2 className="cat-modal__quote">«Como quieras. Pero yo aviso: las peonías están buenísimas.»</h2>
            <p className="cat-modal__note">
              Pistacho resopla, se gira lentamente y deja la cola sobre una margarita. No parece una amenaza vacía.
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

        <p className="cat-modal__footer">Pistacho come churus virtuales. Ninguna flor fue dañada en este trato.</p>
      </div>
    </Modal>
  );
}
