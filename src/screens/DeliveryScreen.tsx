import { useEffect, useMemo, useRef, useState } from 'react';
import { Brand } from '../components/Brand';
import { Modal } from '../components/Modal';
import { SceneError, StageLoader } from '../components/SceneStage';
import type { ToastTone } from '../components/Toasts';
import { getArrangement } from '../data/arrangements';
import { prepareSong } from '../data/music';
import { getRibbon, getWrap } from '../data/palettes';
import { useDelayedReady } from '../hooks/useDelayedReady';
import { DeliveryScene } from '../scenes/DeliveryScene';
import { buildShareUrl } from '../state/link';
import type { BouquetState } from '../types';
import { FlowerIcon } from '../components/FlowerIcon';

interface DeliveryScreenProps {
  bouquet: BouquetState;
  isShared: boolean;
  onRestart: () => void;
  onEdit: () => void;
  notify: (message: string, tone?: ToastTone) => void;
}

function legacyCopy(text: string): void {
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  area.style.pointerEvents = 'none';
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  if (!copied) throw new Error('copy failed');
}

async function writeClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall back to the legacy path, usually needed on old mobile browsers.
    }
  }
  legacyCopy(text);
}

function downloadFileName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  return `ramo-${slug || 'lienzo-botanico'}.png`;
}

