import type { CardStyleConfig, CardThemePreset } from '../types/museum';

export interface ResolvedCardTheme {
  isDark: boolean;
  cardBg: string;
  borderColor: string;
  textColor: string;
  mutedTextColor: string;
  eyebrowColor: string;
  accentColor: string;
  accentTextColor: string;
  accentGlow: string;
  innerSurfaceBg: string;
  innerBorderColor: string;
  secondaryBtnBg: string;
  secondaryBtnText: string;
  secondaryBorderColor: string;
  iconBadgeBg: string;
  photoMatBg: string;
}

export interface CardPresetMeta {
  id: CardThemePreset;
  labelEn: string;
  labelBn: string;
  descEn: string;
  descBn: string;
  cardBg: string;
  accentColor: string;
  swatches: [string, string, string];
}

export const CARD_THEME_PRESETS: CardPresetMeta[] = [
  {
    id: 'midnight_velvet',
    labelEn: 'Royal Midnight Velvet',
    labelBn: 'রয়্যাল মিডনাইট ভেলভেট',
    descEn: 'Obsidian-midnight glass, gold rim & rose-gold accent',
    descBn: 'অবসিডিয়ান-মিডনাইট, সোনালি বর্ডার ও রোজ-গোল্ড',
    cardBg: '#14121d',
    accentColor: '#c94a6a',
    swatches: ['#14121d', '#d4af37', '#c94a6a'],
  },
  {
    id: 'rose_blush',
    labelEn: 'Romantic Rose Blush',
    labelBn: 'রোমান্টিক রোজ ব্লাশ',
    descEn: 'Soft rose-petal pink with deep crimson accent',
    descBn: 'গোলাপ পাপড়ির আভা ও গাঢ় লাল রঙের ছোঁয়া',
    cardBg: '#fff0f5',
    accentColor: '#be123c',
    swatches: ['#fff0f5', '#fce7f3', '#be123c'],
  },
  {
    id: 'champagne_gold',
    labelEn: 'Champagne Gold & Silk',
    labelBn: 'শ্যাম্পেইন গোল্ড ও সিল্ক',
    descEn: 'Warm ivory-silk glass with rich antique gold',
    descBn: 'উষ্ণ আইভরি সিল্ক ও রাজকীয় সোনালি বর্ডার',
    cardBg: '#fbf7f0',
    accentColor: '#b45309',
    swatches: ['#fbf7f0', '#f5ede0', '#b45309'],
  },
];

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return [20, 18, 29];
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * ratioB);
  const toHex = (n: number) => Math.min(255, Math.max(0, n)).toString(16).padStart(2, '0');
  return `#${toHex(mix(r1, r2))}${toHex(mix(g1, g2))}${toHex(mix(b1, b2))}`;
}

