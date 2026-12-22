import { type ExperiencePhase, SEQUENCE_ORDER } from '../config/experience.config';

export interface StateSnapshot {
  phase: ExperiencePhase;
  messageComplete: boolean;
  canAdvance: boolean;
}

export type PhaseChangeListener = (next: StateSnapshot, prev: ExperiencePhase) => void;

/**
 * Machine à états à navigation strictement manuelle.
 * Aucun timer, compteur ou délai ne fait avancer automatiquement une scène :
 * seule l'action explicite de l'utilisateur sur « Continuer » appelle `advance()`.
 */
export class StateMachine {
  private _phase: ExperiencePhase = 'IDLE';
  private _phaseElapsed = 0;
  private _totalElapsed = 0;
  private _messageComplete = false;
  private _listeners = new Set<PhaseChangeListener>();

  get phase(): ExperiencePhase {
    return this._phase;
  }

  get phaseElapsed(): number {
    return this._phaseElapsed;
  }

  get totalElapsed(): number {
    return this._totalElapsed;
  }

  get messageComplete(): boolean {
    return this._messageComplete;
  }

  get canAdvance(): boolean {
    if (this._phase === 'IDLE' || this._phase === 'HEART') return false;
    return this._messageComplete;
  }

  get isLastScene(): boolean {
    return this._phase === 'HEART';
  }

  get sceneIndex(): number {
    if (this._phase === 'IDLE') return -1;
    return SEQUENCE_ORDER.indexOf(this._phase);
  }

  get storyProgress(): number {
    const idx = this.sceneIndex;
    if (idx < 0) return 0;
    return Math.min(1, (idx + 1) / SEQUENCE_ORDER.length);
  }

  get snapshot(): StateSnapshot {
    return {
      phase: this._phase,
      messageComplete: this._messageComplete,
      canAdvance: this.canAdvance,
    };
  }

  subscribe(listener: PhaseChangeListener): () => void {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  private emit(prev: ExperiencePhase): void {
    const snap = this.snapshot;
    for (const listener of this._listeners) {
      listener(snap, prev);
    }
  }

  start(): void {
    this._totalElapsed = 0;
    this.setPhase('INTRO');
  }

  replay(): void {
    this._totalElapsed = 0;
    this.setPhase('INTRO');
  }

  /** Signale que le message de la scène courante est entièrement révélé */
  markMessageComplete(): void {
    if (this._messageComplete || this._phase === 'IDLE') return;
    this._messageComplete = true;
    this.emit(this._phase);
  }

  /**
   * Avance vers la scène suivante uniquement suite à une action explicite
   * de l'utilisateur sur « Continuer » lorsque la navigation est autorisée.
   */
  advance(): boolean {
    if (!this.canAdvance) return false;
    const idx = this.sceneIndex;
    if (idx >= 0 && idx < SEQUENCE_ORDER.length - 1) {
      this.setPhase(SEQUENCE_ORDER[idx + 1]);
      return true;
    }
    return false;
  }

  setPhase(next: ExperiencePhase): void {
    const prev = this._phase;
    this._phase = next;
    this._phaseElapsed = 0;
    this._messageComplete = false;
    this.emit(prev);
  }

  update(dt: number): void {
    this._phaseElapsed += dt;
    if (this._phase !== 'IDLE') {
      this._totalElapsed += dt;
    }
  }
}
