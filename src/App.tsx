import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { TopBar } from './components/TopBar';
import { SceneIntro } from './components/scenes/SceneIntro';
import { SceneConfessions } from './components/scenes/SceneConfessions';
import { ScenePlans } from './components/scenes/ScenePlans';
import { SceneSincere } from './components/scenes/SceneSincere';
import { SceneKiss } from './components/scenes/SceneKiss';
import { SceneReaction } from './components/scenes/SceneReaction';
import { soundEngine } from './audio/soundEngine';

const TOTAL_SCENES = 6;

export default function App() {
  const [scene, setScene] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isMuted, setIsMuted] = useState(false);
  const [audioStarted, setAudioStarted] = useState(false);

  const isSincere = scene === 3;

  useEffect(() => {
    soundEngine.setMood(isSincere ? 'sincere' : 'playful');
  }, [isSincere]);

  useEffect(() => {
    return () => {
      soundEngine.dispose();
    };
  }, []);

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_SCENES - 1, next));
      if (clamped === scene) return;
      setDirection(clamped > scene ? 1 : -1);
      setScene(clamped);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [scene],
  );

  const handleStart = useCallback(() => {
    soundEngine.playStart();
    setAudioStarted(true);
    setIsMuted(soundEngine.getMuted());
    goTo(1);
  }, [goTo]);

  const handleNext = useCallback(() => {
    soundEngine.playClick();
    goTo(scene + 1);
  }, [goTo, scene]);

  const handleBack = useCallback(() => {
    soundEngine.playClick();
    goTo(scene - 1);
  }, [goTo, scene]);

  const handleToggleMute = useCallback(() => {
    const muted = soundEngine.toggleMute();
    setIsMuted(muted);
    setAudioStarted(soundEngine.getRunning());
  }, []);

  // Keyboard navigation (skips while typing in textarea)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'textarea' || tag === 'input') return;
      if (e.key === 'ArrowRight' && scene > 0 && scene < TOTAL_SCENES - 1) {
        goTo(scene + 1);
      } else if (e.key === 'ArrowLeft' && scene > 0) {
        goTo(scene - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goTo, scene]);

  return (
    <motion.div
      animate={{
        backgroundColor: isSincere ? '#eef1ec' : '#f6f1e7',
      }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-dvh w-full overflow-x-hidden flex flex-col"
    >
      {/* Subtle tactile paper grain */}
      <div
        aria-hidden="true"
        className="paper-grain fixed inset-0 pointer-events-none opacity-[0.028] z-0"
      />

      {/* Soft ambient organic forms */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div
          animate={{
            x: isSincere ? -30 : 0,
            y: isSincere ? 20 : 0,
            backgroundColor: isSincere
              ? 'rgba(63, 90, 69, 0.09)'
              : 'rgba(216, 162, 60, 0.14)',
          }}
          transition={{ duration: 1.2, ease: 'easeInOut' }}
          className="absolute -top-32 -right-24 w-[420px] h-[420px] rounded-full blur-[90px]"
        />
        <motion.div
          animate={{
            x: isSincere ? 24 : 0,
            y: isSincere ? -20 : 0,
            backgroundColor: isSincere
              ? 'rgba(63, 90, 69, 0.06)'
              : 'rgba(214, 79, 59, 0.09)',
          }}
          transition={{ duration: 1.2, ease: 'easeInOut' }}
          className="absolute -bottom-36 -left-24 w-[380px] h-[380px] rounded-full blur-[90px]"
        />
      </div>

      <TopBar
        currentScene={scene}
        totalScenes={TOTAL_SCENES}
        isMuted={isMuted}
        audioStarted={audioStarted}
        isSincere={isSincere}
        onBack={handleBack}
        onToggleMute={handleToggleMute}
      />

      <main className="relative z-10 flex-1 w-full px-5 sm:px-8 pt-20 pb-12 flex flex-col justify-center">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={scene}
            custom={direction}
            initial={{ opacity: 0, y: direction * 22 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direction * -16 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            {scene === 0 && <SceneIntro onStart={handleStart} />}
            {scene === 1 && <SceneConfessions onNext={handleNext} />}
            {scene === 2 && <ScenePlans onNext={handleNext} />}
            {scene === 3 && <SceneSincere onNext={handleNext} />}
            {scene === 4 && <SceneKiss onNext={handleNext} />}
            {scene === 5 && <SceneReaction onRestart={() => goTo(0)} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </motion.div>
  );
}
