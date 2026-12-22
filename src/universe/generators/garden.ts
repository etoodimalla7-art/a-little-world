import { GardenMemory } from '../types';
import { PALETTE, pick, seededRand } from '../palette';

export interface GardenTargetPoint {
  char: string;
  color: string;
  tx: number;
  ty: number;
  scale: number;
  glow: number;
  tag: string;
  phase: number;
}

export const GARDEN_MEMORIES: GardenMemory[] = [
  {
    id: 'restaurant',
    title: 'Nos sorties au restaurant',
    text: "Nos petites sorties, nos découvertes… et surtout nos négociations pour goûter dans l'assiette de l'autre.",
    cx: 0.2,
    cy: 0.58,
    color: PALETTE.coral,
    accent: PALETTE.gold,
    radius: 0.11,
  },
  {
    id: 'walks',
    title: 'Nos balades et découvertes',
    text: "Ces petits endroits qu'on découvre ensemble, sans forcément avoir besoin d'un grand programme.",
    cx: 0.4,
    cy: 0.5,
    color: PALETTE.turquoise,
    accent: PALETTE.lavenderSoft,
    radius: 0.11,
  },
  {
    id: 'cinema',
    title: 'Nos séances de cinéma',
    text: "Nos séances de cinéma… même si je sais qu'avec tes films d'horreur, il faut parfois avoir du courage.",
    cx: 0.61,
    cy: 0.54,
    color: PALETTE.pink,
    accent: PALETTE.goldSoft,
    radius: 0.11,
  },
  {
    id: 'study',
    title: 'Nos séances de révision',
    text: 'Même les révisions deviennent un peu plus agréables quand on les partage.',
    cx: 0.81,
    cy: 0.6,
    color: PALETTE.lavender,
    accent: PALETTE.moneyBright,
    radius: 0.11,
  },
];

function addFlower(
  pts: GardenTargetPoint[],
  mem: GardenMemory,
  aspect: number,
  bloomed: boolean,
  isSelected: boolean,
  seedBase: number,
) {
  const bloomScale = bloomed ? (isSelected ? 1.28 : 1.12) : 0.94;
  const rx = (aspect < 0.85 ? 0.088 : 0.064) * bloomScale;
  const ry = rx * Math.min(1.85, Math.max(0.85, aspect));
  const groundY = 0.86;
  const stemHeight = Math.max(0.12, groundY - mem.cy);

  // Curved organic stem from ground to blossom
  const stemSteps = 15;
  for (let i = 0; i <= stemSteps; i++) {
    const t = i / stemSteps;
    const swayCurve = Math.sin(t * Math.PI) * 0.018 * (seedBase % 2 === 0 ? 1 : -1);
    const sx = mem.cx + swayCurve;
    const sy = groundY - t * stemHeight;
    pts.push({
      char: Math.abs(swayCurve) > 0.012 ? (seedBase % 2 === 0 ? ')' : '(') : '|',
      color: t > 0.7 ? PALETTE.moneyGreen : PALETTE.leafGreen,
      tx: sx,
      ty: sy,
      scale: 1.0,
      glow: isSelected ? 0.65 : 0.3,
      tag: `flower-${mem.id}-stem`,
      phase: seedBase + t * 1.4,
    });

    // Two paired leaves halfway up stem
    if (i === 5 || i === 9) {
      const side = i === 5 ? -1 : 1;
      for (let l = 1; l <= 4; l++) {
        pts.push({
          char: l === 4 ? '*' : side < 0 ? '\\' : '/',
          color: l % 2 === 0 ? PALETTE.moneyGreen : PALETTE.leafGreen,
          tx: sx + side * l * rx * 0.16,
          ty: sy - l * ry * 0.065,
          scale: 0.92,
          glow: 0.35,
          tag: `flower-${mem.id}-stem`,
          phase: seedBase + l * 0.3,
        });
      }
    }
  }

  // Distinct botanical petal shapes per memory
  const petalCount =
    mem.id === 'restaurant' ? 5 : mem.id === 'walks' ? 8 : mem.id === 'cinema' ? 10 : 6;
  const ringLayers = bloomed ? 3 : 2;

  for (let layer = 1; layer <= ringLayers; layer++) {
    const frac = layer / ringLayers;
    const count = petalCount * (layer === 1 ? 2 : layer === 2 ? 3 : 4);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + layer * 0.25;
      let shapeR = 1;
      if (mem.id === 'restaurant') {
        // Tulip / rose cupped petals
        shapeR = 0.68 + 0.36 * Math.abs(Math.cos(a * 2.5));
      } else if (mem.id === 'walks') {
        // Delicate wildflower star petals
        shapeR = 0.52 + 0.52 * Math.pow(Math.abs(Math.cos(a * 4)), 0.7);
      } else if (mem.id === 'cinema') {
        // Rich layered dahlia
        shapeR = 0.72 + 0.32 * Math.cos(a * 5);
      } else {
        // Lotus / dreamflower
        shapeR = 0.62 + 0.42 * Math.pow(Math.abs(Math.sin(a * 3)), 0.65);
      }
      const px = mem.cx + Math.cos(a) * rx * frac * shapeR;
      const py = mem.cy + Math.sin(a) * ry * frac * shapeR;

      const char =
        layer === ringLayers
          ? pick(['@', '#', '*', 'O'], seedBase + i)
          : layer === 2
          ? pick(['%', 'o', '&', '+'], seedBase + i)
          : pick(['o', '0', '*'], seedBase + i);

      pts.push({
        char,
        color:
          layer === ringLayers
            ? mem.color
            : layer === 2
            ? i % 2 === 0
              ? mem.color
              : mem.accent
            : mem.accent,
        tx: px,
        ty: py,
        scale: isSelected ? 1.12 : 0.98,
        glow: isSelected ? 1.3 : bloomed ? 0.95 : 0.78,
        tag: `flower-${mem.id}`,
        phase: seedBase + a,
      });
    }
  }

  // Luminous flower center core
  pts.push({
    char: '@',
    color: PALETTE.ivory,
    tx: mem.cx,
    ty: mem.cy,
    scale: isSelected ? 1.35 : 1.18,
    glow: 1.5,
    tag: `flower-${mem.id}`,
    phase: seedBase,
  });

  // Shimmering halo hint for undiscovered flowers so they subtly invite touch
  if (!bloomed) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      pts.push({
        char: i % 2 === 0 ? '*' : '.',
        color: mem.accent,
        tx: mem.cx + Math.cos(a) * rx * 1.32,
        ty: mem.cy + Math.sin(a) * ry * 1.32,
        scale: 0.72,
        glow: 0.95,
        tag: `flower-${mem.id}-halo`,
        phase: seedBase + i * 0.8,
      });
    }
  }
}

