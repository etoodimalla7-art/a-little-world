import { useCallback, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight, Check, Ticket } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { RestaurantAdventure } from './adventures/RestaurantAdventure';
import { StudyAdventure } from './adventures/StudyAdventure';
import { CinemaAdventure } from './adventures/CinemaAdventure';
import { ParkAdventure } from './adventures/ParkAdventure';

interface ScenePlansProps {
  onNext: () => void;
}

type ChapterId = 'restaurant' | 'study' | 'cinema' | 'park';

const CHAPTERS: { id: ChapterId; num: string; label: string }[] = [
  { id: 'restaurant', num: '01', label: 'Restaurant' },
  { id: 'study', num: '02', label: 'Révisions' },
  { id: 'cinema', num: '03', label: 'Cinéma' },
  { id: 'park', num: '04', label: 'Parc' },
];

export function ScenePlans({ onNext }: ScenePlansProps) {
  const [opened, setOpened] = useState(false);
  const [tearing, setTearing] = useState(false);
  const [active, setActive] = useState<ChapterId>('restaurant');
  const [completed, setCompleted] = useState<Set<ChapterId>>(new Set());

  // Subtle 3D tilt on invitation ticket
  const ticketRef = useRef<HTMLDivElement | null>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 180, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 180, damping: 20 });
  const rotateY = useTransform(springX, [-0.5, 0.5], [-7, 7]);
  const rotateX = useTransform(springY, [-0.5, 0.5], [6, -6]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ticketRef.current;
    if (!el || tearing) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(px);
    mouseY.set(py);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleOpenProgramme = () => {
    if (tearing) return;
    setTearing(true);
    soundEngine.playTicketTear();
    window.setTimeout(() => {
      setOpened(true);
      setTearing(false);
    }, 520);
  };

  const markComplete = useCallback((id: ChapterId) => {
    setCompleted((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const selectChapter = (id: ChapterId) => {
    if (id === active) return;
    if (active === 'cinema') {
      soundEngine.setMood('playful');
    }
    soundEngine.playClick();
    setActive(id);
  };

  const goNextChapter = () => {
    if (active === 'cinema') {
      soundEngine.setMood('playful');
    }
    const idx = CHAPTERS.findIndex((c) => c.id === active);
    if (idx < CHAPTERS.length - 1) {
      soundEngine.playPop();
      setActive(CHAPTERS[idx + 1].id);
    } else {
      onNext();
    }
  };

  const handleFinishAll = () => {
    soundEngine.setMood('playful');
    soundEngine.playClick();
    onNext();
  };

  const allDone = completed.size === CHAPTERS.length;

  return (
    <section className="w-full max-w-5xl mx-auto pt-2 pb-12">
      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.div
            key="invite"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-[68vh] flex flex-col items-center justify-center px-2"
          >
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="text-xs font-medium text-[#5f5950] tracking-[0.14em] uppercase">
                Nos prochaines aventures · 4 escales
              </span>
              <h2
                className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#1e1d1b] mt-3 leading-[1.08]"
                style={{ textWrap: 'balance' }}
              >
                J&apos;ai préparé quelques activités pour nous deux.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#5f5950] leading-relaxed max-w-lg mx-auto">
                J&apos;ai même fait un programme. Oui, je sais, je suis très organisé.
                Profite, ça n&apos;arrive pas tous les jours. 😂
              </p>
            </div>

            {/* Interactive 3D-tilt tearable ticket */}
            <div
              style={{ perspective: 1100 }}
              className="w-full max-w-xl mx-auto"
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
            >
              <motion.div
                ref={ticketRef}
                style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
                className="relative flex flex-col sm:flex-row rounded-2xl overflow-hidden shadow-[0_32px_68px_-28px_rgba(30,29,27,0.34)] border border-[#1e1d1b]/14 bg-[#fbf8f3]"
              >
                {/* Main ticket body */}
                <div className="flex-1 p-6 sm:p-8 flex flex-col justify-between gap-6 border-b sm:border-b-0 sm:border-r border-dashed border-[#1e1d1b]/20 relative">
                  <div className="flex items-center justify-between text-xs text-[#5f5950]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#d64f3b]">
                      <Ticket className="w-3.5 h-3.5" />
                      <span>Pass officiel</span>
                    </span>
                    <span className="tabular-nums">N° 002 · Valable à vie</span>
                  </div>

                  <div>
                    <p className="font-display italic text-2xl sm:text-3xl text-[#1e1d1b] leading-snug">
                      Programme très (pas) sérieux
                    </p>
                    <p className="mt-2 text-xs sm:text-sm text-[#5f5950]">
                      Restaurant · Révisions · Cinéma · Parc d&apos;attractions
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#5f5950]">
                    <span>Admet : 2 complices</span>
                    <span>Rires garantis</span>
                  </div>
                </div>

                {/* Perforated Tearable Stub */}
                <motion.button
                  type="button"
                  onClick={handleOpenProgramme}
                  animate={
                    tearing
                      ? { x: 46, y: 22, rotate: 16, opacity: 0 }
                      : { x: 0, y: 0, rotate: 0, opacity: 1 }
                  }
                  whileHover={{ backgroundColor: '#b63d2c' }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="sm:w-44 p-6 bg-[#d64f3b] text-[#fbf8f3] flex flex-row sm:flex-col items-center justify-center gap-3 transition-colors"
                >
                  <span className="font-display text-lg sm:text-xl leading-tight text-center">
                    Ouvrir le programme
                  </span>
                  <ArrowRight className="w-5 h-5 shrink-0" />
                </motion.button>
              </motion.div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="hub"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            {/* Clean single-row chapter strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#1e1d1b]/10">
              <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
                {CHAPTERS.map((ch) => {
                  const isActive = active === ch.id;
                  const isDone = completed.has(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => selectChapter(ch.id)}
                      className={`relative min-h-[42px] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                        isActive
                          ? 'text-[#1e1d1b]'
                          : 'text-[#5f5950] hover:text-[#1e1d1b]'
                      }`}
                    >
                      <span className="tabular-nums opacity-65">{ch.num}.</span>
                      <span>{ch.label}</span>
                      {isDone && (
                        <Check
                          className="w-3.5 h-3.5 text-[#3f5a45]"
                          aria-label="Terminée"
                        />
                      )}
                      {isActive && (
                        <motion.span
                          layoutId="chapter-underline"
                          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                          className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#d64f3b] rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-[#5f5950] tabular-nums whitespace-nowrap">
                {completed.size} / {CHAPTERS.length} vécues
              </span>
            </div>

            {/* Active Mini-Experience Stage */}
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 14, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.99 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                {active === 'restaurant' && (
                  <RestaurantAdventure
                    onComplete={() => markComplete('restaurant')}
                    onNextAdventure={goNextChapter}
                  />
                )}
                {active === 'study' && (
                  <StudyAdventure
                    onComplete={() => markComplete('study')}
                    onNextAdventure={goNextChapter}
                  />
                )}
                {active === 'cinema' && (
                  <CinemaAdventure
                    onComplete={() => markComplete('cinema')}
                    onNextAdventure={goNextChapter}
                  />
                )}
                {active === 'park' && (
                  <ParkAdventure
                    onComplete={() => markComplete('park')}
                    onFinishAll={handleFinishAll}
                  />
                )}
              </motion.div>
            </AnimatePresence>

            {/* Footer transition to Sincere moment & Kiss Finale */}
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-[#5f5950] text-center sm:text-left">
                {allDone
                  ? 'T’as tout testé. Prête pour la suite (promis c’est mignon) ?'
                  : 'Explore chaque escale à ton rythme, ou passe à la suite quand tu veux.'}
              </p>

              <motion.button
                type="button"
                onClick={handleFinishAll}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#1e1d1b] text-[#fbf8f3] hover:bg-[#3f5a45] inline-flex items-center gap-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <span>
                  {allDone ? 'Programme validé — la suite' : 'Bon, j’arrête mes bêtises'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
