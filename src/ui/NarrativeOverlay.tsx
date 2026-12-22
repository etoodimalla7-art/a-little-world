import { useEffect, useState } from 'react';
import { experienceConfig, type ExperiencePhase } from '../config/experience.config';
import { narrativeByPhase, type NarrativePosition } from '../config/narrative.config';

interface NarrativeOverlayProps {
  phase: ExperiencePhase;
  onReplay: () => void;
}

function getPositionClasses(position: NarrativePosition): string {
  switch (position) {
    case 'center':
      return 'inset-0 items-center justify-center px-7 text-center';
    case 'top':
      return 'inset-x-0 top-0 items-start justify-center px-6 pt-[max(2.2rem,env(safe-area-inset-top))] text-center';
    case 'lower-third':
      return 'inset-x-0 bottom-[13vh] items-center justify-end px-6 text-center';
    case 'bottom':
    default:
      return 'inset-x-0 bottom-0 items-end justify-center px-6 sm:px-8 pb-[max(1.85rem,env(safe-area-inset-bottom))] pt-8 text-center';
  }
}

/**
 * Moteur de narration indépendant du moteur graphique Three.js.
 * Pilote l'apparition et la disparition progressives de chaque message
 * selon la configuration centralisée dans `src/config/narrative.config.ts`.
 */
export function NarrativeOverlay({ phase, onReplay }: NarrativeOverlayProps) {
  const moment = narrativeByPhase[phase] ?? null;
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setElapsedSec(0);
    if (!moment) return;

    const startedAt = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      setElapsedSec((now - startedAt) * 0.001);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [phase, moment]);

  if (!moment) return null;

  const isFinale = moment.id === 'finale';
  const showReplay = isFinale && elapsedSec >= 7.6;

  return (
    <div
      className={`pointer-events-none fixed z-10 flex ${getPositionClasses(moment.position)}`}
      aria-live="polite"
    >
      <div
        className={`w-full ${
          isFinale ? 'max-w-[36rem] space-y-3 sm:space-y-3.5' : 'max-w-[33rem] space-y-2'
        } text-shadow-night`}
      >
        {moment.parts.map((part, idx) => {
          const isStarted = elapsedSec >= part.appearAt;
          const isHiding = part.hideAt !== undefined && elapsedSec >= part.hideAt;
          const isVisible = isStarted && !isHiding;

          const toneClass =
            part.tone === 'warm-gold'
              ? 'text-[#f8dfc0]'
              : 'text-[#fbf5ee]/95';

          const sizeClass = isFinale
            ? part.tone === 'warm-gold'
              ? 'text-[clamp(1.22rem,3.3vw,1.52rem)] pt-1.5 tracking-[0.025em]'
              : 'text-[clamp(0.98rem,2.55vw,1.2rem)] leading-[1.62] tracking-[0.012em]'
            : moment.id === 'intro'
              ? 'text-[clamp(1.12rem,3.2vw,1.52rem)] leading-[1.68] tracking-[0.02em]'
              : part.italic
                ? 'text-[clamp(1.02rem,2.75vw,1.28rem)] leading-[1.55] tracking-[0.018em]'
                : 'text-[clamp(0.98rem,2.6vw,1.22rem)] leading-[1.58] tracking-[0.015em]';

          const motionClass = isVisible
            ? 'opacity-100 translate-y-0'
            : isHiding
              ? moment.exit === 'fade-up'
                ? 'opacity-0 -translate-y-2.5'
                : 'opacity-0 translate-y-0'
              : moment.enter === 'soft-fade'
                ? 'opacity-0 translate-y-0'
                : 'opacity-0 translate-y-3';

          return (
            <p
              key={`${moment.id}-${idx}`}
              className={`font-serif-editorial font-normal transition-all duration-[1100ms] ease-out ${
                part.italic ? 'italic' : ''
              } ${toneClass} ${sizeClass} ${motionClass}`}
            >
              {part.text}
            </p>
          );
        })}

        {isFinale && (
          <div
            className={`pt-4 transition-all duration-[1200ms] ease-out ${
              showReplay
                ? 'opacity-100 translate-y-0 pointer-events-auto'
                : 'opacity-0 translate-y-2 pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={onReplay}
              className="text-[0.68rem] uppercase tracking-[0.34em] text-[#f7ddb0]/62 hover:text-[#fff6ea]/95 transition-colors duration-300 border-b border-transparent hover:border-[#f7ddb0]/50 pb-0.5 focus:outline-none focus-visible:border-[#f7ddb0]"
            >
              {experienceConfig.copy.replayLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
