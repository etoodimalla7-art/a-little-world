import * as THREE from 'three';
import { ShapeBuilder, type ParticleShapeData } from './geometryHelpers';

/** Évalue un point 3D élégant le long du circuit de montagnes russes (boucle fermée) */
export function sampleCoasterTrack(u: number, out: THREE.Vector3): void {
  const t = u * Math.PI * 2;
  const x = Math.sin(t) * 4.45 + Math.sin(2 * t) * 0.85;
  // Double colline + grande descente excitante + courbe relevée
  const hill1 = Math.exp(-Math.pow((u - 0.18) / 0.14, 2)) * 2.9;
  const hill2 = Math.exp(-Math.pow((u - 0.62) / 0.12, 2)) * 2.35;
  const dip = Math.exp(-Math.pow((u - 0.4) / 0.1, 2)) * -0.45;
  const y = -1.25 + hill1 + hill2 + dip + Math.cos(t) * 0.45;
  const z = Math.cos(t) * 2.35 + Math.sin(3 * t) * 0.48;
  out.set(x, y, z);
}

/**
 * Séquence 05 — Montagnes russes 3D complètes :
 * Deux rails parallèles tubulaires, traverses, piliers porteurs métalliques,
 * petites lumières festives le long du parcours et wagon lumineux animé !
 */
export function generateRollerCoasterShape(count: number): ParticleShapeData {
  const b = new ShapeBuilder(count);
  const railGold = new THREE.Color('#ffdca2');
  const steelAmber = new THREE.Color('#e09e54');
  const pillarDark = new THREE.Color('#9a754c');
  const bulbWhite = new THREE.Color('#fff8ec');
  const accentRose = new THREE.Color('#f7a1ba');
  const groundGrid = new THREE.Color('#47392c');

  const p = new THREE.Vector3();
  const pNext = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const trackSteps = 260;
  const railOffset = 0.24;
  const floorY = -2.35;

  // 1) Rails parallèles 3D + traverses lumineuses
  for (let i = 0; i < trackSteps && b.remaining > 0; i++) {
    const u = i / trackSteps;
    sampleCoasterTrack(u, p);
    sampleCoasterTrack((u + 0.004) % 1, pNext);
    tangent.subVectors(pNext, p).normalize();
    side.crossVectors(tangent, up).normalize();

    const lx = p.x - side.x * railOffset;
    const ly = p.y;
    const lz = p.z - side.z * railOffset;
    const rx = p.x + side.x * railOffset;
    const ry = p.y;
    const rz = p.z + side.z * railOffset;

    const perRail = Math.max(4, Math.floor((count * 0.46) / (trackSteps * 2)));
    for (let k = 0; k < perRail; k++) {
      b.add(
        lx + (Math.random() - 0.5) * 0.04,
        ly + (Math.random() - 0.5) * 0.04,
        lz + (Math.random() - 0.5) * 0.04,
        k % 3 === 0 ? bulbWhite : railGold,
        0.26,
        0.88,
        2.0,
        1.18,
      );
      b.add(
        rx + (Math.random() - 0.5) * 0.04,
        ry + (Math.random() - 0.5) * 0.04,
        rz + (Math.random() - 0.5) * 0.04,
        k % 3 === 0 ? bulbWhite : railGold,
        0.26,
        0.88,
        2.0,
        1.18,
      );
    }

    // Traverses métalliques espacées
    if (i % 4 === 0) {
      b.addSegment(lx, ly - 0.03, lz, rx, ry - 0.03, rz, 6, steelAmber, 0.22, 0.72, 1.0, 0.01, 0.96);
    }

    // Ampoules féeriques ponctuelles le long du rail
    if (i % 10 === 0) {
      b.add(lx, ly + 0.14, lz, i % 20 === 0 ? accentRose : bulbWhite, 0.44, 0.95, 2.0, 1.4);
      b.add(rx, ry + 0.14, rz, i % 20 === 0 ? bulbWhite : accentRose, 0.44, 0.95, 2.0, 1.4);
    }

    // Piliers porteurs verticaux avec croisillons subtils
    if (i % 16 === 0 && p.y > floorY + 0.35) {
      const colSamples = Math.max(10, Math.floor((p.y - floorY) * 8));
      b.addSegment(p.x, p.y - 0.06, p.z, p.x, floorY, p.z, colSamples, pillarDark, 0.2, 0.52, 3.0, 0.015, 0.8);
      if (p.y - floorY > 1.8) {
        b.addSegment(
          lx,
          p.y - 0.4,
          lz,
          p.x + side.x * 0.55,
          floorY,
          p.z + side.z * 0.55,
          10,
          pillarDark,
          0.18,
          0.36,
          3.0,
          0.02,
          0.65,
        );
      }
    }
  }

  // 2) Légère base lumineuse au sol pour ancrer la structure dans l'espace 3D
  const baseCount = Math.floor(count * 0.08);
  for (let i = 0; i < baseCount && b.remaining > 0; i++) {
    const theta = Math.random() * Math.PI * 2;
    const rad = Math.pow(Math.random(), 0.7) * 5.6;
    b.add(
      Math.cos(theta) * rad,
      floorY,
      Math.sin(theta) * rad * 0.62,
      groundGrid,
      0.18,
      0.24,
      3.0,
      0.7,
    );
  }

  b.fillRemainingWithHalo(railGold, accentRose, 0.4);
  return b.build();
}
