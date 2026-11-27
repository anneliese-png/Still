import { Track } from '../types/music';

const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000];
const AUDIO_CACHE_NAME = 'still-audio-v1';

interface PlaybackCallbacks {
  onTimeUpdate: (time: number) => void;
  onDurationChange: (duration: number) => void;
  onEnded: () => void;
  onError: (msg: string) => void;
}

class StillAudioEngine {
  private ctx: AudioContext | null = null;
  private audio: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private masterGain: GainNode | null = null;
  private fadeGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;

  private directMode = false;
  private volume = 0.72;
  private fadeMultiplier = 1;
  private normalized = true;
  private eqGains: [number, number, number, number, number] = [0, 0, 0, 0, 0];

  private loadedTrackId: string | null = null;
  private pendingTrackId: string | null = null;
  private pendingAutoPlay = false;
  private activeObjectUrl: string | null = null;
  private loadToken = 0;
  private callbacks: PlaybackCallbacks | null = null;

  setCallbacks(callbacks: PlaybackCallbacks) {
    this.callbacks = callbacks;
  }

  private createAudioElement(useCors: boolean): HTMLAudioElement {
    const audio = new Audio();
    audio.preload = 'auto';
    if (useCors) {
      audio.crossOrigin = 'anonymous';
    }
    audio.setAttribute('playsinline', 'true');

    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        this.callbacks?.onDurationChange(audio.duration);
      }
    });

    audio.addEventListener('durationchange', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        this.callbacks?.onDurationChange(audio.duration);
      }
    });

    audio.addEventListener('timeupdate', () => {
      this.callbacks?.onTimeUpdate(audio.currentTime || 0);
    });

    audio.addEventListener('ended', () => {
      this.callbacks?.onEnded();
    });

    return audio;
  }

  ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.audio) {
      this.audio = this.createAudioElement(true);
    }

    if (!this.ctx && !this.directMode) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (AudioCtx) {
        try {
          const ctx = new AudioCtx();
          this.ctx = ctx;

          this.masterGain = ctx.createGain();
          this.masterGain.gain.value = this.volume;

          this.fadeGain = ctx.createGain();
          this.fadeGain.gain.value = this.fadeMultiplier;

          // 5-band graphic EQ
          this.eqFilters = EQ_FREQUENCIES.map((freq, index) => {
            const filter = ctx.createBiquadFilter();
            if (index === 0) filter.type = 'lowshelf';
            else if (index === EQ_FREQUENCIES.length - 1) filter.type = 'highshelf';
            else filter.type = 'peaking';
            filter.frequency.value = freq;
            filter.Q.value = 1.0;
            filter.gain.value = this.eqGains[index] ?? 0;
            return filter;
          });

          this.compressor = ctx.createDynamicsCompressor();
          this.compressor.threshold.value = this.normalized ? -18 : 0;
          this.compressor.ratio.value = this.normalized ? 4 : 1;

          this.analyser = ctx.createAnalyser();
          this.analyser.fftSize = 64;
          this.analyser.smoothingTimeConstant = 0.82;

          this.mediaSource = ctx.createMediaElementSource(this.audio);
          this.mediaSource.connect(this.masterGain);
          this.masterGain.connect(this.fadeGain);

          let node: AudioNode = this.fadeGain;
          for (const eq of this.eqFilters) {
            node.connect(eq);
            node = eq;
          }
          node.connect(this.compressor);
          this.compressor.connect(this.analyser);
          this.analyser.connect(ctx.destination);
          this.audio.volume = 1;
        } catch {
          this.directMode = true;
          this.ctx = null;
          if (this.audio) {
            this.audio.volume = this.volume * this.fadeMultiplier;
          }
        }
      } else {
        this.directMode = true;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  private async getCachedObjectUrl(track: Track): Promise<string | null> {
    if (typeof window === 'undefined' || !('caches' in window) || !track.previewUrl) {
      return null;
    }
    try {
      const cache = await window.caches.open(AUDIO_CACHE_NAME);
      const cached = await cache.match(track.previewUrl);
      if (cached) {
        const blob = await cached.blob();
        if (this.activeObjectUrl) {
          URL.revokeObjectURL(this.activeObjectUrl);
        }
        this.activeObjectUrl = URL.createObjectURL(blob);
        return this.activeObjectUrl;
      }
    } catch {
      // Ignore cache read error
    }
    return null;
  }

  private async refreshItunesPreview(track: Track): Promise<string | null> {
    if (!track.itunesTrackId) return null;
    try {
      const res = await fetch(
        `https://itunes.apple.com/lookup?id=${track.itunesTrackId}&entity=song`
      );
      const json = (await res.json()) as { results?: Array<{ previewUrl?: string }> };
      return json.results?.[0]?.previewUrl ?? null;
    } catch {
      return null;
    }
  }

  private async resolveStreamUrl(track: Track): Promise<string | null> {
    const cachedUrl = await this.getCachedObjectUrl(track);
    if (cachedUrl) return cachedUrl;
    if (track.previewUrl) return track.previewUrl;
    return this.refreshItunesPreview(track);
  }

  private async startAudioPlayback(audio: HTMLAudioElement, track: Track, token: number, url: string) {
    try {
      await audio.play();
    } catch (err) {
      if (token !== this.loadToken) return;
      if ((err as Error)?.name === 'AbortError') return;

      const fresh = await this.refreshItunesPreview(track);
      if (token !== this.loadToken) return;

      if (fresh && fresh !== url) {
        audio.src = fresh;
        audio.currentTime = 0;
        try {
          await audio.play();
          return;
        } catch (retryErr) {
          if (token !== this.loadToken) return;
          if ((retryErr as Error)?.name === 'AbortError') return;
        }
      }

      if (!this.directMode) {
        this.switchToDirectAudio(track, fresh || url, true);
        return;
      }

      if ((err as Error)?.name !== 'NotAllowedError') {
        this.callbacks?.onError('Unable to stream track right now');
      }
    }
  }

  async loadTrack(track: Track, autoPlay: boolean): Promise<void> {
    this.ensureContext();
    const audio = this.audio;
    if (!audio) return;

    // Already loaded with this exact track's URL: just play or pause
    if (this.loadedTrackId === track.id && audio.src) {
      if (autoPlay) {
        try {
          await audio.play();
        } catch (err) {
          if ((err as Error)?.name !== 'AbortError' && (err as Error)?.name !== 'NotAllowedError') {
            this.callbacks?.onError('Tap play to resume audio');
          }
        }
      } else {
        audio.pause();
      }
      return;
    }

    // Already resolving this same track asynchronously: keep in-flight load and update desired play state
    if (this.pendingTrackId === track.id) {
      this.pendingAutoPlay = autoPlay;
      return;
    }

    // Switching to a new track: immediately stop and detach previous track's audio source
    const token = ++this.loadToken;
    this.loadedTrackId = null;
    this.pendingTrackId = track.id;
    this.pendingAutoPlay = autoPlay;

    // Fast-path synchronous URL assignment when online with a previewUrl so mobile gestures unlock cleanly
    if (typeof navigator !== 'undefined' && navigator.onLine !== false && track.previewUrl) {
      audio.pause();
      this.pendingTrackId = null;
      this.loadedTrackId = track.id;
      audio.src = track.previewUrl;
      audio.currentTime = 0;
      if (this.pendingAutoPlay) {
        await this.startAudioPlayback(audio, track, token, track.previewUrl);
      }
      return;
    }

    audio.pause();
    audio.removeAttribute('src');
    audio.load();

    const url = await this.resolveStreamUrl(track);
    if (token !== this.loadToken) return;

    this.pendingTrackId = null;
    if (!url) {
      this.callbacks?.onError('Audio stream unavailable for this track');
      return;
    }

    this.loadedTrackId = track.id;
    audio.src = url;
    audio.currentTime = 0;

    if (this.pendingAutoPlay) {
      await this.startAudioPlayback(audio, track, token, url);
    }
  }

  private switchToDirectAudio(track: Track, url: string, autoPlay: boolean) {
    this.directMode = true;
    const oldPos = this.audio?.currentTime ?? 0;
    this.audio?.pause();
    const nextAudio = this.createAudioElement(false);
    nextAudio.volume = this.volume * this.fadeMultiplier;
    nextAudio.src = url;
    nextAudio.currentTime = oldPos;
    this.audio = nextAudio;
    this.loadedTrackId = track.id;
    this.pendingTrackId = null;
    if (autoPlay) {
      void nextAudio.play().catch((err) => {
        if ((err as Error)?.name !== 'AbortError') {
          this.callbacks?.onError('Tap play to start audio');
        }
      });
    }
  }

  async play(track: Track): Promise<void> {
    this.ensureContext();
    if (this.pendingTrackId === track.id) {
      this.pendingAutoPlay = true;
      return;
    }
    if (!this.audio || this.loadedTrackId !== track.id || !this.audio.src) {
      await this.loadTrack(track, true);
      return;
    }
    try {
      await this.audio.play();
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        await this.loadTrack(track, true);
      }
    }
  }

  pause() {
    if (this.pendingTrackId) {
      this.pendingAutoPlay = false;
    }
    this.audio?.pause();
  }

  seek(seconds: number) {
    if (!this.audio) return;
    const maxDur =
      Number.isFinite(this.audio.duration) && this.audio.duration > 0
        ? this.audio.duration
        : seconds;
    this.audio.currentTime = Math.max(0, Math.min(maxDur, seconds));
  }

  getCurrentTime(): number {
    return this.audio?.currentTime ?? 0;
  }

  getDuration(): number | null {
    const d = this.audio?.duration;
    return d && Number.isFinite(d) && d > 0 ? d : null;
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.directMode && this.audio) {
      this.audio.volume = this.volume * this.fadeMultiplier;
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setFadeMultiplier(val: number) {
    this.fadeMultiplier = Math.max(0, Math.min(1, val));
    if (this.directMode && this.audio) {
      this.audio.volume = this.volume * this.fadeMultiplier;
    } else if (this.fadeGain && this.ctx) {
      this.fadeGain.gain.setTargetAtTime(this.fadeMultiplier, this.ctx.currentTime, 0.08);
    }
  }

  setEqualizer(gains: [number, number, number, number, number]) {
    this.eqGains = [...gains] as [number, number, number, number, number];
    if (this.ctx && this.eqFilters.length === 5) {
      const now = this.ctx.currentTime;
      this.eqFilters.forEach((f, i) => {
        f.gain.setTargetAtTime(gains[i] ?? 0, now, 0.05);
      });
    }
  }

  setNormalize(enabled: boolean) {
    this.normalized = enabled;
    if (this.compressor && this.ctx) {
      const now = this.ctx.currentTime;
      this.compressor.threshold.setTargetAtTime(enabled ? -18 : 0, now, 0.05);
      this.compressor.ratio.setTargetAtTime(enabled ? 4 : 1, now, 0.05);
    }
  }

  getSpectrumData(target: Uint8Array<ArrayBuffer>) {
    if (this.analyser && !this.directMode) {
      this.analyser.getByteFrequencyData(target);
    } else {
      target.fill(0);
    }
  }

  async cacheTrackAudio(track: Track): Promise<boolean> {
    if (typeof window === 'undefined' || !('caches' in window) || !track.previewUrl) {
      return false;
    }
    try {
      const cache = await window.caches.open(AUDIO_CACHE_NAME);
      const res = await fetch(track.previewUrl);
      if (res.ok) {
        await cache.put(track.previewUrl, res);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async uncacheTrackAudio(track: Track): Promise<void> {
    if (typeof window === 'undefined' || !('caches' in window) || !track.previewUrl) {
      return;
    }
    try {
      const cache = await window.caches.open(AUDIO_CACHE_NAME);
      await cache.delete(track.previewUrl);
    } catch {
      // Ignore cache delete error
    }
  }
}

export const audioEngine = new StillAudioEngine();
