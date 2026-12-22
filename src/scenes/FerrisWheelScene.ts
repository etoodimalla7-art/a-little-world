import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

export const WHEEL_CENTER_Y = 0.55;

/**
 * Séquence 06 — Grande Roue 3D majestueuse :
 * Double jante circulaire avec treillis, 16 rayons, moyeu central lumineux,
 * 14 cabines suspendues (dont 2 délicatement éclairées en or-rose),
 * le tout tournant doucement à l'intérieur de ses pieds fixes en A (GPU !).
 * Les éléments mobiles sont marqués `kind = 5.0`, les supports fixes `kind = 3.0`.
 */
export function generateFerrisWheelShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const gold = new THREE.Color('#f7d89c');
  const ivory = new THREE.Color('#fff7eb');
  const amber = new THREE.Color('#df9952');
  const roseGlow = new THREE.Color('#ff9eb8');
  const steel = new THREE.Color('#b69771');

  const R = 3.05;
  const RInner = 2.68;
  const halfDepth = 0.46;
  const floorY = -3.05;
  const cy = WHEEL_CENTER_Y;

  // 1) Double jante circulaire mobile (kind = 5.0 -> rotation Z continue sur GPU !)
  b.addRing(0, cy, -halfDepth, R, 0.045, Math.floor(count * 0.12), 'xy', gold, 0.27, 0.9, 5.0, 1.2);
  b.addRing(0, cy, halfDepth, R, 0.045, Math.floor(count * 0.12), 'xy', gold, 0.27, 0.9, 5.0, 1.2);
  b.addRing(0, cy, -halfDepth, RInner, 0.035, Math.floor(count * 0.07), 'xy', amber, 0.22, 0.72, 5.0, 1.0);
  b.addRing(0, cy, halfDepth, RInner, 0.035, Math.floor(count * 0.07), 'xy', amber, 0.22, 0.72, 5.0, 1.0);

  // 2) Moyeu central rayonnant
  b.addEllipsoid(0, cy, 0, 0.34, 0.34, halfDepth + 0.18, Math.floor(count * 0.04), ivory, 0.32, 0.95, 5.0, true, 1.38);

  // 3) 16 rayons & treillis latéral
  const spokes = 16;
  for (let s = 0; s < spokes && b.remaining > 0; s++) {
    const a = (s / spokes) * Math.PI * 2;
    const tx = Math.cos(a) * R;
    const ty = cy + Math.sin(a) * R;
    b.addSegment(0, cy, -halfDepth, tx, ty, -halfDepth, 22, amber, 0.2, 0.65, 5.0, 0.015, 0.95);
    b.addSegment(0, cy, halfDepth, tx, ty, halfDepth, 22, amber, 0.2, 0.65, 5.0, 0.015, 0.95);
    b.addSegment(tx, ty, -halfDepth, tx, ty, halfDepth, 10, ivory, 0.22, 0.75, 5.0, 0.01, 1.05);
  }

  // 4) 14 cabines suspendues (2 cabines adjacentes subtilement illuminées en rose-or !)
  const cabins = 14;
  for (let c = 0; c < cabins && b.remaining > 0; c++) {
    const a = (c / cabins) * Math.PI * 2;
    const cx = Math.cos(a) * (R + 0.16);
    const py = cy + Math.sin(a) * (R + 0.16);
    const isCouple = c === 3 || c === 4;
    const cabCol = isCouple ? roseGlow : ivory;
    const bright = isCouple ? 1.55 : 1.05;
    b.addEllipsoid(cx, py, 0, 0.24, 0.29, 0.26, isCouple ? 72 : 42, cabCol, isCouple ? 0.36 : 0.26, isCouple ? 0.96 : 0.8, 5.0, true, bright);
    if (isCouple) {
      b.addEllipsoid(cx, py, 0, 0.1, 0.12, 0.1, 18, ivory, 0.45, 0.98, 5.0, false, 1.7);
    }
  }

  // 5) Piliers fixes en A (kind = 3.0 -> immobiles pendant que la roue tourne !)
  const footSpreadX = 2.05;
  const footSpreadZ = halfDepth + 0.48;
  const perLeg = Math.floor(count * 0.045);
  b.addSegment(0, cy, -halfDepth - 0.12, -footSpreadX, floorY, -footSpreadZ, perLeg, steel, 0.24, 0.74, 3.0, 0.015, 0.95);
  b.addSegment(0, cy, -halfDepth - 0.12, footSpreadX, floorY, -footSpreadZ, perLeg, steel, 0.24, 0.74, 3.0, 0.015, 0.95);
  b.addSegment(0, cy, halfDepth + 0.12, -footSpreadX, floorY, footSpreadZ, perLeg, steel, 0.24, 0.74, 3.0, 0.015, 0.95);
  b.addSegment(0, cy, halfDepth + 0.12, footSpreadX, floorY, footSpreadZ, perLeg, steel, 0.24, 0.74, 3.0, 0.015, 0.95);
  // Base horizontale d'ancrage
  b.addSegment(-footSpreadX - 0.4, floorY, -footSpreadZ, footSpreadX + 0.4, floorY, -footSpreadZ, 30, steel, 0.2, 0.5, 3.0, 0.015, 0.8);
  b.addSegment(-footSpreadX - 0.4, floorY, footSpreadZ, footSpreadX + 0.4, floorY, footSpreadZ, 30, steel, 0.2, 0.5, 3.0, 0.015, 0.8);

  b.fillRemainingWithHalo(gold, roseGlow, cy);
  return b.build();
}
