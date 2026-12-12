// Mobile-safe Romantic Audio Engine:
// Supports custom uploaded MP3 (IndexedDB blob URL or /music/bg-song.mp3)
// with smooth 1.5s fade-in + Web Audio GainNode volume control (works on iOS Safari),
// and falls back seamlessly to a warm procedural romantic piano melody.

export interface AudioPlaybackSnapshot {
  isMuted: boolean;
  isPlaying: boolean;
  volume: number;
  hasCustomTrack: boolean;
  currentTime: number;
  duration: number;
}

class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private chimeGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSourceNode: MediaElementAudioSourceNode | null = null;
  private usingMediaNode = false;

  private customSrc: string | null = null;
  private ownedBlobUrl: string | null = null;

  private isMuted = false;
  private isAmbientRunning = false;
  private hasStartedOnce = false;
  private volume = 0.55;
  private loopTimer: number | null = null;
  private pauseTimer: number | null = null;
  private fadeTimer: number | null = null;
  private step = 0;

  private listeners = new Set<(snap: AudioPlaybackSnapshot) => void>();

  // Warm romantic Cmaj7 -> Am9 -> Fmaj7 -> G6 piano arpeggio frequencies (Hz)
  private readonly sequence = [
    261.63, 329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63, // Cmaj7
    220.0, 261.63, 329.63, 493.88, 523.25, 493.88, 329.63, 261.63, // Am9
    174.61, 261.63, 329.63, 440.0, 523.25, 440.0, 329.63, 261.63, // Fmaj7
    196.0, 293.66, 392.0, 493.88, 587.33, 493.88, 392.0, 293.66, // G6
  ];

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  subscribe(listener: (snap: AudioPlaybackSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): AudioPlaybackSnapshot {
    const el = this.audioEl;
    const hasCustomTrack = Boolean(this.customSrc);
    const isPlaying =
      !this.isMuted &&
      (hasCustomTrack ? Boolean(el && !el.paused) : this.isAmbientRunning);
    return {
      isMuted: this.isMuted,
      isPlaying,
      volume: this.volume,
      hasCustomTrack,
      currentTime: el && Number.isFinite(el.currentTime) ? el.currentTime : 0,
      duration: el && Number.isFinite(el.duration) ? el.duration : 0,
    };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientGain.connect(this.ctx.destination);

      this.chimeGain = this.ctx.createGain();
      this.chimeGain.gain.value = this.isMuted ? 0 : Math.max(0.18, this.volume * 0.7);
      this.chimeGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0;
      this.musicGain.connect(this.ctx.destination);

      // Gentle delay echo for museum hall piano warmth
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.36;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.28;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;

      this.delayNode.connect(filter);
      filter.connect(feedback);
      feedback.connect(this.delayNode);
      filter.connect(this.ambientGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore until next user gesture
      });
    }
    return this.ctx;
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      el.setAttribute('playsinline', 'true');
      el.addEventListener('timeupdate', () => this.emit());
      el.addEventListener('loadedmetadata', () => this.emit());
      el.addEventListener('play', () => this.emit());
      el.addEventListener('pause', () => this.emit());
      el.addEventListener('error', () => {
        // Fall back to gentle procedural piano if an uploaded/remote track fails to decode
        if (!this.isMuted && this.customSrc) {
          this.startAmbientLoop(0.8);
        }
        this.emit();
      });
      this.audioEl = el;
    }

    // Attach MediaElementAudioSourceNode once so GainNode handles iOS Safari volume & fade-in
    const ctx = this.ensureContext();
    if (ctx && this.musicGain && !this.mediaSourceNode && !this.usingMediaNode) {
      try {
        this.mediaSourceNode = ctx.createMediaElementSource(this.audioEl);
        this.mediaSourceNode.connect(this.musicGain);
        this.usingMediaNode = true;
        this.audioEl.volume = 1;
      } catch {
        this.usingMediaNode = false;
      }
    }
    return this.audioEl;
  }

  private rampMusicGain(target: number, durationSec: number): void {
    const ctx = this.ctx;
    if (this.usingMediaNode && this.musicGain && ctx) {
      const now = ctx.currentTime;
      const gain = this.musicGain.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(Math.max(0.0001, gain.value), now);
      gain.linearRampToValueAtTime(Math.max(0, target), now + Math.max(0.05, durationSec));
      return;
    }

    // Fallback volume ramp when MediaElementAudioSourceNode is unavailable
    const el = this.audioEl;
    if (!el) return;
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    const startVol = el.volume;
    const steps = Math.max(1, Math.round((durationSec * 1000) / 40));
    let count = 0;
    this.fadeTimer = window.setInterval(() => {
      count++;
      const t = Math.min(1, count / steps);
      try {
        el.volume = Math.min(1, Math.max(0, startVol + (target - startVol) * t));
      } catch {
        // iOS read-only volume fallback
      }
      if (t >= 1 && this.fadeTimer !== null) {
        clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 40);
  }

  private rampAmbientGain(target: number, durationSec: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain) return;
    const now = ctx.currentTime;
    const gain = this.ambientGain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(Math.max(0.0001, gain.value), now);
    gain.linearRampToValueAtTime(Math.max(0, target), now + Math.max(0.05, durationSec));
  }

  private stopAmbientLoop(): void {
    this.isAmbientRunning = false;
    if (this.loopTimer !== null) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.ambientGain && this.ctx) {
      this.rampAmbientGain(0, 0.12);
    }
  }

  private startAmbientLoop(fadeSec = 1.5): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.rampAmbientGain(this.volume * 0.65, fadeSec);

    if (this.isAmbientRunning) return;
    this.isAmbientRunning = true;

    const tick = () => {
      if (!this.isAmbientRunning) return;
      if (!this.isMuted && !this.customSrc) {
        const freq = this.sequence[this.step % this.sequence.length];
        this.playPianoNote(freq, 1.45, 0.22, 'sine', this.ambientGain, true);
        this.step++;
      }
      this.loopTimer = window.setTimeout(tick, 440);
    };
    tick();
  }

  private playPianoNote(
    freq: number,
    duration: number,
    noteVol: number,
    type: OscillatorType,
    dest: GainNode | null,
    useDelay: boolean,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !dest || this.isMuted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.14;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(noteVol, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);

    gain.connect(dest);
    if (useDelay && this.delayNode) {
      gain.connect(this.delayNode);
    }

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  private startCustomTrackPlayback(fadeSec = 1.5): void {
    const el = this.ensureAudioElement();
    if (!el || !this.customSrc) {
      this.startAmbientLoop(fadeSec);
      return;
    }

    if (this.pauseTimer !== null) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }

    this.stopAmbientLoop();

    if (el.getAttribute('data-track-src') !== this.customSrc) {
      el.setAttribute('data-track-src', this.customSrc);
      el.src = this.customSrc;
      el.load();
    }

    // Start near silence and ramp smoothly over fadeSec (default 1.5s)
    if (this.usingMediaNode && this.musicGain && this.ctx) {
      this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    } else {
      try {
        el.volume = 0.01;
      } catch {
        // Ignore read-only volume
      }
    }

    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (!this.isMuted) {
            this.rampMusicGain(this.volume, fadeSec);
            this.emit();
          }
        })
        .catch(() => {
          // If mobile browser blocked playback or format failed, fall back gently to piano chime
          if (!this.isMuted) {
            this.startAmbientLoop(fadeSec);
            this.emit();
          }
        });
    } else {
      this.rampMusicGain(this.volume, fadeSec);
      this.emit();
    }
  }

  setVolume(vol: number): void {
    const clamped = Math.min(1, Math.max(0, Number.isFinite(vol) ? vol : 0.55));
    this.volume = clamped;
    if (!this.isMuted) {
      if (this.customSrc) {
        this.rampMusicGain(clamped, 0.12);
      } else if (this.ambientGain && this.ctx) {
        this.rampAmbientGain(clamped * 0.65, 0.12);
      }
    }
    if (this.chimeGain && this.ctx && !this.isMuted) {
      this.chimeGain.gain.setTargetAtTime(Math.max(0.18, clamped * 0.7), this.ctx.currentTime, 0.06);
    }
    this.emit();
  }

  getVolume(): number {
    return this.volume;
  }

  /**
   * Sets the active MP3 source from an IndexedDB Blob or static path (/music/bg-song.mp3).
   * Pass null to clear back to the default procedural piano chime.
   */
  setTrackSource(source: { blob?: Blob; url?: string } | null): void {
    if (this.ownedBlobUrl) {
      URL.revokeObjectURL(this.ownedBlobUrl);
      this.ownedBlobUrl = null;
    }

    if (!source) {
      this.customSrc = null;
      if (this.audioEl) {
        this.audioEl.pause();
        this.audioEl.removeAttribute('data-track-src');
        this.audioEl.removeAttribute('src');
        this.audioEl.load();
      }
      if (!this.isMuted) {
        this.startAmbientLoop(0.8);
      }
      this.emit();
      return;
    }

    let nextUrl: string | null = null;
    if (source.blob) {
      nextUrl = URL.createObjectURL(source.blob);
      this.ownedBlobUrl = nextUrl;
    } else if (source.url) {
      nextUrl = source.url;
    }

    this.customSrc = nextUrl;
    const el = this.ensureAudioElement();
    if (el && nextUrl) {
      el.setAttribute('data-track-src', nextUrl);
      el.src = nextUrl;
      el.load();
    }

    if (!this.isMuted && nextUrl) {
      this.startCustomTrackPlayback(1.0);
    }
    this.emit();
  }

  /**
   * Must be invoked inside a user gesture ("Tap to Enter Museum" / tap) to satisfy iOS/Chrome autoplay.
   */
  unlockAndFadeIn(fadeSec = 1.5): void {
    this.isMuted = false;
    const ctx = this.ensureContext();
    if (ctx && this.chimeGain) {
      this.chimeGain.gain.setTargetAtTime(
        Math.max(0.18, this.volume * 0.7),
        ctx.currentTime,
        0.05,
      );
    }

    const effectiveFade = this.hasStartedOnce ? Math.min(fadeSec, 0.45) : fadeSec;
    this.hasStartedOnce = true;

    if (this.customSrc) {
      this.startCustomTrackPlayback(effectiveFade);
    } else {
      this.startAmbientLoop(effectiveFade);
    }
    this.emit();
  }

  setMuted(muted: boolean): void {
    if (!muted) {
      this.unlockAndFadeIn(this.hasStartedOnce ? 0.35 : 1.5);
      return;
    }

    this.isMuted = true;
    if (this.chimeGain && this.ctx) {
      this.chimeGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    this.rampAmbientGain(0, 0.12);
    this.rampMusicGain(0, 0.12);

    if (this.pauseTimer !== null) {
      clearTimeout(this.pauseTimer);
    }
    this.pauseTimer = window.setTimeout(() => {
      if (this.isMuted && this.audioEl && !this.audioEl.paused) {
        this.audioEl.pause();
      }
      this.emit();
    }, 140);

    this.emit();
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  seekTo(seconds: number): void {
    if (!this.audioEl || !Number.isFinite(this.audioEl.duration)) return;
    this.audioEl.currentTime = Math.min(Math.max(0, seconds), this.audioEl.duration);
    this.emit();
  }

  playSoftChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted || !this.chimeGain) return;
    this.playPianoNote(587.33, 0.7, 0.14, 'sine', this.chimeGain, false);
    window.setTimeout(() => {
      if (!this.isMuted && this.chimeGain) {
        this.playPianoNote(783.99, 0.9, 0.12, 'sine', this.chimeGain, false);
      }
    }, 90);
  }

  playCelebrationChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted || !this.chimeGain) return;
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      window.setTimeout(() => {
        if (!this.isMuted && this.chimeGain) {
          this.playPianoNote(n, 2.4, 0.14, 'sine', this.chimeGain, false);
        }
      }, idx * 85);
    });
  }

  dispose(): void {
    this.stopAmbientLoop();
    if (this.pauseTimer !== null) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.removeAttribute('src');
      this.audioEl = null;
    }
    if (this.ownedBlobUrl) {
      URL.revokeObjectURL(this.ownedBlobUrl);
      this.ownedBlobUrl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const romanticAudio = new RomanticAudioEngine();
