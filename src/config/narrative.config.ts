import type { ExperiencePhase } from './experience.config';

export type NarrativePosition = 'center' | 'top' | 'lower-third' | 'bottom';
export type NarrativeEnter = 'soft-fade' | 'fade-rise' | 'gentle-drift';
export type NarrativeExit = 'soft-fade' | 'fade-up';

export interface NarrativePart {
  text: string;
  /** Décalage d'apparition depuis le début de la phase (en secondes) */
  appearAt: number;
  /** Instant de début de disparition (optionnel, en secondes) */
  hideAt?: number;
  /** Style éditorial */
  italic?: boolean;
  tone?: 'ivory' | 'warm-gold';
}

export interface NarrativeMoment {
  id:
    | 'intro'
    | 'fireworks'
    | 'rose'
    | 'roseDetail'
    | 'transformation'
    | 'heart'
    | 'finale';
  phase: ExperiencePhase;
  /** Durée indicative totale du moment (en ms) */
  duration: number;
  position: NarrativePosition;
  enter: NarrativeEnter;
  exit: NarrativeExit;
  /** Texte unique ou plusieurs fragments synchronisés avec l'animation */
  parts: NarrativePart[];
}

/**
 * Configuration centralisée de toute la narration émotionnelle.
 * Modifiez librement les textes, les délais d'apparition et les positions ici
 * sans toucher au moteur graphique Three.js ni aux animations de particules.
 */
export const narrative: Record<NarrativeMoment['id'], NarrativeMoment> = {
  intro: {
    id: 'intro',
    phase: 'INTRO',
    duration: 2900,
    position: 'center',
    enter: 'soft-fade',
    exit: 'fade-up',
    parts: [
      {
        text: 'J’aurais aimé trouver une façon un peu différente de te dire à quel point tu comptes pour moi…',
        appearAt: 0.15,
        hideAt: 2.35,
        tone: 'ivory',
      },
    ],
  },

  fireworks: {
    id: 'fireworks',
    phase: 'FIREWORKS',
    duration: 5600,
    position: 'bottom',
    enter: 'fade-rise',
    exit: 'soft-fade',
    parts: [
      {
        text: 'Si toutes les pensées que j’ai pour toi pouvaient devenir des lumières,',
        appearAt: 0.45,
        hideAt: 5.05,
        tone: 'ivory',
      },
      {
        text: 'le ciel serait magnifique… même en pleine nuit.',
        appearAt: 2.35,
        hideAt: 5.15,
        italic: true,
        tone: 'warm-gold',
      },
    ],
  },

  rose: {
    id: 'rose',
    phase: 'GATHERING',
    duration: 3800,
    position: 'bottom',
    enter: 'fade-rise',
    exit: 'fade-up',
    parts: [
      {
        text: 'Parce que même à distance, tu as cette façon de rendre mes journées plus belles.',
        appearAt: 0.35,
        hideAt: 3.35,
        tone: 'ivory',
      },
    ],
  },

  roseDetail: {
    id: 'roseDetail',
    phase: 'ROSE',
    duration: 4800,
    position: 'bottom',
    enter: 'gentle-drift',
    exit: 'soft-fade',
    parts: [
      {
        text: 'Si je pouvais t’offrir quelque chose à la hauteur de ce que tu représentes pour moi, je crois que même une rose ne suffirait pas.',
        appearAt: 0.4,
        hideAt: 4.35,
        tone: 'ivory',
      },
    ],
  },

  transformation: {
    id: 'transformation',
    phase: 'TRANSITION',
    duration: 3800,
    position: 'bottom',
    enter: 'fade-rise',
    exit: 'fade-up',
    parts: [
      {
        text: 'Et derrière toutes ces petites lumières, il y a simplement un cœur qui a énormément de place pour toi.',
        appearAt: 0.35,
        hideAt: 3.35,
        tone: 'ivory',
      },
    ],
  },

  heart: {
    id: 'heart',
    phase: 'HEART',
    duration: 5400,
    position: 'bottom',
    enter: 'gentle-drift',
    exit: 'soft-fade',
    parts: [
      {
        text: 'La distance nous sépare parfois, mais elle ne change pas la place que tu occupes dans ma vie.',
        appearAt: 0.4,
        hideAt: 4.95,
        tone: 'ivory',
      },
    ],
  },

  finale: {
    id: 'finale',
    phase: 'MESSAGE',
    duration: 9000,
    position: 'bottom',
    enter: 'fade-rise',
    exit: 'soft-fade',
    parts: [
      {
        text: 'Je ne sais pas si cette petite création arrivera à te montrer tout ce que je ressens… mais j’espère au moins qu’elle te fera sourire.',
        appearAt: 0.35,
        tone: 'ivory',
      },
      {
        text: 'J’aurais tellement aimé être près de toi pour voir ce sourire au moment où tu découvres tout ça.',
        appearAt: 2.95,
        tone: 'ivory',
      },
      {
        text: 'Je t’aime. ❤️',
        appearAt: 5.75,
        italic: true,
        tone: 'warm-gold',
      },
    ],
  },
};

export const narrativeByPhase: Partial<Record<ExperiencePhase, NarrativeMoment>> = {
  INTRO: narrative.intro,
  FIREWORKS: narrative.fireworks,
  GATHERING: narrative.rose,
  ROSE: narrative.roseDetail,
  TRANSITION: narrative.transformation,
  HEART: narrative.heart,
  MESSAGE: narrative.finale,
};
