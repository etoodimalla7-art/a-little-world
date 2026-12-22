import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

/**
 * Séquence 08 — Deux silhouettes humaines marchant côte à côte :
 * Formes 3D douces et reconnaissables (tête, buste, bras balancés, jambes en pas),
 * proches l'une de l'autre sur une allée étoilée bordée de petites lanternes dorées.
 */
export function generateWalkShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const ivory = new THREE.Color('#fff4e8');
  const gold = new THREE.Color('#f7d598');
  const rose = new THREE.Color('#f7a8bf');
  const mist = new THREE.Color('#9e8eb0');

  const floorY = -2.25;

  const buildPerson = (
    ox: number,
    oz: number,
    heightScale: number,
    col: THREE.Color,
    samples: number,
    stridePhase: number,
    isLeft: boolean,
  ) => {
    const s = heightScale;
    const headY = floorY + 3.05 * s;
    // Tête 3D
    b.addEllipsoid(ox, headY, oz, 0.27 * s, 0.31 * s, 0.27 * s, Math.floor(samples * 0.18), ivory, 0.26, 0.9, 1.0, true, 1.24);
    // Cou + épaules + torse sculptural
    b.addEllipsoid(ox, floorY + 2.15 * s, oz, 0.34 * s, 0.62 * s, 0.22 * s, Math.floor(samples * 0.32), col, 0.27, 0.82, 1.0, true, 1.1);
    // Hanches / manteau léger
    b.addEllipsoid(ox, floorY + 1.48 * s, oz, 0.31 * s, 0.38 * s, 0.21 * s, Math.floor(samples * 0.14), col, 0.25, 0.72, 1.0, true, 0.98);

    // Jambes en légère marche
    const legA = Math.sin(stridePhase) * 0.24 * s;
    const legB = -legA;
    b.addSegment(ox - 0.14 * s, floorY + 1.38 * s, oz, ox - 0.16 * s, floorY + 0.04, oz + legA, Math.floor(samples * 0.11), col, 0.26, 0.84, 1.0, 0.04, 1.06);
    b.addSegment(ox + 0.14 * s, floorY + 1.38 * s, oz, ox + 0.16 * s, floorY + 0.04, oz + legB, Math.floor(samples * 0.11), col, 0.26, 0.84, 1.0, 0.04, 1.06);

    // Bras (les deux bras intérieurs se rejoignent tendrement au centre !)
    const shoulderY = floorY + 2.52 * s;
    const outerSign = isLeft ? -1 : 1;
    b.addSegment(
      ox + outerSign * 0.35 * s,
      shoulderY,
      oz,
      ox + outerSign * 0.42 * s,
      floorY + 1.45 * s,
      oz - legA * 0.7,
      Math.floor(samples * 0.07),
      ivory,
      0.22,
      0.78,
      1.0,
      0.03,
      1.1,
    );
    // Bras intérieur tendant vers l'autre personne
    b.addSegment(
      ox - outerSign * 0.32 * s,
      shoulderY,
      oz,
      0,
      floorY + 1.62,
      0,
      Math.floor(samples * 0.07),
      ivory,
      0.24,
      0.9,
      2.0,
      0.025,
      1.3,
    );
  };

  buildPerson(-0.62, -0.05, 1.05, gold, Math.floor(count * 0.33), 0.3, true);
  buildPerson(0.58, 0.06, 0.96, rose, Math.floor(count * 0.32), -0.35, false);

  // Petit éclat chaud là où leurs mains se frôlent
  b.addEllipsoid(0, floorY + 1.62, 0, 0.18, 0.18, 0.18, 45, ivory, 0.38, 0.95, 2.0, false, 1.5);

  // Allée lumineuse sous leurs pas + lanternes douces
  const pathCount = Math.floor(count * 0.18);
  for (let i = 0; i < pathCount && b.remaining > 0; i++) {
    const z = -6.5 + Math.random() * 13;
    const x = (Math.random() - 0.5) * 3.8;
    const edge = Math.abs(x) > 1.55;
    b.add(x, floorY, z, edge ? gold : mist, edge ? 0.28 : 0.2, edge ? 0.56 : 0.22, 3.0, edge ? 1.1 : 0.72);
  }

  for (let l = -2; l <= 2; l++) {
    const lz = l * 2.4;
    b.addEllipsoid(-2.35, floorY + 1.05, lz, 0.16, 0.16, 0.16, 20, gold, 0.4, 0.88, 4.0, false, 1.38);
    b.addEllipsoid(2.35, floorY + 1.05, lz, 0.16, 0.16, 0.16, 20, gold, 0.4, 0.88, 4.0, false, 1.38);
  }

  b.fillRemainingWithHalo(gold, rose, -0.3);
  return b.build();
}
