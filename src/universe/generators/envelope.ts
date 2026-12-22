import { AsciiNode } from '../types';
import { PALETTE, pick, seededRand } from '../palette';

export interface EnvelopeTargetPoint {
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
 * Generates a luminous ASCII secret envelope centered in the viewport.
 * `openFactor` (0 = sealed, 1 = flap lifted open & glowing letter peeking out).
 */
export function buildEnvelopeLayout(
  aspect: number,
  openFactor = 0,
): EnvelopeTargetPoint[] {
  const pts: EnvelopeTargetPoint[] = [];
  const cx = 0.5;
  const cy = 0.48;

  // Keep proportions balanced across mobile portrait & wide desktop
  const halfW = aspect < 0.85 ? 0.34 : aspect < 1.3 ? 0.24 : 0.175;
  const halfH = halfW * 0.62 * (aspect > 0 ? Math.min(1.85, Math.max(0.75, aspect)) : 1);
  const h = Math.min(0.22, Math.max(0.11, halfH));

  const cols = aspect < 0.85 ? 36 : 44;
  const rows = 18;
  let seed = 1;

  // 1. Subtle glowing inner letter card sliding upward when opening
  const letterLift = openFactor * h * 0.92;
  for (let r = 0; r < 10; r++) {
    const v = r / 9;
    for (let c = 0; c < 26; c++) {
      const u = c / 25;
      const isEdge = r === 0 || r === 9 || c === 0 || c === 25;
      const isLine = !isEdge && (r === 2 || r === 4 || r === 6) && c > 3 && c < 22 && c % 2 === 0;
      if (!isEdge && !isLine && !(r === 3 && c === 13)) continue;

      const x = cx + (u - 0.5) * halfW * 1.56;
      const y = cy + (v - 0.5) * h * 1.3 - letterLift;
      const char = isEdge
        ? r === 0 || r === 9
          ? '-'
          : '|'
        : r === 3 && c === 13
        ? '@'
        : pick(['~', '=', '-', '.'], seed++);
      pts.push({
        char,
        color: r === 3 && c === 13 ? PALETTE.pink : PALETTE.goldSoft,
        tx: x,
        ty: y,
        scale: r === 3 && c === 13 ? 1.15 : 0.92,
        glow: openFactor > 0.15 ? 0.9 : 0.25,
        tag: 'letter',
        phase: seededRand(seed) * Math.PI * 2,
      });
    }
  }

  // 2. Outer envelope body rectangle + soft diagonal bottom creases
  for (let r = 0; r <= rows; r++) {
    const v = r / rows; // 0 = top, 1 = bottom
    for (let c = 0; c <= cols; c++) {
      const u = c / cols; // 0 = left, 1 = right
      const px = cx + (u - 0.5) * 2 * halfW;
      const py = cy + (v - 0.5) * 2 * h;

      const isTop = r === 0;
      const isBottom = r === rows;
      const isLeft = c === 0;
      const isRight = c === cols;

      // Diagonal lower envelope creases
      const distCenter = Math.abs(u - 0.5) * 2;
      const lowerCreaseY = 1.0 - distCenter * 0.72;
      const onLowerCrease = Math.abs(v - lowerCreaseY) < 0.065 && v > 0.28;

      if (isTop || isBottom || isLeft || isRight) {
        let char = '=';
        if (isLeft || isRight) char = '|';
        if ((isTop || isBottom) && (isLeft || isRight)) char = '+';
        if (isTop && openFactor > 0.35 && u > 0.08 && u < 0.92) char = '.';

        const color =
          isTop || isBottom
            ? seededRand(seed) > 0.5
              ? PALETTE.lavenderSoft
              : PALETTE.ivory
            : PALETTE.lavender;

        pts.push({
          char,
          color,
          tx: px,
          ty: py,
          scale: 1.04,
          glow: 0.7,
          tag: 'frame',
          phase: seededRand(seed++) * Math.PI * 2,
        });
      } else if (onLowerCrease) {
        const char = u < 0.5 ? '/' : '\\';
        pts.push({
          char,
          color: PALETTE.turquoiseSoft,
          tx: px,
          ty: py,
          scale: 0.95,
          glow: 0.45,
          tag: 'crease',
          phase: seededRand(seed++) * Math.PI * 2,
        });
      } else if ((r + c) % 4 === 0 && seededRand(seed++) > 0.35) {
        // Subtle delicate inner woven paper sheen
        pts.push({
          char: pick(['.', ':', ';', '+'], seed),
          color: seededRand(seed + 4) > 0.65 ? PALETTE.pinkSoft : PALETTE.lavender,
          tx: px,
          ty: py,
          scale: 0.72,
          glow: 0.15,
          tag: 'fill',
          phase: seededRand(seed) * Math.PI * 2,
        });
      }
    }
  }

  // 3. Top triangular V-flap (flips upward as openFactor goes 0 -> 1)
  const flapSteps = 34;
  for (let i = 0; i <= flapSteps; i++) {
    const t = i / flapSteps;
    const u = (t - 0.5) * 2; // -1..1
    const baseY = cy - h;
    const tipDist = 1 - Math.abs(u);
    const flapHeight = h * 1.12 * Math.cos(openFactor * Math.PI * 0.92);
    const py = baseY + tipDist * flapHeight;
    const px = cx + u * halfW;

    const char = Math.abs(u) < 0.08 ? 'o' : u < 0 ? '\\' : '/';
    pts.push({
      char,
      color: PALETTE.pink,
      tx: px,
      ty: py,
      scale: 1.08,
      glow: 0.95,
      tag: 'flap',
      phase: i * 0.18,
    });

    // Inner parallel highlight line on flap
    if (tipDist > 0.18 && i % 2 === 0) {
      pts.push({
        char: pick(['*', '+', '.', '#'], i),
        color: PALETTE.goldSoft,
        tx: px,
        ty: py - flapHeight * 0.14,
        scale: 0.85,
        glow: 0.65,
        tag: 'flap',
        phase: i * 0.25,
      });
    }
  }

  // 4. Wax Heart Seal at flap apex
  const sealY = cy + h * 0.09 - openFactor * h * 0.45;
  const sealR = aspect < 0.85 ? 0.045 : 0.028;
  const sealRy = sealR * Math.min(1.85, Math.max(0.85, aspect));
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    // Parametric heart curve
    const hx = 16 * Math.pow(Math.sin(a), 3);
    const hy = -(
      13 * Math.cos(a) -
      5 * Math.cos(2 * a) -
      2 * Math.cos(3 * a) -
      Math.cos(4 * a)
    );
    pts.push({
      char: pick(['@', '#', '%', 'o'], i),
      color: i % 3 === 0 ? PALETTE.gold : PALETTE.coral,
      tx: cx + (hx / 16) * sealR,
      ty: sealY + (hy / 16) * sealRy,
      scale: 1.05,
      glow: 1.25,
      tag: 'seal',
      phase: i * 0.22,
    });
  }
  // Glowing heart core
  pts.push({
    char: '@',
    color: PALETTE.ivory,
    tx: cx,
    ty: sealY + sealRy * 0.08,
    scale: 1.22,
    glow: 1.5,
    tag: 'seal',
    phase: 0,
  });

