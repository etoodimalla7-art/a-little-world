import * as THREE from 'three';
import { experienceConfig, type ExperiencePhase } from '../config/experience.config';
import { detectQualityProfile, detectSoftwareGl, type QualityProfile } from '../config/quality.config';
import { StateMachine, type StateSnapshot } from './StateMachine';
import { CameraController } from './CameraController';
import { AudioController } from './AudioController';
import { AmbientEffects } from '../effects/AmbientEffects';
import { BloomEffect } from '../effects/BloomEffect';
import { ParticleSystem } from '../particles/ParticleSystem';
import { PointerController } from '../interactions/PointerController';

export interface ExperienceCallbacks {
  onStateChange: (state: StateSnapshot) => void;
  onFirstInteract: () => void;
  onWebglError: () => void;
}

export class Experience {
  readonly stateMachine: StateMachine;
  readonly audio: AudioController;
  readonly profile: QualityProfile;

  private readonly container: HTMLElement;
  private readonly callbacks: ExperienceCallbacks;
  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly cameraController: CameraController;
  private readonly ambient: AmbientEffects;
  private readonly particles: ParticleSystem;
  private readonly bloom: BloomEffect;
  private readonly pointer: PointerController;

  private rafId: number | null = null;
  private isDisposed = false;
  private isPaused = false;
  private isContextLost = false;
  private lastTimestamp = 0;
  private width = 1;
  private height = 1;

  private readonly boundResize: () => void;
  private readonly boundVisibility: () => void;
  private readonly boundContextLost: (e: Event) => void;
  private readonly boundContextRestored: () => void;

  constructor(container: HTMLElement, callbacks: ExperienceCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.stateMachine = new StateMachine();
    this.audio = new AudioController(
      experienceConfig.audioUrl,
      experienceConfig.audioDefaultVolume,
    );

    this.width = Math.max(1, container.clientWidth || window.innerWidth);
    this.height = Math.max(1, container.clientHeight || window.innerHeight);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(experienceConfig.backgroundColor);
    this.scene.fog = new THREE.FogExp2(experienceConfig.backgroundColor, 0.011);

    // Création sécurisée du renderer WebGL avec détection logicielle (SwiftShader/llvmpipe)
    const testCanvas = document.createElement('canvas');
    const testGl =
      testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!testGl) {
      throw new Error('WEBGL_UNAVAILABLE');
    }
    const isSoftwareGl = detectSoftwareGl(testGl);
    this.profile = detectQualityProfile(isSoftwareGl);

    this.renderer = new THREE.WebGLRenderer({
      canvas: testCanvas,
      powerPreference: 'high-performance',
      antialias: this.profile.antialias,
      alpha: false,
      stencil: false,
    });

