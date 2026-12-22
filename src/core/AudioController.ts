/**
 * Contrôleur audio optionnel et discret.
 * Totalement inactif tant que `experienceConfig.audioUrl` vaut `null`.
 */
export class AudioController {
  private audio: HTMLAudioElement | null = null;
  private url: string | null;
  private targetVolume: number;
  private muted = false;
  private fadeFrame: number | null = null;

  constructor(url: string | null, defaultVolume = 0.45) {
    this.url = url;
    this.targetVolume = Math.min(1, Math.max(0, defaultVolume));
  }

  get isConfigured(): boolean {
    return Boolean(this.url);
  }

  get isMuted(): boolean {
    return this.muted;
  }

  unlockAndPlay(): void {
    if (!this.url) return;
    if (!this.audio) {
      this.audio = new Audio(this.url);
      this.audio.loop = true;
      this.audio.preload = 'auto';
      this.audio.volume = 0;
    }
    this.audio.play().then(() => {
      this.fadeTo(this.muted ? 0 : this.targetVolume, 1400);
    }).catch(() => {
      // Autoplay bloqué ou fichier absent : l'expérience continue sans erreur.
    });
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.audio) {
      this.fadeTo(this.muted ? 0 : this.targetVolume, 450);
    }
    return this.muted;
  }

  private fadeTo(target: number, durationMs: number): void {
    if (!this.audio) return;
    if (this.fadeFrame !== null) {
      cancelAnimationFrame(this.fadeFrame);
      this.fadeFrame = null;
    }
    const startVol = this.audio.volume;
    const startTime = performance.now();
    const step = (now: number) => {
      if (!this.audio) return;
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t * t * (3 - 2 * t);
      this.audio.volume = startVol + (target - startVol) * eased;
      if (t < 1) {
        this.fadeFrame = requestAnimationFrame(step);
      } else {
        this.fadeFrame = null;
      }
    };
    this.fadeFrame = requestAnimationFrame(step);
  }

  dispose(): void {
    if (this.fadeFrame !== null) {
      cancelAnimationFrame(this.fadeFrame);
      this.fadeFrame = null;
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
      this.audio = null;
    }
  }
}
