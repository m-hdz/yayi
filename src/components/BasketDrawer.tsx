import { useMemo, useState } from 'react';
import { FLOWERS, colorName } from '../data/flowers';
import type { FlowerItem } from '../types';
import { MAX_FLOWERS } from '../types';
import { bouquetMarkDataUrl } from '../utils/flowerIcons';
import { FlowerIcon } from './FlowerIcon';
import { Modal } from './Modal';

interface BasketDrawerProps {
  open: boolean;
  flowers: FlowerItem[];
  onClose: () => void;
  onRemove: (uid: string) => void;
  onClear: () => void;
  onBuild: () => void;
}

interface FlowerGroup {
  key: string;
  species: FlowerItem['species'];
  color: string;
  uids: string[];
}

export function BasketDrawer({ open, flowers, onClose, onRemove, onClear, onBuild }: BasketDrawerProps) {
  const [confirming, setConfirming] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, FlowerGroup>();
    for (const flower of flowers) {
      const key = `${flower.species}:${flower.color}`;
      const existing = map.get(key);
      if (existing) existing.uids.push(flower.uid);
      else map.set(key, { key, species: flower.species, color: flower.color, uids: [flower.uid] });
    }
    return Array.from(map.values());
  }, [flowers]);

  const count = flowers.length;
  const varieties = new Set(flowers.map((flower) => flower.species)).size;

  return (
    <Modal open={open} onClose={onClose} className="basket" label="Tu canasta de flores">
      <header className="basket__head">
        <div>
          <p className="eyebrow">Cosecha del día</p>
          <h2>Tu canasta</h2>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Cerrar la canasta">
          <span aria-hidden="true">×</span>
        </button>
      </header>

      <div className="basket__stats">
        <span>
          <strong>{count}</strong> / {MAX_FLOWERS} tallos
        </span>
        <span className="dot" aria-hidden="true" />
        <span>
          <strong>{varieties}</strong> variedades
        </span>
      </div>

      {count === 0 ? (
        <div className="basket__empty">
          <img src={bouquetMarkDataUrl()} alt="" className="basket__mark" width={96} height={96} />
          <h3>La canasta está vacía</h3>
          <p>Pasea por la tienda y toca las flores que te gusten. Cada una se guarda aquí.</p>
          <button className="button button--ghost" onClick={onClose}>
            Volver a la tienda
          </button>
        </div>
      ) : (
        <div className="basket__list" role="list">
          {groups.map((group) => {
            const def = FLOWERS[group.species];
            const name = `${def.name} ${colorName(group.species, group.color).toLowerCase()}`;
            return (
              <div className="basket__item" role="listitem" key={group.key}>
                <span className="basket__icon">
                  <FlowerIcon species={group.species} color={group.color} size={34} />
                </span>
                <span className="basket__meta">
                  <strong>{name}</strong>
                  <small>{group.uids.length === 1 ? '1 tallo' : `${group.uids.length} tallos`}</small>
                </span>
                {group.uids.length > 1 && <span className="basket__count">×{group.uids.length}</span>}
                <button
                  className="basket__remove"
                  onClick={() => onRemove(group.uids[group.uids.length - 1])}
                  aria-label={`Quitar una ${name} de la canasta`}
                  title={`Quitar una ${name}`}
                >
                  <span aria-hidden="true">−</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {confirming && count > 0 && (
        <div className="basket__confirm" role="alert">
          <p>¿Vaciar la canasta? Se perderán los {count} tallos elegidos.</p>
          <div className="basket__confirm-actions">
            <button
              className="button button--danger button--small"
              onClick={() => {
                onClear();
                setConfirming(false);
              }}
            >
              Sí, vaciar
            </button>
            <button className="button button--ghost button--small" onClick={() => setConfirming(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <footer className="basket__foot">
        <button
          className="button button--quiet"
          onClick={() => setConfirming(true)}
          disabled={count === 0 || confirming}
        >
          Vaciar canasta
        </button>
        <button
          className="button button--primary"
          onClick={onBuild}
          disabled={count === 0}
        >
          Armar ramo
          <span className="button__badge">{count}</span>
        </button>
      </footer>
    </Modal>
  );
}
