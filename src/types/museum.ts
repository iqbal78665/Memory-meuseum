export type CharacterRole = 'iqbal' | 'afrin';

export type MuseumTheme = 'sunlit' | 'midnight' | 'sunset';

export type PlaqueFontStyle = 'sans' | 'serif' | 'script' | 'display';

export type PlaqueBgMode = 'dark' | 'light';

export type MuseumLanguage = 'en' | 'bn';

export type CardThemePreset = 'midnight_velvet' | 'rose_blush' | 'champagne_gold' | 'custom';

export interface CardStyleConfig {
  preset: CardThemePreset;
  cardBg: string;
  accentColor: string;
}

export interface PlaqueStyleConfig {
  fontStyle: PlaqueFontStyle;
  textColor: string;
  bgMode: PlaqueBgMode;
}

export type EmoteType =
  | 'idle'
  | 'walk'
  | 'carry'
  | 'hug'
  | 'kiss'
  | 'propose'
  | 'slow_dance'
  | 'forehead_kiss'
  | 'heart_hands'
  | 'give_rose'
  | 'celebrate'
  | 'chat'
  | 'tea'
  | 'dinner';

export interface ArtworkItem {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  caption: string;
  aspect: 'landscape' | 'portrait';
  imageUrl?: string;
  demoUrl?: string;
  fallbackColors?: [string, string];
  proceduralKind?: 'rose_gold' | 'moon_botanical' | 'horizon_dusk' | 'love_letter';
  wallSide: 'left' | 'right';
  placement?: 'front_hero' | 'front_wing' | 'corridor';
  xPos?: number;
  yPos?: number;
  zPos: number;
  isCustom?: boolean;
}

export interface AvatarSnapshot {
  x: number;
  z: number;
  yaw: number;
  isMoving: boolean;
  emote: EmoteType;
}

export interface SpeechBubble {
  id: string;
  sender: CharacterRole;
  text: string;
  expiresAt: number;
}

export type PeerStatus = 'solo' | 'creating' | 'waiting' | 'connecting' | 'connected' | 'error';

export type PeerPayload =
  | {
      type: 'state';
      role: CharacterRole;
      x: number;
      z: number;
      yaw: number;
      isMoving: boolean;
      emote: EmoteType;
    }
  | {
      type: 'note';
      role: CharacterRole;
      text: string;
    }
  | {
      type: 'emote';
      role: CharacterRole;
      emote: EmoteType;
      walkTogether?: boolean;
    }
  | {
      type: 'proposal_yes';
    }
  | {
      type: 'proposal_no_count';
      count: number;
    };

export interface ProjectedLabel {
  visible: boolean;
  x: number;
  y: number;
}
