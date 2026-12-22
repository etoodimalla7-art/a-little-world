export type SceneId =
  | 'envelope'
  | 'garden'
  | 'park'
  | 'bouquet'
  | 'fireworks'
  | 'finale';

export interface AsciiNode {
  char: string;
  color: string;
  /** Current position in normalized canvas coordinates (-1..1 around center or 0..1) */
  x: number;
  y: number;
  /** Target position in normalized viewport space (0..1) */
  tx: number;
  ty: number;
  /** Velocity in normalized units per second */
  vx: number;
  vy: number;
  /** Font scale multiplier (1 = base cell size) */
  scale: number;
  alpha: number;
  targetAlpha: number;
  depth: number;
  phase: number;
  glow: number;
  /** Optional interactive or semantic tag */
  tag?: string;
}

export interface GardenMemory {
  id: 'restaurant' | 'walks' | 'cinema' | 'study';
  title: string;
  text: string;
  cx: number;
  cy: number;
  color: string;
  accent: string;
  radius: number;
}

export interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
  drag: number;
  trail: { x: number; y: number }[];
  isRocket?: boolean;
  shape?: BurstShape;
}

export type BurstShape = 'chrysanthemum' | 'willow' | 'ring' | 'heart' | 'sparkle';

export type ParkReaction = 'none' | 'brave' | 'think' | 'pray';

export interface SceneDescriptor {
  id: SceneId;
  label: string;
  index: number;
}

export const SCENES: SceneDescriptor[] = [
  { id: 'envelope', label: 'Enveloppe', index: 0 },
  { id: 'garden', label: 'Jardin', index: 1 },
  { id: 'park', label: 'Parc', index: 2 },
  { id: 'bouquet', label: 'Bouquet', index: 3 },
  { id: 'fireworks', label: 'Feux', index: 4 },
  { id: 'finale', label: 'Bisou', index: 5 },
];
