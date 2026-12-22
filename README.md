# OUR LITTLE UNIVERSE — Une histoire d'amour racontée en 3D

Expérience web interactive, cinématographique et émotionnelle propulsée par **Three.js, WebGL et shaders GLSL** sur mesure. Un même moteur central de particules orchestre **15 scènes continues** à navigation strictement manuelle (bouton discret **« Continuer »** affiché uniquement après la révélation complète du message) :

1. **Introduction** — Particules lumineuses dans un ciel nocturne profond (`#020206`).
2. **Feux d’artifice 3D** — Salves physiques en boucle douce à différentes profondeurs dont toutes les braises sont réutilisées.
3. **Rose 3D sculpturale** — Pétales courbés superposés, cœur en spirale, sépales, tige et feuilles.
4. **Montagnes russes 3D** — Doubles rails tubulaires, traverses, piliers porteurs et wagon lumineux animé.
5. **Grande roue 3D** — Structure circulaire en rotation GPU à l’intérieur de supports fixes en A, 14 cabines dont 2 mises en lumière.
6. **Constellation** — Deux étoiles lointaines reliées par un arc lumineux traversé d’impulsions.
7. **Promenade à deux** — Deux silhouettes 3D côte à côte se tenant la main sur une allée étoilée.
8. **Dîner à deux** — Table nappée, chaises courbées, verres à pied, assiettes et bougie centrale scintillante.
9. **Cinéma** — Projecteur rétro, double bobine, faisceau volumétrique, écran incurvé et fauteuils en silhouette.
10. **Deux mains qui se rejoignent** — Géométries anatomiques glissant l’une vers l’autre jusqu’au contact lumineux.
11. **Papillon lumineux** — Ailes nervurées battant symétriquement sur GPU avec traînée scintillante.
12. **Symbole infini** — Lemniscate 3D tressée parcourue d’ondes lumineuses continues.
13. **Avion 3D** — Fuselage, ailes en flèche, winglets, réacteurs, feux de navigation et trajectoire courbe reliant deux points.
14. **Billet d’attraction 3D** — Encoches perforées, cadre doré et typographie gravée lisible : *ADMIT TWO — OUR NEXT ADVENTURE*.
15. **Cœur de particules 3D & message final** — Volume exclusivement composé de particules traversées par un battement organique, message final progressif et discret lien **Revoir l’histoire**.

## Lancer en local

```bash
npm install
npm run dev
```

## Compiler et déployer

```bash
npm run lint
npm run build
npm start
```

Compatible avec tout hébergement statique (`dist/`) ou Node.js (`server.js`).

## Personnalisation

- **Narration & messages** : `src/config/narrative.config.ts`
- **Durées, palette & audio** : `src/config/experience.config.ts`
- **Profils de qualité GPU/mobile** : `src/config/quality.config.ts`
- **Scènes 3D modulaires** : `src/scenes/` (`TicketScene.ts`, `RollerCoasterScene.ts`, `FerrisWheelScene.ts`, `ConstellationScene.ts`, `WalkScene.ts`, `DinnerScene.ts`, `CinemaScene.ts`, `HandsScene.ts`, `ButterflyScene.ts`, `InfinityScene.ts`, `AirplaneScene.ts`) + `src/effects/` (`RoseGenerator.ts`, `HeartGenerator.ts`, `Fireworks.ts`)
