import type { MuseumConfig } from '../config/museumConfig';
import type { ArtworkItem } from '../types/museum';
import { compressMuseumImage, dataUrlToBlob } from './museumStorage';

async function loadArtworkBlob(artwork: ArtworkItem): Promise<Blob> {
  const imageUrl = artwork.imageUrl || artwork.demoUrl;
  if (!imageUrl) throw new Error(`Frame ${artwork.index} does not have an image to export.`);
  if (imageUrl.startsWith('data:')) return dataUrlToBlob(imageUrl);

  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Could not load Frame ${artwork.index} for export.`);
  }
  return response.blob();
}

export function buildMuseumConfigSource(
  config: MuseumConfig,
  photos: MuseumConfig['photos'],
): string {
  const exportedConfig: MuseumConfig = {
    ...config,
    senderName: config.boyName,
    recipientName: config.girlName,
    photos,
  };

  return `import type {
  CardStyleConfig,
  MuseumLanguage,
  MuseumTheme,
  PlaqueBgMode,
  PlaqueFontStyle,
} from '../types/museum';

export interface MuseumPhotoMeta {
  id: string;
  file: string;
  title: string;
  caption: string;
  aspect?: 'landscape' | 'portrait';
}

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

export const DEFAULT_MUSEUM_CONFIG: MuseumConfig = ${JSON.stringify(exportedConfig, null, 2)};

export function normalizeMuseumConfig(raw?: Partial<MuseumConfig> | null): MuseumConfig {
  if (!raw) return DEFAULT_MUSEUM_CONFIG;
  const boyName = raw.boyName ?? raw.senderName ?? DEFAULT_MUSEUM_CONFIG.boyName;
  const girlName = raw.girlName ?? raw.recipientName ?? DEFAULT_MUSEUM_CONFIG.girlName;
  const theme: MuseumTheme =
    raw.theme === 'midnight' || raw.theme === 'sunset' || raw.theme === 'sunlit'
      ? raw.theme
      : DEFAULT_MUSEUM_CONFIG.theme;
  const language: MuseumLanguage = raw.language === 'bn' ? 'bn' : 'en';
  return {
    ...DEFAULT_MUSEUM_CONFIG,
    ...raw,
    museumName: raw.museumName ?? DEFAULT_MUSEUM_CONFIG.museumName,
    boyName,
    girlName,
    senderName: boyName,
    recipientName: girlName,
    theme,
    language,
    cardStyle: { ...DEFAULT_MUSEUM_CONFIG.cardStyle, ...raw.cardStyle },
    photos: raw.photos?.length ? raw.photos : DEFAULT_MUSEUM_CONFIG.photos,
  };
}
`;
}

export async function exportMuseumConfigTs(
  config: MuseumConfig,
  artworks: ArtworkItem[],
): Promise<void> {
  const photos: MuseumConfig['photos'] = [];
  for (const artwork of artworks) {
    const compressed = await compressMuseumImage(await loadArtworkBlob(artwork));
    photos.push({
      id: artwork.id,
      file: compressed.dataUrl,
      title: artwork.title,
      caption: artwork.caption,
      aspect: compressed.aspect,
    });
  }

  const output = new Blob([buildMuseumConfigSource(config, photos)], {
    type: 'text/typescript;charset=utf-8',
  });
  const url = URL.createObjectURL(output);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = 'museumConfig.ts';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
