import { PALETTE, pick, seededRand } from '../palette';

export interface BouquetTargetPoint {
  char: string;
  color: string;
  tx: number;
  ty: number;
  scale: number;
  glow: number;
  tag: string;
  phase: number;
}

const BILL_ART = [
  '+==================================+',
  '|100  --- UNITED  STATES ---    100|',
  '|     ~.~    .o@@@@o.    ~.~       |',
  '| ($) : :   /@#%%%%#@\\   (o)  ($)  |',
  '|     ~ ~   |@%::::%@|   ~ ~       |',
  '| $   ---   \\@#%%%%#@/   ---    $  |',
  '|     ~.~    `o@@@@o`    ~.~       |',
  '|100  ====  ONE HUNDRED ====    100|',
  '+==================================+',
];

/**
 * Stage 1: Recognizable flat American-style $100 dollar bill centered in viewport.
 */
export function buildFlatBillLayout(aspect: number): BouquetTargetPoint[] {
  const pts: BouquetTargetPoint[] = [];
  const cx = 0.5;
  const cy = 0.48;
  const width = aspect < 0.85 ? 0.86 : aspect < 1.3 ? 0.62 : 0.46;
  const height = width * 0.4 * Math.min(1.75, Math.max(0.82, aspect));

  const rows = BILL_ART.length;
  const cols = BILL_ART[0].length;

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    const line = BILL_ART[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      if (ch === ' ') continue;
      const u = c / (cols - 1);
      const isCorner = (r <= 1 || r >= rows - 2) && (c <= 4 || c >= cols - 5);
      const isDollar = ch === '$' || ch === '1' || ch === '0';
      const isPortrait = c >= 12 && c <= 22 && r >= 2 && r <= 6;
      const isBorder = ch === '+' || ch === '=' || ch === '|';

      const color =
        ch === '$'
          ? PALETTE.goldSoft
          : isCorner || (isDollar && r % 2 === 1)
          ? PALETTE.moneyBright
          : isPortrait
          ? PALETTE.ivory
          : isBorder
          ? PALETTE.moneyGreen
          : PALETTE.moneyMid;

      pts.push({
        char: ch,
        color,
        tx: cx + (u - 0.5) * width,
        ty: cy + (v - 0.5) * height,
        scale: ch === '$' || isCorner ? 1.08 : 0.96,
        glow: ch === '$' ? 1.4 : isCorner ? 1.0 : isBorder ? 0.6 : 0.4,
        tag: 'bill-flat',
        phase: u * 4 + v * 2,
      });
    }
  }

  // Subtle golden halo around the crisp bill
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    pts.push({
      char: pick(['*', '+', '.', '$'], i),
      color: i % 4 === 0 ? PALETTE.gold : PALETTE.moneyBright,
      tx: cx + Math.cos(a) * width * 0.58,
      ty: cy + Math.sin(a) * height * 0.72,
      scale: 0.72,
      glow: 0.85,
      tag: 'shimmer',
      phase: seededRand(i * 19) * Math.PI * 2,
    });
  }

  return pts;
}

/**
 * Adds a fanned rectangular folded dollar bill backing petal (clearly shows crisp corners + $ / 100!)
 */
