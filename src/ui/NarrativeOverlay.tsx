import { useEffect, useRef, useState } from 'react';
import {
  experienceConfig,
  SEQUENCE_ORDER,
  type ExperiencePhase,
} from '../config/experience.config';
import { narrativeByPhase, type NarrativePosition } from '../config/narrative.config';

interface NarrativeOverlayProps {
  phase: ExperiencePhase;
  canAdvance: boolean;
  messageComplete: boolean;
  onMessageComplete: () => void;
  onContinue: () => void;
  onReplay: () => void;
}

function getPositionClasses(position: NarrativePosition): string {
  if (position === 'center') {
    return 'inset-0 items-center justify-center px-7 text-center';
  }
  return 'inset-x-0 bottom-0 items-end justify-center px-5 sm:px-8 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-8 text-center';
}

/**
 * Moteur de narration indépendant à navigation strictement manuelle.
 * - Révèle le message progressivement et le garde affiché indéfiniment.
 * - Signale à la machine à états quand tout le texte est lisible (`onMessageComplete`).
 * - Affiche ensuite une invitation discrète « Continuer » sans fond opaque ni cadre lourd.
 */
export function NarrativeOverlay({
  phase,
  canAdvance,
  messageComplete,
  onMessageComplete,
  onContinue,
  onReplay,
}: NarrativeOverlayProps) {
  const moment = narrativeByPhase[phase] ?? null;
  const [elapsedSec, setElapsedSec] = useState(0);
  const completedRef = useRef(false);

  useEffect(() => {
    setElapsedSec(0);
    completedRef.current = false;
    if (!moment) return;

    const startedAt = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = (now - startedAt) * 0.001;
      setElapsedSec(elapsed);
      if (!completedRef.current && elapsed >= moment.continueReadyAt) {
        completedRef.current = true;
        onMessageComplete();
      }
      if (elapsed < moment.continueReadyAt + 0.5) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [phase, moment, onMessageComplete]);

  const idx = SEQUENCE_ORDER.indexOf(phase as never);
  const progressPct =
    idx >= 0 ? Math.min(100, Math.round(((idx + 1) / SEQUENCE_ORDER.length) * 100)) : 0;

  if (!moment) return null;

  const isHeartFinale = phase === 'HEART';

  return (
    <>
      {/* Fil de progression ultra-discret en haut de l'écran (1.5px) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 h-[1.5px] bg-white/[0.04]">
        <div
          className="h-full bg-gradient-to-r from-[#f7d598]/40 via-[#f7a4be]/70 to-[#fff3e2]/85 transition-all duration-[900ms] ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div
        className={`pointer-events-none fixed z-10 flex ${getPositionClasses(moment.position)}`}
        aria-live="polite"
      >
        <div
          className={`w-full ${
            isHeartFinale
              ? 'max-w-[38rem] space-y-2.5 sm:space-y-3'
              : 'max-w-[35rem] space-y-1.5 sm:space-y-2'
          } text-shadow-night`}
        >
          {moment.parts.map((part, i) => {
            const isVisible = elapsedSec >= part.appearAt;

            const toneClass =
              part.tone === 'warm-gold'
                ? 'text-[#f8dfc0]'
                : 'text-[#fbf5ee]/95';

            const sizeClass = isHeartFinale
              ? part.tone === 'warm-gold'
                ? 'text-[clamp(1.22rem,3.3vw,1.52rem)] pt-1.5 tracking-[0.025em]'
                : 'text-[clamp(0.95rem,2.45vw,1.15rem)] leading-[1.58] tracking-[0.012em]'
              : phase === 'INTRO'
                ? 'text-[clamp(1.12rem,3.2vw,1.5rem)] leading-[1.68] tracking-[0.02em]'
                : part.italic
                  ? 'text-[clamp(0.98rem,2.6vw,1.22rem)] leading-[1.52] tracking-[0.016em]'
                  : 'text-[clamp(0.94rem,2.45vw,1.16rem)] leading-[1.55] tracking-[0.014em]';

            const motionClass = isVisible
              ? 'opacity-100 translate-y-0'
              : moment.enter === 'soft-fade'
                ? 'opacity-0 translate-y-0'
                : 'opacity-0 translate-y-3';

            return (
              <p
                key={`${phase}-${i}`}
                className={`font-serif-editorial font-normal transition-all duration-[1100ms] ease-out ${
                  part.italic ? 'italic' : ''
                } ${toneClass} ${sizeClass} ${motionClass}`}
              >
                {part.text}
              </p>
            );
          })}

          {/* Navigation explicite « Continuer » (uniquement après affichage complet du message) */}
          {!isHeartFinale && (
            <div
              className={`pt-5 sm:pt-6 transition-all duration-[900ms] ease-out ${
                canAdvance
                  ? 'opacity-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 translate-y-2 pointer-events-none'
              }`}
            >
              <button
                type="button"
                disabled={!canAdvance}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onContinue();
                }}
                className="group inline-flex flex-col items-center gap-1.5 px-4 py-2 text-[0.76rem] uppercase tracking-[0.34em] text-[#f8dfc0]/88 hover:text-[#fff8ee] active:text-[#fff8ee] transition-all duration-300 focus:outline-none focus-visible:text-[#fff8ee]"
              >
                <span className="transition-transform duration-300 group-hover:translate-x-0.5">
                  {experienceConfig.copy.continueLabel}
                </span>
                <span className="block h-px w-10 bg-[#f8dfc0]/48 transition-all duration-300 group-hover:w-16 group-hover:bg-[#fff8ee]/90" />
              </button>
            </div>
          )}

          {/* Dernière scène : aucune transition automatique, uniquement un lien discret pour revoir */}
          {isHeartFinale && (
            <div
              className={`pt-4 transition-all duration-[1200ms] ease-out ${
                messageComplete
                  ? 'opacity-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 translate-y-2 pointer-events-none'
              }`}
            >
              <button
                type="button"
                disabled={!messageComplete}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onReplay();
                }}
                className="text-[0.68rem] uppercase tracking-[0.34em] text-[#f7ddb0]/62 hover:text-[#fff6ea]/95 transition-colors duration-300 border-b border-transparent hover:border-[#f7ddb0]/50 pb-0.5 px-3 py-1 focus:outline-none focus-visible:border-[#f7ddb0]"
              >
                {experienceConfig.copy.replayLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