export function DeliveryScreen({ bouquet, isShared, onRestart, onEdit, notify }: DeliveryScreenProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<DeliveryScene | null>(null);
  const [ready, markReady] = useDelayedReady(520);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loadingSong, setLoadingSong] = useState(false);
  const [songError, setSongError] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const shareUrl = useMemo(() => buildShareUrl(bouquet), [bouquet]);
  const dedication = bouquet.dedication;
  const to = dedication.to.trim() || 'alguien especial';
  const wrap = getWrap(bouquet.wrap);
  const ribbon = getRibbon(bouquet.ribbon);
  const arrangement = getArrangement(bouquet.arrangement);
  const song = bouquet.song ?? null;
  const shareText = `${isShared ? 'Me han regalado' : 'He creado'} un ramo en Lienzo Botánico para ${to}.`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let scene: DeliveryScene | null = null;
    try {
      scene = new DeliveryScene(host, bouquet, { onReady: markReady });
      sceneRef.current = scene;
    } catch (cause) {
      console.error(cause);
      setError(
        'El ramo existe, pero este navegador no ha podido dibujarlo en 3D. Aun así puedes leer la tarjeta y compartir el enlace.',
      );
      markReady();
    }
    return () => {
      scene?.dispose();
      sceneRef.current = null;
    };
    // The config is fixed for the lifetime of this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  const toggleSong = async () => {
    if (!song || loadingSong) return;
    setSongError('');
    try {
      let audio = audioRef.current;
      if (!audio) {
        audio = new Audio();
        audio.preload = 'none';
        audio.addEventListener('ended', () => {
          setPlaying(false);
          audio!.currentTime = 0;
        });
        audio.addEventListener('error', () => {
          setPlaying(false);
          setSongError('La canción no se pudo reproducir en este dispositivo.');
        });
        audioRef.current = audio;
      }
      if (playing) {
        audio.pause();
        setPlaying(false);
        return;
      }
      setLoadingSong(true);
      if (!audio.src || audio.dataset.songId !== song.id || audio.error) {
        const url = await prepareSong(song);
        if (!url) throw new Error('sin audio');
        audio.src = url;
        audio.dataset.songId = song.id;
      }
      await audio.play();
      setPlaying(true);
    } catch (cause) {
      console.error(cause);
      setPlaying(false);
      setSongError(
        song.provider === 'neptune'
          ? 'Esta canción vive en tu Neptune local. Inicia el servidor para escucharla aquí.'
          : 'No pudimos reproducir la canción. Prueba a abrir el enlace en otro navegador.',
      );
    } finally {
      setLoadingSong(false);
    }
  };

  const copyLink = async () => {
    try {
      await writeClipboard(shareUrl);
      setCopied(true);
      notify('Enlace copiado. Ya puedes pegarlo donde quieras.', 'success');
    } catch (cause) {
      console.error(cause);
      notify('No pudimos copiar el enlace. Puedes seleccionarlo y copiarlo a mano.', 'error');
      setShareOpen(true);
    }
  };

  const nativeShare = async () => {
    if (typeof navigator.share !== 'function') {
      setShareOpen(true);
      return;
    }
    try {
      await navigator.share({
        title: 'Lienzo Botánico',
        text: shareText,
        url: shareUrl,
      });
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') return;
      setShareOpen(true);
    }
  };

  const download = async () => {
    const scene = sceneRef.current;
    if (!scene) {
      notify('La escena 3D aún no está lista. Inténtalo en un momento.', 'error');
      return;
    }
    setDownloading(true);
    try {
      await document.fonts.ready;
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const data = scene.capture(bouquet.dedication);
      const link = document.createElement('a');
      link.href = data;
      link.download = downloadFileName(to);
      document.body.appendChild(link);
      link.click();
      link.remove();
      notify('Tu ramo se está descargando en alta resolución.', 'success');
    } catch (cause) {
      console.error(cause);
      notify('No pudimos preparar la imagen. Prueba a capturar la pantalla o recargar la página.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="screen screen--delivery">
      <div ref={hostRef} className="delivery__scene" />
      <div className="delivery__wash" aria-hidden="true" />
      <div className="delivery__grain" aria-hidden="true" />

      <header className="delivery__top">
        <Brand compact />
        <p className="delivery__top-tag">
          {isShared ? 'Te han regalado un ramo' : 'Tu ramo está listo'}
        </p>
        <span className="delivery__top-hint">Enlace sin caducidad</span>
      </header>

      <div className="delivery__scroll">
        <article className="delivery__card">
          <span className="delivery__card-flower" aria-hidden="true">
            {bouquet.flowers[0] && (
              <FlowerIcon species={bouquet.flowers[0].species} color={bouquet.flowers[0].color} size={42} />
            )}
          </span>
          <p className="eyebrow">Dedicatoria</p>
          <p className="delivery__card-to">Para</p>
          <h1 className="delivery__card-name">{to}</h1>
          <p className="delivery__card-message">{dedication.message}</p>
          {dedication.from && <p className="delivery__card-from">— {dedication.from}</p>}
          <footer className="delivery__card-foot">
            <span>{bouquet.flowers.length} tallos</span>
            <span>{arrangement.short.toLowerCase()}</span>
            <span>papel {wrap.name.toLowerCase()}</span>
            <span>lazo {ribbon.name.toLowerCase()}</span>
          </footer>
          {song && (
            <div className="delivery__song">
              <button
                type="button"
                className={`delivery__song-toggle ${playing ? 'is-playing' : ''}`}
                onClick={toggleSong}
                disabled={loadingSong}
                aria-label={loadingSong ? 'Preparando la canción' : playing ? 'Pausar la canción' : `Reproducir ${song.title}`}
                aria-pressed={playing}
              >
                <span aria-hidden="true">{loadingSong ? '…' : playing ? '❚❚' : '▶'}</span>
              </button>
              <div className="delivery__song-meta">
                <span>Banda sonora</span>
                <strong>{song.title}</strong>
                <small>{song.artist || 'Artista desconocido'}</small>
              </div>
              {song.artwork && (
                <img
                  className="delivery__song-art"
                  src={song.artwork}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
          )}
          {songError && <p className="delivery__song-error">{songError}</p>}
        </article>

        <p className="delivery__hint">
          <span className="delivery__hint-line" aria-hidden="true" />
          Arrastra el ramo para descubrirlo · tócalo para lanzar pétalos
          <span className="delivery__hint-line" aria-hidden="true" />
        </p>
      </div>

      <footer className="delivery__bottom">
        <div className="delivery__actions">
          <button className="button button--download" onClick={download} disabled={downloading}>
            <span className="download-glyph" aria-hidden="true">
              ↓
            </span>
            {downloading ? 'Preparando…' : 'Descargar'}
            <small>PNG 1080 × 1350</small>
          </button>
          <button className="button button--share" onClick={nativeShare}>
            Compartir
          </button>
          <button className="button button--outline" onClick={copyLink}>
            {copied ? 'Copiado' : 'Copiar enlace'}
          </button>
          <a className="button button--outline" href={whatsappHref} target="_blank" rel="noreferrer noopener">
            WhatsApp
          </a>
        </div>
        <div className="delivery__secondary">
          {!isShared && (
            <button className="text-button" onClick={onEdit}>
              Editar tarjeta
            </button>
          )}
          {!isShared && <span className="delivery__dot" aria-hidden="true" />}
          <button className="text-button" onClick={onRestart}>
            Crear el mío
          </button>
          <span className="delivery__credit">Lienzo Botánico · flores que no se marchitan</span>
        </div>
      </footer>

      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        className="share-modal"
        label="Compartir este ramo"
      >
        <header className="share-modal__head">
          <div>
            <p className="eyebrow">Para enviar</p>
            <h2>Comparte este ramo</h2>
          </div>
          <button className="icon-button" onClick={() => setShareOpen(false)} aria-label="Cerrar">
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <p className="share-modal__copy">
          El enlace lleva dentro el ramo y la tarjeta. Se abre sin instalar nada y no caduca.
        </p>
        <div className="share-modal__url">
          <input
            readOnly
            value={shareUrl}
            aria-label="Enlace para compartir el ramo"
            onFocus={(event) => event.currentTarget.select()}
          />
          <button className="button button--primary button--small" onClick={copyLink}>
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
        <div className="share-modal__actions">
          <button className="button button--ghost" onClick={copyLink}>
            Copiar enlace
          </button>
          <a className="button button--ghost" href={whatsappHref} target="_blank" rel="noreferrer noopener">
            WhatsApp
          </a>
        </div>
        <small className="share-modal__note">
          También puedes descargar el ramo en PNG y enviarlo como foto.
        </small>
      </Modal>

      {error && <SceneError message={error} />}
      <StageLoader ready={ready} label="Colgando las últimas estrellas" />
    </div>
  );
}
