import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'framer-motion';

interface TopBarProps {
  currentScene: number;
  totalScenes: number;
  isMuted: boolean;
  audioStarted: boolean;
  isSincere: boolean;
  onBack: () => void;
  onToggleMute: () => void;
}

const SCENE_LABELS = [
  'Bon...',
  'Accusations',
  'À faire ensemble',
  'Sérieusement',
  'Dernier truc',
  'Ton avis',
];

export function TopBar({
  currentScene,
  totalScenes,
  isMuted,
  audioStarted,
  isSincere,
  onBack,
  onToggleMute,
}: TopBarProps) {
  const progress = (currentScene + 1) / totalScenes;

  return (
    <>
      <div className="fixed top-0 left-0 right-0 h-[3px] z-50 bg-black/[0.06] pointer-events-none">
        <motion.div
          className="h-full origin-left"
          initial={false}
          animate={{
            scaleX: progress,
            backgroundColor: isSincere ? '#3f5a45' : '#d64f3b',
          }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <header className="fixed top-0 left-0 right-0 z-40 px-4 sm:px-8 pt-3.5 pb-3 flex items-center justify-between gap-4 bg-gradient-to-b from-[#f6f1e7]/92 via-[#f6f1e7]/70 to-transparent pointer-events-none">
        <div className="flex items-center gap-3 pointer-events-auto">
          <span className="font-display text-lg font-medium tracking-tight text-[#1e1d1b] whitespace-nowrap">
            A Little Moment
          </span>
          <span className="hidden sm:inline text-xs text-[#5f5950]/70 whitespace-nowrap">
            · {SCENE_LABELS[currentScene]}
          </span>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {currentScene > 0 && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Revenir à la scène précédente"
              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#5f5950] hover:text-[#1e1d1b] transition-colors whitespace-nowrap rounded-lg hover:bg-black/[0.04]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
            className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#1e1d1b] bg-[#fbf8f3]/85 border border-[#1e1d1b]/10 rounded-full hover:bg-[#fbf8f3] transition-colors whitespace-nowrap"
          >
            {isMuted || !audioStarted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#5f5950]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#d64f3b]" />
            )}
            <span className="hidden sm:inline">
              {!audioStarted ? 'Son' : isMuted ? 'Coupé' : 'Son actif'}
            </span>
          </button>
        </div>
      </header>
    </>
  );
}
