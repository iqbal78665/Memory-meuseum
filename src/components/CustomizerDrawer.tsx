import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  Globe,
  ImagePlus,
  Lock,
  Music,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { DEFAULT_MUSEUM_CONFIG, type MuseumConfig } from '../config/museumConfig';
import type {
  ArtworkItem,
  MuseumTheme,
  PlaqueBgMode,
  PlaqueFontStyle,
} from '../types/museum';
import type { AudioPlaybackSnapshot } from '../audio/romanticAudio';
import { CARD_THEME_PRESETS, resolveCardTheme } from '../config/cardThemes';
import {
  BENGALI_DEFAULT_DEDICATION,
  BENGALI_DEFAULT_PROPOSAL,
} from '../i18n/translations';

interface CustomizerDrawerProps {
  open: boolean;
  unlocked: boolean;
  config: MuseumConfig;
  artworks: ArtworkItem[];
  onUnlock: () => void;
  onClose: () => void;
  onUpdateConfig: (patch: Partial<MuseumConfig>) => void;
  onUpdateArtworkMeta: (artworkId: string, title: string, caption: string) => void;
  onUploadSingle: (artworkId: string, file: File) => Promise<void>;
  onUploadBatch: (files: FileList) => Promise<void>;
  onSaveAll: () => Promise<void>;
  onExportZip: () => Promise<void>;
  onExportConfig: () => Promise<void>;
  onResetAll: () => Promise<void>;
  onPreviewRecipient: () => void;
  storageError: string | null;
  musicTrackName: string | null;
  musicSourceKind: 'custom' | 'public' | 'default';
  musicFileSize: number | null;
  audioSnap: AudioPlaybackSnapshot;
  onUploadMusic: (file: File) => Promise<void>;
  onRemoveMusic: () => Promise<void>;
  onToggleMusicPreview: () => void;
  onSeekMusic: (seconds: number) => void;
}

const ADMIN_PIN = '1234';

const THEME_OPTIONS: Array<{
  id: MuseumTheme;
  label: string;
  description: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'sunlit',
    label: 'Sunlit Marble',
    description: 'Bright white marble, soft daylight & golden dust',
    swatches: ['#f9f6f0', '#d1b06b', '#16161a'],
  },
  {
    id: 'midnight',
    label: 'Midnight Gold',
    description: 'Obsidian-navy walls, warm spotlights, candles & fireflies',
    swatches: ['#12141d', '#ffbe55', '#262b3a'],
  },
  {
    id: 'sunset',
    label: 'Sunset Rose',
    description: 'Blush-ivory walls, amber beams, rose-gold & drifting petals',
    swatches: ['#f7e6e1', '#e0a99a', '#f7b2c4'],
  },
];

const FONT_STYLE_OPTIONS: Array<{
  id: PlaqueFontStyle;
  label: string;
  subtitle: string;
  previewFamily: string;
}> = [
  {
    id: 'sans',
    label: 'Modern Bold Sans',
    subtitle: 'Montserrat & Inter',
    previewFamily: '"Montserrat", "Inter", sans-serif',
  },
  {
    id: 'serif',
    label: 'Classic Royal Serif',
    subtitle: 'Playfair Display',
    previewFamily: '"Playfair Display", Georgia, serif',
  },
  {
    id: 'script',
    label: 'Romantic Script',
    subtitle: 'Dancing Script',
    previewFamily: '"Dancing Script", cursive',
  },
  {
    id: 'display',
    label: 'Editorial Display',
    subtitle: 'Cinzel Uppercase',
    previewFamily: '"Cinzel", Georgia, serif',
  },
];

const COLOR_SWATCHES: Array<{ label: string; hex: string; recommendedBg?: PlaqueBgMode }> = [
  { label: 'Crisp White', hex: '#ffffff', recommendedBg: 'dark' },
  { label: 'Royal Gold', hex: '#ffd166', recommendedBg: 'dark' },
  { label: 'Rose Blush', hex: '#ff8fab', recommendedBg: 'dark' },
  { label: 'Jet Black', hex: '#0f172a', recommendedBg: 'light' },
];

