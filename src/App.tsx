import { useCallback, useEffect, useRef, useState } from 'react';
import { experienceConfig } from './config/experience.config';
import { Experience } from './core/Experience';
import type { StateSnapshot } from './core/StateMachine';
import { IntroOverlay } from './ui/IntroOverlay';
import { NarrativeOverlay } from './ui/NarrativeOverlay';
import { AudioToggle } from './ui/AudioToggle';

const INITIAL_STATE: StateSnapshot = {
  phase: 'IDLE',
  messageComplete: false,
  canAdvance: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const experienceRef = useRef<Experience | null>(null);

  const [state, setState] = useState<StateSnapshot>(INITIAL_STATE);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let instance: Experience | null = null;
    try {
      instance = new Experience(container, {
        onStateChange: (next) => {
          setState(next);
        },
        onFirstInteract: () => {
          setHasInteracted(true);
        },
        onWebglError: () => {
          setWebglError(true);
        },
      });
      experienceRef.current = instance;
    } catch {
      setWebglError(true);
    }

    return () => {
      experienceRef.current = null;
      if (instance) {
        instance.dispose();
      }
    };
  }, []);

  const handleStart = useCallback(() => {
    experienceRef.current?.start();
  }, []);

  const handleContinue = useCallback(() => {
    experienceRef.current?.advance();
  }, []);

  const handleMessageComplete = useCallback(() => {
    experienceRef.current?.markMessageComplete();
  }, []);

  const handleReplay = useCallback(() => {
    experienceRef.current?.replay();
  }, []);

  const handleToggleMute = useCallback(() => {
    if (!experienceRef.current) return;
    setMuted(experienceRef.current.toggleMute());
  }, []);

  const showExploreHint =
    !webglError &&
    !hasInteracted &&
    (state.phase === 'ROSE' ||
      state.phase === 'ROLLERCOASTER' ||
      state.phase === 'FERRIS_WHEEL' ||
      state.phase === 'HEART');

  const audioConfigured = Boolean(experienceConfig.audioUrl);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#020206]">
      {/* Conteneur WebGL dédié, isolé de tout calque UI React */}
      <div
        ref={mountRef}
        className="fixed inset-0 h-full w-full"
        aria-label="Expérience 3D interactive : Our Little Universe"
      />

      {/* Invitation minimale d'ouverture */}
      {!webglError && (
        <IntroOverlay visible={state.phase === 'IDLE'} onStart={handleStart} />
      )}

      {/* Indication éphémère discrète en haut pour découvrir la rotation 3D */}
      {showExploreHint && (
        <p className="pointer-events-none fixed top-[max(1.25rem,env(safe-area-inset-top))] inset-x-0 z-10 text-center text-[0.65rem] uppercase tracking-[0.3em] text-[#f7efe6]/45 text-shadow-night transition-opacity duration-1000">
          {experienceConfig.copy.exploreHint}
        </p>
      )}

      {/* Narration émotionnelle à navigation manuelle sur les 15 scènes */}
      {!webglError && state.phase !== 'IDLE' && (
        <NarrativeOverlay
          phase={state.phase}
          canAdvance={state.canAdvance}
          messageComplete={state.messageComplete}
          onMessageComplete={handleMessageComplete}
          onContinue={handleContinue}
          onReplay={handleReplay}
        />
      )}

      {/* Contrôle audio discret affiché dès l'ouverture */}
      <AudioToggle
        visible={audioConfigured}
        muted={muted}
        onToggle={handleToggleMute}
      />

      {/* Fallback sobre si WebGL est indisponible */}
      {webglError && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center px-8 text-center">
          <h1 className="font-serif-editorial text-2xl text-[#f7ddb0] mb-3">
            {experienceConfig.copy.webglFallbackTitle}
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-[#f7efe6]/75">
            {experienceConfig.copy.webglFallbackText}
          </p>
        </div>
      )}
    </main>
  );
}
