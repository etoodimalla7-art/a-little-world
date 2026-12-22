import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

/**
 * Séquence 11 — Deux mains 3D anatomiques qui se rapprochent lentement :
 * Main gauche marquée `kind = 6.0`, main droite marquée `kind = 7.0`.
 * Le shader GLSL fait glisser progressivement les deux mains l'une vers l'autre
 * (`uHandsMeet`) jusqu'au contact lumineux des doigts au centre !
 */
export function generateHandsShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const ivory = new THREE.Color('#fff5ea');
  const champagne = new THREE.Color('#f7d8a3');
  const rose = new THREE.Color('#f7a4bd');
  const blush = new THREE.Color('#ffd0df');

  const tmp = new THREE.Color();

  const buildHand = (side: -1 | 1, kindTag: number, samples: number) => {
    // Chaque main est construite avec son bout des doigts quasiment au centre (x = side * 0.12)
    // afin que uHandsMeet=0 les écarte gracieusement et uHandsMeet=1 les réunisse !
    const palmCenterX = side * 1.65;
    const wristX = side * 2.85;
    const forearmX = side * 4.55;
    const tiltY = side * -0.06;

    // 1) Avant-bras fuselé
    b.addSegment(forearmX, -0.35 + tiltY, 0, wristX, -0.1 + tiltY, 0, Math.floor(samples * 0.18), champagne, 0.25, 0.62, kindTag, 0.24, 0.92);
    // 2) Poignet & paume sculptée (légère courbure anatomique)
    b.addEllipsoid(palmCenterX, 0.02, 0.05, 0.92, 0.56, 0.26, Math.floor(samples * 0.28), side < 0 ? champagne : rose, 0.28, 0.8, kindTag, true, 1.08);
    // Contours doux de la paume
    b.addEllipsoid(palmCenterX, 0.02, 0.05, 0.94, 0.58, 0.28, Math.floor(samples * 0.1), ivory, 0.22, 0.45, kindTag, true, 1.2);

    // 3) 4 doigts articulés (index, majeur, annulaire, auriculaire) tendus et légèrement courbés
    const fingerSpecs = [
      { yBase: 0.4, zBase: -0.02, len: 1.48, yMid: 0.56, yTip: 0.48, tipX: side * 0.14 },  // Index (se touchent !)
      { yBase: 0.14, zBase: 0.04, len: 1.62, yMid: 0.22, yTip: 0.04, tipX: side * 0.08 },  // Majeur
      { yBase: -0.12, zBase: 0.02, len: 1.44, yMid: -0.1, yTip: -0.34, tipX: side * 0.22 }, // Annulaire
      { yBase: -0.36, zBase: -0.04, len: 1.15, yMid: -0.4, yTip: -0.62, tipX: side * 0.52 }, // Auriculaire
    ];

    const perFinger = Math.floor((samples * 0.34) / fingerSpecs.length);
    for (const f of fingerSpecs) {
      const startX = palmCenterX - side * 0.72;
      const midX = THREE.MathUtils.lerp(startX, f.tipX, 0.55);
      const midZ = f.zBase + 0.12;
      const tipZ = f.zBase + 0.04;

      const s1 = Math.floor(perFinger * 0.52);
      const s2 = perFinger - s1;

      tmp.copy(side < 0 ? champagne : blush).lerp(ivory, 0.45);
      b.addSegment(startX, f.yBase, f.zBase, midX, f.yMid, midZ, s1, tmp, 0.26, 0.88, kindTag, 0.09, 1.18);
      b.addSegment(midX, f.yMid, midZ, f.tipX, f.yTip, tipZ, s2, ivory, 0.27, 0.94, kindTag, 0.07, 1.32);
      // Bout du doigt lumineux
      b.addEllipsoid(f.tipX, f.yTip, tipZ, 0.085, 0.085, 0.085, 16, ivory, 0.34, 0.96, kindTag, false, 1.48);
    }

    // 4) Pouce naturel opposable (2 phalanges)
    const thumbBaseX = palmCenterX - side * 0.18;
    const thumbMidX = thumbBaseX - side * 0.42;
    const thumbTipX = thumbMidX - side * 0.34;
    b.addSegment(thumbBaseX, 0.42, 0.18, thumbMidX, 0.78, 0.32, Math.floor(samples * 0.05), tmp, 0.26, 0.86, kindTag, 0.08, 1.15);
    b.addSegment(thumbMidX, 0.78, 0.32, thumbTipX, 0.96, 0.24, Math.floor(samples * 0.05), ivory, 0.26, 0.92, kindTag, 0.06, 1.28);
  };

  buildHand(-1, 6.0, Math.floor(count * 0.44));
  buildHand(1, 7.0, Math.floor(count * 0.44));

  // Éclat central discret au point de rencontre
  b.addEllipsoid(0, 0.35, 0.04, 0.22, 0.22, 0.22, 65, ivory, 0.38, 0.85, 4.0, false, 1.65);

  b.fillRemainingWithHalo(champagne, rose, 0.15);
  return b.build();
}
