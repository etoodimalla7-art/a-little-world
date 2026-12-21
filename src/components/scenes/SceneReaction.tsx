import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Copy, ExternalLink, RotateCcw } from 'lucide-react';
import { buildReactionMessage, buildWhatsAppUrl } from '../../config/whatsapp';
import { soundEngine } from '../../audio/soundEngine';

interface SceneReactionProps {
  onRestart: () => void;
}

export function SceneReaction({ onRestart }: SceneReactionProps) {
  const [reaction, setReaction] = useState('');
  const [clickedWhatsApp, setClickedWhatsApp] = useState(false);
  const [copied, setCopied] = useState(false);

  const whatsappUrl = buildWhatsAppUrl(reaction);
  const previewMessage = buildReactionMessage(reaction);

  const handleCopy = async () => {
    soundEngine.playClick();
    try {
      await navigator.clipboard.writeText(previewMessage);
      setCopied(true);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = previewMessage;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
        setCopied(true);
      } catch {
        setCopied(false);
      }
      document.body.removeChild(temp);
    }
    window.setTimeout(() => setCopied(false), 2600);
  };

  return (
    <section className="w-full max-w-xl mx-auto pt-4 pb-12 text-center flex flex-col items-center">
      <motion.span
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-xs font-medium uppercase tracking-[0.16em] text-[#5f5950]"
      >
        À ton tour maintenant
      </motion.span>

      <motion.h2
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="font-display text-3xl sm:text-5xl text-[#1e1d1b] leading-[1.12] mt-4"
      >
        Bon, maintenant que j&apos;ai terminé mon petit cinéma...
      </motion.h2>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.65 }}
        className="mt-5 space-y-2 text-[#5f5950]"
      >
        <p className="text-lg sm:text-xl text-[#1e1d1b] font-medium">
          C&apos;était comment ? Sois honnête hein. 😂
        </p>
        <p className="text-sm sm:text-base">
          Je veux savoir ce qui t&apos;est passé par la tête en regardant tout ça.
        </p>
      </motion.div>

      {/* Inviting Free-Text Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.65, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full mt-8 p-5 sm:p-6 rounded-2xl bg-[#fbf8f3] border border-[#1e1d1b]/12 shadow-[0_22px_48px_-26px_rgba(30,29,27,0.22)] text-left"
      >
        <label
          htmlFor="reaction-input"
          className="block text-xs font-medium uppercase tracking-[0.14em] text-[#5f5950] mb-3"
        >
          Ta réaction (courte, longue ou même une critique)
        </label>
        <textarea
          id="reaction-input"
          value={reaction}
          onChange={(e) => setReaction(e.target.value)}
          rows={4}
          placeholder="Dis-moi franchement ce que tu en as pensé..."
          className="w-full resize-y rounded-xl bg-[#f6f1e7] border border-[#1e1d1b]/10 p-4 text-base text-[#1e1d1b] placeholder:text-[#5f5950]/65 leading-relaxed focus:bg-white transition-colors"
        />

        <div className="mt-5 flex flex-col gap-3">
          {/* Genuine WhatsApp click-to-chat anchor (works reliably on mobile, desktop & iframe without window.open) */}
          <motion.a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              soundEngine.playSend();
              setClickedWhatsApp(true);
            }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="w-full min-h-[54px] px-6 py-3.5 rounded-full bg-[#1e1d1b] hover:bg-[#3f5a45] text-[#fbf8f3] font-medium text-sm sm:text-base inline-flex items-center justify-center gap-2.5 shadow-[0_14px_28px_-14px_rgba(30,29,27,0.45)] transition-colors text-center"
          >
            <span>Envoyer ma réaction sur WhatsApp 😂</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </motion.a>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full min-h-[44px] px-4 py-2 rounded-full border border-[#1e1d1b]/12 bg-transparent hover:bg-[#ece4d6]/70 text-[#5f5950] hover:text-[#1e1d1b] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#3f5a45]" />
                <span className="text-[#3f5a45]">Message copié !</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copier mon message (si WhatsApp ne s&apos;ouvre pas)</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-4 text-xs text-[#5f5950]/80 text-center leading-relaxed">
          Ça ouvre directement notre conversation WhatsApp avec ton texte prêt — il ne te
          restera qu&apos;à appuyer sur Envoyer.
        </p>
      </motion.div>

      {/* Post-click confirmation */}
      <AnimatePresence>
        {clickedWhatsApp && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-7 font-display italic text-xl sm:text-2xl text-[#3f5a45]"
          >
            Voilà, maintenant c&apos;est à mon tour de lire ton avis. 😂
          </motion.p>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={onRestart}
        className="mt-10 min-h-[44px] px-4 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#5f5950] hover:text-[#1e1d1b] transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Revoir depuis le début</span>
      </button>
    </section>
  );
}