export function buildGardenLayout(
  aspect: number,
  bloomedIds: Set<string>,
  activeId: string | null,
): GardenTargetPoint[] {
  const pts: GardenTargetPoint[] = [];
  let seed = 10;

  // Adjust flower horizontal spread nicely on narrow mobile screens
  const memories = GARDEN_MEMORIES.map((m, idx) => {
    if (aspect < 0.75) {
      // Staggered organic cluster on portrait mobile
      const mobilePositions: [number, number][] = [
        [0.24, 0.48],
        [0.72, 0.44],
        [0.32, 0.69],
        [0.76, 0.66],
      ];
      return { ...m, cx: mobilePositions[idx][0], cy: mobilePositions[idx][1] };
    }
    return m;
  });

  // 1. Multi-layer rolling meadow hills
  const cols = aspect < 0.85 ? 46 : 74;
  for (let row = 0; row < 4; row++) {
    const baseLine = 0.78 + row * 0.055;
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const wave =
        Math.sin(u * Math.PI * 2.5 + row * 1.3) * 0.018 +
        Math.cos(u * Math.PI * 5 + row) * 0.006;
      const char =
        row === 0
          ? pick(['~', '_', '-', ','], i + row)
          : pick([',', '.', "'", '`', '-'], i * 3 + row);
      pts.push({
        char,
        color:
          row === 0
            ? PALETTE.turquoise
            : row === 1
            ? PALETTE.leafGreen
            : PALETTE.leafDark,
        tx: u,
        ty: baseLine + wave,
        scale: 0.9 - row * 0.06,
        glow: row === 0 ? 0.35 : 0.15,
        tag: 'meadow',
        phase: u * 6 + row,
      });
    }
  }

  // 2. Decorative small grass blades & wild buds
  const tuftCount = aspect < 0.85 ? 24 : 42;
  for (let i = 0; i < tuftCount; i++) {
    const u = 0.04 + (i / tuftCount) * 0.92 + (seededRand(i * 7) - 0.5) * 0.02;
    const base = 0.82 + seededRand(i * 13) * 0.09;
    pts.push({
      char: pick(['/', '\\', '|'], i),
      color: i % 3 === 0 ? PALETTE.moneyGreen : PALETTE.leafGreen,
      tx: u,
      ty: base,
      scale: 0.86,
      glow: 0.2,
      tag: 'grass',
      phase: seededRand(i * 19) * Math.PI * 2,
    });
    if (i % 4 === 0) {
      pts.push({
        char: pick(['*', 'o', '+'], i),
        color: pick([PALETTE.pinkSoft, PALETTE.lavenderSoft, PALETTE.goldSoft], i),
        tx: u,
        ty: base - 0.032,
        scale: 0.72,
        glow: 0.55,
        tag: 'bud',
        phase: seededRand(i * 23) * Math.PI * 2,
      });
    }
  }

  // 3. Four hero interactive memory flowers
  memories.forEach((m, idx) => {
    addFlower(pts, m, aspect, bloomedIds.has(m.id), activeId === m.id, (idx + 1) * 17);
  });

  // 4. Drifting fireflies & sky stars
  const fireflyCount = aspect < 0.85 ? 36 : 56;
  for (let i = 0; i < fireflyCount; i++) {
    const isSky = i < fireflyCount * 0.55;
    pts.push({
      char: pick(['*', '+', '.', ':', 'o'], seed++),
      color: isSky
        ? pick([PALETTE.ivory, PALETTE.lavenderSoft, PALETTE.pinkSoft], i)
        : pick([PALETTE.gold, PALETTE.turquoise, PALETTE.pink], i),
      tx: 0.04 + seededRand(i * 29) * 0.92,
      ty: isSky
        ? 0.08 + seededRand(i * 37) * 0.36
        : 0.34 + seededRand(i * 41) * 0.44,
      scale: 0.65 + seededRand(i * 43) * 0.45,
      glow: isSky ? 0.5 : 1.05,
      tag: isSky ? 'star' : 'firefly',
      phase: seededRand(i * 47) * Math.PI * 2,
    });
  }

  return pts;
}

export function getResponsiveGardenMemories(aspect: number): GardenMemory[] {
  if (aspect < 0.75) {
    const mobilePositions: [number, number][] = [
      [0.24, 0.48],
      [0.72, 0.44],
      [0.32, 0.69],
      [0.76, 0.66],
    ];
    return GARDEN_MEMORIES.map((m, idx) => ({
      ...m,
      cx: mobilePositions[idx][0],
      cy: mobilePositions[idx][1],
      radius: 0.14,
    }));
  }
  return GARDEN_MEMORIES;
}
