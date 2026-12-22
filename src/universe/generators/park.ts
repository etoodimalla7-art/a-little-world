import { PALETTE, pick, seededRand } from '../palette';

export interface ParkTargetPoint {
  char: string;
  color: string;
  tx: number;
  ty: number;
  scale: number;
  glow: number;
  tag: string;
  phase: number;
}

/** Smooth normalized roller coaster curve spanning left to right across the midnight sky. */
export function coasterPoint(t: number): { x: number; y: number; slope: number } {
  const x = 0.06 + t * 0.88;
  // Lift hill rise -> high summit -> dramatic plunge -> camelback -> gentle finish
  const lift = Math.exp(-Math.pow((t - 0.34) / 0.16, 2)) * 0.31;
  const camel = Math.exp(-Math.pow((t - 0.72) / 0.11, 2)) * 0.17;
  const tiny = Math.exp(-Math.pow((t - 0.9) / 0.07, 2)) * 0.06;
  const y = 0.71 - lift - camel - tiny;

  const dt = 0.004;
  const t2 = Math.min(1, t + dt);
  const lift2 = Math.exp(-Math.pow((t2 - 0.34) / 0.16, 2)) * 0.31;
  const camel2 = Math.exp(-Math.pow((t2 - 0.72) / 0.11, 2)) * 0.17;
  const tiny2 = Math.exp(-Math.pow((t2 - 0.9) / 0.07, 2)) * 0.06;
  const y2 = 0.71 - lift2 - camel2 - tiny2;
  const slope = Math.atan2(y2 - y, (t2 - t) * 0.88);
  return { x, y, slope };
}

export function buildParkLayout(aspect: number): ParkTargetPoint[] {
  const pts: ParkTargetPoint[] = [];

  // 1. Twinkling fantasy sky stars
  const starCount = aspect < 0.85 ? 40 : 64;
  for (let i = 0; i < starCount; i++) {
    pts.push({
      char: pick(['*', '+', '.', ':', 'o'], i),
      color: pick([PALETTE.ivory, PALETTE.lavenderSoft, PALETTE.goldSoft, PALETTE.turquoiseSoft], i),
      tx: 0.04 + seededRand(i * 19) * 0.92,
      ty: 0.06 + seededRand(i * 23) * 0.36,
      scale: 0.58 + seededRand(i * 11) * 0.42,
      glow: 0.7,
      tag: 'star',
      phase: seededRand(i * 31) * Math.PI * 2,
    });
  }

  // 2. Distant rotating Ferris Wheel (drawn statically in base layout, rotated live in canvas)
  const wheelCx = aspect < 0.85 ? 0.22 : 0.18;
  const wheelCy = aspect < 0.85 ? 0.52 : 0.5;
  const wr = aspect < 0.85 ? 0.11 : 0.088;
  const wry = wr * Math.min(1.85, Math.max(0.85, aspect));

  // Support A-frame legs
  for (let i = 0; i <= 10; i++) {
    const f = i / 10;
    pts.push({
      char: '/',
      color: PALETTE.lavender,
      tx: wheelCx - f * wr * 0.75,
      ty: wheelCy + f * (0.76 - wheelCy),
      scale: 0.95,
      glow: 0.35,
      tag: 'ferris-leg',
      phase: i * 0.2,
    });
    pts.push({
      char: '\\',
      color: PALETTE.lavender,
      tx: wheelCx + f * wr * 0.75,
      ty: wheelCy + f * (0.76 - wheelCy),
      scale: 0.95,
      glow: 0.35,
      tag: 'ferris-leg',
      phase: i * 0.2,
    });
  }

  // Wheel rim markers (used as live anchor by renderer!)
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    pts.push({
      char: i % 5 === 0 ? 'O' : 'o',
      color: pick([PALETTE.pink, PALETTE.turquoise, PALETTE.gold, PALETTE.lavender], i),
      tx: wheelCx + Math.cos(a) * wr,
      ty: wheelCy + Math.sin(a) * wry,
      scale: 0.92,
      glow: 0.95,
      tag: `ferris-rim:${i}`,
      phase: a,
    });
  }

  // 3. Fantasy skyline tent peaks along horizon
  const groundY = 0.76;
  const peaks = [0.09, 0.28, 0.49, 0.72, 0.87];
  peaks.forEach((px, pIdx) => {
    const ph = 0.065 + (pIdx % 2) * 0.035;
    for (let s = 0; s <= 5; s++) {
      const f = s / 5;
      pts.push({
        char: s === 0 ? '*' : '/',
        color: s === 0 ? PALETTE.gold : PALETTE.lavender,
        tx: px - f * 0.035,
        ty: groundY - ph + f * ph,
        scale: 0.85,
        glow: s === 0 ? 1.1 : 0.3,
        tag: 'skyline',
        phase: pIdx + s,
      });
      if (s > 0) {
        pts.push({
          char: '\\',
          color: PALETTE.lavender,
          tx: px + f * 0.035,
          ty: groundY - ph + f * ph,
          scale: 0.85,
          glow: 0.3,
          tag: 'skyline',
          phase: pIdx + s,
        });
      }
    }
  });

  // 4. Sweeping Roller Coaster Track + Marquee Lights + Trestle Supports
  const samples = aspect < 0.85 ? 58 : 88;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const { x, y, slope } = coasterPoint(t);
    const trackChar =
      slope < -0.22 ? '/' : slope > 0.22 ? '\\' : '=';
    const color =
      i % 6 === 0
        ? PALETTE.gold
        : i % 3 === 0
        ? PALETTE.pink
        : PALETTE.turquoise;

    // Upper rail
    pts.push({
      char: trackChar,
      color,
      tx: x,
      ty: y,
      scale: 1.05,
      glow: i % 6 === 0 ? 1.25 : 0.65,
      tag: 'track',
      phase: t * Math.PI * 6,
    });
    // Lower rail shadow
    pts.push({
      char: '-',
      color: PALETTE.lavender,
      tx: x,
      ty: y + 0.019,
      scale: 0.82,
      glow: 0.3,
      tag: 'track-low',
      phase: t * Math.PI * 4,
    });

    // Vertical wooden/steel trestle support columns down to ground
    if (i % 6 === 0 && i > 0 && i < samples) {
      const colSteps = Math.max(2, Math.floor((groundY - y) / 0.042));
      for (let c = 1; c < colSteps; c++) {
        pts.push({
          char: c % 2 === 0 ? '|' : ':',
          color: c % 2 === 0 ? PALETTE.lavender : PALETTE.pinkSoft,
          tx: x,
          ty: y + (c / colSteps) * (groundY - y),
          scale: 0.78,
          glow: 0.18,
          tag: 'trestle',
          phase: t + c,
        });
      }
    }
  }

  // 5. Ground promenade string
  const groundCols = aspect < 0.85 ? 40 : 68;
  for (let i = 0; i <= groundCols; i++) {
    pts.push({
      char: i % 5 === 0 ? 'o' : '_',
      color: i % 5 === 0 ? PALETTE.gold : PALETTE.turquoiseSoft,
      tx: 0.04 + (i / groundCols) * 0.92,
      ty: groundY,
      scale: 0.88,
      glow: i % 5 === 0 ? 0.9 : 0.2,
      tag: 'ground',
      phase: i * 0.3,
    });
  }

  return pts;
}
