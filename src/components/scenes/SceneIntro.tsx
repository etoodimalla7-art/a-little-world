import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

interface SceneIntroProps {
  onStart: () => void;
}

export function SceneIntro({ onStart }: SceneIntroProps) {
  return (
    <section className="w-full max-w-2xl mx-auto flex flex-col items-center text-center pt-6 pb-10">
      {/* Subtle floating conversational note stamp */}
      <motion.div
        initial={{ opacity: 0, rotate: -6, y: 12 }}
        animate={{ opacity: 1, rotate: -3, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mb-8 inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#5f5950]"
      >
        <span>Message non programmé</span>
        <span aria-hidden="true">·</span>
        <span className="text-[#d64f3b]">la suite</span>
      </motion.div>

      {/* Main beat: Bon... */}
      <motion.h1
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="font-display text-6xl sm:text-8xl font-medium tracking-tight text-[#1e1d1b] leading-none"
      >
        Bon<motion.span
          className="text-[#d64f3b]"
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          ...
        </motion.span>
      </motion.h1>

      {/* Conversational pause bubble */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.85, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mt-10 space-y-4 max-w-md"
      >
        <p className="text-lg sm:text-2xl leading-relaxed text-[#1e1d1b] font-normal">
          Apparemment, j&apos;avais encore deux ou trois choses à te dire.
        </p>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.55, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="font-display italic text-xl sm:text-2xl text-[#5f5950]"
        >
          Tu as deux petites minutes ?
        </motion.p>
      </motion.div>

      {/* Playful tactile speech note */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, rotate: 2 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ delay: 2.1, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="mt-12"
      >
        <motion.button
          type="button"
          onClick={onStart}
          whileHover={{ y: -3, scale: 1.02 }}
          whileTap={{ scale: 0.96, y: 1 }}
          className="min-h-[54px] px-8 py-3.5 inline-flex items-center gap-3 rounded-full bg-[#1e1d1b] text-[#fbf8f3] font-medium text-base shadow-[0_18px_36px_-14px_rgba(30,29,27,0.45)] hover:bg-[#d64f3b] transition-colors whitespace-nowrap"
        >
          <span>Bon, vas-y 😂</span>
          <ArrowRight className="w-4 h-4" />
        </motion.button>
      </motion.div>

      {/* Subtle audio cue */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.4, duration: 0.7 }}
        className="mt-6 text-xs text-[#5f5950]/75"
      >
        Monte un tout petit peu le son si tu peux.
      </motion.p>
    </section>
  );
}
