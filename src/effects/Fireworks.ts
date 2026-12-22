import * as THREE from 'three';

type BurstType = 'sphere' | 'willow' | 'comet' | 'asymmetric' | 'micro';

interface ShellPlan {
  launchTime: number;
  burstTime: number;
  startX: number;
  startY: number;
  startZ: number;
  apexX: number;
  apexY: number;
  apexZ: number;
  type: BurstType;
  paletteIndex: number;
  radiusSpeed: number;
  startParticle: number;
  particleCount: number;
  hasExploded: boolean;
  hasMicroBursted: boolean;
}

const SHELL_PALETTES: ReadonlyArray<ReadonlyArray<string>> = [
  ['#fff6e8', '#f7ddb0', '#e7b56a'], // Champagne & Or
  ['#ffd9e4', '#f69bb6', '#db4b73'], // Rose nacré & velours
  ['#fff4e0', '#f5c790', '#e58e62'], // Cuivre chaud & ivoire
  ['#fff7ec', '#ffd0de', '#f7d8a3'], // Or rose poudré
  ['#ffe7c8', '#f3b37a', '#e86f8c'], // Aurore dorée
];

/**
 * Simulation physique 3D de feux d'artifice exploitant directement
 * le pool principal de particules GPU.
 * Aucune particule ne disparaît : toutes restent prêtes à converger vers la rose.
 */
export class Fireworks {
  private readonly count: number;
  private readonly velocities: Float32Array;
  private readonly shellIndex: Int16Array;
  private readonly drag: Float32Array;
  private readonly gravityScale: Float32Array;
  private readonly localDelay: Float32Array;
  private readonly baseBrightness: Float32Array;
  private readonly isTrail: Uint8Array;
  private readonly shells: ShellPlan[] = [];
  private readonly isPortrait: () => boolean;

  /** Halo flash discret au moment précis de chaque éclatement */
  readonly flashGroup: THREE.Group;
  private flashSprites: Array<{
    sprite: THREE.Sprite;
    age: number;
    maxAge: number;
    maxScale: number;
    active: boolean;
  }> = [];
  private flashTexture: THREE.CanvasTexture;

  constructor(count: number, isPortrait: () => boolean) {
    this.count = count;
    this.isPortrait = isPortrait;
    this.velocities = new Float32Array(count * 3);
    this.shellIndex = new Int16Array(count);
    this.drag = new Float32Array(count);
    this.gravityScale = new Float32Array(count);
    this.localDelay = new Float32Array(count);
    this.baseBrightness = new Float32Array(count);
    this.isTrail = new Uint8Array(count);

    this.flashGroup = new THREE.Group();
    this.flashTexture = this.createFlashTexture();

    for (let i = 0; i < 6; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.flashTexture,
        color: 0xffe8cc,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.flashGroup.add(sprite);
      this.flashSprites.push({ sprite, age: 0, maxAge: 0.7, maxScale: 6, active: false });
    }
  }

