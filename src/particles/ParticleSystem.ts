import * as THREE from 'three';
import type { ExperiencePhase } from '../config/experience.config';
import type { QualityProfile } from '../config/quality.config';
import { generateRoseShape, type ParticleShapeData } from '../effects/RoseGenerator';
import { generateHeartShape } from '../effects/HeartGenerator';
import { Fireworks } from '../effects/Fireworks';
import { PARTICLE_FRAGMENT_SHADER, PARTICLE_VERTEX_SHADER } from './ParticleShaders';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Mélange Fisher-Yates déterministe pour que les particules se redistribuent harmonieusement */
function buildShuffledIndices(count: number, seed: number): Int32Array {
  const arr = new Int32Array(count);
  for (let i = 0; i < count; i++) arr[i] = i;
  let s = seed >>> 0;
  for (let i = count - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export class ParticleSystem {
  readonly count: number;
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly fireworks: Fireworks;

  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;

  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly sizes: Float32Array;
  private readonly alphas: Float32Array;
  private readonly kinds: Float32Array;
  private readonly phases: Float32Array;

  // États instantanés capturés à l'entrée de chaque morphing (zéro coupure !)
  private readonly startPos: Float32Array;
  private readonly startCol: Float32Array;
  private readonly startSize: Float32Array;
  private readonly startAlpha: Float32Array;

  // Graines pour trajectoires courbes/spiralées uniques par particule
  private readonly stagger: Float32Array;
  private readonly swirlDir: Float32Array;
  private readonly arcHeight: Float32Array;
  private readonly roseMap: Int32Array;
  private readonly heartMap: Int32Array;

  private readonly roseShape: ParticleShapeData;
  private readonly heartShape: ParticleShapeData;

  private posAttr: THREE.BufferAttribute;
  private colAttr: THREE.BufferAttribute;
  private sizeAttr: THREE.BufferAttribute;
  private alphaAttr: THREE.BufferAttribute;
  private kindAttr: THREE.BufferAttribute;

  private readonly scratchRotVec = new THREE.Vector3();
  private readonly scratchQuat = new THREE.Quaternion();
  private readonly scratchLocalPointer = new THREE.Vector3();
  private readonly scratchLocalRipple = new THREE.Vector3();
  private readonly scratchInvQuat = new THREE.Quaternion();

  private autoRotY = 0;
  private heartWaveTimer = 0;
  private currentRoseMode = 0;
  private currentHeartMode = 0;

  constructor(profile: QualityProfile, pixelRatio: number, isPortrait: () => boolean) {
    this.count = profile.particleCount;
    this.geometry = new THREE.BufferGeometry();

    this.positions = new Float32Array(this.count * 3);
    this.colors = new Float32Array(this.count * 3);
    this.sizes = new Float32Array(this.count);
    this.alphas = new Float32Array(this.count);
    this.kinds = new Float32Array(this.count);
    this.phases = new Float32Array(this.count);

    this.startPos = new Float32Array(this.count * 3);
    this.startCol = new Float32Array(this.count * 3);
    this.startSize = new Float32Array(this.count);
    this.startAlpha = new Float32Array(this.count);

    this.stagger = new Float32Array(this.count);
    this.swirlDir = new Float32Array(this.count * 3);
    this.arcHeight = new Float32Array(this.count);

    for (let i = 0; i < this.count; i++) {
      this.phases[i] = Math.random();
      this.stagger[i] = Math.random();
      const ang = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.5) * 1.4;
      this.swirlDir[i * 3] = Math.cos(ang);
      this.swirlDir[i * 3 + 1] = elev;
      this.swirlDir[i * 3 + 2] = Math.sin(ang);
      this.arcHeight[i] = 1.2 + Math.random() * 2.8;
    }

    this.roseShape = generateRoseShape(this.count);
    this.heartShape = generateHeartShape(this.count);
    this.roseMap = buildShuffledIndices(this.count, 4219);
    this.heartMap = buildShuffledIndices(this.count, 9187);

    this.fireworks = new Fireworks(this.count, isPortrait);

    this.posAttr = new THREE.BufferAttribute(this.positions, 3);
    this.colAttr = new THREE.BufferAttribute(this.colors, 3);
    this.sizeAttr = new THREE.BufferAttribute(this.sizes, 1);
    this.alphaAttr = new THREE.BufferAttribute(this.alphas, 1);
    this.kindAttr = new THREE.BufferAttribute(this.kinds, 1);

    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);
    this.sizeAttr.setUsage(THREE.DynamicDrawUsage);
    this.alphaAttr.setUsage(THREE.DynamicDrawUsage);

    this.geometry.setAttribute('position', this.posAttr);
    this.geometry.setAttribute('aColor', this.colAttr);
    this.geometry.setAttribute('aSize', this.sizeAttr);
    this.geometry.setAttribute('aAlpha', this.alphaAttr);
    this.geometry.setAttribute('aKind', this.kindAttr);
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(this.phases, 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uSizeScale: { value: profile.pointSizeScale },
        uHeartbeat: { value: 0 },
        uWaveRadius: { value: 0 },
        uWaveStrength: { value: 0 },
        uRoseBreath: { value: 1 },
        uHeartMode: { value: 0 },
        uRoseMode: { value: 0 },
        uPointer: { value: new THREE.Vector3() },
        uPointerActive: { value: 0 },
        uRippleOrigin: { value: new THREE.Vector3() },
        uRippleAge: { value: 10 },
        uRippleStrength: { value: 0 },
        uFocusDistance: { value: 13.5 },
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;

    this.initIdleVeil();
  }

  /** Voile initial discret de particules suspendues dans l'obscurité */
  initIdleVeil(): void {
    const cWarm = new THREE.Color('#fff1de');
    const cGold = new THREE.Color('#f0cb8b');
    const cRose = new THREE.Color('#e8a3b8');
    const tmp = new THREE.Color();

    for (let i = 0; i < this.count; i++) {
      // Seule une poignée douce de particules est clairement visible au repos
      const active = i % 10 === 0;
      const r = 3.5 + Math.pow(Math.random(), 0.7) * 14.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      this.positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      this.positions[i * 3 + 1] = r * Math.cos(phi) * 0.72;
      this.positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 2;

      const pick = Math.random();
      if (pick < 0.4) tmp.copy(cWarm);
      else if (pick < 0.75) tmp.copy(cGold);
      else tmp.copy(cRose);

      this.colors[i * 3] = tmp.r;
      this.colors[i * 3 + 1] = tmp.g;
      this.colors[i * 3 + 2] = tmp.b;

      this.sizes[i] = active ? 0.24 + Math.random() * 0.26 : 0.14;
      this.alphas[i] = active ? 0.34 + Math.random() * 0.32 : 0.0;
      this.kinds[i] = 0.0;
    }

    this.points.rotation.set(0, 0, 0);
    this.autoRotY = 0;
    this.currentRoseMode = 0;
    this.currentHeartMode = 0;
    this.markAllDirty();
  }

  setPixelRatio(pixelRatio: number): void {
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  onPhaseEnter(phase: ExperiencePhase): void {
    if (phase === 'INTRO') {
      this.fireworks.hideFlashes();
      this.initIdleVeil();
      return;
    }

    if (phase === 'FIREWORKS') {
      this.points.rotation.set(0, 0, 0);
      this.autoRotY = 0;
      this.currentRoseMode = 0;
      this.currentHeartMode = 0;
      this.fireworks.reset(this.positions, this.colors, this.sizes, this.alphas, this.kinds);
      this.markAllDirty();
      return;
    }

    if (phase === 'GATHERING') {
      this.fireworks.hideFlashes();
      // Capture les positions EXACTES des braises de feux d'artifice (zéro coupure !)
      this.snapshotWorldState();
      this.points.rotation.set(0, 0, 0);
      this.autoRotY = 0;
      // Attribue les types de la rose pour la respiration progressive
      for (let i = 0; i < this.count; i++) {
        this.kinds[i] = this.roseShape.kinds[this.roseMap[i]];
      }
      this.kindAttr.needsUpdate = true;
      return;
    }

    if (phase === 'TRANSITION') {
      this.fireworks.hideFlashes();
      // Capture les positions mondiales actuelles de la rose (en intégrant sa rotation !)
      this.snapshotWorldState();
      this.points.rotation.set(0, 0, 0);
      this.autoRotY = 0;
      for (let i = 0; i < this.count; i++) {
        this.kinds[i] = this.heartShape.kinds[this.heartMap[i]];
      }
      this.kindAttr.needsUpdate = true;
      this.heartWaveTimer = 0;
      return;
    }

    if (phase === 'HEART') {
      this.heartWaveTimer = 0;
    }
  }

  /** Capture la position monde exacte (y compris la rotation) pour une transition sans aucun saut */
  private snapshotWorldState(): void {
    this.scratchQuat.copy(this.points.quaternion);
    const hasRot = Math.abs(this.scratchQuat.w - 1) > 0.0001 || Math.abs(this.scratchQuat.y) > 0.0001;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      if (hasRot) {
        this.scratchRotVec
          .set(this.positions[i3], this.positions[i3 + 1], this.positions[i3 + 2])
          .applyQuaternion(this.scratchQuat);
        this.startPos[i3] = this.scratchRotVec.x;
        this.startPos[i3 + 1] = this.scratchRotVec.y;
        this.startPos[i3 + 2] = this.scratchRotVec.z;
      } else {
        this.startPos[i3] = this.positions[i3];
        this.startPos[i3 + 1] = this.positions[i3 + 1];
        this.startPos[i3 + 2] = this.positions[i3 + 2];
      }
      this.startCol[i3] = this.colors[i3];
      this.startCol[i3 + 1] = this.colors[i3 + 1];
      this.startCol[i3 + 2] = this.colors[i3 + 2];
      this.startSize[i] = this.sizes[i];
      this.startAlpha[i] = this.alphas[i];
    }
  }

  update(
    dt: number,
    totalElapsed: number,
    phase: ExperiencePhase,
    phaseElapsed: number,
    phaseProgress: number,
    userYaw: number,
    userPitch: number,
    pointerWorld: THREE.Vector3,
    pointerActive: boolean,
    rippleOrigin: THREE.Vector3,
    rippleAge: number,
    rippleStrength: number,
    focusDistance: number,
  ): void {
    const u = this.material.uniforms;
    u.uTime.value = totalElapsed;
    u.uFocusDistance.value = focusDistance;

    // Rotation lente majestueuse + rotation utilisateur fluide pour explorer en 3D
    if (phase === 'ROSE') {
      this.autoRotY += dt * 0.22;
      this.points.rotation.y = this.autoRotY + userYaw;
      this.points.rotation.x = THREE.MathUtils.lerp(
        this.points.rotation.x,
        userPitch,
        Math.min(1, dt * 6),
      );
    } else if (phase === 'HEART' || phase === 'MESSAGE') {
      this.autoRotY = Math.sin(totalElapsed * 0.34) * 0.28;
      this.points.rotation.y = THREE.MathUtils.lerp(
        this.points.rotation.y,
        this.autoRotY + userYaw,
        Math.min(1, dt * 4),
      );
      this.points.rotation.x = THREE.MathUtils.lerp(
        this.points.rotation.x,
        userPitch * 0.85,
        Math.min(1, dt * 5),
      );
    } else if (phase === 'GATHERING') {
      this.autoRotY += dt * 0.14;
      this.points.rotation.y = this.autoRotY + userYaw * 0.45;
      this.points.rotation.x = THREE.MathUtils.lerp(
        this.points.rotation.x,
        userPitch * 0.35,
        Math.min(1, dt * 4),
      );
    } else if (phase === 'TRANSITION') {
      this.points.rotation.y = THREE.MathUtils.lerp(
        this.points.rotation.y,
        userYaw * 0.5,
        Math.min(1, dt * 2.5),
      );
      this.points.rotation.x = THREE.MathUtils.lerp(
        this.points.rotation.x,
        userPitch * 0.35,
        Math.min(1, dt * 3),
      );
    } else if (phase === 'IDLE' || phase === 'INTRO') {
      this.points.rotation.y += dt * (phase === 'INTRO' ? 0.07 : 0.025);
    }

    // Conversion des coordonnées pointeur/ripple en espace local de l'objet tourné
    this.scratchInvQuat.copy(this.points.quaternion).invert();
    this.scratchLocalPointer.copy(pointerWorld).applyQuaternion(this.scratchInvQuat);
    this.scratchLocalRipple.copy(rippleOrigin).applyQuaternion(this.scratchInvQuat);
    u.uPointer.value.copy(this.scratchLocalPointer);
    u.uRippleOrigin.value.copy(this.scratchLocalRipple);
    u.uRippleAge.value = rippleAge;
    u.uRippleStrength.value = rippleStrength;

    const wantPointer =
      pointerActive && (phase === 'ROSE' || phase === 'HEART' || phase === 'MESSAGE') ? 1 : 0;
    u.uPointerActive.value = THREE.MathUtils.lerp(
      u.uPointerActive.value,
      wantPointer,
      Math.min(1, dt * 6),
    );

    // Logique par phase
    if (phase === 'IDLE' || phase === 'INTRO') {
      // Légère respiration des étoiles en attente puis éveil lumineux progressif
      if (phase === 'INTRO') {
        const wake = Math.min(1, phaseProgress * 1.4);
        for (let i = 0; i < this.count; i += 10) {
          this.alphas[i] = 0.28 + wake * 0.42;
        }
        this.alphaAttr.needsUpdate = true;
      }
      u.uRoseMode.value = 0;
      u.uHeartMode.value = 0;
      u.uHeartbeat.value = 0;
      u.uWaveStrength.value = 0;
      return;
    }

    if (phase === 'FIREWORKS') {
      this.fireworks.update(dt, phaseElapsed, this.positions, this.alphas);
      this.posAttr.needsUpdate = true;
      this.alphaAttr.needsUpdate = true;
      u.uRoseMode.value = 0;
      u.uHeartMode.value = 0;
      u.uHeartbeat.value = 0;
      u.uWaveStrength.value = 0;
      return;
    }

    if (phase === 'GATHERING') {
      this.fireworks.updateFlashes(dt);
      this.updateMorph(phaseProgress, this.roseShape, this.roseMap, true);
      this.currentRoseMode = smoothstep(0.55, 1.0, phaseProgress);
      this.currentHeartMode = 0;
      u.uRoseMode.value = this.currentRoseMode;
      u.uHeartMode.value = 0;
      u.uHeartbeat.value = 0;
      u.uWaveStrength.value = 0;
      return;
    }

    if (phase === 'ROSE') {
      this.currentRoseMode = THREE.MathUtils.lerp(this.currentRoseMode, 1, Math.min(1, dt * 4));
      this.currentHeartMode = THREE.MathUtils.lerp(this.currentHeartMode, 0, Math.min(1, dt * 4));
      u.uRoseMode.value = this.currentRoseMode;
      u.uHeartMode.value = this.currentHeartMode;
      u.uRoseBreath.value = pointerActive ? 1.55 : 1.0;
      u.uHeartbeat.value = 0;
      u.uWaveStrength.value = 0;
      return;
    }

    if (phase === 'TRANSITION') {
      this.updateMorph(phaseProgress, this.heartShape, this.heartMap, false);
      this.currentRoseMode = 1 - smoothstep(0.0, 0.35, phaseProgress);
      this.currentHeartMode = smoothstep(0.62, 1.0, phaseProgress);
      u.uRoseMode.value = this.currentRoseMode;
      u.uHeartMode.value = this.currentHeartMode;
      u.uHeartbeat.value = 0;
      u.uWaveStrength.value = 0;
      return;
    }

    // HEART & MESSAGE : battement organique double (lub-dub) + onde lumineuse propagée
    this.currentRoseMode = THREE.MathUtils.lerp(this.currentRoseMode, 0, Math.min(1, dt * 4));
    this.currentHeartMode = THREE.MathUtils.lerp(this.currentHeartMode, 1, Math.min(1, dt * 4));
    u.uRoseMode.value = this.currentRoseMode;
    u.uHeartMode.value = this.currentHeartMode;

    const cycleLen = 1.48; // ~40 bpm lent et émotionnel
    this.heartWaveTimer = (this.heartWaveTimer + dt) % cycleLen;
    const beatT = this.heartWaveTimer / cycleLen;

    // Double impulsion douce réaliste
    const beat1 = Math.exp(-Math.pow((beatT - 0.14) / 0.055, 2));
    const beat2 = 0.62 * Math.exp(-Math.pow((beatT - 0.31) / 0.068, 2));
    const heartbeat = beat1 + beat2;

    u.uHeartbeat.value = heartbeat;
    u.uWaveRadius.value = beatT * 5.2;
    u.uWaveStrength.value = Math.max(0, 1 - beatT * 1.15) * (phase === 'MESSAGE' ? 0.62 : 0.92);
  }

  /**
   * Interpolation organique par trajectoires courbes, décalées et spiralées.
   * Garantit une métamorphose fluide sans aucun mouvement linéaire mécanique.
   */
  private updateMorph(
    globalProgress: number,
    targetShape: ParticleShapeData,
    indexMap: Int32Array,
    inwardSwirl: boolean,
  ): void {
    const pos = this.positions;
    const col = this.colors;
    const siz = this.sizes;
    const alp = this.alphas;

    const tPos = targetShape.positions;
    const tCol = targetShape.colors;
    const tSiz = targetShape.sizes;
    const tAlp = targetShape.alphas;

    const swirlSign = inwardSwirl ? 1.0 : -1.0;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const targetIdx = indexMap[i];
      const ti3 = targetIdx * 3;

      // Décalage individuel pour un flux progressif et vivant
      const delay = this.stagger[i] * 0.28;
      const localRaw = THREE.MathUtils.clamp((globalProgress - delay) / 0.72, 0, 1);
      const t = easeInOutCubic(localRaw);
      const arc = Math.sin(localRaw * Math.PI); // 0 aux extrémités, 1 au milieu

      const sx = this.startPos[i3];
      const sy = this.startPos[i3 + 1];
      const sz = this.startPos[i3 + 2];

      const tx = tPos[ti3];
      const ty = tPos[ti3 + 1];
      const tz = tPos[ti3 + 2];

      // Légère spirale organique autour de l'axe Y + ondulation 3D
      const swirlAngle = arc * (inwardSwirl ? 1.25 : 1.55) * swirlSign * (0.4 + this.stagger[i] * 0.8);
      const baseX = sx + (tx - sx) * t;
      const baseY = sy + (ty - sy) * t;
      const baseZ = sz + (tz - sz) * t;

      const cosA = Math.cos(swirlAngle);
      const sinA = Math.sin(swirlAngle);
      const rx = baseX * cosA - baseZ * sinA;
      const rz = baseX * sinA + baseZ * cosA;

      const amp = arc * this.arcHeight[i] * (inwardSwirl ? 0.42 : 0.68);
      pos[i3] = rx + this.swirlDir[i3] * amp;
      pos[i3 + 1] = baseY + this.swirlDir[i3 + 1] * amp * 0.75;
      pos[i3 + 2] = rz + this.swirlDir[i3 + 2] * amp;

      col[i3] = this.startCol[i3] + (tCol[ti3] - this.startCol[i3]) * t;
      col[i3 + 1] = this.startCol[i3 + 1] + (tCol[ti3 + 1] - this.startCol[i3 + 1]) * t;
      col[i3 + 2] = this.startCol[i3 + 2] + (tCol[ti3 + 2] - this.startCol[i3 + 2]) * t;

      siz[i] = this.startSize[i] + (tSiz[targetIdx] - this.startSize[i]) * t + arc * 0.08;
      alp[i] = Math.max(
        this.startAlpha[i] + (tAlp[targetIdx] - this.startAlpha[i]) * t,
        arc * 0.68,
      );
    }

    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
  }

  private markAllDirty(): void {
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    this.kindAttr.needsUpdate = true;
  }

  dispose(): void {
    this.fireworks.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
