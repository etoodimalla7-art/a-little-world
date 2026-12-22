# Ajouter votre musique plus tard

Cette expérience fonctionne parfaitement sans audio. Aucune musique commerciale n'est intégrée automatiquement.

Pour ajouter votre propre fichier audio ultérieurement :

1. Déposez votre fichier audio (ex. `musique.mp3`) dans ce dossier : `/public/audio/musique.mp3`.
2. Ouvrez `/src/config/experience.config.ts`.
3. Remplacez `audioUrl: null` par `audioUrl: '/audio/musique.mp3'`.
4. Ajustez si besoin `audioDefaultVolume` (entre `0` et `1`).

Un discret bouton son/silence apparaîtra automatiquement dans le coin supérieur droit une fois la musique configurée, et la lecture démarrera en fondu doux lors du premier geste de l'utilisateur.
