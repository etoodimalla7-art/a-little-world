import * as THREE from 'three';
import type { ParticleShapeData } from './RoseGenerator';

function setColor(
  arr: Float32Array,
  idx: number,
  c: THREE.Color,
  brightness = 1,
): void {
  arr[idx * 3] = c.r * brightness;
  arr[idx * 3 + 1] = c.g * brightness;
  arr[idx * 3 + 2] = c.b * brightness;
}

/**
 * Calcule un point 3D à la surface d'un cœur volumétrique équilibré et bombé.
 * Observable sous tous les angles (face, trois-quarts, profil).
 */
function sampleHeartSurface(
  u: number,
  vNorm: number,
  scale: number,
  out: THREE.Vector3,
): void {
  // u in [0, 2PI] -> contour classique du cœur
  const sinU = Math.sin(u);
  const hx = 16 * sinU * sinU * sinU;
  const hy =
    13 * Math.cos(u) -
    5 * Math.cos(2 * u) -
    2 * Math.cos(3 * u) -
    Math.cos(4 * u);

  // Profil bombé en profondeur (vNorm in [-1, 1])
  // Plus épais vers le centre supérieur, affiné proprement vers la pointe et les bords
  const vAngle = vNorm * Math.PI * 0.5;
  const ringScale = Math.cos(vAngle);
  const edgeSmooth = Math.pow(Math.max(0.0, ringScale), 0.78);

  // Modulation de l'épaisseur pour éviter l'aplatissement vers la pointe du cœur
  const verticalFactor = THREE.MathUtils.clamp((hy + 17) / 30, 0.16, 1.0);
  const thickness = 5.6 * Math.sin(vAngle) * (0.45 + 0.55 * verticalFactor) * (0.86 + 0.14 * Math.abs(Math.sin(u)));

  out.set(hx * edgeSmooth * scale, (hy + 2.1) * edgeSmooth * scale, thickness * scale);
}

/**
 * Génère un grand cœur 3D composé EXCLUSIVEMENT de particules lumineuses :
 * - Contour net et reconnaissable (haute densité)
 * - Coque volumétrique avant/arrière bombée
 * - Cœur interne vaporeux
 * - Fines poussières d'or en orbite autour de la forme
 */
