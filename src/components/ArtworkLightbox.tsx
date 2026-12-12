import { useEffect, useState } from 'react';
import { Heart, ImagePlus, X } from 'lucide-react';
import type { ArtworkItem, CardStyleConfig, MuseumLanguage } from '../types/museum';
import { resolveCardTheme } from '../config/cardThemes';
import { getTranslations } from '../i18n/translations';

interface ArtworkLightboxProps {
  artwork: ArtworkItem | null;
  canEdit: boolean;
  language: MuseumLanguage;
  cardStyle: CardStyleConfig;
  onClose: () => void;
  onOpenUploadFor: (artworkId: string) => void;
}

export function ArtworkLightbox({
  artwork,
  canEdit,
  language,
  cardStyle,
  onClose,
  onOpenUploadFor,
}: ArtworkLightboxProps) {
  const [src, setSrc] = useState(artwork?.imageUrl || artwork?.demoUrl || '');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setSrc(artwork?.imageUrl || artwork?.demoUrl || '');
    setImgFailed(false);
  }, [artwork?.id, artwork?.imageUrl, artwork?.demoUrl]);

  useEffect(() => {
    if (!artwork) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [artwork, onClose]);

  if (!artwork) return null;

  const [c1, c2] = artwork.fallbackColors || ['#f6e7e4', '#d8a69d'];
  const theme = resolveCardTheme(cardStyle);
  const t = getTranslations(language, { museumName: '', boyName: '', girlName: '' });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0b12]/76 px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
    >
      <div
        className="relative flex w-[min(94vw,36rem)] max-h-[90dvh] flex-col overflow-y-auto rounded-2xl border shadow-2xl transition-colors duration-200"
        style={{
          backgroundColor: theme.cardBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.lightbox.closeAria}
          className="absolute right-3 top-3 sm:right-4 sm:top-4 z-10 flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: theme.secondaryBtnBg,
            borderColor: theme.secondaryBorderColor,
            color: theme.secondaryBtnText,
          }}
        >
          <X className="h-5 w-5 sm:h-4 sm:w-4" />
        </button>

        <div
          className="flex max-h-[52dvh] items-center justify-center p-4 sm:p-6"
          style={{ backgroundColor: theme.photoMatBg }}
        >
          <div className="overflow-hidden rounded-sm border-4 border-[#c5a059] bg-white p-1.5 sm:p-2 shadow-md">
            {src && !imgFailed ? (
              <img
                src={src}
                alt={artwork.title}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (artwork.demoUrl && src !== artwork.demoUrl) {
                    setSrc(artwork.demoUrl);
                  } else {
                    setImgFailed(true);
                  }
                }}
                className="max-h-[42dvh] w-auto object-contain"
              />
            ) : (
              <div
                className="flex h-56 w-64 sm:h-72 sm:w-80 flex-col items-center justify-center gap-3 p-6 text-center"
                style={{
                  background: `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`,
                }}
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1c1917]/60">
                  {artwork.subtitle}
                </span>
                <p className="font-editorial text-2xl font-semibold italic text-[#1c1917]">
                  {artwork.title}
                </p>
                <Heart className="h-5 w-5 text-[#9f2b47] fill-current" />
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 p-5 sm:p-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <p
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: theme.eyebrowColor }}
            >
              {t.lightbox.memoryLabel(artwork.index)}
            </p>
            <h3
              id="lightbox-title"
              className="font-editorial text-2xl font-semibold"
              style={{ color: theme.textColor }}
            >
              {artwork.title}
            </h3>
            <p
              className="max-w-md text-base sm:text-sm leading-relaxed"
              style={{ color: theme.mutedTextColor }}
            >
              “{artwork.caption}”
            </p>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => onOpenUploadFor(artwork.id)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: theme.secondaryBtnBg,
                borderColor: theme.secondaryBorderColor,
                color: theme.secondaryBtnText,
              }}
            >
              <ImagePlus className="h-4 w-4" style={{ color: theme.accentColor }} />
              {t.lightbox.replacePhoto}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
