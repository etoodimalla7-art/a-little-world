import * as THREE from 'three';
import { ShapeBuilder, sampleTextPoints, type ParticleShapeData } from './geometryHelpers';

/**
 * Séquence 04 — Billet d'attraction 3D perforé :
 * Bordures lumineuses doubles, encoches latérales semi-circulaires,
 * ligne de découpe pointillée et inscription gravée lisible :
 *   ADMIT TWO
 *   OUR NEXT ADVENTURE
 */
export function generateTicketShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const gold = new THREE.Color('#f6d38b');
  const champagne = new THREE.Color('#fff2d6');
  const amber = new THREE.Color('#e29a4f');
  const roseTint = new THREE.Color('#f3a5bc');
  const deepGold = new THREE.Color('#8f6230');
  const tmp = new THREE.Color();

  const halfW = 3.85;
  const halfH = 1.9;
  const depth = 0.28;
  const notchR = 0.42;
  const stubX = halfW * 0.48; // Ligne de perforation du talon détachable

  // 1) Contour extérieur perforé avec encoches semi-circulaires à gauche & à droite
  const outerSamples = Math.floor(count * 0.22);
  const addEdgePoint = (x: number, y: number, z: number, bright = 1.25) => {
    tmp.copy(gold).lerp(champagne, Math.random() * 0.65);
    b.add(x, y, z, tmp, 0.3 + Math.random() * 0.16, 0.88, 2.0, bright);
  };

  for (let i = 0; i < outerSamples && b.remaining > 0; i++) {
    const faceZ = (i % 2 === 0 ? 1 : -1) * (depth * 0.5);
    const side = i % 4;
    if (side === 0) {
      // Bord supérieur
      const x = -halfW + Math.random() * halfW * 2;
      addEdgePoint(x, halfH, faceZ);
    } else if (side === 1) {
      // Bord inférieur
      const x = -halfW + Math.random() * halfW * 2;
      addEdgePoint(x, -halfH, faceZ);
    } else {
      // Bords latéraux avec encoche semi-circulaire centrale
      const sx = side === 2 ? -halfW : halfW;
      const y = -halfH + Math.random() * halfH * 2;
      if (Math.abs(y) < notchR) {
        const ang = Math.asin(THREE.MathUtils.clamp(y / notchR, -1, 1));
        const nx = sx + (side === 2 ? 1 : -1) * Math.cos(ang) * notchR;
        addEdgePoint(nx, y, faceZ, 1.35);
      } else {
        addEdgePoint(sx, y, faceZ);
      }
    }
  }

  // 2) Cadre intérieur ornemental gravé
  const innerW = halfW - 0.32;
  const innerH = halfH - 0.28;
  const innerN = Math.floor(count * 0.08);
  b.addSegment(-innerW, innerH, depth * 0.52, innerW, innerH, depth * 0.52, innerN / 4, champagne, 0.24, 0.72, 2.0, 0.01, 1.1);
  b.addSegment(-innerW, -innerH, depth * 0.52, innerW, -innerH, depth * 0.52, innerN / 4, champagne, 0.24, 0.72, 2.0, 0.01, 1.1);
  b.addSegment(-innerW, -innerH, depth * 0.52, -innerW, innerH, depth * 0.52, innerN / 4, amber, 0.24, 0.7, 2.0, 0.01, 1.0);
  b.addSegment(innerW, -innerH, depth * 0.52, innerW, innerH, depth * 0.52, innerN / 4, amber, 0.24, 0.7, 2.0, 0.01, 1.0);

  // 3) Ligne de perforation verticale (talon du billet)
  const dashes = 13;
  for (let d = 0; d < dashes; d++) {
    const y0 = -innerH + (d / dashes) * (innerH * 2);
    const y1 = y0 + (innerH * 2) / (dashes * 2.1);
    b.addSegment(stubX, y0, depth * 0.54, stubX, y1, depth * 0.54, 8, champagne, 0.24, 0.82, 2.0, 0.008, 1.2);
  }

  // 4) Typographie gravée NETTE et parfaitement lisible
  const textMax = Math.floor(count * 0.34);
  const textPts = sampleTextPoints(
    [
      { text: 'ADMIT TWO', yNorm: 0.34, fontSize: 66, weight: '700' },
      { text: 'OUR NEXT', yNorm: 0.61, fontSize: 42, weight: '500' },
      { text: 'ADVENTURE', yNorm: 0.78, fontSize: 42, weight: '500' },
    ],
    560,
    240,
    (halfW + stubX) * 0.9,
    halfH * 1.65,
    textMax,
  );
  const textCenterX = (-halfW + stubX) * 0.5;
  for (let i = 0; i < textPts.length && b.remaining > 0; i++) {
    const pt = textPts[i];
    const isTop = pt.y > 0.15;
    tmp.copy(isTop ? champagne : gold).lerp(isTop ? gold : roseTint, Math.random() * 0.25);
    b.add(textCenterX + pt.x, pt.y, depth * 0.58, tmp, 0.26, 0.94, 2.0, isTop ? 1.38 : 1.22);
  }

  // Numéro / étoile sur le talon détachable
  const stubCenterX = (stubX + halfW) * 0.5;
  const stubText = sampleTextPoints(
    [
      { text: 'N° 01', yNorm: 0.36, fontSize: 54, weight: '600' },
      { text: '★', yNorm: 0.68, fontSize: 68, weight: '400' },
    ],
    220,
    220,
    (halfW - stubX) * 0.78,
    halfH * 1.4,
    Math.floor(count * 0.06),
  );
  for (let i = 0; i < stubText.length && b.remaining > 0; i++) {
    const pt = stubText[i];
    b.add(stubCenterX + pt.x, pt.y, depth * 0.58, champagne, 0.26, 0.9, 2.0, 1.28);
  }

  // 5) Volume métallique doux (face avant/arrière + tranche)
  const plateCount = Math.floor(count * 0.22);
  for (let i = 0; i < plateCount && b.remaining > 0; i++) {
    const x = -halfW + Math.random() * halfW * 2;
    const y = -halfH + Math.random() * halfH * 2;
    if ((Math.abs(x - -halfW) < notchR || Math.abs(x - halfW) < notchR) && Math.hypot(Math.abs(x) - halfW, y) < notchR) {
      continue;
    }
    const z = (Math.random() < 0.5 ? -1 : 1) * depth * 0.45;
    const sheen = 0.5 + 0.5 * Math.sin(x * 0.7 + y * 0.5);
    tmp.copy(deepGold).lerp(amber, sheen * 0.65);
    if (Math.random() < 0.14) tmp.lerp(roseTint, 0.45);
    b.add(x, y, z, tmp, 0.24 + Math.random() * 0.18, 0.26 + sheen * 0.16, 1.0, 0.78);
  }

  b.fillRemainingWithHalo(gold, roseTint, 0);
  return b.build();
}
