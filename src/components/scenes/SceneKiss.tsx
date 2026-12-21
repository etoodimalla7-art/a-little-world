import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

interface SceneKissProps {
  onNext: () => void;
}

interface BurstParticle {
  id: number;
  x: number;
  y: number;
  rotate: number;
  glyph: string;
  size: number;
}

const GLYPHS = ['💋', '✦', '♡', '✨', '♥'];

export function SceneKiss({ onNext }: SceneKissProps) {
  const [kissed, setKissed] = useState(false);
  const [kissCount, setKissCount] = useState(0);
  const [particles, setParticles] = useState<BurstParticle[]>([]);

  const handleKiss = () => {
    soundEngine.playKiss();
    setKissed(true);
    setKissCount((c) => c + 1);

    const batchId = Date.now();
    const nextBatch: BurstParticle[] = Array.from({ length: 18 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.3;
      const dist = 75 + Math.random() * 140;
      return {
        id: batchId + i,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist - 40,
        rotate: -40 + Math.random() * 80,
        glyph: GLYPHS[i % GLYPHS.length],
        size: 16 + Math.random() * 14,
      };
    });
    setParticles((prev) => [...prev.slice(-18), ...nextBatch]);

    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !nextBatch.some((n) => n.id === p.id)));
    }, 1500);
  };

  return (
    <section className="w-full max-w-2xl mx-auto pt-6 pb-12 text-center flex flex-col items-center">
      <motion.span
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-xs font-medium uppercase tracking-[0.16em] text-[#5f5950]"
      >
        Le dernier petit truc
      </motion.span>

      <div className="mt-6 space-y-2.5">
        <motion.h2
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-3xl sm:text-5xl text-[#1e1d1b] leading-[1.12]"
        >
          Bon, j&apos;arrête de parler maintenant...
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.85, duration: 0.6 }}
          className="font-display italic text-2xl sm:text-3xl text-[#d64f3b]"
        >
          Enfin, presque.
        </motion.p>
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.35, duration: 0.6 }}
        className="mt-7 text-base sm:text-lg text-[#5f5950]"
      >
        Viens ici, j&apos;ai un bisou à récupérer.
      </motion.p>

      {/* Tactile Interactive Kiss Object */}
      <motion.div
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.55, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative my-10 flex items-center justify-center"
      >
        {/* Subtle pulsing ring */}
        <motion.span
          aria-hidden="true"
          animate={{ scale: [1, 1.24, 1], opacity: [0.45, 0, 0.45] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-36 h-36 sm:w-40 sm:h-40 rounded-full border border-[#d64f3b]/40 pointer-events-none"
        />

        {/* Burst particles */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <AnimatePresence>
            {particles.map((p) => (
              <motion.span
                key={p.id}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.15, rotate: p.rotate }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
                style={{ fontSize: `${p.size}px` }}
                className="absolute select-none"
                aria-hidden="true"
              >
                {p.glyph}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          onClick={handleKiss}
          whileHover={{ scale: 1.07, rotate: -3 }}
          whileTap={{ scale: 0.9, rotate: 4 }}
          aria-label="Envoyer un bisou"
          className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-[#d64f3b] text-[#fbf8f3] shadow-[0_24px_48px_-14px_rgba(214,79,59,0.55)] flex flex-col items-center justify-center gap-1 select-none"
        >
          <motion.span
            key={kissCount}
            initial={{ scale: 0.7 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 16 }}
            className="text-4xl sm:text-5xl leading-none"
            aria-hidden="true"
          >
            {kissed ? '😘' : '💋'}
          </motion.span>
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#fbf8f3]/90">
            {kissed ? 'encore ?' : 'ici'}
          </span>
        </motion.button>
      </motion.div>

      {/* Playful reveal after kiss */}
      <AnimatePresence>
        {kissed && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3 max-w-md"
          >
            <p className="text-lg sm:text-xl text-[#1e1d1b] font-medium">
              Merci. Je savais que tu étais raisonnable 😂
            </p>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.6 }}
              className="font-display italic text-3xl sm:text-4xl text-[#d64f3b]"
            >
              Je t&apos;aime, mon amour.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.0, duration: 0.6 }}
              className="pt-6"
            >
              <motion.button
                type="button"
                onClick={onNext}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="min-h-[52px] px-7 py-3 rounded-full bg-[#1e1d1b] text-[#fbf8f3] hover:bg-[#3f5a45] inline-flex items-center gap-2.5 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>Une dernière question</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
