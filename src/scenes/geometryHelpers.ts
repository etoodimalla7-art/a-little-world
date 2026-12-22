import * as THREE from 'three';

export interface ParticleShapeData {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  alphas: Float32Array;
  /**
   * Balises GPU utilisées par le shader pour animer des sous-parties spécifiques :
   * 0 = poussière / ambiance / orbite
   * 1 = surface principale / corps / pétale
   * 2 = arête / contour lumineux / accent
   * 3 = structure fixe (tige, piliers, châssis, supports)
   * 4 = élément animé (wagon / cabine / flamme / faisceau)
   * 5 = roue mobile (Grande Roue) ou aile droite (Papillon)
   * 6 = main gauche (Mains) ou aile gauche (Papillon)
   * 7 = main droite (Mains)
   */
  kinds: Float32Array;
}

export class ShapeBuilder {
  readonly count: number;
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly sizes: Float32Array;
  readonly alphas: Float32Array;
  readonly kinds: Float32Array;
  private cursor = 0;

  constructor(count: number) {
    this.count = count;
    this.positions = new Float32Array(count * 3);
    this.colors = new Float32Array(count * 3);
    this.sizes = new Float32Array(count);
    this.alphas = new Float32Array(count);
    this.kinds = new Float32Array(count);
  }

  get remaining(): number {
    return Math.max(0, this.count - this.cursor);
  }

  add(
    x: number,
    y: number,
    z: number,
    color: THREE.Color,
    size: number,
    alpha: number,
    kind = 1.0,
    brightness = 1.0,
  ): boolean {
    if (this.cursor >= this.count) return false;
    const i = this.cursor++;
    const i3 = i * 3;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;
    this.colors[i3] = color.r * brightness;
    this.colors[i3 + 1] = color.g * brightness;
    this.colors[i3 + 2] = color.b * brightness;
    this.sizes[i] = size;
    this.alphas[i] = alpha;
    this.kinds[i] = kind;
    return true;
  }

  addSegment(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    samples: number,
    color: THREE.Color,
    size: number,
    alpha: number,
    kind = 1.0,
    jitter = 0.015,
    brightness = 1.0,
  ): void {
    const n = Math.min(samples, this.remaining);
    for (let i = 0; i < n; i++) {
      const t = n <= 1 ? 0.5 : i / (n - 1);
      this.add(
        ax + (bx - ax) * t + (Math.random() - 0.5) * jitter,
        ay + (by - ay) * t + (Math.random() - 0.5) * jitter,
        az + (bz - az) * t + (Math.random() - 0.5) * jitter,
        color,
        size * (0.88 + Math.random() * 0.24),
        alpha,
        kind,
        brightness,
      );
    }
  }

  addEllipsoid(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    samples: number,
    color: THREE.Color,
    size: number,
    alpha: number,
    kind = 1.0,
    shellOnly = true,
    brightness = 1.0,
  ): void {
    const n = Math.min(samples, this.remaining);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2;
      const cosPhi = Math.random() * 2 - 1;
      const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
      const rMul = shellOnly ? 0.94 + Math.random() * 0.08 : Math.pow(Math.random(), 0.45);
      this.add(
        cx + sinPhi * Math.cos(u) * rx * rMul,
        cy + cosPhi * ry * rMul,
        cz + sinPhi * Math.sin(u) * rz * rMul,
        color,
        size * (0.85 + Math.random() * 0.3),
        alpha,
        kind,
        brightness,
      );
    }
  }

  addRing(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    tubeRadius: number,
    samples: number,
    plane: 'xy' | 'xz' | 'yz',
    color: THREE.Color,
    size: number,
    alpha: number,
    kind = 1.0,
    brightness = 1.0,
  ): void {
    const n = Math.min(samples, this.remaining);
    for (let i = 0; i < n; i++) {
      const theta = (i / Math.max(1, n)) * Math.PI * 2 + (Math.random() - 0.5) * 0.04;
      const phi = Math.random() * Math.PI * 2;
      const r = radius + Math.cos(phi) * tubeRadius;
      const off = Math.sin(phi) * tubeRadius;
      if (plane === 'xy') {
        this.add(cx + Math.cos(theta) * r, cy + Math.sin(theta) * r, cz + off, color, size, alpha, kind, brightness);
      } else if (plane === 'xz') {
        this.add(cx + Math.cos(theta) * r, cy + off, cz + Math.sin(theta) * r, color, size, alpha, kind, brightness);
      } else {
        this.add(cx + off, cy + Math.cos(theta) * r, cz + Math.sin(theta) * r, color, size, alpha, kind, brightness);
      }
    }
  }

  addAmbientHalo(
    samples: number,
    radiusMin: number,
    radiusMax: number,
    colorA: THREE.Color,
    colorB: THREE.Color,
    yCenter = 0,
  ): void {
    const n = Math.min(samples, this.remaining);
    const tmp = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = radiusMin + Math.pow(Math.random(), 0.7) * (radiusMax - radiusMin);
      tmp.copy(colorA).lerp(colorB, Math.random());
      this.add(
        Math.sin(phi) * Math.cos(theta) * r,
        yCenter + Math.cos(phi) * r * 0.72,
        Math.sin(phi) * Math.sin(theta) * r,
        tmp,
        0.16 + Math.pow(Math.random(), 2.2) * 0.34,
        0.26 + Math.random() * 0.38,
        0.0,
        0.92,
      );
    }
  }

  fillRemainingWithHalo(colorA: THREE.Color, colorB: THREE.Color, yCenter = 0): void {
    if (this.remaining > 0) {
      this.addAmbientHalo(this.remaining, 3.6, 8.2, colorA, colorB, yCenter);
    }
  }

  build(): ParticleShapeData {
    return {
      positions: this.positions,
      colors: this.colors,
      sizes: this.sizes,
      alphas: this.alphas,
      kinds: this.kinds,
    };
  }
}

/**
 * Échantillonne une typographie nette en points 3D depuis un canvas hors écran.
 * Utilisé pour graver un texte parfaitement lisible sur le billet d'attraction.
 */
export function sampleTextPoints(
  lines: ReadonlyArray<{ text: string; yNorm: number; fontSize: number; weight?: string }>,
  width: number,
  height: number,
  worldW: number,
  worldH: number,
  maxSamples: number,
): Array<{ x: number; y: number }> {
  if (typeof document === 'undefined') return [];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const line of lines) {
    ctx.font = `${line.weight ?? '600'} ${line.fontSize}px "DM Sans", Arial, sans-serif`;
    ctx.fillText(line.text, width / 2, height * line.yNorm);
  }

  const img = ctx.getImageData(0, 0, width, height).data;
  const candidates: Array<{ x: number; y: number }> = [];
  const step = 2;

  for (let py = 0; py < height; py += step) {
    for (let px = 0; px < width; px += step) {
      const a = img[(py * width + px) * 4 + 3];
      if (a > 125) {
        candidates.push({
          x: ((px / width) - 0.5) * worldW,
          y: (0.5 - (py / height)) * worldH,
        });
      }
    }
  }

  if (candidates.length <= maxSamples) return candidates;
  const out: Array<{ x: number; y: number }> = [];
  const stride = candidates.length / maxSamples;
  for (let i = 0; i < maxSamples; i++) {
    out.push(candidates[Math.floor(i * stride)]);
  }
  return out;
}
