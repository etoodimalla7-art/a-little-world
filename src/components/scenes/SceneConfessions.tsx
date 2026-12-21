import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

interface SceneConfessionsProps {
  onNext: () => void;
}

const TEASE_REACTIONS = [
  'Toujours pas. Jamais.',
  'Tu peux rappuyer, la réponse ne change pas.',
  "C'est même pire maintenant que tu insistes.",
  'Officiellement irrécupérable.',
];

const RANDOM_MOMENTS = [
  '09h14 · en attendant mon café',
  '13h07 · devant une vidéo nulle',
  '17h42 · sans la moindre raison',
  '22h51 · juste avant de dormir',
];

export function SceneConfessions({ onNext }: SceneConfessionsProps) {
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  const [teaseCount, setTeaseCount] = useState(0);
  const [momentIdx, setMomentIdx] = useState(0);
  const [stampAngle, setStampAngle] = useState(-9);

  const count = Object.values(opened).filter(Boolean).length;

  const markOpen = (id: number) => {
    setOpened((prev) => ({ ...prev, [id]: true }));
  };

  const handleDossier = () => {
    soundEngine.playStamp();
    setStampAngle(-6 - Math.random() * 8);
    markOpen(1);
  };

  const handlePostit = () => {
    soundEngine.playPop();
    if (opened[2]) {
      setMomentIdx((prev) => (prev + 1) % RANDOM_MOMENTS.length);
    }
    markOpen(2);
  };

  const handleSwitch = () => {
    soundEngine.playWobble();
    setTeaseCount((c) => c + 1);
    markOpen(3);
  };

  const handleTicket = () => {
    soundEngine.playTear();
    markOpen(4);
  };

  return (
    <section className="w-full max-w-4xl mx-auto pt-4 pb-12">
      <div className="text-center max-w-xl mx-auto mb-10">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#5f5950]">
          Petite confession · {count} / 4
        </span>
        <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#1e1d1b] mt-3 leading-[1.08]">
          J&apos;ai quelques petites choses à t&apos;avouer.
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#5f5950]">
          Touche chaque truc ci-dessous. Promis, c&apos;est presque tout vrai.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-7">
        {/* 1. CONFIDENTIAL STAMPED DOSSIER */}
        <motion.button
          type="button"
          onClick={handleDossier}
          whileHover={{ y: -4, rotate: -0.5 }}
          whileTap={{ scale: 0.97 }}
          className="relative text-left p-6 sm:p-7 rounded-2xl bg-[#fbf8f3] border border-[#1e1d1b]/12 shadow-[0_18px_40px_-24px_rgba(30,29,27,0.22)] min-h-[210px] flex flex-col justify-between overflow-hidden"
        >
          {/* Folder tab stripe */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5f5950]">
              Dossier n° 01
            </span>
            <span className="text-xs text-[#d64f3b] font-medium">
              {opened[1] ? 'ouvert' : 'appuyer'}
            </span>
          </div>

          <AnimatePresence mode="wait">
            {!opened[1] ? (
              <motion.div
                key="closed-1"
                exit={{ opacity: 0, y: -10 }}
                className="my-5"
              >
                <div className="inline-block border-2 border-[#1e1d1b]/25 border-dashed px-4 py-2 rounded-sm -rotate-2">
                  <span className="font-display text-2xl text-[#1e1d1b]/80">
                    Confidentiel
                  </span>
                </div>
                <p className="text-xs text-[#5f5950] mt-3">
                  (à lire sans trop sourire)
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="open-1"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                className="my-4 pr-2"
              >
                <p className="font-display text-2xl sm:text-[26px] leading-snug text-[#1e1d1b]">
                  Oui, tu me manques encore. Beaucoup même.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Animated Rubber Stamp */}
          <AnimatePresence>
            {opened[1] && (
              <motion.div
                initial={{ scale: 2.3, opacity: 0, rotate: -22 }}
                animate={{ scale: 1, opacity: 1, rotate: stampAngle }}
                transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                aria-hidden="true"
                className="self-end border-2 border-[#d64f3b] text-[#d64f3b] px-2.5 py-0.5 text-[11px] font-bold tracking-[0.18em] uppercase rounded-sm"
              >
                PROUVÉ
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {/* 2. TILTED STICKY NOTE */}
        <motion.button
          type="button"
          onClick={handlePostit}
          whileHover={{ y: -5, rotate: 2.5 }}
          whileTap={{ scale: 0.96, rotate: -2 }}
          animate={{ rotate: opened[2] ? 1.5 : 2 }}
          className="relative text-left p-6 sm:p-7 rounded-sm bg-[#f5e6bf] border border-[#d8a23c]/30 shadow-[0_18px_36px_-22px_rgba(30,29,27,0.28)] min-h-[210px] flex flex-col justify-between"
        >
          {/* Tape strip */}
          <span
            aria-hidden="true"
            className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 bg-[#fbf8f3]/75 border border-[#1e1d1b]/10 -rotate-2"
          />

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6d5019]">
              Pense-bête
            </span>
            <span className="text-xs text-[#6d5019]/80">
              {opened[2] ? 'un autre horaire ?' : 'décoller'}
            </span>
          </div>

          <AnimatePresence mode="wait">
            {!opened[2] ? (
              <motion.div
                key="closed-2"
                exit={{ opacity: 0, rotate: -4, scale: 0.95 }}
                className="my-5"
              >
                <p className="font-display italic text-2xl sm:text-3xl text-[#3d2d0c]">
                  Note à moi-même...
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="open-2"
                initial={{ opacity: 0, y: 12, rotate: -2 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="my-3"
              >
                <p className="font-display text-2xl sm:text-[26px] leading-snug text-[#271d08]">
                  Oui, je pense à toi à des moments complètement aléatoires.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="text-xs text-[#6d5019] font-medium flex items-center justify-between gap-2 min-h-[20px]">
            {opened[2] ? (
              <motion.span
                key={momentIdx}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className="inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3 h-3" />
                {RANDOM_MOMENTS[momentIdx]}
              </motion.span>
            ) : (
              <span>Touche pour lire</span>
            )}
          </div>
        </motion.button>

        {/* 3. MISCHIEVOUS TOGGLE / "NE PAS TOUCHER" */}
        <motion.button
          type="button"
          onClick={handleSwitch}
          whileTap={{ scale: 0.95 }}
          animate={
            opened[3]
              ? { rotate: [0, -3, 3, -1.5, 0] }
              : { rotate: 0 }
          }
          transition={{ duration: 0.4 }}
          key={`sw-${teaseCount}`}
          className="relative text-left p-6 sm:p-7 rounded-2xl bg-[#1e1d1b] text-[#fbf8f3] shadow-[0_22px_44px_-22px_rgba(30,29,27,0.5)] min-h-[210px] flex flex-col justify-between overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#fbf8f3]/60">
              Bouton interdit
            </span>
            <span
              className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                opened[3] ? 'bg-[#d64f3b] justify-end' : 'bg-[#fbf8f3]/20 justify-start'
              }`}
              aria-hidden="true"
            >
              <motion.span
                layout
                transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                className="w-5 h-5 rounded-full bg-[#fbf8f3] shadow-sm"
              />
            </span>
          </div>

          <AnimatePresence mode="wait">
            {!opened[3] ? (
              <motion.div key="closed-3" exit={{ opacity: 0, y: -8 }} className="my-5">
                <p className="font-display text-2xl sm:text-3xl text-[#fbf8f3]">
                  Surtout ne touche pas.
                </p>
                <p className="text-xs text-[#fbf8f3]/60 mt-2">
                  (je sais très bien que tu vas cliquer)
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="open-3"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                className="my-3"
              >
                <p className="font-display text-2xl sm:text-[26px] leading-snug text-[#fbf8f3]">
                  Non, je ne compte absolument pas arrêter de t&apos;embêter.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-xs text-[#f6e7c2] min-h-[18px]">
            {opened[3]
              ? TEASE_REACTIONS[(teaseCount - 1) % TEASE_REACTIONS.length]
              : 'Essaye pour voir →'}
          </p>
        </motion.button>

        {/* 4. TEARABLE HUG COUPON */}
        <motion.button
          type="button"
          onClick={handleTicket}
          whileHover={{ y: -4 }}
          whileTap={{ scale: 0.97 }}
          className="relative text-left rounded-2xl bg-[#fbf8f3] border border-[#1e1d1b]/15 shadow-[0_18px_38px_-22px_rgba(30,29,27,0.22)] min-h-[210px] flex overflow-hidden"
        >
          <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3f5a45]">
                Ticket officiel
              </span>
            </div>

            <AnimatePresence mode="wait">
              {!opened[4] ? (
                <motion.div key="closed-4" exit={{ opacity: 0, x: -12 }} className="my-4">
                  <p className="font-display italic text-2xl sm:text-3xl text-[#1e1d1b]">
                    Bon à détacher
                  </p>
                  <p className="text-xs text-[#5f5950] mt-2">
                    Sans date d&apos;expiration.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="open-4"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                  className="my-3"
                >
                  <p className="font-display text-2xl sm:text-[26px] leading-snug text-[#1e1d1b]">
                    Et oui, je réclame toujours ma part de câlins.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <span className="text-xs text-[#3f5a45] font-medium">
              {opened[4] ? 'Valable : dès qu’on se voit' : 'Tirer sur le coupon →'}
            </span>
          </div>

          {/* Perforated tearable stub */}
          <motion.div
            animate={
              opened[4]
                ? { x: 10, rotate: 9, opacity: 0.72 }
                : { x: 0, rotate: 0, opacity: 1 }
            }
            transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            className="w-16 sm:w-20 border-l-2 border-dashed border-[#1e1d1b]/18 bg-[#e6ece7] flex flex-col items-center justify-center p-2 shrink-0"
            aria-hidden="true"
          >
            <span className="text-2xl">{opened[4] ? '🫂' : '✂️'}</span>
            <span className="text-[10px] uppercase tracking-[0.14em] text-[#3f5a45] font-semibold mt-2 [writing-mode:vertical-rl]">
              {opened[4] ? 'VALIDÉ' : 'COUPON'}
            </span>
          </motion.div>
        </motion.button>
      </div>

      {/* Navigation to Scene 3 */}
      <div className="mt-10 flex flex-col items-center gap-3">
        <motion.button
          type="button"
          onClick={onNext}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          className={`min-h-[50px] px-7 py-3 rounded-full inline-flex items-center gap-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
            count === 4
              ? 'bg-[#1e1d1b] text-[#fbf8f3] hover:bg-[#d64f3b]'
              : 'bg-[#ece4d6] text-[#1e1d1b] hover:bg-[#1e1d1b] hover:text-[#fbf8f3]'
          }`}
        >
          <span>{count === 4 ? 'Voir ce qu’il nous reste à faire' : 'Continuer'}</span>
          <ArrowRight className="w-4 h-4" />
        </motion.button>
        {count === 4 && (
          <motion.span
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs text-[#5f5950]"
          >
            Voilà, tout est avoué. Ou presque. 😂
          </motion.span>
        )}
      </div>
    </section>
  );
}
