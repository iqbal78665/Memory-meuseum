import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Coffee,
  Compass,
  Flame,
  Footprints,
  Gem,
  Heart,
  Lock,
  MessageCircle,
  MessageCircleHeart,
  Moon,
  Pause,
  Send,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DEFAULT_ARTWORKS,
  STATIC_PUBLIC_PHOTO_URLS,
  clearSavedPhotoOverrides,
  loadSavedPhotoOverrides,
  resolvePublicPhotoUrl,
} from './data/artworks';
import {
  DEFAULT_MUSEUM_CONFIG,
  clearLocalMuseumConfig,
  isLegacyFrameCaption,
  isLegacyFrameTitle,
  loadLocalMuseumConfig,
  normalizeMuseumConfig,
  type MuseumConfig,
} from './config/museumConfig';
import { exportMuseumConfigZip } from './utils/zipExport';
import { exportMuseumConfigTs } from './utils/museumConfigExport';
import {
  blobToDataUrl,
  clearMuseumStorage,
  compressMuseumImage,
  dataUrlToBlob,
  loadMuseumConfig,
  loadMuseumPhotos,
  saveMuseumConfig,
  saveMuseumPhoto,
  saveMuseumPhotos,
} from './utils/museumStorage';
import type {
  ArtworkItem,
  CharacterRole,
  EmoteType,
  MuseumTheme,
  PeerStatus,
  SpeechBubble,
} from './types/museum';
import { MuseumCanvas, type MuseumSceneBridge } from './components/MuseumCanvas';
import { VirtualJoystick } from './components/VirtualJoystick';
import { ArtworkLightbox } from './components/ArtworkLightbox';
import { LiveRoomModal } from './components/LiveRoomModal';
import { ProposalModal } from './components/ProposalModal';
import { WelcomeGate } from './components/WelcomeGate';
import { CustomizerDrawer } from './components/CustomizerDrawer';
import { CouplePeerManager, generateRoomCode } from './net/peerSync';
import { romanticAudio, type AudioPlaybackSnapshot } from './audio/romanticAudio';
import {
  DEFAULT_PUBLIC_MUSIC_PATH,
  clearSavedCustomMusic,
  loadSavedCustomMusic,
  probeAudioExists,
  saveCustomMusicFile,
} from './audio/musicStorage';
import {
  BENGALI_DEFAULT_DEDICATION,
  BENGALI_DEFAULT_PROPOSAL,
  getTranslations,
} from './i18n/translations';

