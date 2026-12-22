import { Volume2, VolumeX } from 'lucide-react';

interface AudioToggleProps {
  visible: boolean;
  muted: boolean;
  onToggle: () => void;
}

export function AudioToggle({ visible, muted, onToggle }: AudioToggleProps) {
  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={muted ? 'Activer la musique' : 'Couper la musique'}
      className="fixed top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-30 p-2.5 text-[#f7ddb0]/75 hover:text-[#fff6ea] transition-colors duration-300 focus:outline-none"
    >
      {muted ? <VolumeX className="h-4 w-4" strokeWidth={1.6} /> : <Volume2 className="h-4 w-4" strokeWidth={1.6} />}
    </button>
  );
}
