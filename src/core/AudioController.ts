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
  private unlockBound: (() => void) | null = null;

  constructor(url: string | null, defaultVolume = 0.55) {
    this.url = url;
    this.targetVolume = Math.min(1, Math.max(0, defaultVolume));
  }

  get isConfigured(): boolean {
    return Boolean(this.url);
  }

  get isMuted(): boolean {
    return this.muted;
  }

  private ensureElement(): HTMLAudioElement | null {
    if (!this.url) return null;
    if (!this.audio) {
      this.audio = new Audio(this.url);
      this.audio.loop = true;
      this.audio.preload = 'auto';
      this.audio.volume = 0;
      this.audio.setAttribute('playsinline', '');
    }
    return this.audio;
  }

  /**
   * Tente de démarrer la lecture en boucle dès l'ouverture du lien.
   * Si le navigateur bloque l'autoplay, la lecture démarre automatiquement
   * au tout premier toucher / clic de l'utilisateur.
   */
  tryAutoplay(): void {
    const el = this.ensureElement();
    if (!el) return;

    if (!el.paused) return;

    el.play()
      .then(() => {
        this.detachUnlockListeners();
        this.fadeTo(this.muted ? 0 : this.targetVolume, 1200);
      })
      .catch(() => {
        this.attachUnlockListeners();
      });
  }

  unlockAndPlay(): void {
    const el = this.ensureElement();
    if (!el) return;

    if (!el.paused) {
      this.detachUnlockListeners();
      if (!this.muted && el.volume < this.targetVolume * 0.9) {
        this.fadeTo(this.targetVolume, 800);
      }
      return;
    }

    el.play()
      .then(() => {
        this.detachUnlockListeners();
        this.fadeTo(this.muted ? 0 : this.targetVolume, 950);
      })
      .catch(() => {
        this.attachUnlockListeners();
      });
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    const el = this.ensureElement();
    if (el) {
      if (!this.muted && el.paused) {
        this.unlockAndPlay();
      } else {
        this.fadeTo(this.muted ? 0 : this.targetVolume, 400);
      }
    }
    return this.muted;
  }

  private attachUnlockListeners(): void {
    if (this.unlockBound) return;
    this.unlockBound = () => {
      this.unlockAndPlay();
    };
    window.addEventListener('pointerdown', this.unlockBound, { passive: true });
    window.addEventListener('touchstart', this.unlockBound, { passive: true });
    window.addEventListener('keydown', this.unlockBound, { passive: true });
  }

  private detachUnlockListeners(): void {
    if (!this.unlockBound) return;
    window.removeEventListener('pointerdown', this.unlockBound);
    window.removeEventListener('touchstart', this.unlockBound);
    window.removeEventListener('keydown', this.unlockBound);
    this.unlockBound = null;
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
    this.detachUnlockListeners();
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
