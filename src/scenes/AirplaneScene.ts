import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

/**
 * Séquence 14 — Avion 3D reconnaissable + itinéraire des retrouvailles :
 * Fuselage fuselé, cockpit lumineux, ailes en flèche avec winglets,
 * deux réacteurs sous les ailes, empennage arrière, feux de navigation
 * et arc lumineux reliant deux points éloignés.
 */
export function generateAirplaneShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const ivory = new THREE.Color('#fff7ee');
  const champagne = new THREE.Color('#f7d89f');
  const rose = new THREE.Color('#f7a2bb');
  const navRed = new THREE.Color('#ff5f7a');
  const navGreen = new THREE.Color('#6ee7b7');
  const arcGold = new THREE.Color('#f3c57c');

  // Légère inclinaison en vol montant vers la droite-avant
  const planeQuat = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0.14, -0.52, 0.12, 'XYZ'),
  );
  const v = new THREE.Vector3();
  const addP = (x: number, y: number, z: number, col: THREE.Color, size: number, alpha: number, kind = 1.0, bright = 1.15) => {
    v.set(x, y, z).applyQuaternion(planeQuat);
    b.add(v.x, v.y + 0.65, v.z, col, size, alpha, kind, bright);
  };

  // 1) Fuselage tubulaire fuselé (nez à +x, queue à -x)
  const fuseCount = Math.floor(count * 0.28);
  for (let i = 0; i < fuseCount && b.remaining > 0; i++) {
    const t = Math.random() * 2 - 1; // -1 queue -> +1 nez
    const x = t * 2.95;
    let r = 0.42;
    if (t > 0.55) {
      r = 0.42 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.55) / 0.45, 2)));
    } else if (t < -0.45) {
      r = 0.42 * (1 - ((Math.abs(t) - 0.45) / 0.55) * 0.72);
    }
    const ang = Math.random() * Math.PI * 2;
    const isCockpit = t > 0.62 && t < 0.85 && Math.sin(ang) > 0.35;
    addP(
      x,
      Math.sin(ang) * r + (t < -0.45 ? (Math.abs(t) - 0.45) * 0.25 : 0),
      Math.cos(ang) * r,
      isCockpit ? rose : ivory,
      isCockpit ? 0.3 : 0.24,
      isCockpit ? 0.94 : 0.76,
      isCockpit ? 2.0 : 1.0,
      isCockpit ? 1.45 : 1.1,
    );
  }

  // 2) Grandes ailes en flèche + winglets + feux de navigation
  const wingCount = Math.floor(count * 0.3);
  for (let i = 0; i < wingCount && b.remaining > 0; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const s = Math.random(); // 0 emplanture -> 1 bout d'aile
    const chord = THREE.MathUtils.lerp(1.25, 0.34, s);
    const sweep = -s * 1.65;
    const dihedral = s * 0.24;
    const localX = 0.55 + sweep + (Math.random() - 0.5) * chord;
    const localZ = side * (0.35 + s * 3.15);
    const localY = -0.14 + dihedral;

    const isEdge = s > 0.92;
    addP(
      localX,
      localY,
      localZ,
      isEdge ? champagne : ivory,
      isEdge ? 0.3 : 0.24,
      isEdge ? 0.9 : 0.72,
      isEdge ? 2.0 : 1.0,
      isEdge ? 1.32 : 1.08,
    );
  }

  // Winglets + feux rouge (gauche) / vert (droit)
  for (const side of [-1, 1]) {
    for (let k = 0; k < 28 && b.remaining > 0; k++) {
      const t = k / 27;
      addP(-1.1 - t * 0.24, 0.1 + t * 0.58, side * 3.5, champagne, 0.26, 0.88, 2.0, 1.25);
    }
    b.addEllipsoid(
      ...(() => {
        v.set(-1.1, 0.15, side * 3.54).applyQuaternion(planeQuat);
        return [v.x, v.y + 0.65, v.z] as [number, number, number];
      })(),
      0.11,
      0.11,
      0.11,
      26,
      side < 0 ? navRed : navGreen,
      0.42,
      0.98,
      2.0,
      false,
      1.75,
    );
  }

  // 3) Deux réacteurs sous les ailes avec cœur lumineux
  for (const side of [-1, 1]) {
    for (let k = 0; k < 72 && b.remaining > 0; k++) {
      const t = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      addP(0.2 + t * 0.48, -0.36 + Math.sin(a) * 0.22, side * 1.25 + Math.cos(a) * 0.22, champagne, 0.23, 0.82, 1.0, 1.15);
    }
    v.set(-0.32, -0.36, side * 1.25).applyQuaternion(planeQuat);
    b.addEllipsoid(v.x, v.y + 0.65, v.z, 0.15, 0.15, 0.15, 22, rose, 0.36, 0.94, 4.0, false, 1.55);
  }

  // 4) Dérive verticale + stabilisateurs horizontaux
  for (let i = 0; i < Math.floor(count * 0.08) && b.remaining > 0; i++) {
    const s = Math.random();
    const chord = THREE.MathUtils.lerp(0.95, 0.36, s);
    addP(-2.25 - s * 0.72 + (Math.random() - 0.5) * chord, 0.24 + s * 1.35, 0, champagne, 0.24, 0.82, 2.0, 1.2);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < Math.floor(count * 0.04) && b.remaining > 0; i++) {
      const s = Math.random();
      addP(-2.45 - s * 0.55 + (Math.random() - 0.5) * 0.45, 0.18, side * (0.2 + s * 1.15), ivory, 0.22, 0.76, 1.0, 1.05);
    }
  }

  // 5) Ligne courbe reliant deux villes/points éloignés sous l'avion
  const ptA = new THREE.Vector3(-4.4, -2.0, -0.6);
  const ptB = new THREE.Vector3(4.4, -1.65, 0.6);
  const mid = new THREE.Vector3(0, -0.35, 0);
  const route = new THREE.QuadraticBezierCurve3(ptA, mid, ptB);
  const routePt = new THREE.Vector3();
  const routeSamples = Math.floor(count * 0.12);
  for (let i = 0; i < routeSamples && b.remaining > 0; i++) {
    const t = i / Math.max(1, routeSamples - 1);
    route.getPoint(t, routePt);
    if (i % 4 !== 0) {
      b.add(routePt.x, routePt.y, routePt.z, arcGold, 0.22, 0.58, 4.0, 1.12);
    }
  }
  b.addEllipsoid(ptA.x, ptA.y, ptA.z, 0.18, 0.18, 0.18, 36, ivory, 0.4, 0.96, 2.0, false, 1.5);
  b.addEllipsoid(ptB.x, ptB.y, ptB.z, 0.18, 0.18, 0.18, 36, rose, 0.4, 0.96, 2.0, false, 1.5);

  b.fillRemainingWithHalo(champagne, rose, 0.25);
  return b.build();
}
