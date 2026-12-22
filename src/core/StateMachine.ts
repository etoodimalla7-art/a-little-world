import { type ExperiencePhase, experienceConfig } from '../config/experience.config';

export type PhaseChangeListener = (next: ExperiencePhase, prev: ExperiencePhase) => void;

const AUTO_SEQUENCE: ReadonlyArray<{
  phase: ExperiencePhase;
  durationKey: keyof typeof experienceConfig.timings;
}> = [
  { phase: 'INTRO', durationKey: 'introDuration' },
  { phase: 'FIREWORKS', durationKey: 'fireworksDuration' },
  { phase: 'GATHERING', durationKey: 'gatheringDuration' },
  { phase: 'ROSE', durationKey: 'roseHoldDuration' },
  { phase: 'TRANSITION', durationKey: 'transitionDuration' },
  { phase: 'HEART', durationKey: 'heartHoldDuration' },
];

export class StateMachine {
  private _phase: ExperiencePhase = 'IDLE';
  private _phaseElapsed = 0;
  private _totalElapsed = 0;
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

  /** Progression normalisée [0..1] pour la phase en cours */
  get phaseProgress(): number {
    const duration = this.getPhaseDuration(this._phase);
    if (duration <= 0) return 1;
    return Math.min(1, Math.max(0, this._phaseElapsed / duration));
  }

  subscribe(listener: PhaseChangeListener): () => void {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  start(): void {
    this._totalElapsed = 0;
    this.setPhase('INTRO');
  }

  replay(): void {
    this._totalElapsed = 0;
    this.setPhase('INTRO');
  }

  setPhase(next: ExperiencePhase): void {
    if (next === this._phase && this._phaseElapsed > 0) return;
    const prev = this._phase;
    this._phase = next;
    this._phaseElapsed = 0;
    for (const listener of this._listeners) {
      listener(next, prev);
    }
  }

  update(dt: number): void {
    if (this._phase === 'IDLE') {
      this._phaseElapsed += dt;
      return;
    }

    this._totalElapsed += dt;
    this._phaseElapsed += dt;

    if (this._phase === 'MESSAGE') {
      return;
    }

    const duration = this.getPhaseDuration(this._phase);
    if (duration > 0 && this._phaseElapsed >= duration) {
      const idx = AUTO_SEQUENCE.findIndex((s) => s.phase === this._phase);
      if (idx >= 0 && idx < AUTO_SEQUENCE.length - 1) {
        this.setPhase(AUTO_SEQUENCE[idx + 1].phase);
      } else {
        this.setPhase('MESSAGE');
      }
    }
  }

  private getPhaseDuration(phase: ExperiencePhase): number {
    const t = experienceConfig.timings;
    switch (phase) {
      case 'INTRO':
        return t.introDuration;
      case 'FIREWORKS':
        return t.fireworksDuration;
      case 'GATHERING':
        return t.gatheringDuration;
      case 'ROSE':
        return t.roseHoldDuration;
      case 'TRANSITION':
        return t.transitionDuration;
      case 'HEART':
        return t.heartHoldDuration;
      default:
        return 0;
    }
  }
}
