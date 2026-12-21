/**
 * Original Web Audio synthesizer for A Little Moment — The Next One.
 * Generates a warm, understated Rhodes-inspired ambient bed and subtle
 * playful interaction sounds — zero external files, zero copyright risk.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private chordStep = 0;
  private isMuted = false;
  private isRunning = false;

  // Warm, cozy Fmaj7 -> Dm7 -> Bbmaj7 -> C6/9 chord progression (Hz)
  private readonly chords: number[][] = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [146.83, 220.0, 261.63, 349.23], // Dm7
    [233.08, 293.66, 349.23, 440.0], // Bbmaj7
    [196.0, 246.94, 293.66, 329.63], // G6-ish gentle turnaround
  ];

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

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.16;
      this.ambientGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.34;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public start(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isRunning) return;
    this.isRunning = true;
    this.scheduleChord();
    this.ambientTimer = window.setInterval(() => {
      if (!this.isMuted && this.ctx?.state === 'running') {
        this.scheduleChord();
      }
    }, 3600);
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (!this.isMuted && !this.isRunning) {
      this.start();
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

  public setMood(mood: 'playful' | 'sincere'): void {
    if (!this.ctx || !this.ambientGain) return;
    const target = mood === 'sincere' ? 0.22 : 0.15;
    this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.6);
  }

  private scheduleChord(): void {
    const ctx = this.ctx;
    const dest = this.ambientGain;
    if (!ctx || !dest || this.isMuted) return;

    const chord = this.chords[this.chordStep % this.chords.length];
    this.chordStep += 1;
    const now = ctx.currentTime;

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      // Slight gentle analog warmth detune
      osc.detune.setValueAtTime((i - 1.5) * 3.5, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.Q.setValueAtTime(0.6, now);

      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.22 : 0.12, now + i * 0.09 + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.55);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc.start(now + i * 0.09);
      osc.stop(now + 3.7);
    });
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

  public dispose(): void {
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    this.isRunning = false;
  }
}

export const soundEngine = new SoundEngine();
