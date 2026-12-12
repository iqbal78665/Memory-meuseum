import type { MuseumConfig } from '../config/museumConfig';

const DB_NAME = 'our_museum_storage_db_v2';
const STORE_NAME = 'records';
const DB_VERSION = 1;
const MAX_IMAGE_WIDTH = 1400;
const JPEG_QUALITY = 0.85;

export interface StoredMuseumPhoto {
  id: string;
  blob: Blob;
  updatedAt: number;
}

export interface StoredMuseumMusic {
  id: 'music';
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  updatedAt: number;
}

let databasePromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => {
        request.result.close();
        databasePromise = null;
      };
      resolve(request.result);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(request.error || new Error('Could not open museum browser storage.'));
    };
    request.onblocked = () => {
      databasePromise = null;
      reject(new Error('Museum browser storage is blocked by another open tab.'));
    };
  });
  return databasePromise;
}

async function getRecord<T>(id: string): Promise<T | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve((request.result as T | undefined) ?? null);
    request.onerror = () => reject(request.error || new Error('Could not read museum browser storage.'));
    transaction.onabort = () => reject(transaction.error || new Error('Museum storage read was aborted.'));
  });
}

async function getAllRecords<T>(): Promise<T[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error || new Error('Could not read museum browser storage.'));
    transaction.onabort = () => reject(transaction.error || new Error('Museum storage read was aborted.'));
  });
}

async function putRecord<T extends { id: string }>(record: T): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Could not save museum browser storage.'));
    transaction.onabort = () => reject(transaction.error || new Error('Museum storage write was aborted.'));
  });
}

export async function loadMuseumConfig(): Promise<MuseumConfig | null> {
  const record = await getRecord<MuseumConfig & { id: string }>('config');
  if (!record) return null;
  const { id: _id, ...config } = record;
  return config;
}

export function saveMuseumConfig(config: MuseumConfig): Promise<void> {
  return putRecord({ ...config, id: 'config' });
}

export async function loadMuseumPhotos(): Promise<Record<string, StoredMuseumPhoto>> {
  const records = await getAllRecords<StoredMuseumPhoto>();
  return Object.fromEntries(
    records
      .filter((record) => record.id.startsWith('photo:') && record.blob instanceof Blob)
      .map((record) => [record.id.slice('photo:'.length), record]),
  );
}

export function saveMuseumPhoto(artworkId: string, blob: Blob): Promise<void> {
  return putRecord({ id: `photo:${artworkId}`, blob, updatedAt: Date.now() });
}

export async function saveMuseumPhotos(
  photos: Array<{ artworkId: string; blob: Blob }>,
): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    for (const photo of photos) {
      store.put({
        id: `photo:${photo.artworkId}`,
        blob: photo.blob,
        updatedAt: Date.now(),
      });
    }
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Could not save gallery photos.'));
    transaction.onabort = () => reject(transaction.error || new Error('Gallery photo storage was aborted.'));
  });
}

export function loadMuseumMusic(): Promise<StoredMuseumMusic | null> {
  return getRecord<StoredMuseumMusic>('music');
}

export function saveMuseumMusic(music: Omit<StoredMuseumMusic, 'id' | 'updatedAt'>): Promise<void> {
  return putRecord({ ...music, id: 'music', updatedAt: Date.now() });
}

export async function clearMuseumMusic(): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete('music');
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Could not remove the saved music track.'));
    transaction.onabort = () => reject(transaction.error || new Error('Music removal was aborted.'));
  });
}

export async function clearMuseumStorage(): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Could not clear museum browser storage.'));
    transaction.onabort = () => reject(transaction.error || new Error('Museum storage clear was aborted.'));
  });
}

export async function compressMuseumImage(file: Blob): Promise<{
  blob: Blob;
  dataUrl: string;
  aspect: 'landscape' | 'portrait';
}> {
  let source: CanvasImageSource;
  let sourceWidth: number;
  let sourceHeight: number;
  let bitmap: ImageBitmap | null = null;

  if (typeof createImageBitmap === 'function') {
    bitmap = await createImageBitmap(file);
    source = bitmap;
    sourceWidth = bitmap.width;
    sourceHeight = bitmap.height;
  } else {
    const dataUrl = await blobToDataUrl(file);
    const image = await loadImage(dataUrl);
    source = image;
    sourceWidth = image.naturalWidth;
    sourceHeight = image.naturalHeight;
  }

  try {
    const aspect = sourceWidth >= sourceHeight ? 'landscape' : 'portrait';
    const scale = Math.min(1, MAX_IMAGE_WIDTH / sourceWidth);
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));
    const output = await encodeJpeg(source, width, height);
    return {
      blob: output,
      dataUrl: await blobToDataUrl(output),
      aspect,
    };
  } finally {
    bitmap?.close();
  }
}

function encodeJpeg(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    if (!context) return Promise.reject(new Error('Could not create an image compression canvas.'));
    context.drawImage(source, 0, 0, width, height);
    return canvas.convertToBlob({ type: 'image/jpeg', quality: JPEG_QUALITY });
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return Promise.reject(new Error('Could not create an image compression canvas.'));
  context.drawImage(source, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the compressed image.'))),
      'image/jpeg',
      JPEG_QUALITY,
    );
  });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('Could not read stored museum image.'));
    reader.readAsDataURL(blob);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode the uploaded image.'));
    image.src = dataUrl;
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, encoded] = dataUrl.split(',', 2);
  if (!header || !encoded || !header.startsWith('data:')) {
    throw new Error('Invalid image data URL.');
  }
  const mimeType = header.slice(5).split(';')[0] || 'application/octet-stream';
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: mimeType });
}
