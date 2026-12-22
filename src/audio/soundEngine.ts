/**
 * Hybrid audio engine for A Little Moment — The Next One.
 * Plays the background acoustic track in a loop after the first user gesture
 * while keeping subtle Web Audio interaction sound effects.
 */

const BG_TRACK_URL =
  '/assets/aistudio/Billy_Raffoul_-_Acoustic__Official_Video__-_BillyRaffoulVEVO_4014c047.mp3';
const PLAYFUL_VOLUME = 0.5;
const SINCERE_VOLUME = 0.4;
const CINEMA_VOLUME = 0.14;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgAudio: HTMLAudioElement | null = null;
  private fadeTimer: number | null = null;
  private targetVolume = PLAYFUL_VOLUME;
  private isMuted = false;
  private isRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.34;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureBgAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.bgAudio) {
      const audio = new Audio(BG_TRACK_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = this.targetVolume;
      audio.muted = this.isMuted;
      audio.setAttribute('playsinline', '');
      this.bgAudio = audio;
    }
    return this.bgAudio;
  }

  private fadeBgVolume(to: number, durationMs = 700): void {
    const audio = this.bgAudio;
    if (!audio) return;
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    const from = audio.volume;
    const diff = to - from;
    if (Math.abs(diff) < 0.01) {
      audio.volume = to;
      return;
    }
    const steps = 14;
    const stepMs = durationMs / steps;
    let current = 0;
    this.fadeTimer = window.setInterval(() => {
      current += 1;
      const ratio = Math.min(1, current / steps);
      audio.volume = Math.max(0, Math.min(1, from + diff * ratio));
      if (ratio >= 1 && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, stepMs);
  }

  public start(): void {
    this.ensureContext();
    const audio = this.ensureBgAudio();
    if (!audio || this.isMuted) return;

    audio.muted = false;
    if (!this.isRunning || audio.paused) {
      this.isRunning = true;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        void playPromise.catch(() => {
          this.isRunning = false;
        });
      }
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    const audio = this.ensureBgAudio();
    if (audio) {
      audio.muted = this.isMuted;
      if (this.isMuted) {
        audio.pause();
      } else {
        this.isRunning = true;
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          void playPromise.catch(() => {
            this.isRunning = false;
          });
        }
      }
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.85, now, 0.08);
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getRunning(): boolean {
    return this.isRunning;
  }

  public setMood(mood: 'playful' | 'sincere' | 'cinema'): void {
    this.targetVolume =
      mood === 'sincere'
        ? SINCERE_VOLUME
        : mood === 'cinema'
        ? CINEMA_VOLUME
        : PLAYFUL_VOLUME;
    this.fadeBgVolume(this.targetVolume);
  }

  private noiseBurst(
    duration: number,
    filterFreq: number,
    volume = 0.18,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0,
    q = 1.2,
  ): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest) return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    source.start(now);
    source.stop(now + duration + 0.02);
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.35,
    delay = 0,
  ): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public playStart(): void {
    this.start();
    this.tone(440, 523.25, 0.14, 'triangle', 0.26, 0);
    this.tone(587.33, 659.25, 0.22, 'sine', 0.24, 0.09);
  }

  public playPop(): void {
    this.tone(360, 620, 0.11, 'sine', 0.26);
  }

  public playStamp(): void {
    this.tone(160, 72, 0.12, 'triangle', 0.42);
    this.tone(240, 120, 0.08, 'sine', 0.22, 0.015);
  }

  public playWobble(): void {
    this.tone(320, 460, 0.1, 'sine', 0.22, 0);
    this.tone(460, 390, 0.12, 'sine', 0.2, 0.09);
    this.tone(390, 520, 0.16, 'triangle', 0.2, 0.18);
  }

  public playTear(): void {
    this.tone(520, 290, 0.09, 'triangle', 0.2, 0);
    this.tone(680, 440, 0.11, 'sine', 0.18, 0.06);
  }

  public playClick(): void {
    this.tone(520, 410, 0.06, 'sine', 0.16);
  }

  public playSpooky(): void {
    this.tone(220, 185, 0.34, 'triangle', 0.2, 0);
    this.tone(311, 277, 0.3, 'sine', 0.14, 0.12);
  }

  public playBoing(): void {
    this.tone(210, 430, 0.16, 'sine', 0.24, 0);
    this.tone(430, 310, 0.14, 'sine', 0.18, 0.12);
  }

  public playWhoosh(): void {
    this.tone(620, 140, 0.42, 'triangle', 0.22, 0);
    this.tone(360, 110, 0.35, 'sine', 0.16, 0.08);
  }

  public playKiss(): void {
    this.tone(523.25, 659.25, 0.12, 'sine', 0.24, 0);
    this.tone(659.25, 783.99, 0.24, 'triangle', 0.24, 0.08);
    this.tone(1046.5, 1046.5, 0.34, 'sine', 0.16, 0.17);
  }

  public playSend(): void {
    this.tone(523.25, 587.33, 0.11, 'sine', 0.2, 0);
    this.tone(659.25, 783.99, 0.22, 'triangle', 0.22, 0.08);
    this.tone(987.77, 1046.5, 0.28, 'sine', 0.18, 0.17);
  }

  public playTicketTear(): void {
    this.noiseBurst(0.18, 2200, 0.26, 'bandpass', 0, 0.9);
    this.noiseBurst(0.14, 3400, 0.18, 'highpass', 0.06, 0.7);
    this.tone(587.33, 880, 0.22, 'triangle', 0.18, 0.11);
  }

  public playClink(): void {
    this.tone(1760, 1740, 0.28, 'sine', 0.16, 0);
    this.tone(2637, 2600, 0.22, 'sine', 0.1, 0.01);
  }

  public playFrySnatch(): void {
    this.tone(260, 760, 0.14, 'triangle', 0.22, 0);
    this.tone(760, 220, 0.18, 'sine', 0.24, 0.12);
    this.noiseBurst(0.08, 1800, 0.14, 'highpass', 0.08, 0.8);
  }

  public playCrunch(): void {
    this.noiseBurst(0.07, 1400, 0.22, 'bandpass', 0, 1.4);
    this.noiseBurst(0.06, 2600, 0.16, 'bandpass', 0.045, 1.6);
  }

  public playTimerTick(): void {
    this.tone(860, 520, 0.032, 'triangle', 0.09, 0);
  }

  public playNotif(): void {
    this.tone(783.99, 783.99, 0.09, 'sine', 0.16, 0);
    this.tone(1046.5, 1046.5, 0.16, 'sine', 0.18, 0.07);
  }

  public playPaperPlane(): void {
    this.noiseBurst(0.28, 900, 0.12, 'bandpass', 0, 1.1);
    this.tone(420, 620, 0.24, 'sine', 0.08, 0);
  }

  public playHeartbeat(): void {
    this.tone(96, 48, 0.14, 'sine', 0.34, 0);
    this.tone(84, 44, 0.16, 'sine', 0.26, 0.18);
  }

  public playDoorCreak(): void {
    this.tone(195, 132, 0.55, 'sawtooth', 0.04, 0);
    this.tone(310, 240, 0.42, 'triangle', 0.07, 0.05);
  }

  public playJumpCat(): void {
    this.tone(320, 880, 0.16, 'triangle', 0.28, 0);
    this.tone(880, 520, 0.24, 'sine', 0.24, 0.14);
    this.noiseBurst(0.18, 2200, 0.2, 'bandpass', 0, 1.0);
  }

  public playChainClack(): void {
    this.tone(240, 120, 0.04, 'square', 0.06, 0);
    this.noiseBurst(0.03, 1900, 0.08, 'highpass', 0, 2.0);
  }

  public playCameraFlash(): void {
    this.noiseBurst(0.06, 3800, 0.26, 'highpass', 0, 0.8);
    this.tone(1200, 320, 0.08, 'triangle', 0.16, 0);
  }

  public playFireworkPop(): void {
    this.noiseBurst(0.18, 420, 0.16, 'lowpass', 0, 0.8);
    this.noiseBurst(0.24, 2400, 0.09, 'bandpass', 0.05, 1.4);
    this.tone(520 + Math.random() * 280, 180, 0.18, 'sine', 0.08, 0.02);
  }

  public playShimmer(): void {
    this.tone(659.25, 880, 0.22, 'sine', 0.11, 0);
    this.tone(987.77, 1318.5, 0.26, 'triangle', 0.09, 0.08);
    this.tone(1567.98, 1760, 0.3, 'sine', 0.07, 0.16);
  }

  public dispose(): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.bgAudio) {
      this.bgAudio.pause();
    }
    this.isRunning = false;
  }
}

export const soundEngine = new SoundEngine();
