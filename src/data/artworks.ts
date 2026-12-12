import { DEFAULT_MUSEUM_CONFIG } from '../config/museumConfig';
import type { ArtworkItem } from '../types/museum';

import customPhoto1 from '../assets/images/a.jpeg';
import customPhoto2 from '../assets/images/a2.jpeg';
import customPhoto3 from '../assets/images/a3.jpeg';
import customPhoto4 from '../assets/images/a4.jpeg';
import customPhoto5 from '../assets/images/a5.jpeg';
import customPhoto6 from '../assets/images/a6.jpeg';
import customPhoto7 from '../assets/images/a7.jpeg';
import customPhoto8 from '../assets/images/a8.jpeg';
import customPhoto9 from '../assets/images/a9.jpeg';
import customPhoto10 from '../assets/images/a10.jpeg';

const DEMO_GALLERY_IMAGES = [
  customPhoto1,
  customPhoto2,
  customPhoto3,
  customPhoto4,
  customPhoto5,
  customPhoto6,
  customPhoto7,
  customPhoto8,
  customPhoto9,
  customPhoto10,
];

const STATIC_PUBLIC_PHOTO_MODULES = import.meta.glob<string>(
  '/public/photos/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}',
  { eager: true, query: '?url', import: 'default' },
);

export const STATIC_PUBLIC_PHOTO_URLS = Object.keys(STATIC_PUBLIC_PHOTO_MODULES)
  .sort((left, right) =>
    left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' }),
  )
  .slice(0, 10)
  .map((path) => path.replace(/^\/public/, ''));

const WALL_LAYOUT: Array<{
  wallSide: 'left' | 'right';
  placement: 'front_hero' | 'front_wing' | 'corridor';
  xPos?: number;
  yPos?: number;
  zPos: number;
  aspect: 'landscape' | 'portrait';
  gradientPair: [string, string];
}> = [
  // Frame 1: Large Hero Photo on the upper half of the central matte-black feature wall
  {
    wallSide: 'left',
    placement: 'front_hero',
    xPos: 0,
    yPos: 3.46,
    zPos: 3.63,
    aspect: 'landscape',
    gradientPair: ['#f6e7e4', '#d8a69d'],
  },
  // Frames 2-3: 2 Symmetrical frames on the Left flanking white wall
  {
    wallSide: 'left',
    placement: 'front_wing',
    xPos: -6.66,
    yPos: 2.52,
    zPos: 3.6,
    aspect: 'portrait',
    gradientPair: ['#f3ece2', '#c8b299'],
  },
  {
    wallSide: 'left',
    placement: 'front_wing',
    xPos: -4.98,
    yPos: 2.52,
    zPos: 3.6,
    aspect: 'portrait',
    gradientPair: ['#f5e4ea', '#c78c9c'],
  },
  // Frames 4-5: 2 Symmetrical frames on the Right flanking white wall
  {
    wallSide: 'right',
    placement: 'front_wing',
    xPos: 4.98,
    yPos: 2.52,
    zPos: 3.6,
    aspect: 'portrait',
    gradientPair: ['#ebe8ef', '#a99fb9'],
  },
  {
    wallSide: 'right',
    placement: 'front_wing',
    xPos: 6.66,
    yPos: 2.52,
    zPos: 3.6,
    aspect: 'portrait',
    gradientPair: ['#e6ecf2', '#8da4bd'],
  },
  // Frames 6-10: Inner gallery corridor walls leading to the Finale Pavilion
  {
    wallSide: 'left',
    placement: 'corridor',
    zPos: -3.8,
    aspect: 'landscape',
    gradientPair: ['#f4e7da', '#cb9c7a'],
  },
  {
    wallSide: 'right',
    placement: 'corridor',
    zPos: -3.8,
    aspect: 'landscape',
    gradientPair: ['#f7ebe8', '#d49a9e'],
  },
  {
    wallSide: 'left',
    placement: 'corridor',
    zPos: -11.4,
    aspect: 'portrait',
    gradientPair: ['#e7ece8', '#8ea69a'],
  },
  {
    wallSide: 'right',
    placement: 'corridor',
    zPos: -11.4,
    aspect: 'portrait',
    gradientPair: ['#efe3ea', '#b67d93'],
  },
  {
    wallSide: 'left',
    placement: 'corridor',
    zPos: -18.5,
    aspect: 'landscape',
    gradientPair: ['#f7efe3', '#cfb07a'],
  },
];