  // 5. Delicate orbiting starlight dust around the envelope
  const orbitCount = aspect < 0.85 ? 48 : 72;
  for (let i = 0; i < orbitCount; i++) {
    const angle = (i / orbitCount) * Math.PI * 2 + seededRand(i * 11) * 0.5;
    const rad = 1.2 + seededRand(i * 17) * 0.95;
    pts.push({
      char: pick(['*', '+', '.', ':', 'o'], i),
      color: pick(
        [PALETTE.pinkSoft, PALETTE.lavenderSoft, PALETTE.turquoise, PALETTE.gold],
        i,
      ),
      tx: cx + Math.cos(angle) * halfW * rad,
      ty: cy + Math.sin(angle) * h * rad * 1.15,
      scale: 0.65 + seededRand(i * 5) * 0.45,
      glow: 0.85,
      tag: 'aura',
      phase: seededRand(i * 23) * Math.PI * 2,
    });
  }

  return pts;
}

export function spawnEnvelopeNodes(aspect: number): AsciiNode[] {
  const layout = buildEnvelopeLayout(aspect, 0);
  return layout.map((p, idx) => {
    const startAngle = seededRand(idx * 31) * Math.PI * 2;
    const dist = 0.28 + seededRand(idx * 19) * 0.55;
    return {
      char: p.char,
      color: p.color,
      x: 0.5 + Math.cos(startAngle) * dist,
      y: 0.5 + Math.sin(startAngle) * dist,
      tx: p.tx,
      ty: p.ty,
      vx: 0,
      vy: 0,
      scale: p.scale,
      alpha: 0,
      targetAlpha: p.tag === 'fill' ? 0.52 : p.tag === 'aura' ? 0.72 : 0.96,
      depth: p.tag === 'aura' ? 0.65 + seededRand(idx) * 0.5 : 1,
      phase: p.phase,
      glow: p.glow,
      tag: p.tag,
    };
  });
}
