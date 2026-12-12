import type {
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

export const DEFAULT_MUSEUM_CONFIG: MuseumConfig = {
  museumName: 'Our Museum',
  boyName: 'Sheikh Iqbal',
  girlName: 'Afrin',
  recipientName: 'Afrin',
  senderName: 'Sheikh Iqbal',
  welcomeTitle: 'Our Museum — For Afrin ❤️',
  dedicationMessage: 'Every moment with you is my favorite work of art.',
  proposalQuestion: 'Will you be mine forever? 🥺❤️',
  musicVolume: 0.55,
  theme: 'midnight',
  language: 'en',
  cardStyle: {
    preset: 'midnight_velvet',
    cardBg: '#14121d',
    accentColor: '#c94a6a',
  },
  plaqueFontStyle: 'serif',
  plaqueTextColor: '#ffffff',
  plaqueBgMode: 'dark',
  photos: [
    {
      id: 'art-1',
      file: '/photos/1.jpg',
      title: 'i love you my puchki',
      caption: 'Aam sa din tha woh, par jab se tum mili ho Afrin, har lamha meri pasandida yaad ban gaya.',
      aspect: 'landscape',
    },
    {
      id: 'art-2',
      file: '/photos/2.jpg',
      title: 'i love you my cutiepie',
      caption:'Aam sa din tha woh, par jab se tum mili ho Afrin, har lamha meri pasandida yaad ban gaya.',
      aspect: 'landscape',
    },
    {
      id: 'art-3',
      file: '/photos/3.jpg',
      title: 'i love you my sweethert',
      caption: 'Aam sa din tha woh, par jab se tum mili ho Afrin, har lamha meri pasandida yaad ban gaya.',
      aspect: 'portrait',
    },
    {
      id: 'art-4',
      file: '/photos/4.jpg',
      title: 'i love you my baby ka hone vali mummy',
      caption: 'Aam sa din tha woh, par jab se tum mili ho Afrin, har lamha meri pasandida yaad ban gaya.',
      aspect: 'portrait',
    },
    {
      id: 'art-5',
      file: '/photos/5.jpg',
      title: 'i love you my golden hour',
      caption: 'Aam sa din tha woh, par jab se tum mili ho Afrin, har lamha meri pasandida yaad ban gaya.',
      aspect: 'landscape',
    },
    {
      id: 'art-6',
      file: '/photos/6.jpg',
      title: 'i love you my evening star',
      caption: 'Aam sa din tha woh, par jab se tum mili ho Afrin, har lamha meri pasandida yaad ban gaya.',
      aspect: 'landscape',
    },
    {
      id: 'art-7',
      file: '/photos/7.jpg',
      title: 'i love you my jaanu',
      caption: 'Kisi ne kaha tha mohabbat ek ittefaq hai, par jab se tum mili ho Afrin, har duaa qubool si lagti hai.',
      aspect: 'portrait',
    },
    {
      id: 'art-8',
      file: '/photos/8.jpg',
      title: 'i love you kuchi puchi',
      caption: 'Aam sa din tha woh, par jab se tum mili ho Afrin, har lamha meri pasandida yaad ban gaya.',
      aspect: 'portrait',
    },
    {
      id: 'art-9',
      file: '/photos/9.jpg',
      title: 'i love you unlimited',
      caption: 'Aasman ke chaand ko bhi guroor tha apni chaandni par, jab tak usne teri ek muskurahat nahi dekhi thi Afrin.',
      aspect: 'landscape',
    },
    {
      id: 'art-10',
      file: '/photos/10.jpg',
      title: 'i love you my forever',
      caption: 'Kisi ne kaha tha mohabbat ek ittefaq hai, par jab se tum mili ho Afrin, har duaa qubool si lagti hai.',
      aspect: 'landscape',
    },
  ],
};

export function normalizeMuseumConfig(raw?: Partial<MuseumConfig> | null): MuseumConfig {
  const museumName = raw?.museumName ?? DEFAULT_MUSEUM_CONFIG.museumName;
  const boyName = raw?.boyName ?? raw?.senderName ?? DEFAULT_MUSEUM_CONFIG.boyName;
  const girlName = raw?.girlName ?? raw?.recipientName ?? DEFAULT_MUSEUM_CONFIG.girlName;
  const legacyDefaultDedication =
    'Every moment with you is my favorite work of art. Forever yours, Sheikh Iqbal.';
  const rawDedication = raw?.dedicationMessage;
  const dedicationMessage =
    rawDedication === undefined
      ? DEFAULT_MUSEUM_CONFIG.dedicationMessage
      : rawDedication === legacyDefaultDedication
        ? DEFAULT_MUSEUM_CONFIG.dedicationMessage
        : rawDedication;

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
  const rawCard = raw?.cardStyle;
  const cardPreset =
    rawCard?.preset === 'rose_blush' ||
    rawCard?.preset === 'champagne_gold' ||
    rawCard?.preset === 'custom'
      ? rawCard.preset
      : 'midnight_velvet';
  const cardBg =
    typeof rawCard?.cardBg === 'string' && /^#[0-9a-f]{6}$/i.test(rawCard.cardBg.trim())
      ? rawCard.cardBg.trim()
      : DEFAULT_MUSEUM_CONFIG.cardStyle.cardBg;
  const accentColor =
    typeof rawCard?.accentColor === 'string' && /^#[0-9a-f]{6}$/i.test(rawCard.accentColor.trim())
      ? rawCard.accentColor.trim()
      : DEFAULT_MUSEUM_CONFIG.cardStyle.accentColor;
  const photos = raw?.photos && raw.photos.length > 0
    ? raw.photos.map((photo, index) => {
        const defaultPhoto = DEFAULT_MUSEUM_CONFIG.photos[index];
        if (!defaultPhoto) return photo;
        return {
          ...defaultPhoto,
          ...photo,
          title: isLegacyFrameTitle(photo.title) ? defaultPhoto.title : photo.title,
          caption: isLegacyFrameCaption(photo.caption) ? defaultPhoto.caption : photo.caption,
          aspect: photo.aspect || defaultPhoto.aspect,
        };
      })
    : DEFAULT_MUSEUM_CONFIG.photos;

  return {
    ...DEFAULT_MUSEUM_CONFIG,
    ...raw,
    museumName,
    boyName,
    girlName,
    senderName: boyName,
    recipientName: girlName,
    dedicationMessage,
    musicVolume,
    theme,
    language,
    cardStyle: {
      preset: cardPreset,
      cardBg,
      accentColor,
    },
    plaqueFontStyle,
    plaqueTextColor,
    plaqueBgMode,
    photos,
  };
}

export function isLegacyFrameTitle(title?: string): boolean {
  if (!title) return false;
  return LEGACY_FRAME_TITLES.has(title.trim());
}

export function isLegacyFrameCaption(caption?: string): boolean {
  if (!caption) return false;
  return LEGACY_FRAME_CAPTIONS.has(caption.trim());
}

const LEGACY_FRAME_TITLES = new Set([
  'Where Our Story Began',
  'Your Warmest Smile',
  'Side by Side',
  'Little Laughs Together',
  'Golden Hour With You',
  'Under Evening Lights',
  'Peace in Your Presence',
  'My Favorite Adventure',
  'All Our Tomorrows',
  'Forever With You',
]);

const LEGACY_FRAME_CAPTIONS = new Set([
  'The moment an ordinary day turned into my favorite memory with you.',
  'One look at you still makes the rest of the room fade away.',
  'Walking with you makes every quiet street feel like magic.',
  'My favorite sound in the entire world will always be your laugh.',
  'No sunset has ever glowed half as softly as you do beside me.',
  'Every wish I have ever sent into the night has carried your name.',
  'Even silence feels effortless when your hand is in mine.',
  'Anywhere in the world feels like home as long as you are there.',
  'Every memory behind us is just the preface to our forever.',
  'No matter how many galleries we fill, you will always be my greatest masterpiece.',
]);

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
