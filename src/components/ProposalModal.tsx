import { useCallback, useEffect, useState } from 'react';
import { Camera, Heart, Sparkles, X } from 'lucide-react';
import type { CardStyleConfig, MuseumLanguage } from '../types/museum';
import { resolveCardTheme } from '../config/cardThemes';
import {
  BENGALI_DEFAULT_DEDICATION,
  getTranslations,
} from '../i18n/translations';
import { DEFAULT_MUSEUM_CONFIG } from '../config/museumConfig';

interface ProposalModalProps {
  open: boolean;
  accepted: boolean;
  museumName: string;
  herName: string;
  myName: string;
  proposalQuestion: string;
  dedicationMessage: string;
  language: MuseumLanguage;
  cardStyle: CardStyleConfig;
  onAccept: () => void;
  onClose: () => void;
}

function CuteCatHoldingHeart({ happy }: { happy: boolean }) {
  return (
    <svg
      viewBox="0 0 220 200"
      className="h-36 w-40 sm:h-44 sm:w-48 mx-auto animate-gentle-bob select-none"
      aria-hidden="true"
    >
      <path
        d="M158 156 Q192 140 184 108"
        fill="none"
        stroke="#3d3531"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M158 156 Q192 140 184 108"
        fill="none"
        stroke="#f8f2ea"
        strokeWidth="5"
        strokeLinecap="round"
      />

      <path d="M56 72 L46 22 L92 50 Z" fill="#f8f2ea" stroke="#3d3531" strokeWidth="4" strokeLinejoin="round" />
      <path d="M164 72 L174 22 L128 50 Z" fill="#f8f2ea" stroke="#3d3531" strokeWidth="4" strokeLinejoin="round" />
      <path d="M60 66 L54 35 L84 52 Z" fill="#f4b6c6" />
      <path d="M160 66 L166 35 L136 52 Z" fill="#f4b6c6" />

      <ellipse cx="110" cy="146" rx="54" ry="44" fill="#f8f2ea" stroke="#3d3531" strokeWidth="4" />
      <ellipse cx="110" cy="84" rx="58" ry="46" fill="#f8f2ea" stroke="#3d3531" strokeWidth="4" />

      <ellipse cx="75" cy="95" rx="11" ry="6.5" fill="#f08aa3" opacity="0.55" />
      <ellipse cx="145" cy="95" rx="11" ry="6.5" fill="#f08aa3" opacity="0.55" />

      {happy ? (
        <>
          <path d="M80 82 Q88 72 96 82" fill="none" stroke="#292220" strokeWidth="4" strokeLinecap="round" />
          <path d="M124 82 Q132 72 140 82" fill="none" stroke="#292220" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="88" cy="80" r="7" fill="#292220" />
          <circle cx="132" cy="80" r="7" fill="#292220" />
          <circle cx="85.5" cy="77.5" r="2.5" fill="#ffffff" />
          <circle cx="129.5" cy="77.5" r="2.5" fill="#ffffff" />
        </>
      )}

      <circle cx="110" cy="90" r="3.5" fill="#e07a94" />
      <path
        d="M102 96 Q106 102 110 96 Q114 102 118 96"
        fill="none"
        stroke="#3d3531"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <g transform="translate(110, 146)">
        <path
          d="M0 24 C-38 -2 -32 -36 0 -14 C32 -36 38 -2 0 24 Z"
          fill="#d63f63"
          stroke="#9f2b47"
          strokeWidth="2.5"
        />
        <path
          d="M-14 -12 Q-8 -19 -2 -14"
          fill="none"
          stroke="#ffd8e2"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      <ellipse cx="82" cy="144" rx="14" ry="10" transform="rotate(20 82 144)" fill="#f8f2ea" stroke="#3d3531" strokeWidth="3.5" />
      <ellipse cx="138" cy="144" rx="14" ry="10" transform="rotate(-20 138 144)" fill="#f8f2ea" stroke="#3d3531" strokeWidth="3.5" />
    </svg>
  );
}

