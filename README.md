# A Little Moment — The Next One

Une petite expérience web interactive en français, drôle, spontanée et personnelle.

## Configuration WhatsApp

Pour recevoir sa réaction directement dans votre conversation WhatsApp, modifiez **uniquement** `phoneNumber` dans [`src/config/whatsapp.ts`](src/config/whatsapp.ts) au format international (chiffres uniquement, sans `+`, sans espaces ni tirets) :

```ts
export const WHATSAPP_CONFIG = {
  phoneNumber: '33612345678',
  defaultEmptyReaction: "j'avoue que j'ai souri devant mon écran",
} as const;
```

## Développement & Build

```bash
npm install
npm run dev      # Serveur local sur le port 3000
npm run lint     # Vérification TypeScript + serveur
npm run build    # Build de production dans dist/
npm start        # Sert dist/ sur le port 3000
```

## Audio

La musique d'ambiance et les petits effets sonores sont générés directement dans le navigateur via Web Audio API (aucun fichier externe ni musique protégée). Le son démarre uniquement après la première interaction.
