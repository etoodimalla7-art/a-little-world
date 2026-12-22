import type { ExperiencePhase } from './experience.config';

export type NarrativePosition = 'center' | 'bottom';
export type NarrativeEnter = 'soft-fade' | 'fade-rise' | 'gentle-drift';

export interface NarrativePart {
  text: string;
  /** Instant d'apparition (en secondes) après le début de la scène */
  appearAt: number;
  italic?: boolean;
  tone?: 'ivory' | 'warm-gold';
}

export interface NarrativeMoment {
  phase: ExperiencePhase;
  position: NarrativePosition;
  enter: NarrativeEnter;
  /** Instant où l'intégralité du message est lisible et « Continuer » peut apparaître */
  continueReadyAt: number;
  parts: NarrativePart[];
}

/**
 * Narration complète d'OUR LITTLE UNIVERSE — 15 scènes à navigation manuelle.
 * Aucun message ne disparaît automatiquement : chaque scène reste affichée
 * jusqu'à ce que la destinataire appuie sur « Continuer ».
 */
export const narrativeByPhase: Partial<Record<ExperiencePhase, NarrativeMoment>> = {
  INTRO: {
    phase: 'INTRO',
    position: 'center',
    enter: 'soft-fade',
    continueReadyAt: 2.0,
    parts: [
      {
        text: 'J’aurais aimé trouver une façon un peu différente de te rappeler à quel point tu comptes pour moi…',
        appearAt: 0.25,
        tone: 'ivory',
      },
    ],
  },

  FIREWORKS: {
    phase: 'FIREWORKS',
    position: 'bottom',
    enter: 'fade-rise',
    continueReadyAt: 3.4,
    parts: [
      {
        text: 'Si toutes les pensées que j’ai pour toi pouvaient devenir des lumières,',
        appearAt: 0.55,
        tone: 'ivory',
      },
      {
        text: 'je crois que même la nuit ne serait jamais assez sombre pour toutes les contenir.',
        appearAt: 2.05,
        italic: true,
        tone: 'warm-gold',
      },
    ],
  },

  ROSE: {
    phase: 'ROSE',
    position: 'bottom',
    enter: 'gentle-drift',
    continueReadyAt: 2.8,
    parts: [
      {
        text: 'Parce que même à distance, tu as cette façon particulière de rendre mes journées plus belles.',
        appearAt: 1.35,
        tone: 'ivory',
      },
    ],
  },

  ROLLERCOASTER: {
    phase: 'ROLLERCOASTER',
    position: 'bottom',
    enter: 'fade-rise',
    continueReadyAt: 4.1,
    parts: [
      {
        text: 'Je n’ai pas oublié les montagnes russes dont on a parlé. Je veux vivre ça avec toi, entendre tes cris, rire de tes réactions et surtout partager ce souvenir avec toi.',
        appearAt: 1.2,
        tone: 'ivory',
      },
      {
        text: 'Cette aventure-là, on doit se la réserver. ❤️',
        appearAt: 2.85,
        italic: true,
        tone: 'warm-gold',
      },
    ],
  },

  FERRIS_WHEEL: {
    phase: 'FERRIS_WHEEL',
    position: 'bottom',
    enter: 'gentle-drift',
    continueReadyAt: 3.1,
    parts: [
      {
        text: 'Et puis il y a toutes ces choses que je veux encore découvrir avec toi. Parfois, je me dis que les plus beaux souvenirs ne seront pas forcément les plus extraordinaires… mais simplement ceux qu’on aura vécus ensemble.',
        appearAt: 1.25,
        tone: 'ivory',
      },
    ],
  },

  CONSTELLATION: {
    phase: 'CONSTELLATION',
    position: 'bottom',
    enter: 'fade-rise',
    continueReadyAt: 3.0,
    parts: [
      {
        text: 'Il y a des kilomètres entre nous, mais tu n’as jamais été loin de mes pensées. Et même lorsque je ne peux pas être près de toi, je trouve toujours une raison de penser à nous.',
        appearAt: 1.2,
        tone: 'ivory',
      },
    ],
  },

  WALK: {
    phase: 'WALK',
    position: 'bottom',
    enter: 'gentle-drift',
    continueReadyAt: 3.0,
    parts: [
      {
        text: 'J’attends aussi ces petites promenades sans destination précise, ces conversations qui n’en finissent pas et ces moments où je pourrai simplement marcher près de toi.',
        appearAt: 1.2,
        tone: 'ivory',
      },
    ],
  },

  DINNER: {
    phase: 'DINNER',
    position: 'bottom',
    enter: 'fade-rise',
    continueReadyAt: 3.0,
    parts: [
      {
        text: 'Il nous reste tellement de restaurants à découvrir, de plats à goûter et de petites aventures culinaires à partager. Je veux encore être ton partenaire de dégustation préféré.',
        appearAt: 1.2,
        tone: 'ivory',
      },
    ],
  },

  CINEMA: {
    phase: 'CINEMA',
    position: 'bottom',
    enter: 'gentle-drift',
    continueReadyAt: 3.0,
    parts: [
      {
        text: 'Et je n’ai pas oublié nos prochaines séances de cinéma. Même si tu choisis encore un film d’horreur qui va me faire sursauter, je veux être là pour le regarder avec toi.',
        appearAt: 1.2,
        tone: 'ivory',
      },
    ],
  },

  HANDS: {
    phase: 'HANDS',
    position: 'bottom',
    enter: 'fade-rise',
    continueReadyAt: 4.1,
    parts: [
      {
        text: 'Parmi toutes les choses que j’attends, il y en a une qui me tient particulièrement à cœur : pouvoir enfin te prendre la main sans qu’un écran nous sépare.',
        appearAt: 1.3,
        tone: 'warm-gold',
      },
    ],
  },

  BUTTERFLY: {
    phase: 'BUTTERFLY',
    position: 'bottom',
    enter: 'gentle-drift',
    continueReadyAt: 3.0,
    parts: [
      {
        text: 'J’espère qu’on continuera à se surprendre, à rire pour rien, à se faire de petites attentions et à ne jamais oublier de prendre soin de ce qu’on construit.',
        appearAt: 1.2,
        tone: 'ivory',
      },
    ],
  },

  INFINITY: {
    phase: 'INFINITY',
    position: 'bottom',
    enter: 'fade-rise',
    continueReadyAt: 3.0,
    parts: [
      {
        text: 'Je ne sais pas combien de souvenirs nous attendent encore, ni toutes les aventures que la vie nous réserve. Mais j’ai envie d’en écrire beaucoup avec toi.',
        appearAt: 1.2,
        tone: 'ivory',
      },
    ],
  },

  AIRPLANE: {
    phase: 'AIRPLANE',
    position: 'bottom',
    enter: 'gentle-drift',
    continueReadyAt: 3.1,
    parts: [
      {
        text: 'Un jour, j’aimerais que tous ces kilomètres ne soient plus qu’un souvenir. Ne plus compter les jours avant de se retrouver, mais simplement profiter du temps qu’on aura enfin ensemble.',
        appearAt: 1.2,
        tone: 'ivory',
      },
    ],
  },

  TICKET: {
    phase: 'TICKET',
    position: 'bottom',
    enter: 'fade-rise',
    continueReadyAt: 3.0,
    parts: [
      {
        text: 'J’ai encore quelques aventures à vivre avec toi… et je n’ai pas l’intention de laisser nos projets prendre la poussière.',
        appearAt: 1.25,
        tone: 'ivory',
      },
    ],
  },

  HEART: {
    phase: 'HEART',
    position: 'bottom',
    enter: 'fade-rise',
    continueReadyAt: 9.2,
    parts: [
      {
        text: 'Je ne veux pas seulement te parler de tout ce qu’on pourrait faire ensemble. Je veux qu’un jour, on puisse regarder en arrière et se dire qu’on a réellement vécu toutes ces choses.',
        appearAt: 1.35,
        tone: 'ivory',
      },
      {
        text: 'En attendant tous ces beaux moments, je voulais simplement créer quelque chose qui te rappelle à quel point tu es importante pour moi.',
        appearAt: 3.7,
        tone: 'ivory',
      },
      {
        text: 'J’espère que cette petite création t’aura fait sourire.',
        appearAt: 6.0,
        tone: 'ivory',
      },
      {
        text: 'Je t’aime. ❤️',
        appearAt: 7.75,
        italic: true,
        tone: 'warm-gold',
      },
    ],
  },
};
