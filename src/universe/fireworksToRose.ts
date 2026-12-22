/**
 * Exact browser Canvas mirror of /python/main.py + /python/fireworks.py + /python/rose.py
 * Zero cards, zero buttons, zero navigation — one continuous sequence:
 *   nearly-black sky -> colorful ASCII fireworks -> SAME particles morph into a lush luminous rose
 *   -> gentle breathing hold -> romantic message typed character-by-character at the bottom.
 */

export type RGB = [number, number, number];

export interface RoseTarget {
  x: number;
  y: number;
  char: string;
  color: RGB;
  scale: number;
  group: 'core' | 'petal' | 'sepal' | 'stem' | 'leaf' | 'ambient';
  morphDelay: number;
  phase: number;
}

export interface LiveParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: RGB;
  char: string;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  depth: number;
  isRocket?: boolean;
  shape?: string;
  palette?: RGB[];
  trail: { x: number; y: number }[];
  // Morph fields
  sx?: number;
  sy?: number;
  startColor?: RGB;
  tx?: number;
  ty?: number;
  targetChar?: string;
  targetColor?: RGB;
  targetScale?: number;
  morphDelay?: number;
  phase?: number;
  group?: RoseTarget['group'];
}

export const CONFIG = {
  NIGHT_INTRO_END: 1.5,
  FIREWORKS_END: 9.2,
  MORPH_START: 10.2,
  MORPH_DURATION: 4.5,
  MESSAGE_DELAY: 15.3,
  TYPE_CHARS_PER_SEC: 18,
  ROMANTIC_MESSAGE:
    "De toutes ces étincelles dans la nuit… il ne pouvait naître qu'une rose pour toi.",
  STAR_COUNT: 130,
  MAX_SPARK_PARTICLES: 1400,
  FIREWORK_PALETTES: [
    [
      [255, 58, 98],
      [255, 132, 175],
      [255, 224, 236],
    ],
    [
      [255, 209, 102],
      [255, 241, 184],
      [255, 148, 102],
    ],
    [
      [192, 132, 252],
      [229, 200, 255],
      [125, 211, 252],
    ],
    [
      [56, 232, 216],
      [170, 250, 242],
      [255, 182, 210],
    ],
    [
      [255, 110, 92],
      [255, 214, 112],
      [255, 120, 180],
    ],
    [
      [255, 92, 148],
      [255, 178, 212],
      [255, 245, 220],
    ],
  ] as RGB[][],
  ROSE_CORE: [255, 214, 230] as RGB,
  ROSE_HIGHLIGHT: [255, 162, 196] as RGB,
  ROSE_PINK: [255, 86, 138] as RGB,
  ROSE_RED: [224, 34, 68] as RGB,
  ROSE_DEEP: [146, 18, 48] as RGB,
  STEM_DARK: [30, 118, 72] as RGB,
  STEM_MID: [56, 168, 106] as RGB,
  LEAF_BRIGHT: [102, 224, 152] as RGB,
  THORN_COLOR: [164, 92, 108] as RGB,
};

export function blendRgb(a: RGB, b: RGB, t: number): RGB {
  const c = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * c),
    Math.round(a[1] + (b[1] - a[1]) * c),
    Math.round(a[2] + (b[2] - a[2]) * c),
  ];
}