function addFannedBillSheet(
  pts: BouquetTargetPoint[],
  cx: number,
  cy: number,
  angle: number,
  w: number,
  h: number,
  aspectScale: number,
  tag: string,
  seed: number,
) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const cols = 10;
  const rows = 11;

  for (let r = 0; r <= rows; r++) {
    const v = r / rows; // 0 = top outer tip, 1 = base tucked into bouquet
    for (let c = 0; c <= cols; c++) {
      const u = c / cols; // 0..1 across bill width
      const lx = (u - 0.5) * w;
      const ly = -v * h;

      const isEdge = r === 0 || r === rows || c === 0 || c === cols;
      const isCornerMark =
        (r === 1 && (c === 1 || c === cols - 1)) ||
        (r === 2 && (c === 2 || c === cols - 2));
      const isStripe = !isEdge && r % 3 === 1 && c > 0 && c < cols;
      if (!isEdge && !isCornerMark && !isStripe) continue;

      // Rotate in aspect-corrected screen space so bills stay rectangular
      const rx = lx * cos - ly * sin;
      const ry = (lx * sin + ly * cos) * aspectScale;

      let char = '=';
      let color: string = PALETTE.moneyGreen;
      let glow = 0.55;
      let scale = 0.88;

      if (isCornerMark) {
        char = c === 1 || c === cols - 1 ? '$' : '0';
        color = c === 1 || c === cols - 1 ? PALETTE.goldSoft : PALETTE.moneyBright;
        glow = 1.25;
        scale = 1.05;
      } else if (r === rows && c === 5) {
        char = '1';
        color = PALETTE.moneyBright;
      } else if (r === 0 || r === rows) {
        char = c === 0 || c === cols ? '+' : '=';
        color = r === 0 ? PALETTE.moneyBright : PALETTE.moneyMid;
        glow = r === 0 ? 0.95 : 0.35;
      } else if (c === 0 || c === cols) {
        char = '|';
        color = PALETTE.moneyGreen;
      } else {
        char = pick(['-', '~', '=', '$'], r + c + seed);
        color = PALETTE.moneyMid;
        glow = 0.25;
        scale = 0.72;
      }

      pts.push({
        char,
        color,
        tx: cx + rx,
        ty: cy + ry,
        scale,
        glow,
        tag,
        phase: seed + v * 2 + u,
      });
    }
  }
}

/**
 * Adds a lush origamic dollar-bill rose constructed from concentric folded ribbon petals.
 */
function addMoneyRose(
  pts: BouquetTargetPoint[],
  cx: number,
  cy: number,
  radius: number,
  aspectScale: number,
  seed: number,
  isHero: boolean,
) {
  const layers = isHero ? 4 : 3;
  for (let l = layers; l >= 1; l--) {
    const frac = l / layers;
    const count = isHero ? 14 + l * 6 : 10 + l * 4;
    const rBase = radius * frac;

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + l * 0.65;
      // Folded bill origami petal pinch (crisp bill facets wrapping around core)
      const fold = 0.78 + 0.26 * Math.abs(Math.sin(a * 2.5 + l * 0.7));
      const px = cx + Math.cos(a) * rBase * fold;
      const py = cy + Math.sin(a) * rBase * fold * aspectScale * 0.88;

      const isOuterRim = l === layers;
      const isDollarMark = (i % 5 === 0 && l >= 2) || (isHero && l === 1 && i === 0);

      let char: string;
      let color: string;
      let glow = 0.65;

      if (isDollarMark) {
        char = '$';
        color = isOuterRim ? PALETTE.goldSoft : PALETTE.moneyBright;
        glow = 1.3;
      } else if (isOuterRim) {
        char = pick(['=', '-', '~', '#', '@'], i + seed);
        color = i % 3 === 0 ? PALETTE.moneyBright : PALETTE.moneyGreen;
        glow = 0.92;
      } else if (l === 2) {
        char = pick(['%', '#', 'O', 'o', '|'], i + seed);
        color = PALETTE.moneyMid;
        glow = 0.55;
      } else {
        char = pick(['@', '#', '0', '$'], i + seed);
        color = PALETTE.moneyDark;
        glow = 0.4;
      }

      pts.push({
        char,
        color,
        tx: px,
        ty: py,
        scale: isDollarMark ? 1.06 : isOuterRim ? 0.96 : 0.86,
        glow,
        tag: 'rose',
        phase: seed + a * 0.8,
      });
    }
  }

  // Luminous golden-mint center fold
  pts.push({
    char: '$',
    color: PALETTE.ivory,
    tx: cx,
    ty: cy,
    scale: isHero ? 1.25 : 1.05,
    glow: 1.5,
    tag: 'rose-core',
    phase: seed,
  });
}

