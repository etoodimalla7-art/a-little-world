export type ExperiencePhase =
  | 'IDLE'
  | 'INTRO'
  | 'FIREWORKS'
  | 'ROSE'
  | 'ROLLERCOASTER'
  | 'FERRIS_WHEEL'
  | 'CONSTELLATION'
  | 'WALK'
  | 'DINNER'
  | 'CINEMA'
  | 'HANDS'
  | 'BUTTERFLY'
  | 'INFINITY'
  | 'AIRPLANE'
  | 'TICKET'
  | 'HEART';

export interface ExperienceConfig {
  /** Piste audio configurée par le propriétaire (en boucle). Mettez `null` pour désactiver. */
  audioUrl: string | null;
  audioDefaultVolume: number;

  /** Couleur de fond cosmique profonde */
  backgroundColor: string;

  /** Textes UI minimalistes */
  copy: {
    introHint: string;
    introAction: string;
    continueLabel: string;
    exploreHint: string;
    replayLabel: string;
    webglFallbackTitle: string;
    webglFallbackText: string;
  };
}

export const experienceConfig: ExperienceConfig = {
  // Piste choisie par le propriétaire (conservée intacte)
  audioUrl: '/assets/aistudio/Tayc___fally_ipupa..._fait_de_moi_un_homme_cc6d5aba.mp3',
  audioDefaultVolume: 0.55,

  backgroundColor: '#020206',

  copy: {
    introHint: 'Our Little Universe',
    introAction: 'Commencer',
    continueLabel: 'Continuer',
    exploreHint: 'Glisser pour explorer en 3D',
    replayLabel: 'Revoir l’histoire',
    webglFallbackTitle: 'Affichage 3D indisponible',
    webglFallbackText:
      'Votre navigateur ne prend pas en charge WebGL pour le moment. Essayez avec une version récente de Chrome, Safari ou Firefox.',
  },
};

/**
 * Ordre exact des 15 scènes interactives (aucune transition automatique).
 */
export const SEQUENCE_ORDER: ReadonlyArray<Exclude<ExperiencePhase, 'IDLE'>> = [
  'INTRO',
  'FIREWORKS',
  'ROSE',
  'ROLLERCOASTER',
  'FERRIS_WHEEL',
  'CONSTELLATION',
  'WALK',
  'DINNER',
  'CINEMA',
  'HANDS',
  'BUTTERFLY',
  'INFINITY',
  'AIRPLANE',
  'TICKET',
  'HEART',
];
