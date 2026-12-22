import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

/**
 * Séquence 09 — Table de dîner élégante pour deux :
 * Nappe drapée circulaire, pied central, deux chaises courbées face à face,
 * deux verres à pied fins, deux assiettes nacrées et une bougie centrale chaleureuse.
 */
export function generateDinnerShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const ivory = new THREE.Color('#fff4e6');
  const gold = new THREE.Color('#f7d598');
  const amber = new THREE.Color('#f0a254');
  const flameHot = new THREE.Color('#ffdfb0');
  const rose = new THREE.Color('#f4a7be');
  const wood = new THREE.Color('#a67c52');

  const floorY = -2.2;
  const tableY = -0.15;
  const tableR = 1.85;

  // 1) Plateau de table rond lumineux + bord drapé
  b.addRing(0, tableY, 0, tableR, 0.04, Math.floor(count * 0.08), 'xz', gold, 0.28, 0.9, 2.0, 1.2);
  const topCount = Math.floor(count * 0.14);
  for (let i = 0; i < topCount && b.remaining > 0; i++) {
    const r = Math.sqrt(Math.random()) * tableR;
    const a = Math.random() * Math.PI * 2;
    b.add(Math.cos(a) * r, tableY, Math.sin(a) * r, ivory, 0.22, 0.42, 1.0, 0.9);
  }

  // Nappe drapée subtile autour du bord
  const drapeCount = Math.floor(count * 0.08);
  for (let i = 0; i < drapeCount && b.remaining > 0; i++) {
    const a = Math.random() * Math.PI * 2;
    const drop = Math.random() * 0.95;
    const wave = Math.sin(a * 10) * 0.05 * drop;
    b.add(Math.cos(a) * (tableR + wave), tableY - drop, Math.sin(a) * (tableR + wave), gold, 0.2, 0.34 * (1 - drop * 0.5), 1.0, 0.85);
  }

  // Pied central & base
  b.addSegment(0, tableY, 0, 0, floorY, 0, 65, wood, 0.26, 0.72, 3.0, 0.06, 0.9);
  b.addRing(0, floorY, 0, 0.9, 0.04, 70, 'xz', wood, 0.24, 0.65, 3.0, 0.88);

  // 2) Deux assiettes + deux verres à pied fins
  const addPlaceSetting = (x: number, z: number) => {
    b.addRing(x, tableY + 0.04, z, 0.44, 0.025, 48, 'xz', ivory, 0.24, 0.86, 2.0, 1.18);
    // Verre à pied
    const gx = x * 0.72;
    const gz = z + (x < 0 ? 0.48 : -0.48);
    b.addRing(gx, tableY + 0.04, gz, 0.14, 0.015, 22, 'xz', ivory, 0.2, 0.75, 2.0, 1.2);
    b.addSegment(gx, tableY + 0.04, gz, gx, tableY + 0.48, gz, 18, ivory, 0.2, 0.8, 2.0, 0.01, 1.2);
    b.addEllipsoid(gx, tableY + 0.72, gz, 0.2, 0.26, 0.2, 54, rose, 0.24, 0.76, 2.0, true, 1.25);
    b.addRing(gx, tableY + 0.94, gz, 0.17, 0.015, 26, 'xz', ivory, 0.24, 0.9, 2.0, 1.32);
  };
  addPlaceSetting(-1.05, 0);
  addPlaceSetting(1.05, 0);

  // 3) Bougie centrale + flamme chaleureuse (kind = 4 -> scintillement doux)
  b.addSegment(0, tableY + 0.02, 0, 0, tableY + 0.56, 0, 42, ivory, 0.26, 0.88, 1.0, 0.07, 1.15);
  b.addEllipsoid(0, tableY + 0.8, 0, 0.1, 0.22, 0.1, 56, flameHot, 0.38, 0.98, 4.0, false, 1.85);
  b.addEllipsoid(0, tableY + 0.85, 0, 0.48, 0.48, 0.48, 52, amber, 0.34, 0.44, 4.0, false, 1.2);

  // 4) Deux chaises élégantes courbées face à face
  const addChair = (side: -1 | 1) => {
    const cx = side * 2.55;
    const seatY = -0.78;
    const backX = side * 3.0;
    // Assise
    for (let i = 0; i < 95 && b.remaining > 0; i++) {
      b.add(cx + (Math.random() - 0.5) * 0.92, seatY, (Math.random() - 0.5) * 0.92, wood, 0.22, 0.62, 3.0, 0.92);
    }
    // 4 pieds
    const dx = 0.4;
    const dz = 0.4;
    b.addSegment(cx - dx, seatY, -dz, cx - dx, floorY, -dz, 24, wood, 0.2, 0.66, 3.0, 0.01, 0.86);
    b.addSegment(cx + dx, seatY, -dz, cx + dx, floorY, -dz, 24, wood, 0.2, 0.66, 3.0, 0.01, 0.86);
    b.addSegment(cx - dx, seatY, dz, cx - dx, floorY, dz, 24, wood, 0.2, 0.66, 3.0, 0.01, 0.86);
    b.addSegment(cx + dx, seatY, dz, cx + dx, floorY, dz, 24, wood, 0.2, 0.66, 3.0, 0.01, 0.86);
    // Dossier haut arrondi
    b.addSegment(backX, seatY, -dz, backX + side * 0.14, seatY + 1.85, -dz, 32, gold, 0.22, 0.78, 3.0, 0.01, 1.0);
    b.addSegment(backX, seatY, dz, backX + side * 0.14, seatY + 1.85, dz, 32, gold, 0.22, 0.78, 3.0, 0.01, 1.0);
    b.addSegment(backX + side * 0.14, seatY + 1.85, -dz, backX + side * 0.14, seatY + 1.85, dz, 28, gold, 0.24, 0.86, 2.0, 0.01, 1.12);
    b.addSegment(backX + side * 0.07, seatY + 0.95, -dz, backX + side * 0.07, seatY + 0.95, dz, 22, wood, 0.2, 0.65, 3.0, 0.01, 0.9);
  };
  addChair(-1);
  addChair(1);

  b.fillRemainingWithHalo(amber, rose, 0.2);
  return b.build();
}