export function ProposalModal({
  open,
  accepted,
  museumName,
  herName,
  myName,
  proposalQuestion,
  dedicationMessage,
  language,
  cardStyle,
  onAccept,
  onClose,
}: ProposalModalProps) {
  const [noCount, setNoCount] = useState(0);
  const [noOffset, setNoOffset] = useState({ x: 0, y: 0 });
  const [cleanShotMode, setCleanShotMode] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const dodgeNo = useCallback(() => {
    setNoCount((c) => c + 1);
    const angle = Math.random() * Math.PI * 2;
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 480;
    const dist = isNarrow ? 22 + Math.random() * 26 : 38 + Math.random() * 52;
    setNoOffset({
      x: Math.round(Math.cos(angle) * dist),
      y: Math.round(Math.sin(angle) * (dist * 0.48)),
    });
  }, []);

  if (!open) return null;

  const t = getTranslations(language, {
    museumName,
    boyName: myName,
    girlName: herName,
  });
  const theme = resolveCardTheme(cardStyle);

  const noScale = Math.max(0.45, 1 - noCount * 0.14);
  const yesScale = Math.min(2.2, 1 + noCount * 0.25);
  const noPrompt = t.proposal.noPrompts[Math.min(noCount, t.proposal.noPrompts.length - 1)];
  const hideNoCompletely = noCount >= 5;
  const todayLabel = new Date().toLocaleDateString(language === 'bn' ? 'bn-BD' : undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const cleanQuestion = proposalQuestion.trim();
  const isDefaultEnQuestion =
    !cleanQuestion || cleanQuestion === DEFAULT_MUSEUM_CONFIG.proposalQuestion;
  const displayQuestion =
    language === 'bn' && isDefaultEnQuestion
      ? t.proposal.defaultQuestion
      : cleanQuestion || t.proposal.defaultQuestion;

  const cleanDedication = dedicationMessage.trim();
  const isDefaultEnDedication =
    !cleanDedication || cleanDedication === DEFAULT_MUSEUM_CONFIG.dedicationMessage;
  const displayDedication =
    language === 'bn' && isDefaultEnDedication
      ? BENGALI_DEFAULT_DEDICATION
      : cleanDedication || DEFAULT_MUSEUM_CONFIG.dedicationMessage;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0b12]/74 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="proposal-heading"
    >
      <div
        className="relative w-[min(92vw,28rem)] max-h-[85dvh] overflow-y-auto rounded-2xl border p-5 sm:p-8 text-center shadow-2xl transition-colors duration-200"
        style={{
          backgroundColor: theme.cardBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        {!cleanShotMode && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t.proposal.closeAria}
            className="absolute right-3 top-3 sm:right-4 sm:top-4 flex h-11 w-11 items-center justify-center rounded-xl border transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: theme.secondaryBtnBg,
              borderColor: theme.secondaryBorderColor,
              color: theme.secondaryBtnText,
            }}
          >
            <X className="h-5 w-5 sm:h-4 sm:w-4" />
          </button>
        )}

        {accepted ? (
          /* Celebratory Screenshot-Ready Keepsake Card */
          <div
            onClick={() => cleanShotMode && setCleanShotMode(false)}
            className="space-y-4 rounded-xl border p-5"
            style={{
              backgroundColor: theme.innerSurfaceBg,
              borderColor: theme.innerBorderColor,
            }}
          >
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: theme.eyebrowColor }}
            >
              {t.proposal.officialKeepsake} · {todayLabel}
            </p>

            <CuteCatHoldingHeart happy />

            <h2
              id="proposal-heading"
              className="font-editorial text-2xl sm:text-4xl font-semibold italic text-balance"
              style={{ color: theme.isDark ? '#f48ca7' : theme.accentColor }}
            >
              {t.proposal.acceptedTitle}
            </h2>

            <p
              className="font-editorial text-2xl font-semibold"
              style={{ color: theme.textColor }}
            >
              {myName.trim() || (language === 'bn' ? 'সঙ্গী' : 'Partner')} &amp;{' '}
              {herName.trim() || (language === 'bn' ? 'তুমি' : 'You')}
            </p>

            <p
              className="mx-auto max-w-xs text-sm sm:text-xs leading-relaxed italic"
              style={{ color: theme.mutedTextColor }}
            >
              “{displayDedication}”
            </p>

            {!cleanShotMode ? (
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-transform hover:scale-[1.01] cursor-pointer"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.accentTextColor,
                    boxShadow: theme.accentGlow,
                  }}
                >
                  <Heart className="h-4 w-4 fill-current" />
                  {t.proposal.celebrateBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setCleanShotMode(true)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90 cursor-pointer"
                  style={{
                    backgroundColor: theme.secondaryBtnBg,
                    borderColor: theme.secondaryBorderColor,
                    color: theme.secondaryBtnText,
                  }}
                >
                  <Camera className="h-3.5 w-3.5" />
                  {t.proposal.screenshotBtn}
                </button>
              </div>
            ) : (
              <p className="pt-1 text-[11px]" style={{ color: theme.eyebrowColor }}>
                {t.proposal.screenshotHint}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: theme.eyebrowColor }}
            >
              {t.proposal.forHer}
            </p>

            <CuteCatHoldingHeart happy={false} />

            <h2
              id="proposal-heading"
              className="font-editorial text-2xl sm:text-4xl font-semibold italic text-balance"
              style={{ color: theme.textColor }}
            >
              {displayQuestion}
            </h2>

            {noCount > 0 && (
              <p
                className="inline-flex items-center gap-1 text-sm font-semibold"
                style={{ color: theme.isDark ? '#f48ca7' : theme.accentColor }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {noPrompt}
              </p>
            )}

            <div className="relative flex min-h-[116px] flex-wrap items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={onAccept}
                style={{
                  transform: `scale(${yesScale})`,
                  backgroundColor: theme.accentColor,
                  color: theme.accentTextColor,
                  boxShadow: theme.accentGlow,
                }}
                className="z-10 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-base font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <Heart className="h-4 w-4 fill-current" />
                {t.proposal.yesBtn}
              </button>

              {!hideNoCompletely && (
                <button
                  type="button"
                  onMouseEnter={dodgeNo}
                  onClick={dodgeNo}
                  style={{
                    transform: `translate3d(${noOffset.x}px, ${noOffset.y}px, 0) scale(${noScale})`,
                    backgroundColor: theme.secondaryBtnBg,
                    borderColor: theme.secondaryBorderColor,
                    color: theme.secondaryBtnText,
                  }}
                  className="min-h-[44px] rounded-xl border px-5 py-2.5 text-sm font-medium transition-transform duration-150 cursor-pointer whitespace-nowrap"
                >
                  {noCount === 0 ? t.proposal.noBtn : noPrompt}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
