export const PALETTE = {
  bgDeep: '#060713',
  bgMid: '#0c0f24',
  bgWarm: '#18102b',
  ivory: '#f7f3ff',
  pink: '#ff7eb6',
  pinkSoft: '#ffb3d6',
  lavender: '#b99bff',
  lavenderSoft: '#d7c7ff',
  turquoise: '#4ce8d8',
  turquoiseSoft: '#9af5ec',
  coral: '#ff7f6e',
  gold: '#ffd166',
  goldSoft: '#ffe8a3',
  moneyGreen: '#4ce08c',
  moneyMid: '#2db86c',
  moneyDark: '#1c7c49',
  moneyBright: '#b9ffd6',
  leafGreen: '#3ac490',
  leafDark: '#1f7a61',
} as const;

export const FIREWORK_COLORS = [
  PALETTE.pink,
  PALETTE.lavender,
  PALETTE.turquoise,
  PALETTE.coral,
  PALETTE.gold,
  PALETTE.moneyGreen,
  PALETTE.ivory,
];

export const CHAR_SETS = {
  dense: ['@', '#', '%', '&'],
  money: ['$', '1', '0', '#', '%', '='],
  delicate: ['*', '+', '.', ':', ';'],
  structure: ['/', '\\', '|', '_', '-'],
  round: ['o', 'O', '0'],
  petals: ['@', '%', '#', '*', 'o', 'O', '$'],
} as const;

export function pick<T>(arr: readonly T[], seed: number): T {
  const idx = Math.abs(Math.floor(seed)) % arr.length;
  return arr[idx];
}

export function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function brightnessToChar(intensity: number): string {
  if (intensity > 0.85) return '@';
  if (intensity > 0.7) return '#';
  if (intensity > 0.55) return '*';
  if (intensity > 0.4) return 'o';
  if (intensity > 0.25) return '+';
  if (intensity > 0.14) return ';';
  return '.';
}
