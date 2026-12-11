import type { BouquetSong } from '../types';

/**
 * Optional soundtrack search.
 *
 * It first looks for the local Neptune server that ships as a companion ZIP
 * (Tidal / Qobuz / Apple Music, full tracks) and silently falls back to the
 * keyless iTunes Search API with 30-second previews. Both endpoints are read
 * directly from the browser, so the static GitHub Pages build needs no backend.
 */

const NEPTUNE_BASE = 'http://127.0.0.1:8788';
const ITUNES_URL = 'https://itunes.apple.com/search';

export type SongSource = 'neptune' | 'itunes';

export interface SongChoice extends BouquetSong {
  duration?: number;
  source: SongSource;
}

export interface SongSearchResult {
  tracks: SongChoice[];
  source: SongSource;
}

function withTimeout(ms: number): { signal: AbortSignal; clear: () => void } {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => window.clearTimeout(timer) };
}

async function fetchJson(url: string, timeoutMs: number): Promise<unknown> {
  const timeout = withTimeout(timeoutMs);
  try {
    const response = await fetch(url, { signal: timeout.signal, headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    timeout.clear();
  }
}

async function searchNeptune(query: string): Promise<SongChoice[]> {
  const data = (await fetchJson(`${NEPTUNE_BASE}/search?q=${encodeURIComponent(query)}`, 1500)) as {
    tracks?: Array<{
      id?: string;
      title?: string;
      artist?: string;
      duration?: number;
      artworkURL?: string;
      album?: string;
    }>;
  };
  if (!Array.isArray(data?.tracks)) return [];
  return data.tracks.flatMap((track) => {
    if (!track?.id || !track.title) return [];
    return [
      {
        id: String(track.id),
        title: String(track.title).slice(0, 90),
        artist: String(track.artist ?? '').slice(0, 90),
        preview: '',
        artwork: typeof track.artworkURL === 'string' ? track.artworkURL.slice(0, 500) : '',
        provider: 'neptune' as const,
        streamId: String(track.id),
        duration: Number(track.duration) || 0,
        source: 'neptune' as const,
      },
    ];
  });
}

async function searchItunes(query: string): Promise<SongChoice[]> {
  const url = `${ITUNES_URL}?${new URLSearchParams({
    term: query,
    media: 'music',
    entity: 'song',
    limit: '10',
  })}`;
  const data = (await fetchJson(url, 7000)) as {
    results?: Array<{
      trackId?: number;
      trackName?: string;
      artistName?: string;
      previewUrl?: string;
      artworkUrl100?: string;
      trackTimeMillis?: number;
    }>;
  };
  if (!Array.isArray(data?.results)) return [];
  return data.results.flatMap((track) => {
    const preview = typeof track.previewUrl === 'string' ? track.previewUrl : '';
    if (!track.trackName || !preview) return [];
    return [
      {
        id: String(track.trackId ?? preview),
        title: String(track.trackName).slice(0, 90),
        artist: String(track.artistName ?? '').slice(0, 90),
        preview,
        artwork: String(track.artworkUrl100 ?? '').replace('100x100', '300x300').slice(0, 500),
        provider: 'itunes' as const,
        duration: Math.round((Number(track.trackTimeMillis) || 0) / 1000),
        source: 'itunes' as const,
      },
    ];
  });
}

function dedupe(tracks: SongChoice[]): SongChoice[] {
  const seen = new Set<string>();
  const out: SongChoice[] = [];
  for (const track of tracks) {
    const key = `${track.title.toLowerCase()}|${track.artist.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(track);
    if (out.length >= 8) break;
  }
  return out;
}

export async function searchSongs(query: string): Promise<SongSearchResult> {
  const term = query.trim().slice(0, 80);
  if (!term) return { tracks: [], source: 'itunes' };
  // Fire both at once, but let a healthy local Neptune answer win without
  // waiting for the public iTunes request to finish.
  const itunesPromise = searchItunes(term).catch(() => []);
  try {
    const neptune = await searchNeptune(term);
    if (neptune.length) return { tracks: dedupe(neptune), source: 'neptune' };
  } catch {
    // Neptune is optional; fall through to iTunes.
  }
  const itunes = await itunesPromise;
  if (itunes.length) return { tracks: dedupe(itunes), source: 'itunes' };
  throw new Error('No pudimos buscar canciones ahora mismo.');
}

/** Resolves a Neptune token into a playable URL. */
export async function resolveStream(streamId: string): Promise<string> {
  const data = (await fetchJson(`${NEPTUNE_BASE}/stream/${encodeURIComponent(streamId)}`, 9000)) as {
    url?: string;
  };
  if (!data?.url || typeof data.url !== 'string') throw new Error('La canción no tiene un flujo disponible.');
  return data.url;
}

/** Makes sure a chosen song has a usable preview URL. */
export async function prepareSong(song: BouquetSong): Promise<string> {
  // Neptune streams are short-lived loopback URLs. Always ask the local server
  // for a fresh one, then fall back to the URL captured when the song was
  // chosen (useful right after picking it).
  if (song.provider === 'neptune' && song.streamId) {
    try {
      return await resolveStream(song.streamId);
    } catch {
      if (song.preview) return song.preview;
      throw new Error('La canción no tiene un flujo disponible.');
    }
  }
  if (song.preview) return song.preview;
  if (song.streamId) return resolveStream(song.streamId);
  return '';
}
