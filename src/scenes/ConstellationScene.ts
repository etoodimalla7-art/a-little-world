import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

/**
 * Séquence 07 — Deux étoiles éloignées reliées par une constellation vivante :
 * Chaque étoile possède un noyau sphérique radieux + longues branches cristallines.
 * Un arc de constellation relie les deux mondes avec impulsions lumineuses continues.
 */
export function generateConstellationShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const starWhite = new THREE.Color('#fffaf0');
  const gold = new THREE.Color('#f7d89c');
  const rose = new THREE.Color('#f6b0c4');
  const celestialBlue = new THREE.Color('#c8d9ff');

  const starA = new THREE.Vector3(-3.85, 0.65, -0.8);
  const starB = new THREE.Vector3(3.85, -0.25, 0.7);

  const buildStar = (center: THREE.Vector3, mainCol: THREE.Color, samples: number) => {
    // Noyau lumineux compact
    b.addEllipsoid(center.x, center.y, center.z, 0.42, 0.42, 0.42, Math.floor(samples * 0.28), starWhite, 0.36, 0.96, 2.0, false, 1.55);
    // Halo sphérique
    b.addEllipsoid(center.x, center.y, center.z, 1.05, 1.05, 1.05, Math.floor(samples * 0.22), mainCol, 0.26, 0.56, 1.0, true, 1.15);
    // 6 longues branches en 3D
    const dirs = [
      [1, 0, 0], [-1, 0, 0],
      [0, 1, 0], [0, -1, 0],
      [0, 0, 1], [0, 0, -1],
    ];
    const perRay = Math.floor((samples * 0.5) / dirs.length);
    for (const [dx, dy, dz] of dirs) {
      const len = dy !== 0 ? 1.85 : 1.55;
      for (let i = 0; i < perRay && b.remaining > 0; i++) {
        const t = Math.pow(i / Math.max(1, perRay - 1), 0.72);
        const r = t * len;
        b.add(
          center.x + dx * r + (Math.random() - 0.5) * 0.05 * (1 - t),
          center.y + dy * r + (Math.random() - 0.5) * 0.05 * (1 - t),
          center.z + dz * r + (Math.random() - 0.5) * 0.05 * (1 - t),
          i < perRay * 0.35 ? starWhite : mainCol,
          0.34 * (1 - t * 0.55),
          0.95 * (1 - t * 0.58),
          2.0,
          1.35 - t * 0.35,
        );
      }
    }
  };

  buildStar(starA, gold, Math.floor(count * 0.26));
  buildStar(starB, rose, Math.floor(count * 0.26));

  // Arc de constellation reliant les deux étoiles avec 7 nœuds brillants
  const arcSamples = Math.floor(count * 0.26);
  const ctrl = new THREE.Vector3(0, 2.05, 0.15);
  const curve = new THREE.QuadraticBezierCurve3(starA, ctrl, starB);
  const tmpPt = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  for (let i = 0; i < arcSamples && b.remaining > 0; i++) {
    const t = i / Math.max(1, arcSamples - 1);
    curve.getPoint(t, tmpPt);
    const spread = 0.06 + Math.sin(t * Math.PI) * 0.16;
    tmpCol.copy(gold).lerp(rose, t);
    if (i % 5 === 0) tmpCol.lerp(starWhite, 0.65);
    b.add(
      tmpPt.x + (Math.random() - 0.5) * spread,
      tmpPt.y + (Math.random() - 0.5) * spread,
      tmpPt.z + (Math.random() - 0.5) * spread,
      tmpCol,
      0.24 + (i % 9 === 0 ? 0.16 : 0),
      0.66 + Math.sin(t * Math.PI) * 0.28,
      4.0, // kind=4 -> pulsation lumineuse progressive le long du fil !
      1.18,
    );
  }

  // Petites étoiles relais sur le chemin
  for (let n = 1; n <= 6; n++) {
    const t = n / 7;
    curve.getPoint(t, tmpPt);
    tmpPt.y += (n % 2 === 0 ? 0.45 : -0.42);
    b.addEllipsoid(tmpPt.x, tmpPt.y, tmpPt.z, 0.12, 0.12, 0.12, 26, starWhite, 0.34, 0.92, 2.0, false, 1.4);
  }

  b.fillRemainingWithHalo(celestialBlue, gold, 0.2);
  return b.build();
}
