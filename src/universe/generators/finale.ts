import { PALETTE, pick, seededRand } from '../palette';

export interface FinaleTargetPoint {
  char: string;
  color: string;
  tx: number;
  ty: number;
  scale: number;
  glow: number;
  tag: string;
  phase: number;
}

/**
 * Generates a luminous layered ASCII Heart Constellation for the final affectionate moment.
 */
export function buildFinaleHeartLayout(
  aspect: number,
  warmBoost = false,
): FinaleTargetPoint[] {
  const pts: FinaleTargetPoint[] = [];
  const aspectScale = Math.min(1.85, Math.max(0.85, aspect));
  const cx = 0.5;
  const cy = aspect < 0.85 ? 0.36 : 0.37;
  const rx = aspect < 0.85 ? 0.22 : 0.13;
  const ry = rx * aspectScale * 0.86;

  // Multi-ring parametric heart
  const rings = warmBoost ? 4 : 3;
  for (let r = 1; r <= rings; r++) {
    const frac = r / rings;
    const count = 24 + r * 14;
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );

      const px = cx + (hx / 16) * rx * frac;
      const py = cy + (hy / 16) * ry * frac;

      const isOuter = r === rings;
      const color = warmBoost
        ? pick([PALETTE.pink, PALETTE.gold, PALETTE.coral, PALETTE.ivory], i + r)
        : isOuter
        ? pick([PALETTE.pink, PALETTE.coral, PALETTE.lavenderSoft], i)
        : r === 2
        ? PALETTE.pinkSoft
        : PALETTE.goldSoft;

      pts.push({
        char: isOuter
          ? pick(['@', '#', '*', 'o'], i + r)
          : pick(['+', '*', 'o', '.'], i + r),
        color,
        tx: px,
        ty: py,
        scale: isOuter ? 1.05 : 0.84,
        glow: warmBoost ? 1.35 : isOuter ? 1.05 : 0.7,
        tag: 'heart',
        phase: t + r * 0.5,
      });
    }
  }

  // Radiant inner center glyph
  pts.push({
    char: '@',
    color: PALETTE.ivory,
    tx: cx,
    ty: cy + ry * 0.08,
    scale: 1.3,
    glow: 1.6,
    tag: 'heart-core',
    phase: 0,
  });

  // Gentle orbiting stardust halo
  const haloCount = aspect < 0.85 ? 34 : 52;
  for (let i = 0; i < haloCount; i++) {
    const a = (i / haloCount) * Math.PI * 2;
    const rad = 1.25 + seededRand(i * 19) * 1.1;
    pts.push({
      char: pick(['*', '+', '.', ':', 'o'], i),
      color: pick([PALETTE.pinkSoft, PALETTE.lavenderSoft, PALETTE.goldSoft, PALETTE.turquoiseSoft], i),
      tx: cx + Math.cos(a) * rx * rad,
      ty: cy + Math.sin(a) * ry * rad,
      scale: 0.65 + seededRand(i * 13) * 0.38,
      glow: 0.75,
      tag: 'halo',
      phase: seededRand(i * 29) * Math.PI * 2,
    });
  }

  return pts;
}
