import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

/**
 * Séquence 13 — Symbole Infini 3D tressé (lemniscate volumétrique) :
 * Courbe continue en 8 avec véritable relief 3D et flux de particules lumineuses
 * parcourant sans cesse les deux boucles.
 */
export function generateInfinityShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const ivory = new THREE.Color('#fff7ec');
  const gold = new THREE.Color('#f7d89c');
  const rose = new THREE.Color('#f7a4be');
  const blush = new THREE.Color('#ffd3e1');
  const tmp = new THREE.Color();

  const ribbonCount = Math.floor(count * 0.84);
  const scaleX = 4.1;
  const scaleY = 2.05;
  const scaleZ = 1.05;

  for (let i = 0; i < ribbonCount && b.remaining > 0; i++) {
    const t = (i / ribbonCount) * Math.PI * 2;
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    const denom = 1 + sinT * sinT;

    // Lemniscate de Bernoulli avec relief sinusoïdal en Z
    const cx = (scaleX * cosT) / denom;
    const cy = (scaleY * sinT * cosT * 1.45) / denom;
    const cz = Math.sin(t) * scaleZ;

    // Tube volumétrique tressé autour de la trajectoire
    const strand = i % 3;
    const braidAngle = t * 6 + strand * ((Math.PI * 2) / 3);
    const tubeR = 0.14 + Math.random() * 0.22;
    const ox = Math.cos(braidAngle) * tubeR;
    const oy = Math.sin(braidAngle) * tubeR;
    const oz = Math.sin(braidAngle + 1.1) * tubeR;

    const blend = 0.5 + 0.5 * Math.sin(t * 2);
    tmp.copy(gold).lerp(rose, blend);
    if (strand === 0) tmp.lerp(ivory, 0.52);
    else if (strand === 2) tmp.lerp(blush, 0.35);

    b.add(
      cx + ox,
      cy + oy,
      cz + oz,
      tmp,
      strand === 0 ? 0.3 + Math.random() * 0.16 : 0.24 + Math.random() * 0.18,
      strand === 0 ? 0.92 : 0.68,
      4.0, // kind=4 -> pulsation continue glissant sur la boucle !
      strand === 0 ? 1.32 : 1.05,
    );
  }

  b.fillRemainingWithHalo(gold, rose, 0);
  return b.build();
}
