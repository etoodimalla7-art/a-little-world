/**
 * CONFIGURATION WHATSAPP — UN SEUL ENDROIT À MODIFIER
 *
 * Remplacez `phoneNumber` par votre numéro au format international,
 * SANS le "+", SANS espaces, SANS tirets ni zéros superflus.
 * Exemples :
 * - France : '33612345678'
 * - Belgique : '32470123456'
 * - Suisse : '41791234567'
 * - Canada : '15141234567'
 * - Maroc : '212612345678'
 */
export const WHATSAPP_CONFIG = {
  phoneNumber: '237683771808',
  defaultEmptyReaction: "j'avoue que j'ai souri devant mon écran",
} as const;

export function buildReactionMessage(rawResponse: string): string {
  const cleaned = rawResponse.trim();
  const body = cleaned.length > 0 ? cleaned : WHATSAPP_CONFIG.defaultEmptyReaction;
  return `J'ai regardé ton petit site et voici ce que j'en ai pensé : ${body} 😂`;
}

export function buildWhatsAppUrl(rawResponse: string): string {
  const sanitizedPhone = WHATSAPP_CONFIG.phoneNumber.replace(/\D/g, '');
  const message = buildReactionMessage(rawResponse);
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(message)}`;
}
