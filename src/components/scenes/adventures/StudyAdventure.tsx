import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Coffee, LampDesk, Play, RotateCcw, Send, X } from 'lucide-react';
import { soundEngine } from '../../../audio/soundEngine';

interface StudyAdventureProps {
  onComplete: () => void;
  onNextAdventure: () => void;
}

interface StickyDistraction {
  id: number;
  text: string;
  x: number;
  y: number;
  rot: number;
  color: string;
}

interface PhonePing {
  id: number;
  text: string;
  time: string;
}

const TOTAL_SECONDS = 25;

const SCHEDULED_PINGS: { at: number; text: string }[] = [
  { at: 21, text: 'Question urgente : est-ce que les pingouins ont des genoux ?' },
  { at: 15, text: 'Tu révises vraiment là ou tu fixes le mur ? 👀' },
  { at: 10, text: 'La science recommande une pause de 5 min (source : moi).' },
  { at: 5, text: 'Dernier avertissement avant que je t’envoie un mème nul.' },
];

const SCHEDULED_STICKIES: {
  at: number;
  text: string;
  x: number;
  y: number;
  rot: number;
  color: string;
}[] = [
  {
    at: 18,
    text: 'On mange quoi après ?',
    x: 10,
    y: 18,
    rot: -7,
    color: '#f7e58d',
  },
  {
    at: 13,
    text: 'Pause de 5 min = 45 min',
    x: 56,
    y: 12,
    rot: 6,
    color: '#f9d2c7',
  },
  {
    at: 7,
    text: 'T’es mignonne quand tu te concentres',
    x: 34,
    y: 52,
    rot: -4,
    color: '#d8e8c8',
  },
];

type Phase = 'ready' | 'running' | 'surrendered' | 'done';

