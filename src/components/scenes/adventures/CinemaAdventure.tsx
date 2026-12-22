import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import { soundEngine } from '../../../audio/soundEngine';

interface CinemaAdventureProps {
  onComplete: () => void;
  onNextAdventure: () => void;
}

type Attitude = 'brave' | 'arm' | 'peek';
type FilmAct = 'lobby' | 'hallway' | 'creak' | 'flashlight' | 'hush' | 'jump' | 'lights';

const ATTITUDE_OPTIONS: { id: Attitude; label: string; preNote: string; postLine: string }[] = [
  {
    id: 'brave',
    label: 'Zéro peur, j’assure',
    preNote: 'Ah ouais ? On va bien vérifier ça tout à l’heure.',
    postLine: 'Intéressant… ton popcorn a quand même sauté jusqu’au rang de devant. 😂',
  },
  {
    id: 'arm',
    label: 'Je tiens ton bras',
    preNote: 'Stratégie officielle : protection rapprochée activée.',
    postLine: 'Promis, c’est toi qui serrais fort… pas moi qui ai sursauté à un chat. 👀',
  },
  {
    id: 'peek',
    label: 'Les yeux mi-clos',
    preNote: 'Un génie : venir voir un film d’horreur pour pas regarder.',
    postLine: 'Tu peux rouvrir les yeux, le terrible monstre s’appelle Moustache. 🐱',
  },
];

const POPCORN_BURST = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  x: (i - 7.5) * 19 + (i % 3 === 0 ? 12 : -8),
  y: -70 - ((i * 23) % 90),
  rot: ((i * 47) % 180) - 90,
}));

