import * as THREE from 'three';
import type { ExperiencePhase } from '../config/experience.config';
import type { QualityProfile } from '../config/quality.config';
import { generateRoseShape } from '../effects/RoseGenerator';
import { generateHeartShape } from '../effects/HeartGenerator';
import { Fireworks } from '../effects/Fireworks';
import type { ParticleShapeData } from '../scenes/geometryHelpers';
import { generateTicketShape } from '../scenes/TicketScene';
import { generateRollerCoasterShape, sampleCoasterTrack } from '../scenes/RollerCoasterScene';
import { generateFerrisWheelShape } from '../scenes/FerrisWheelScene';
import { generateConstellationShape } from '../scenes/ConstellationScene';
import { generateWalkShape } from '../scenes/WalkScene';
import { generateDinnerShape } from '../scenes/DinnerScene';
import { generateCinemaShape } from '../scenes/CinemaScene';
import { generateHandsShape } from '../scenes/HandsScene';
import { generateButterflyShape } from '../scenes/ButterflyScene';
import { generateInfinityShape } from '../scenes/InfinityScene';
import { generateAirplaneShape } from '../scenes/AirplaneScene';
import { PARTICLE_FRAGMENT_SHADER, PARTICLE_VERTEX_SHADER } from './ParticleShaders';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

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

const SHAPE_PHASES: ReadonlyArray<ExperiencePhase> = [
  'ROSE',
  'TICKET',
  'ROLLERCOASTER',
  'FERRIS_WHEEL',
  'CONSTELLATION',
  'WALK',
  'DINNER',
  'CINEMA',
  'HANDS',
  'BUTTERFLY',
  'INFINITY',
  'AIRPLANE',
  'HEART',
];

function isShapePhase(phase: ExperiencePhase): boolean {
  return SHAPE_PHASES.includes(phase);
}

export class ParticleSystem {
  readonly count: number;
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly fireworks: Fireworks;
  /** Wagon lumineux animé + sillage sur les montagnes russes */
  readonly coasterGroup: THREE.Group;

  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;

  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly sizes: Float32Array;
  private readonly alphas: Float32Array;
  private readonly kinds: Float32Array;
  private readonly phases: Float32Array;

  private readonly startPos: Float32Array;
  private readonly startCol: Float32Array;
  private readonly startSize: Float32Array;
  private readonly startAlpha: Float32Array;

  private readonly stagger: Float32Array;
  private readonly swirlDir: Float32Array;
  private readonly arcHeight: Float32Array;

  private readonly shapeCache = new Map<ExperiencePhase, ParticleShapeData>();
  private readonly indexMaps = new Map<ExperiencePhase, Int32Array>();

  private activeMorphTarget: ParticleShapeData | null = null;
  private activeMorphMap: Int32Array | null = null;
  private morphFinished = true;
  private morphDuration = 1.9;
  private morphInwardSwirl = true;

  private posAttr: THREE.BufferAttribute;
  private colAttr: THREE.BufferAttribute;
  private sizeAttr: THREE.BufferAttribute;
  private alphaAttr: THREE.BufferAttribute;
  private kindAttr: THREE.BufferAttribute;

  private readonly scratchRotVec = new THREE.Vector3();
  private readonly scratchQuat = new THREE.Quaternion();
  private readonly scratchInvQuat = new THREE.Quaternion();
  private readonly scratchLocalPointer = new THREE.Vector3();
  private readonly scratchLocalRipple = new THREE.Vector3();
  private readonly scratchTrackPos = new THREE.Vector3();

  private readonly coasterSprites: THREE.Sprite[] = [];
  private readonly coasterTex: THREE.CanvasTexture;
  private coasterProgress = 0;

