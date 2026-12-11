import LZString from 'lz-string';
import { ARRANGEMENTS } from '../data/arrangements';
import { FLOWERS, FLOWER_ORDER } from '../data/flowers';
import { ALL_RIBBONS, ALL_WRAPS, getRibbon, getWrap } from '../data/palettes';
import {
  DEDICATION_LIMITS,
  EMPTY_DEDICATION,
  MAX_FLOWERS,
  type BouquetConfig,
  type BouquetSong,
  type Dedication,
} from '../types';

/**
 * Compact, versioned payload. Short keys keep the URL friendly enough to send
 * through WhatsApp. Everything is client-side; GitHub Pages needs no backend.
 */
interface PackedV1 {
  v: 1;
  f: Array<[number, number]>;
  w: number;
  r: number;
  a?: number;
  to: string;
  m: string;
  fr: string;
  sg?: {
    i?: string;
    t?: string;
    a?: string;
    p?: string;
    g?: string;
    pr?: string;
    st?: string;
  };
}

function clean(value: string, limit: number): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, limit);
}

function safeHttpsUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!/^https:\/\//i.test(trimmed)) return '';
  return trimmed.slice(0, 500);
}

/** Audio previews may live on HTTPS or on the loopback Neptune server. */
function safePreviewUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (/^https:\/\//i.test(trimmed)) return trimmed.slice(0, 500);
  if (/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\//i.test(trimmed)) return trimmed.slice(0, 500);
  return '';
}

function cleanSong(value: unknown): BouquetSong | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const preview = safePreviewUrl(raw.p);
  const streamId = clean(typeof raw.st === 'string' ? raw.st : '', 800);
  const title = clean(typeof raw.t === 'string' ? raw.t : '', 90);
  if (!title || (!preview && !streamId)) return null;
  const provider = raw.pr === 'neptune' || raw.pr === 'itunes' ? raw.pr : undefined;
  return {
    id: clean(typeof raw.i === 'string' ? raw.i : '', 800),
    title,
    artist: clean(typeof raw.a === 'string' ? raw.a : '', 90),
    preview,
    artwork: safeHttpsUrl(raw.g),
    provider,
    streamId: streamId || undefined,
  };
}

export function cleanDedication(dedication: Dedication): Dedication {
  return {
    to: clean(dedication.to, DEDICATION_LIMITS.to),
    message: clean(dedication.message, DEDICATION_LIMITS.message),
    from: clean(dedication.from, DEDICATION_LIMITS.from),
  };
}

export function encodeBouquet(config: BouquetConfig): string {
  const packed: PackedV1 = {
    v: 1,
    f: config.flowers.slice(0, MAX_FLOWERS).flatMap((flower) => {
      const speciesIndex = FLOWER_ORDER.indexOf(flower.species);
      const colorIndex = FLOWERS[flower.species].colors.findIndex((color) => color.id === flower.color);
      if (speciesIndex < 0 || colorIndex < 0) return [];
      return [[speciesIndex, colorIndex] as [number, number]];
    }),
    w: Math.max(0, ALL_WRAPS.findIndex((wrap) => wrap.id === config.wrap)),
    r: Math.max(0, ALL_RIBBONS.findIndex((ribbon) => ribbon.id === config.ribbon)),
    a: Math.max(0, ARRANGEMENTS.findIndex((option) => option.id === config.arrangement)),
    ...(() => {
      const dedication = cleanDedication(config.dedication);
      return { to: dedication.to, m: dedication.message, fr: dedication.from };
    })(),
  };
  const song = config.song
    ? cleanSong({
        i: config.song.id,
        t: config.song.title,
        a: config.song.artist,
        p: config.song.preview,
        g: config.song.artwork,
        pr: config.song.provider,
        st: config.song.streamId,
      })
    : null;
  if (song) {
    packed.sg = {
      // Neptune uses the same long token as id and stream id; store it once.
      i: song.streamId && song.id === song.streamId ? '' : song.id,
      t: song.title,
      a: song.artist,
      // Loopback proxy URLs are machine-bound and expire; shared Neptune links
      // keep only the stream id and resolve a fresh URL on playback.
      p: song.provider === 'neptune' ? '' : song.preview,
      g: song.artwork,
      pr: song.provider,
      st: song.streamId,
    };
  }
  return LZString.compressToEncodedURIComponent(JSON.stringify(packed));
}

export function decodeBouquet(payload: string): BouquetConfig | null {
  try {
    const raw = LZString.decompressFromEncodedURIComponent(payload);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PackedV1>;
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.f)) return null;
    const flowers: BouquetConfig['flowers'] = [];
    for (const entry of parsed.f.slice(0, MAX_FLOWERS)) {
      if (!Array.isArray(entry) || entry.length !== 2) return null;
      const [speciesIndex, colorIndex] = entry;
      const species = FLOWER_ORDER[speciesIndex];
      if (!species || !Number.isInteger(colorIndex)) return null;
      const color = FLOWERS[species].colors[colorIndex];
      if (!color) return null;
      flowers.push({
        uid: `share-${flowers.length}`,
        species,
        color: color.id,
      });
    }
    if (!flowers.length) return null;
    const wrap = ALL_WRAPS[parsed.w ?? 0];
    const ribbon = ALL_RIBBONS[parsed.r ?? 0];
    if (!wrap || !ribbon) return null;
    const arrangement = ARRANGEMENTS[parsed.a ?? 0] ?? ARRANGEMENTS[0];
    if (!arrangement) return null;
    const dedication = cleanDedication({
      to: typeof parsed.to === 'string' ? parsed.to : '',
      message: typeof parsed.m === 'string' ? parsed.m : '',
      from: typeof parsed.fr === 'string' ? parsed.fr : '',
    });
    if (!dedication.to && !dedication.message) return null;
    return {
      flowers,
      wrap: wrap.id,
      ribbon: ribbon.id,
      arrangement: arrangement.id,
      dedication: dedication.to || dedication.message ? dedication : { ...EMPTY_DEDICATION },
      song: cleanSong(parsed.sg),
    };
  } catch {
    return null;
  }
}

export type HashRoute = { kind: 'shared'; payload: string } | { kind: 'invalid' } | { kind: 'none' };

export function readHashRoute(): HashRoute {
  if (typeof window === 'undefined') return { kind: 'none' };
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return { kind: 'none' };
  const match = raw.match(/^\/?ramo\/(.+)$/);
  if (!match) return { kind: 'none' };
  const payload = match[1].trim();
  if (!payload) return { kind: 'invalid' };
  return { kind: 'shared', payload };
}

export function buildShareUrl(config: BouquetConfig): string {
  const base = window.location.href.split('#')[0];
  return `${base}#/ramo/${encodeBouquet(config)}`;
}

export function writeDeliveryHash(config: BouquetConfig): void {
  try {
    const url = buildShareUrl(config);
    window.history.replaceState(null, '', url);
  } catch {
    // Hash navigation can fail in unusual embeds; sharing still works.
  }
}

export function clearHash(): void {
  try {
    const base = window.location.href.split('#')[0];
    window.history.replaceState(null, '', base);
  } catch {
    // Ignore.
  }
}

export function safeWrapId(id: string): string {
  return getWrap(id).id;
}

export function safeRibbonId(id: string): string {
  return getRibbon(id).id;
}