export function rgbCss(c: RGB, alpha = 1): string {
  return alpha >= 0.99
    ? `rgb(${c[0]},${c[1]},${c[2]})`
    : `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function brightnessChar(intensity: number): string {
  if (intensity > 0.85) return '@';
  if (intensity > 0.68) return '#';
  if (intensity > 0.52) return '*';
  if (intensity > 0.36) return 'o';
  if (intensity > 0.22) return '+';
  if (intensity > 0.11) return ';';
  return '.';
}

function seeded(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Generates the lush layered ASCII rose target positions matching /python/rose.py.
 */
export function generateRoseTargets(
  cx: number,
  cy: number,
  radius: number,
): RoseTarget[] {
  const targets: RoseTarget[] = [];
  let sSeed = 42;
  const pickChar = (arr: string[]) => {
    const r = seeded(sSeed++);
    return arr[Math.floor(r * arr.length) % arr.length];
  };

  // 1. Curled golden-angle velvet inner center
  const coreCount = 96;
  const golden = 2.39996323;
  for (let i = 0; i < coreCount; i++) {
    const f = i / Math.max(1, coreCount - 1);
    const r = radius * 0.34 * Math.sqrt(f);
    const angle = i * golden;
    const swirl = r * (0.9 + 0.16 * Math.sin(angle * 3 + f * 7));
    const x = cx + Math.cos(angle) * swirl * 1.04;
    const y = cy - radius * 0.08 + Math.sin(angle) * swirl * 0.88;
    const crest = 0.5 + 0.5 * Math.sin(f * 15 + angle);

    let color: RGB;
    let char: string;
    if (f < 0.25) {
      color = blendRgb(CONFIG.ROSE_DEEP, CONFIG.ROSE_CORE, crest * 0.65);
      char = crest > 0.55 ? '@' : '#';
    } else if (f < 0.65) {
      color = blendRgb(CONFIG.ROSE_RED, CONFIG.ROSE_HIGHLIGHT, crest * 0.72);
      char = crest > 0.4 ? pickChar(['@', '#', '%', '&']) : pickChar(['o', '*', '+']);
    } else {
      color = blendRgb(CONFIG.ROSE_RED, CONFIG.ROSE_PINK, crest);
      char = crest > 0.5 ? '%' : 'o';
    }

    targets.push({
      x,
      y,
      char,
      color,
      scale: 1.08 - f * 0.1,
      group: 'core',
      morphDelay: f * 0.55,
      phase: angle,
    });
  }

  // 2. Five overlapping cupped petal tiers
  const tiers: [number, number, number, number, number, RGB, RGB, number][] = [
    [5, 0.44, 0.16, 0.2, -0.05, CONFIG.ROSE_DEEP, CONFIG.ROSE_PINK, 0.35],
    [5, 0.62, 0.18, 0.85, -0.02, CONFIG.ROSE_RED, CONFIG.ROSE_HIGHLIGHT, 0.65],
    [6, 0.79, 0.19, 0.38, 0.02, CONFIG.ROSE_DEEP, CONFIG.ROSE_PINK, 0.92],
    [7, 0.96, 0.2, 1.15, 0.05, CONFIG.ROSE_RED, CONFIG.ROSE_HIGHLIGHT, 1.18],
    [8, 1.12, 0.18, 0.52, 0.08, CONFIG.ROSE_DEEP, CONFIG.ROSE_CORE, 1.42],
  ];

  tiers.forEach(([count, baseR, thick, rotOff, yShift, cIn, cOut, delayBase], tierIdx) => {
    for (let p = 0; p < count; p++) {
      const pAngle = (p / count) * Math.PI * 2 + rotOff;
      const samples = 11 + tierIdx * 2;
      for (let s = 0; s < samples; s++) {
        const u = (s / Math.max(1, samples - 1)) * 2 - 1;
        const arcSpan = (Math.PI * 2 / count) * 0.62;
        const theta = pAngle + u * arcSpan;
        const cup = Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.5)), 0.72);
        const lip = 1 - 0.14 * u * u;
        const layers = 2;

        for (let lv = 0; lv < layers; lv++) {
          const lvFrac = layers > 1 ? lv / (layers - 1) : 1;
          const rad = radius * (baseR - thick * (1 - lvFrac) * cup) * lip;
          const px = cx + Math.cos(theta) * rad * 1.12;
          const py = cy + radius * yShift + Math.sin(theta) * rad * 0.84;

          const color = blendRgb(cIn, cOut, lvFrac * (0.65 + 0.35 * cup));
          const char =
            lvFrac > 0.85
              ? Math.abs(u) < 0.28
                ? '@'
                : '*'
              : lvFrac > 0.4
              ? pickChar(['#', '%', 'O', 'o'])
              : pickChar(['+', ':', ';', '.']);
          const scale = lvFrac > 0.85 ? 1.04 : lvFrac > 0.4 ? 0.94 : 0.84;

          targets.push({
            x: px,
            y: py,
            char,
            color,
            scale,
            group: 'petal',
            morphDelay: delayBase + Math.abs(u) * 0.25 + (1 - lvFrac) * 0.2,
            phase: theta + tierIdx * 0.7,
          });
        }
      }
    }
  });

  // 3. Sepal calyx cradling the base of the rose
  const baseY = cy + radius * 0.86;
  [-1, 0, 1].forEach((side) => {
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const sx = cx + side * radius * (0.18 + t * 0.56);
      const sy =
        baseY +
        t * radius * 0.14 -
        Math.sin(t * Math.PI) * radius * (side !== 0 ? 0.12 : -0.08);
      targets.push({
        x: sx,
        y: sy,
        char: side < 0 ? '\\' : side > 0 ? '/' : 'v',
        color: blendRgb(CONFIG.STEM_DARK, CONFIG.LEAF_BRIGHT, t),
        scale: 0.95,
        group: 'sepal',
        morphDelay: 1.55 + t * 0.25,
        phase: side * 0.8 + t,
      });
    }
  });

  // 4. Gently curved stem + thorns
  const stemLen = radius * 2.15;
  const stemSteps = 42;
  for (let i = 0; i < stemSteps; i++) {
    const t = i / (stemSteps - 1);
    const curveX = Math.sin(t * Math.PI * 1.15) * radius * 0.24 - t * radius * 0.08;
    const sx = cx + curveX;
    const sy = baseY + t * stemLen;
    const dx = Math.cos(t * Math.PI * 1.15) * 0.24;
    targets.push({
      x: sx,
      y: sy,
      char: dx < -0.08 ? '(' : dx > 0.08 ? ')' : '|',
      color: blendRgb(CONFIG.STEM_MID, CONFIG.STEM_DARK, t * 0.65),
      scale: 1.02,
      group: 'stem',
      morphDelay: 1.6 + t * 0.55,
      phase: t * 2.4,
    });
    if (i % 2 === 0 && t < 0.88) {
      targets.push({
        x: sx + (t < 0.5 ? 4.5 : 3),
        y: sy,
        char: ':',
        color: t < 0.2 ? CONFIG.LEAF_BRIGHT : CONFIG.STEM_DARK,
        scale: 0.82,
        group: 'stem',
        morphDelay: 1.65 + t * 0.55,
        phase: t * 2.4,
      });
    }
    if (i === 13 || i === 27) {
      const dir = i === 13 ? -1 : 1;
      targets.push({
        x: sx + dir * radius * 0.08,
        y: sy - 2,
        char: dir < 0 ? '<' : '>',
        color: CONFIG.THORN_COLOR,
        scale: 0.85,
        group: 'stem',
        morphDelay: 1.95,
        phase: t,
      });
    }
  }

  // 5. Left & right veined serrated rose leaves
  const leaves: [number, number, number, number, number][] = [
    [0.38, -1, -0.45, radius * 0.92, radius * 0.36],
    [0.6, 1, 0.38, radius * 0.84, radius * 0.34],
  ];
  leaves.forEach(([attachT, side, tilt, len, wid]) => {
    const ax =
      cx +
      Math.sin(attachT * Math.PI * 1.15) * radius * 0.24 -
      attachT * radius * 0.08;
    const ay = baseY + attachT * stemLen;
    const uSteps = 15;
    for (let ui = 1; ui <= uSteps; ui++) {
      const u = ui / uSteps;
      const halfW = Math.pow(Math.sin(u * Math.PI), 0.78) * wid * (1 - 0.16 * u);
      const baseLx = side * u * len;
      const baseLy = -u * len * 0.18 + Math.sin(u * Math.PI) * tilt * radius * 0.18;

      targets.push({
        x: ax + baseLx,
        y: ay + baseLy,
        char: u < 0.85 ? '-' : '*',
        color: u > 0.35 ? CONFIG.LEAF_BRIGHT : CONFIG.STEM_MID,
        scale: 0.9,
        group: 'leaf',
        morphDelay: 1.9 + u * 0.35,
        phase: attachT * 3 + u,
      });

      [-1, 1].forEach((edgeSign) => {
        const px = ax + baseLx;
        const py = ay + baseLy + edgeSign * halfW;
        const edgeChar =
          ui === uSteps ? '*' : side * edgeSign < 0 ? '/' : '\\';
        targets.push({
          x: px,
          y: py,
          char: edgeChar,
          color: blendRgb(CONFIG.STEM_DARK, CONFIG.LEAF_BRIGHT, 0.35 + 0.65 * u),
          scale: 0.88,
          group: 'leaf',
          morphDelay: 1.95 + u * 0.4,
          phase: attachT * 3 + u * 1.4,
        });
        if (ui % 2 === 0 && halfW > 12) {
          targets.push({
            x: px,
            y: ay + baseLy + edgeSign * halfW * 0.5,
            char: pickChar(['+', '.', ';', '~']),
            color: CONFIG.STEM_MID,
            scale: 0.78,
            group: 'leaf',
            morphDelay: 2.0 + u * 0.38,
            phase: attachT * 3 + u,
          });
        }
      });
    }
  });

  return targets;
}
