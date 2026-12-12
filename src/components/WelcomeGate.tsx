import { Heart, Sparkles } from 'lucide-react';
import type { CardStyleConfig, MuseumLanguage } from '../types/museum';
import { resolveCardTheme } from '../config/cardThemes';
import { getTranslations } from '../i18n/translations';

interface WelcomeGateProps {
  visible: boolean;
  museumName: string;
  welcomeTitle: string;
  herName: string;
  myName: string;
  language: MuseumLanguage;
  cardStyle: CardStyleConfig;
  onChangeLanguage: (lang: MuseumLanguage) => void;
  onEnter: () => void;
}

export function WelcomeGate({
  visible,
  museumName,
  welcomeTitle,
  herName,
  myName,
  language,
  cardStyle,
  onChangeLanguage,
  onEnter,
}: WelcomeGateProps) {
  if (!visible) return null;

  const cleanMuseum = museumName.trim() || (language === 'bn' ? 'আমাদের জাদুঘর' : 'Private Museum');
  const cleanHer = herName.trim() || (language === 'bn' ? 'তুমি' : 'You');
  const cleanMy = myName.trim() || (language === 'bn' ? 'আমি' : 'Me');

  const t = getTranslations(language, {
    museumName: cleanMuseum,
    boyName: cleanMy,
    girlName: cleanHer,
  });
  const theme = resolveCardTheme(cardStyle);

  const enAutoHeading = `${museumName.trim() || 'Private Museum'} — For ${herName.trim() || 'You'} ❤️`;
  const trimmedWelcome = welcomeTitle.trim();
  const isDefaultEnglishWelcome =
    !trimmedWelcome ||
    trimmedWelcome === 'Our Museum — For Afrin ❤️' ||
    trimmedWelcome === enAutoHeading;

  const resolvedHeading =
    language === 'bn' && isDefaultEnglishWelcome
      ? t.welcome.defaultHeading
      : trimmedWelcome || t.welcome.defaultHeading;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0b12]/72 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-heading"
    >
      <div
        className="relative w-[min(92vw,28.5rem)] max-h-[86dvh] overflow-y-auto rounded-2xl border p-6 sm:p-9 text-center shadow-2xl transition-colors duration-200"
        style={{
          backgroundColor: theme.cardBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        {/* Top-Right Language Pill Toggle */}
        <div
          className="mb-3 flex justify-end"
          role="group"
          aria-label="Language switcher"
        >
          <div
            className="inline-flex items-center rounded-full border p-0.5 text-[11px] font-semibold"
            style={{
              backgroundColor: theme.innerSurfaceBg,
              borderColor: theme.innerBorderColor,
            }}
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              aria-pressed={language === 'en'}
              className="min-h-[32px] rounded-full px-2.5 py-1 transition-colors cursor-pointer"
              style={
                language === 'en'
                  ? { backgroundColor: theme.accentColor, color: theme.accentTextColor }
                  : { color: theme.mutedTextColor }
              }
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('bn')}
              aria-pressed={language === 'bn'}
              className="min-h-[32px] rounded-full px-2.5 py-1 transition-colors cursor-pointer"
              style={
                language === 'bn'
                  ? { backgroundColor: theme.accentColor, color: theme.accentTextColor }
                  : { color: theme.mutedTextColor }
              }
            >
              বাংলা
            </button>
          </div>
        </div>

        <div
          className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border"
          style={{
            backgroundColor: theme.iconBadgeBg,
            borderColor: theme.borderColor,
            color: theme.accentColor,
          }}
        >
          <Heart className="h-5 w-5 fill-current" />
        </div>

        <p
          className="text-[11px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: theme.eyebrowColor }}
        >
          {t.welcome.subtitle}
        </p>

        <h1
          id="welcome-heading"
          className="mt-3 font-editorial text-2xl sm:text-4xl font-semibold leading-tight text-balance"
          style={{ color: theme.textColor }}
        >
          {resolvedHeading}
        </h1>

        <p
          className="mt-3 text-base sm:text-sm leading-relaxed"
          style={{ color: theme.mutedTextColor }}
        >
          {t.welcome.bodyPrefix}
          <span className="font-semibold" style={{ color: theme.textColor }}>
            {cleanMy}
          </span>
          {t.welcome.bodySuffix}
        </p>

        <button
          type="button"
          onClick={onEnter}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-base sm:text-sm font-semibold transition-transform hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
          style={{
            backgroundColor: theme.accentColor,
            color: theme.accentTextColor,
            boxShadow: theme.accentGlow,
          }}
        >
          <Sparkles className="h-4 w-4" />
          {t.welcome.enterButton}
        </button>

        <p className="mt-4 text-xs" style={{ color: theme.mutedTextColor }}>
          {t.welcome.hint}
        </p>
      </div>
    </div>
  );
}
