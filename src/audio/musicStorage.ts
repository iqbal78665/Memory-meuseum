// Persistent IndexedDB storage for custom uploaded background MP3 tracks
// The museum storage database keeps songs separate from quota-limited localStorage.

import {
  clearMuseumMusic,
  loadMuseumMusic,
  saveMuseumMusic,
} from '../utils/museumStorage';
import { DEFAULT_BACKGROUND_TRACK_URL } from './defaultMedia';

export const MAX_CUSTOM_AUDIO_BYTES = 6.5 * 1024 * 1024; // ~6 MB limit
export const DEFAULT_PUBLIC_MUSIC_PATH = DEFAULT_BACKGROUND_TRACK_URL || '/music/bg-song.mp3';

export interface SavedCustomMusic {
  id: 'bg-music';
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  updatedAt: number;
}

const MUSIC_DB_NAME = 'our_museum_music_db';
const MUSIC_STORE_NAME = 'music_tracks';
const MUSIC_KEY = 'bg-music';

function openMusicDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(MUSIC_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MUSIC_STORE_NAME)) {
        db.createObjectStore(MUSIC_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadSavedCustomMusic(): Promise<SavedCustomMusic | null> {
  const saved = await loadMuseumMusic();
  if (saved?.blob instanceof Blob) {
    return { ...saved, id: MUSIC_KEY };
  }

  const db = await openMusicDb();
  const legacy = await new Promise<SavedCustomMusic | null>((resolve, reject) => {
    const tx = db.transaction(MUSIC_STORE_NAME, 'readonly');
    const req = tx.objectStore(MUSIC_STORE_NAME).get(MUSIC_KEY);
    req.onsuccess = () => {
      const result = req.result as SavedCustomMusic | undefined;
      resolve(result?.blob instanceof Blob ? result : null);
    };
    req.onerror = () => reject(req.error || new Error('Could not read the saved music track.'));
  });
  if (legacy) {
    await saveMuseumMusic({
      fileName: legacy.fileName,
      mimeType: legacy.mimeType,
      size: legacy.size,
      blob: legacy.blob,
    });
  }
  return legacy;
}

export async function saveCustomMusicFile(file: File): Promise<SavedCustomMusic> {
  if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
    throw new Error('Audio file is larger than 6 MB. Please pick an MP3 under ~6 MB.');
  }

  // Copy into a standalone Blob so mobile browsers never lose permission to the File handle
  const buffer = await file.arrayBuffer();
  const mimeType = file.type && file.type.startsWith('audio/') ? file.type : 'audio/mpeg';
  const blob = new Blob([buffer], { type: mimeType });

  const record: SavedCustomMusic = {
    id: MUSIC_KEY,
    fileName: file.name || 'romantic-song.mp3',
    mimeType,
    size: blob.size,
    blob,
    updatedAt: Date.now(),
  };

  await saveMuseumMusic({
    fileName: record.fileName,
    mimeType: record.mimeType,
    size: record.size,
    blob: record.blob,
  });

  return record;
}

export async function clearSavedCustomMusic(): Promise<void> {
  await clearMuseumMusic();
  const db = await openMusicDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(MUSIC_STORE_NAME, 'readwrite');
    tx.objectStore(MUSIC_STORE_NAME).delete(MUSIC_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not remove the legacy saved music track.'));
  });
}

export async function probeAudioExists(url: string = DEFAULT_PUBLIC_MUSIC_PATH): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    // Avoid Vite SPA index.html fallback returning 200 text/html
    return ct.startsWith('audio/') || ct === 'application/octet-stream';
  } catch {
    return false;
  }
}
