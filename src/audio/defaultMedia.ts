const publicMusicModules = import.meta.glob<string>(
  '/public/music/*.{mp3,wav,m4a,ogg,MP3,WAV,M4A,OGG}',
  { eager: true, query: '?url', import: 'default' },
);
const publicAudioModules = import.meta.glob<string>(
  '/public/audio/*.{mp3,wav,m4a,ogg,MP3,WAV,M4A,OGG}',
  { eager: true, query: '?url', import: 'default' },
);
const bundledAudioModules = import.meta.glob<string>(
  '/src/assets/**/*.{mp3,wav,m4a,ogg,mpeg,mpg,MP3,WAV,M4A,OGG,MPEG,MPG}',
  { eager: true, query: '?url', import: 'default' },
);

const audioCandidates = [
  ...Object.keys(publicMusicModules).map((path) => ({
    path,
    url: path.replace(/^\/public/, ''),
  })),
  ...Object.keys(publicAudioModules).map((path) => ({
    path,
    url: path.replace(/^\/public/, ''),
  })),
  ...Object.entries(bundledAudioModules).map(([path, url]) => ({ path, url })),
].sort((left, right) =>
  left.path.localeCompare(right.path, undefined, { numeric: true, sensitivity: 'base' }),
);

const CUSTOM_VOICE_PATH =
  '/src/assets/images/voice/WhatsApp Audio 2026-12-12 at 12.51.12.mpeg';
export const customVoiceUrl =
  bundledAudioModules[CUSTOM_VOICE_PATH] ??
  audioCandidates.find((candidate) => candidate.path === CUSTOM_VOICE_PATH)?.url ??
  null;

export const defaultAudioUrl = customVoiceUrl ?? audioCandidates[0]?.url ?? null;
export const DEFAULT_BACKGROUND_TRACK_URL = defaultAudioUrl;
