import * as THREE from 'three';
import type { ExperiencePhase } from '../config/experience.config';

export class CameraController {
  readonly camera: THREE.PerspectiveCamera;

  private aspect = 1;
  private isPortrait = false;

  private currentPos = new THREE.Vector3(0, 0, 15.5);
  private targetPos = new THREE.Vector3(0, 0, 15.5);
  private currentLookAt = new THREE.Vector3(0, 0, 0);
  private targetLookAt = new THREE.Vector3(0, 0, 0);

  private userYaw = 0;
  private userPitch = 0;
  private smoothYaw = 0;
  private smoothPitch = 0;

  private parallaxX = 0;
  private parallaxY = 0;
  private smoothParallaxX = 0;
  private smoothParallaxY = 0;

  private readonly scratchBase = new THREE.Vector3();
  private readonly scratchOrbit = new THREE.Vector3();

  constructor(width: number, height: number) {
    this.aspect = Math.max(0.1, width / Math.max(1, height));
    this.isPortrait = this.aspect < 0.85;
    this.camera = new THREE.PerspectiveCamera(this.isPortrait ? 52 : 42, this.aspect, 0.2, 120);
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
    totalElapsed: number,
    isDragging: boolean,
  ): void {
    const pScale = this.isPortrait ? 1.38 : 1.0;
    const textLift = this.isPortrait ? -1.55 : -1.1;

    if (!isDragging && (phase === 'IDLE' || phase === 'INTRO' || phase === 'FIREWORKS')) {
      this.userYaw = THREE.MathUtils.lerp(this.userYaw, 0, Math.min(1, dt * 1.4));
      this.userPitch = THREE.MathUtils.lerp(this.userPitch, 0, Math.min(1, dt * 1.4));
    }

    const driftX = Math.sin(totalElapsed * 0.23) * 0.45;
    const driftY = Math.cos(totalElapsed * 0.17) * 0.28;

    switch (phase) {
      case 'IDLE':
        this.targetPos.set(driftX * 0.6, driftY * 0.5, 16.5 * pScale);
        this.targetLookAt.set(0, 0.2, 0);
        break;
      case 'INTRO':
        this.targetPos.set(driftX * 0.7, driftY * 0.5, 15.8 * pScale);
        this.targetLookAt.set(0, 0.25, 0);
        break;
      case 'FIREWORKS':
        this.targetPos.set(Math.sin(phaseElapsed * 0.4) * 1.2, -0.7 + driftY * 0.8, 18.0 * pScale);
        this.targetLookAt.set(0, 0.9, -3.5);
        break;
      case 'ROSE':
        this.targetPos.set(driftX * 0.75, 1.15 + driftY * 0.6, 12.6 * pScale);
        this.targetLookAt.set(0, textLift, 0);
        break;
      case 'ROLLERCOASTER':
        this.targetPos.set(Math.sin(phaseElapsed * 0.45) * 2.1, 1.85, 14.2 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.45 : -1.0, 0);
        break;
      case 'FERRIS_WHEEL':
        this.targetPos.set(driftX * 0.6, 0.65, 14.0 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.35 : -0.95, 0);
        break;
      case 'CONSTELLATION':
        this.targetPos.set(driftX * 0.65, 0.35 + driftY * 0.5, 13.6 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.2 : -0.8, 0);
        break;
      case 'WALK':
        this.targetPos.set(Math.sin(phaseElapsed * 0.36) * 1.15, 0.55, 12.2 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.4 : -0.95, 0);
        break;
      case 'DINNER':
        this.targetPos.set(Math.sin(phaseElapsed * 0.42) * 1.8, 1.55, 12.0 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.35 : -0.95, 0);
        break;
      case 'CINEMA':
        this.targetPos.set(-0.6 + driftX * 0.5, 0.45, 13.8 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.3 : -0.85, -0.3);
        break;
      case 'HANDS':
        this.targetPos.set(driftX * 0.35, 0.15, 13.0 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.2 : -0.75, 0);
        break;
      case 'BUTTERFLY':
        this.targetPos.set(driftX * 0.5, 0.35 + driftY * 0.5, 12.2 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.25 : -0.8, 0);
        break;
      case 'INFINITY':
        this.targetPos.set(driftX * 0.5, 0.25, 12.6 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.2 : -0.8, 0);
        break;
      case 'AIRPLANE':
        this.targetPos.set(Math.sin(phaseElapsed * 0.4) * 1.4, 0.55, 13.8 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.3 : -0.9, 0);
        break;
      case 'TICKET':
        this.targetPos.set(driftX * 0.45, 0.25 + driftY * 0.4, 11.8 * pScale);
        this.targetLookAt.set(0, this.isPortrait ? -1.25 : -0.8, 0);
        break;
      case 'HEART': {
        const msgZ = this.isPortrait ? 16.8 : 14.2;
        const lookY = this.isPortrait ? -2.45 : -1.95;
        const camY = this.isPortrait ? -0.3 : -0.1;
        this.targetPos.set(driftX * 0.32, camY + driftY * 0.18, msgZ);
        this.targetLookAt.set(0, lookY, 0);
        break;
      }
    }

    const followLerp = 1 - Math.exp(-dt * 2.1);
    this.currentPos.lerp(this.targetPos, followLerp);
    this.currentLookAt.lerp(this.targetLookAt, followLerp);

    const orbitLerp = 1 - Math.exp(-dt * 6.5);
    this.smoothYaw = THREE.MathUtils.lerp(this.smoothYaw, this.userYaw, orbitLerp);
    this.smoothPitch = THREE.MathUtils.lerp(this.smoothPitch, this.userPitch, orbitLerp);

    const paraLerp = 1 - Math.exp(-dt * 3.5);
    this.smoothParallaxX = THREE.MathUtils.lerp(this.smoothParallaxX, this.parallaxX, paraLerp);
    this.smoothParallaxY = THREE.MathUtils.lerp(this.smoothParallaxY, this.parallaxY, paraLerp);

    this.scratchBase.copy(this.currentPos);
    this.scratchBase.x += this.smoothParallaxX * 0.6;
    this.scratchBase.y += this.smoothParallaxY * 0.38;

    if (phase === 'IDLE' || phase === 'INTRO' || phase === 'FIREWORKS') {
      const offset = this.scratchOrbit.copy(this.scratchBase).sub(this.currentLookAt);
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.smoothYaw * 0.25);
      this.scratchBase.copy(this.currentLookAt).add(offset);
    }

    this.camera.position.copy(this.scratchBase);
    this.camera.lookAt(this.currentLookAt);
  }
}