/**
 * Full Stage 3: Luxury mixed bouquet visibly constructed from folded American dollar bills,
 * fanned wrapping bills, botanical eucalyptus leaves, pleated cone wrap, and a gold/pink ribbon bow.
 */
export function buildBouquetLayout(aspect: number): BouquetTargetPoint[] {
  const pts: BouquetTargetPoint[] = [];
  const aspectScale = Math.min(1.85, Math.max(0.85, aspect));
  const cx = 0.5;
  const cy = aspect < 0.85 ? 0.48 : 0.49;
  const unit = aspect < 0.85 ? 0.088 : aspect < 1.3 ? 0.068 : 0.056;

  // 1. Back Fanned Dollar-Bill Collar (5 crisp overlapping bills with visible 100 / $ corners!)
  const fanAngles = [-0.95, -0.48, 0, 0.48, 0.95];
  fanAngles.forEach((ang, idx) => {
    addFannedBillSheet(
      pts,
      cx,
      cy + unit * 0.95 * aspectScale,
      ang,
      unit * 2.05,
      unit * 3.15,
      aspectScale,
      'collar-bill',
      idx * 13,
    );
  });

  // 2. Botanical Eucalyptus / Greenery sprigs peeking out gracefully
  const leafAngles = [-1.25, -0.72, -0.2, 0.25, 0.72, 1.25];
  leafAngles.forEach((ang, idx) => {
    for (let s = 1; s <= 5; s++) {
      const dist = unit * (1.55 + s * 0.28);
      const lx = cx + Math.sin(ang) * dist;
      const ly = cy + unit * 0.4 * aspectScale - Math.cos(ang) * dist * aspectScale * 0.85;
      pts.push({
        char: s === 5 ? '*' : s % 2 === 0 ? '/' : '\\',
        color: s === 5 ? PALETTE.turquoiseSoft : PALETTE.leafGreen,
        tx: lx,
        ty: ly,
        scale: 0.9,
        glow: s === 5 ? 0.85 : 0.35,
        tag: 'leaf',
        phase: idx + s * 0.4,
      });
    }
  });

  // 3. Seven Folded Dollar-Bill Flowers (mixed heights and angles forming a lush crown!)
  const blooms: { dx: number; dy: number; r: number; hero: boolean }[] = [
    // Back upper trio
    { dx: -1.15, dy: -0.95, r: 0.85, hero: false },
    { dx: 0.02, dy: -1.3, r: 0.92, hero: false },
    { dx: 1.15, dy: -0.9, r: 0.85, hero: false },
    // Mid flanking duo
    { dx: -1.45, dy: 0.1, r: 0.82, hero: false },
    { dx: 1.45, dy: 0.12, r: 0.82, hero: false },
    // Front lower pair
    { dx: -0.72, dy: 0.72, r: 0.78, hero: false },
    { dx: 0.74, dy: 0.72, r: 0.78, hero: false },
    // Hero centerpiece dollar rose
    { dx: 0, dy: -0.05, r: 1.22, hero: true },
  ];

  blooms.forEach((b, idx) => {
    addMoneyRose(
      pts,
      cx + b.dx * unit,
      cy + b.dy * unit * aspectScale * 0.82,
      unit * b.r,
      aspectScale,
      idx * 29,
      b.hero,
    );
  });

  // 4. Pleated Wrapping Paper Cone tapering down to the gathered stems
  const wrapTopY = cy + unit * 1.1 * aspectScale;
  const wrapBottomY = Math.min(0.84, cy + unit * 3.25 * aspectScale);
  const wrapRows = 12;

  for (let r = 0; r <= wrapRows; r++) {
    const f = r / wrapRows;
    const y = wrapTopY + f * (wrapBottomY - wrapTopY);
    const halfW = unit * (1.85 * (1 - f) + 0.42 * f);
    const rowCols = Math.max(4, Math.floor(14 * (1 - f * 0.6)));
    for (let c = 0; c <= rowCols; c++) {
      const u = c / rowCols;
      const x = cx + (u - 0.5) * 2 * halfW;
      const isEdge = c === 0 || c === rowCols;
      const isRibbonWaist = Math.abs(f - 0.54) < 0.09;

      if (!isEdge && !isRibbonWaist && c % 2 !== 0 && r % 2 !== 0) continue;

      const char = isRibbonWaist
        ? pick(['#', '@', '='], c)
        : isEdge
        ? u < 0.5
          ? '\\'
          : '/'
        : pick(['|', '$', ':', '-'], r + c);
      const color = isRibbonWaist
        ? c % 2 === 0
          ? PALETTE.gold
          : PALETTE.pink
        : isEdge
        ? PALETTE.ivory
        : char === '$'
        ? PALETTE.moneyBright
        : PALETTE.moneyMid;

      pts.push({
        char,
        color,
        tx: x,
        ty: y,
        scale: isRibbonWaist ? 1.04 : 0.86,
        glow: isRibbonWaist ? 1.2 : isEdge ? 0.65 : 0.35,
        tag: isRibbonWaist ? 'ribbon' : 'wrap',
        phase: r * 0.35 + u * 2,
      });
    }
  }

  // 5. Lush Satin Ribbon Bow Loops & Flowing Tails
  const bowY = wrapTopY + (wrapBottomY - wrapTopY) * 0.54;
  for (let side of [-1, 1]) {
    // Bow loop
    for (let i = 0; i < 14; i++) {
      const t = (i / 13) * Math.PI * 2;
      const bx = cx + side * unit * (0.48 + 0.42 * Math.cos(t));
      const by = bowY + Math.sin(t) * unit * 0.34 * aspectScale;
      pts.push({
        char: i % 2 === 0 ? '@' : '*',
        color: i % 3 === 0 ? PALETTE.gold : PALETTE.pink,
        tx: bx,
        ty: by,
        scale: 0.98,
        glow: 1.25,
        tag: 'bow',
        phase: i * 0.3,
      });
    }
    // Flowing ribbon tail
    for (let i = 1; i <= 7; i++) {
      const f = i / 7;
      const tx = cx + side * unit * (0.28 + f * 0.65 + Math.sin(f * 3) * 0.08);
      const ty = bowY + f * unit * 1.45 * aspectScale;
      pts.push({
        char: side < 0 ? '/' : '\\',
        color: i % 2 === 0 ? PALETTE.goldSoft : PALETTE.pinkSoft,
        tx,
        ty,
        scale: 0.95,
        glow: 0.95,
        tag: 'bow',
        phase: f * 3,
      });
    }
  }
  // Bow center knot
  pts.push({
    char: '@',
    color: PALETTE.gold,
    tx: cx,
    ty: bowY,
    scale: 1.25,
    glow: 1.5,
    tag: 'bow',
    phase: 0,
  });

  // 6. Floating luxury gold & mint shimmer dust
  const dustCount = aspect < 0.85 ? 40 : 62;
  for (let i = 0; i < dustCount; i++) {
    const a = (i / dustCount) * Math.PI * 2 + seededRand(i * 11) * 0.5;
    const rad = 2.4 + seededRand(i * 17) * 1.45;
    pts.push({
      char: i % 7 === 0 ? '$' : pick(['*', '+', '.', ':'], i),
      color: pick(
        [PALETTE.gold, PALETTE.moneyBright, PALETTE.pinkSoft, PALETTE.turquoiseSoft],
        i,
      ),
      tx: cx + Math.cos(a) * unit * rad * 1.25,
      ty: cy + Math.sin(a) * unit * rad * aspectScale * 0.88,
      scale: i % 7 === 0 ? 0.9 : 0.65 + seededRand(i * 3) * 0.35,
      glow: 1.0,
      tag: 'shimmer',
      phase: seededRand(i * 29) * Math.PI * 2,
    });
  }

  return pts;
}
