import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

interface SceneSincereProps {
  onNext: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function SceneSincere({ onNext }: SceneSincereProps) {
  return (
    <section className="w-full max-w-2xl mx-auto pt-8 pb-12 text-center flex flex-col items-center">
      <motion.span
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="text-xs font-medium uppercase tracking-[0.16em] text-[#3f5a45]"
      >
        Deux secondes de calme
      </motion.span>

      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.15, duration: 0.8, ease: EASE }}
        aria-hidden="true"
        className="my-7 w-12 h-px bg-[#3f5a45]/45"
      />

      <motion.h2
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.8, ease: EASE }}
        className="font-display italic text-4xl sm:text-5xl text-[#1e1d1b] leading-tight"
      >
        Plus sérieusement...
      </motion.h2>

      <div className="mt-8 space-y-6 max-w-lg text-base sm:text-lg leading-[1.82] text-[#2e2c28]">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8, ease: EASE }}
        >
          Je sais qu&apos;on ne peut pas toujours être ensemble.
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.05, duration: 0.8, ease: EASE }}
        >
          Mais j&apos;ai vraiment hâte de retrouver tous ces petits moments complètement
          ordinaires avec toi.
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 0.8, ease: EASE }}
          className="text-[#5f5950]"
        >
          Les conversations inutiles, les rires, les films, les câlins et même les petits
          désaccords.
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.0, duration: 0.85, ease: EASE }}
          className="font-display text-2xl sm:text-[27px] leading-snug text-[#3f5a45] pt-2"
        >
          Parce que finalement, c&apos;est aussi ça que j&apos;aime dans notre histoire.
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 2.4, duration: 0.7, ease: EASE }}
        className="mt-12"
      >
        <motion.button
          type="button"
          onClick={onNext}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          className="min-h-[50px] px-7 py-3 rounded-full bg-[#3f5a45] text-[#fbf8f3] hover:bg-[#1e1d1b] inline-flex items-center gap-2.5 text-sm font-medium transition-colors whitespace-nowrap"
        >
          <span>Allez, un dernier petit truc</span>
          <ArrowRight className="w-4 h-4" />
        </motion.button>
      </motion.div>
    </section>
  );
}