export function resolveCardTheme(style?: Partial<CardStyleConfig> | null): ResolvedCardTheme {
  const preset: CardThemePreset =
    style?.preset === 'rose_blush' ||
    style?.preset === 'champagne_gold' ||
    style?.preset === 'custom'
      ? style.preset
      : 'midnight_velvet';

  if (preset === 'midnight_velvet') {
    return {
      isDark: true,
      cardBg: '#14121d',
      borderColor: 'rgba(212, 175, 55, 0.58)',
      textColor: '#faf5ee',
      mutedTextColor: '#d5cdc2',
      eyebrowColor: '#e7c973',
      accentColor: '#c94a6a',
      accentTextColor: '#ffffff',
      accentGlow: '0 10px 28px -6px rgba(201, 74, 106, 0.52)',
      innerSurfaceBg: '#1d192b',
      innerBorderColor: 'rgba(212, 175, 55, 0.34)',
      secondaryBtnBg: 'rgba(255, 255, 255, 0.08)',
      secondaryBtnText: '#f5efe6',
      secondaryBorderColor: 'rgba(255, 255, 255, 0.16)',
      iconBadgeBg: 'rgba(201, 74, 106, 0.18)',
      photoMatBg: '#0d0b14',
    };
  }

  if (preset === 'rose_blush') {
    return {
      isDark: false,
      cardBg: '#fff0f5',
      borderColor: 'rgba(190, 18, 60, 0.28)',
      textColor: '#2a1219',
      mutedTextColor: '#6d3d4b',
      eyebrowColor: '#be123c',
      accentColor: '#be123c',
      accentTextColor: '#ffffff',
      accentGlow: '0 10px 26px -6px rgba(190, 18, 60, 0.38)',
      innerSurfaceBg: '#fce7f3',
      innerBorderColor: 'rgba(190, 18, 60, 0.24)',
      secondaryBtnBg: '#ffffff',
      secondaryBtnText: '#4c1d2b',
      secondaryBorderColor: 'rgba(190, 18, 60, 0.2)',
      iconBadgeBg: '#fce7f3',
      photoMatBg: '#f9dce7',
    };
  }

  if (preset === 'champagne_gold') {
    return {
      isDark: false,
      cardBg: '#fbf7f0',
      borderColor: 'rgba(180, 83, 9, 0.42)',
      textColor: '#1c1917',
      mutedTextColor: '#57534e',
      eyebrowColor: '#b45309',
      accentColor: '#b45309',
      accentTextColor: '#ffffff',
      accentGlow: '0 10px 26px -6px rgba(180, 83, 9, 0.36)',
      innerSurfaceBg: '#f5ede0',
      innerBorderColor: 'rgba(180, 83, 9, 0.28)',
      secondaryBtnBg: '#ffffff',
      secondaryBtnText: '#292524',
      secondaryBorderColor: 'rgba(28, 25, 23, 0.15)',
      iconBadgeBg: '#fef3c7',
      photoMatBg: '#ede4d5',
    };
  }

  // Custom color theme with automatic WCAG high-contrast foreground resolution
  const cardBg = /^#[0-9a-f]{6}$/i.test(style?.cardBg || '') ? style!.cardBg! : '#14121d';
  const accentColor = /^#[0-9a-f]{6}$/i.test(style?.accentColor || '')
    ? style!.accentColor!
    : '#c94a6a';

  const bgLum = relativeLuminance(cardBg);
  const isDark = bgLum < 0.34;
  const accentLum = relativeLuminance(accentColor);
  const accentTextColor = accentLum > 0.44 ? '#141218' : '#ffffff';

  const textColor = isDark ? '#faf7f2' : '#181416';
  const mutedTextColor = isDark ? mixHex(cardBg, '#ffffff', 0.72) : mixHex(cardBg, '#141218', 0.68);
  const eyebrowColor = isDark
    ? mixHex(accentColor, '#fde68a', 0.42)
    : mixHex(accentColor, '#141218', 0.18);

  return {
    isDark,
    cardBg,
    borderColor: hexToRgba(accentColor, isDark ? 0.56 : 0.38),
    textColor,
    mutedTextColor,
    eyebrowColor,
    accentColor,
    accentTextColor,
    accentGlow: `0 10px 26px -6px ${hexToRgba(accentColor, 0.44)}`,
    innerSurfaceBg: isDark ? mixHex(cardBg, '#ffffff', 0.06) : mixHex(cardBg, '#000000', 0.035),
    innerBorderColor: hexToRgba(accentColor, 0.3),
    secondaryBtnBg: isDark ? 'rgba(255, 255, 255, 0.09)' : '#ffffff',
    secondaryBtnText: textColor,
    secondaryBorderColor: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(20, 18, 24, 0.16)',
    iconBadgeBg: hexToRgba(accentColor, isDark ? 0.2 : 0.12),
    photoMatBg: isDark ? mixHex(cardBg, '#000000', 0.28) : mixHex(cardBg, '#000000', 0.07),
  };
}
