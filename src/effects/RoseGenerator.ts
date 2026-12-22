import * as THREE from 'three';

export interface ParticleShapeData {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  alphas: Float32Array;
  /** 0 = dust/orbiter, 1 = petal/surface, 2 = rim/highlight, 3 = stem/leaf/sepal */
  kinds: Float32Array;
}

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
 * Génère une véritable rose 3D sculpturale entièrement constituée de particules :
 * - Cœur spiralé en velours (angle d'or)
 * - 6 couronnes de pétales courbés et superposés avec ourlets délicats
 * - Calice (5 sépales arqués)
 * - Tige gracieusement courbée et 2 feuilles 3D nervurées
 * - Poussière lumineuse en orbite autour de la fleur
 */
export function generateRoseShape(count: number): ParticleShapeData {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  const kinds = new Float32Array(count);

  const deepCrimson = new THREE.Color('#8f1135');
  const rubyVelvet = new THREE.Color('#c6234e');
  const roseRich = new THREE.Color('#e94f7a');
  const roseBlush = new THREE.Color('#f9a3bc');
  const pearlRim = new THREE.Color('#ffe5dc');
  const warmGold = new THREE.Color('#f7d59c');
  const stemDark = new THREE.Color('#275946');
  const stemGlow = new THREE.Color('#5c9d7d');
  const leafGold = new THREE.Color('#9ac29d');

  const tmpColor = new THREE.Color();

  // Répartition équilibrée pour un rendu sculptural net sur mobile & desktop
  const innerCoreCount = Math.floor(count * 0.14);
  const petalsCount = Math.floor(count * 0.62);
  const sepalCount = Math.floor(count * 0.055);
  const stemCount = Math.floor(count * 0.06);
  const leafCount = Math.floor(count * 0.075);
  const orbiterCount = count - (innerCoreCount + petalsCount + sepalCount + stemCount + leafCount);

  // Décalage vertical global pour centrer la composition (corolle + tige)
  const flowerCenterY = 0.85;
  // Légère inclinaison romantique de la corolle vers le spectateur
  const headTiltX = 0.36;
  const headTiltZ = -0.14;
  const headQuat = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(headTiltX, 0, headTiltZ, 'XYZ'),
  );
  const scratch = new THREE.Vector3();

  const applyHeadTransform = (x: number, y: number, z: number, outIdx: number) => {
    scratch.set(x, y, z).applyQuaternion(headQuat);
    positions[outIdx * 3] = scratch.x;
    positions[outIdx * 3 + 1] = scratch.y + flowerCenterY;
    positions[outIdx * 3 + 2] = scratch.z;
  };

  let idx = 0;

  // 1) Cœur spiralé en velours (inner tightly wound petals)
  const goldenAngle = 2.3999632297;
  for (let i = 0; i < innerCoreCount && idx < count; i++, idx++) {
    const t = i / Math.max(1, innerCoreCount - 1);
    const theta = i * goldenAngle + (Math.random() - 0.5) * 0.14;
    const u = Math.pow(t, 0.75);
    const rBase = 0.08 + u * 0.72;
    const cupHeight = Math.pow(u, 0.9) * 0.95 - 0.25;
    const swirlFold = Math.sin(theta * 3.0 + u * 8.0) * 0.075 * u;
    const curlTop = Math.pow(Math.max(0, u - 0.65) / 0.35, 2) * 0.18;

    const r = rBase + swirlFold + curlTop * 0.6;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const y = cupHeight - Math.pow(r, 2) * 0.18 + Math.cos(theta * 2.0) * 0.04 * u;

    applyHeadTransform(x, y, z, idx);

    tmpColor.copy(deepCrimson).lerp(rubyVelvet, Math.min(1, u * 1.15));
    if (u > 0.74) {
      tmpColor.lerp(roseRich, (u - 0.74) / 0.26 * 0.75);
    }
    if (Math.random() < 0.12) {
      tmpColor.lerp(warmGold, 0.45);
    }
    setColor(colors, idx, tmpColor, 0.92 + u * 0.38);
    sizes[idx] = 0.34 + Math.random() * 0.28 + (u > 0.8 ? 0.12 : 0);
    alphas[idx] = 0.78 + u * 0.2;
    kinds[idx] = 1.0;
  }

  // 2) 6 couronnes de pétales courbés en 3D
  const whorls = [
    { petals: 5, radius: 0.95, width: 0.82, height: 1.42, tilt: 0.28, baseOffset: -0.34, curl: 0.24, share: 0.12 },
    { petals: 5, radius: 1.28, width: 1.05, height: 1.62, tilt: 0.46, baseOffset: -0.44, curl: 0.34, share: 0.15 },
    { petals: 6, radius: 1.62, width: 1.22, height: 1.82, tilt: 0.66, baseOffset: -0.54, curl: 0.44, share: 0.17 },
    { petals: 6, radius: 1.98, width: 1.38, height: 1.98, tilt: 0.88, baseOffset: -0.62, curl: 0.56, share: 0.19 },
    { petals: 7, radius: 2.34, width: 1.52, height: 2.1, tilt: 1.12, baseOffset: -0.68, curl: 0.68, share: 0.19 },
    { petals: 7, radius: 2.68, width: 1.62, height: 2.12, tilt: 1.34, baseOffset: -0.74, curl: 0.78, share: 0.18 },
  ];

  let allocatedPetalParticles = 0;
  whorls.forEach((w, wIdx) => {
    const wNorm = wIdx / (whorls.length - 1);
    const whorlTotal =
      wIdx === whorls.length - 1
        ? petalsCount - allocatedPetalParticles
        : Math.floor(petalsCount * w.share);
    allocatedPetalParticles += whorlTotal;

    const perPetal = Math.floor(whorlTotal / w.petals);
    const angleOffset = wIdx * 0.63;

    for (let p = 0; p < w.petals; p++) {
      const baseAngle = angleOffset + (p / w.petals) * Math.PI * 2;
      const pSeed = (wIdx * 13 + p * 7.3) % 11;
      const jitterAngle = Math.sin(pSeed * 2.1) * 0.08;
      const petalYaw = baseAngle + jitterAngle;
      const cosY = Math.cos(petalYaw);
      const sinY = Math.sin(petalYaw);

      const n = p === w.petals - 1 ? whorlTotal - perPetal * (w.petals - 1) : perPetal;

      for (let i = 0; i < n && idx < count; i++, idx++) {
        // Biais subtil vers le bord supérieur pour souligner les contours de chaque pétale en 3D
        const rimBias = Math.random() < 0.34;
        const v = rimBias ? 0.84 + Math.random() * 0.16 : Math.pow(Math.random(), 0.78);
        const uRaw = rimBias ? (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.65) : (Math.random() * 2 - 1);
        const u = THREE.MathUtils.clamp(uRaw, -1, 1);

        // Profil large et arrondi de pétale de rose
        const profileWidth = Math.sin(Math.pow(v, 0.72) * Math.PI * 0.94);
        const lateral = u * w.width * 0.62 * (0.28 + profileWidth * 0.92);

        // Courbure concave du pétale + lèvre supérieure délicatement retournée vers l'extérieur
        const cup = (1 - u * u * 0.82) * 0.44 * Math.sin(v * Math.PI * 0.85);
        const lipCurl = Math.pow(Math.max(0, v - 0.58) / 0.42, 2.2) * w.curl * (1 - 0.25 * u * u);
        const edgeRipple = Math.sin(u * Math.PI * 2.5 + pSeed) * 0.075 * v * v;
        const edgePinch = Math.pow(Math.abs(u), 2.4) * 0.12 * v;

        // Inclinaison radiale du pétale selon la couronne
        const petalSpread = Math.sin(w.tilt) * v * w.height * 0.68 + w.radius * 0.42 + lipCurl - cup * 0.5;
        const localHeight = Math.cos(w.tilt) * v * w.height + w.baseOffset - lipCurl * 0.38 - edgePinch + edgeRipple;

        // Position locale 3D (x radial, z latéral) tournée par petalYaw
        const rx = petalSpread + (Math.random() - 0.5) * 0.03;
        const rz = lateral + (Math.random() - 0.5) * 0.03;
        const x = rx * cosY - rz * sinY;
        const z = rx * sinY + rz * cosY;
        const y = localHeight;

        applyHeadTransform(x, y, z, idx);

        // Dégradé botanique velouté -> lèvre nacrée lumineuse
        const isEdge = v > 0.86 || Math.abs(u) > 0.86;
        if (v < 0.32) {
          tmpColor.copy(deepCrimson).lerp(rubyVelvet, v / 0.32);
        } else if (v < 0.78) {
          tmpColor.copy(rubyVelvet).lerp(roseRich, (v - 0.32) / 0.46);
        } else {
          tmpColor.copy(roseRich).lerp(roseBlush, (v - 0.78) / 0.22);
        }
        tmpColor.lerp(roseBlush, wNorm * 0.24 * v);
        if (isEdge) {
          tmpColor.lerp(pearlRim, 0.52 + 0.2 * wNorm);
          if (Math.random() < 0.22) {
            tmpColor.lerp(warmGold, 0.45);
          }
        }

        const brightness = isEdge ? 1.28 : 0.8 + v * 0.35 + wNorm * 0.08;
        setColor(colors, idx, tmpColor, brightness);
        sizes[idx] = isEdge ? 0.34 + Math.random() * 0.24 : 0.28 + Math.random() * 0.28;
        alphas[idx] = isEdge ? 0.92 : 0.56 + v * 0.34;
        kinds[idx] = isEdge ? 2.0 : 1.0;
      }
    }
  });

  // 3) Calice : 5 sépales élégamment courbés sous la corolle
  for (let i = 0; i < sepalCount && idx < count; i++, idx++) {
    const s = i % 5;
    const baseAngle = (s / 5) * Math.PI * 2 + 0.28;
    const v = Math.pow(Math.random(), 0.72);
    const u = (Math.random() * 2 - 1) * (1 - v * 0.88);
    const r = 0.28 + v * 1.48;
    const y = -0.62 - Math.pow(v, 1.35) * 0.75 + Math.sin(v * Math.PI) * 0.2;
    const lat = u * 0.34;
    const x = r * Math.cos(baseAngle) - lat * Math.sin(baseAngle);
    const z = r * Math.sin(baseAngle) + lat * Math.cos(baseAngle);

    applyHeadTransform(x, y, z, idx);
    tmpColor.copy(stemDark).lerp(stemGlow, v * 0.75);
    if (v > 0.8) tmpColor.lerp(warmGold, 0.35);
    setColor(colors, idx, tmpColor, 0.72 + v * 0.35);
    sizes[idx] = 0.28 + Math.random() * 0.2;
    alphas[idx] = 0.72;
    kinds[idx] = 3.0;
  }

  // 4) Tige 3D finement courbée (S-curve gracieuse)
  for (let i = 0; i < stemCount && idx < count; i++, idx++) {
    const t = i / Math.max(1, stemCount - 1);
    const angle = Math.random() * Math.PI * 2;
    const tubeR = 0.085 + (1 - t) * 0.065;
    const cx = Math.sin(t * Math.PI * 1.05) * 0.32;
    const cz = -Math.sin(t * Math.PI * 0.8) * 0.16;
    const y = flowerCenterY - 0.65 - t * 4.55;

    positions[idx * 3] = cx + Math.cos(angle) * tubeR;
    positions[idx * 3 + 1] = y;
    positions[idx * 3 + 2] = cz + Math.sin(angle) * tubeR;

    tmpColor.copy(stemDark).lerp(stemGlow, 0.3 + Math.sin(t * Math.PI) * 0.55);
    if (Math.random() < 0.08) tmpColor.lerp(warmGold, 0.5);
    setColor(colors, idx, tmpColor, 0.86);
    sizes[idx] = 0.25 + Math.random() * 0.2;
    alphas[idx] = 0.68 + (1 - t) * 0.24;
    kinds[idx] = 3.0;
  }

  // 5) Deux feuilles 3D délicatement arquées et nervurées
  const leaves = [
    { side: 1, yAnchor: flowerCenterY - 2.35, xAnchor: 0.28, yaw: 0.35, scale: 1.05 },
    { side: -1, yAnchor: flowerCenterY - 3.35, xAnchor: 0.14, yaw: -2.65, scale: 0.92 },
  ];
  leaves.forEach((leaf, lIdx) => {
    const n = lIdx === 0 ? Math.floor(leafCount * 0.54) : leafCount - Math.floor(leafCount * 0.54);
    const cosL = Math.cos(leaf.yaw);
    const sinL = Math.sin(leaf.yaw);

    for (let i = 0; i < n && idx < count; i++, idx++) {
      const isEdge = Math.random() < 0.35;
      const v = Math.random();
      const widthEnv = Math.sin(Math.pow(v, 0.72) * Math.PI);
      const serrate = 1 + 0.08 * Math.sin(v * Math.PI * 10);
      const u = isEdge
        ? (Math.random() < 0.5 ? -1 : 1)
        : Math.random() * 2 - 1;

      const lx = v * 1.9 * leaf.scale;
      const lz = u * 0.52 * widthEnv * serrate * leaf.scale;
      // Arche naturelle vers le bas + nervure centrale en V
      const ly = Math.sin(v * Math.PI * 0.65) * 0.22 - Math.pow(v, 1.8) * 0.78 + Math.abs(u) * 0.1;

      positions[idx * 3] = leaf.xAnchor + lx * cosL - lz * sinL;
      positions[idx * 3 + 1] = leaf.yAnchor + ly;
      positions[idx * 3 + 2] = -0.08 + lx * sinL + lz * cosL;

      tmpColor.copy(stemDark).lerp(stemGlow, 0.4 + v * 0.48);
      if (isEdge) tmpColor.lerp(leafGold, 0.48);
      if (Math.random() < 0.12 && isEdge) tmpColor.lerp(warmGold, 0.55);
      setColor(colors, idx, tmpColor, isEdge ? 1.0 : 0.78);
      sizes[idx] = isEdge ? 0.28 + Math.random() * 0.2 : 0.24 + Math.random() * 0.18;
      alphas[idx] = isEdge ? 0.85 : 0.58;
      kinds[idx] = 3.0;
    }
  });

  // 6) Poussière lumineuse flottant délicatement autour de la rose
  for (let i = 0; i < orbiterCount && idx < count; i++, idx++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const radius = 2.8 + Math.pow(Math.random(), 0.7) * 3.8;

    positions[idx * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    positions[idx * 3 + 1] = flowerCenterY - 0.5 + Math.cos(phi) * radius * 0.85;
    positions[idx * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;

    const pick = Math.random();
    if (pick < 0.45) tmpColor.copy(warmGold);
    else if (pick < 0.8) tmpColor.copy(roseBlush);
    else tmpColor.copy(pearlRim);

    setColor(colors, idx, tmpColor, 0.95 + Math.random() * 0.35);
    sizes[idx] = 0.18 + Math.pow(Math.random(), 2.2) * 0.42;
    alphas[idx] = 0.36 + Math.random() * 0.42;
    kinds[idx] = 0.0;
  }

  return { positions, colors, sizes, alphas, kinds };
}
