import { useEffect, useRef, useState } from 'react';
import { prepareSong, searchSongs, type SongChoice, type SongSource } from '../data/music';
import type { BouquetSong } from '../types';

interface SongPickerProps {
  song: BouquetSong | null;
  onChange: (song: BouquetSong | null) => void;
}

function seconds(value: number | undefined): string {
  if (!value || value <= 0) return '';
  const minutes = Math.floor(value / 60);
  const rest = Math.round(value % 60);
  return `${minutes}:${rest.toString().padStart(2, '0')}`;
}

export function SongPicker({ song, onChange }: SongPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SongChoice[]>([]);
  const [source, setSource] = useState<SongSource>('itunes');
  const [loading, setLoading] = useState(false);
  const [preparing, setPreparing] = useState('');
  const [error, setError] = useState('');
  const requestRef = useRef(0);

  useEffect(() => {
    const term = query.trim();
    if (song || term.length < 2) {
      setResults([]);
      setLoading(false);
      setError('');
      return;
    }
    const request = ++requestRef.current;
    setLoading(true);
    setError('');
    const timer = window.setTimeout(() => {
      searchSongs(term)
        .then((result) => {
          if (requestRef.current !== request) return;
          setResults(result.tracks);
          setSource(result.source);
          if (!result.tracks.length) setError('No encontramos esa canción. Prueba con otro título o artista.');
        })
        .catch(() => {
          if (requestRef.current !== request) return;
          setResults([]);
          setError('La búsqueda no está disponible ahora mismo. Puedes seguir sin música.');
        })
        .finally(() => {
          if (requestRef.current === request) setLoading(false);
        });
    }, 380);
    return () => window.clearTimeout(timer);
  }, [query, song]);

  const choose = async (track: SongChoice) => {
    setPreparing(track.id);
    setError('');
    try {
      const preview = await prepareSong(track);
      if (!preview) throw new Error('sin flujo');
      onChange({ ...track, preview });
      setQuery('');
      setResults([]);
    } catch {
      setError(
        track.source === 'neptune'
          ? 'El servidor Neptune no pudo preparar esa pista. Prueba otra o inicia el servidor local.'
          : 'No pudimos preparar esa canción. Prueba con otra.',
      );
    } finally {
      setPreparing('');
    }
  };

  return (
    <section className="song-picker" aria-label="Elegir una canción para el ramo">
      <header className="song-picker__head">
        <div>
          <span className="song-picker__kicker">Banda sonora</span>
          <strong>{song ? 'Canción elegida' : 'Ponle música'}</strong>
        </div>
        <span className="song-picker__badge">Opcional</span>
      </header>

      {song ? (
        <div className="song-picker__chosen">
          {song.artwork ? (
            <img className="song-picker__art" src={song.artwork} alt="" loading="lazy" referrerPolicy="no-referrer" />
          ) : (
            <span className="song-picker__art song-picker__art--empty" aria-hidden="true">
              ♪
            </span>
          )}
          <div className="song-picker__meta">
            <strong>{song.title}</strong>
            <small>{song.artist || 'Artista desconocido'}</small>
          </div>
          <button
            type="button"
            className="song-picker__remove"
            onClick={() => onChange(null)}
            aria-label="Quitar la canción"
          >
            ×
          </button>
        </div>
      ) : (
        <>
          <div className="song-picker__search">
            <span className="song-picker__loupe" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value.slice(0, 80))}
              placeholder="Busca una canción o artista…"
              aria-label="Buscar una canción"
              autoComplete="off"
            />
            {loading && <span className="song-picker__loading" aria-hidden="true" />}
          </div>

          {results.length > 0 && (
            <ul className="song-picker__results">
              {results.map((track) => (
                <li key={track.id}>
                  <button
                    type="button"
                    className="song-result"
                    onClick={() => choose(track)}
                    disabled={preparing === track.id}
                  >
                    {track.artwork ? (
                      <img
                        className="song-result__art"
                        src={track.artwork}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="song-result__art song-result__art--empty" aria-hidden="true">
                        ♪
                      </span>
                    )}
                    <span className="song-result__meta">
                      <strong>{track.title}</strong>
                      <small>{track.artist || 'Artista desconocido'}</small>
                    </span>
                    {track.duration ? <span className="song-result__time">{seconds(track.duration)}</span> : null}
                    <span className="song-result__add" aria-hidden="true">
                      {preparing === track.id ? '…' : '+'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="song-picker__foot">
            {error ||
              (results.length > 0
                ? source === 'neptune'
                  ? 'Neptune local · pistas completas'
                  : 'iTunes · previews de 30 segundos'
                : 'Busca en tu servidor Neptune local o en iTunes. Sin registro.')}
          </p>
        </>
      )}
    </section>
  );
}
