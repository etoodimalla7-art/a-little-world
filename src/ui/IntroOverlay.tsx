import { experienceConfig } from '../config/experience.config';

interface IntroOverlayProps {
  visible: boolean;
  onStart: () => void;
}

export function IntroOverlay({ visible, onStart }: IntroOverlayProps) {
  if (!visible) return null;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={experienceConfig.copy.introAction}
      onClick={onStart}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onStart();
        }
      }}
      className="fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center select-none cursor-pointer transition-opacity duration-1000 focus:outline-none"
    >
      <p className="font-serif-editorial text-[clamp(1.25rem,3.6vw,1.9rem)] font-light tracking-[0.06em] text-[#f7efe6]/85 text-shadow-night mb-9">
        {experienceConfig.copy.introHint}
      </p>

      <span className="group inline-flex flex-col items-center gap-2 text-[0.78rem] uppercase tracking-[0.34em] text-[#f7ddb0]/90 transition-all duration-500 hover:text-[#fff6ea]">
        <span>{experienceConfig.copy.introAction}</span>
        <span className="block h-px w-12 bg-[#f7ddb0]/55 transition-all duration-500 group-hover:w-20 group-hover:bg-[#fff6ea]/90" />
      </span>
    </div>
  );
}
