import * as THREE from 'three';
import type { ExperiencePhase } from '../config/experience.config';

export class CameraController {
  readonly camera: THREE.PerspectiveCamera;

  private aspect = 1;
  private isPortrait = false;

  private currentPos = new THREE.Vector3(0, 0, 14);
  private targetPos = new THREE.Vector3(0, 0, 14);
  private currentLookAt = new THREE.Vector3(0, 0, 0);
  private targetLookAt = new THREE.Vector3(0, 0, 0);

  /** Angles orbit utilisateur (drag souris / doigt) */
  private userYaw = 0;
  private userPitch = 0;
  private smoothYaw = 0;
  private smoothPitch = 0;

  /** Parallaxe subtile souris */
  private parallaxX = 0;
  private parallaxY = 0;
  private smoothParallaxX = 0;
  private smoothParallaxY = 0;

  private readonly scratchBase = new THREE.Vector3();
  private readonly scratchOrbit = new THREE.Vector3();

  constructor(width: number, height: number) {
    this.aspect = Math.max(0.1, width / Math.max(1, height));
    this.isPortrait = this.aspect < 0.85;
    this.camera = new THREE.PerspectiveCamera(44, this.aspect, 0.2, 120);
    this.camera.position.copy(this.currentPos);
  }

  resize(width: number, height: number): void {
    this.aspect = Math.max(0.1, width / Math.max(1, height));
    this.isPortrait = this.aspect < 0.85;
    this.camera.aspect = this.aspect;
    this.camera.fov = this.isPortrait ? 52 : 42;
    this.camera.updateProjectionMatrix();
  }

  setParallax(nx: number, ny: number): void {
    this.parallaxX = THREE.MathUtils.clamp(nx, -1, 1);
    this.parallaxY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  addDragOrbit(deltaYaw: number, deltaPitch: number): void {
    this.userYaw += deltaYaw;
    this.userPitch = THREE.MathUtils.clamp(this.userPitch + deltaPitch, -0.78, 0.78);
  }

  resetOrbit(): void {
    this.userYaw = 0;
    this.userPitch = 0;
  }

  getYawOffset(): number {
    return this.smoothYaw;
  }

  getPitchOffset(): number {
    return this.smoothPitch;
  }

  update(
    dt: number,
    phase: ExperiencePhase,
    phaseElapsed: number,
    phaseProgress: number,
    totalElapsed: number,
    isDragging: boolean,
  ): void {
    const portraitScale = this.isPortrait ? 1.32 : 1.0;

    // Retour très doux de l'orbit utilisateur uniquement pendant les phases d'intro
    if (!isDragging && (phase === 'IDLE' || phase === 'INTRO' || phase === 'FIREWORKS')) {
      this.userYaw = THREE.MathUtils.lerp(this.userYaw, 0, Math.min(1, dt * 1.4));
      this.userPitch = THREE.MathUtils.lerp(this.userPitch, 0, Math.min(1, dt * 1.4));
    }

    const driftX = Math.sin(totalElapsed * 0.23) * 0.55;
    const driftY = Math.cos(totalElapsed * 0.17) * 0.35;

    switch (phase) {
      case 'IDLE':
        this.targetPos.set(driftX * 0.6, driftY * 0.5, 16.5 * portraitScale);
        this.targetLookAt.set(0, 0.2, 0);
        break;
      case 'INTRO':
        this.targetPos.set(
          driftX * 0.7,
          driftY * 0.5,
          (16.5 - phaseProgress * 1.0) * portraitScale,
        );
        this.targetLookAt.set(0, 0.3, 0);
        break;
      case 'FIREWORKS':
        this.targetPos.set(
          Math.sin(phaseElapsed * 0.42) * 1.25,
          -0.8 + Math.cos(phaseElapsed * 0.28) * 0.4,
          (18.0 - phaseProgress * 1.1) * portraitScale,
        );
        this.targetLookAt.set(0, 1.05, -3.5);
        break;
      case 'GATHERING':
        this.targetPos.set(
          Math.sin(phaseElapsed * 0.48) * 1.5,
          1.15 - phaseProgress * 0.25,
          (15.2 - phaseProgress * 2.8) * portraitScale,
        );
        this.targetLookAt.set(0, -0.45 - phaseProgress * 0.65, 0);
        break;
      case 'ROSE':
        this.targetPos.set(
          driftX * 0.85,
          1.1 + Math.sin(phaseElapsed * 0.34) * 0.32,
          (this.isPortrait ? 13.0 : 12.2) * portraitScale,
        );
        this.targetLookAt.set(0, this.isPortrait ? -1.45 : -1.15, 0);
        break;
      case 'TRANSITION':
        this.targetPos.set(
          Math.sin(phaseElapsed * 0.44) * 1.35,
          0.7 - phaseProgress * 0.45,
          (12.2 + Math.sin(phaseProgress * Math.PI) * 1.9 + phaseProgress * 0.8) *
            portraitScale,
        );
        this.targetLookAt.set(0, this.isPortrait ? -1.35 : -1.0, 0);
        break;
      case 'HEART':
        this.targetPos.set(
          driftX * 0.52,
          0.15 + driftY * 0.24,
          (this.isPortrait ? 13.8 : 12.8) * portraitScale,
        );
        this.targetLookAt.set(0, this.isPortrait ? -1.4 : -0.95, 0);
        break;
      case 'MESSAGE': {
        // Place le cœur battant élégamment dans la moitié supérieure pour laisser
        // toute la place au texte français sans l'obstruer (portrait mobile & desktop).
        const msgZ = this.isPortrait ? 16.4 : 13.8;
        const lookY = this.isPortrait ? -2.35 : -1.85;
        const camY = this.isPortrait ? -0.35 : -0.15;
        this.targetPos.set(driftX * 0.35, camY + driftY * 0.18, msgZ);
        this.targetLookAt.set(0, lookY, 0);
        break;
      }
    }

    const followLerp = 1 - Math.exp(-dt * 2.2);
    this.currentPos.lerp(this.targetPos, followLerp);
    this.currentLookAt.lerp(this.targetLookAt, followLerp);

    const orbitLerp = 1 - Math.exp(-dt * 6.5);
    this.smoothYaw = THREE.MathUtils.lerp(this.smoothYaw, this.userYaw, orbitLerp);
    this.smoothPitch = THREE.MathUtils.lerp(this.smoothPitch, this.userPitch, orbitLerp);

    const paraLerp = 1 - Math.exp(-dt * 3.5);
    this.smoothParallaxX = THREE.MathUtils.lerp(this.smoothParallaxX, this.parallaxX, paraLerp);
    this.smoothParallaxY = THREE.MathUtils.lerp(this.smoothParallaxY, this.parallaxY, paraLerp);

    // Applique une parallaxe douce à la caméra sans casser la composition
    this.scratchBase.copy(this.currentPos);
    this.scratchBase.x += this.smoothParallaxX * 0.65;
    this.scratchBase.y += this.smoothParallaxY * 0.42;

    // Applique une légère élévation orbitale pendant les phases sans cible objet
    if (phase === 'IDLE' || phase === 'FIREWORKS') {
      const offset = this.scratchOrbit.copy(this.scratchBase).sub(this.currentLookAt);
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.smoothYaw * 0.25);
      this.scratchBase.copy(this.currentLookAt).add(offset);
    }

    this.camera.position.copy(this.scratchBase);
    this.camera.lookAt(this.currentLookAt);
  }
}