export function StudyAdventure({
  onComplete,
  onNextAdventure,
}: StudyAdventureProps) {
  const [phase, setPhase] = useState<Phase>('ready');
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);
  const [focus, setFocus] = useState(100);
  const [lampOn, setLampOn] = useState(true);
  const [sips, setSips] = useState(0);
  const [pings, setPings] = useState<PhonePing[]>([]);
  const [stickies, setStickies] = useState<StickyDistraction[]>([]);
  const [swatted, setSwatted] = useState(0);
  const [planeVisible, setPlaneVisible] = useState(false);
  const [planeNoteOpen, setPlaneNoteOpen] = useState(false);
  const [phoneBuzzing, setPhoneBuzzing] = useState(false);
  const [repliedCount, setRepliedCount] = useState(0);
  const triggeredPings = useRef<Set<number>>(new Set());
  const triggeredStickies = useRef<Set<number>>(new Set());
  const planeFired = useRef(false);

  useEffect(() => {
    if (phase !== 'running') return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          window.clearInterval(interval);
          setPhase('done');
          soundEngine.playStamp();
          onComplete();
          return 0;
        }
        if (next <= 6) {
          soundEngine.playTimerTick();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, onComplete]);

  useEffect(() => {
    if (phase !== 'running') return;

    SCHEDULED_PINGS.forEach((p, idx) => {
      if (secondsLeft <= p.at && !triggeredPings.current.has(idx)) {
        triggeredPings.current.add(idx);
        setPings((prev) => [
          { id: idx + 1, text: p.text, time: `00:${String(secondsLeft).padStart(2, '0')}` },
          ...prev.slice(0, 2),
        ]);
        setPhoneBuzzing(true);
        setFocus((f) => Math.max(8, f - 14));
        soundEngine.playNotif();
        window.setTimeout(() => setPhoneBuzzing(false), 650);
      }
    });

    SCHEDULED_STICKIES.forEach((s, idx) => {
      if (secondsLeft <= s.at && !triggeredStickies.current.has(idx)) {
        triggeredStickies.current.add(idx);
        setStickies((prev) => [...prev, { id: idx + 1, ...s }]);
        setFocus((f) => Math.max(8, f - 10));
        soundEngine.playPop();
      }
    });

    if (secondsLeft <= 17 && !planeFired.current) {
      planeFired.current = true;
      setPlaneVisible(true);
      soundEngine.playPaperPlane();
    }
  }, [secondsLeft, phase]);

  const handleStart = () => {
    triggeredPings.current.clear();
    triggeredStickies.current.clear();
    planeFired.current = false;
    setPhase('running');
    setSecondsLeft(TOTAL_SECONDS);
    setFocus(100);
    setPings([]);
    setStickies([]);
    setSwatted(0);
    setRepliedCount(0);
    setPlaneVisible(false);
    setPlaneNoteOpen(false);
    soundEngine.playClick();
  };

  const handleSwatSticky = (id: number) => {
    setStickies((prev) => prev.filter((s) => s.id !== id));
    setSwatted((n) => n + 1);
    setFocus((f) => Math.min(100, f + 9));
    soundEngine.playPop();
  };

  const handleDismissPing = (reply: boolean) => {
    setPings((prev) => prev.slice(1));
    if (reply) {
      setRepliedCount((r) => r + 1);
      setFocus((f) => Math.max(4, f - 12));
      soundEngine.playSend();
    } else {
      setSwatted((n) => n + 1);
      setFocus((f) => Math.min(100, f + 8));
      soundEngine.playClick();
    }
  };

  const handleSurrender = () => {
    setPhase('surrendered');
    soundEngine.playWobble();
    onComplete();
  };

  const handleSipCoffee = () => {
    setSips((s) => s + 1);
    setFocus((f) => Math.min(100, f + 6));
    soundEngine.playPop();
  };

  const handlePlaneClick = () => {
    setPlaneNoteOpen(true);
    setPlaneVisible(false);
    soundEngine.playTicketTear();
  };

  const verdict =
    phase === 'surrendered'
      ? {
          stamp: 'ABANDON COMPLICE',
          title: 'Record battu : même pas tenue jusqu’au bout 😂',
          body: 'Franchement, je m’en doutais. On ferme les cahiers et on passe en mode discussion.',
        }
      : repliedCount >= 2 || focus < 50
      ? {
          stamp: 'FOCUS : 12% CRÉDIBLE',
          title: '1 ligne écrite, 14 sourires gratuits.',
          body: 'T’as essayé de rester sérieuse… mais la question sur les pingouins a tout ruiné.',
        }
      : {
          stamp: 'RÉSISTANCE HÉROÏQUE',
          title: 'Bravo… mais avoue t’as hésité !',
          body: `T’as chassé ${swatted} distraction${swatted > 1 ? 's' : ''}. La prochaine fois je sors le mode confettis.`,
        };

  return (
    <div className="w-full rounded-2xl overflow-hidden bg-[#2b3a30] text-[#fbf8f3] shadow-[0_24px_60px_-24px_rgba(24,34,27,0.5)]">
      {/* Header strip */}
      <div className="px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#fbf8f3]/10 bg-[#222f26]">
        <div>
          <p className="text-xs text-[#cfe0d2]/80">
            Escale 02 · Bureau du soir · Objectif sérieux (théorique)
          </p>
          <h3 className="font-display text-2xl sm:text-[26px] text-[#fbf8f3] leading-tight">
            Opération concentration
          </h3>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#e6ece7] tabular-nums">
          <span>
            Chrono :{' '}
            <strong className="text-sm text-[#f6e7c2]">
              00:{String(secondsLeft).padStart(2, '0')}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>Focus : {Math.round(focus)}%</span>
        </div>
      </div>

      {/* Desk surface */}
      <div className="relative px-4 sm:px-8 pt-6 pb-6 overflow-hidden">
        <div
          className="relative mx-auto max-w-3xl rounded-xl border border-[#fbf8f3]/10 p-4 sm:p-6 overflow-hidden transition-colors duration-500"
          style={{
            background: lampOn
              ? 'radial-gradient(circle at 22% 18%, rgba(248,225,168,0.28) 0%, rgba(114,88,62,0.92) 48%, rgba(62,48,36,0.98) 100%)'
              : 'linear-gradient(135deg, #2d3430, #1f2522)',
            minHeight: '360px',
          }}
        >
          {/* Focus progress bar */}
          <div className="relative z-10 max-w-md mx-auto mb-5">
            <div className="w-full h-1.5 rounded-full bg-black/25 overflow-hidden">
              <motion.div
                animate={{ width: `${focus}%` }}
                transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                className="h-full rounded-full"
                style={{
                  backgroundColor:
                    focus > 65 ? '#90c297' : focus > 35 ? '#eab95a' : '#e06652',
                }}
              />
            </div>
          </div>

          {/* Flying paper plane distraction */}
          <AnimatePresence>
            {planeVisible && (
              <motion.button
                type="button"
                onClick={handlePlaneClick}
                initial={{ x: -80, y: 120, rotate: -14, opacity: 0 }}
                animate={{ x: 520, y: -12, rotate: 6, opacity: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: 4.5, ease: 'linear' }}
                aria-label="Attraper l'avion en papier"
                className="absolute left-0 top-24 z-30 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#fbf8f3] text-[#1e1d1b] shadow-lg text-xs font-medium hover:scale-105 transition-transform"
              >
                <Send className="w-3.5 h-3.5 text-[#d64f3b]" />
                <span>Attrape-moi</span>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Desk layout grid */}
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-[1fr_220px] gap-4 items-center">
            {/* Open Notebook */}
            <div className="relative rounded-lg bg-[#fbf8f3] text-[#1e1d1b] shadow-[0_18px_36px_-18px_rgba(0,0,0,0.5)] p-5 min-h-[250px] overflow-hidden">
              {/* Notebook binding */}
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 left-6 w-px bg-[#d64f3b]/40"
              />
              {/* Lined paper */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-40 pointer-events-none"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, transparent 0 27px, #d8d2c7 27px 28px)',
                }}
              />

              <div className="relative pl-6 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-base text-[#1e1d1b]">
                    Chapitre 4 : Être sérieux
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setLampOn((v) => !v);
                      soundEngine.playClick();
                    }}
                    aria-label="Allumer ou éteindre la lampe de bureau"
                    className="p-1.5 rounded-md hover:bg-black/5 text-[#5f5950]"
                    title="Lampe de bureau"
                  >
                    <LampDesk className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs sm:text-[13px] text-[#3a3630] leading-6">
                  <span className="bg-[#f7e58d]/70 px-1 rounded-sm">
                    1. Relire les notes sans rire.
                  </span>
                </p>
                <p className="text-xs sm:text-[13px] text-[#3a3630] leading-6">
                  2. Ne pas regarder le téléphone pendant 25 secondes.
                </p>
                <p className="text-xs sm:text-[13px] text-[#847c70] leading-6 italic">
                  {phase === 'ready'
                    ? '3. Appuie sur Lancer le chrono et tente ta chance.'
                    : phase === 'running'
                    ? '3. *Chasse les post-it si tu veux survivre*'
                    : '3. Bon… on aura au moins rigolé.'}
                </p>

                {planeNoteOpen && (
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="mt-2 p-2.5 rounded-md bg-[#ece4d6] text-xs text-[#1e1d1b] flex items-center justify-between gap-2"
                  >
                    <span>Mot plié : « Pense à notre prochain fou rire. »</span>
                    <button
                      type="button"
                      onClick={() => setPlaneNoteOpen(false)}
                      aria-label="Fermer le mot"
                      className="text-[#5f5950] hover:text-[#1e1d1b]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                )}
              </div>

              {/* Sticky notes popping over notebook */}
              <AnimatePresence>
                {stickies.map((s) => (
                  <motion.button
                    key={s.id}
                    type="button"
                    onClick={() => handleSwatSticky(s.id)}
                    initial={{ scale: 0.4, opacity: 0, rotate: s.rot - 20 }}
                    animate={{ scale: 1, opacity: 1, rotate: s.rot }}
                    exit={{ scale: 0.6, opacity: 0, y: -40 }}
                    whileHover={{ scale: 1.06 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                    style={{
                      backgroundColor: s.color,
                      left: `${s.x}%`,
                      top: `${s.y}%`,
                    }}
                    className="absolute z-20 w-36 p-2.5 rounded-sm shadow-md text-left text-[11px] font-medium text-[#1e1d1b] leading-snug border border-black/10"
                  >
                    <span className="block">{s.text}</span>
                    <span className="block mt-1 text-[10px] text-[#5f5950]">
                      Tape pour chasser
                    </span>
                  </motion.button>
                ))}
              </AnimatePresence>

              {/* Final ink stamp overlay */}
              <AnimatePresence>
                {(phase === 'done' || phase === 'surrendered') && (
                  <motion.div
                    initial={{ opacity: 0, scale: 1.3, rotate: -10 }}
                    animate={{ opacity: 1, scale: 1, rotate: -2 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                    className="absolute inset-0 z-30 bg-[#fbf8f3]/94 flex flex-col items-center justify-center p-5 text-center space-y-2"
                  >
                    <span className="px-3 py-1 border-2 border-[#d64f3b] text-[#d64f3b] font-bold text-xs tracking-[0.12em] rounded-sm -rotate-3">
                      {verdict.stamp}
                    </span>
                    <h4 className="font-display text-xl text-[#1e1d1b] leading-snug pt-1">
                      {verdict.title}
                    </h4>
                    <p className="text-xs sm:text-[13px] text-[#5f5950] max-w-sm">
                      {verdict.body}
                    </p>
                    <div className="pt-2 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleStart}
                        className="min-h-[40px] px-3.5 py-2 rounded-full bg-[#ece4d6] text-xs font-medium text-[#1e1d1b] hover:bg-[#ded3c0] inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Rejouer</span>
                      </button>
                      <button
                        type="button"
                        onClick={onNextAdventure}
                        className="min-h-[40px] px-4 py-2 rounded-full bg-[#1e1d1b] text-xs font-medium text-[#fbf8f3] hover:bg-[#3f5a45] inline-flex items-center gap-1.5"
                      >
                        <span>Escale suivante</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right desk side: Smartphone + Coffee Mug */}
            <div className="flex flex-row md:flex-col items-center justify-center gap-4">
              {/* Buzzing Phone */}
              <motion.div
                animate={
                  phoneBuzzing
                    ? { x: [0, -4, 4, -3, 3, 0], rotate: [0, -2, 2, 0] }
                    : { x: 0, rotate: 0 }
                }
                transition={{ duration: 0.45 }}
                className="w-full max-w-[215px] rounded-2xl bg-[#181b19] border border-white/15 p-3 shadow-xl min-h-[156px] flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-[10px] text-white/50 tabular-nums">
                  <span>Lui</span>
                  <span>00:{String(secondsLeft).padStart(2, '0')}</span>
                </div>

                <AnimatePresence mode="wait">
                  {pings.length === 0 ? (
                    <motion.p
                      key="quiet"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-white/45 text-center py-6"
                    >
                      Aucun message… pour l’instant.
                    </motion.p>
                  ) : (
                    <motion.div
                      key={pings[0].id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="space-y-2.5 my-2"
                    >
                      <div className="rounded-lg bg-[#2b3430] p-2.5 text-[11px] text-[#fbf8f3] leading-snug">
                        {pings[0].text}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDismissPing(false)}
                          className="min-h-[34px] rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white"
                        >
                          Ignorer
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDismissPing(true)}
                          className="min-h-[34px] rounded-md bg-[#d64f3b] hover:bg-[#b63d2c] text-[11px] font-medium text-white"
                        >
                          Répondre
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Coffee Mug */}
              <motion.button
                type="button"
                onClick={handleSipCoffee}
                whileTap={{ scale: 0.92, rotate: -10 }}
                animate={
                  phase === 'running' && secondsLeft < 10
                    ? { rotate: [-2, 2, -2] }
                    : { rotate: 0 }
                }
                transition={{ duration: 0.5, repeat: secondsLeft < 10 ? Infinity : 0 }}
                className="relative flex flex-col items-center justify-center w-20 h-20 rounded-full bg-[#e8dfd1]/15 border border-[#e8dfd1]/25 hover:bg-[#e8dfd1]/25 transition-colors shrink-0"
                aria-label="Prendre une gorgée de café"
              >
                <Coffee className="w-6 h-6 text-[#f6e7c2]" />
                <span className="text-[10px] text-[#f6e7c2]/80 mt-1 tabular-nums">
                  Café {sips > 0 ? `×${sips}` : ''}
                </span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* Bottom controls */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {phase === 'ready' && (
            <button
              type="button"
              onClick={handleStart}
              className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#f6e7c2] text-[#1e1d1b] hover:bg-[#fbf8f3] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>Lancer le chrono (25s)</span>
            </button>
          )}
          {phase === 'running' && (
            <button
              type="button"
              onClick={handleSurrender}
              className="min-h-[44px] px-5 py-2 rounded-full bg-[#fbf8f3]/12 hover:bg-[#d64f3b] text-xs sm:text-sm font-medium text-[#fbf8f3] border border-[#fbf8f3]/15 transition-colors whitespace-nowrap"
            >
              J&apos;avoue, pause de 5 minutes
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
