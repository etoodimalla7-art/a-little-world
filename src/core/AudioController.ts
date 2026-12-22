/**
 * Contrôleur audio singleton-safe en boucle.
 * Empêche toute double lecture (notamment sous React StrictMode / rechargements)
 * en gardant une garde `disposed` et une référence unique de l'élément audio actif.
 */
let activeGlobalAudio: HTMLAudioElement | null = null;

export class AudioController {
  private audio: HTMLAudioElement | null = null;
  private readonly url: string | null;
  private readonly targetVolume: number;
  private muted = false;
  private disposed = false;
  private playPending = false;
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
    if (this.disposed || !this.url) return null;

    if (!this.audio) {
      // Garantit qu'aucun autre flux audio résiduel ne joue en parallèle
      if (activeGlobalAudio && activeGlobalAudio !== this.audio) {
        try {
          activeGlobalAudio.pause();
          activeGlobalAudio.src = '';
        } catch {
          // ignore
        }
        activeGlobalAudio = null;
      }

      const el = new Audio(this.url);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0;
      el.muted = this.muted;
      el.setAttribute('playsinline', '');
      this.audio = el;
      activeGlobalAudio = el;
    }

    return this.audio;
  }

  /**
   * Tente la lecture en boucle dès l'ouverture du lien.
   * Si le navigateur bloque l'autoplay, la lecture démarre au tout premier geste.
   */
  tryAutoplay(): void {
    if (this.disposed || !this.url) return;
    const el = this.ensureElement();
    if (!el || !el.paused || this.playPending) return;

    this.playPending = true;
    el.play()
      .then(() => {
        this.playPending = false;
        if (this.disposed || this.audio !== el) {
          el.pause();
          el.src = '';
          return;
        }
        this.detachUnlockListeners();
        this.fadeTo(this.muted ? 0 : this.targetVolume, 1000);
      })
      .catch(() => {
        this.playPending = false;
        if (this.disposed || this.audio !== el) return;
        this.attachUnlockListeners();
      });
  }

  unlockAndPlay(): void {
    if (this.disposed || !this.url) return;
    const el = this.ensureElement();
    if (!el) return;

    if (!el.paused) {
      this.detachUnlockListeners();
      el.muted = this.muted;
      if (!this.muted && el.volume < this.targetVolume * 0.9) {
        this.fadeTo(this.targetVolume, 650);
      }
      return;
    }

    if (this.playPending) return;
    this.playPending = true;
    el.muted = this.muted;
    el.play()
      .then(() => {
        this.playPending = false;
        if (this.disposed || this.audio !== el) {
          el.pause();
          el.src = '';
          return;
        }
        this.detachUnlockListeners();
        this.fadeTo(this.muted ? 0 : this.targetVolume, 800);
      })
      .catch(() => {
        this.playPending = false;
        if (this.disposed || this.audio !== el) return;
        this.attachUnlockListeners();
      });
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    const el = this.ensureElement();
    if (!el) return this.muted;

    el.muted = this.muted;
    if (!this.muted && el.paused) {
      this.unlockAndPlay();
    } else {
      this.fadeTo(this.muted ? 0 : this.targetVolume, 320);
    }
    return this.muted;
  }

  private attachUnlockListeners(): void {
    if (this.disposed || this.unlockBound) return;
    this.unlockBound = () => {
      if (this.disposed) {
        this.detachUnlockListeners();
        return;
      }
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

  private cancelFade(): void {
    if (this.fadeFrame !== null) {
      cancelAnimationFrame(this.fadeFrame);
      this.fadeFrame = null;
    }
  }

  private fadeTo(target: number, durationMs: number): void {
    if (this.disposed || !this.audio) return;
    this.cancelFade();
    const el = this.audio;
    const startVol = el.volume;
    const startTime = performance.now();
    const clampedTarget = Math.min(1, Math.max(0, target));

    const step = (now: number) => {
      if (this.disposed || this.audio !== el) {
        this.fadeFrame = null;
        return;
      }
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t * t * (3 - 2 * t);
      el.volume = Math.min(1, Math.max(0, startVol + (clampedTarget - startVol) * eased));
      if (t < 1) {
        this.fadeFrame = requestAnimationFrame(step);
      } else {
        this.fadeFrame = null;
      }
    };
    this.fadeFrame = requestAnimationFrame(step);
  }

  dispose(): void {
    this.disposed = true;
    this.playPending = false;
    this.detachUnlockListeners();
    this.cancelFade();

    const el = this.audio;
    this.audio = null;
    if (el) {
      try {
        el.pause();
        el.removeAttribute('src');
        el.load();
      } catch {
        // ignore
      }
      if (activeGlobalAudio === el) {
        activeGlobalAudio = null;
      }
    }
  }
}