function FrameThumbnail({ art }: { art: ArtworkItem }) {
  const [src, setSrc] = useState(art.imageUrl || art.demoUrl || '');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(art.imageUrl || art.demoUrl || '');
    setFailed(false);
  }, [art.imageUrl, art.demoUrl]);

  const [c1, c2] = art.fallbackColors || ['#f6e7e4', '#d8a69d'];
  if (!src || failed) {
    return (
      <div
        className="flex h-full w-full items-center justify-center text-[11px] font-semibold text-[#1c1917]/75"
        style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}
      >
        #{art.index}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={art.title}
      referrerPolicy="no-referrer"
      onError={() => {
        if (art.demoUrl && src !== art.demoUrl) {
          setSrc(art.demoUrl);
        } else {
          setFailed(true);
        }
      }}
      className="h-full w-full object-cover"
    />
  );
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function CustomizerDrawer({
  open,
  unlocked,
  config,
  artworks,
  onUnlock,
  onClose,
  onUpdateConfig,
  onUpdateArtworkMeta,
  onUploadSingle,
  onUploadBatch,
  onSaveAll,
  onExportZip,
  onExportConfig,
  onResetAll,
  onPreviewRecipient,
  storageError,
  musicTrackName,
  musicSourceKind,
  musicFileSize,
  audioSnap,
  onUploadMusic,
  onRemoveMusic,
  onToggleMusicPreview,
  onSeekMusic,
}: CustomizerDrawerProps) {
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [musicError, setMusicError] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const batchRef = useRef<HTMLInputElement>(null);
  const musicInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setPinInput('');
      setPinError(false);
      setStatusMsg(null);
      setMusicError(null);
      setOperationError(null);
    }
  }, [open]);

  if (!open) return null;

  const recipientUrl = `${window.location.origin}${window.location.pathname}`;

  const copyRecipientLink = async () => {
    try {
      await navigator.clipboard.writeText(recipientUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Ignore
    }
  };

  const runAdminAction = async (action: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    setOperationError(null);
    try {
      await action();
      setStatusMsg(successMessage);
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : 'The requested action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePinChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 4);
    setPinInput(clean);
    setPinError(false);
    if (clean === ADMIN_PIN) {
      onUnlock();
    } else if (clean.length === 4) {
      setPinError(true);
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === ADMIN_PIN) {
      onUnlock();
    } else {
      setPinError(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end bg-[#141110]/55"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customizer-title"
    >
      <aside
        className="flex h-[92dvh] sm:h-full w-full sm:max-w-md flex-col rounded-t-3xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-[#c5a059]/35 bg-[#fbf8f3] pb-[env(safe-area-inset-bottom)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mx-auto mt-2.5 mb-0.5 h-1.5 w-10 shrink-0 rounded-full bg-[#1c1917]/20 sm:hidden"
          aria-hidden="true"
        />
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1c1917]/10 px-5 py-3.5 sm:py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8b6f47]">
              Museum Admin Studio
            </p>
            <h2 id="customizer-title" className="font-editorial text-xl sm:text-2xl font-semibold text-[#1c1917]">
              {unlocked ? 'Customize & Upload Photos' : 'Admin Passcode'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin studio"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#1c1917]/15 bg-white text-[#44403c] hover:bg-[#efeae0] cursor-pointer"
          >
            <X className="h-5 w-5 sm:h-4 sm:w-4" />
          </button>
        </div>

        {!unlocked ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-8 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c5a059]/40 bg-[#f6efe4] text-[#9f2b47]">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="font-editorial text-2xl font-semibold text-[#1c1917]">
              Enter Admin PIN
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#57534e]">
              Enter the 4-digit passcode to upload couple photos, edit captions, and customize messages.
            </p>

            <form onSubmit={handlePinSubmit} className="mt-5 w-full max-w-[220px] space-y-3">
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                maxLength={4}
                value={pinInput}
                onChange={(e) => handlePinChange(e.target.value)}
                placeholder="••••"
                aria-label="Admin 4-digit PIN"
                className="w-full rounded-xl border border-[#1c1917]/20 bg-white px-4 py-3 text-center text-lg font-semibold tracking-[0.5em] text-[#1c1917] focus:outline-none focus:ring-2 focus:ring-[#9f2b47]/40"
              />
              {pinError && (
                <p className="text-xs font-medium text-[#9f2b47]">
                  Incorrect PIN — try 1234
                </p>
              )}
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-xl bg-[#1c1917] py-2.5 text-sm sm:text-xs font-semibold text-white hover:bg-[#292524] cursor-pointer"
              >
                Unlock Studio
              </button>
              <p className="text-[11px] text-[#78716c]">Default PIN: 1234</p>
            </form>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
            {/* Language Switcher (English / বাংলা) */}
            <section className="space-y-2.5">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                  <Globe className="h-3.5 w-3.5 text-[#9f2b47]" />
                  Language · ভাষা
                </h3>
                <p className="mt-0.5 text-[11px] text-[#78716c]">
                  Switch all UI cards, buttons, emotes, and the proposal screen between English and Bengali.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={config.language === 'en'}
                  onClick={() => {
                    onUpdateConfig({ language: 'en' });
                    setStatusMsg('Switched museum language to English.');
                  }}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    config.language === 'en'
                      ? 'border-[#9f2b47] bg-[#fdf2f4] text-[#1c1917] ring-2 ring-[#9f2b47]/20'
                      : 'border-[#1c1917]/15 bg-white text-[#44403c] hover:bg-[#fcf9f4]'
                  }`}
                >
                  <span>English (EN)</span>
                </button>
                <button
                  type="button"
                  aria-pressed={config.language === 'bn'}
                  onClick={() => {
                    onUpdateConfig({ language: 'bn' });
                    setStatusMsg('ভাষা বাংলায় পরিবর্তন করা হয়েছে।');
                  }}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    config.language === 'bn'
                      ? 'border-[#9f2b47] bg-[#fdf2f4] text-[#1c1917] ring-2 ring-[#9f2b47]/20'
                      : 'border-[#1c1917]/15 bg-white text-[#44403c] hover:bg-[#fcf9f4]'
                  }`}
                >
                  <span>বাংলা (Bengali)</span>
                </button>
              </div>
            </section>

            {/* Section 1: Museum Lighting Theme */}
            <section className="space-y-3 border-t border-[#1c1917]/10 pt-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                  1. Museum Lighting Theme
                </h3>
                <p className="mt-0.5 text-[11px] text-[#78716c]">
                  Switch the 3D gallery walls, lighting, frames, and atmosphere live.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {THEME_OPTIONS.map((option) => {
                  const active = config.theme === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        onUpdateConfig({ theme: option.id });
                        setStatusMsg(`Switched 3D museum theme to ${option.label}.`);
                      }}
                      aria-pressed={active}
                      className={`relative flex min-h-[44px] flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#9f2b47] bg-[#fdf2f4] ring-2 ring-[#9f2b47]/25 shadow-sm'
                          : 'border-[#1c1917]/15 bg-white hover:border-[#c5a059]/60 hover:bg-[#fcf9f4]'
                      }`}
                    >
                      <div className="mb-2 flex w-full items-center justify-between gap-1.5">
                        <div className="flex items-center -space-x-1">
                          {option.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="h-4 w-4 rounded-full border border-black/15 shadow-xs"
                              style={{ backgroundColor: hex }}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        {active && (
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#9f2b47] text-white">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#1c1917] leading-tight">
                        {option.label}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#78716c]">
                        {option.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Section 2: Welcome & Modal Card Style */}
            <section className="space-y-3 border-t border-[#1c1917]/10 pt-5">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                  <Palette className="h-3.5 w-3.5 text-[#9f2b47]" />
                  2. Welcome &amp; Modal Card Style
                </h3>
                <p className="mt-0.5 text-[11px] text-[#78716c]">
                  Restyles the Welcome Gate, Photo Lightbox, and Yes/No Proposal Card instantly.
                </p>
              </div>

              {/* Live Card Theme Mini Preview */}
              {(() => {
                const resolved = resolveCardTheme(config.cardStyle);
                return (
                  <div
                    className="rounded-xl border px-4 py-3 text-center shadow-md transition-colors duration-200"
                    style={{
                      backgroundColor: resolved.cardBg,
                      borderColor: resolved.borderColor,
                      color: resolved.textColor,
                    }}
                  >
                    <p
                      className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                      style={{ color: resolved.eyebrowColor }}
                    >
                      {config.language === 'bn'
                        ? `আমাদের জাদুঘর · ${config.girlName.trim() || 'আফরিন'}-এর জন্য`
                        : `${config.museumName.trim() || 'Our Museum'} · For ${config.girlName.trim() || 'Afrin'}`}
                    </p>
                    <p className="mt-1 font-editorial text-lg font-semibold leading-tight">
                      {config.language === 'bn'
                        ? 'স্বাগতম ও প্রপোজাল কার্ড প্রিভিউ'
                        : 'Welcome & Proposal Card Preview'}
                    </p>
                    <div className="mt-2 flex justify-center">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: resolved.accentColor,
                          color: resolved.accentTextColor,
                          boxShadow: resolved.accentGlow,
                        }}
                      >
                        <Sparkles className="h-3 w-3" />
                        {config.language === 'bn'
                          ? 'জাদুঘরে প্রবেশ করো ✨'
                          : 'Tap to Enter Museum'}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* 4 Luxury Card Presets */}
              <div className="grid grid-cols-2 gap-2">
                {CARD_THEME_PRESETS.map((preset) => {
                  const active = config.cardStyle.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        onUpdateConfig({
                          cardStyle: {
                            preset: preset.id,
                            cardBg: preset.cardBg,
                            accentColor: preset.accentColor,
                          },
                        });
                        setStatusMsg(`Updated Welcome & Modal cards to ${preset.labelEn}.`);
                      }}
                      className={`relative flex min-h-[48px] flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#9f2b47] bg-[#fdf2f4] ring-2 ring-[#9f2b47]/20 shadow-sm'
                          : 'border-[#1c1917]/15 bg-white hover:border-[#c5a059]/60'
                      }`}
                    >
                      <div className="mb-1.5 flex w-full items-center justify-between gap-1">
                        <div className="flex items-center -space-x-1">
                          {preset.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="h-3.5 w-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: hex }}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        {active && (
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#9f2b47] text-white">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-[#1c1917] leading-tight">
                        {preset.labelEn}
                      </span>
                      <span className="mt-0.5 text-[10px] leading-snug text-[#78716c]">
                        {preset.descEn}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  aria-pressed={config.cardStyle.preset === 'custom'}
                  onClick={() => {
                    onUpdateConfig({
                      cardStyle: {
                        preset: 'custom',
                        cardBg: config.cardStyle.cardBg || '#14121d',
                        accentColor: config.cardStyle.accentColor || '#c94a6a',
                      },
                    });
                    setStatusMsg('Enabled Custom Card Color mode.');
                  }}
                  className={`relative flex min-h-[48px] flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                    config.cardStyle.preset === 'custom'
                      ? 'border-[#9f2b47] bg-[#fdf2f4] ring-2 ring-[#9f2b47]/20 shadow-sm'
                      : 'border-[#1c1917]/15 bg-white hover:border-[#c5a059]/60'
                  }`}
                >
                  <div className="mb-1.5 flex w-full items-center justify-between gap-1">
                    <div className="flex items-center -space-x-1">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/20"
                        style={{ backgroundColor: config.cardStyle.cardBg }}
                        aria-hidden="true"
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/20"
                        style={{ backgroundColor: config.cardStyle.accentColor }}
                        aria-hidden="true"
                      />
                    </div>
                    {config.cardStyle.preset === 'custom' && (
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#9f2b47] text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[#1c1917] leading-tight">
                    Custom Card Color
                  </span>
                  <span className="mt-0.5 text-[10px] leading-snug text-[#78716c]">
                    Pick any card &amp; button shade with auto-contrast text
                  </span>
                </button>
              </div>

              {/* Custom Color Pickers (Always accessible; changing either activates Custom mode) */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#1c1917]/12 bg-white p-2.5">
                <label className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[#1c1917]/10 bg-[#fbf8f3] px-2.5 py-1.5 cursor-pointer">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-semibold text-[#1c1917]">
                      Card Color
                    </span>
                    <span className="block font-mono text-[10px] uppercase text-[#78716c]">
                      {config.cardStyle.cardBg}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={config.cardStyle.cardBg}
                    aria-label="Custom card background color"
                    onChange={(e) =>
                      onUpdateConfig({
                        cardStyle: {
                          preset: 'custom',
                          cardBg: e.target.value,
                          accentColor: config.cardStyle.accentColor,
                        },
                      })
                    }
                    className="h-7 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>

                <label className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[#1c1917]/10 bg-[#fbf8f3] px-2.5 py-1.5 cursor-pointer">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-semibold text-[#1c1917]">
                      Button Accent
                    </span>
                    <span className="block font-mono text-[10px] uppercase text-[#78716c]">
                      {config.cardStyle.accentColor}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={config.cardStyle.accentColor}
                    aria-label="Custom button accent color"
                    onChange={(e) =>
                      onUpdateConfig({
                        cardStyle: {
                          preset: 'custom',
                          cardBg: config.cardStyle.cardBg,
                          accentColor: e.target.value,
                        },
                      })
                    }
                    className="h-7 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </section>

            {/* Section 3: Plaque Typography & Colors */}
            <section className="space-y-3 border-t border-[#1c1917]/10 pt-5">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                  <Type className="h-3.5 w-3.5 text-[#9f2b47]" />
                  3. Plaque Typography &amp; Colors
                </h3>
                <p className="mt-0.5 text-[11px] text-[#78716c]">
                  Customize font style, ink color, and stone backing for the Dedication Plaque and all 10 captions.
                </p>
              </div>

              {/* Live Mini Plaque Preview */}
              {(() => {
                const isDarkBg = config.plaqueBgMode !== 'light';
                const activeFont =
                  FONT_STYLE_OPTIONS.find((f) => f.id === config.plaqueFontStyle) ??
                  FONT_STYLE_OPTIONS[1];
                const rawInk = config.plaqueTextColor.toLowerCase();
                const previewTitleColor = isDarkBg
                  ? rawInk === '#0f172a'
                    ? '#ffd166'
                    : rawInk === '#ffffff'
                      ? '#ffd166'
                      : config.plaqueTextColor
                  : rawInk === '#ffffff' || rawInk === '#ffd166'
                    ? '#0f172a'
                    : config.plaqueTextColor;
                const previewBodyColor = isDarkBg
                  ? rawInk === '#0f172a'
                    ? '#ffffff'
                    : config.plaqueTextColor
                  : rawInk === '#ffffff' || rawInk === '#ffd166'
                    ? '#0f172a'
                    : config.plaqueTextColor;

                return (
                  <div
                    className="rounded-xl border-2 px-4 py-3 text-center shadow-sm transition-colors"
                    style={{
                      backgroundColor: isDarkBg ? '#121216' : '#faf7f2',
                      borderColor: isDarkBg ? '#d4af37' : '#b89042',
                    }}
                  >
                    <p
                      className="text-[10px] font-bold uppercase tracking-[0.22em]"
                      style={{ color: previewTitleColor }}
                    >
                      Dedication Preview
                    </p>
                    <p
                      className="mt-1 text-lg font-bold leading-tight"
                      style={{
                        color: previewTitleColor,
                        fontFamily: activeFont.previewFamily,
                        fontStyle: config.plaqueFontStyle === 'serif' ? 'italic' : 'normal',
                        textTransform:
                          config.plaqueFontStyle === 'display' ? 'uppercase' : 'none',
                      }}
                    >
                      For {config.girlName.trim() || 'Afrin'}
                    </p>
                    <p
                      className="mt-1 text-xs font-semibold leading-snug"
                      style={{ color: previewBodyColor }}
                    >
                      “{config.dedicationMessage}”
                    </p>
                  </div>
                );
              })()}

              {/* 4 Font Style Presets */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-[#57534e]">
                  Font Style
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_STYLE_OPTIONS.map((font) => {
                    const active = config.plaqueFontStyle === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          onUpdateConfig({ plaqueFontStyle: font.id });
                          setStatusMsg(`Updated 3D plaques to ${font.label}.`);
                        }}
                        className={`flex min-h-[48px] flex-col items-start rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#9f2b47] bg-[#fdf2f4] ring-2 ring-[#9f2b47]/20'
                            : 'border-[#1c1917]/15 bg-white hover:border-[#c5a059]/60'
                        }`}
                      >
                        <span
                          className="text-sm font-bold text-[#1c1917] leading-tight"
                          style={{
                            fontFamily: font.previewFamily,
                            textTransform: font.id === 'display' ? 'uppercase' : 'none',
                          }}
                        >
                          {font.label}
                        </span>
                        <span className="mt-0.5 text-[10px] text-[#78716c]">
                          {font.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Plaque Background Toggle */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-[#57534e]">
                  Plaque Background
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={config.plaqueBgMode === 'dark'}
                    onClick={() => {
                      const nextColor =
                        config.plaqueTextColor.toLowerCase() === '#0f172a'
                          ? '#ffffff'
                          : config.plaqueTextColor;
                      onUpdateConfig({ plaqueBgMode: 'dark', plaqueTextColor: nextColor });
                      setStatusMsg('Switched plaques to Dark Charcoal (#121216).');
                    }}
                    className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      config.plaqueBgMode === 'dark'
                        ? 'border-[#9f2b47] bg-[#fdf2f4] text-[#1c1917] ring-2 ring-[#9f2b47]/20'
                        : 'border-[#1c1917]/15 bg-white text-[#44403c] hover:bg-[#fcf9f4]'
                    }`}
                  >
                    <span className="h-4 w-4 rounded-full border border-[#d4af37] bg-[#121216]" />
                    Dark Charcoal
                  </button>
                  <button
                    type="button"
                    aria-pressed={config.plaqueBgMode === 'light'}
                    onClick={() => {
                      const lower = config.plaqueTextColor.toLowerCase();
                      const nextColor =
                        lower === '#ffffff' || lower === '#ffd166'
                          ? '#0f172a'
                          : config.plaqueTextColor;
                      onUpdateConfig({ plaqueBgMode: 'light', plaqueTextColor: nextColor });
                      setStatusMsg('Switched plaques to Warm Ivory (#faf7f2).');
                    }}
                    className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      config.plaqueBgMode === 'light'
                        ? 'border-[#9f2b47] bg-[#fdf2f4] text-[#1c1917] ring-2 ring-[#9f2b47]/20'
                        : 'border-[#1c1917]/15 bg-white text-[#44403c] hover:bg-[#fcf9f4]'
                    }`}
                  >
                    <span className="h-4 w-4 rounded-full border border-[#b89042] bg-[#faf7f2]" />
                    Warm Ivory
                  </button>
                </div>
              </div>

              {/* Text Color Quick Swatches + Custom Color Picker */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#57534e]">
                    Plaque Ink Color
                  </span>
                  <span className="text-[10px] font-mono uppercase text-[#78716c]">
                    {config.plaqueTextColor}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_SWATCHES.map((swatch) => {
                    const active =
                      config.plaqueTextColor.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          const patch: Partial<MuseumConfig> = { plaqueTextColor: swatch.hex };
                          if (swatch.hex === '#0f172a' && config.plaqueBgMode === 'dark') {
                            patch.plaqueBgMode = 'light';
                          } else if (
                            (swatch.hex === '#ffffff' || swatch.hex === '#ffd166') &&
                            config.plaqueBgMode === 'light'
                          ) {
                            patch.plaqueBgMode = 'dark';
                          }
                          onUpdateConfig(patch);
                          setStatusMsg(`Updated plaque ink color to ${swatch.label}.`);
                        }}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                          active
                            ? 'border-[#9f2b47] bg-[#fdf2f4] text-[#1c1917] ring-1 ring-[#9f2b47]/30'
                            : 'border-[#1c1917]/15 bg-white text-[#44403c] hover:bg-[#fcf9f4]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        {swatch.label}
                      </button>
                    );
                  })}

                  <label className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#1c1917]/15 bg-white px-3 py-2 text-xs font-semibold text-[#44403c] hover:bg-[#fcf9f4] cursor-pointer">
                    <input
                      type="color"
                      value={config.plaqueTextColor}
                      aria-label="Custom plaque text color"
                      onChange={(e) => onUpdateConfig({ plaqueTextColor: e.target.value })}
                      className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span>Custom</span>
                  </label>
                </div>
              </div>
            </section>

            {/* Section 4: Names & Museum Branding */}
            <section className="space-y-3 border-t border-[#1c1917]/10 pt-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                  4. Names &amp; Museum Branding
                </h3>
                <p className="mt-0.5 text-[11px] text-[#78716c]">
                  Updates the header, welcome screen, 3D avatar name tags, pedestal plaque, and browser title.
                </p>
              </div>

              <div>
                <label
                  htmlFor="admin-museum-name"
                  className="block text-[11px] font-medium text-[#57534e] mb-1"
                >
                  Museum Name
                </label>
                <input
                  id="admin-museum-name"
                  type="text"
                  value={config.museumName}
                  onChange={(e) => onUpdateConfig({ museumName: e.target.value })}
                  placeholder="Our Museum"
                  className="min-h-[44px] w-full rounded-xl border border-[#1c1917]/15 bg-white px-3 py-2 text-base sm:text-sm text-[#1c1917] focus:outline-none focus:ring-2 focus:ring-[#9f2b47]/35"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="admin-boy-name"
                    className="block text-[11px] font-medium text-[#57534e] mb-1"
                  >
                    Boy Name
                  </label>
                  <input
                    id="admin-boy-name"
                    type="text"
                    value={config.boyName}
                    onChange={(e) => onUpdateConfig({ boyName: e.target.value })}
                    placeholder="Sheikh Iqbal"
                    className="min-h-[44px] w-full rounded-xl border border-[#1c1917]/15 bg-white px-3 py-2 text-base sm:text-sm text-[#1c1917] focus:outline-none focus:ring-2 focus:ring-[#9f2b47]/35"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-girl-name"
                    className="block text-[11px] font-medium text-[#57534e] mb-1"
                  >
                    Girl Name
                  </label>
                  <input
                    id="admin-girl-name"
                    type="text"
                    value={config.girlName}
                    onChange={(e) => onUpdateConfig({ girlName: e.target.value })}
                    placeholder="Afrin"
                    className="min-h-[44px] w-full rounded-xl border border-[#1c1917]/15 bg-white px-3 py-2 text-base sm:text-sm text-[#1c1917] focus:outline-none focus:ring-2 focus:ring-[#9f2b47]/35"
                  />
                </div>
              </div>
            </section>

            {/* Section 5: 10 Photo Upload Slots */}
            <section className="space-y-3 border-t border-[#1c1917]/10 pt-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                  5. Gallery Photos (Frame 1 – 10)
                </h3>
                <input
                  ref={batchRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = e.target.files;
                    if (!files || files.length === 0) return;
                    await runAdminAction(
                      () => onUploadBatch(files),
                      `Uploaded & compressed ${Math.min(files.length, 10)} photos into the 3D museum.`,
                    );
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => batchRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#9f2b47] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#88213a] cursor-pointer whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Bulk Upload
                </button>
              </div>

              <div className="space-y-3">
                {artworks.map((art) => (
                  <div
                    key={art.id}
                    className="rounded-xl border border-[#1c1917]/12 bg-white p-3 space-y-2"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-[#c5a059]/40 bg-[#f4efe7]">
                        <FrameThumbnail art={art} />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#8b6f47]">
                            Frame {art.index} ·{' '}
                            {art.placement === 'front_hero'
                              ? 'Hero Feature Wall'
                              : art.placement === 'front_wing'
                                ? art.wallSide === 'left'
                                  ? 'Front Left Wall'
                                  : 'Front Right Wall'
                                : art.wallSide === 'left'
                                  ? 'Left Wall'
                                  : 'Right Wall'}
                          </span>
                          <label className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1.5 rounded-lg border border-[#1c1917]/15 bg-[#fbf8f3] px-3 py-1.5 text-xs sm:text-[11px] font-semibold text-[#1c1917] hover:bg-[#efe9df] cursor-pointer whitespace-nowrap">
                            <ImagePlus className="h-3.5 w-3.5 text-[#9f2b47]" />
                            Upload / Change
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                await runAdminAction(
                                  () => onUploadSingle(art.id, file),
                                  `Updated Frame ${art.index} on the 3D gallery wall.`,
                                );
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                        <input
                          type="text"
                          value={art.title}
                          onChange={(e) => onUpdateArtworkMeta(art.id, e.target.value, art.caption)}
                          placeholder="Frame title"
                          className="min-h-[44px] sm:min-h-[34px] w-full rounded-lg border border-[#1c1917]/12 bg-[#fbf8f3] px-2.5 py-1.5 text-base sm:text-xs font-semibold text-[#1c1917]"
                        />
                      </div>
                    </div>

                    <input
                      type="text"
                      value={art.caption}
                      onChange={(e) => onUpdateArtworkMeta(art.id, art.title, e.target.value)}
                      placeholder="Romantic caption beneath frame"
                      className="min-h-[44px] sm:min-h-[36px] w-full rounded-lg border border-[#1c1917]/12 bg-[#fbf8f3] px-2.5 py-2 text-base sm:text-xs text-[#57534e]"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Section 6: Dedication & Proposal Messages */}
            <section className="space-y-3 border-t border-[#1c1917]/10 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                  6. Dedication &amp; Proposal Messages
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const girl = config.girlName.trim() || 'আফরিন';
                      const museum = config.museumName.trim() || 'আমাদের জাদুঘর';
                      onUpdateConfig({
                        welcomeTitle: `${museum} — ${girl}-এর জন্য ❤️`,
                        dedicationMessage: BENGALI_DEFAULT_DEDICATION,
                        proposalQuestion: BENGALI_DEFAULT_PROPOSAL,
                      });
                      setStatusMsg('বাংলা শুভেচ্ছা ও প্রপোজাল বার্তা সেট করা হয়েছে।');
                    }}
                    className="min-h-[34px] rounded-lg border border-[#9f2b47]/30 bg-[#fdf2f4] px-2.5 py-1 text-[11px] font-semibold text-[#9f2b47] hover:bg-[#fbe4ea] cursor-pointer"
                  >
                    বাংলা ডিফল্ট বসাও
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const girl = config.girlName.trim() || 'Afrin';
                      const museum = config.museumName.trim() || 'Our Museum';
                      onUpdateConfig({
                        welcomeTitle: `${museum} — For ${girl} ❤️`,
                        dedicationMessage: DEFAULT_MUSEUM_CONFIG.dedicationMessage,
                        proposalQuestion: DEFAULT_MUSEUM_CONFIG.proposalQuestion,
                      });
                      setStatusMsg('Restored English default messages.');
                    }}
                    className="min-h-[34px] rounded-lg border border-[#1c1917]/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#57534e] hover:bg-[#f2ede4] cursor-pointer"
                  >
                    EN Default
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-[#78716c]">
                Edit in English or বাংলা (Bengali) directly below.
              </p>

              <div>
                <label className="block text-[11px] font-medium text-[#57534e] mb-1">
                  Welcome Screen Title
                </label>
                <input
                  type="text"
                  value={config.welcomeTitle}
                  onChange={(e) => onUpdateConfig({ welcomeTitle: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-[#1c1917]/15 bg-white px-3 py-2 text-base sm:text-sm text-[#1c1917]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#57534e] mb-1">
                  Central Pedestal Plaque Message (EN / বাংলা)
                </label>
                <textarea
                  rows={2}
                  value={config.dedicationMessage}
                  onChange={(e) => onUpdateConfig({ dedicationMessage: e.target.value })}
                  className="w-full rounded-xl border border-[#1c1917]/15 bg-white px-3 py-2.5 text-base sm:text-sm text-[#1c1917] resize-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#57534e] mb-1">
                  Final Yes/No Question
                </label>
                <input
                  type="text"
                  value={config.proposalQuestion}
                  onChange={(e) => onUpdateConfig({ proposalQuestion: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-[#1c1917]/15 bg-white px-3 py-2 text-base sm:text-sm text-[#1c1917]"
                />
              </div>
            </section>

            {/* Section 7: Background Music & Custom MP3 Upload */}
            <section className="space-y-3 border-t border-[#1c1917]/10 pt-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                  7. Background Music
                </h3>
                <p className="mt-0.5 text-[11px] text-[#78716c]">
                  Upload your favorite romantic Hindi MP3 song (up to ~6 MB) or keep the gentle piano chime.
                </p>
              </div>

              <div className="rounded-xl border border-[#1c1917]/12 bg-white p-3.5 space-y-3">
                {/* Active Song Header & Preview Controls */}
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#c5a059]/40 bg-[#fcf7ed] text-[#9f2b47]">
                      <Music className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1c1917]">
                        {musicSourceKind === 'custom' && musicTrackName
                          ? musicTrackName
                          : musicSourceKind === 'public'
                            ? 'bg-song.mp3'
                            : 'Default Romantic Piano Chime'}
                      </p>
                      <p className="text-[11px] text-[#78716c]">
                        {musicSourceKind === 'custom'
                          ? `Saved in browser${musicFileSize ? ` · ${(musicFileSize / (1024 * 1024)).toFixed(1)} MB` : ''}`
                          : musicSourceKind === 'public'
                            ? 'Loaded from /music/bg-song.mp3'
                            : 'Soft built-in ambient melody'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onToggleMusicPreview}
                    className={`inline-flex min-h-[44px] sm:min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                      audioSnap.isPlaying
                        ? 'bg-[#9f2b47] text-white'
                        : 'border border-[#1c1917]/15 bg-[#fbf8f3] text-[#1c1917] hover:bg-[#efe9df]'
                    }`}
                  >
                    {audioSnap.isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 text-[#9f2b47]" />
                        <span>Play</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Audio Scrubber when MP3 is loaded */}
                {musicSourceKind !== 'default' && audioSnap.duration > 0 && (
                  <div className="space-y-1">
                    <input
                      type="range"
                      min={0}
                      max={audioSnap.duration}
                      step={0.5}
                      value={Math.min(audioSnap.currentTime, audioSnap.duration)}
                      onChange={(e) => onSeekMusic(Number(e.target.value))}
                      aria-label="Song playback position"
                      className="w-full accent-[#9f2b47] cursor-pointer h-2"
                    />
                    <div className="flex justify-between text-[10px] font-medium text-[#78716c]">
                      <span>{formatTime(audioSnap.currentTime)}</span>
                      <span>{formatTime(audioSnap.duration)}</span>
                    </div>
                  </div>
                )}

                {/* Upload & Remove Buttons */}
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={musicInputRef}
                    type="file"
                    accept="audio/mp3,audio/mpeg,audio/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setMusicError(null);
                      setBusy(true);
                      try {
                        await onUploadMusic(file);
                        setStatusMsg(`Saved "${file.name}" for background playback.`);
                      } catch (err) {
                        setMusicError(
                          err instanceof Error ? err.message : 'Could not load this audio file.',
                        );
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => musicInputRef.current?.click()}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1c1917] px-3 py-2 text-xs font-semibold text-white hover:bg-[#292524] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#d1b06b]" />
                    Upload MP3 Song
                  </button>

                  <button
                    type="button"
                    disabled={busy || musicSourceKind === 'default'}
                    onClick={async () => {
                      setMusicError(null);
                      setBusy(true);
                      await onRemoveMusic();
                      setBusy(false);
                      setStatusMsg('Reset background music to Default Piano Chime.');
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#1c1917]/15 bg-[#fbf8f3] px-3 py-2 text-xs font-semibold text-[#57534e] hover:bg-[#efe9df] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer text-center"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Remove / Reset to Default Piano Chime</span>
                  </button>
                </div>

                {musicError && (
                  <p className="rounded-lg bg-[#9f2b47]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#9f2b47]">
                    {musicError}
                  </p>
                )}

                {/* Volume Slider (Default 40%) */}
                <div className="border-t border-[#1c1917]/10 pt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#57534e]">
                      <Volume2 className="h-3.5 w-3.5 text-[#9f2b47]" />
                      Default Volume
                    </span>
                    <span className="font-semibold text-[#1c1917]">
                      {Math.round(config.musicVolume * 100)}%
                      <span className="ml-1 font-normal text-[#78716c]">(soft 35%–45%)</span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.01}
                    value={config.musicVolume}
                    onChange={(e) => onUpdateConfig({ musicVolume: Number(e.target.value) })}
                    aria-label="Background music volume"
                    className="w-full accent-[#9f2b47] cursor-pointer h-2"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#c5a059]/35 bg-[#fcf7ed] px-3 py-2.5 text-[11px] leading-relaxed text-[#57534e]">
                <strong className="font-semibold text-[#1c1917]">Permanent Vercel Deployment:</strong>{' '}
                Drop your chosen <code className="rounded bg-white/80 px-1 py-0.5 text-[10px]">.mp3</code> file at{' '}
                <code className="rounded bg-white/80 px-1 py-0.5 text-[10px]">public/music/bg-song.mp3</code> before
                pushing to GitHub/Vercel (or click <strong>Export Permanent Config</strong> below) so anyone opening
                your Vercel link on mobile hears that exact song automatically.
              </div>
            </section>

            {/* Section 8: Save & Export for Permanent Vercel Sharing */}
            <section className="space-y-3 border-t border-[#1c1917]/10 pt-5 pb-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                8. Save &amp; Permanent Vercel Sharing
              </h3>

              <div className="rounded-xl border border-[#c5a059]/35 bg-[#fcf7ed] px-3 py-2.5 text-[11px] leading-relaxed text-[#57534e]">
                <p><strong className="font-semibold text-[#1c1917]">Step 1:</strong> Click “Export museumConfig.ts” and replace <code className="rounded bg-white/80 px-1 py-0.5">src/config/museumConfig.ts</code> in your project.</p>
                <p className="mt-1"><strong className="font-semibold text-[#1c1917]">Step 2 (Optional for MP3):</strong> Place your song at <code className="rounded bg-white/80 px-1 py-0.5">public/music/bg-song.mp3</code>, then push to GitHub / Vercel.</p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAdminAction(onSaveAll, 'Saved changes to browser storage & refreshed 3D museum!')
                }
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#9f2b47] px-4 py-3 text-sm sm:text-xs font-semibold text-white hover:bg-[#88213a] disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                Save Changes
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAdminAction(
                    onExportZip,
                    'Exported museum-config.zip with museumConfig.ts + all photos!',
                  )
                }
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1c1917] px-4 py-3 text-sm sm:text-xs font-semibold text-white hover:bg-[#292524] disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#d1b06b]" />
                Export Permanent Config (museumConfig.ts + Photos)
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAdminAction(onExportConfig, 'Downloaded museumConfig.ts with all 10 compressed photos.')
                }
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#9f2b47]/35 bg-white px-4 py-3 text-sm sm:text-xs font-semibold text-[#9f2b47] hover:bg-[#9f2b47]/5 disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Export museumConfig.ts for Vercel
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onPreviewRecipient}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#1c1917]/15 bg-white px-3 py-2.5 text-xs font-semibold text-[#1c1917] hover:bg-[#f2ede4] cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5 text-[#9f2b47]" />
                  Preview Gate
                </button>

                <button
                  type="button"
                  onClick={copyRecipientLink}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#1c1917]/15 bg-white px-3 py-2.5 text-xs font-semibold text-[#1c1917] hover:bg-[#f2ede4] cursor-pointer"
                >
                  {copiedShare ? (
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedShare ? 'Copied URL' : 'Copy Share Link'}
                </button>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await runAdminAction(onResetAll, 'Restored all 10 demo gallery images & default text.');
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#1c1917]/12 bg-transparent py-2 text-xs font-medium text-[#57534e] hover:bg-[#efe9df] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Demo
              </button>
            </section>

            {storageError && (
              <p role="alert" className="rounded-lg bg-[#9f2b47]/10 px-3 py-2 text-xs font-medium text-[#9f2b47]">
                Storage error: {storageError}
              </p>
            )}
            {operationError && (
              <p role="alert" className="rounded-lg bg-[#9f2b47]/10 px-3 py-2 text-xs font-medium text-[#9f2b47]">
                {operationError}
              </p>
            )}
            {statusMsg && (
              <p className="rounded-lg bg-[#9f2b47]/10 px-3 py-2 text-xs font-medium text-[#9f2b47]">
                {statusMsg}
              </p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