export const DEFAULT_ARTWORKS: ArtworkItem[] = DEFAULT_MUSEUM_CONFIG.photos.map(
  (photo, idx) => {
    const layout = WALL_LAYOUT[idx] || WALL_LAYOUT[0];
    const demoUrl = DEMO_GALLERY_IMAGES[idx] || DEMO_GALLERY_IMAGES[0];
    return {
      id: photo.id,
      index: idx + 1,
      title: photo.title,
      subtitle: `Memory ${String(idx + 1).padStart(2, '0')}`,
      caption: photo.caption,
      aspect: layout.placement === 'corridor' ? photo.aspect || layout.aspect : layout.aspect,
      imageUrl: STATIC_PUBLIC_PHOTO_URLS[idx] || demoUrl,
      demoUrl,
      fallbackColors: layout.gradientPair,
      wallSide: layout.wallSide,
      placement: layout.placement,
      xPos: layout.xPos,
      yPos: layout.yPos,
      zPos: layout.zPos,
    };
  },
);

export async function probeImageExists(url: string): Promise<boolean> {
  if (!url || url.startsWith('data:')) return Boolean(url);
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    if (!res.ok) return false;
    const ct = res.headers.get('content-type') || '';
    return ct.startsWith('image/');
  } catch {
    return false;
  }
}

export async function resolvePublicPhotoUrl(
  url: string,
  frameNumber: number,
): Promise<string | null> {
  const primaryUrl = url || `/photos/${frameNumber}.jpg`;
  if (primaryUrl.startsWith('data:')) return primaryUrl;

  const candidates = [primaryUrl];
  const numberedPhoto = primaryUrl.match(/^(\/photos\/\d+)\.(jpe?g|png)$/i);
  if (numberedPhoto) {
    const alternateExtension = numberedPhoto[2].toLowerCase() === 'png' ? 'jpg' : 'png';
    candidates.push(`${numberedPhoto[1]}.${alternateExtension}`);
  }

  for (const candidate of candidates) {
    if (await probeImageExists(candidate)) return candidate;
  }
  return null;
}

export interface SavedPhotoOverride {
  artworkId: string;
  dataUrl: string;
  title?: string;
  caption?: string;
  aspect?: 'landscape' | 'portrait';
}

const DB_NAME = 'our_museum_photos_db_v2';
const STORE_NAME = 'photo_overrides';

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'artworkId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadSavedPhotoOverrides(): Promise<Record<string, SavedPhotoOverride>> {
  try {
    const db = await openPhotoDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const map: Record<string, SavedPhotoOverride> = {};
        for (const item of req.result as SavedPhotoOverride[]) {
          map[item.artworkId] = item;
        }
        resolve(map);
      };
      req.onerror = () => resolve({});
    });
  } catch {
    return {};
  }
}

export async function savePhotoOverride(override: SavedPhotoOverride): Promise<void> {
  const db = await openPhotoDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(override);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearSavedPhotoOverrides(): Promise<void> {
  const db = await openPhotoDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function resizeImageToDataUrl(file: File, maxSize = 1024): Promise<{
  dataUrl: string;
  aspect: 'landscape' | 'portrait';
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const aspect: 'landscape' | 'portrait' =
          img.width >= img.height ? 'landscape' : 'portrait';
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.85),
          aspect,
        });
      };
      img.onerror = () => reject(new Error('Failed to decode image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
