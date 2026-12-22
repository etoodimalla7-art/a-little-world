import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

/**
 * Séquence 12 — Papillon lumineux 3D :
 * Corps fin, antennes courbées, grandes ailes antérieures et postérieures nervurées.
 * Aile gauche (`kind = 6.0`) et aile droite (`kind = 5.0`) battent symétriquement sur GPU !
 */
export function generateButterflyShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const ivory = new THREE.Color('#fff5eb');
  const champagne = new THREE.Color('#f7d89d');
  const rose = new THREE.Color('#f79dbb');
  const deepRose = new THREE.Color('#c83b68');
  const tmp = new THREE.Color();

  // 1) Corps fin + thorax + abdomen + 2 antennes délicates
  b.addSegment(0, -1.25, 0, 0, 0.88, 0.08, Math.floor(count * 0.05), ivory, 0.28, 0.94, 1.0, 0.08, 1.25);
  b.addEllipsoid(0, 0.32, 0.04, 0.16, 0.42, 0.14, Math.floor(count * 0.025), champagne, 0.28, 0.92, 1.0, false, 1.3);

  // Antennes courbes
  for (const s of [-1, 1]) {
    for (let i = 0; i < 36 && b.remaining > 0; i++) {
      const t = i / 35;
      b.add(
        s * (0.05 + Math.pow(t, 1.25) * 0.62),
        0.92 + t * 0.92,
        0.1 + Math.sin(t * Math.PI) * 0.22,
        champagne,
        0.22,
        0.85,
        2.0,
        1.28,
      );
    }
    b.addEllipsoid(s * 0.67, 1.84, 0.1, 0.07, 0.07, 0.07, 12, ivory, 0.32, 0.96, 2.0, false, 1.48);
  }

  // 2) Ailes symétriques sculptées en 3D
  const wingSamples = Math.floor((count * 0.78) / 2);
  const buildWing = (side: -1 | 1, kindTag: number) => {
    for (let i = 0; i < wingSamples && b.remaining > 0; i++) {
      // Distribution : 62% aile supérieure ample, 38% aile inférieure arrondie
      const isUpper = i < wingSamples * 0.62;
      const isRim = Math.random() < 0.32;

      const u = isRim ? 0.9 + Math.random() * 0.1 : Math.pow(Math.random(), 0.72);
      let wx = 0;
      let wy = 0;
      let wz = 0;

      if (isUpper) {
        // Aile antérieure majestueuse
        const ang = Math.random() * 1.18 - 0.08;
        const maxR = 3.55 * Math.pow(Math.sin(ang * 1.22 + 0.25), 0.78) * (1 + 0.06 * Math.sin(ang * 12));
        const r = u * maxR;
        wx = side * (0.1 + Math.cos(ang) * r);
        wy = 0.25 + Math.sin(ang) * r * 0.92;
        wz = Math.sin(u * Math.PI) * 0.22 - Math.abs(ang - 0.5) * 0.12;
      } else {
        // Aile postérieure délicate
        const ang = -0.15 - Math.random() * 1.25;
        const maxR = 2.45 * Math.pow(Math.sin(Math.abs(ang) * 1.12 + 0.2), 0.8) * (1 + 0.07 * Math.sin(ang * 10));
        const r = u * maxR;
        wx = side * (0.08 + Math.cos(ang) * r * 0.92);
        wy = -0.12 + Math.sin(ang) * r;
        wz = Math.sin(u * Math.PI) * 0.16;
      }

      if (isRim) {
        tmp.copy(champagne).lerp(ivory, 0.55);
      } else if (u < 0.38) {
        tmp.copy(deepRose).lerp(rose, u / 0.38);
      } else {
        tmp.copy(rose).lerp(champagne, (u - 0.38) / 0.62 * 0.75);
      }

      b.add(
        wx,
        wy,
        wz,
        tmp,
        isRim ? 0.3 + Math.random() * 0.16 : 0.24 + Math.random() * 0.22,
        isRim ? 0.92 : 0.54 + u * 0.32,
        kindTag,
        isRim ? 1.38 : 1.0 + u * 0.22,
      );
    }
  };

  buildWing(-1, 6.0);
  buildWing(1, 5.0);

  // Sillage scintillant s'élevant sous le papillon
  const trailCount = Math.floor(count * 0.08);
  for (let i = 0; i < trailCount && b.remaining > 0; i++) {
    const t = Math.random();
    b.add(
      Math.sin(t * 7) * 0.65 + (Math.random() - 0.5) * 0.9,
      -0.8 - t * 3.2,
      -0.4 - t * 1.8 + (Math.random() - 0.5) * 0.6,
      t < 0.5 ? champagne : rose,
      0.22 + (1 - t) * 0.16,
      (1 - t) * 0.68,
      0.0,
      1.15,
    );
  }

  b.fillRemainingWithHalo(champagne, rose, 0.2);
  return b.build();
}
