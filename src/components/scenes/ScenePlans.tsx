import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Film,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

interface ScenePlansProps {
  onNext: () => void;
}

const RESTAURANT_STEPS = [
  {
    minutes: '02 min',
    badge: 'Menus ouverts',
    line: '« Je sais pas trop… et toi tu prends quoi ? »',
    detail: 'Les deux personnes les plus indécises de la ville.',
  },
  {
    minutes: '09 min',
    badge: 'Deuxième tour',
    line: '« Attends, j’avais pas vu le plat en bas à droite. »',
    detail: 'On repart officiellement du début de la carte.',
  },
  {
    minutes: '17 min',
    badge: 'Serveur patient',
    line: '« Vous avez choisi ? » — « Encore deux petites minutes ! »',
    detail: 'Troisième passage du serveur. Pression maximale.',
  },
  {
    minutes: '23 min',
    badge: 'Décision finale',
    line: 'On commande deux plats différents… et on goûte l’assiette de l’autre.',
    detail: 'Comme d’habitude. Et c’est toujours trop bon. 😂',
  },
];

const STUDY_STEPS = [
  {
    focus: 100,
    status: 'Plan de départ',
    line: 'Cahiers ouverts, téléphone rangé. Objectif : zéro distraction.',
    emoji: '📚',
  },
  {
    focus: 54,
    status: '3 minutes plus tard',
    line: '« Attends, faut absolument que je te raconte un truc. »',
    emoji: '🗣️',
  },
  {
    focus: 18,
    status: 'Pause "de 5 min"',
    line: 'On refait le monde, on rigole, on oublie totalement le cours.',
    emoji: '😂',
  },
  {
    focus: 5,
    status: 'Bilan officiel',
    line: '2 lignes surlignées. 100% du temps bien passé quand même.',
    emoji: '✨',
  },
];

const PARK_RIDES = [
  {
    progress: 0.06,
    label: 'File d’attente',
    line: '« Franchement, vu d’en bas, ça a l’air tranquillement gérable. »',
    scared: 'Confiance : 100%',
  },
  {
    progress: 0.34,
    label: 'Tout en haut',
    line: 'Petit silence soudain… « Pourquoi on a accepté ça déjà ? »',
    scared: 'Mains un peu serrées',
  },
  {
    progress: 0.7,
    label: 'La grande descente',
    line: 'Plus personne ne fait le fier. Zéro dignité, plein de rires. 😂',
    scared: 'Qui crie le plus fort ?',
  },
  {
    progress: 0.94,
    label: 'À la sortie',
    line: 'Cheveux en bataille. « Bon… on refait lequel maintenant ? »',
    scared: 'À tester en vrai ✨',
  },
];

