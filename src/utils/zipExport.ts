import type { MuseumConfig } from '../config/museumConfig';
import type { ArtworkItem, MuseumTheme, PlaqueBgMode, PlaqueFontStyle } from '../types/museum';
import { DEFAULT_PUBLIC_MUSIC_PATH, loadSavedCustomMusic } from '../audio/musicStorage';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function buildZipBlob(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((p) => p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength) as ArrayBuffer),
    ...centralParts.map((p) => p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength) as ArrayBuffer),
    endRecord.buffer as ArrayBuffer,
  ];
  return new Blob(blobParts, { type: 'application/zip' });
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(',');
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function fetchImageBytes(url: string): Promise<Uint8Array | null> {
  try {
    if (url.startsWith('data:')) {
      return dataUrlToBytes(url);
    }
    const res = await fetch(url);
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) return null;
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function exportMuseumConfigZip(
  config: MuseumConfig,
  artworks: ArtworkItem[],
): Promise<void> {
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = [];
  const exportedPhotos: MuseumConfig['photos'] = [];

  for (let i = 0; i < artworks.length; i++) {
    const art = artworks[i];
    const filename = `${i + 1}.jpg`;

    if (art.imageUrl) {
      const bytes = await fetchImageBytes(art.imageUrl);
      if (bytes) {
        entries.push({
          name: `public/photos/${filename}`,
          data: bytes,
        });
      }
    }

    exportedPhotos.push({
      id: art.id,
      file: `/photos/${filename}`,
      title: art.title,
      caption: art.caption,
      aspect: art.aspect,
    });
  }

  const customMusic = await loadSavedCustomMusic();
  if (customMusic?.blob) {
    entries.push({
      name: 'public/music/bg-song.mp3',
      data: new Uint8Array(await customMusic.blob.arrayBuffer()),
    });
  } else {
    try {
      const musicRes = await fetch(DEFAULT_PUBLIC_MUSIC_PATH);
      const ct = (musicRes.headers.get('content-type') || '').toLowerCase();
      if (musicRes.ok && (ct.startsWith('audio/') || ct === 'application/octet-stream')) {
        entries.push({
          name: 'public/music/bg-song.mp3',
          data: new Uint8Array(await musicRes.arrayBuffer()),
        });
      }
    } catch {
      // No bundled bg-song.mp3 present
    }
  }

  const finalConfig: MuseumConfig = {
    museumName: config.museumName,
    boyName: config.boyName,
    girlName: config.girlName,
    recipientName: config.girlName,
    senderName: config.boyName,
    welcomeTitle: config.welcomeTitle,
    dedicationMessage: config.dedicationMessage,
    proposalQuestion: config.proposalQuestion,
    musicVolume: config.musicVolume,
    theme: config.theme,
    language: config.language,
    cardStyle: config.cardStyle,
    plaqueFontStyle: config.plaqueFontStyle,
    plaqueTextColor: config.plaqueTextColor,
    plaqueBgMode: config.plaqueBgMode,
    photos: exportedPhotos,
  };

  entries.push({
    name: 'public/config.json',
    data: encoder.encode(JSON.stringify(finalConfig, null, 2)),
  });

  const tsConfigSource = `export interface MuseumPhotoMeta {
  id: string;
  file: string;
  title: string;
  caption: string;
  aspect?: 'landscape' | 'portrait';
}

export type MuseumTheme = 'sunlit' | 'midnight' | 'sunset';
export type MuseumLanguage = 'en' | 'bn';
export type CardThemePreset = 'midnight_velvet' | 'rose_blush' | 'champagne_gold' | 'custom';
export interface CardStyleConfig {
  preset: CardThemePreset;
  cardBg: string;
  accentColor: string;
}
export type PlaqueFontStyle = 'sans' | 'serif' | 'script' | 'display';
export type PlaqueBgMode = 'dark' | 'light';

export interface MuseumConfig {
  museumName: string;
  boyName: string;
  girlName: string;
  recipientName: string;
  senderName: string;
  welcomeTitle: string;
  dedicationMessage: string;
  proposalQuestion: string;
  musicVolume: number;
  theme: MuseumTheme;
  language: MuseumLanguage;
  cardStyle: CardStyleConfig;
  plaqueFontStyle: PlaqueFontStyle;
  plaqueTextColor: string;
  plaqueBgMode: PlaqueBgMode;
  photos: MuseumPhotoMeta[];
}

export const DEFAULT_MUSEUM_CONFIG: MuseumConfig = ${JSON.stringify(finalConfig, null, 2)};

export function normalizeMuseumConfig(raw?: Partial<MuseumConfig> | null): MuseumConfig {
  const museumName = raw?.museumName ?? DEFAULT_MUSEUM_CONFIG.museumName;
  const boyName = raw?.boyName ?? raw?.senderName ?? DEFAULT_MUSEUM_CONFIG.boyName;
  const girlName = raw?.girlName ?? raw?.recipientName ?? DEFAULT_MUSEUM_CONFIG.girlName;
  const rawVol = typeof raw?.musicVolume === 'number' ? raw.musicVolume : DEFAULT_MUSEUM_CONFIG.musicVolume;
  const musicVolume = Math.min(1, Math.max(0, Number.isFinite(rawVol) ? rawVol : 0.55));
  const theme: MuseumTheme =
    raw?.theme === 'midnight' || raw?.theme === 'sunset' || raw?.theme === 'sunlit'
      ? raw.theme
      : DEFAULT_MUSEUM_CONFIG.theme;
  const plaqueFontStyle: PlaqueFontStyle =
    raw?.plaqueFontStyle === 'sans' ||
    raw?.plaqueFontStyle === 'serif' ||
    raw?.plaqueFontStyle === 'script' ||
    raw?.plaqueFontStyle === 'display'
      ? raw.plaqueFontStyle
      : DEFAULT_MUSEUM_CONFIG.plaqueFontStyle;
  const plaqueBgMode: PlaqueBgMode = raw?.plaqueBgMode === 'light' ? 'light' : 'dark';
  const rawColor = typeof raw?.plaqueTextColor === 'string' ? raw.plaqueTextColor.trim() : '';
  const plaqueTextColor = /^#[0-9a-f]{6}$/i.test(rawColor)
    ? rawColor
    : plaqueBgMode === 'light'
      ? '#0f172a'
      : '#ffffff';
  const language: MuseumLanguage = raw?.language === 'bn' ? 'bn' : 'en';
  const cardStyle: CardStyleConfig = {
    preset:
      raw?.cardStyle?.preset === 'rose_blush' ||
      raw?.cardStyle?.preset === 'champagne_gold' ||
      raw?.cardStyle?.preset === 'custom'
        ? raw.cardStyle.preset
        : 'midnight_velvet',
    cardBg:
      typeof raw?.cardStyle?.cardBg === 'string' && /^#[0-9a-f]{6}$/i.test(raw.cardStyle.cardBg)
        ? raw.cardStyle.cardBg
        : DEFAULT_MUSEUM_CONFIG.cardStyle.cardBg,
    accentColor:
      typeof raw?.cardStyle?.accentColor === 'string' &&
      /^#[0-9a-f]{6}$/i.test(raw.cardStyle.accentColor)
        ? raw.cardStyle.accentColor
        : DEFAULT_MUSEUM_CONFIG.cardStyle.accentColor,
  };
  return {
    ...DEFAULT_MUSEUM_CONFIG,
    ...raw,
    museumName,
    boyName,
    girlName,
    senderName: boyName,
    recipientName: girlName,
    musicVolume,
    theme,
    language,
    cardStyle,
    plaqueFontStyle,
    plaqueTextColor,
    plaqueBgMode,
    photos:
      raw?.photos && raw.photos.length > 0 ? raw.photos : DEFAULT_MUSEUM_CONFIG.photos,
  };
}

const CONFIG_STORAGE_KEY = 'our_museum_custom_config_v3';

export function loadLocalMuseumConfig(): Partial<MuseumConfig> | null {
  try {
    localStorage.removeItem('our_museum_custom_config_v1');
    localStorage.removeItem('our_museum_custom_config_v2');
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<MuseumConfig>;
  } catch {
    return null;
  }
}

export function saveLocalMuseumConfig(config: MuseumConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore
  }
}

export function clearLocalMuseumConfig(): void {
  try {
    localStorage.removeItem(CONFIG_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export async function loadRemoteMuseumConfig(): Promise<Partial<MuseumConfig> | null> {
  try {
    const res = await fetch('/config.json', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as Partial<MuseumConfig>;
  } catch {
    return null;
  }
}
`;

  entries.push({
    name: 'src/config/museumConfig.ts',
    data: encoder.encode(tsConfigSource),
  });

  const readme = `OUR MUSEUM — PERMANENT VERCEL DEPLOYMENT GUIDE
================================================

1. Extract this ZIP into the root folder of your Our Museum project
   (updates public/config.json, src/config/museumConfig.ts, public/photos/1.jpg..10.jpg,
   and public/music/bg-song.mp3 if you uploaded a custom song).
2. Or manually drop any romantic .mp3 file at public/music/bg-song.mp3 before pushing.
3. Commit and push to GitHub (or run \`vercel --prod\`).
4. Share your Vercel link on WhatsApp! Anyone opening the link sees all
   your customized photos, captions, names, proposal question, and hears your song
   automatically on mobile and desktop with zero editor controls visible.
   (Tip: Open \`https://your-site.vercel.app/?edit=true\` anytime to edit.)
`;

  entries.push({
    name: 'README_DEPLOY.txt',
    data: encoder.encode(readme),
  });

  const blob = buildZipBlob(entries);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'museum-config.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
