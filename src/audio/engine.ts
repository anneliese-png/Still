import { Track } from '../types/music';

const midiToFreq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000];

class StillAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fadeGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.72;
  private fadeMultiplier = 1;
  private normalized = true;
  private eqGains: [number, number, number, number, number] = [0, 0, 0, 0, 0];

  ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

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

        const warmthFilter = ctx.createBiquadFilter();
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.value = 4200;

        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 64;
        this.analyser.smoothingTimeConstant = 0.82;

        // Wire chain: masterGain -> fadeGain -> EQ[0..4] -> warmthFilter -> compressor -> analyser -> destination
        this.masterGain.connect(this.fadeGain);
        let node: AudioNode = this.fadeGain;
        for (const eq of this.eqFilters) {
          node.connect(eq);
          node = eq;
        }
        node.connect(warmthFilter);
        warmthFilter.connect(this.compressor);
        this.compressor.connect(this.analyser);
        this.analyser.connect(ctx.destination);

        // Create soft filtered noise buffer for gentle lo-fi/jazz brush texture
        const bufLen = ctx.sampleRate * 0.25;
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.35;
        }
        this.noiseBuffer = buf;
      } catch {
        this.ctx = null;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setFadeMultiplier(val: number) {
    this.fadeMultiplier = Math.max(0, Math.min(1, val));
    if (this.fadeGain && this.ctx) {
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
    if (this.analyser) {
      this.analyser.getByteFrequencyData(target);
    } else {
      target.fill(0);
    }
  }

  private playTone(freq: number, dur: number, vol: number, type: OscillatorType, detune = 0) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.06);
  }

  private playBrush(dur: number, vol: number, highpassHz = 2800) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = highpassHz;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  triggerStep(track: Track, stepIndex: number) {
    if (!this.ctx || this.ctx.state !== 'running') return;

    const stepDur = 60 / track.bpm / 2;
    const chordProgression = [0, -4, -2, -5];
    const chordOffset = chordProgression[Math.floor(stepIndex / 16) % chordProgression.length];
    const scaleNote = track.scale[stepIndex % track.scale.length];

    // Lead / Arpeggio voice
    const skipStep = track.groove === 'ambient' && stepIndex % 3 === 2;
    if (!skipStep) {
      const leadMidi = track.root + chordOffset + scaleNote + 12;
      const leadVol = track.groove === 'acoustic' ? 0.14 : 0.12;
      this.playTone(midiToFreq(leadMidi), stepDur * 2.8, leadVol, track.waveform);
    }

    // Warm Bass foundation on bar / half-bar
    if (stepIndex % 8 === 0) {
      const bassMidi = track.root + chordOffset - 12;
      this.playTone(midiToFreq(bassMidi), stepDur * 6.5, 0.22, 'sine');
    }

    // Lush Pad / Harmonic 5th & 7th
    if (stepIndex % 16 === 0) {
      const padRoot = track.root + chordOffset;
      this.playTone(midiToFreq(padRoot + 7), stepDur * 10, 0.06, 'sine', -4);
      this.playTone(midiToFreq(padRoot + 12), stepDur * 10, 0.05, 'sine', 4);
    }

    // Shimmer octave accent
    if (stepIndex % 16 === 4 || (track.groove === 'acoustic' && stepIndex % 8 === 6)) {
      this.playTone(midiToFreq(track.root + chordOffset + 19), stepDur * 5, 0.055, 'sine');
    }

    // Subtle groove percussion for Lo-fi, Jazz, Focus
    if (track.groove === 'lofi' || track.groove === 'jazz') {
      if (stepIndex % 4 === 2) {
        this.playBrush(0.08, 0.045, 3600);
      }
      if (stepIndex % 8 === 4) {
        this.playBrush(0.11, 0.06, 1600);
      }
    } else if (track.groove === 'focus' && stepIndex % 4 === 0) {
      this.playTone(midiToFreq(track.root - 24), 0.14, 0.12, 'sine');
    }
  }
}

export const audioEngine = new StillAudioEngine();