  private autoRotY = 0;
  private heartWaveTimer = 0;
  private handsMeetProgress = 0;
  private wheelAngle = 0;
  private handsSparkFired = false;
  private fireworksCycleTimer = 0;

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
      this.arcHeight[i] = 1.1 + Math.random() * 2.5;
    }

    // Pré-génération unique des 13 sculptures 3D (partageant toutes le même buffer GPU)
    const builders: Record<string, (n: number) => ParticleShapeData> = {
      ROSE: generateRoseShape,
      TICKET: generateTicketShape,
      ROLLERCOASTER: generateRollerCoasterShape,
      FERRIS_WHEEL: generateFerrisWheelShape,
      CONSTELLATION: generateConstellationShape,
      WALK: generateWalkShape,
      DINNER: generateDinnerShape,
      CINEMA: generateCinemaShape,
      HANDS: generateHandsShape,
      BUTTERFLY: generateButterflyShape,
      INFINITY: generateInfinityShape,
      AIRPLANE: generateAirplaneShape,
      HEART: generateHeartShape,
    };

    SHAPE_PHASES.forEach((phase, idx) => {
      this.shapeCache.set(phase, builders[phase](this.count));
      this.indexMaps.set(phase, buildShuffledIndices(this.count, 4219 + idx * 1777));
    });

    this.fireworks = new Fireworks(this.count, isPortrait);

    // Wagon lumineux animé + sillage sur le circuit des montagnes russes
    this.coasterGroup = new THREE.Group();
    this.coasterTex = this.createGlowTexture();
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.coasterTex,
        color: i === 0 ? 0xfff6e5 : i < 3 ? 0xf7b2c6 : 0xf7d89c,
        transparent: true,
        opacity: Math.max(0.28, 1 - i * 0.14),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const s = i === 0 ? 1.15 : Math.max(0.38, 0.9 - i * 0.12);
      sprite.scale.set(s, s, 1);
      sprite.visible = false;
      this.coasterGroup.add(sprite);
      this.coasterSprites.push(sprite);
    }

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
        uRoseMode: { value: 0 },
        uHeartMode: { value: 0 },
        uWheelMode: { value: 0 },
        uWheelAngle: { value: 0 },
        uHandsMode: { value: 0 },
        uHandsMeet: { value: 0 },
        uButterflyMode: { value: 0 },
        uButterflyFlap: { value: 0 },
        uEnergyPulse: { value: 0 },
        uCandleFlicker: { value: 0 },
        uWalkMode: { value: 0 },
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
    this.points.add(this.coasterGroup);

    this.initIdleVeil();
  }

  private createGlowTexture(): THREE.CanvasTexture {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255, 250, 240, 1)');
      g.addColorStop(0.32, 'rgba(247, 210, 150, 0.58)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  initIdleVeil(): void {
    const cWarm = new THREE.Color('#fff1de');
    const cGold = new THREE.Color('#f0cb8b');
    const cRose = new THREE.Color('#e8a3b8');
    const tmp = new THREE.Color();

    for (let i = 0; i < this.count; i++) {
      const active = i % 9 === 0;
      const r = 3.2 + Math.pow(Math.random(), 0.7) * 14.5;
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

      this.sizes[i] = active ? 0.25 + Math.random() * 0.26 : 0.14;
      this.alphas[i] = active ? 0.34 + Math.random() * 0.32 : 0.0;
      this.kinds[i] = 0.0;
    }

    this.points.rotation.set(0, 0, 0);
    this.autoRotY = 0;
    this.morphFinished = true;
    this.hideCoasterWagon();
    this.markAllDirty();
  }

  setPixelRatio(pixelRatio: number): void {
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  private hideCoasterWagon(): void {
    for (const s of this.coasterSprites) s.visible = false;
  }

  onPhaseEnter(phase: ExperiencePhase): void {
    this.hideCoasterWagon();

    if (phase === 'INTRO') {
      this.fireworks.hideFlashes();
      this.initIdleVeil();
      return;
    }

    if (phase === 'FIREWORKS') {
      this.points.rotation.set(0, 0, 0);
      this.autoRotY = 0;
      this.morphFinished = true;
      this.fireworksCycleTimer = 0;
      this.fireworks.reset(this.positions, this.colors, this.sizes, this.alphas, this.kinds);
      this.markAllDirty();
      return;
    }

    if (isShapePhase(phase)) {
      this.fireworks.hideFlashes();
      this.snapshotWorldState();
      this.points.rotation.set(0, 0, 0);
      this.autoRotY = 0;

      const shape = this.shapeCache.get(phase) ?? null;
      const map = this.indexMaps.get(phase) ?? null;
      this.activeMorphTarget = shape;
      this.activeMorphMap = map;
      this.morphFinished = false;
      this.morphInwardSwirl = phase !== 'CONSTELLATION' && phase !== 'AIRPLANE';
      this.morphDuration = phase === 'ROSE' ? 2.1 : phase === 'HEART' ? 2.3 : 1.75;

      if (shape && map) {
        for (let i = 0; i < this.count; i++) {
          this.kinds[i] = shape.kinds[map[i]];
        }
        this.kindAttr.needsUpdate = true;
      }

      if (phase === 'HEART') {
        this.heartWaveTimer = 0;
      } else if (phase === 'HANDS') {
        this.handsMeetProgress = 0;
        this.handsSparkFired = false;
      } else if (phase === 'ROLLERCOASTER') {
        this.coasterProgress = 0;
      }
      return;
    }
  }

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
    userYaw: number,
    userPitch: number,
    pointerWorld: THREE.Vector3,
    pointerActive: boolean,
    rippleOrigin: THREE.Vector3,
    rippleAge: number,
    rippleStrength: number,
    focusDistance: number,
    onHandsSpark?: () => void,
  ): void {
    const u = this.material.uniforms;
    u.uTime.value = totalElapsed;
    u.uFocusDistance.value = focusDistance;

    // Rotation douce par scène + rotation utilisateur fluide pour explorer en 3D
    if (phase === 'ROSE' || phase === 'DINNER' || phase === 'FERRIS_WHEEL') {
      this.autoRotY += dt * (phase === 'FERRIS_WHEEL' ? 0.14 : 0.22);
      this.points.rotation.y = this.autoRotY + userYaw;
      this.points.rotation.x = THREE.MathUtils.lerp(this.points.rotation.x, userPitch, Math.min(1, dt * 5));
    } else if (phase === 'TICKET') {
      this.autoRotY = Math.sin(phaseElapsed * 0.9) * 0.26;
      this.points.rotation.y = THREE.MathUtils.lerp(this.points.rotation.y, this.autoRotY + userYaw, Math.min(1, dt * 4));
      this.points.rotation.x = THREE.MathUtils.lerp(this.points.rotation.x, Math.sin(phaseElapsed * 0.7) * 0.08 + userPitch * 0.6, Math.min(1, dt * 4));
    } else if (phase === 'ROLLERCOASTER') {
      this.autoRotY += dt * 0.16;
      this.points.rotation.y = this.autoRotY + userYaw;
      this.points.rotation.x = THREE.MathUtils.lerp(this.points.rotation.x, userPitch * 0.65, Math.min(1, dt * 4));
    } else if (phase === 'INFINITY') {
      this.autoRotY += dt * 0.26;
      this.points.rotation.y = this.autoRotY + userYaw;
      this.points.rotation.x = THREE.MathUtils.lerp(this.points.rotation.x, Math.sin(totalElapsed * 0.5) * 0.22 + userPitch, Math.min(1, dt * 4));
    } else if (phase === 'AIRPLANE') {
      this.autoRotY = Math.sin(phaseElapsed * 0.6) * 0.16;
      this.points.rotation.y = THREE.MathUtils.lerp(this.points.rotation.y, this.autoRotY + userYaw, Math.min(1, dt * 3.5));
      this.points.rotation.x = THREE.MathUtils.lerp(this.points.rotation.x, userPitch * 0.55, Math.min(1, dt * 3.5));
    } else if (phase === 'HEART') {
      this.autoRotY = Math.sin(totalElapsed * 0.34) * 0.26;
      this.points.rotation.y = THREE.MathUtils.lerp(this.points.rotation.y, this.autoRotY + userYaw, Math.min(1, dt * 4));
      this.points.rotation.x = THREE.MathUtils.lerp(this.points.rotation.x, userPitch * 0.85, Math.min(1, dt * 5));
    } else if (phase === 'BUTTERFLY' || phase === 'CONSTELLATION' || phase === 'WALK' || phase === 'CINEMA' || phase === 'HANDS') {
      this.autoRotY = Math.sin(phaseElapsed * 0.45) * (phase === 'CINEMA' || phase === 'HANDS' ? 0.12 : 0.22);
      this.points.rotation.y = THREE.MathUtils.lerp(this.points.rotation.y, this.autoRotY + userYaw, Math.min(1, dt * 4));
      this.points.rotation.x = THREE.MathUtils.lerp(this.points.rotation.x, userPitch * 0.6, Math.min(1, dt * 4));
    } else if (phase === 'IDLE' || phase === 'INTRO') {
      this.points.rotation.y += dt * (phase === 'INTRO' ? 0.07 : 0.025);
    }

    // Coordonnées pointeur / ripple en espace local
    this.scratchInvQuat.copy(this.points.quaternion).invert();
    this.scratchLocalPointer.copy(pointerWorld).applyQuaternion(this.scratchInvQuat);
    this.scratchLocalRipple.copy(rippleOrigin).applyQuaternion(this.scratchInvQuat);
    u.uPointer.value.copy(this.scratchLocalPointer);
    u.uRippleOrigin.value.copy(this.scratchLocalRipple);
    u.uRippleAge.value = rippleAge;
    u.uRippleStrength.value = rippleStrength;

    const wantPointer = pointerActive && isShapePhase(phase) ? 1 : 0;
    u.uPointerActive.value = THREE.MathUtils.lerp(u.uPointerActive.value, wantPointer, Math.min(1, dt * 6));

    // Activation fluide des uniforms GPU propres à chaque scène
    const lerpU = (name: string, target: number, speed = 4.0) => {
      u[name].value = THREE.MathUtils.lerp(u[name].value, target, Math.min(1, dt * speed));
    };

    lerpU('uRoseMode', phase === 'ROSE' ? 1 : 0);
    lerpU('uWheelMode', phase === 'FERRIS_WHEEL' ? 1 : 0);
    lerpU('uWalkMode', phase === 'WALK' ? 1 : 0);
    lerpU('uHandsMode', phase === 'HANDS' ? 1 : 0, 5.5);
    lerpU('uButterflyMode', phase === 'BUTTERFLY' ? 1 : 0, 5.0);
    lerpU(
      'uEnergyPulse',
      phase === 'CONSTELLATION' || phase === 'INFINITY' || phase === 'CINEMA' || phase === 'AIRPLANE'
        ? 1
        : 0,
    );
    lerpU('uCandleFlicker', phase === 'DINNER' ? 1 : 0);
    lerpU('uHeartMode', phase === 'HEART' ? 1 : 0);

    u.uRoseBreath.value = pointerActive ? 1.55 : 1.0;

    if (phase === 'FERRIS_WHEEL') {
      this.wheelAngle += dt * 0.48;
      u.uWheelAngle.value = this.wheelAngle;
    }

    if (phase === 'HANDS') {
      const meetT = THREE.MathUtils.clamp((phaseElapsed - 1.35) / 3.2, 0, 1);
      this.handsMeetProgress = easeInOutCubic(meetT);
      u.uHandsMeet.value = this.handsMeetProgress;
      if (this.handsMeetProgress >= 0.96 && !this.handsSparkFired) {
        this.handsSparkFired = true;
        onHandsSpark?.();
      }
    }

    if (phase === 'BUTTERFLY') {
      u.uButterflyFlap.value = Math.sin(totalElapsed * 7.2) * 0.68;
    }

    if (phase === 'IDLE' || phase === 'INTRO') {
      if (phase === 'INTRO') {
        const wake = Math.min(1, phaseElapsed / 2.2);
        for (let i = 0; i < this.count; i += 9) {
          this.alphas[i] = 0.28 + wake * 0.44;
        }
        this.alphaAttr.needsUpdate = true;
      }
      u.uHeartbeat.value = 0;
      u.uWaveStrength.value = 0;
      return;
    }

    if (phase === 'FIREWORKS') {
      // Relance doucement une nouvelle salve toutes les 7,2s tant que l'utilisatrice reste sur la scène
      this.fireworksCycleTimer += dt;
      if (this.fireworksCycleTimer >= 7.2) {
        this.fireworksCycleTimer = 0;
        this.fireworks.reset(this.positions, this.colors, this.sizes, this.alphas, this.kinds);
        this.markAllDirty();
      }
      this.fireworks.update(dt, this.fireworksCycleTimer, this.positions, this.alphas);
      this.posAttr.needsUpdate = true;
      this.alphaAttr.needsUpdate = true;
      u.uHeartbeat.value = 0;
      u.uWaveStrength.value = 0;
      return;
    }

    // Morphing spiralé fluide entre deux sculptures consécutives
    if (!this.morphFinished && this.activeMorphTarget && this.activeMorphMap) {
      this.fireworks.updateFlashes(dt);
      const mp = Math.min(1, phaseElapsed / this.morphDuration);
      this.updateMorph(mp, this.activeMorphTarget, this.activeMorphMap, this.morphInwardSwirl);
      if (mp >= 1) {
        this.morphFinished = true;
      }
    }

    // Wagon lumineux des montagnes russes
    if (phase === 'ROLLERCOASTER') {
      const visible = phaseElapsed > 1.05;
      this.coasterProgress = (this.coasterProgress + dt * 0.28) % 1;
      for (let i = 0; i < this.coasterSprites.length; i++) {
        const sp = this.coasterSprites[i];
        sp.visible = visible;
        if (!visible) continue;
        const uPos = (this.coasterProgress - i * 0.016 + 1) % 1;
        sampleCoasterTrack(uPos, this.scratchTrackPos);
        sp.position.copy(this.scratchTrackPos);
        sp.position.y += 0.22;
      }
    }

    // Battement organique du cœur final
    if (phase === 'HEART') {
      const cycleLen = 1.48;
      this.heartWaveTimer = (this.heartWaveTimer + dt) % cycleLen;
      const beatT = this.heartWaveTimer / cycleLen;
      const beat1 = Math.exp(-Math.pow((beatT - 0.14) / 0.055, 2));
      const beat2 = 0.62 * Math.exp(-Math.pow((beatT - 0.31) / 0.068, 2));
      u.uHeartbeat.value = beat1 + beat2;
      u.uWaveRadius.value = beatT * 5.2;
      u.uWaveStrength.value = Math.max(0, 1 - beatT * 1.15) * 0.72;
    } else {
      u.uHeartbeat.value = 0;
      u.uWaveStrength.value = 0;
    }
  }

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

      const delay = this.stagger[i] * 0.24;
      const localRaw = THREE.MathUtils.clamp((globalProgress - delay) / 0.76, 0, 1);
      const t = easeInOutCubic(localRaw);
      const arc = Math.sin(localRaw * Math.PI);

      const sx = this.startPos[i3];
      const sy = this.startPos[i3 + 1];
      const sz = this.startPos[i3 + 2];

      const tx = tPos[ti3];
      const ty = tPos[ti3 + 1];
      const tz = tPos[ti3 + 2];

      const swirlAngle = arc * (inwardSwirl ? 0.95 : 1.15) * swirlSign * (0.4 + this.stagger[i] * 0.7);
      const baseX = sx + (tx - sx) * t;
      const baseY = sy + (ty - sy) * t;
      const baseZ = sz + (tz - sz) * t;

      const cosA = Math.cos(swirlAngle);
      const sinA = Math.sin(swirlAngle);
      const rx = baseX * cosA - baseZ * sinA;
      const rz = baseX * sinA + baseZ * cosA;

      const amp = arc * this.arcHeight[i] * 0.34;
      pos[i3] = rx + this.swirlDir[i3] * amp;
      pos[i3 + 1] = baseY + this.swirlDir[i3 + 1] * amp * 0.7;
      pos[i3 + 2] = rz + this.swirlDir[i3 + 2] * amp;

      col[i3] = this.startCol[i3] + (tCol[ti3] - this.startCol[i3]) * t;
      col[i3 + 1] = this.startCol[i3 + 1] + (tCol[ti3 + 1] - this.startCol[i3 + 1]) * t;
      col[i3 + 2] = this.startCol[i3 + 2] + (tCol[ti3 + 2] - this.startCol[i3 + 2]) * t;

      siz[i] = this.startSize[i] + (tSiz[targetIdx] - this.startSize[i]) * t + arc * 0.06;
      alp[i] = Math.max(
        this.startAlpha[i] + (tAlp[targetIdx] - this.startAlpha[i]) * t,
        arc * 0.56,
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
    this.coasterSprites.forEach((s) => (s.material as THREE.SpriteMaterial).dispose());
    this.coasterTex.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
