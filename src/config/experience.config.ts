export type ExperiencePhase =
  | 'IDLE'
  | 'INTRO'
  | 'FIREWORKS'
  | 'GATHERING'
  | 'ROSE'
  | 'TRANSITION'
  | 'HEART'
  | 'MESSAGE';

export interface ExperienceConfig {
  /**
   * Chemin optionnel vers un fichier audio local (ex: '/audio/musique.mp3').
   * Laissez à `null` tant qu'aucune musique n'a été déposée dans `/public/audio/`.
   */
  audioUrl: string | null;
  audioDefaultVolume: number;

  /** Couleur de fond cosmique profonde */
  backgroundColor: string;

  /** Durées (en secondes) de chaque séquence — rythme total indicatif ~34s */
  timings: {
    introDuration: number;
    fireworksDuration: number;
    gatheringDuration: number;
    roseHoldDuration: number;
    transitionDuration: number;
    heartHoldDuration: number;
    /** Délai entre chaque paragraphe du message final (en ms) */
    messageParagraphDelayMs: number;
    /** Vitesse d'apparition progressive des caractères/mots */
    messageRevealCharMs: number;
    /** Délai avant la dernière ligne séparée (en ms) */
    messageFinalLineDelayMs: number;
  };

  /** Textes de l'interface (la narration complète est dans src/config/narrative.config.ts) */
  copy: {
    introHint: string;
    introAction: string;
    exploreHint: string;
    replayLabel: string;
    webglFallbackTitle: string;
    webglFallbackText: string;
    paragraphs: string[];
    finalLine: string;
  };

  /** Palette raffinée et lumineuse */
  palette: {
    goldChampagne: string;
    goldAntique: string;
    ivoryWarm: string;
    copperSoft: string;
    roseLight: string;
    roseVelvet: string;
    crimsonDeep: string;
    blushPearl: string;
    emeraldDust: string;
  };
}

export const experienceConfig: ExperienceConfig = {
  // Audio volontairement désactivé par défaut.
  // Pour ajouter votre musique plus tard :
  // 1. Placez votre fichier (MP3/OGG/M4A) dans /public/audio/
  // 2. Remplacez `null` ci-dessous par '/audio/nom-du-fichier.mp3'
  audioUrl: '/assets/aistudio/Billy_Raffoul_-_Acoustic__Official_Video__-_BillyRaffoulVEVO_4014c047.mp3',
  audioDefaultVolume: 0.55,

  backgroundColor: '#020206',

  timings: {
    introDuration: 2.9,
    fireworksDuration: 5.6,
    gatheringDuration: 3.8,
    roseHoldDuration: 4.8,
    transitionDuration: 3.8,
    heartHoldDuration: 5.4,
    messageParagraphDelayMs: 650,
    messageRevealCharMs: 22,
    messageFinalLineDelayMs: 1100,
  },

  copy: {
    introHint: 'Une petite lumière dans la nuit',
    introAction: 'Commencer',
    exploreHint: 'Glisser pour explorer en 3D',
    replayLabel: 'Revoir',
    webglFallbackTitle: 'Affichage 3D indisponible',
    webglFallbackText:
      'Votre navigateur ne prend pas en charge WebGL pour le moment. Essayez avec une version récente de Chrome, Safari ou Firefox.',
    paragraphs: [
      '« Si je pouvais transformer chaque petite pensée que j’ai pour toi en une lumière, je crois que ce ciel ne connaîtrait jamais la nuit.',
      'Même à distance, tu arrives à rendre certains de mes jours plus beaux.',
      'Et parmi toutes les choses que j’aimerais encore découvrir dans la vie, il y a surtout tous ces petits moments que je n’ai pas encore eu la chance de vivre avec toi.',
      'Je ne sais pas toujours trouver les mots parfaits… alors j’ai essayé de te créer quelque chose qui puisse en dire un peu plus. »',
    ],
    finalLine:
      '« J’aurais aimé voir ton sourire au moment où tu as découvert tout ça. »',
  },

  palette: {
    goldChampagne: '#f7ddb0',
    goldAntique: '#e7b56a',
    ivoryWarm: '#fff6ea',
    copperSoft: '#e59469',
    roseLight: '#f6a4bc',
    roseVelvet: '#db4b73',
    crimsonDeep: '#9e1c42',
    blushPearl: '#ffd4e0',
    emeraldDust: '#6ea88c',
  },
};