export function generateHeartShape(count: number): ParticleShapeData {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  const kinds = new Float32Array(count);

  const deepRose = new THREE.Color('#c9345d');
  const luminousRose = new THREE.Color('#ff6e9c');
  const softBlush = new THREE.Color('#ffc4d6');
  const paleGold = new THREE.Color('#f9deb0');
  const pearlWhite = new THREE.Color('#fff5ed');

  const tmpColor = new THREE.Color();
  const scratch = new THREE.Vector3();

  const scale = 0.215;

  const contourCount = Math.floor(count * 0.34);
  const surfaceCount = Math.floor(count * 0.44);
  const coreVolumeCount = Math.floor(count * 0.14);
  const haloCount = count - (contourCount + surfaceCount + coreVolumeCount);

  let idx = 0;

  // 1) Contour net lumineux (bande fine autour de z = 0) pour une lisibilité immédiate
  for (let i = 0; i < contourCount && idx < count; i++, idx++) {
    const u = (i / contourCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.03;
    const vNorm = (Math.random() * 2 - 1) * 0.22;
    sampleHeartSurface(u, vNorm, scale * (0.985 + Math.random() * 0.035), scratch);

    positions[idx * 3] = scratch.x;
    positions[idx * 3 + 1] = scratch.y;
    positions[idx * 3 + 2] = scratch.z;

    const upperHighlight = THREE.MathUtils.clamp((scratch.y + 1.5) / 4.2, 0, 1);
    tmpColor.copy(luminousRose).lerp(softBlush, upperHighlight * 0.6);
    if (Math.random() < 0.36) tmpColor.lerp(paleGold, 0.52);
    if (Math.random() < 0.22) tmpColor.lerp(pearlWhite, 0.68);

    setColor(colors, idx, tmpColor, 1.18 + Math.random() * 0.26);
    sizes[idx] = 0.32 + Math.random() * 0.28;
    alphas[idx] = 0.85 + Math.random() * 0.15;
    kinds[idx] = 2.0;
  }

  // 2) Coque volumétrique 3D avant/arrière
  for (let i = 0; i < surfaceCount && idx < count; i++, idx++) {
    const u = Math.random() * Math.PI * 2;
    // Biais légèrement plus fort vers les bords que le plein centre pour sculpter les lobes
    const sideSign = Math.random() < 0.5 ? -1 : 1;
    const vNorm = sideSign * Math.pow(Math.random(), 0.76) * 0.98;
    const shellJitter = 0.92 + Math.random() * 0.1;
    sampleHeartSurface(u, vNorm, scale * shellJitter, scratch);

    positions[idx * 3] = scratch.x;
    positions[idx * 3 + 1] = scratch.y;
    positions[idx * 3 + 2] = scratch.z;

    const dist = scratch.length();
    const depthShade = THREE.MathUtils.clamp(Math.abs(scratch.z) / 1.45, 0, 1);
    tmpColor.copy(deepRose).lerp(luminousRose, 0.35 + (1 - depthShade) * 0.55);
    tmpColor.lerp(softBlush, THREE.MathUtils.clamp((dist - 1.2) / 2.8, 0, 0.65));
    if (Math.random() < 0.18) tmpColor.lerp(paleGold, 0.55);
    if (Math.random() < 0.08) tmpColor.lerp(pearlWhite, 0.75);

    setColor(colors, idx, tmpColor, 0.82 + (1 - depthShade * 0.25) * 0.38);
    sizes[idx] = 0.28 + Math.random() * 0.3;
    alphas[idx] = 0.56 + (1 - depthShade * 0.28) * 0.34;
    kinds[idx] = 1.0;
  }

  // 3) Volume interne lumineux doux (profondeur chaleureuse)
  for (let i = 0; i < coreVolumeCount && idx < count; i++, idx++) {
    const u = Math.random() * Math.PI * 2;
    const vNorm = (Math.random() * 2 - 1) * 0.92;
    const radialFill = 0.18 + Math.pow(Math.random(), 0.62) * 0.72;
    sampleHeartSurface(u, vNorm, scale * radialFill, scratch);

    positions[idx * 3] = scratch.x;
    positions[idx * 3 + 1] = scratch.y;
    positions[idx * 3 + 2] = scratch.z * 0.9;

    tmpColor.copy(deepRose).lerp(luminousRose, radialFill * 0.65);
    if (radialFill < 0.42) tmpColor.lerp(pearlWhite, 0.55);
    else if (Math.random() < 0.2) tmpColor.lerp(paleGold, 0.45);

    setColor(colors, idx, tmpColor, 0.76 + (1 - radialFill) * 0.45);
    sizes[idx] = 0.36 + Math.random() * 0.38;
    alphas[idx] = 0.32 + Math.random() * 0.36;
    kinds[idx] = 1.0;
  }

  // 4) Poussières et éclats nacrés en orbite autour du cœur
  for (let i = 0; i < haloCount && idx < count; i++, idx++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const radius = 3.5 + Math.pow(Math.random(), 0.65) * 3.9;

    positions[idx * 3] = Math.sin(phi) * Math.cos(theta) * radius * 1.1;
    positions[idx * 3 + 1] = Math.cos(phi) * radius * 0.92;
    positions[idx * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius * 0.8;

    const pick = Math.random();
    if (pick < 0.46) tmpColor.copy(paleGold);
    else if (pick < 0.78) tmpColor.copy(softBlush);
    else tmpColor.copy(pearlWhite);

    setColor(colors, idx, tmpColor, 0.96 + Math.random() * 0.34);
    sizes[idx] = 0.16 + Math.pow(Math.random(), 2.1) * 0.4;
    alphas[idx] = 0.36 + Math.random() * 0.42;
    kinds[idx] = 0.0;
  }

  return { positions, colors, sizes, alphas, kinds };
}
