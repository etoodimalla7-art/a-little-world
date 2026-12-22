import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, RotateCcw, Shield, Sparkles } from 'lucide-react';
import { soundEngine } from '../../../audio/soundEngine';

interface RestaurantAdventureProps {
  onComplete: () => void;
  onNextAdventure: () => void;
}

type RestaurantOutcome = 'none' | 'protected' | 'swapped' | 'shared';

const FRY_OFFSETS = [
  { id: 0, x: -24, y: -14, rot: -18, h: 36 },
  { id: 1, x: -16, y: -22, rot: -9, h: 42 },
  { id: 2, x: -8, y: -18, rot: -3, h: 40 },
  { id: 3, x: 0, y: -24, rot: 2, h: 44 },
  { id: 4, x: 8, y: -19, rot: 7, h: 39 },
  { id: 5, x: 16, y: -21, rot: 13, h: 41 },
  { id: 6, x: 23, y: -13, rot: 22, h: 34 },
  { id: 7, x: -3, y: -10, rot: -12, h: 31 },
];

export function RestaurantAdventure({
  onComplete,
  onNextAdventure,
}: RestaurantAdventureProps) {
  const [eatenFries, setEatenFries] = useState<number[]>([]);
  const [stolenCount, setStolenCount] = useState(0);
  const [handActive, setHandActive] = useState(false);
  const [platesSwapped, setPlatesSwapped] = useState(false);
  const [lightsOut, setLightsOut] = useState(false);
  const [candleDim, setCandleDim] = useState(false);
  const [shieldUp, setShieldUp] = useState(false);
  const [ketchupDipped, setKetchupDipped] = useState(false);
  const [clinkCount, setClinkCount] = useState(0);
  const [statusLine, setStatusLine] = useState(
    'Touche les frites, les assiettes ou la bougie… mais garde un œil ouvert.',
  );
  const [outcome, setOutcome] = useState<RestaurantOutcome>('none');
  const [finished, setFinished] = useState(false);
  const timersRef = useRef<number[]>([]);
  const handTriggeredRef = useRef(false);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const markFinished = (nextOutcome: RestaurantOutcome) => {
    setOutcome(nextOutcome);
    setFinished(true);
    onComplete();
  };

  const triggerSneakyHand = (customMessage?: string) => {
    if (handActive) return;
    const remaining = FRY_OFFSETS.map((f) => f.id).filter(
      (id) => !eatenFries.includes(id),
    );
    if (remaining.length === 0) return;

    setHandActive(true);
    soundEngine.playFrySnatch();

    schedule(() => {
      const victim = remaining[remaining.length - 1];
      setEatenFries((prev) => (prev.includes(victim) ? prev : [...prev, victim]));
      setStolenCount((c) => c + 1);
      setStatusLine(
        customMessage ??
          (shieldUp
            ? 'La cloche anti-vol ? Il est passé dessous en 0,4 seconde. 😂'
            : 'UNE MAIN INCONNUE vient de voler une frite. « Contrôle qualité. »'),
      );
    }, 380);

    schedule(() => {
      setHandActive(false);
    }, 1050);
  };

  const handleTakeFry = (id: number) => {
    if (eatenFries.includes(id)) return;
    soundEngine.playCrunch();
    const next = [...eatenFries, id];
    setEatenFries(next);

    if (next.length === 1) {
      setStatusLine('Miam. Croustillante à souhait. Évite de regarder ailleurs...');
    } else if (next.length === 2 && !handTriggeredRef.current) {
      handTriggeredRef.current = true;
      setStatusLine('Attends… tu sens pas un regard insistant sur ce panier ?');
      schedule(() => triggerSneakyHand(), 650);
    } else if (next.length >= FRY_OFFSETS.length - 1 && !finished) {
      setStatusLine('Dernière frite en approche. La tension est au maximum.');
      schedule(() => markFinished(platesSwapped ? 'swapped' : 'shared'), 700);
    } else {
      setStatusLine(
        `Plus que ${FRY_OFFSETS.length - next.length} frite${
          FRY_OFFSETS.length - next.length > 1 ? 's' : ''
        } en jeu…`,
      );
    }
  };

  const handleLookAway = () => {
    if (lightsOut) return;
    soundEngine.playDoorCreak();
    setLightsOut(true);
    setStatusLine('Oups… la lumière s’est éteinte deux secondes.');

    schedule(() => {
      setPlatesSwapped((prev) => !prev);
      setLightsOut(false);
      soundEngine.playBoing();
      setStatusLine(
        'Attends… POURQUOI nos assiettes ont changé de place ?! « Je sais pas, c’est le serveur. » 😂',
      );
      if (!handTriggeredRef.current) {
        handTriggeredRef.current = true;
        setStolenCount((c) => c + 1);
      }
      schedule(() => markFinished('swapped'), 900);
    }, 1050);
  };

  const handleProtectPlate = () => {
    setShieldUp((prev) => !prev);
    soundEngine.playPop();
    if (!shieldUp) {
      setStatusLine('Mode forteresse activé. Personne ne touche à tes frites.');
      schedule(() => {
        triggerSneakyHand(
          'Spoiler : ta cloche a tenu exactement 1,2 seconde. La frite a disparu. 😂',
        );
        schedule(() => markFinished('protected'), 1100);
      }, 900);
    } else {
      setStatusLine('Forteresse levée. C’est très courageux… ou imprudent.');
    }
  };

  const handleShareFry = () => {
    soundEngine.playClink();
    setClinkCount((c) => c + 1);
    setStatusLine(
      '« Juste une frite »… puis on partage tout et on oublie qui a commandé quoi. ♡',
    );
    schedule(() => markFinished('shared'), 750);
  };

  const handleClickPlate = (owner: 'her' | 'his') => {
    soundEngine.playPop();
    const isActuallyHers = platesSwapped ? owner === 'his' : owner === 'her';
    if (isActuallyHers) {
      setStatusLine('Ton assiette : officiellement sous haute surveillance.');
    } else {
      setStatusLine(
        'Son assiette : « Vas-y goûte, promis je compte pas. » (faux, il compte).',
      );
      if (!handTriggeredRef.current) {
        handTriggeredRef.current = true;
        schedule(() => triggerSneakyHand('Échange équitable : je te pique une frite !'), 500);
      }
    }
  };

  const handleClinkGlasses = () => {
    soundEngine.playClink();
    setClinkCount((c) => c + 1);
    setStatusLine('Tchin ! À nos prochains restos (et aux plats qu’on se pique).');
  };

  const handleKetchup = () => {
    soundEngine.playWobble();
    setKetchupDipped((prev) => !prev);
    setStatusLine('Ketchup repéré. Preuve n°1 : t’as trempé sa frite sans demander.');
  };

  const handleCandle = () => {
    soundEngine.playClick();
    setCandleDim((prev) => !prev);
    setStatusLine(
      !candleDim
        ? 'Ambiance tamisée. Pratique pour voler une bouchée incognito.'
        : 'Lumière rétablie. Les suspects sont à nouveau visibles.',
    );
  };

  const handleReset = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    handTriggeredRef.current = false;
    setEatenFries([]);
    setStolenCount(0);
    setHandActive(false);
    setPlatesSwapped(false);
    setLightsOut(false);
    setCandleDim(false);
    setShieldUp(false);
    setKetchupDipped(false);
    setClinkCount(0);
    setOutcome('none');
    setFinished(false);
    setStatusLine(
      'Nouvelle tournée ! Touche les frites, les assiettes ou la bougie…',
    );
  };

  const remainingFries = FRY_OFFSETS.length - eatenFries.length;

  const receiptPunch =
    outcome === 'swapped'
      ? 'Verdict : échange furtif réussi pendant la coupure de courant.'
      : outcome === 'protected'
      ? 'Verdict : défense admirable, mais aucune cloche n’arrête une main motivée.'
      : 'Verdict : on finit toujours par manger dans l’assiette de l’autre.';

  return (
    <div className="w-full rounded-2xl overflow-hidden bg-[#2b1f18] text-[#fbf8f3] shadow-[0_24px_60px_-24px_rgba(30,20,14,0.55)]">
      {/* Header strip */}
      <div className="px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#fbf8f3]/10 bg-[#231812]">
        <div>
          <p className="text-xs text-[#e7d4b5]/75">
            Escale 01 · Table n°2 · Service un peu suspect
          </p>
          <h3 className="font-display text-2xl sm:text-[26px] text-[#fbf8f3] leading-tight">
            L&apos;affaire des frites disparues
          </h3>
        </div>
        <div className="text-xs text-[#e7d4b5] tabular-nums flex items-center gap-3">
          <span>Frites : {remainingFries}</span>
          <span aria-hidden="true">·</span>
          <span>Volées : {stolenCount}</span>
        </div>
      </div>

      {/* Interactive Bistro Table Surface */}
      <div className="relative px-4 sm:px-8 pt-6 pb-5 overflow-hidden select-none">
        {/* Warm tablecloth */}
        <div
          className="relative mx-auto max-w-3xl rounded-xl overflow-hidden border border-[#f5e7d0]/15 transition-colors duration-700"
          style={{
            background: candleDim
              ? 'radial-gradient(circle at 50% 24%, rgba(235,172,72,0.28) 0%, rgba(74,46,31,0.95) 54%, rgba(28,19,14,0.98) 100%)'
              : 'radial-gradient(circle at 50% 22%, rgba(255,222,160,0.42) 0%, rgba(122,82,58,0.94) 55%, rgba(64,42,30,0.98) 100%)',
            minHeight: '330px',
          }}
        >
          {/* Subtle woven linen pattern */}
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.07] pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 18px), repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 18px)',
            }}
          />

          {/* Blackout overlay when looking away */}
          <AnimatePresence>
            {lightsOut && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.94 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="absolute inset-0 bg-[#120d0a] z-30 flex items-center justify-center p-6 text-center"
              >
                <p className="font-display italic text-xl sm:text-2xl text-[#f3dfb8]">
                  *Coupure mystérieuse… ne bouge pas*
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Sneaky animated hand snatching a fry from the right edge */}
          <AnimatePresence>
            {handActive && (
              <motion.div
                initial={{ x: 180, y: -24, rotate: 14, opacity: 0 }}
                animate={{ x: 16, y: -12, rotate: -6, opacity: 1 }}
                exit={{ x: 200, y: -38, rotate: 24, opacity: 0 }}
                transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-[18%] top-[28%] z-20 pointer-events-none"
                aria-hidden="true"
              >
                <svg width="160" height="84" viewBox="0 0 160 84" fill="none">
                  {/* Forearm sleeve */}
                  <rect x="78" y="34" width="82" height="28" rx="10" fill="#1e232c" />
                  <rect x="72" y="36" width="12" height="24" rx="3" fill="#fbf8f3" />
                  {/* Hand reaching */}
                  <path
                    d="M72 38 C56 36 44 38 30 40 C24 41 20 45 22 49 C24 53 31 53 38 51 L48 49 C36 53 26 56 26 60 C27 64 36 63 48 60 L72 56 Z"
                    fill="#d7a07d"
                  />
                  {/* Snatched golden fry */}
                  <motion.rect
                    x="10"
                    y="16"
                    width="8"
                    height="36"
                    rx="3"
                    transform="rotate(-24 10 16)"
                    fill="#eab34b"
                    stroke="#b77b1d"
                    strokeWidth="1.2"
                  />
                </svg>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Table props layout */}
          <div className="relative z-10 h-full min-h-[330px] p-4 sm:p-6 flex flex-col justify-between gap-4">
            {/* Upper row: Glasses + Candle */}
            <div className="flex items-start justify-between max-w-md mx-auto w-full pt-1">
              <motion.button
                type="button"
                onClick={handleClinkGlasses}
                whileTap={{ scale: 0.92, rotate: 14 }}
                whileHover={{ y: -2 }}
                aria-label="Trinquer les verres"
                className="group relative w-14 h-14 rounded-full bg-[#fbf8f3]/15 border border-[#fbf8f3]/35 flex items-center justify-center hover:bg-[#fbf8f3]/25 transition-colors"
              >
                <span className="w-7 h-7 rounded-full border-2 border-[#fbf8f3]/80 bg-[#d8e8ec]/30 block" />
                {clinkCount > 0 && (
                  <motion.span
                    key={clinkCount}
                    initial={{ scale: 0.5, opacity: 1, y: 0 }}
                    animate={{ scale: 1.4, opacity: 0, y: -20 }}
                    transition={{ duration: 0.65 }}
                    className="absolute -top-2 text-xs text-[#f6e7c2]"
                    aria-hidden="true"
                  >
                    Tchin
                  </motion.span>
                )}
              </motion.button>

              {/* Center glowing candle */}
              <motion.button
                type="button"
                onClick={handleCandle}
                whileTap={{ scale: 0.92 }}
                aria-label="Allumer ou tamiser la bougie"
                className="relative flex flex-col items-center justify-center w-14 h-16 rounded-full focus-visible:outline"
                title="Tamiser la bougie"
              >
                <motion.span
                  animate={{
                    scale: candleDim ? [0.95, 1.08, 0.95] : [1, 1.12, 1],
                    opacity: candleDim ? 0.95 : 0.85,
                  }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-4 h-6 rounded-full bg-gradient-to-t from-[#e27a2f] via-[#f6be4f] to-[#fff5cf] shadow-[0_0_24px_8px_rgba(246,190,79,0.45)]"
                />
                <span className="mt-0.5 w-6 h-5 rounded-sm bg-[#f5e7cf] border border-[#c9b18d]" />
              </motion.button>

              {/* Ketchup ramekin */}
              <motion.button
                type="button"
                onClick={handleKetchup}
                whileTap={{ scale: 0.92 }}
                whileHover={{ rotate: -6 }}
                aria-label="Pot de ketchup"
                className="relative w-14 h-14 rounded-full bg-[#fbf8f3] border-2 border-[#d5c5af] shadow-md flex items-center justify-center"
                title="Sauce ketchup"
              >
                <motion.span
                  animate={{ scale: ketchupDipped ? 1.12 : 1 }}
                  className="w-9 h-9 rounded-full bg-gradient-to-br from-[#d93d2b] to-[#9b2217] block relative overflow-hidden"
                >
                  <span className="absolute top-1.5 left-2 w-2.5 h-1.5 rounded-full bg-white/35 rotate-[-20deg]" />
                </motion.span>
              </motion.button>
            </div>

            {/* Middle / Main row: Her plate | Shared Fries Basket | His plate */}
            <div className="grid grid-cols-3 items-center gap-2 sm:gap-5 max-w-2xl mx-auto w-full pb-2">
              {/* Left Plate */}
              <motion.button
                type="button"
                onClick={() => handleClickPlate('her')}
                animate={{ x: platesSwapped ? 10 : 0, rotate: platesSwapped ? -6 : 0 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                aria-label={platesSwapped ? 'Son assiette' : 'Ton assiette'}
                className="relative mx-auto flex flex-col items-center gap-2 focus-visible:outline rounded-2xl p-1"
              >
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#fbf8f3] border-[3px] border-[#ded2be] shadow-[0_14px_24px_-8px_rgba(0,0,0,0.45)] flex items-center justify-center overflow-hidden">
                  {platesSwapped ? (
                    /* Pasta dish (his) */
                    <svg viewBox="0 0 100 100" className="w-20 h-20" aria-hidden="true">
                      <circle cx="50" cy="50" r="34" fill="#eed69f" />
                      <path d="M26 48 Q45 24 68 42 Q82 54 62 72 Q42 82 26 62 Z" fill="#e1b96d" />
                      <path d="M34 42 Q52 32 66 50" stroke="#c8923a" strokeWidth="4" fill="none" strokeLinecap="round" />
                      <path d="M32 58 Q50 48 64 64" stroke="#c8923a" strokeWidth="4" fill="none" strokeLinecap="round" />
                      <circle cx="48" cy="48" r="6" fill="#d64f3b" />
                      <ellipse cx="59" cy="42" rx="5" ry="3" fill="#3f5a45" transform="rotate(-25 59 42)" />
                    </svg>
                  ) : (
                    /* Burger dish (hers) */
                    <svg viewBox="0 0 100 100" className="w-20 h-20" aria-hidden="true">
                      <ellipse cx="50" cy="54" rx="28" ry="22" fill="#e5a957" />
                      <ellipse cx="50" cy="48" rx="29" ry="11" fill="#5e3722" />
                      <path d="M24 44 Q38 38 50 45 Q64 38 76 44 Q64 52 50 47 Q38 52 24 44 Z" fill="#6b9651" />
                      <ellipse cx="50" cy="40" rx="27" ry="16" fill="#efb864" />
                      <circle cx="40" cy="34" r="1.5" fill="#fff3cf" />
                      <circle cx="53" cy="31" r="1.5" fill="#fff3cf" />
                      <circle cx="62" cy="38" r="1.5" fill="#fff3cf" />
                    </svg>
                  )}

                  {/* Protective glass cloche dome when activated */}
                  <AnimatePresence>
                    {shieldUp && !platesSwapped && (
                      <motion.div
                        initial={{ y: -50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -40, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                        className="absolute inset-0 rounded-full bg-white/30 border-2 border-white/70 flex items-center justify-center"
                      >
                        <Shield className="w-7 h-7 text-[#fbf8f3] drop-shadow" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <span className="text-[11px] font-medium text-[#f2e2c6]">
                  {platesSwapped ? 'L’assiette de qui ?' : 'Ton assiette'}
                </span>
              </motion.button>

              {/* Shared Basket of Individually Clickable Fries */}
              <div className="relative flex flex-col items-center gap-2">
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-end justify-center">
                  {/* Individual Golden Fries */}
                  <div className="absolute bottom-9 left-1/2 -translate-x-1/2 w-24 h-16 flex items-end justify-center">
                    <AnimatePresence>
                      {FRY_OFFSETS.map((fry) => {
                        const gone = eatenFries.includes(fry.id);
                        if (gone) return null;
                        return (
                          <motion.button
                            key={fry.id}
                            type="button"
                            onClick={() => handleTakeFry(fry.id)}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{
                              opacity: 1,
                              y: fry.y,
                              x: fry.x,
                              rotate: fry.rot,
                            }}
                            exit={{ opacity: 0, y: -48, scale: 0.7 }}
                            whileHover={{ y: fry.y - 10, scale: 1.08 }}
                            whileTap={{ scale: 0.9 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                            aria-label={`Prendre la frite ${fry.id + 1}`}
                            style={{ height: `${fry.h}px` }}
                            className="absolute bottom-0 w-3.5 rounded-[4px] bg-gradient-to-b from-[#f7cb5e] via-[#eab143] to-[#c78620] border border-[#a96b14]/50 shadow-sm cursor-pointer"
                          />
                        );
                      })}
                    </AnimatePresence>
                    {remainingFries === 0 && (
                      <span className="text-[11px] text-[#f2e2c6]/80 italic text-center pb-2">
                        Plus une miette.
                      </span>
                    )}
                  </div>

                  {/* Classic red-white paper fry cone */}
                  <svg
                    viewBox="0 0 100 62"
                    className="relative z-10 w-24 sm:w-28 drop-shadow-lg pointer-events-none"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 8 Q50 22 88 8 L76 58 Q50 62 24 58 Z"
                      fill="#c94635"
                      stroke="#fbf8f3"
                      strokeWidth="2"
                    />
                    <path
                      d="M20 12 L29 58 M36 16 L40 59 M52 17 L52 59 M68 15 L63 59 M80 12 L72 58"
                      stroke="#fbf8f3"
                      strokeOpacity="0.28"
                      strokeWidth="3"
                    />
                  </svg>
                </div>
                <span className="text-[11px] font-medium text-[#f6e7c2]">
                  {remainingFries > 0 ? 'Clique les frites !' : 'Panier vide'}
                </span>
              </div>

              {/* Right Plate */}
              <motion.button
                type="button"
                onClick={() => handleClickPlate('his')}
                animate={{ x: platesSwapped ? -10 : 0, rotate: platesSwapped ? 6 : 0 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                aria-label={platesSwapped ? 'Ton assiette' : 'Son assiette'}
                className="relative mx-auto flex flex-col items-center gap-2 focus-visible:outline rounded-2xl p-1"
              >
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#fbf8f3] border-[3px] border-[#ded2be] shadow-[0_14px_24px_-8px_rgba(0,0,0,0.45)] flex items-center justify-center overflow-hidden">
                  {platesSwapped ? (
                    <svg viewBox="0 0 100 100" className="w-20 h-20" aria-hidden="true">
                      <ellipse cx="50" cy="54" rx="28" ry="22" fill="#e5a957" />
                      <ellipse cx="50" cy="48" rx="29" ry="11" fill="#5e3722" />
                      <path d="M24 44 Q38 38 50 45 Q64 38 76 44 Q64 52 50 47 Q38 52 24 44 Z" fill="#6b9651" />
                      <ellipse cx="50" cy="40" rx="27" ry="16" fill="#efb864" />
                      <circle cx="40" cy="34" r="1.5" fill="#fff3cf" />
                      <circle cx="53" cy="31" r="1.5" fill="#fff3cf" />
                      <circle cx="62" cy="38" r="1.5" fill="#fff3cf" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 100 100" className="w-20 h-20" aria-hidden="true">
                      <circle cx="50" cy="50" r="34" fill="#eed69f" />
                      <path d="M26 48 Q45 24 68 42 Q82 54 62 72 Q42 82 26 62 Z" fill="#e1b96d" />
                      <path d="M34 42 Q52 32 66 50" stroke="#c8923a" strokeWidth="4" fill="none" strokeLinecap="round" />
                      <path d="M32 58 Q50 48 64 64" stroke="#c8923a" strokeWidth="4" fill="none" strokeLinecap="round" />
                      <circle cx="48" cy="48" r="6" fill="#d64f3b" />
                      <ellipse cx="59" cy="42" rx="5" ry="3" fill="#3f5a45" transform="rotate(-25 59 42)" />
                    </svg>
                  )}
                </div>
                <span className="text-[11px] font-medium text-[#f2e2c6]">
                  {platesSwapped ? 'Mystère…' : 'Son assiette'}
                </span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* Live reaction line */}
        <AnimatePresence mode="wait">
          <motion.p
            key={statusLine}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25 }}
            className="mt-4 text-center text-sm sm:text-[15px] text-[#f6e7c2] min-h-[2.2rem] max-w-xl mx-auto"
          >
            {statusLine}
          </motion.p>
        </AnimatePresence>

        {/* Action controls */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleProtectPlate}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#fbf8f3]/10 hover:bg-[#fbf8f3]/20 text-xs sm:text-sm font-medium text-[#fbf8f3] border border-[#fbf8f3]/15 transition-colors whitespace-nowrap"
          >
            {shieldUp ? 'Retirer la cloche' : 'Protéger mon assiette'}
          </button>
          <button
            type="button"
            onClick={handleLookAway}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#d64f3b] hover:bg-[#b63d2c] text-xs sm:text-sm font-medium text-[#fbf8f3] transition-colors whitespace-nowrap"
          >
            Regarder ailleurs 2s
          </button>
          <button
            type="button"
            onClick={handleShareFry}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#e8c67c] hover:bg-[#f0d394] text-xs sm:text-sm font-medium text-[#1e1d1b] transition-colors whitespace-nowrap"
          >
            Partager une frite
          </button>
        </div>

        {/* Receipt Payoff */}
        <AnimatePresence>
          {finished && (
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 mx-auto max-w-md rounded-xl bg-[#fbf8f3] text-[#1e1d1b] p-5 shadow-lg text-center space-y-2.5"
            >
              <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#d64f3b]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Addition officielle</span>
              </div>
              <p className="font-display text-lg leading-snug text-[#1e1d1b]">
                {receiptPunch}
              </p>
              <p className="text-xs text-[#5f5950] tabular-nums">
                {stolenCount} frite{stolenCount > 1 ? 's' : ''} dérobée
                {stolenCount > 1 ? 's' : ''} · {clinkCount} toast
                {clinkCount > 1 ? 's' : ''} · 0 regret
              </p>
              <div className="pt-2 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[40px] px-3.5 py-2 rounded-full bg-[#ece4d6] text-xs font-medium text-[#1e1d1b] hover:bg-[#dfd4c1] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rejouer</span>
                </button>
                <button
                  type="button"
                  onClick={onNextAdventure}
                  className="min-h-[40px] px-4 py-2 rounded-full bg-[#1e1d1b] text-xs font-medium text-[#fbf8f3] hover:bg-[#3f5a45] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <span>Escale suivante</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
