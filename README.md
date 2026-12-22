# Expérience 3D Immersive — Une création interactive et émotionnelle

Expérience web romantique et artistique en **Three.js + WebGL + shaders GLSL** sur mesure. Des milliers de particules lumineuses évoluent dans un espace tridimensionnel sombre et enchaînent sans coupure cinq séquences poétiques :

1. **Apparition dans l'obscurité** — Espace nocturne profond (`#020206`) et poussière d'étoiles en parallaxe.
2. **Feux d'artifice 3D** — Fusées physiques à différentes profondeurs (sphérique, saule pleureur, comète, éventail asymétrique, micro-éclatements) dont aucune particule ne disparaît.
3. **Rose 3D sculpturale** — Les braises convergent en spirales organiques pour former une véritable rose 3D (cœur en spirale d'or, 6 couronnes de pétales courbés, sépales, tige arquée, feuilles nervurées).
4. **Cœur de particules 3D** — La rose se dissout en nuage lumineux pour reconstruire un grand cœur volumétrique **exclusivement composé de particules**, traversé par un battement organique et des ondes de lumière.
5. **Message final** — Révélation typographique progressive sous le cœur battant, suivie d'un discret lien **Revoir**.

## Lancer en local

```bash
npm install
npm run dev
```

Le serveur démarre sur `http://localhost:3000`.

## Compiler et vérifier

```bash
npm run lint
npm run build
npm start
```

La compilation génère le dossier statique `dist/`, compatible avec tout hébergement statique (Render Static Sites, Vercel, Netlify, Cloudflare Pages).

## Personnaliser la narration, les textes, timings et couleurs

- Tous les **messages émotionnels des 7 moments** (délais d'apparition, disparition, style et positionnement) sont centralisés dans `src/config/narrative.config.ts`.
- Les durées globales (~34 secondes au total), la palette et le crochet audio optionnel sont dans `src/config/experience.config.ts`.

## Ajouter votre musique ultérieurement

Aucune musique commerciale n'est intégrée automatiquement :

1. Déposez votre fichier audio (ex. `musique.mp3`) dans `/public/audio/musique.mp3`.
2. Ouvrez `src/config/experience.config.ts`.
3. Remplacez `audioUrl: null` par `audioUrl: '/audio/musique.mp3'`.

Un bouton discret de sourdine apparaît alors automatiquement dans le coin supérieur droit.

## Architecture modulaire

- `src/config/narrative.config.ts` — Narration dynamique des 7 moments (textes, timings, styles, positions)
- `src/config/experience.config.ts` — Durées globales, palette, crochet audio optionnel
- `src/config/quality.config.ts` — Profils adaptatifs (`high`, `medium`, `low`, détection WebGL logiciel)
- `src/core/StateMachine.ts` — Machine à états de la narration continue
- `src/core/CameraController.ts` — Caméra cinématique amortie (mobile portrait & desktop)
- `src/core/AudioController.ts` — Gestion audio optionnelle avec fondu doux
- `src/core/Experience.ts` — Orchestrateur principal Three.js (resize, pause, context lost, dispose)
- `src/particles/ParticleShaders.ts` — Shaders GLSL (halo velouté, profondeur de champ, battement, ondes)
- `src/particles/ParticleSystem.ts` — Moteur GPU unifié et transitions spiralées sans coupure
- `src/effects/Fireworks.ts` — Physique 3D des feux d'artifice et flashes lumineux
- `src/effects/RoseGenerator.ts` — Générateur paramétrique 3D de la rose
- `src/effects/HeartGenerator.ts` — Générateur volumétrique 3D du cœur (particules uniquement)
- `src/effects/AmbientEffects.ts` — Champ d'étoiles profond en parallaxe
- `src/effects/BloomEffect.ts` — Passe `UnrealBloomPass` adaptative
- `src/interactions/PointerController.ts` — Souris et tactile (rotation 3D, parallaxe, ondes lumineuses)
- `src/ui/` — Interface minimale (`IntroOverlay`, `NarrativeOverlay`, `AudioToggle`)