export default function App() {
  // Creator Customizer Mode is strictly gated behind /?edit=true
  const isEditMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('edit') === 'true';
  }, []);

  const [config, setConfig] = useState<MuseumConfig>(DEFAULT_MUSEUM_CONFIG);
  const [artworks, setArtworks] = useState<ArtworkItem[]>(DEFAULT_ARTWORKS);
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [hasEnteredMuseum, setHasEnteredMuseum] = useState(isEditMode);
  const [customizerOpen, setCustomizerOpen] = useState(isEditMode);
  const [adminUnlocked, setAdminUnlocked] = useState(isEditMode);

  const [activeRole, setActiveRole] = useState<CharacterRole>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('role') === 'afrin' ? 'afrin' : 'iqbal';
  });
  const [walkTogether, setWalkTogether] = useState(true);
  const [guidedTourActive, setGuidedTourActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [musicTrackName, setMusicTrackName] = useState<string | null>(null);
  const [musicSourceKind, setMusicSourceKind] = useState<'custom' | 'public' | 'default'>('default');
  const [musicFileSize, setMusicFileSize] = useState<number | null>(null);
  const [audioSnap, setAudioSnap] = useState<AudioPlaybackSnapshot>(() => romanticAudio.getSnapshot());

  // Modals & Lightbox
  const [selectedArtworkId, setSelectedArtworkId] = useState<string | null>(null);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [proposalOpen, setProposalOpen] = useState(false);
  const [proposalAccepted, setProposalAccepted] = useState(false);
  const [nearProposalScreen, setNearProposalScreen] = useState(false);
  const [movingIntoPlace, setMovingIntoPlace] = useState(false);

  // Cute Note Composer & Bistro Lounge State
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [bubbles, setBubbles] = useState<SpeechBubble[]>([]);
  const [activeLoungeMode, setActiveLoungeMode] = useState<'chat' | 'tea' | 'dinner' | null>(null);

  // Touch / Mobile detection for Virtual Joystick (< 768px or coarse pointer)
  const [showJoystick, setShowJoystick] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
  });

  // PeerJS Live Room State
  const [roomCode, setRoomCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room')?.toUpperCase() || generateRoomCode();
  });
  const [peerStatus, setPeerStatus] = useState<PeerStatus>('solo');
  const [peerMessage, setPeerMessage] = useState('');

  const bridgeRef = useRef<MuseumSceneBridge | null>(null);
  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const peerRef = useRef<CouplePeerManager | null>(null);
  const audioStartedRef = useRef(false);

  const selectedArtwork = useMemo(
    () => artworks.find((a) => a.id === selectedArtworkId) || null,
    [artworks, selectedArtworkId],
  );

  const t = useMemo(
    () =>
      getTranslations(config.language, {
        museumName: config.museumName,
        boyName: config.boyName,
        girlName: config.girlName,
      }),
    [config.language, config.museumName, config.boyName, config.girlName],
  );

  const effectiveDedicationMessage = useMemo(() => {
    const clean = config.dedicationMessage.trim();
    if (
      config.language === 'bn' &&
      (!clean || clean === DEFAULT_MUSEUM_CONFIG.dedicationMessage)
    ) {
      return BENGALI_DEFAULT_DEDICATION;
    }
    return config.dedicationMessage;
  }, [config.language, config.dedicationMessage]);

  const effectiveProposalQuestion = useMemo(() => {
    const clean = config.proposalQuestion.trim();
    if (
      config.language === 'bn' &&
      (!clean || clean === DEFAULT_MUSEUM_CONFIG.proposalQuestion)
    ) {
      return BENGALI_DEFAULT_PROPOSAL;
    }
    return config.proposalQuestion;
  }, [config.language, config.proposalQuestion]);

  const quickNotes = t.notePopover.quickNotes;

  useEffect(() => {
    document.documentElement.lang = config.language === 'bn' ? 'bn' : 'en';
    const museum = config.museumName.trim() || (config.language === 'bn' ? 'আমাদের জাদুঘর' : 'Private Museum');
    const girl = config.girlName.trim();
    const boy = config.boyName.trim();
    if (config.language === 'bn') {
      document.title = girl ? `${museum} — ${girl}-এর জন্য ❤️` : museum;
    } else if (girl && boy) {
      document.title = `${museum} — For ${girl}, By ${boy}`;
    } else if (girl) {
      document.title = `${museum} — For ${girl}`;
    } else {
      document.title = museum;
    }
  }, [config.language, config.museumName, config.girlName, config.boyName]);

  const showBubble = useCallback((sender: CharacterRole, text: string) => {
    const clean = text.trim().slice(0, 90);
    if (!clean) return;
    const id = `${sender}-${Date.now()}-${Math.random()}`;
    const expiresAt = Date.now() + 5500;
    setBubbles((prev) => [
      ...prev.filter((b) => b.sender !== sender),
      { id, sender, text: clean, expiresAt },
    ]);
  }, []);

  useEffect(() => {
    if (bubbles.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setBubbles((prev) => prev.filter((b) => b.expiresAt > now));
    }, 450);
    return () => clearInterval(timer);
  }, [bubbles.length]);

  // Cycle sweet romantic conversation bubbles while seated in Romantic Chat mode
  useEffect(() => {
    if (activeLoungeMode !== 'chat') return;
    const script = t.bubbles.chatScript;
    let step = 0;
    showBubble(script[0].sender, script[0].text);
    const timer = window.setInterval(() => {
      step = (step + 1) % script.length;
      showBubble(script[step].sender, script[step].text);
    }, 3600);
    return () => clearInterval(timer);
  }, [activeLoungeMode, t.bubbles.chatScript, showBubble]);

  useEffect(() => {
    const onResize = () => {
      const isTouch = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
      setShowJoystick(isTouch);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const unsub = romanticAudio.subscribe((snap) => {
      setAudioSnap(snap);
      setIsMuted(snap.isMuted);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unlockOnFirstGesture = () => {
      if (!audioStartedRef.current) {
        audioStartedRef.current = true;
        romanticAudio.setVolume(config.musicVolume);
        romanticAudio.unlockAndFadeIn(1.5);
        setIsMuted(false);
      }
      window.removeEventListener('pointerdown', unlockOnFirstGesture);
      window.removeEventListener('touchstart', unlockOnFirstGesture);
      window.removeEventListener('click', unlockOnFirstGesture);
    };

    window.addEventListener('pointerdown', unlockOnFirstGesture);
    window.addEventListener('touchstart', unlockOnFirstGesture);
    window.addEventListener('click', unlockOnFirstGesture);
    return () => {
      window.removeEventListener('pointerdown', unlockOnFirstGesture);
      window.removeEventListener('touchstart', unlockOnFirstGesture);
      window.removeEventListener('click', unlockOnFirstGesture);
    };
  }, [config.musicVolume]);

  useEffect(() => {
    romanticAudio.setVolume(config.musicVolume);
  }, [config.musicVolume]);

  // Hydrate defaults, IndexedDB edits, legacy browser edits, and custom/public MP3 music before showing the museum.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [savedMap, storedConfig, storedPhotos, savedMusic, hasPublicMusic] = await Promise.all([
          loadSavedPhotoOverrides(),
          loadMuseumConfig(),
          loadMuseumPhotos(),
          loadSavedCustomMusic(),
          probeAudioExists(DEFAULT_PUBLIC_MUSIC_PATH),
        ]);
        if (!active) return;

        const legacyConfig = loadLocalMuseumConfig();
        const mergedConfig = normalizeMuseumConfig({
          ...(legacyConfig || {}),
          ...(storedConfig || {}),
          photos: storedConfig?.photos?.length
            ? storedConfig.photos
            : legacyConfig?.photos?.length
              ? legacyConfig.photos
              : DEFAULT_MUSEUM_CONFIG.photos,
        });
        const publicPhotoUrls = await Promise.all(
          mergedConfig.photos.map((photo, index) =>
            resolvePublicPhotoUrl(
              STATIC_PUBLIC_PHOTO_URLS[index] || photo.file,
              index + 1,
            ),
          ),
        );
        if (!active) return;

        const hydratedArtworks: ArtworkItem[] = [];
        for (const [index, item] of DEFAULT_ARTWORKS.entries()) {
          const legacyPhoto = savedMap[item.id];
          const storedPhoto = storedPhotos[item.id];
          const configPhoto = mergedConfig.photos[index];
          const publicPhotoUrl = publicPhotoUrls[index];
          const imageData = storedPhoto
            ? await blobToDataUrl(storedPhoto.blob)
            : legacyPhoto?.dataUrl || null;
          const legacyTitle = legacyPhoto?.title;
          const legacyCaption = legacyPhoto?.caption;
          const title =
            legacyTitle && !isLegacyFrameTitle(legacyTitle)
              ? legacyTitle
              : configPhoto?.title && !isLegacyFrameTitle(configPhoto.title)
                ? configPhoto.title
                : item.title;
          const caption =
            legacyCaption && !isLegacyFrameCaption(legacyCaption)
              ? legacyCaption
              : configPhoto?.caption && !isLegacyFrameCaption(configPhoto.caption)
                ? configPhoto.caption
                : item.caption;
          const aspect = storedPhoto
            ? legacyPhoto?.aspect || configPhoto?.aspect || item.aspect
            : legacyPhoto?.aspect || configPhoto?.aspect || item.aspect;

          if (imageData) {
            if (!storedPhoto) await saveMuseumPhoto(item.id, dataUrlToBlob(imageData));
            hydratedArtworks.push({
              ...item,
              imageUrl: imageData,
              title,
              caption,
              aspect,
              isCustom: true,
            });
          } else if (publicPhotoUrl) {
            hydratedArtworks.push({
              ...item,
              imageUrl: publicPhotoUrl,
              title,
              caption,
              aspect,
            });
          } else {
            hydratedArtworks.push({
              ...item,
              imageUrl: item.demoUrl || item.imageUrl,
              title,
              caption,
              aspect,
            });
          }
        }

        setConfig(mergedConfig);
        setArtworks(hydratedArtworks);
        await saveMuseumConfig({
          ...mergedConfig,
          photos: hydratedArtworks.map((art, index) => ({
            ...mergedConfig.photos[index],
            id: art.id,
            title: art.title,
            caption: art.caption,
            aspect: art.aspect,
          })),
        });

        if (savedMusic) {
          setMusicSourceKind('custom');
          setMusicTrackName(savedMusic.fileName);
          setMusicFileSize(savedMusic.size);
          romanticAudio.setTrackSource({ blob: savedMusic.blob });
        } else if (hasPublicMusic) {
          setMusicSourceKind('public');
          setMusicTrackName(DEFAULT_PUBLIC_MUSIC_PATH.split('/').pop() || 'custom-voice');
          setMusicFileSize(null);
          romanticAudio.setTrackSource({ url: DEFAULT_PUBLIC_MUSIC_PATH });
        } else {
          setMusicSourceKind('public');
          setMusicTrackName(DEFAULT_PUBLIC_MUSIC_PATH.split('/').pop() || 'custom-voice');
          setMusicFileSize(null);
          romanticAudio.setTrackSource({ url: DEFAULT_PUBLIC_MUSIC_PATH });
        }
      } catch (error) {
        if (active) {
          setStorageError(
            error instanceof Error ? error.message : 'Could not restore saved museum data.',
          );
        }
      } finally {
        if (active) setIsHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const manager = new CouplePeerManager({
      onStatusChange: (status, msg) => {
        setPeerStatus(status);
        if (msg) setPeerMessage(msg);
      },
      onRemoteState: (snap) => {
        bridgeRef.current?.updateRemoteAvatar(snap);
      },
      onRemoteNote: (role, text) => {
        showBubble(role, text);
        romanticAudio.playSoftChime();
      },
      onRemoteEmote: (role, emote, wt) => {
        if (typeof wt === 'boolean') setWalkTogether(wt);
        bridgeRef.current?.triggerEmote(emote);
        if (emote === 'chat' || emote === 'tea' || emote === 'dinner') {
          setActiveLoungeMode(emote);
          if (emote === 'tea') {
            showBubble('iqbal', t.bubbles.teaBoy);
            showBubble('afrin', t.bubbles.teaGirl);
          } else if (emote === 'dinner') {
            showBubble('iqbal', t.bubbles.dinnerBoy);
            showBubble('afrin', t.bubbles.dinnerGirl);
          }
          return;
        }
        setActiveLoungeMode(null);
        if (emote === 'propose') {
          showBubble('iqbal', t.bubbles.pleaseSayYes);
        } else if (emote === 'carry') {
          showBubble('iqbal', t.bubbles.carryingYou);
        } else if (emote === 'hug') {
          bridgeRef.current?.emitHeartsAtCouple();
          showBubble(role, t.bubbles.comeHere);
        } else if (emote === 'kiss') {
          bridgeRef.current?.emitHeartsAtCouple();
          showBubble(role, t.bubbles.mwah);
        }
      },
      onRemoteProposalYes: () => {
        setProposalAccepted(true);
        setProposalOpen(true);
        bridgeRef.current?.startProposalCelebration();
        romanticAudio.playCelebrationChord();
      },
    });
    peerRef.current = manager;

    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    if (urlRoom) {
      manager.joinRoom(urlRoom);
    }

    return () => {
      manager.disconnect();
      peerRef.current = null;
    };
  }, [showBubble]);

  const ensureAudioStarted = useCallback(() => {
    if (!audioStartedRef.current) {
      audioStartedRef.current = true;
      romanticAudio.setVolume(config.musicVolume);
      romanticAudio.unlockAndFadeIn(1.5);
      setIsMuted(false);
    }
  }, [config.musicVolume]);

  const handleEnterMuseum = () => {
    setHasEnteredMuseum(true);
    audioStartedRef.current = true;
    romanticAudio.setVolume(config.musicVolume);
    romanticAudio.unlockAndFadeIn(1.5);
    setIsMuted(false);
    romanticAudio.playSoftChime();
  };

  const toggleMute = () => {
    const next = !isMuted;
    audioStartedRef.current = true;
    romanticAudio.setVolume(config.musicVolume);
    romanticAudio.setMuted(next);
    setIsMuted(next);
  };

  const handleUploadMusic = async (file: File) => {
    const saved = await saveCustomMusicFile(file);
    setMusicSourceKind('custom');
    setMusicTrackName(saved.fileName);
    setMusicFileSize(saved.size);
    romanticAudio.setVolume(config.musicVolume);
    romanticAudio.setTrackSource({ blob: saved.blob });
    audioStartedRef.current = true;
    romanticAudio.unlockAndFadeIn(0.9);
    setIsMuted(false);
  };

  const handleRemoveMusic = async () => {
    await clearSavedCustomMusic();
    setMusicSourceKind('public');
    setMusicTrackName(DEFAULT_PUBLIC_MUSIC_PATH.split('/').pop() || 'custom-voice');
    setMusicFileSize(null);
    romanticAudio.setTrackSource({ url: DEFAULT_PUBLIC_MUSIC_PATH });
  };

  const handleToggleMusicPreview = () => {
    audioStartedRef.current = true;
    romanticAudio.setVolume(config.musicVolume);
    if (audioSnap.isPlaying) {
      romanticAudio.setMuted(true);
      setIsMuted(true);
    } else {
      romanticAudio.unlockAndFadeIn(0.6);
      setIsMuted(false);
    }
  };

  const handleUpdateConfig = (patch: Partial<MuseumConfig>) => {
    setConfig((prev) => {
      const museumName = patch.museumName ?? prev.museumName;
      const boyName = patch.boyName ?? patch.senderName ?? prev.boyName;
      const girlName = patch.girlName ?? patch.recipientName ?? prev.girlName;
      const prevAutoWelcome = `${prev.museumName.trim() || 'Private Museum'} — For ${prev.girlName.trim() || 'You'} ❤️`;
      const shouldSyncWelcome =
        patch.welcomeTitle === undefined &&
        (patch.museumName !== undefined ||
          patch.girlName !== undefined ||
          patch.recipientName !== undefined) &&
        (prev.welcomeTitle === '' ||
          prev.welcomeTitle === prevAutoWelcome ||
          prev.welcomeTitle === DEFAULT_MUSEUM_CONFIG.welcomeTitle);

      const next: MuseumConfig = {
        ...prev,
        ...patch,
        museumName,
        boyName,
        girlName,
        senderName: boyName,
        recipientName: girlName,
        ...(shouldSyncWelcome
          ? {
              welcomeTitle: `${museumName.trim() || 'Private Museum'} — For ${girlName.trim() || 'You'} ❤️`,
            }
          : {}),
      };
      void saveMuseumConfig(next)
        .then(() => setStorageError(null))
        .catch((error: unknown) => {
          setStorageError(error instanceof Error ? error.message : 'Could not save museum settings.');
        });
      return next;
    });
  };

  const handleUpdateArtworkMeta = (artworkId: string, title: string, caption: string) => {
    const updatedArtworks = artworks.map((item) =>
      item.id === artworkId ? { ...item, title, caption } : item,
    );
    const nextConfig: MuseumConfig = {
      ...config,
      photos: updatedArtworks.map((art, index) => ({
        ...config.photos[index],
        id: art.id,
        title: art.title,
        caption: art.caption,
        aspect: art.aspect,
      })),
    };
    setArtworks(updatedArtworks);
    setConfig(nextConfig);
    void saveMuseumConfig(nextConfig)
      .then(() => setStorageError(null))
      .catch((error: unknown) => {
        setStorageError(error instanceof Error ? error.message : 'Could not save frame captions.');
      });
  };

  const handleEmote = (emote: EmoteType) => {
    ensureAudioStarted();
    setGuidedTourActive(false);

    if (emote === 'chat' || emote === 'tea' || emote === 'dinner') {
      if (activeLoungeMode === emote) {
        setActiveLoungeMode(null);
        bridgeRef.current?.triggerEmote('idle');
        peerRef.current?.sendEmote(activeRole, 'idle', walkTogether);
        romanticAudio.playSoftChime();
        return;
      }
      setActiveLoungeMode(emote);
      bridgeRef.current?.triggerEmote(emote);
      peerRef.current?.sendEmote(activeRole, emote, walkTogether);
      romanticAudio.playSoftChime();
      if (emote === 'tea') {
        showBubble('iqbal', t.bubbles.teaBoy);
        showBubble('afrin', t.bubbles.teaGirl);
      } else if (emote === 'dinner') {
        showBubble('iqbal', t.bubbles.dinnerBoy);
        showBubble('afrin', t.bubbles.dinnerGirl);
      }
      return;
    }

    setActiveLoungeMode(null);
    bridgeRef.current?.triggerEmote(emote);
    peerRef.current?.sendEmote(activeRole, emote, walkTogether);
    romanticAudio.playSoftChime();

    if (emote === 'propose') {
      showBubble('iqbal', t.bubbles.pleaseSayYes);
    } else if (emote === 'carry') {
      showBubble('iqbal', t.bubbles.carryingYou);
    } else if (emote === 'hug') {
      showBubble(activeRole, t.bubbles.comeHere);
    } else if (emote === 'kiss') {
      showBubble(activeRole, t.bubbles.mwah);
    }
  };

  const handleToggleWalkTogether = () => {
    ensureAudioStarted();
    setActiveLoungeMode(null);
    const next = !walkTogether;
    setWalkTogether(next);
    bridgeRef.current?.setWalkTogether(next);
    peerRef.current?.sendEmote(activeRole, 'idle', next);
    if (next) {
      showBubble(activeRole === 'iqbal' ? 'afrin' : 'iqbal', t.bubbles.walkingBesideYou);
    }
  };

  const handleToggleGuidedTour = () => {
    ensureAudioStarted();
    setActiveLoungeMode(null);
    setGuidedTourActive((prev) => {
      const next = !prev;
      if (next) {
        setWalkTogether(true);
        bridgeRef.current?.teleportToSection('entrance');
      }
      return next;
    });
  };

  const handleSendNote = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    ensureAudioStarted();
    showBubble(activeRole, clean);
    peerRef.current?.sendNote(activeRole, clean);
    bridgeRef.current?.emitHeartsAtCouple();
    romanticAudio.playSoftChime();
    setNoteDraft('');
    setNoteOpen(false);
  };

  const handleAcceptProposal = () => {
    ensureAudioStarted();
    setProposalAccepted(true);
    bridgeRef.current?.startProposalCelebration();
    peerRef.current?.sendProposalYes();
    romanticAudio.playCelebrationChord();
    showBubble('afrin', t.bubbles.yesForever);
    showBubble('iqbal', t.bubbles.foreverStartsNow);
  };

  const handleUploadSingle = async (artworkId: string, file: File) => {
    const { blob, dataUrl, aspect } = await compressMuseumImage(file);
    await saveMuseumPhoto(artworkId, blob);
    const updatedArtworks = artworks.map((item) =>
      item.id === artworkId
        ? { ...item, imageUrl: dataUrl, aspect, isCustom: true }
        : item,
    );
    const nextConfig: MuseumConfig = {
      ...config,
      photos: updatedArtworks.map((art, index) => ({
        ...config.photos[index],
        id: art.id,
        title: art.title,
        caption: art.caption,
        aspect: art.aspect,
      })),
    };
    await saveMuseumConfig(nextConfig);
    setArtworks(updatedArtworks);
    setConfig(nextConfig);
    setStorageError(null);
  };

  const handleUploadBatch = async (files: FileList) => {
    const list = Array.from(files).slice(0, artworks.length);
    const updates: Record<string, { dataUrl: string; aspect: 'landscape' | 'portrait' }> = {};
    const storedPhotos: Array<{ artworkId: string; blob: Blob }> = [];
    for (let i = 0; i < list.length; i++) {
      const target = artworks[i];
      const { blob, dataUrl, aspect } = await compressMuseumImage(list[i]);
      storedPhotos.push({ artworkId: target.id, blob });
      updates[target.id] = { dataUrl, aspect };
    }
    await saveMuseumPhotos(storedPhotos);
    const updatedArtworks = artworks.map((item) =>
      updates[item.id]
        ? {
            ...item,
            imageUrl: updates[item.id].dataUrl,
            aspect: updates[item.id].aspect,
            isCustom: true,
          }
        : item,
    );
    const nextConfig: MuseumConfig = {
      ...config,
      photos: updatedArtworks.map((art, index) => ({
        ...config.photos[index],
        id: art.id,
        title: art.title,
        caption: art.caption,
        aspect: art.aspect,
      })),
    };
    await saveMuseumConfig(nextConfig);
    setArtworks(updatedArtworks);
    setConfig(nextConfig);
    setStorageError(null);
  };

  const handleSaveAll = async () => {
    const syncedConfig: MuseumConfig = {
      ...config,
      senderName: config.boyName,
      recipientName: config.girlName,
      photos: artworks.map((art, idx) => ({
        ...config.photos[idx],
        id: art.id,
        title: art.title,
        caption: art.caption,
        aspect: art.aspect,
      })),
    };
    setConfig(syncedConfig);
    await saveMuseumConfig(syncedConfig);
    await Promise.all(
      artworks
        .filter((art) => art.imageUrl?.startsWith('data:'))
        .map((art) => saveMuseumPhoto(art.id, dataUrlToBlob(art.imageUrl!))),
    );
    setStorageError(null);
    bridgeRef.current?.refreshBranding({
      museumName: syncedConfig.museumName,
      herName: syncedConfig.girlName,
      myName: syncedConfig.boyName,
      dedicationMessage: effectiveDedicationMessage,
      proposalQuestion: effectiveProposalQuestion,
      plaqueStyle: {
        fontStyle: syncedConfig.plaqueFontStyle,
        textColor: syncedConfig.plaqueTextColor,
        bgMode: syncedConfig.plaqueBgMode,
      },
    });
  };

  const handleResetAll = async () => {
    await Promise.all([
      clearMuseumStorage(),
      clearSavedPhotoOverrides(),
      clearSavedCustomMusic(),
    ]);
    clearLocalMuseumConfig();
    setConfig(DEFAULT_MUSEUM_CONFIG);
    setArtworks(DEFAULT_ARTWORKS);
    setStorageError(null);
    setMusicSourceKind('public');
    setMusicTrackName(DEFAULT_PUBLIC_MUSIC_PATH.split('/').pop() || 'custom-voice');
    setMusicFileSize(null);
    romanticAudio.setTrackSource({ url: DEFAULT_PUBLIC_MUSIC_PATH });
  };

  if (!isHydrated) {
    return (
      <div className="flex h-[100dvh] w-screen items-center justify-center bg-[#efeae2] text-sm font-medium text-[#57534e]">
        Restoring your museum…
      </div>
    );
  }

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#efeae2] touch-none select-none">
      {/* Full-Viewport 3D Museum */}
      <MuseumCanvas
        artworks={artworks}
        museumName={config.museumName}
        herName={config.girlName}
        myName={config.boyName}
        dedicationMessage={effectiveDedicationMessage}
        proposalQuestion={effectiveProposalQuestion}
        theme={config.theme}
        plaqueStyle={{
          fontStyle: config.plaqueFontStyle,
          textColor: config.plaqueTextColor,
          bgMode: config.plaqueBgMode,
        }}
        activeRole={activeRole}
        walkTogether={walkTogether}
        guidedTourActive={guidedTourActive}
        isLiveConnected={peerStatus === 'connected'}
        proposalAccepted={proposalAccepted}
        joystickVecRef={joystickVecRef}
        bubbles={bubbles}
        bridgeRef={bridgeRef}
        onArtworkSelect={(id) => {
          ensureAudioStarted();
          setGuidedTourActive(false);
          setSelectedArtworkId(id);
        }}
        onProposalScreenClick={() => {
          ensureAudioStarted();
          setGuidedTourActive(false);
          setProposalOpen(true);
        }}
        onGuidedTourEnd={() => setGuidedTourActive(false)}
        onLocalStateEmit={(x, z, yaw, isMoving, emote) => {
          peerRef.current?.sendState(activeRole, x, z, yaw, isMoving, emote);
        }}
        onNearProposalScreen={setNearProposalScreen}
        onMovingIntoPlaceChange={setMovingIntoPlace}
        onLoungeModeChange={(mode) => setActiveLoungeMode(mode === 'default' ? null : mode)}
      />

      {hasEnteredMuseum && movingIntoPlace && (
        <div className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+4.5rem)] left-1/2 z-20 -translate-x-1/2">
          <div className="rounded-full bg-[#161618]/82 px-3.5 py-1 text-xs font-medium tracking-wide text-white shadow-md border border-white/15 whitespace-nowrap">
            {t.header.movingIntoPlace}
          </div>
        </div>
      )}

      {/* Minimal Top Bar Overlay (Safe-Area Aware & >= 44px Touch Targets) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-1.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:gap-3 sm:px-6 sm:pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto min-w-0 flex-1 sm:flex-initial sm:max-w-xs rounded-xl border border-[#1c1917]/12 bg-[#fbf8f3]/92 px-2 py-1.5 sm:px-3.5 sm:py-2 shadow-sm">
          <h1 className="font-editorial text-[13px] sm:text-xl font-semibold leading-tight text-[#1c1917] truncate">
            {config.museumName.trim() || (config.language === 'bn' ? 'আমাদের জাদুঘর' : 'Private Museum')}
          </h1>
          <p className="text-[10px] sm:text-[11px] font-medium text-[#78716c] truncate">
            {t.header.forBy}
          </p>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleGuidedTour}
            aria-label={guidedTourActive ? t.header.stopTour : t.header.guidedTour}
            className={`inline-flex h-11 w-11 sm:h-10 sm:w-auto items-center justify-center gap-1.5 rounded-xl border sm:px-3 text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap ${
              guidedTourActive
                ? 'border-[#9f2b47] bg-[#9f2b47] text-white'
                : 'border-[#1c1917]/12 bg-[#fbf8f3]/92 text-[#1c1917] hover:bg-white'
            }`}
          >
            {guidedTourActive ? (
              <Pause className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            ) : (
              <Compass className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#9f2b47]" />
            )}
            <span className="hidden sm:inline">
              {guidedTourActive ? t.header.stopTour : t.header.guidedTour}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              ensureAudioStarted();
              setRoomModalOpen(true);
            }}
            aria-label={peerStatus === 'connected' ? t.header.liveTogether : t.header.walkLive}
            className={`inline-flex h-11 w-11 sm:h-10 sm:w-auto items-center justify-center gap-1.5 rounded-xl border sm:px-3 text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap ${
              peerStatus === 'connected'
                ? 'border-[#9f2b47] bg-[#9f2b47] text-white'
                : 'border-[#1c1917]/12 bg-[#fbf8f3]/92 text-[#1c1917] hover:bg-white'
            }`}
          >
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">
              {peerStatus === 'connected' ? t.header.liveTogether : t.header.walkLive}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const order: MuseumTheme[] = ['sunlit', 'midnight', 'sunset'];
              const idx = order.indexOf(config.theme);
              const nextTheme = order[(idx + 1) % order.length];
              handleUpdateConfig({ theme: nextTheme });
            }}
            title={t.header.switchThemeAria}
            aria-label={t.header.switchThemeAria}
            className="inline-flex h-11 w-11 sm:h-10 sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-[#1c1917]/12 bg-[#fbf8f3]/92 sm:px-3 text-xs font-semibold text-[#1c1917] shadow-sm transition-colors hover:bg-white cursor-pointer whitespace-nowrap"
          >
            {config.theme === 'midnight' ? (
              <Moon className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#c5a059]" />
            ) : config.theme === 'sunset' ? (
              <Sparkles className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#c9727f]" />
            ) : (
              <Sun className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#b58939]" />
            )}
            <span className="hidden sm:inline">
              {config.theme === 'midnight'
                ? t.header.themeMidnight
                : config.theme === 'sunset'
                  ? t.header.themeSunset
                  : t.header.themeSunlit}
            </span>
          </button>

          {/* Quick EN / বাংলা Language Pill Toggle */}
          <button
            type="button"
            onClick={() =>
              handleUpdateConfig({ language: config.language === 'en' ? 'bn' : 'en' })
            }
            aria-label={t.header.switchLangAria}
            title={t.header.switchLangAria}
            className="inline-flex h-11 sm:h-10 shrink-0 items-center justify-center gap-1 rounded-full border border-[#1c1917]/15 bg-[#fbf8f3]/95 px-2.5 sm:px-3 text-[11px] font-bold text-[#1c1917] shadow-sm transition-colors hover:bg-white cursor-pointer whitespace-nowrap"
          >
            <span className={config.language === 'en' ? 'text-[#9f2b47]' : 'text-[#78716c]'}>
              EN
            </span>
            <span className="text-[#1c1917]/25" aria-hidden="true">
              /
            </span>
            <span className={config.language === 'bn' ? 'text-[#9f2b47]' : 'text-[#78716c]'}>
              বাংলা
            </span>
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? t.header.unmuteAria : t.header.muteAria}
            className="inline-flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#1c1917]/12 bg-[#fbf8f3]/92 text-[#1c1917] shadow-sm transition-colors hover:bg-white cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-[#78716c]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#9f2b47]" />
            )}
          </button>

          {isEditMode && (
            <button
              type="button"
              onClick={() => setCustomizerOpen(true)}
              aria-label={t.header.customize}
              className="inline-flex h-11 min-w-[44px] sm:h-10 items-center justify-center gap-1.5 rounded-xl border border-[#c5a059] bg-[#1c1917] px-2.5 sm:px-3 text-xs font-semibold text-white shadow-sm cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">{t.header.customize}</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile Virtual Joystick (Left Thumb — Clears Bottom Dock & Note Popover) */}
      {hasEnteredMuseum && showJoystick && !noteOpen && (
        <div
          className={`fixed left-[max(0.75rem,env(safe-area-inset-left))] z-20 sm:left-6 transition-all ${
            dockCollapsed
              ? 'bottom-[calc(env(safe-area-inset-bottom)+5.25rem)]'
              : 'bottom-[calc(env(safe-area-inset-bottom)+11rem)] sm:bottom-36'
          }`}
        >
          <VirtualJoystick vecRef={joystickVecRef} />
        </div>
      )}

      {/* Contextual Prompt when near the Finale Screen (Positioned right of joystick on mobile so zero overlap) */}
      {hasEnteredMuseum && nearProposalScreen && !proposalOpen && (
        <div
          className={`fixed z-20 right-[max(0.75rem,env(safe-area-inset-right))] sm:right-auto sm:left-1/2 sm:-translate-x-1/2 transition-all ${
            dockCollapsed
              ? 'bottom-[calc(env(safe-area-inset-bottom)+5.75rem)]'
              : 'bottom-[calc(env(safe-area-inset-bottom)+11.5rem)] sm:bottom-36'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              ensureAudioStarted();
              setProposalOpen(true);
            }}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#9f2b47] px-4 sm:px-5 text-xs sm:text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">
              {proposalAccepted ? t.finalePrompt.keepsakeShort : t.finalePrompt.answerShort}
            </span>
            <span className="hidden sm:inline">
              {proposalAccepted ? t.finalePrompt.keepsakeLong : t.finalePrompt.answerLong}
            </span>
          </button>
        </div>
      )}

      {/* Cute Note Popover */}
      {noteOpen && !dockCollapsed && (
        <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+9.5rem)] inset-x-3 z-30 sm:inset-x-auto sm:left-1/2 sm:w-[420px] sm:-translate-x-1/2 sm:bottom-36 rounded-2xl border border-[#c5a059]/40 bg-[#fbf8f3] p-4 shadow-xl">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {quickNotes.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSendNote(preset)}
                className="min-h-[38px] rounded-lg border border-[#1c1917]/12 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1c1917] hover:border-[#9f2b47]/50 hover:bg-[#fdf2f4] cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendNote(noteDraft);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={`${t.notePopover.placeholderPrefix} (${activeRole === 'iqbal' ? config.boyName.trim() || 'Boy' : config.girlName.trim() || 'Girl'})`}
              maxLength={85}
              className="flex-1 min-h-[44px] rounded-xl border border-[#1c1917]/15 bg-white px-3 py-2 text-base sm:text-sm text-[#1c1917] placeholder:text-[#a8a29e] focus:outline-none focus:ring-2 focus:ring-[#9f2b47]/35"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#9f2b47] px-4 py-2 text-xs font-semibold text-white hover:bg-[#88213a] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {t.notePopover.send}
            </button>
          </form>
        </div>
      )}

      {/* Unified Bottom Dock & Footer Stack (Safe-Area Aware, >=44px Touch Targets) */}
      {hasEnteredMuseum && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))]">
          <div className="pointer-events-auto flex max-w-full flex-col items-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-t-lg border border-b-0 border-[#1c1917]/12 bg-[#fbf8f3]/95 px-3.5 py-1 text-[11px] font-semibold text-[#57534e] hover:text-[#1c1917] cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" /> {t.dock.showControls}
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" /> {t.dock.hideControls}
                </>
              )}
            </button>

            {!dockCollapsed && (
              <nav
                aria-label="Couple interactions"
                className="no-scrollbar flex max-w-[95vw] items-center gap-1.5 overflow-x-auto snap-x snap-mandatory rounded-full border border-[#1c1917]/12 bg-[#fbf8f3]/96 px-2 py-1.5 shadow-xl"
              >
                <button
                  type="button"
                  onClick={handleToggleWalkTogether}
                  className={`inline-flex h-11 sm:h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    walkTogether
                      ? 'bg-[#1c1917] text-white'
                      : 'bg-white text-[#1c1917] border border-[#1c1917]/10 hover:bg-[#f2ede4]'
                  }`}
                >
                  <Footprints className="h-3.5 w-3.5" />
                  <span>{t.dock.walkTogether}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('carry')}
                  className="inline-flex h-11 min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full border border-[#1c1917]/10 bg-white px-3.5 text-xs font-semibold text-[#1c1917] transition-colors hover:bg-[#fdf2f4] hover:border-[#9f2b47]/40 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#9f2b47]" />
                  <span>{t.dock.carry}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('hug')}
                  className="inline-flex h-11 min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full border border-[#1c1917]/10 bg-white px-3.5 text-xs font-semibold text-[#1c1917] transition-colors hover:bg-[#fdf2f4] hover:border-[#9f2b47]/40 cursor-pointer whitespace-nowrap"
                >
                  <Heart className="h-3.5 w-3.5 text-[#9f2b47]" />
                  <span>{t.dock.hug}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('kiss')}
                  className="inline-flex h-11 min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full border border-[#9f2b47]/25 bg-[#fdf2f4] px-3.5 text-xs font-semibold text-[#9f2b47] transition-colors hover:bg-[#fbe5ea] hover:border-[#9f2b47]/45 cursor-pointer whitespace-nowrap"
                >
                  <span>{t.dock.kiss}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('slow_dance')}
                  className="inline-flex h-11 min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full border border-[#c5a059]/40 bg-[#fcf7ed] px-3.5 text-xs font-semibold text-[#6b4d18] transition-colors hover:bg-[#f7edd8] cursor-pointer whitespace-nowrap"
                >
                  <span>{t.dock.slowDance}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('forehead_kiss')}
                  className="inline-flex h-11 min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full border border-[#e7a5b3]/45 bg-[#fff3f5] px-3.5 text-xs font-semibold text-[#9f2b47] transition-colors hover:bg-[#fbe5ea] cursor-pointer whitespace-nowrap"
                >
                  <span>{t.dock.foreheadKiss}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('heart_hands')}
                  className="inline-flex h-11 min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full border border-[#d6b3db]/45 bg-[#fbf4fc] px-3.5 text-xs font-semibold text-[#704879] transition-colors hover:bg-[#f4e8f6] cursor-pointer whitespace-nowrap"
                >
                  <span>{t.dock.heartHands}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('give_rose')}
                  className="inline-flex h-11 min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full border border-[#d9899a]/45 bg-[#fff2f3] px-3.5 text-xs font-semibold text-[#9f2b47] transition-colors hover:bg-[#fbe5ea] cursor-pointer whitespace-nowrap"
                >
                  <span>{t.dock.giveRose}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('propose')}
                  className="inline-flex h-11 min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full border border-[#c5a059]/45 bg-[#fcf7ed] px-3.5 text-xs font-semibold text-[#1c1917] transition-colors hover:bg-[#f7edd8] cursor-pointer whitespace-nowrap"
                >
                  <Gem className="h-3.5 w-3.5 text-[#b58939]" />
                  <span>{t.dock.propose}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('chat')}
                  aria-pressed={activeLoungeMode === 'chat'}
                  className={`inline-flex h-11 sm:h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeLoungeMode === 'chat'
                      ? 'bg-[#9f2b47] text-white shadow-sm'
                      : 'border border-[#1c1917]/10 bg-white text-[#1c1917] hover:bg-[#fdf2f4] hover:border-[#9f2b47]/40'
                  }`}
                >
                  <MessageCircle
                    className={`h-3.5 w-3.5 ${activeLoungeMode === 'chat' ? 'text-white' : 'text-[#9f2b47]'}`}
                  />
                  <span>{t.dock.romanticChat}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('tea')}
                  aria-pressed={activeLoungeMode === 'tea'}
                  className={`inline-flex h-11 sm:h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeLoungeMode === 'tea'
                      ? 'bg-[#7c4d32] text-white shadow-sm'
                      : 'border border-[#c5a059]/35 bg-[#fdf9f2] text-[#1c1917] hover:bg-[#f6ecdc]'
                  }`}
                >
                  <Coffee
                    className={`h-3.5 w-3.5 ${activeLoungeMode === 'tea' ? 'text-white' : 'text-[#8b5a3c]'}`}
                  />
                  <span>{t.dock.teaTime}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmote('dinner')}
                  aria-pressed={activeLoungeMode === 'dinner'}
                  className={`inline-flex h-11 sm:h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeLoungeMode === 'dinner'
                      ? 'bg-[#1c1917] text-[#ffd27d] border border-[#c5a059] shadow-sm'
                      : 'border border-[#c5a059]/45 bg-[#fcf5e8] text-[#1c1917] hover:bg-[#f6e8cc]'
                  }`}
                >
                  <Flame
                    className={`h-3.5 w-3.5 ${activeLoungeMode === 'dinner' ? 'text-[#ffbe55]' : 'text-[#b58939]'}`}
                  />
                  <span>{t.dock.candlelightDinner}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleGuidedTour}
                  className={`inline-flex h-11 sm:h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    guidedTourActive
                      ? 'bg-[#9f2b47] text-white'
                      : 'border border-[#1c1917]/10 bg-white text-[#1c1917] hover:bg-[#f2ede4]'
                  }`}
                >
                  <Compass
                    className={`h-3.5 w-3.5 ${guidedTourActive ? 'text-white' : 'text-[#9f2b47]'}`}
                  />
                  <span>{guidedTourActive ? t.header.stopTour : t.header.guidedTour}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    ensureAudioStarted();
                    setNoteOpen((o) => !o);
                  }}
                  className={`inline-flex h-11 sm:h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    noteOpen
                      ? 'bg-[#9f2b47] text-white'
                      : 'border border-[#1c1917]/10 bg-white text-[#1c1917] hover:bg-[#f2ede4]'
                  }`}
                >
                  <MessageCircleHeart className="h-3.5 w-3.5" />
                  <span>{t.dock.sendNote}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGuidedTourActive(false);
                    bridgeRef.current?.teleportToSection('finale');
                  }}
                  className="inline-flex h-11 sm:h-10 shrink-0 snap-start items-center rounded-full bg-[#9f2b47]/12 px-3.5 text-xs font-semibold text-[#9f2b47] hover:bg-[#9f2b47]/20 cursor-pointer whitespace-nowrap"
                >
                  {t.dock.finale}
                </button>
              </nav>
            )}
          </div>

          <footer className="pointer-events-auto inline-flex min-h-[44px] sm:min-h-[34px] max-w-[95vw] items-center gap-2 rounded-full border border-[#1c1917]/10 bg-[#fbf8f3]/92 pl-3.5 pr-1 py-0.5 text-[11px] font-medium text-[#57534e] shadow-sm whitespace-nowrap">
            <span className="truncate">{t.dock.madeWithLove}</span>
            <span className="text-[#c5a059]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setCustomizerOpen(true)}
              className="inline-flex min-h-[36px] sm:min-h-[26px] items-center gap-1.5 rounded-full bg-[#1c1917] px-3 py-1 text-[11px] font-semibold tracking-wide text-white hover:bg-[#292524] cursor-pointer"
            >
              <Lock className="h-3 w-3 text-[#d1b06b]" />
              <span>{t.dock.admin}</span>
            </button>
          </footer>
        </div>
      )}

      {/* Full-Screen Welcome Gate (Recipient View) */}
      <WelcomeGate
        visible={!hasEnteredMuseum}
        museumName={config.museumName}
        welcomeTitle={config.welcomeTitle}
        herName={config.girlName}
        myName={config.boyName}
        language={config.language}
        cardStyle={config.cardStyle}
        onChangeLanguage={(lang) => handleUpdateConfig({ language: lang })}
        onEnter={handleEnterMuseum}
      />

      {/* Artwork Inspection Modal */}
      <ArtworkLightbox
        artwork={selectedArtwork}
        canEdit={adminUnlocked}
        language={config.language}
        cardStyle={config.cardStyle}
        onClose={() => {
          setSelectedArtworkId(null);
          bridgeRef.current?.clearFocus();
        }}
        onOpenUploadFor={() => {
          setSelectedArtworkId(null);
          bridgeRef.current?.clearFocus();
          setCustomizerOpen(true);
        }}
      />

      {/* Museum Admin Studio Drawer (accessible via Footer Admin button with PIN 1234 or ?edit=true) */}
      <CustomizerDrawer
        open={customizerOpen}
        unlocked={adminUnlocked}
        config={config}
        artworks={artworks}
        onUnlock={() => setAdminUnlocked(true)}
        onClose={() => setCustomizerOpen(false)}
        onUpdateConfig={handleUpdateConfig}
        onUpdateArtworkMeta={handleUpdateArtworkMeta}
        onUploadSingle={handleUploadSingle}
        onUploadBatch={handleUploadBatch}
        onSaveAll={handleSaveAll}
        onExportZip={() => exportMuseumConfigZip(config, artworks)}
        onExportConfig={() => exportMuseumConfigTs(config, artworks)}
        onResetAll={handleResetAll}
        onPreviewRecipient={() => {
          setCustomizerOpen(false);
          setHasEnteredMuseum(false);
        }}
        storageError={storageError}
        musicTrackName={musicTrackName}
        musicSourceKind={musicSourceKind}
        musicFileSize={musicFileSize}
        audioSnap={audioSnap}
        onUploadMusic={handleUploadMusic}
        onRemoveMusic={handleRemoveMusic}
        onToggleMusicPreview={handleToggleMusicPreview}
        onSeekMusic={(sec) => romanticAudio.seekTo(sec)}
      />

      {/* PeerJS Couple Live Room Modal */}
      <LiveRoomModal
        open={roomModalOpen}
        herName={config.girlName}
        myName={config.boyName}
        activeRole={activeRole}
        roomCode={roomCode}
        peerStatus={peerStatus}
        statusMessage={peerMessage}
        language={config.language}
        cardStyle={config.cardStyle}
        onClose={() => setRoomModalOpen(false)}
        onChangeRole={(r) => setActiveRole(r)}
        onHostRoom={(code) => {
          setRoomCode(code);
          peerRef.current?.hostRoom(code);
        }}
        onJoinRoom={(code) => {
          setRoomCode(code);
          peerRef.current?.joinRoom(code);
        }}
        onDisconnect={() => {
          peerRef.current?.disconnect();
        }}
      />

      {/* Viral Yes / No Proposal Surprise Modal */}
      <ProposalModal
        open={proposalOpen}
        accepted={proposalAccepted}
        museumName={config.museumName}
        herName={config.girlName}
        myName={config.boyName}
        proposalQuestion={effectiveProposalQuestion}
        dedicationMessage={effectiveDedicationMessage}
        language={config.language}
        cardStyle={config.cardStyle}
        onAccept={handleAcceptProposal}
        onClose={() => {
          setProposalOpen(false);
          bridgeRef.current?.clearFocus();
        }}
      />
    </div>
  );
}