  private createFlashTexture(): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255, 250, 240, 0.95)');
      g.addColorStop(0.22, 'rgba(249, 212, 165, 0.48)');
      g.addColorStop(0.55, 'rgba(235, 130, 155, 0.14)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /** Prépare une salve chorégraphiée de 7 fusées à différentes profondeurs 3D */
  reset(
    positions: Float32Array,
    colors: Float32Array,
    sizes: Float32Array,
    alphas: Float32Array,
    kinds: Float32Array,
  ): void {
    this.shells.length = 0;
    const spreadX = this.isPortrait() ? 4.4 : 8.4;

    const specs: Array<{
      launch: number;
      ascend: number;
      xFactor: number;
      apexY: number;
      z: number;
      type: BurstType;
      palette: number;
      speed: number;
      weight: number;
    }> = [
      { launch: 0.0, ascend: 0.72, xFactor: -0.02, apexY: 2.55, z: -2.2, type: 'sphere', palette: 0, speed: 6.4, weight: 0.17 },
      { launch: 0.42, ascend: 0.74, xFactor: -0.62, apexY: 3.15, z: -5.4, type: 'willow', palette: 1, speed: 5.8, weight: 0.14 },
      { launch: 0.85, ascend: 0.75, xFactor: 0.62, apexY: 2.75, z: -4.2, type: 'comet', palette: 2, speed: 6.8, weight: 0.14 },
      { launch: 1.55, ascend: 0.72, xFactor: -0.32, apexY: 3.65, z: -7.6, type: 'asymmetric', palette: 3, speed: 6.2, weight: 0.13 },
      { launch: 2.05, ascend: 0.74, xFactor: 0.34, apexY: 2.15, z: -1.6, type: 'micro', palette: 4, speed: 7.0, weight: 0.14 },
      { launch: 2.65, ascend: 0.74, xFactor: -0.54, apexY: 1.95, z: -3.0, type: 'willow', palette: 0, speed: 5.6, weight: 0.13 },
      { launch: 3.1, ascend: 0.76, xFactor: 0.04, apexY: 2.85, z: -1.8, type: 'sphere', palette: 1, speed: 7.5, weight: 0.15 },
    ];

    let cursor = 0;
    specs.forEach((sp, sIdx) => {
      const pCount =
        sIdx === specs.length - 1
          ? this.count - cursor
          : Math.floor(this.count * sp.weight);
      const apexX = sp.xFactor * spreadX;
      const startX = apexX + (Math.random() - 0.5) * 1.4;
      const startY = -8.5 - Math.random() * 1.6;
      const startZ = sp.z + (Math.random() - 0.5) * 0.8;

      this.shells.push({
        launchTime: sp.launch,
        burstTime: sp.launch + sp.ascend,
        startX,
        startY,
        startZ,
        apexX,
        apexY: sp.apexY,
        apexZ: sp.z,
        type: sp.type,
        paletteIndex: sp.palette,
        radiusSpeed: sp.speed,
        startParticle: cursor,
        particleCount: pCount,
        hasExploded: false,
        hasMicroBursted: false,
      });

      const pal = SHELL_PALETTES[sp.palette % SHELL_PALETTES.length];
      const c0 = new THREE.Color(pal[0]);
      const c1 = new THREE.Color(pal[1]);
      const c2 = new THREE.Color(pal[2]);
      const tmp = new THREE.Color();

      for (let i = cursor; i < cursor + pCount; i++) {
        this.shellIndex[i] = sIdx;
        positions[i * 3] = startX;
        positions[i * 3 + 1] = startY;
        positions[i * 3 + 2] = startZ;

        this.velocities[i * 3] = 0;
        this.velocities[i * 3 + 1] = 0;
        this.velocities[i * 3 + 2] = 0;

        const rPick = Math.random();
        const trail = rPick < 0.14;
        this.isTrail[i] = trail ? 1 : 0;

        if (trail) {
          tmp.copy(c0).lerp(c1, 0.35);
          this.localDelay[i] = Math.random() * 0.9;
          sizes[i] = 0.24 + Math.random() * 0.2;
          alphas[i] = 0;
          this.baseBrightness[i] = 0.95;
        } else {
          const blend = Math.random();
          if (blend < 0.3) tmp.copy(c0).lerp(c1, blend / 0.3);
          else tmp.copy(c1).lerp(c2, (blend - 0.3) / 0.7);
          this.localDelay[i] = Math.random() * 0.08;
          sizes[i] = sp.type === 'willow' ? 0.34 + Math.random() * 0.3 : 0.3 + Math.random() * 0.38;
          alphas[i] = 0;
          this.baseBrightness[i] = 0.85 + Math.random() * 0.45;
        }

        colors[i * 3] = tmp.r * this.baseBrightness[i];
        colors[i * 3 + 1] = tmp.g * this.baseBrightness[i];
        colors[i * 3 + 2] = tmp.b * this.baseBrightness[i];
        kinds[i] = 0.0;
        this.drag[i] = sp.type === 'willow' ? 1.45 : 1.05;
        this.gravityScale[i] = sp.type === 'willow' ? 1.35 : 0.85;
      }

      cursor += pCount;
    });

    this.flashSprites.forEach((f) => {
      f.active = false;
      f.sprite.visible = false;
      (f.sprite.material as THREE.SpriteMaterial).opacity = 0;
    });
  }

  private triggerFlash(x: number, y: number, z: number, colorHex: string, scale: number): void {
    const slot = this.flashSprites.find((f) => !f.active) ?? this.flashSprites[0];
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.75;
    slot.maxScale = scale;
    slot.sprite.position.set(x, y, z);
    const mat = slot.sprite.material as THREE.SpriteMaterial;
    mat.color.set(colorHex);
    mat.opacity = 0.85;
    slot.sprite.scale.set(0.5, 0.5, 1);
    slot.sprite.visible = true;
  }

  private detonateShell(shell: ShellPlan, positions: Float32Array, alphas: Float32Array): void {
    shell.hasExploded = true;
    const pal = SHELL_PALETTES[shell.paletteIndex % SHELL_PALETTES.length];
    this.triggerFlash(shell.apexX, shell.apexY, shell.apexZ, pal[0], shell.type === 'sphere' ? 8.5 : 6.8);

    const end = shell.startParticle + shell.particleCount;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const coreCount = Math.max(1, shell.particleCount);

    for (let i = shell.startParticle; i < end; i++) {
      if (this.isTrail[i]) continue;

      const idxLocal = i - shell.startParticle;
      const t = idxLocal / coreCount;

      let dirX = 0;
      let dirY = 0;
      let dirZ = 0;
      let speedMul = 0.5 + Math.random() * 0.58;

      if (shell.type === 'sphere') {
        const y = 1 - t * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = golden * idxLocal + (Math.random() - 0.5) * 0.25;
        dirX = Math.cos(theta) * r;
        dirY = y;
        dirZ = Math.sin(theta) * r;
        speedMul = idxLocal % 4 === 0 ? 0.45 + Math.random() * 0.25 : 0.82 + Math.random() * 0.26;
      } else if (shell.type === 'willow') {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        dirX = Math.sin(phi) * Math.cos(theta);
        dirY = Math.cos(phi) * 0.85 + 0.22;
        dirZ = Math.sin(phi) * Math.sin(theta);
        speedMul = 0.55 + Math.random() * 0.55;
        this.drag[i] = 1.65 + Math.random() * 0.5;
        this.gravityScale[i] = 1.45 + Math.random() * 0.45;
      } else if (shell.type === 'comet') {
        // Anneaux et traînées étirées
        const theta = Math.random() * Math.PI * 2;
        const tilt = (idxLocal % 3 === 0 ? 0.5 : -0.45);
        dirX = Math.cos(theta);
        dirY = Math.sin(theta) * Math.cos(tilt);
        dirZ = Math.sin(theta) * Math.sin(tilt);
        const layer = 0.4 + (idxLocal % 6) * 0.14;
        speedMul = layer + (Math.random() - 0.5) * 0.1;
        this.drag[i] = 0.85;
      } else if (shell.type === 'asymmetric') {
        // Éventail organique inclinée en 3D
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(1 - Math.random() * 1.45);
        dirX = Math.sin(phi) * Math.cos(theta) * 1.2;
        dirY = Math.cos(phi) * 0.92;
        dirZ = Math.sin(phi) * Math.sin(theta) * 0.7;
        speedMul = 0.55 + Math.random() * 0.65;
      } else {
        // Micro-burst準備: première boule lumineuse compacte puis second éclatement
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        dirX = Math.sin(phi) * Math.cos(theta);
        dirY = Math.cos(phi);
        dirZ = Math.sin(phi) * Math.sin(theta);
        speedMul = 0.65 + Math.random() * 0.35;
      }

      const len = Math.max(0.0001, Math.hypot(dirX, dirY, dirZ));
      const spd = shell.radiusSpeed * speedMul;

      positions[i * 3] = shell.apexX;
      positions[i * 3 + 1] = shell.apexY;
      positions[i * 3 + 2] = shell.apexZ;

      this.velocities[i * 3] = (dirX / len) * spd;
      this.velocities[i * 3 + 1] = (dirY / len) * spd;
      this.velocities[i * 3 + 2] = (dirZ / len) * spd;

      alphas[i] = 0.95;
    }
  }

  private triggerMicroBurst(shell: ShellPlan): void {
    shell.hasMicroBursted = true;
    const end = shell.startParticle + shell.particleCount;
    for (let i = shell.startParticle; i < end; i++) {
      if (this.isTrail[i]) continue;
      if (i % 5 !== 0) continue;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const kick = 2.8 + Math.random() * 1.8;
      this.velocities[i * 3] += Math.sin(phi) * Math.cos(theta) * kick;
      this.velocities[i * 3 + 1] += Math.cos(phi) * kick + 0.6;
      this.velocities[i * 3 + 2] += Math.sin(phi) * Math.sin(theta) * kick;
    }
  }

  update(
    dt: number,
    phaseElapsed: number,
    positions: Float32Array,
    alphas: Float32Array,
  ): void {
    const gravity = 2.15;

    for (let sIdx = 0; sIdx < this.shells.length; sIdx++) {
      const shell = this.shells[sIdx];
      const ascendDuration = Math.max(0.001, shell.burstTime - shell.launchTime);
      const end = shell.startParticle + shell.particleCount;

      if (phaseElapsed < shell.launchTime) {
        continue;
      }

      if (phaseElapsed < shell.burstTime) {
        // Fusée en ascension avec traînée d'étincelles
        const u = THREE.MathUtils.clamp((phaseElapsed - shell.launchTime) / ascendDuration, 0, 1);
        const eased = 1 - Math.pow(1 - u, 1.85);
        const curX = THREE.MathUtils.lerp(shell.startX, shell.apexX, u);
        const curY = THREE.MathUtils.lerp(shell.startY, shell.apexY, eased);
        const curZ = THREE.MathUtils.lerp(shell.startZ, shell.apexZ, u);

        for (let i = shell.startParticle; i < end; i++) {
          if (!this.isTrail[i]) {
            if (i === shell.startParticle) {
              positions[i * 3] = curX;
              positions[i * 3 + 1] = curY;
              positions[i * 3 + 2] = curZ;
              alphas[i] = 1.0;
            }
            continue;
          }
          const lag = Math.max(0, u - this.localDelay[i] * 0.28);
          const lagEased = 1 - Math.pow(1 - lag, 1.85);
          positions[i * 3] =
            THREE.MathUtils.lerp(shell.startX, shell.apexX, lag) +
            Math.sin(i * 12.7 + phaseElapsed * 14) * 0.08;
          positions[i * 3 + 1] =
            THREE.MathUtils.lerp(shell.startY, shell.apexY, lagEased) -
            (u - lag) * 0.4;
          positions[i * 3 + 2] =
            THREE.MathUtils.lerp(shell.startZ, shell.apexZ, lag) +
            Math.cos(i * 9.3 + phaseElapsed * 12) * 0.08;
          alphas[i] = lag > 0 ? THREE.MathUtils.clamp(1 - (u - lag) * 2.8, 0.08, 0.9) : 0;
        }
        continue;
      }

      if (!shell.hasExploded) {
        this.detonateShell(shell, positions, alphas);
      }

      const age = phaseElapsed - shell.burstTime;
      if (shell.type === 'micro' && !shell.hasMicroBursted && age > 0.65) {
        this.triggerMicroBurst(shell);
      }

      // Les particules ralentissent doucement et restent vivantes (braises flottantes)
      // prêtes à être reprises directement pour sculpter la rose.
      for (let i = shell.startParticle; i < end; i++) {
        if (this.isTrail[i]) {
          alphas[i] = Math.max(0.08, alphas[i] - dt * 0.9);
          positions[i * 3 + 1] -= dt * 0.4;
          continue;
        }

        const dragFactor = Math.exp(-this.drag[i] * dt);
        this.velocities[i * 3] *= dragFactor;
        this.velocities[i * 3 + 1] =
          this.velocities[i * 3 + 1] * dragFactor - gravity * this.gravityScale[i] * dt;
        this.velocities[i * 3 + 2] *= dragFactor;

        positions[i * 3] += this.velocities[i * 3] * dt;
        positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
        positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;

        // Douce décroissance vers une lueur de braise suspendue (ne s'éteint jamais complètement)
        const targetAlpha = Math.max(0.32, 0.96 - age * 0.14);
        alphas[i] = THREE.MathUtils.lerp(alphas[i], targetAlpha, Math.min(1, dt * 3.0));
      }
    }

    this.updateFlashes(dt);
  }

  updateFlashes(dt: number): void {
    for (let i = 0; i < this.flashSprites.length; i++) {
      const f = this.flashSprites[i];
      if (!f.active) continue;
      f.age += dt;
      const t = f.age / f.maxAge;
      if (t >= 1) {
        f.active = false;
        f.sprite.visible = false;
        continue;
      }
      const easeOut = 1 - Math.pow(1 - t, 3);
      const s = 0.6 + easeOut * f.maxScale;
      f.sprite.scale.set(s, s, 1);
      (f.sprite.material as THREE.SpriteMaterial).opacity = (1 - t) * (1 - t) * 0.85;
    }
  }

  hideFlashes(): void {
    for (let i = 0; i < this.flashSprites.length; i++) {
      this.flashSprites[i].active = false;
      this.flashSprites[i].sprite.visible = false;
    }
  }

  dispose(): void {
    this.flashSprites.forEach((f) => {
      (f.sprite.material as THREE.SpriteMaterial).dispose();
    });
    this.flashTexture.dispose();
  }
}