export function ScenePlans({ onNext }: ScenePlansProps) {
  const [restStep, setRestStep] = useState(0);
  const [studyStep, setStudyStep] = useState(0);
  const [movieChoice, setMovieChoice] = useState<'idle' | 'elle' | 'lui'>('idle');
  const [parkStep, setParkStep] = useState(0);

  const handleRestaurant = () => {
    soundEngine.playPop();
    setRestStep((s) => (s + 1) % RESTAURANT_STEPS.length);
  };

  const handleStudy = () => {
    soundEngine.playClick();
    setStudyStep((s) => (s + 1) % STUDY_STEPS.length);
  };

  const handleMovie = (choice: 'elle' | 'lui') => {
    setMovieChoice(choice);
    if (choice === 'elle') soundEngine.playSpooky();
    else soundEngine.playStamp();
  };

  const handlePark = () => {
    const next = (parkStep + 1) % PARK_RIDES.length;
    setParkStep(next);
    if (next === 2) soundEngine.playWhoosh();
    else soundEngine.playBoing();
  };

  const rest = RESTAURANT_STEPS[restStep];
  const study = STUDY_STEPS[studyStep];
  const park = PARK_RIDES[parkStep];

  // Cart SVG coordinates along a gentle roller-coaster wave
  const cartX = 24 + park.progress * 232;
  const cartY =
    parkStep === 0
      ? 72
      : parkStep === 1
      ? 24
      : parkStep === 2
      ? 62
      : 72;

  return (
    <section className="w-full max-w-4xl mx-auto pt-4 pb-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#5f5950]">
          Moments à vivre · programme non officiel
        </span>
        <h2 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#1e1d1b] mt-3 leading-[1.08]">
          Les petites choses qu&apos;on doit encore faire 😂
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#5f5950]">
          Bon, maintenant parlons des activités qu&apos;il nous reste à tester ensemble.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. NOTRE PROCHAINE SORTIE AU RESTAURANT */}
        <article className="rounded-2xl bg-[#fbf8f3] border border-[#1e1d1b]/10 p-6 flex flex-col justify-between shadow-[0_14px_34px_-24px_rgba(30,29,27,0.2)]">
          <div className="mb-4">
            <h3 className="font-display text-xl sm:text-2xl text-[#1e1d1b] flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-[#d64f3b] shrink-0" />
              <span>Notre prochaine sortie au restaurant</span>
            </h3>
            <p className="text-xs text-[#5f5950] mt-1.5 leading-relaxed">
              On entre pour manger tranquillement… et on finit par passer 20 minutes à
              choisir ce qu&apos;on va commander.
            </p>
          </div>

          <div className="rounded-xl bg-[#f5e6bf]/55 border border-[#d8a23c]/25 p-4 min-h-[144px] flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6d5019]">
              <span>{rest.badge}</span>
              <span className="tabular-nums">{rest.minutes}</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={restStep}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="my-2"
              >
                <p className="font-display text-lg sm:text-xl leading-snug text-[#1e1d1b]">
                  {rest.line}
                </p>
                <p className="text-xs text-[#5f5950] mt-1.5">{rest.detail}</p>
              </motion.div>
            </AnimatePresence>

            <div className="flex gap-1.5 pt-1" aria-hidden="true">
              {RESTAURANT_STEPS.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    idx <= restStep ? 'bg-[#d8a23c]' : 'bg-[#1e1d1b]/10'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRestaurant}
            className="mt-4 w-full min-h-[44px] rounded-xl bg-[#1e1d1b] text-[#fbf8f3] hover:bg-[#d64f3b] text-xs sm:text-sm font-medium transition-colors"
          >
            {restStep === RESTAURANT_STEPS.length - 1
              ? 'Découvrir une autre adresse'
              : 'Continuer à regarder la carte'}
          </button>
        </article>

        {/* 2. NOS SÉANCES DE RÉVISION */}
        <article className="rounded-2xl bg-[#fbf8f3] border border-[#1e1d1b]/10 p-6 flex flex-col justify-between shadow-[0_14px_34px_-24px_rgba(30,29,27,0.2)]">
          <div className="mb-4">
            <h3 className="font-display text-xl sm:text-2xl text-[#1e1d1b] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#3f5a45] shrink-0" />
              <span>Nos séances de révision</span>
            </h3>
            <p className="text-xs text-[#5f5950] mt-1.5 leading-relaxed">
              On avait prévu de réviser sérieusement. Mais bizarrement, on a toujours
              quelque chose à raconter.
            </p>
          </div>

          <div className="rounded-xl bg-[#e6ece7] border border-[#3f5a45]/15 p-4 min-h-[144px] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#3f5a45]">
              <span>{study.status}</span>
              <span className="tabular-nums">Focus : {study.focus}%</span>
            </div>

            <div className="w-full h-2 rounded-full bg-white/70 overflow-hidden my-2">
              <motion.div
                animate={{ width: `${study.focus}%` }}
                transition={{ type: 'spring', stiffness: 200, damping: 22 }}
                className="h-full rounded-full bg-[#3f5a45]"
              />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={studyStep}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.25 }}
                className="flex items-start gap-2.5 mt-1"
              >
                <span className="text-xl shrink-0" aria-hidden="true">
                  {study.emoji}
                </span>
                <p className="font-display text-base sm:text-lg leading-snug text-[#1e1d1b]">
                  {study.line}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={handleStudy}
            className="mt-4 w-full min-h-[44px] rounded-xl bg-[#ece4d6] text-[#1e1d1b] hover:bg-[#3f5a45] hover:text-[#fbf8f3] text-xs sm:text-sm font-medium transition-colors"
          >
            {studyStep === STUDY_STEPS.length - 1
              ? 'Reprendre la séance depuis zéro'
              : 'Essayer de se concentrer'}
          </button>
        </article>

        {/* 3. NOTRE PROCHAINE SÉANCE DE CINÉMA */}
        <article className="rounded-2xl bg-[#fbf8f3] border border-[#1e1d1b]/10 p-6 flex flex-col justify-between shadow-[0_14px_34px_-24px_rgba(30,29,27,0.2)]">
          <div className="mb-4">
            <h3 className="font-display text-xl sm:text-2xl text-[#1e1d1b] flex items-center gap-2">
              <Film className="w-4 h-4 text-[#d64f3b] shrink-0" />
              <span>Notre prochaine séance de cinéma</span>
            </h3>
            <p className="text-xs text-[#5f5950] mt-1.5 leading-relaxed">
              On va regarder un film tranquillement… enfin, si on arrive à nous mettre
              d&apos;accord sur le choix.
            </p>
          </div>

          <motion.div
            animate={
              movieChoice === 'elle'
                ? {
                    backgroundColor: ['#1e232c', '#12151c', '#1e232c'],
                    x: [0, -1, 1, 0],
                  }
                : { backgroundColor: '#1e232c', x: 0 }
            }
            transition={{ duration: 0.45 }}
            className="relative min-h-[144px] rounded-xl bg-[#1e232c] text-[#fbf8f3] p-4 flex flex-col items-center justify-center text-center overflow-hidden"
          >
            <AnimatePresence mode="wait">
              {movieChoice === 'idle' && (
                <motion.div
                  key="m-idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <p className="text-sm text-[#fbf8f3]/80">
                    Devant l&apos;affiche du cinéma.
                  </p>
                  <p className="text-xs text-[#fbf8f3]/45 mt-1">
                    Deux billets en main, zéro accord pour l&apos;instant.
                  </p>
                </motion.div>
              )}

              {movieChoice === 'elle' && (
                <motion.div
                  key="m-elle"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-1.5"
                >
                  <motion.div
                    animate={{ rotate: [-5, 5, -4, 4, 0] }}
                    transition={{ duration: 0.6 }}
                    className="text-2xl"
                    aria-hidden="true"
                  >
                    👻🍿
                  </motion.div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#f6e7c2]">
                    Film d&apos;horreur · Salle 4
                  </p>
                  <p className="text-sm text-[#fbf8f3]/90">
                    Moi : « Non mais ça va, j&apos;ai même pas peur. »
                  </p>
                </motion.div>
              )}

              {movieChoice === 'lui' && (
                <motion.div
                  key="m-lui"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-2"
                >
                  <p className="text-sm text-[#fbf8f3]/80">
                    Une petite comédie tranquille ?
                  </p>
                  <motion.span
                    initial={{ scale: 2.2, opacity: 0, rotate: -14 }}
                    animate={{ scale: 1, opacity: 1, rotate: -8 }}
                    className="inline-block border-2 border-[#d64f3b] text-[#f49586] px-2.5 py-0.5 text-[11px] font-bold tracking-[0.16em] uppercase"
                  >
                    VÉTO IMMÉDIAT
                  </motion.span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <div className="flex gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => handleMovie('elle')}
              className={`flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                movieChoice === 'elle'
                  ? 'bg-[#1e1d1b] text-[#fbf8f3]'
                  : 'bg-[#ece4d6] text-[#1e1d1b] hover:bg-[#1e1d1b] hover:text-[#fbf8f3]'
              }`}
            >
              Si c&apos;est toi
            </button>
            <button
              type="button"
              onClick={() => handleMovie('lui')}
              className={`flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                movieChoice === 'lui'
                  ? 'bg-[#d64f3b] text-[#fbf8f3]'
                  : 'bg-[#ece4d6] text-[#1e1d1b] hover:bg-[#d64f3b] hover:text-[#fbf8f3]'
              }`}
            >
              Si c&apos;est moi
            </button>
          </div>
        </article>

        {/* 4. LE PARC D'ATTRACTIONS (Never done together yet!) */}
        <article className="rounded-2xl bg-[#fbf8f3] border border-[#1e1d1b]/10 p-6 flex flex-col justify-between shadow-[0_14px_34px_-24px_rgba(30,29,27,0.2)]">
          <div className="mb-4">
            <h3 className="font-display text-xl sm:text-2xl text-[#1e1d1b] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#d8a23c] shrink-0" />
              <span>Le parc d&apos;attractions</span>
            </h3>
            <p className="text-xs text-[#5f5950] mt-1.5 leading-relaxed">
              Bon, ça, il faudra vraiment qu&apos;on le fasse un jour.
            </p>
          </div>

          <div className="rounded-xl bg-[#ece4d6] p-4 min-h-[144px] flex flex-col justify-between overflow-hidden">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5f5950]">
              <span>{park.label}</span>
              <span className="text-[#d64f3b]">{park.scared}</span>
            </div>

            {/* Minimal animated roller-coaster track */}
            <svg
              viewBox="0 0 280 86"
              className="w-full h-16 overflow-visible my-1"
              aria-hidden="true"
            >
              <path
                d="M 10 74 Q 55 74 96 24 Q 130 -6 172 48 Q 204 82 270 72"
                fill="none"
                stroke="#1e1d1b"
                strokeOpacity="0.22"
                strokeWidth="2.5"
                strokeDasharray="4 4"
              />
              <motion.g
                animate={{ x: cartX, y: cartY }}
                transition={{ type: 'spring', stiffness: 120, damping: 16 }}
              >
                <rect
                  x="-11"
                  y="-12"
                  width="22"
                  height="11"
                  rx="3"
                  fill="#d64f3b"
                />
                <circle cx="-6" cy="0" r="2.5" fill="#1e1d1b" />
                <circle cx="6" cy="0" r="2.5" fill="#1e1d1b" />
              </motion.g>
            </svg>

            <AnimatePresence mode="wait">
              <motion.p
                key={parkStep}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="text-xs sm:text-[13px] text-[#1e1d1b] text-center leading-snug"
              >
                {park.line}
              </motion.p>
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={handlePark}
            className="mt-4 w-full min-h-[44px] rounded-xl bg-[#d64f3b] text-[#fbf8f3] hover:bg-[#b63d2c] text-xs sm:text-sm font-medium transition-colors"
          >
            {parkStep === PARK_RIDES.length - 1
              ? 'Refaire un tour ?'
              : parkStep === 0
              ? 'Monter dans le grand huit'
              : 'Étape suivante →'}
          </button>
        </article>
      </div>

      {/* Subtle nod to walks & exploring */}
      <p className="mt-7 text-center text-xs sm:text-sm text-[#5f5950]">
        Sans oublier les grandes balades, les nouveaux endroits à découvrir et les
        moments tout simples.
      </p>

      <div className="mt-7 flex justify-center">
        <motion.button
          type="button"
          onClick={onNext}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          className="min-h-[50px] px-7 py-3 rounded-full bg-[#1e1d1b] text-[#fbf8f3] hover:bg-[#3f5a45] inline-flex items-center gap-2.5 text-sm font-medium transition-colors whitespace-nowrap"
        >
          <span>Bon, j&apos;arrête mes bêtises</span>
          <ArrowRight className="w-4 h-4" />
        </motion.button>
      </div>
    </section>
  );
}