    const dpr = this.profile.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, this.profile.maxPixelRatio);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    this.container.appendChild(this.renderer.domElement);

    this.cameraController = new CameraController(this.width, this.height);

    this.ambient = new AmbientEffects(this.profile.ambientCount, dpr);
    this.scene.add(this.ambient.points);

    this.particles = new ParticleSystem(
      this.profile,
      dpr,
      () => this.width / Math.max(1, this.height) < 0.85,
    );
    this.scene.add(this.particles.points);
    this.scene.add(this.particles.fireworks.flashGroup);

    this.bloom = new BloomEffect(
      this.renderer,
      this.scene,
      this.cameraController.camera,
      this.width,
      this.height,
      this.profile,
    );

    this.pointer = new PointerController(
      this.renderer.domElement,
      this.cameraController.camera,
      (dxYaw, dyPitch) => {
        this.cameraController.addDragOrbit(dxYaw, dyPitch);
      },
      () => {
        this.callbacks.onFirstInteract();
      },
    );

    this.stateMachine.subscribe((snap, prev) => {
      if (snap.phase !== prev) {
        this.cameraController.resetOrbit();
        this.particles.onPhaseEnter(snap.phase);
        this.adjustBloomForPhase(snap.phase);
      }
      this.callbacks.onStateChange(snap);
    });

    this.boundResize = this.handleResize.bind(this);
    this.boundVisibility = this.handleVisibilityChange.bind(this);
    this.boundContextLost = this.handleContextLost.bind(this);
    this.boundContextRestored = this.handleContextRestored.bind(this);

    window.addEventListener('resize', this.boundResize, { passive: true });
    window.addEventListener('orientationchange', this.boundResize, { passive: true });
    document.addEventListener('visibilitychange', this.boundVisibility);
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.boundContextRestored);

    this.handleResize();
    this.lastTimestamp = performance.now();
    this.audio.tryAutoplay();
    this.scheduleNextFrame();
  }

  start(): void {
    this.audio.unlockAndPlay();
    this.cameraController.resetOrbit();
    this.stateMachine.start();
  }

  advance(): boolean {
    return this.stateMachine.advance();
  }

  markMessageComplete(): void {
    this.stateMachine.markMessageComplete();
  }

  replay(): void {
    this.audio.unlockAndPlay();
    this.cameraController.resetOrbit();
    this.stateMachine.replay();
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  private adjustBloomForPhase(phase: ExperiencePhase): void {
    if (!this.bloom.isEnabled) return;
    switch (phase) {
      case 'FIREWORKS':
        this.bloom.setStrength(this.profile.bloomStrength * 1.15);
        break;
      case 'CONSTELLATION':
      case 'HANDS':
      case 'INFINITY':
        this.bloom.setStrength(this.profile.bloomStrength * 1.05);
        break;
      case 'HEART':
        this.bloom.setStrength(this.profile.bloomStrength * 0.94);
        break;
      default:
        this.bloom.setStrength(this.profile.bloomStrength * 0.98);
    }
  }

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.width = w;
    this.height = h;

    const dpr = this.profile.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, this.profile.maxPixelRatio);

    this.cameraController.resize(w, h);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.ambient.setPixelRatio(dpr);
    this.particles.setPixelRatio(dpr);
    this.bloom.resize(w, h, dpr);
  }

  private handleVisibilityChange(): void {
    this.isPaused = document.hidden;
    if (!this.isPaused) {
      this.lastTimestamp = performance.now();
    }
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.isContextLost = true;
    this.callbacks.onWebglError();
  }

  private handleContextRestored(): void {
    this.isContextLost = false;
    this.lastTimestamp = performance.now();
  }

  /** Cadence compatible GPU matériel (requestAnimationFrame) et WebGL logiciel */
  private scheduleNextFrame(): void {
    if (this.isDisposed) return;
    if (this.profile.isSoftwareGl) {
      const gl = this.renderer.getContext();
      if (typeof gl.finish === 'function') {
        gl.finish();
      }
      this.rafId = window.setTimeout(() => this.tick(performance.now()), 16);
    } else {
      this.rafId = requestAnimationFrame((now) => this.tick(now));
    }
  }

  private handsRippleOrigin = new THREE.Vector3(0, 0.35, 0.04);
  private handsRippleAge = 10;
  private handsRippleStrength = 0;

  private tick(now: number): void {
    if (this.isDisposed) return;

    const rawDt = (now - this.lastTimestamp) * 0.001;
    this.lastTimestamp = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (!this.isPaused && !this.isContextLost) {
      this.stateMachine.update(dt);
      const phase = this.stateMachine.phase;
      const totalElapsed = this.stateMachine.totalElapsed + (phase === 'IDLE' ? now * 0.001 : 0);

      this.pointer.update(dt);
      this.cameraController.setParallax(
        this.pointer.isActive ? this.pointer.ndc.x * 0.75 : 0,
        this.pointer.isActive ? this.pointer.ndc.y * 0.75 : 0,
      );
      this.cameraController.update(
        dt,
        phase,
        this.stateMachine.phaseElapsed,
        totalElapsed,
        this.pointer.isDragging,
      );

      const focusDist = this.cameraController.camera.position.length();

      if (this.handsRippleStrength > 0) {
        this.handsRippleAge += dt;
        this.handsRippleStrength = Math.max(0, this.handsRippleStrength - dt * 0.38);
      }

      const useHandsRipple = this.handsRippleStrength > this.pointer.rippleIntensity;

      this.ambient.update(totalElapsed, dt);
      this.particles.update(
        dt,
        totalElapsed,
        phase,
        this.stateMachine.phaseElapsed,
        this.cameraController.getYawOffset(),
        this.cameraController.getPitchOffset(),
        this.pointer.worldPoint,
        this.pointer.isActive,
        useHandsRipple ? this.handsRippleOrigin : this.pointer.rippleOrigin,
        useHandsRipple ? this.handsRippleAge : this.pointer.rippleProgress,
        useHandsRipple ? this.handsRippleStrength : this.pointer.rippleIntensity,
        focusDist,
        () => {
          this.handsRippleAge = 0;
          this.handsRippleStrength = 1.0;
        },
      );

      this.bloom.render(this.renderer, this.scene, this.cameraController.camera);
    }

    this.scheduleNextFrame();
  }

  dispose(): void {
    this.isDisposed = true;
    if (this.rafId !== null) {
      if (this.profile.isSoftwareGl) {
        clearTimeout(this.rafId);
      } else {
        cancelAnimationFrame(this.rafId);
      }
      this.rafId = null;
    }

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('orientationchange', this.boundResize);
    document.removeEventListener('visibilitychange', this.boundVisibility);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.boundContextRestored);

    this.pointer.dispose();
    this.ambient.dispose();
    this.particles.dispose();
    this.bloom.dispose();
    this.audio.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
