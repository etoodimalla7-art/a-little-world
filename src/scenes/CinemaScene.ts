import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

/**
 * Séquence 10 — Scène de cinéma 3D :
 * Projecteur rétro avec double bobine et lentille lumineuse,
 * cône volumétrique de poussière illuminée projetant vers un grand écran courbé,
 * et silhouettes de fauteuils alignés au premier plan.
 */
export function generateCinemaShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const ivory = new THREE.Color('#fff5e6');
  const gold = new THREE.Color('#f7d596');
  const beamWarm = new THREE.Color('#ffebc8');
  const screenGlow = new THREE.Color('#e8f0ff');
  const rose = new THREE.Color('#f4a6be');
  const seatDark = new THREE.Color('#6a586f');

  // Position du projecteur (gauche arrière) et du grand écran (droite/fond)
  const projPos = new THREE.Vector3(-3.8, -0.3, 1.2);
  const screenCenter = new THREE.Vector3(1.65, 0.75, -1.65);
  const screenW = 4.6;
  const screenH = 2.65;

  // 1) Projecteur + double bobine
  const bodyCount = Math.floor(count * 0.08);
  for (let i = 0; i < bodyCount && b.remaining > 0; i++) {
    b.add(
      projPos.x + (Math.random() - 0.5) * 1.1,
      projPos.y + (Math.random() - 0.5) * 0.72,
      projPos.z + (Math.random() - 0.5) * 0.75,
      gold,
      0.24,
      0.72,
      3.0,
      0.98,
    );
  }
  b.addRing(projPos.x - 0.28, projPos.y + 0.72, projPos.z, 0.44, 0.03, 55, 'xy', gold, 0.25, 0.88, 2.0, 1.18);
  b.addRing(projPos.x + 0.36, projPos.y + 0.76, projPos.z, 0.4, 0.03, 55, 'xy', gold, 0.25, 0.88, 2.0, 1.18);
  // Lentille brillante
  const lensPos = new THREE.Vector3(projPos.x + 0.62, projPos.y + 0.08, projPos.z - 0.2);
  b.addEllipsoid(lensPos.x, lensPos.y, lensPos.z, 0.16, 0.16, 0.16, 48, ivory, 0.42, 0.98, 2.0, false, 1.72);

  // 2) Écran de cinéma 3D légèrement incurvé + cadre lumineux
  const scrW2 = screenW * 0.5;
  const scrH2 = screenH * 0.5;
  const edgePts = Math.floor(count * 0.05);
  b.addSegment(screenCenter.x - scrW2, screenCenter.y + scrH2, screenCenter.z, screenCenter.x + scrW2, screenCenter.y + scrH2, screenCenter.z, edgePts, ivory, 0.28, 0.92, 2.0, 0.015, 1.32);
  b.addSegment(screenCenter.x - scrW2, screenCenter.y - scrH2, screenCenter.z, screenCenter.x + scrW2, screenCenter.y - scrH2, screenCenter.z, edgePts, ivory, 0.28, 0.92, 2.0, 0.015, 1.32);
  b.addSegment(screenCenter.x - scrW2, screenCenter.y - scrH2, screenCenter.z, screenCenter.x - scrW2, screenCenter.y + scrH2, screenCenter.z, Math.floor(edgePts * 0.6), ivory, 0.28, 0.9, 2.0, 0.015, 1.28);
  b.addSegment(screenCenter.x + scrW2, screenCenter.y - scrH2, screenCenter.z, screenCenter.x + scrW2, screenCenter.y + scrH2, screenCenter.z, Math.floor(edgePts * 0.6), ivory, 0.28, 0.9, 2.0, 0.015, 1.28);

  const scrFill = Math.floor(count * 0.16);
  for (let i = 0; i < scrFill && b.remaining > 0; i++) {
    const u = Math.random() * 2 - 1;
    const v = Math.random() * 2 - 1;
    const curveZ = -Math.pow(Math.abs(u), 2) * 0.35;
    b.add(
      screenCenter.x + u * scrW2,
      screenCenter.y + v * scrH2,
      screenCenter.z + curveZ,
      Math.random() < 0.35 ? rose : screenGlow,
      0.22,
      0.34 + (1 - Math.hypot(u, v) * 0.35) * 0.24,
      1.0,
      0.95,
    );
  }

  // 3) Faisceau volumétrique de lumière traversé de poussières flottantes
  const beamCount = Math.floor(count * 0.3);
  const targetPt = new THREE.Vector3();
  for (let i = 0; i < beamCount && b.remaining > 0; i++) {
    const t = Math.pow(Math.random(), 0.72);
    const u = Math.random() * 2 - 1;
    const v = Math.random() * 2 - 1;
    targetPt.set(
      screenCenter.x + u * scrW2 * 0.95,
      screenCenter.y + v * scrH2 * 0.92,
      screenCenter.z,
    );
    const isConeEdge = Math.abs(u) > 0.85 || Math.abs(v) > 0.85;
    b.add(
      THREE.MathUtils.lerp(lensPos.x, targetPt.x, t),
      THREE.MathUtils.lerp(lensPos.y, targetPt.y, t),
      THREE.MathUtils.lerp(lensPos.z, targetPt.z, t),
      beamWarm,
      isConeEdge ? 0.24 : 0.2,
      (isConeEdge ? 0.42 : 0.16) * (1 - t * 0.35),
      4.0,
      1.08,
    );
  }

  // 4) Rangée de fauteuils de cinéma en silhouette au premier plan
  const seatY = -2.2;
  for (let s = -2; s <= 2; s++) {
    const sx = 0.2 + s * 1.15;
    const sz = 1.9 + Math.abs(s) * 0.15;
    b.addEllipsoid(sx, seatY + 0.55, sz, 0.44, 0.5, 0.2, 54, seatDark, 0.26, 0.62, 3.0, true, 0.85);
    b.addEllipsoid(sx, seatY + 0.1, sz + 0.2, 0.42, 0.12, 0.3, 28, seatDark, 0.22, 0.48, 3.0, true, 0.75);
  }

  b.fillRemainingWithHalo(gold, rose, 0.4);
  return b.build();
}