export function CinemaAdventure({
  onComplete,
  onNextAdventure,
}: CinemaAdventureProps) {
  const [attitude, setAttitude] = useState<Attitude>('brave');
  const [act, setAct] = useState<FilmAct>('lobby');
  const [popcornBites, setPopcornBites] = useState(0);
  const [popcornSpilled, setPopcornSpilled] = useState(false);
  const [curtainsOpen, setCurtainsOpen] = useState(false);
  const [theaterDark, setTheaterDark] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearAllTimers();
      soundEngine.setMood('playful');
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const handleStartFilm = () => {
    clearAllTimers();
    setPopcornSpilled(false);
    setTheaterDark(true);
    setCurtainsOpen(true);
    soundEngine.setMood('cinema');
    soundEngine.playClick();
    setAct('hallway');

    schedule(() => {
      setAct('creak');
      soundEngine.playDoorCreak();
    }, 2200);

    schedule(() => {
      setAct('flashlight');
      soundEngine.playHeartbeat();
    }, 4500);

    schedule(() => {
      setAct('hush');
      soundEngine.playHeartbeat();
    }, 6700);

    schedule(() => {
      setAct('jump');
      setShakeKey((k) => k + 1);
      setPopcornSpilled(true);
      soundEngine.playJumpCat();
    }, 8500);

    schedule(() => {
      setAct('lights');
      setTheaterDark(false);
      soundEngine.setMood('playful');
      onComplete();
    }, 10900);
  };

  const handleReset = () => {
    clearAllTimers();
    soundEngine.setMood('playful');
    setAct('lobby');
    setCurtainsOpen(false);
    setTheaterDark(false);
    setPopcornSpilled(false);
  };

  const handleNibblePopcorn = () => {
    if (popcornSpilled) return;
    setPopcornBites((b) => b + 1);
    soundEngine.playCrunch();
  };

  const selectedAttitude =
    ATTITUDE_OPTIONS.find((a) => a.id === attitude) ?? ATTITUDE_OPTIONS[0];

  const isPlaying = act !== 'lobby' && act !== 'lights';

  return (
    <motion.div
      key={`cinema-shake-${shakeKey}`}
      animate={
        act === 'jump'
          ? { x: [0, -8, 8, -5, 5, 0], y: [0, -4, 3, -2, 0] }
          : { x: 0, y: 0 }
      }
      transition={{ duration: 0.42 }}
      className="w-full rounded-2xl overflow-hidden bg-[#0e1016] text-[#fbf8f3] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.75)]"
    >
      {/* Header strip */}
      <div className="px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0b0d12]">
        <div>
          <p className="text-xs text-[#f6e7c2]/70">
            Escale 03 · Salle 4 · Court-métrage totalement inoffensif
          </p>
          <h3 className="font-display text-2xl sm:text-[26px] text-[#fbf8f3] leading-tight">
            Qui va sursauter ?
          </h3>
        </div>
        <span className="text-xs text-[#f6e7c2]/75 tabular-nums">
          {act === 'lobby'
            ? 'Lumières allumées'
            : act === 'lights'
            ? 'Fin de séance'
            : 'Projection en cours'}
        </span>
      </div>

      {/* Virtual Theater Viewport */}
      <div className="relative px-4 sm:px-8 pt-6 pb-5 overflow-hidden select-none">
        {/* Ambient room glow / dimmer */}
        <motion.div
          animate={{
            opacity: theaterDark ? 0.14 : 0.45,
          }}
          transition={{ duration: 0.9 }}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(244,199,124,0.35), transparent 62%)',
          }}
        />

        {/* Subtle overhead projector cone when film plays */}
        <AnimatePresence>
          {isPlaying && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.16, 0.22, 0.14, 0.2] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.2, repeat: Infinity }}
              aria-hidden="true"
              className="absolute top-0 left-1/2 -translate-x-1/2 w-[78%] h-[65%] pointer-events-none"
              style={{
                background:
                  'conic-gradient(from 180deg at 50% 0%, transparent 0deg, rgba(245,235,210,0.09) 18deg, rgba(245,235,210,0.09) 342deg, transparent 360deg)',
                clipPath: 'polygon(48% 0%, 52% 0%, 100% 100%, 0% 100%)',
              }}
            />
          )}
        </AnimatePresence>

        {/* Big Widescreen Movie Screen Frame */}
        <div className="relative mx-auto max-w-3xl rounded-lg overflow-hidden border-[3px] border-[#2c2f38] bg-[#06070a] shadow-[0_0_80px_-20px_rgba(246,231,194,0.18)] aspect-[16/9]">
          {/* Dynamic Movie Content */}
          <div className="absolute inset-0">
            {/* Act: Lobby */}
            {act === 'lobby' && (
              <div className="absolute inset-0 bg-[#141720] flex flex-col items-center justify-center p-6 text-center">
                <p className="font-display italic text-xl sm:text-3xl text-[#f6e7c2]">
                  « Le Couloir du Grenier »
                </p>
                <p className="mt-2 text-xs sm:text-sm text-white/60 max-w-sm">
                  Durée : 10 secondes · Niveau de peur : théoriquement élevé.
                </p>
              </div>
            )}

            {/* Act: Hallway / Creak / Flashlight / Hush */}
            {(act === 'hallway' ||
              act === 'creak' ||
              act === 'flashlight' ||
              act === 'hush') && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{
                  opacity: 1,
                  scale:
                    act === 'hallway'
                      ? 1
                      : act === 'creak'
                      ? 1.04
                      : act === 'flashlight'
                      ? 1.09
                      : 1.14,
                }}
                transition={{ duration: 2.0, ease: 'easeOut' }}
                className="relative w-full h-full bg-[#090d14] flex items-center justify-center overflow-hidden"
              >
                {/* Perspective corridor SVG */}
                <svg
                  viewBox="0 0 640 360"
                  className="w-full h-full"
                  aria-hidden="true"
                >
                  {/* Corridor walls */}
                  <polygon points="0,0 200,90 200,270 0,360" fill="#141924" />
                  <polygon points="640,0 440,90 440,270 640,360" fill="#141924" />
                  <polygon points="0,0 640,0 440,90 200,90" fill="#0d111a" />
                  <polygon points="0,360 640,360 440,270 200,270" fill="#1b1817" />
                  {/* Moonlight window strip */}
                  <polygon points="72,96 124,116 124,205 72,225" fill="#3a4c6e" fillOpacity="0.4" />
                  <polygon points="124,205 200,248 160,268 72,225" fill="#4f6791" fillOpacity="0.16" />

                  {/* Mysterious Door at the end */}
                  <rect x="274" y="128" width="92" height="142" fill="#2a1e18" stroke="#3f2e24" strokeWidth="3" />
                  {/* Door ajar gap */}
                  <motion.rect
                    x="274"
                    y="128"
                    animate={{
                      width:
                        act === 'hallway'
                          ? 0
                          : act === 'creak'
                          ? 18
                          : act === 'flashlight'
                          ? 34
                          : 54,
                    }}
                    transition={{ duration: 1.4, ease: 'easeInOut' }}
                    height="142"
                    fill="#020305"
                  />
                  {/* Doorknob */}
                  <circle cx="352" cy="202" r="4.5" fill="#b79658" />

                  {/* Two tiny mysterious glowing eyes during hush */}
                  {act === 'hush' && (
                    <motion.g
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.7 }}
                    >
                      <ellipse cx="294" cy="222" rx="4.5" ry="5" fill="#f6e078" />
                      <ellipse cx="312" cy="222" rx="4.5" ry="5" fill="#f6e078" />
                    </motion.g>
                  )}
                </svg>

                {/* Sweeping flashlight cone */}
                {act === 'flashlight' && (
                  <motion.div
                    initial={{ x: -120, opacity: 0.2 }}
                    animate={{ x: [ -100, 90, -20 ], opacity: [0.35, 0.55, 0.3] }}
                    transition={{ duration: 2.2, ease: 'easeInOut' }}
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle 120px at 50% 56%, rgba(255,244,210,0.42), transparent 70%)',
                    }}
                  />
                )}

                {/* Subtle cinematic film subtitle */}
                <div className="absolute bottom-4 inset-x-4 text-center">
                  <motion.p
                    key={act}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-block px-3 py-1 bg-black/65 rounded text-xs sm:text-sm text-[#f6e7c2] font-medium"
                  >
                    {act === 'hallway' && '« Il n’y a personne. C’est juste le vent. »'}
                    {act === 'creak' && '*Criiiic… la porte s’ouvre toute seule*'}
                    {act === 'flashlight' && '« Qui est là ? … J’suis même pas stressé. »'}
                    {act === 'hush' && '*Silence total…*'}
                  </motion.p>
                </div>
              </motion.div>
            )}

            {/* Act: Harmless Goofy Surprise (Cute Cat Pop-out!) */}
            {act === 'jump' && (
              <motion.div
                initial={{ scale: 0.35, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 14 }}
                className="relative w-full h-full bg-[#241f31] flex flex-col items-center justify-center p-4 text-center"
              >
                <svg viewBox="0 0 240 160" className="w-40 sm:w-52 h-auto" aria-hidden="true">
                  {/* Cute goofy black cat ears */}
                  <polygon points="74,64 88,18 112,52" fill="#181922" />
                  <polygon points="166,64 152,18 128,52" fill="#181922" />
                  <polygon points="84,56 92,30 105,50" fill="#e69da0" />
                  <polygon points="156,56 148,30 135,50" fill="#e69da0" />
                  {/* Round head */}
                  <ellipse cx="120" cy="88" rx="58" ry="48" fill="#181922" />
                  {/* Huge goofy wide eyes */}
                  <circle cx="96" cy="80" r="16" fill="#fbf8f3" />
                  <circle cx="144" cy="80" r="16" fill="#fbf8f3" />
                  <circle cx="99" cy="80" r="7" fill="#111" />
                  <circle cx="141" cy="80" r="7" fill="#111" />
                  <circle cx="96" cy="76" r="2.5" fill="#fff" />
                  <circle cx="138" cy="76" r="2.5" fill="#fff" />
                  {/* Tiny pink nose + silly mouth */}
                  <polygon points="114,98 126,98 120,106" fill="#e69da0" />
                  <path d="M108 112 Q120 124 132 112" stroke="#fbf8f3" strokeWidth="3" fill="none" strokeLinecap="round" />
                  {/* Whiskers */}
                  <path d="M52 94 L82 96 M50 104 L82 102 M158 96 L188 94 M158 102 L190 104" stroke="#fbf8f3" strokeOpacity="0.65" strokeWidth="2" />
                </svg>
                <p className="font-display text-2xl sm:text-4xl text-[#f6e7c2] leading-none">
                  MIAOU.
                </p>
                <p className="text-xs text-white/70 mt-1">(désolé pour ton popcorn 😂)</p>
              </motion.div>
            )}

            {/* Act: Lights Back On — Funny Credits */}
            {act === 'lights' && (
              <div className="absolute inset-0 bg-[#1a1d26] flex flex-col items-center justify-center p-5 text-center space-y-2">
                <span className="text-xs font-medium text-[#f6e7c2]/80">
                  Verdict de la séance
                </span>
                <p className="font-display text-xl sm:text-3xl text-[#fbf8f3] leading-snug max-w-md">
                  {selectedAttitude.postLine}
                </p>
                <div className="pt-3 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[40px] px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-xs font-medium text-[#fbf8f3] inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Revoir</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNextAdventure}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#d64f3b] hover:bg-[#b63d2c] text-xs font-medium text-[#fbf8f3] inline-flex items-center gap-1.5"
                  >
                    <span>Escale finale</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Plush Velvet Curtains sliding open */}
          <motion.div
            animate={{ x: curtainsOpen ? '-86%' : '0%' }}
            transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-[18%] bg-gradient-to-r from-[#4b1822] via-[#6e2431] to-[#3d131c] border-r border-black/40 pointer-events-none z-20"
          />
          <motion.div
            animate={{ x: curtainsOpen ? '86%' : '0%' }}
            transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-[18%] bg-gradient-to-l from-[#4b1822] via-[#6e2431] to-[#3d131c] border-l border-black/40 pointer-events-none z-20"
          />
        </div>

        {/* Theater Seats Silhouette Row + Flying Popcorn Bucket */}
        <div className="relative max-w-3xl mx-auto mt-1 h-16 flex items-end justify-center overflow-visible">
          {/* Row of dark velvet seats */}
          <div className="w-full flex items-end justify-between gap-1.5 px-2 opacity-90" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => (
              <div
                key={i}
                className="flex-1 h-10 sm:h-12 rounded-t-xl bg-gradient-to-b from-[#2f1d24] to-[#1a1015] border-t border-white/10"
              />
            ))}
          </div>

          {/* Spilling Popcorn Particles */}
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 pointer-events-none z-30">
            <AnimatePresence>
              {popcornSpilled &&
                POPCORN_BURST.map((p) => (
                  <motion.span
                    key={p.id}
                    initial={{ x: 0, y: 0, opacity: 1, scale: 0.7 }}
                    animate={{ x: p.x, y: p.y, opacity: [1, 1, 0], rotate: p.rot, scale: 1.15 }}
                    transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute w-3 h-3 rounded-full bg-[#f8e7b9] border border-[#d6b873] shadow-sm block"
                  />
                ))}
            </AnimatePresence>
          </div>

          {/* Interactive Popcorn Bucket sitting on center armrest */}
          <motion.button
            type="button"
            onClick={handleNibblePopcorn}
            animate={
              popcornSpilled
                ? { y: [0, -28, -4], rotate: [0, -18, 22, 12] }
                : { y: 0, rotate: 0 }
            }
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.5 }}
            aria-label="Manger du popcorn"
            className="absolute bottom-1 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center focus-visible:outline rounded-md"
          >
            <svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">
              {/* Fluffy popcorn crown */}
              <circle cx="16" cy="14" r="6" fill="#f9ebc6" />
              <circle cx="24" cy="11" r="7" fill="#fff4d8" />
              <circle cx="32" cy="14" r="6" fill="#f5e2ae" />
              {/* Striped bucket */}
              <polygon points="10,16 38,16 34,44 14,44" fill="#c94635" />
              <polygon points="16,16 22,16 21,44 17,44" fill="#fbf8f3" />
              <polygon points="28,16 33,16 30,44 27,44" fill="#fbf8f3" />
            </svg>
          </motion.button>
        </div>

        {/* Pre-show Attitude Selector & Launch */}
        <div className="mt-4 flex flex-col items-center gap-3">
          {act === 'lobby' && (
            <>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {ATTITUDE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAttitude(opt.id);
                      soundEngine.playClick();
                    }}
                    className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      attitude === opt.id
                        ? 'bg-[#f6e7c2] text-[#1e1d1b]'
                        : 'bg-white/10 text-[#fbf8f3] hover:bg-white/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#f6e7c2]/75 text-center">
                {selectedAttitude.preNote}
                {popcornBites > 0 ? ` (Popcorn grignoté : ${popcornBites}×)` : ''}
              </p>
              <button
                type="button"
                onClick={handleStartFilm}
                className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#d64f3b] hover:bg-[#b63d2c] text-[#fbf8f3] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                <span>Lancer la séance</span>
              </button>
            </>
          )}

          {isPlaying && (
            <p className="text-xs text-white/55">
              Tape le popcorn si ça te rassure…
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
