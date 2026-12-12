import { useState } from 'react';
import { Check, Copy, Link2, Users, X } from 'lucide-react';
import type {
  CardStyleConfig,
  CharacterRole,
  MuseumLanguage,
  PeerStatus,
} from '../types/museum';
import { resolveCardTheme } from '../config/cardThemes';
import { getTranslations } from '../i18n/translations';

interface LiveRoomModalProps {
  open: boolean;
  herName: string;
  myName: string;
  activeRole: CharacterRole;
  roomCode: string;
  peerStatus: PeerStatus;
  statusMessage: string;
  language: MuseumLanguage;
  cardStyle: CardStyleConfig;
  onClose: () => void;
  onChangeRole: (role: CharacterRole) => void;
  onHostRoom: (code: string) => void;
  onJoinRoom: (code: string) => void;
  onDisconnect: () => void;
}

export function LiveRoomModal({
  open,
  herName,
  myName,
  activeRole,
  roomCode,
  peerStatus,
  statusMessage,
  language,
  cardStyle,
  onClose,
  onChangeRole,
  onHostRoom,
  onJoinRoom,
  onDisconnect,
}: LiveRoomModalProps) {
  const [joinInput, setJoinInput] = useState(roomCode);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const partnerRole: CharacterRole = activeRole === 'iqbal' ? 'afrin' : 'iqbal';
  const shareUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}&role=${partnerRole}`;
  const theme = resolveCardTheme(cardStyle);
  const t = getTranslations(language, {
    museumName: '',
    boyName: myName,
    girlName: herName,
  });

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback omitted intentionally
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0b12]/72 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-title"
    >
      <div
        className="relative w-[min(92vw,28rem)] max-h-[85dvh] overflow-y-auto rounded-2xl border p-5 sm:p-6 shadow-2xl transition-colors duration-200"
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
          aria-label={t.liveRoom.closeAria}
          className="absolute right-3 top-3 sm:right-4 sm:top-4 flex h-11 w-11 items-center justify-center rounded-xl border transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: theme.secondaryBtnBg,
            borderColor: theme.secondaryBorderColor,
            color: theme.secondaryBtnText,
          }}
        >
          <X className="h-5 w-5 sm:h-4 sm:w-4" />
        </button>

        <p
          className="text-xs font-semibold uppercase tracking-widest"
          style={{ color: theme.eyebrowColor }}
        >
          {t.liveRoom.eyebrow}
        </p>
        <h2
          id="room-title"
          className="mt-1 font-editorial text-2xl font-semibold"
          style={{ color: theme.textColor }}
        >
          {t.liveRoom.title}
        </h2>
        <p className="mt-1 text-base sm:text-sm" style={{ color: theme.mutedTextColor }}>
          {t.liveRoom.subtitle}
        </p>

        {/* Character Selector */}
        <div className="mt-4">
          <p
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: theme.mutedTextColor }}
          >
            {t.liveRoom.controllingLabel}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeRole('iqbal')}
              className="min-h-[44px] rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              style={
                activeRole === 'iqbal'
                  ? {
                      backgroundColor: theme.accentColor,
                      borderColor: theme.accentColor,
                      color: theme.accentTextColor,
                    }
                  : {
                      backgroundColor: theme.secondaryBtnBg,
                      borderColor: theme.secondaryBorderColor,
                      color: theme.secondaryBtnText,
                    }
              }
            >
              {myName.trim() || (language === 'bn' ? 'ছেলে' : 'Boy')}
            </button>
            <button
              type="button"
              onClick={() => onChangeRole('afrin')}
              className="min-h-[44px] rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              style={
                activeRole === 'afrin'
                  ? {
                      backgroundColor: theme.accentColor,
                      borderColor: theme.accentColor,
                      color: theme.accentTextColor,
                    }
                  : {
                      backgroundColor: theme.secondaryBtnBg,
                      borderColor: theme.secondaryBorderColor,
                      color: theme.secondaryBtnText,
                    }
              }
            >
              ❤️ {herName.trim() || (language === 'bn' ? 'মেয়ে' : 'Girl')}
            </button>
          </div>
        </div>

        {/* Status Summary */}
        <div
          className="mt-4 rounded-xl border px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: theme.innerSurfaceBg,
            borderColor: theme.innerBorderColor,
            color: theme.mutedTextColor,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold" style={{ color: theme.textColor }}>
              {peerStatus === 'connected'
                ? t.liveRoom.connected
                : peerStatus === 'waiting'
                  ? t.liveRoom.waiting
                  : peerStatus === 'connecting' || peerStatus === 'creating'
                    ? t.liveRoom.connecting
                    : t.liveRoom.solo}
            </span>
            <span className="font-mono text-[11px]" style={{ color: theme.eyebrowColor }}>
              {roomCode}
            </span>
          </div>
          {statusMessage && <p className="mt-1">{statusMessage}</p>}
        </div>

        {/* Host / Share Link */}
        <div className="mt-4 space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => onHostRoom(roomCode)}
              className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-opacity hover:opacity-95 cursor-pointer"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentTextColor,
                boxShadow: theme.accentGlow,
              }}
            >
              <Users className="h-4 w-4" />
              {peerStatus === 'solo' || peerStatus === 'error'
                ? t.liveRoom.startRoom
                : t.liveRoom.restartRoom}
            </button>
            <button
              type="button"
              onClick={copyShareLink}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: theme.secondaryBtnBg,
                borderColor: theme.secondaryBorderColor,
                color: theme.secondaryBtnText,
              }}
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? t.liveRoom.copied : t.liveRoom.copyLink}
            </button>
          </div>

          <div
            className="flex gap-2 pt-2 border-t"
            style={{ borderColor: theme.innerBorderColor }}
          >
            <input
              type="text"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
              placeholder={t.liveRoom.roomPlaceholder}
              maxLength={8}
              className="min-h-[44px] flex-1 rounded-xl border px-3 py-2 text-base sm:text-sm font-mono uppercase focus:outline-none"
              style={{
                backgroundColor: theme.innerSurfaceBg,
                borderColor: theme.secondaryBorderColor,
                color: theme.textColor,
              }}
            />
            <button
              type="button"
              onClick={() => onJoinRoom(joinInput)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: theme.secondaryBtnBg,
                borderColor: theme.secondaryBorderColor,
                color: theme.secondaryBtnText,
              }}
            >
              <Link2 className="h-3.5 w-3.5" />
              {t.liveRoom.join}
            </button>
          </div>

          {peerStatus !== 'solo' && (
            <button
              type="button"
              onClick={onDisconnect}
              className="min-h-[44px] w-full rounded-xl border bg-transparent py-2 text-xs font-medium transition-opacity hover:opacity-85 cursor-pointer"
              style={{
                borderColor: theme.secondaryBorderColor,
                color: theme.mutedTextColor,
              }}
            >
              {t.liveRoom.disconnect}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
